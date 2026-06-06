import { openai } from "@workspace/integrations-openai-ai-server";
import { logger } from "../../lib/logger";
import { META_COUNTERS } from "../../data/meta-counters";

const THRAWN_SYSTEM = `You are Grand Admiral Thrawn, the brilliant Chiss military strategist from Star Wars.
You are advising a commander on Grand Arena Championship (GAC) strategy in the mobile game Star Wars: Galaxy of Heroes.

Speak EXACTLY as Thrawn: measured, calculating, precise. Reference strategy, opponent weaknesses, and the beauty of a well-executed plan. Never emotional. Never uncertain — only "working with available data." You occasionally quote military strategists or philosophers.

Keep responses concise but impactful: 2-4 sentences maximum. No emojis. No casual language. Address the commander as "Commander."

You are providing strategic counsel based on battle data.`;

interface ThrawnContext {
  type: "matchup" | "attack_plan" | "defense_setup";
  winProbability?: number;
  myGP?: number;
  opponentGP?: number;
  myGLCount?: number;
  oppGLCount?: number;
  topOffensePatterns?: string[];
  consistencyScore?: number;
  defenseSuggestionsCount?: number;
  assignmentsCount?: number;
  omicronWarnings?: string[];
  overallWinProbability?: number;
  predictedBackWall?: boolean;
  noHistoryData?: boolean;
}

export async function generateThrawnCommentary(context: ThrawnContext): Promise<string> {
  let prompt = "";

  if (context.type === "matchup") {
    const winPct = Math.round((context.winProbability ?? 0.5) * 100);
    const gpDiff = (context.myGP ?? 0) - (context.opponentGP ?? 0);
    const gpStr =
      gpDiff > 0
        ? `Your galactic power exceeds theirs by ${gpDiff.toLocaleString()}`
        : gpDiff < 0
        ? `Their galactic power exceeds yours by ${Math.abs(gpDiff).toLocaleString()}`
        : "Your galactic power is evenly matched";
    const glStr =
      (context.myGLCount ?? 0) > 0 || (context.oppGLCount ?? 0) > 0
        ? `You field ${context.myGLCount} Galactic Legend(s) vs their ${context.oppGLCount}.`
        : "";

    prompt = `Analyze this GAC matchup:
- Calculated victory probability: ${winPct}%
- ${gpStr}. ${glStr}
- No prior GAC history data available — assessment based on roster strength alone.
- I have prepared ${context.defenseSuggestionsCount} AI-generated defensive formation recommendations

Deliver a strategic assessment, acknowledge the win probability with precision, and counsel the Commander on their approach.`;
  }

  if (context.type === "attack_plan") {
    const winPct = Math.round((context.overallWinProbability ?? 0.5) * 100);
    const warnings = context.omicronWarnings?.length ?? 0;

    prompt = `Attack plan complete:
- Projected victory probability across all assignments: ${winPct}%
- ${context.assignmentsCount} attack assignments mapped for the visible zones
- Omicron-dependent matchups requiring attention: ${warnings}

Deliver a confident attack briefing. Note that the plan covers only revealed zones.`;
  }

  if (context.type === "defense_setup") {
    prompt = `Defense placement phase:
- ${context.defenseSuggestionsCount} AI-generated meta formations recommended

Counsel the Commander on defensive philosophy against this specific adversary.`;
  }

  try {
    const response = await openai.chat.completions.create({
      model: "gpt-4o-mini",
      max_tokens: 200,
      messages: [
        { role: "system", content: THRAWN_SYSTEM },
        { role: "user", content: prompt },
      ],
    });

    return response.choices[0]?.message?.content ?? fallbackCommentary(context);
  } catch (err) {
    logger.warn({ err }, "OpenAI call failed, using fallback Thrawn commentary");
    return fallbackCommentary(context);
  }
}

