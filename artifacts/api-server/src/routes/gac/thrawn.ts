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
    const noHistory = context.noHistoryData
      ? "No prior GAC history is available for this opponent — assessment based on roster strength alone."
      : "";

    prompt = `Analyze this GAC matchup:
- Calculated victory probability: ${winPct}%
- ${gpStr}. ${glStr}
- ${noHistory || `Opponent offense patterns identified: ${context.topOffensePatterns?.slice(0, 3).join(", ") || "none on record"}`}
- I have prepared ${context.defenseSuggestionsCount} defensive formation recommendations

Deliver a strategic assessment, acknowledge the win probability with precision, and counsel the Commander on their approach.`;
  }

  if (context.type === "attack_plan") {
    const winPct = Math.round((context.overallWinProbability ?? 0.5) * 100);
    const warnings = context.omicronWarnings?.length ?? 0;

    prompt = `Attack plan complete:
- Projected victory probability across all assignments: ${winPct}%
- ${context.assignmentsCount} attack assignments have been mapped
- ${context.predictedBackWall ? "The enemy's concealed rear defense has been predicted from their roster" : "The enemy rear remains uncharted — assignments cover known positions only"}
- Omicron-dependent matchups requiring attention: ${warnings}

Deliver a confident attack briefing. If there are omicron warnings, note the risk with characteristic precision.`;
  }

  if (context.type === "defense_setup") {
    prompt = `Defense placement phase:
- ${context.defenseSuggestionsCount} formations recommended
- Opponent GAC history consistency: ${Math.round((context.consistencyScore ?? 0) * 100)}%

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
    return `The assault plan is finalized, Commander. A ${winPct}% projected success rate across all assignments. Execute with discipline — hesitation costs banners, and banners win wars. Study each counter before committing.`;
  }
  return `Commander, your defensive formations have been selected to counter this adversary's known tendencies. Deploy with confidence. An enemy who cannot clear your defense is an enemy already half-defeated.`;
}
