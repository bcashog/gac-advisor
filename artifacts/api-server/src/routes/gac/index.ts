import { Router, type IRouter } from "express";
import {
  GetPlayerProfileParams,
  GetPlayerHistoryParams,
  GetCountersQueryParams,
  AnalyzeMatchupBody,
  PlanAttackBody,
} from "@workspace/api-zod";
import {
  fetchPlayerProfile,
  fetchPlayerHistory,
  fetchCounters,
} from "./swgoh";
import {
  analyzeDefensePattern,
  predictBackWall,
  findBestCounter,
  suggestMyDefense,
  estimateWinProbability,
  extractOpponentOffensePatterns,
} from "./analysis";
import { generateThrawnCommentary } from "./thrawn";
import { logger } from "../../lib/logger";

const router: IRouter = Router();

router.get("/gac/player/:allyCode", async (req, res): Promise<void> => {
  const raw = Array.isArray(req.params.allyCode)
    ? req.params.allyCode[0]
    : req.params.allyCode;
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

router.get("/gac/player/:allyCode/history", async (req, res): Promise<void> => {
  const raw = Array.isArray(req.params.allyCode)
    ? req.params.allyCode[0]
    : req.params.allyCode;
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

router.get("/gac/counters", async (req, res): Promise<void> => {
  const query = GetCountersQueryParams.safeParse(req.query);
  if (!query.success) {
    res.status(400).json({ error: query.error.message });
    return;
  }
  try {
    const format = (query.data.format as "3v3" | "5v5") ?? "5v5";
    const counters = await fetchCounters(format);
    res.json(counters);
  } catch (err) {
    req.log.warn({ err }, "Counter fetch failed");
    res.json([]);
  }
});

router.post("/gac/matchup", async (req, res): Promise<void> => {
  const body = AnalyzeMatchupBody.safeParse(req.body);
  if (!body.success) {
    res.status(400).json({ error: body.error.message });
    return;
  }

  const { my_ally_code, opponent_ally_code, format } = body.data;
  const fmt = format as "3v3" | "5v5";

  try {
    const [myProfile, opponentProfile, myHistory, opponentHistory, counters] =
      await Promise.all([
        fetchPlayerProfile(my_ally_code),
        fetchPlayerProfile(opponent_ally_code),
        fetchPlayerHistory(my_ally_code).catch(() => []),
        fetchPlayerHistory(opponent_ally_code).catch(() => []),
        fetchCounters(fmt).catch(() => []),
      ]);

    const defensePattern = analyzeDefensePattern(opponentHistory, fmt);
    const opponentOffensePatterns = extractOpponentOffensePatterns(opponentHistory, fmt);
    const winProbability = estimateWinProbability(
      myProfile, opponentProfile, myHistory, opponentHistory, counters, fmt
    );
    const myDefense = suggestMyDefense(myProfile, opponentHistory, counters, fmt);

    const thrawnCommentary = await generateThrawnCommentary({
      type: "matchup",
      winProbability,
      myGP: myProfile.galactic_power,
      opponentGP: opponentProfile.galactic_power,
      topOffensePatterns: opponentOffensePatterns,
      consistencyScore: defensePattern.consistency_score,
      defenseSuggestionsCount: myDefense.length,
    });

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

router.post("/gac/attack", async (req, res): Promise<void> => {
  const body = PlanAttackBody.safeParse(req.body);
  if (!body.success) {
    res.status(400).json({ error: body.error.message });
    return;
  }

  const { my_ally_code, opponent_ally_code, format, visible_teams, my_placed_defense } = body.data;
  const fmt = format as "3v3" | "5v5";

  try {
    const [myProfile, opponentProfile, opponentHistory, counters] =
      await Promise.all([
        fetchPlayerProfile(my_ally_code),
        fetchPlayerProfile(opponent_ally_code),
        fetchPlayerHistory(opponent_ally_code).catch(() => []),
        fetchCounters(fmt).catch(() => []),
      ]);

    const defensePattern = analyzeDefensePattern(opponentHistory, fmt);

    const visibleNorm = (visible_teams ?? []).map((t) => ({
      characters: t.characters,
      wall: t.wall,
    }));

    const predictedBackWall = predictBackWall(
      opponentProfile,
      visibleNorm,
      opponentHistory,
      fmt,
      defensePattern
    );

    const allTargetTeams = [
      ...visibleNorm.map((t) => ({ characters: t.characters, leader: t.characters[0] ?? null, wall: t.wall })),
      ...predictedBackWall.map((p) => ({ characters: p.characters, leader: p.leader, wall: p.wall })),
    ];

    const placedDefenseIds = new Set((my_placed_defense ?? []).flatMap((t) => t.characters));
    const myAvailable = {
      ...myProfile,
      characters: myProfile.characters.filter((c) => !placedDefenseIds.has(c.base_id)),
    };

    const usedOffenseTeams = new Set<string>();
    const assignments = [];
    const omicronWarnings: string[] = [];

    for (const target of allTargetTeams) {
      const counter = findBestCounter(target.characters, myAvailable, counters, usedOffenseTeams);
      if (counter) {
        const key = [...counter.offense_team].sort().join("|");
        usedOffenseTeams.add(key);
        if (counter.omicron_warning) omicronWarnings.push(counter.omicron_warning);
        assignments.push({
          my_team: counter.offense_team,
          my_leader: counter.offense_leader,
          target_team: target.characters,
          target_leader: target.leader,
          target_wall: target.wall,
          win_rate: counter.win_rate,
          avg_banners: counter.avg_banners,
          omicron_warning: counter.omicron_warning,
          is_omicron_dependent: counter.is_omicron_dependent,
          sample_size: counter.sample_size,
        });
      } else {
        const myTopAvailable = myAvailable.characters
          .filter((c) => !usedOffenseTeams.has(c.base_id))
          .sort((a, b) => b.power - a.power)
          .slice(0, fmt === "3v3" ? 3 : 5);

        if (myTopAvailable.length > 0) {
          const key = myTopAvailable.map((c) => c.base_id).sort().join("|");
          usedOffenseTeams.add(key);
          assignments.push({
            my_team: myTopAvailable.map((c) => c.base_id),
            my_leader: myTopAvailable[0]?.base_id ?? null,
            target_team: target.characters,
            target_leader: target.leader,
            target_wall: target.wall,
            win_rate: 0.45,
            avg_banners: 55,
            omicron_warning: null,
            is_omicron_dependent: false,
            sample_size: 0,
          });
        }
      }
    }

    const overallWinProbability = assignments.length > 0
      ? Math.round(assignments.reduce((s, a) => s + a.win_rate, 0) / assignments.length * 100) / 100
      : 0.5;

    const thrawnCommentary = await generateThrawnCommentary({
      type: "attack_plan",
      overallWinProbability,
      assignmentsCount: assignments.length,
      omicronWarnings,
      predictedBackWall: predictedBackWall.length > 0,
    });

    res.json({
      assignments,
      predicted_back_wall: predictedBackWall,
      overall_win_probability: overallWinProbability,
      thrawn_commentary: thrawnCommentary,
      omicron_warnings: omicronWarnings,
    });
  } catch (err: unknown) {
    const e = err as { status?: number; message?: string };
    req.log.error({ err }, "Attack plan failed");
    res.status(e.status ?? 500).json({ error: e.message ?? "Attack planning failed" });
  }
});

export default router;