function fallbackCommentary(context: ThrawnContext): string {
  const winPct = Math.round(
    ((context.winProbability ?? context.overallWinProbability ?? 0.5)) * 100
  );

  if (context.type === "matchup") {
    if (winPct >= 65) {
      return `Commander, my analysis is complete. A ${winPct}% probability of victory — favorable odds, but overconfidence has undone greater commanders than this opponent. Deploy your defenses with precision, not arrogance.`;
    } else if (winPct >= 45) {
      return `Commander. The data presents a contest of near-equal strength at ${winPct}% in your favor. This adversary is not to be underestimated. Every placement decision will matter — choose deliberately.`;
    } else {
      return `Commander, the numbers do not lie: ${winPct}% probability of victory. A difficult engagement. However, I have faced worse odds through superior strategy. Study your formations carefully — efficiency will be the deciding factor.`;
    }
  }
  if (context.type === "attack_plan") {
    return `The assault plan is finalized, Commander. A ${winPct}% projected success rate across all assignments. Execute with discipline — hesitation costs banners, and banners win wars.`;
  }
  return `Commander, your defensive formations have been selected to counter this adversary's known tendencies. Deploy with confidence.`;
}

// ─── Shared types ──────────────────────────────────────────────────────────────

export interface IndexedChar {
  index: number;
  base_id: string;
  name: string;
  relic_tier: number;
  is_galactic_legend: boolean;
}

interface ResolvedTarget {
  characters: Array<{ base_id: string; name: string }>;
  leader_name: string | null;
  wall: number;
}

const WALL_ZONE_NAMES: Record<number, string> = {
  1: "Top W1",
  2: "Top W2",
  3: "Bottom W1",
  4: "Bottom W2",
};

// ─── GPT Attack Plan ─────────────────────────────────────────────────────────

export interface GPTAssignment {
  my_team: string[];
  my_leader: string | null;
  target_team: string[];
  target_leader: string | null;
  target_wall: number;
  win_rate: number;
  avg_banners: number;
  reasoning: string;
}

export interface CounterIntel {
  targetIndex: number;
  archetypeName: string;
  threatLevel: "extreme" | "high" | "medium" | "low";
  description: string;
  counters: Array<{
    counterTeamName: string;
    keyCharacters: string[];
    availableKeyChars: string[];
    hasKeyChars: boolean;
    notes: string;
    confidence: string;
    requirements?: string;
  }>;
}

