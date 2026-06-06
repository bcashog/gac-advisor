import { openai } from "@workspace/integrations-openai-ai-server";
import { logger } from "../../lib/logger";

export interface ParsedCounterEntry {
  defense_team_name: string;
  defense_characters: string[];
  counter_team_name: string;
  counter_characters: string[];
  win_rate: number | null;
  avg_banners: number | null;
  notes: string | null;
  confidence: "high" | "medium" | "low";
}

export interface ParseScreenshotResult {
  entries: ParsedCounterEntry[];
  summary: string;
  format: "3v3" | "5v5";
  raw_description: string;
}

const VISION_SYSTEM = `You are an expert Star Wars: Galaxy of Heroes analyst with encyclopedic knowledge of all characters by sight. You are analyzing screenshots from SWGOH to extract GAC counter data.

You know every character portrait in the game. When you see character portrait icons (small square images of character faces/helmets), you can identify them by name.

Common characters you will recognize:
- Jabba the Hutt (large green slug in throne)
- Krrsantan (black-furred Wookiee)  
- Lord Vader (black armor, red lightsaber)
- Supreme Leader Kylo Ren (black robes, cracked helmet)
- Jedi Master Kenobi (white/grey Jedi robes, older)
- Commander Ahsoka Tano (white hair, white robes)
- Sith Eternal Emperor / Palpatine (lightning, dark robes)
- Darth Malak (large armored Sith, jaw plate)
- Jedi Master Luke Skywalker (grey robes, older Luke)
- General Leia Organa / GL Leia (white outfit, older Leia)
- GL Rey (yellow lightsaber, white outfit)
- General Anakin Skywalker (brown Jedi robes, scar)
- Starkiller (black outfit, dual lightsabers)
- Doctor Aphra (brown jacket, archaeologist)
- Dark Trooper (grey armored droid)
- Admiral Piett (Imperial officer grey uniform)
- Captain Rex (phase 2 clone armor with blue markings)
- B1 Battle Droid (tan/beige thin droid)
- General Grievous (white 4-armed cyborg)

Be precise and complete. When you see win rate percentages, extract them exactly.`;

const VISION_PROMPT_COUNTERS = `Analyze this SWGOH screenshot. It appears to be from the swgoh.gg GAC counters page or a similar counter reference.

For each counter matchup visible, extract:
1. The DEFENSE team (the team being countered) — identify the lead character and all members you can see
2. The COUNTER team (the team used to beat the defense) — identify the lead and members
3. Win rate percentage if visible (convert to decimal: 75% → 0.75)
4. Average banners if visible
5. Any notes (omicron required indicators, video links mentioned, etc.)

Respond with valid JSON only:
{
  "raw_description": "plain description of what you see in the screenshot",
  "matchups": [
    {
      "defense_team_name": "Jabba the Hutt",
      "defense_characters": ["Jabba the Hutt", "Krrsantan", "Boushh Leia", "Rancor", "Bib Fortuna"],
      "counter_team_name": "Sith Eternal Emperor",
      "counter_characters": ["Sith Eternal Emperor", "Darth Malak", "Sith Trooper", "Sith Marauder"],
      "win_rate": 0.78,
      "avg_banners": 68,
      "notes": "Omicron required on SEE",
      "confidence": "high"
    }
  ]
}

If you cannot identify characters clearly, use your best guess and set confidence to "low" or "medium".
If the screenshot is not a SWGOH GAC counter screen, still extract whatever SWGOH battle information is present.`;

const VISION_PROMPT_BATTLE = `Analyze this SWGOH screenshot. It appears to be a battle result or post-battle screen.

Extract:
1. The DEFENSE team (the team that was being attacked) — identify all characters visible
2. The OFFENSE team (the team used to attack) — identify all characters visible
3. Whether the attack was a WIN or LOSS
4. Banners earned if visible
5. Any other relevant GAC battle context

Respond with valid JSON only:
{
  "raw_description": "plain description of what you see",
  "matchups": [
    {
      "defense_team_name": "the lead character name of the defense",
      "defense_characters": ["char1", "char2", "char3"],
      "counter_team_name": "the lead character name of the offense",
      "counter_characters": ["char1", "char2", "char3"],
      "win_rate": 1.0,
      "avg_banners": 72,
      "notes": "Personal battle result — won with full banners",
      "confidence": "high"
    }
  ]
}`;

