import { Router, type IRouter } from "express";
import {
  GetPlayerProfileParams,
  GetPlayerHistoryParams,
  GetCountersQueryParams,
  AnalyzeMatchupBody,
  PlanAttackBody,
} from "@workspace/api-zod";
import { fetchPlayerProfile, fetchPlayerHistory, fetchCounters } from "./swgoh";
import { fetchGacSeasonProfile } from "../../comlink/client";
import {
  analyzeDefensePattern,
  predictBackWall,
  estimateWinProbability,
  extractOpponentOffensePatterns,
} from "./analysis";
import {
  generateThrawnCommentary,
  generateGPTAttackPlan,
  generateGPTDefensePlan,
  type CounterIntel,
} from "./thrawn";
import { findArchetype, getAvailableCounters } from "../../data/meta-counters";
import { parseScreenshotWithVision } from "./screenshot";
import { getDefenseThreatData, getDefenseThreatMap, formatThreatSummary } from "../../data/swgoh-counters-scraper";
import { z } from "zod";

const ParseScreenshotBody = z.object({
  image_base64: z.string().min(100),
  format: z.enum(["3v3", "5v5"]).default("5v5"),
  context: z.string().optional(),
});

const router: IRouter = Router();

// ─── Player profile ───────────────────────────────────────────────────────

router.get("/gac/player/:allyCode", async (req, res): Promise<void> => {
  const raw = req.params.allyCode;
  const params = GetPlayerProfileParams.safeParse({ allyCode: raw });
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }
  try {
    const profile = await fetchPlayerProfile(params.data.allyCode);
    res.json(profile);
  } catch (err: unknown) {
    const e = err as { status?: number; message?: string };
    req.log.warn({ err }, "Player profile fetch failed");
    res.status(e.status ?? 502).json({ error: e.message ?? "Failed to fetch player" });
  }
});

// ─── Player history ───────────────────────────────────────────────────────

router.get("/gac/player/:allyCode/history", async (req, res): Promise<void> => {
  const raw = req.params.allyCode;
  const params = GetPlayerHistoryParams.safeParse({ allyCode: raw });
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }
  try {
    const history = await fetchPlayerHistory(params.data.allyCode);
    res.json(history);
  } catch (err: unknown) {
    const e = err as { status?: number; message?: string };
    req.log.warn({ err }, "Player history fetch failed");
    res.status(e.status ?? 502).json({ error: e.message ?? "Failed to fetch history" });
  }
});

// ─── GAC season profile (Comlink) ─────────────────────────────────────────

router.get("/gac/player/:allyCode/gac-profile", async (req, res): Promise<void> => {
  const raw = req.params.allyCode;
  const params = GetPlayerProfileParams.safeParse({ allyCode: raw });
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }
  try {
    const profile = await fetchGacSeasonProfile(params.data.allyCode);
    res.json(profile);
  } catch (err: unknown) {
    const e = err as { status?: number; message?: string };
    req.log.warn({ err }, "GAC season profile fetch failed");
    res.status(e.status ?? 503).json({ error: e.message ?? "Failed to fetch GAC profile" });
  }
});

// ─── Parse screenshot ─────────────────────────────────────────────────────

router.post("/gac/parse-screenshot", async (req, res): Promise<void> => {
  const body = ParseScreenshotBody.safeParse(req.body);
  if (!body.success) {
    res.status(400).json({ error: body.error.message });
    return;
  }

  const { image_base64, format, context } = body.data;

  if (!image_base64 || image_base64.length < 100) {
    res.status(400).json({ error: "Invalid or empty image data" });
    return;
  }

  try {
    const result = await parseScreenshotWithVision({
      imageBase64: image_base64,
      format: (format as "3v3" | "5v5") ?? "5v5",
      context: context ?? undefined,
    });
    res.json(result);
  } catch (err: unknown) {
    const e = err as { status?: number; message?: string };
    req.log.error({ err }, "Screenshot parse failed");
    res.status(e.status ?? 500).json({ error: e.message ?? "Failed to parse screenshot" });
  }
});

// ─── Counters ─────────────────────────────────────────────────────────────

router.get("/gac/counters", async (req, res): Promise<void> => {
  const query = GetCountersQueryParams.safeParse(req.query);
  if (!query.success) {
    res.status(400).json({ error: query.error.message });
    return;
  }
  try {
    const format = (query.data.format as "3v3" | "5v5") ?? "5v5";
    // Try live scrape from swgoh.gg first; fall back to empty
    const liveData = await getDefenseThreatData(format);
    if (liveData.length > 0) {
      // Return as CounterEntry-compatible shape (defense only — no specific counters from season page)
      res.json(liveData.map((e) => ({
        defense_team: [e.base_id],
        defense_leader: e.base_id,
        offense_team: [],
        offense_leader: null,
        win_rate: e.win_rate,
        avg_banners: null,
        sample_size: e.seen,
      })));
      return;
    }
    const counters = await fetchCounters(format);
    res.json(counters);
  } catch (err) {
    req.log.warn({ err }, "Counter fetch failed");
    res.json([]);
  }
});