export async function generateGPTAttackPlan(params: {
  myRoster: IndexedChar[];
  visibleTeams: ResolvedTarget[];
  format: "3v3" | "5v5";
  counterIntel?: CounterIntel[];
  liveThreatSummary?: string;
}): Promise<GPTAssignment[]> {
  const { myRoster, visibleTeams, format, counterIntel = [], liveThreatSummary } = params;
  const teamSize = format === "3v3" ? 3 : 5;

  const rosterLines = myRoster
    .map((c) => {
      const gl = c.is_galactic_legend ? " [GALACTIC LEGEND — cannot share team with another GL]" : "";
      const tier = c.relic_tier > 0 ? `R${c.relic_tier}` : `G${c.relic_tier ?? "?"}`;
      return `[${c.index}] ${c.name} (${tier})${gl}`;
    })
    .join("\n");

  const targetLines = visibleTeams
    .map((t, i) => {
      const zoneName = WALL_ZONE_NAMES[t.wall] ?? `Zone ${t.wall}`;
      const chars = t.characters.map((c) => c.name).join(", ");
      const lead = t.leader_name ? ` | Leader: ${t.leader_name}` : "";
      return `Target ${String.fromCharCode(65 + i)} — ${zoneName}${lead}: ${chars}`;
    })
    .join("\n");

  // Build meta counter intel block
  const intelBlock = counterIntel.length > 0
    ? "\n\nMETA COUNTER DATABASE (community-verified counter data — USE THIS to guide your assignments):\n" +
      counterIntel
        .map((intel) => {
          const letter = String.fromCharCode(65 + intel.targetIndex);
          const counterLines = intel.counters
            .slice(0, 3)
            .map((c, ci) => {
              const avail = c.availableKeyChars.length > 0
                ? ` ✓ Player HAS: ${c.availableKeyChars.join(", ")}`
                : " ✗ Player may lack key characters";
              const req = c.requirements ? ` [Req: ${c.requirements}]` : "";
              return `  ${ci + 1}. ${c.counterTeamName} — ${c.confidence.toUpperCase()} confidence${req}${avail}\n     Notes: ${c.notes}`;
            })
            .join("\n");
          return `Target ${letter} identified as: ${intel.archetypeName} (Threat: ${intel.threatLevel})\n${intel.description}\nKnown counters:\n${counterLines}`;
        })
        .join("\n\n")
    : "";

  const liveDataBlock = liveThreatSummary && liveThreatSummary !== "(no live data for these units)"
    ? `\n\nLIVE swgoh.gg THREAT DATA (current season — defense win rates from real battle data):\n${liveThreatSummary}\nNote: higher defense win rate = harder to beat. Use this to calibrate your win_rate estimates.`
    : "";

  const prompt = `You are an expert SWGOH Grand Arena Championships strategist. Generate the optimal attack plan.

MY AVAILABLE OFFENSE ROSTER (use roster numbers in your response — these characters are NOT on defense):
${rosterLines}

OPPONENT VISIBLE DEFENSE TEAMS:
${targetLines}
${intelBlock}${liveDataBlock}

CRITICAL RULES (game engine rules — violations will break the plan):
1. GALACTIC LEGENDS CANNOT BE ON THE SAME TEAM — this is an absolute game rule. Each team may have at most ONE [GALACTIC LEGEND].
2. Only use characters from MY ROSTER above, referenced by their [number].
3. Each team must have exactly ${teamSize} characters.
4. Each character can only appear ONCE across all teams (no reuse).
5. Assign exactly one of my teams to counter each opponent team shown above.
6. PRIORITIZE meta counter data above — if the player has characters marked ✓, build the counter team around them. The reasoning should reference the specific counter strategy.

Respond with valid JSON only — no other text:
{
  "assignments": [
    {
      "my_roster_numbers": [1, 5, 12, 18, 22],
      "target_team_index": 0,
      "win_rate": 0.72,
      "avg_banners": 70,
      "reasoning": "one-sentence explanation referencing the counter strategy used"
    }
  ]
}

win_rate: 0.0–1.0 float (use community counter data confidence to calibrate: high=0.70-0.85, medium=0.50-0.70, situational=0.40-0.55). avg_banners: integer 0–84. target_team_index: 0-based index matching the Target A/B/C above.`;

  const response = await openai.chat.completions.create({
    model: "gpt-4o-mini",
    max_tokens: 1500,
    response_format: { type: "json_object" },
    messages: [
      {
        role: "system",
        content: "You are a SWGOH GAC expert. Output only valid JSON matching the requested schema. Never put two Galactic Legends on the same team.",
      },
      { role: "user", content: prompt },
    ],
  });

  const raw = response.choices[0]?.message?.content ?? "{}";
  const parsed = JSON.parse(raw) as {
    assignments?: Array<{
      my_roster_numbers?: number[];
      target_team_index?: number;
      win_rate?: number;
      avg_banners?: number;
      reasoning?: string;
    }>;
  };

  const usedRosterIndices = new Set<number>();
  const assignments: GPTAssignment[] = [];

  for (const a of parsed.assignments ?? []) {
    const targetIdx = a.target_team_index ?? 0;
    const target = visibleTeams[targetIdx];
    if (!target) continue;

    const requestedNums = (a.my_roster_numbers ?? []);
    let hasGL = false;
    const teamChars: IndexedChar[] = [];

    for (const num of requestedNums) {
      if (usedRosterIndices.has(num)) continue;
      const char = myRoster.find((r) => r.index === num);
      if (!char) continue;
      if (char.is_galactic_legend && hasGL) continue;
      if (char.is_galactic_legend) hasGL = true;
      teamChars.push(char);
    }

    if (teamChars.length < teamSize) {
      for (const c of myRoster) {
        if (teamChars.length >= teamSize) break;
        if (usedRosterIndices.has(c.index)) continue;
        if (teamChars.some((t) => t.index === c.index)) continue;
        if (c.is_galactic_legend && hasGL) continue;
        if (c.is_galactic_legend) hasGL = true;
        teamChars.push(c);
      }
    }

    const finalTeam = teamChars.slice(0, teamSize);
    finalTeam.forEach((c) => usedRosterIndices.add(c.index));

    assignments.push({
      my_team: finalTeam.map((c) => c.base_id),
      my_leader: finalTeam[0]?.base_id ?? null,
      target_team: target.characters.map((c) => c.base_id),
      target_leader: target.characters[0]?.base_id ?? null,
      target_wall: target.wall,
      win_rate: Math.min(1, Math.max(0, a.win_rate ?? 0.5)),
      avg_banners: Math.min(84, Math.max(0, Math.round(a.avg_banners ?? 60))),
      reasoning: a.reasoning ?? "",
    });
  }

  return assignments;
}

