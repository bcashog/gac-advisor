import { openai } from "@workspace/integrations-openai-ai-server";
import { logger } from "../../lib/logger";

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
- I have prepared ${context.defenseSuggestionsCount} defensive formation recommendations

Deliver a strategic assessment, acknowledge the win probability with precision, and counsel the Commander on their approach.`;
  }

  if (context.type === "attack_plan") {
    const winPct = Math.round((context.overallWinProbability ?? 0.5) * 100);
    const warnings = context.omicronWarnings?.length ?? 0;

    prompt = `Attack plan complete:
- Projected victory probability across all assignments: ${winPct}%
- ${context.assignmentsCount} attack assignments mapped for the visible walls
- Omicron-dependent matchups requiring attention: ${warnings}

Deliver a confident attack briefing. Note that the plan covers only revealed walls.`;
  }

  if (context.type === "defense_setup") {
    prompt = `Defense placement phase:
- ${context.defenseSuggestionsCount} formations recommended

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

interface IndexedChar {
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

export async function generateGPTAttackPlan(params: {
  myRoster: IndexedChar[];
  visibleTeams: ResolvedTarget[];
  format: "3v3" | "5v5";
}): Promise<GPTAssignment[]> {
  const { myRoster, visibleTeams, format } = params;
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
      const wallLabel = t.wall === 1 ? "Front Wall (W1)" : t.wall === 2 ? "Middle Wall (W2)" : `Wall ${t.wall}`;
      const chars = t.characters.map((c) => c.name).join(", ");
      const lead = t.leader_name ? ` | Leader: ${t.leader_name}` : "";
      return `Target ${String.fromCharCode(65 + i)} — ${wallLabel}${lead}: ${chars}`;
    })
    .join("\n");

  const prompt = `You are an expert SWGOH Grand Arena Championships strategist. Generate the optimal attack plan.

MY AVAILABLE OFFENSE ROSTER (use roster numbers in your response — these characters are NOT on defense):
${rosterLines}

OPPONENT VISIBLE DEFENSE TEAMS:
${targetLines}

CRITICAL RULES (game engine rules — violations will break the plan):
1. GALACTIC LEGENDS CANNOT BE ON THE SAME TEAM — this is an absolute game rule. Each team may have at most ONE [GALACTIC LEGEND].
2. Only use characters from MY ROSTER above, referenced by their [number].
3. Each team must have exactly ${teamSize} characters.
4. Each character can only appear ONCE across all teams (no reuse).
5. Assign exactly one of my teams to counter each opponent team shown above.
6. Use your knowledge of current SWGOH meta team compositions (e.g., Jabba leads with Krrsantan + Boushh Leia; SLKR leads with First Order; JMK leads with GAS/clones; etc.).

Respond with valid JSON only — no other text:
{
  "assignments": [
    {
      "my_roster_numbers": [1, 5, 12, 18, 22],
      "target_team_index": 0,
      "win_rate": 0.72,
      "avg_banners": 70,
      "reasoning": "one-sentence explanation"
    }
  ]
}

win_rate: 0.0–1.0 float. avg_banners: integer 0–84. target_team_index: 0-based index matching the Target A/B/C above.`;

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

    // Resolve roster numbers → characters, enforcing GL rule
    const requestedNums = (a.my_roster_numbers ?? []);
    let hasGL = false;
    const teamChars: IndexedChar[] = [];

    for (const num of requestedNums) {
      if (usedRosterIndices.has(num)) continue;
      const char = myRoster.find((r) => r.index === num);
      if (!char) continue;
      if (char.is_galactic_legend && hasGL) continue; // enforce GL rule
      if (char.is_galactic_legend) hasGL = true;
      teamChars.push(char);
    }

    // Pad team to full size if GPT short-changed us, still respecting GL rule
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