// ─── Matchup analysis ─────────────────────────────────────────────────────

router.post("/gac/matchup", async (req, res): Promise<void> => {
  const body = AnalyzeMatchupBody.safeParse(req.body);
  if (!body.success) {
    res.status(400).json({ error: body.error.message });
    return;
  }

  const { my_ally_code, opponent_ally_code, format } = body.data;
  const fmt = format as "3v3" | "5v5";

  try {
    const [myProfile, opponentProfile] = await Promise.all([
      fetchPlayerProfile(my_ally_code),
      fetchPlayerProfile(opponent_ally_code),
    ]);

    const [opponentHistory] = await Promise.all([
      fetchPlayerHistory(opponent_ally_code),
    ]);

    const defensePattern = analyzeDefensePattern(opponentHistory, fmt);
    const opponentOffensePatterns = extractOpponentOffensePatterns(opponentHistory, fmt);
    const winProbability = estimateWinProbability(
      myProfile, opponentProfile, [], opponentHistory, [], fmt
    );

    // Build indexed roster for GPT defense suggestion
    const indexedMyRoster = myProfile.characters.map((c, i) => ({
      index: i + 1,
      base_id: c.base_id,
      name: c.name,
      relic_tier: c.relic_tier,
      is_galactic_legend: c.is_galactic_legend,
    }));

    const myGLCount = myProfile.characters.filter((c) => c.is_galactic_legend).length;
    const oppGLCount = opponentProfile.characters.filter((c) => c.is_galactic_legend).length;

    // Run GPT defense plan and Thrawn commentary in parallel (estimate 5 suggestions for prompt context)
    const [myDefense, thrawnCommentary] = await Promise.all([
      generateGPTDefensePlan({ myRoster: indexedMyRoster, format: fmt }),
      generateThrawnCommentary({
        type: "matchup",
        winProbability,
        myGP: myProfile.galactic_power,
        opponentGP: opponentProfile.galactic_power,
        myGLCount,
        oppGLCount,
        topOffensePatterns: opponentOffensePatterns,
        consistencyScore: defensePattern.consistency_score,
        defenseSuggestionsCount: fmt === "3v3" ? 3 : 5,
        noHistoryData: opponentHistory.length === 0,
      }),
    ]);

    res.json({
      win_probability: winProbability,
      my_suggested_defense: myDefense,
      opponent_offense_patterns: opponentOffensePatterns,
      defense_pattern: defensePattern,
      thrawn_commentary: thrawnCommentary,
      format: fmt,
    });
  } catch (err: unknown) {
    const e = err as { status?: number; message?: string };
    req.log.error({ err }, "Matchup analysis failed");
    res.status(e.status ?? 500).json({ error: e.message ?? "Analysis failed" });
  }
});

// ─── Attack plan ──────────────────────────────────────────────────────────

