import { openai } from "@workspace/integrations-openai-ai-server";
import { logger } from "../../lib/logger";

const THRAWN_SYSTEM = `You are Grand Admiral Thrawn, the brilliant Chiss military strategist from Star Wars. 
You are advising a commander on Grand Arena Championship strategy in the mobile game Star Wars: Galaxy of Heroes.

Speak EXACTLY as Thrawn does: measured, calculating, precise. You reference art, strategy, and an opponent's weaknesses as revealed through careful study. You are never emotional. You are never uncertain — only "working with available data." You sometimes quote military strategists.

Keep responses concise but impactful: 2-5 sentences. Never use emojis. Never use casual language. Address the commander directly as "Commander."

You are analyzing battle data and providing strategic counsel.`;

interface ThrawnContext {
  type: "matchup" | "attack_plan" | "defense_setup";
  winProbability?: number;
  myGP?: number;
  opponentGP?: number;
  topOffensePatterns?: string[];
  consistencyScore?: number;
  defenseSuggestionsCount?: number;
  assignmentsCount?: number;
  omicronWarnings?: string[];
  overallWinProbability?: number;
  predictedBackWall?: boolean;
}

export async function generateThrawnCommentary(context: ThrawnContext): Promise<string> {
  let prompt = "";

  if (context.type === "matchup") {
    const winPct = Math.round((context.winProbability ?? 0.5) * 100);
    const gpDiff = (context.myGP ?? 0) - (context.opponentGP ?? 0);
    const gpStr = gpDiff > 0
      ? `Your galactic power exceeds theirs by ${gpDiff.toLocaleString()}`
      : `Their galactic power exceeds yours by ${Math.abs(gpDiff).toLocaleString()}`;
    const patterns = context.topOffensePatterns?.slice(0, 3).join(", ") ?? "unknown teams";
    const consistency = Math.round((context.consistencyScore ?? 0) * 100);

    prompt = `Analyze this GAC matchup situation:
- Calculated win probability: ${winPct}%
- ${gpStr}
- Opponent consistently uses these teams on offense: ${patterns}
- Opponent defense consistency rating: ${consistency}% (higher = they use the same defense every round)
- I have identified ${context.defenseSuggestionsCount ?? 0} optimal defensive formations for you

Provide strategic assessment and brief counsel on approach. Acknowledge the win probability with Thrawn's characteristic precision.`;
  }

  if (context.type === "attack_plan") {
    const winPct = Math.round((context.overallWinProbability ?? 0.5) * 100);
    const warnings = context.omicronWarnings?.length ?? 0;

    prompt = `An attack plan has been calculated:
- Overall victory probability: ${winPct}%
- Number of attack assignments mapped: ${context.assignmentsCount ?? 0}
- ${context.predictedBackWall ? "The enemy's hidden rear defense has been predicted from their collection" : "The rear wall composition remains partially uncertain"}
- Omicron-sensitive matchups requiring attention: ${warnings}

Deliver the attack briefing with strategic confidence. If omicron warnings exist, note them with appropriate precision.`;
  }

  if (context.type === "defense_setup") {
    prompt = `Defense placement phase initiated.
- Opponent's offensive habits have been analyzed across recent rounds
- ${context.defenseSuggestionsCount ?? 0} defensive formations recommended based on countering their tendencies
- Consistency of their own defense: ${Math.round((context.consistencyScore ?? 0) * 100)}%

Counsel the Commander on the philosophy of defensive placement against this specific adversary.`;
  }

  try {
    const response = await openai.chat.completions.create({
      model: "gpt-5-mini",
      max_completion_tokens: 200,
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
  const winPct = Math.round(((context.winProbability ?? context.overallWinProbability ?? 0.5)) * 100);

  if (context.type === "matchup") {
    return `Commander, I have studied this opponent carefully. The probability of victory stands at ${winPct}%. Every enemy reveals themselves through their offensive choices — and this one is no different. Place your defenses with precision.`;
  }
  if (context.type === "attack_plan") {
    return `The attack assignments are clear, Commander. A ${winPct}% probability of total victory — acceptable, provided you execute with discipline. Study each assignment before committing. Hesitation is the enemy of banners.`;
  }
  return `Commander, the data is in. I have identified the optimal formations to frustrate this opponent's known offensive strategies. Deploy as advised — the enemy cannot counter what they have never studied.`;
}