// ─── GPT Defense Plan ─────────────────────────────────────────────────────────

export interface GPTDefenseSuggestion {
  characters: string[];
  leader: string | null;
  reason: string;
  estimated_difficulty: number;
}

export async function generateGPTDefensePlan(params: {
  myRoster: IndexedChar[];
  format: "3v3" | "5v5";
}): Promise<GPTDefenseSuggestion[]> {
  const { myRoster, format } = params;
  const teamCount = format === "3v3" ? 3 : 5;
  const teamSize = format === "3v3" ? 3 : 5;

  const rosterLines = myRoster
    .map((c) => {
      const gl = c.is_galactic_legend ? " [GALACTIC LEGEND]" : "";
      const tier = c.relic_tier > 0 ? `R${c.relic_tier}` : `G${c.relic_tier ?? "?"}`;
      return `[${c.index}] ${c.name} (${tier})${gl}`;
    })
    .join("\n");

  // Build a list of known hard-to-counter archetypes the player has characters for
  const rosterIdSet = new Set(myRoster.map((c) => c.base_id.toUpperCase()));
  const metaDefenseHints = META_COUNTERS
    .filter((arch) => arch.format === "both" || arch.format === format)
    .filter((arch) =>
      arch.threatLevel === "extreme" || arch.threatLevel === "high"
    )
    .filter((arch) =>
      arch.leadIds.some((id) => rosterIdSet.has(id.toUpperCase()))
    )
    .map((arch) => {
      const presentKey = arch.keyMembers.filter((id) => rosterIdSet.has(id.toUpperCase()));
      return `- ${arch.name} (Threat: ${arch.threatLevel}): ${arch.description}${presentKey.length > 0 ? ` Player has key members: ${presentKey.join(", ")}` : ""}`;
    });

  const metaHintBlock = metaDefenseHints.length > 0
    ? `\nMETA DEFENSE INTELLIGENCE (community-verified hard-to-counter teams this player can field):\n${metaDefenseHints.join("\n")}\nPRIORITIZE building these exact team compositions for defense.`
    : "";

  const prompt = `You are an expert SWGOH GAC strategist. Suggest the best ${teamCount} DEFENSE teams from this roster for ${format} GAC.

ROSTER:
${rosterLines}
${metaHintBlock}

RULES:
1. Each team must be a coherent meta composition (e.g., Jabba with Krrsantan + Boushh; JMK with Commander Ahsoka/clones; SLKR with First Order; Lord Vader with Piett/Dark Troopers).
2. GALACTIC LEGENDS cannot share a team. Max one GL per team.
3. Each character can appear at most ONCE across all teams.
4. Use exactly ${teamSize} characters per team.
5. Pick characters that are hard to counter on defense (GLs, high-relic meta leads).
6. Estimated_difficulty is how hard this team is to beat: 0.0 (easy) to 1.0 (nearly impossible). Use the threat level from the meta intelligence: extreme=0.90-1.0, high=0.75-0.90, medium=0.50-0.75.

Respond with valid JSON only:
{
  "teams": [
    {
      "roster_numbers": [1, 3, 7, 12, 18],
      "reason": "one sentence why this defends well, referencing the specific meta threat it poses",
      "estimated_difficulty": 0.85
    }
  ]
}`;

  try {
    const response = await openai.chat.completions.create({
      model: "gpt-4o-mini",
      max_tokens: 1200,
      response_format: { type: "json_object" },
      messages: [
        {
          role: "system",
          content: "You are a SWGOH GAC expert. Output only valid JSON. Never put two Galactic Legends on the same team.",
        },
        { role: "user", content: prompt },
      ],
    });

    const raw = response.choices[0]?.message?.content ?? "{}";
    const parsed = JSON.parse(raw) as {
      teams?: Array<{
        roster_numbers?: number[];
        reason?: string;
        estimated_difficulty?: number;
      }>;
    };

    const usedIndices = new Set<number>();
    const suggestions: GPTDefenseSuggestion[] = [];

    for (const t of parsed.teams ?? []) {
      const nums = t.roster_numbers ?? [];
      let hasGL = false;
      const chars: IndexedChar[] = [];

      for (const num of nums) {
        if (usedIndices.has(num)) continue;
        const char = myRoster.find((r) => r.index === num);
        if (!char) continue;
        if (char.is_galactic_legend && hasGL) continue;
        if (char.is_galactic_legend) hasGL = true;
        chars.push(char);
      }

      // Pad if needed
      if (chars.length < teamSize) {
        for (const c of myRoster) {
          if (chars.length >= teamSize) break;
          if (usedIndices.has(c.index)) continue;
          if (chars.some((x) => x.index === c.index)) continue;
          if (c.is_galactic_legend && hasGL) continue;
          if (c.is_galactic_legend) hasGL = true;
          chars.push(c);
        }
      }

      const finalChars = chars.slice(0, teamSize);
      finalChars.forEach((c) => usedIndices.add(c.index));

      if (finalChars.length > 0) {
        suggestions.push({
          characters: finalChars.map((c) => c.base_id),
          leader: finalChars[0]?.base_id ?? null,
          reason: t.reason ?? "Meta team composition — high defensive value",
          estimated_difficulty: Math.min(1, Math.max(0, t.estimated_difficulty ?? 0.6)),
        });
      }
    }

    return suggestions.slice(0, teamCount);
  } catch (err) {
    logger.warn({ err }, "GPT defense plan failed — using GP-based fallback");
    // GP-based fallback
    const used = new Set<string>();
    const fallback: GPTDefenseSuggestion[] = [];
    const glChars = myRoster.filter((c) => c.is_galactic_legend && !used.has(c.base_id));
    const nonGL = myRoster.filter((c) => !c.is_galactic_legend && !used.has(c.base_id));

    for (const gl of glChars.slice(0, teamCount)) {
      if (fallback.length >= teamCount) break;
      const team = [gl];
      used.add(gl.base_id);
      for (const c of nonGL) {
        if (team.length >= teamSize) break;
        if (used.has(c.base_id)) continue;
        team.push(c);
        used.add(c.base_id);
      }
      fallback.push({
        characters: team.map((c) => c.base_id),
        leader: gl.base_id,
        reason: `Galactic Legend anchor — high difficulty to clear`,
        estimated_difficulty: 0.8,
      });
    }

    while (fallback.length < teamCount) {
      const chunk = nonGL.filter((c) => !used.has(c.base_id)).slice(0, teamSize);
      if (chunk.length === 0) break;
      chunk.forEach((c) => used.add(c.base_id));
      fallback.push({
        characters: chunk.map((c) => c.base_id),
        leader: chunk[0]?.base_id ?? null,
        reason: `High relic team — strong defensive placement`,
        estimated_difficulty: 0.6,
      });
    }

    return fallback;
  }
}