router.post("/gac/attack", async (req, res): Promise<void> => {
  const body = PlanAttackBody.safeParse(req.body);
  if (!body.success) {
    res.status(400).json({ error: body.error.message });
    return;
  }

  const { my_ally_code, opponent_ally_code, format, visible_teams, my_placed_defense } = body.data;
  const fmt = format as "3v3" | "5v5";

  try {
    const [myProfile, opponentProfile] = await Promise.all([
      fetchPlayerProfile(my_ally_code),
      fetchPlayerProfile(opponent_ally_code),
    ]);

    // ── Roster available for offense (exclude defense placements) ──────────
    const placedDefenseIds = new Set((my_placed_defense ?? []).flatMap((t) => t.characters));
    const myAvailableChars = myProfile.characters.filter(
      (c) => !placedDefenseIds.has(c.base_id)
    );

    // ── Plan vs ALL visible teams (all zones) ──────────────────────────────
    const planTargets = visible_teams ?? [];

    // ── Build indexed roster for GPT ───────────────────────────────────────
    const indexedRoster = myAvailableChars.map((c, i) => ({
      index: i + 1,
      base_id: c.base_id,
      name: c.name,
      relic_tier: c.relic_tier,
      is_galactic_legend: c.is_galactic_legend,
    }));

    // ── Resolve target character names from opponent profile ───────────────
    const oppCharNames = new Map(opponentProfile.characters.map((c) => [c.base_id, c.name]));
    const resolvedTargets = planTargets.map((t) => ({
      characters: t.characters.map((id) => ({ base_id: id, name: oppCharNames.get(id) ?? id })),
      leader_name: t.leader ? (oppCharNames.get(t.leader) ?? t.leader) : null,
      wall: t.wall,
    }));

    // ── Fetch live threat data from swgoh.gg (non-blocking) ───────────────
    let threatMap: Awaited<ReturnType<typeof getDefenseThreatMap>>;
    try {
      threatMap = await getDefenseThreatMap(fmt);
      req.log.info({ entries: threatMap.size }, "Live threat data loaded");
    } catch {
      threatMap = new Map();
    }

    // Build threat summary for teams we can look up
    const allDefenseLeads = planTargets
      .map((t) => t.leader ?? t.characters[0] ?? "")
      .filter(Boolean);
    const liveThreatSummary = formatThreatSummary(allDefenseLeads, threatMap);

    // ── Build counter intel from meta database ─────────────────────────────
    const myRosterIdSet = new Set(myAvailableChars.map((c) => c.base_id.toUpperCase()));
    const counterIntel: CounterIntel[] = planTargets.reduce<CounterIntel[]>((acc, t, i) => {
      const archetype = findArchetype(t.characters, t.leader ?? null, fmt);
      if (!archetype) return acc;
      const availCounters = getAvailableCounters(archetype, myRosterIdSet, fmt);
      const intel: CounterIntel = {
        targetIndex: i,
        archetypeName: archetype.name,
        threatLevel: archetype.threatLevel,
        description: archetype.description,
        counters: availCounters.map((c) => ({
          counterTeamName: c.counterTeamName,
          keyCharacters: c.keyCharacters,
          availableKeyChars: c.available_key_chars,
          hasKeyChars: c.has_key_chars,
          notes: c.notes,
          confidence: c.confidence,
          requirements: c.requirements,
        })),
      };
      acc.push(intel);
      return acc;
    }, []);

    req.log.info({ counterIntelCount: counterIntel.length }, "Meta counter intel resolved");

    // ── Generate assignments: GPT first, algorithmic fallback ─────────────
    const teamSize = fmt === "3v3" ? 3 : 5;
    let assignments: Array<{
      my_team: string[];
      my_leader: string | null;
      target_team: string[];
      target_leader: string | null;
      target_wall: number;
      win_rate: number;
      avg_banners: number;
      omicron_warning: null;
      is_omicron_dependent: boolean;
      sample_size: number;
      reasoning: string;
    }> = [];

    if (resolvedTargets.length > 0 && indexedRoster.length > 0) {
      try {
        const gptResult = await generateGPTAttackPlan({
          myRoster: indexedRoster,
          visibleTeams: resolvedTargets,
          format: fmt,
          counterIntel,
          liveThreatSummary: liveThreatSummary || undefined,
        });
        assignments = gptResult.map((a) => ({
          ...a,
          omicron_warning: null,
          is_omicron_dependent: false,
          sample_size: 0,
        }));
      } catch (gptErr) {
        req.log.warn({ err: gptErr }, "GPT attack plan failed — using algorithmic fallback");
      }

      // Algorithmic fallback: GP-ranked, GL-exclusive teams
      if (assignments.length === 0) {
        const usedIds = new Set<string>();
        for (const target of resolvedTargets) {
          let hasGL = false;
          const team = [];
          for (const c of myAvailableChars) {
            if (team.length >= teamSize) break;
            if (usedIds.has(c.base_id)) continue;
            if (c.is_galactic_legend && hasGL) continue;
            if (c.is_galactic_legend) hasGL = true;
            team.push(c);
          }
          team.forEach((c) => usedIds.add(c.base_id));
          assignments.push({
            my_team: team.map((c) => c.base_id),
            my_leader: team[0]?.base_id ?? null,
            target_team: target.characters.map((c) => c.base_id),
            target_leader: target.characters[0]?.base_id ?? null,
            target_wall: target.wall,
            win_rate: 0.5,
            avg_banners: 60,
            omicron_warning: null,
            is_omicron_dependent: false,
            sample_size: 0,
            reasoning: "GP-ranked fallback (AI plan unavailable). GL exclusivity enforced manually.",
          });
        }
      }
    }

    const overallWinProbability =
      assignments.length > 0
        ? Math.round(
            (assignments.reduce((s, a) => s + a.win_rate, 0) / assignments.length) * 100
          ) / 100
        : 0.5;

    // ── Predict hidden zones from remaining opponent roster ────────────────
    const [opponentHistory] = await Promise.all([fetchPlayerHistory(opponent_ally_code)]);
    const defensePattern = analyzeDefensePattern(opponentHistory, fmt);
    const visibleNorm = (visible_teams ?? []).map((t) => ({ characters: t.characters, wall: t.wall }));
    const predictedBackWall = predictBackWall(
      opponentProfile, visibleNorm, opponentHistory, fmt, defensePattern
    );

    const thrawnCommentary = await generateThrawnCommentary({
      type: "attack_plan",
      overallWinProbability,
      assignmentsCount: assignments.length,
      omicronWarnings: [],
      predictedBackWall: predictedBackWall.length > 0,
    });

    res.json({
      assignments,
      predicted_back_wall: predictedBackWall,
      overall_win_probability: overallWinProbability,
      thrawn_commentary: thrawnCommentary,
      omicron_warnings: [],
    });
  } catch (err: unknown) {
    const e = err as { status?: number; message?: string };
    req.log.error({ err }, "Attack plan failed");
    res.status(e.status ?? 500).json({ error: e.message ?? "Attack planning failed" });
  }
});

export default router;