export async function parseScreenshotWithVision(params: {
  imageBase64: string;
  format: "3v3" | "5v5";
  context?: string;
}): Promise<ParseScreenshotResult> {
  const { imageBase64, format, context } = params;

  const isBattleResult = context?.toLowerCase().includes("battle") ||
    context?.toLowerCase().includes("result") ||
    context?.toLowerCase().includes("post");

  const userPrompt = isBattleResult ? VISION_PROMPT_BATTLE : VISION_PROMPT_COUNTERS;
  const contextNote = context ? `\n\nAdditional context from user: ${context}` : "";

  const response = await openai.chat.completions.create({
    model: "gpt-4o",
    max_tokens: 2000,
    messages: [
      { role: "system", content: VISION_SYSTEM },
      {
        role: "user",
        content: [
          {
            type: "image_url",
            image_url: {
              url: `data:image/jpeg;base64,${imageBase64}`,
              detail: "high",
            },
          },
          {
            type: "text",
            text: userPrompt + contextNote,
          },
        ],
      },
    ],
  });

  const raw = response.choices[0]?.message?.content ?? "{}";

  let parsed: {
    raw_description?: string;
    matchups?: Array<{
      defense_team_name?: string;
      defense_characters?: string[];
      counter_team_name?: string;
      counter_characters?: string[];
      win_rate?: number | null;
      avg_banners?: number | null;
      notes?: string | null;
      confidence?: string;
    }>;
  };

  try {
    // Strip markdown code fences if present
    const cleaned = raw.replace(/^```(?:json)?\n?/m, "").replace(/\n?```$/m, "").trim();
    parsed = JSON.parse(cleaned);
  } catch {
    logger.warn({ raw }, "Failed to parse GPT vision response as JSON");
    parsed = { raw_description: raw, matchups: [] };
  }

  const entries: ParsedCounterEntry[] = (parsed.matchups ?? [])
    .filter((m) => m.defense_team_name && m.counter_team_name)
    .map((m) => ({
      defense_team_name: m.defense_team_name ?? "Unknown Defense",
      defense_characters: m.defense_characters ?? [],
      counter_team_name: m.counter_team_name ?? "Unknown Counter",
      counter_characters: m.counter_characters ?? [],
      win_rate: typeof m.win_rate === "number" ? Math.min(1, Math.max(0, m.win_rate)) : null,
      avg_banners: typeof m.avg_banners === "number" ? Math.round(m.avg_banners) : null,
      notes: m.notes ?? null,
      confidence: (["high", "medium", "low"].includes(m.confidence ?? "") ? m.confidence : "medium") as "high" | "medium" | "low",
    }));

  const winRateStr = entries.length > 0
    ? `${entries.length} counter matchup${entries.length !== 1 ? "s" : ""} extracted`
    : "no structured matchups detected";

  const summary = await generateThrawnSummary(entries, winRateStr, format);

  return {
    entries,
    summary,
    format,
    raw_description: parsed.raw_description ?? "Screenshot analyzed.",
  };
}

async function generateThrawnSummary(
  entries: ParsedCounterEntry[],
  extractionNote: string,
  format: "3v3" | "5v5"
): Promise<string> {
  if (entries.length === 0) {
    return `Commander. The intelligence report yielded no actionable counter data from this image. Ensure the screenshot clearly shows the GAC counters page with visible team compositions and statistics.`;
  }

  try {
    const matchupList = entries
      .slice(0, 5)
      .map((e) => `${e.counter_team_name} defeats ${e.defense_team_name}${e.win_rate ? ` at ${Math.round(e.win_rate * 100)}% win rate` : ""}`)
      .join("; ");

    const resp = await openai.chat.completions.create({
      model: "gpt-4o-mini",
      max_tokens: 150,
      messages: [
        {
          role: "system",
          content: `You are Grand Admiral Thrawn from Star Wars. Speak in his voice — measured, analytical, precise. 2-3 sentences max. Address the user as "Commander."`,
        },
        {
          role: "user",
          content: `Intelligence extraction complete: ${extractionNote} for ${format} GAC. Key matchups found: ${matchupList}. Deliver a brief tactical assessment of this counter intelligence.`,
        },
      ],
    });
    return resp.choices[0]?.message?.content ?? fallbackSummary(entries.length);
  } catch {
    return fallbackSummary(entries.length);
  }
}

function fallbackSummary(count: number): string {
  return `Commander. Intelligence extraction complete — ${count} counter matchup${count !== 1 ? "s" : ""} catalogued and integrated into your tactical database. This data will now inform your assault planning.`;
}
