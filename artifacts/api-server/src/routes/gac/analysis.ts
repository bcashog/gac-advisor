import type { PlayerProfile, GacRound, CounterEntry, GacTeam } from "./swgoh";

// ─── Known GAC omicrons (character base_id → omicron ability names) ────────
const GAC_OMICRON_MAP: Record<string, string[]> = {
  GRANDADMIRALTHRAWN: ["GRANDADMIRALTHRAWN_SPECIAL02"],
  SITHPALPATINE: ["SITHPALPATINE_SPECIAL01"],
  LORDVADER: ["LORDVADER_LEADER"],
  JABBATHEHUTT: ["JABBATHEHUTT_LEADER"],
  GRANDMASTERLUKE: ["GRANDMASTERLUKE_LEADER"],
  JEDIKNIGHTCAL: ["JEDIKNIGHTCAL_LEADER"],
  SEATROOPER: ["SEATROOPER_LEADER"],
  EXECUTOR: ["EXECUTORLEADER"],
  SUPREMELEADERKYLOREN: ["SUPREMELEADERKYLOREN_LEADER"],
  DARTHREVAN: ["DARTHREVAN_LEADER"],
  MALAKDARKJEDI: ["MALAKDARKJEDI_SPECIAL01"],
  GLREY: ["GLREY_LEADER"],
  SENATORREX: ["SENATORREX_LEADER"],
  BODHIROOK: ["BODHIROOK_SPECIAL01"],
};

// ─── Normalize a team to a sorted canonical key for matching ──────────────

function teamKey(chars: string[]): string {
  return [...chars].sort().join("|");
}

// ─── Defense pattern analysis ─────────────────────────────────────────────

export interface DefensePatternAnalysis {
  consistency_score: number;
  always_uses: string[];
  sometimes_uses: string[];
}

export function analyzeDefensePattern(history: GacRound[], format: "3v3" | "5v5"): DefensePatternAnalysis {
  const relevant = history.filter((r) => r.format === format);
  if (relevant.length === 0) {
    return { consistency_score: 0, always_uses: [], sometimes_uses: [] };
  }

  const leaderCounts: Record<string, number> = {};
  for (const round of relevant) {
    for (const team of round.opponent_defense_teams) {
      const leader = team.leader ?? team.characters[0];
      if (leader) leaderCounts[leader] = (leaderCounts[leader] ?? 0) + 1;
    }
  }

  const total = relevant.length;
  const alwaysUses = Object.entries(leaderCounts)
    .filter(([, count]) => count === total)
    .map(([id]) => id);
  const sometimesUses = Object.entries(leaderCounts)
    .filter(([, count]) => count > 1 && count < total)
    .map(([id]) => id);

  const uniqueLayouts = new Set(
    relevant.map((r) => r.opponent_defense_teams.map((t) => teamKey(t.characters)).sort().join(";;"))
  );
  const consistencyScore = alwaysUses.length > 0
    ? Math.max(0.3, 1 - (uniqueLayouts.size - 1) / Math.max(total, 1))
    : 0.1;

  return {
    consistency_score: Math.round(consistencyScore * 100) / 100,
    always_uses: alwaysUses,
    sometimes_uses: sometimesUses,
  };
}

// ─── Predict back wall from remaining roster ──────────────────────────────

export interface PredictedTeam {
  characters: string[];
  leader: string | null;
  confidence: number;
  wall: number;
}

export function predictBackWall(
  opponentProfile: PlayerProfile,
  visibleTeams: Array<{ characters: string[]; wall: number }>,
  history: GacRound[],
  format: "3v3" | "5v5",
  pattern: DefensePatternAnalysis
): PredictedTeam[] {
  const placed = new Set(visibleTeams.flatMap((t) => t.characters));
  const available = opponentProfile.characters
    .filter((c) => !placed.has(c.base_id))
    .sort((a, b) => b.power - a.power);

  const teamSize = format === "3v3" ? 3 : 5;

  const alwaysDefended = new Set(pattern.always_uses);
  const sometimesDefended = new Set(pattern.sometimes_uses);

  const predictions: PredictedTeam[] = [];
  const usedInPrediction = new Set<string>();

  const topCandidates = available.filter((c) => !usedInPrediction.has(c.base_id));

  const historicalGroups = history
    .filter((r) => r.format === format)
    .flatMap((r) => r.opponent_defense_teams)
    .filter((t) => !t.characters.some((id) => placed.has(id)));

  const teamScored = historicalGroups.map((team) => {
    const allAvailable = team.characters.every((id) => !placed.has(id) && !usedInPrediction.has(id));
    if (!allAvailable) return null;
    const leader = team.leader ?? team.characters[0] ?? null;
    const isAlways = leader ? alwaysDefended.has(leader) : false;
    const isSometimes = leader ? sometimesDefended.has(leader) : false;
    const confidence = isAlways ? 0.85 : isSometimes ? 0.6 : 0.35;
    return { team, confidence };
  }).filter(Boolean) as Array<{ team: GacTeam; confidence: number }>;

  for (const { team, confidence } of teamScored.slice(0, 3)) {
    if (predictions.length >= 3) break;
    const available2 = team.characters.every((id) => !usedInPrediction.has(id));
    if (!available2) continue;
    team.characters.forEach((id) => usedInPrediction.add(id));
    predictions.push({
      characters: team.characters,
      leader: team.leader,
      confidence,
      wall: 3,
    });
  }

  if (predictions.length < 2) {
    const chunk = topCandidates.filter((c) => !usedInPrediction.has(c.base_id)).slice(0, teamSize);
    if (chunk.length > 0) {
      chunk.forEach((c) => usedInPrediction.add(c.base_id));
      predictions.push({
        characters: chunk.map((c) => c.base_id),
        leader: chunk[0]?.base_id ?? null,
        confidence: 0.3,
        wall: 3,
      });
    }
  }

  return predictions;
}

// ─── Counter lookup ───────────────────────────────────────────────────────

export interface MatchedCounter {
  offense_team: string[];
  offense_leader: string | null;
  defense_leader: string | null;
  win_rate: number;
  avg_banners: number;
  sample_size: number;
  is_omicron_dependent: boolean;
  omicron_warning: string | null;
}

function teamOverlap(a: string[], b: string[]): number {
  const setB = new Set(b);
  return a.filter((id) => setB.has(id)).length / Math.max(a.length, b.length);
}

export function findBestCounter(
  defenseTeam: string[],
  myProfile: PlayerProfile,
  counters: CounterEntry[],
  usedTeams: Set<string>
): MatchedCounter | null {
  const myIds = new Set(myProfile.characters.map((c) => c.base_id));
  const myOmicrons = new Set(myProfile.characters.flatMap((c) => c.omicrons));

  const candidates = counters
    .filter((c) => {
      const overlap = teamOverlap(c.defense_team, defenseTeam);
      return overlap >= 0.5;
    })
    .filter((c) => {
      const key = teamKey(c.offense_team);
      if (usedTeams.has(key)) return false;
      return c.offense_team.every((id) => myIds.has(id));
    })
    .sort((a, b) => (b.win_rate * Math.log(b.sample_size + 1)) - (a.win_rate * Math.log(a.sample_size + 1)));

  if (candidates.length === 0) return null;

  const best = candidates[0];
  const leader = best.offense_leader;
  const omicronNames = leader ? (GAC_OMICRON_MAP[leader] ?? []) : [];
  const isOmicronDependent = omicronNames.some((abi) => {
    const abilityLower = abi.toLowerCase();
    return abilityLower.includes("gac") || abilityLower.includes("leader") || abilityLower.includes("special");
  });
  const hasOmicron = omicronNames.some((abi) => myOmicrons.has(abi));
  const omicronWarning = isOmicronDependent && !hasOmicron
    ? `This counter may require a GAC omicron on ${leader} that you may not have`
    : isOmicronDependent && hasOmicron
    ? `Omicron confirmed on ${leader} — counter is reliable`
    : null;

  return {
    offense_team: best.offense_team,
    offense_leader: best.offense_leader,
    defense_leader: best.defense_leader,
    win_rate: best.win_rate,
    avg_banners: best.avg_banners ?? 70,
    sample_size: best.sample_size,
    is_omicron_dependent: isOmicronDependent,
    omicron_warning: omicronWarning,
  };
}

// ─── Defense suggestions ──────────────────────────────────────────────────

export interface DefenseSuggestion {
  characters: string[];
  leader: string | null;
  reason: string;
  estimated_difficulty: number;
}

export function suggestMyDefense(
  myProfile: PlayerProfile,
  opponentHistory: GacRound[],
  counters: CounterEntry[],
  format: "3v3" | "5v5"
): DefenseSuggestion[] {
  const teamSize = format === "3v3" ? 3 : 5;

  const opponentOffenseLeaders = new Map<string, number>();
  opponentHistory
    .filter((r) => r.format === format)
    .flatMap((r) => r.opponent_offense_teams)
    .forEach((t) => {
      const leader = t.leader ?? t.characters[0];
      if (leader) opponentOffenseLeaders.set(leader, (opponentOffenseLeaders.get(leader) ?? 0) + 1);
    });

  const myIds = new Set(myProfile.characters.map((c) => c.base_id));

  const suggestions: DefenseSuggestion[] = [];
  const used = new Set<string>();

  const sortedOppLeaders = [...opponentOffenseLeaders.entries()]
    .sort(([, a], [, b]) => b - a)
    .slice(0, 6);

  for (const [oppLeader] of sortedOppLeaders) {
    const hardCounters = counters
      .filter((c) => {
        const defLeader = c.defense_leader;
        const overlap = teamOverlap(c.offense_team, [oppLeader, ...(c.offense_team.slice(1))]);
        return defLeader && !used.has(defLeader) && myIds.has(defLeader) && c.win_rate < 0.55 && overlap > 0.3;
      })
      .sort((a, b) => a.win_rate - b.win_rate);

    if (hardCounters.length > 0) {
      const counter = hardCounters[0];
      const defTeam = counter.defense_team.filter((id) => myIds.has(id)).slice(0, teamSize);
      if (defTeam.length >= teamSize - 1 && !defTeam.some((id) => used.has(id))) {
        defTeam.forEach((id) => used.add(id));
        suggestions.push({
          characters: defTeam,
          leader: counter.defense_leader,
          reason: `Hard to counter for opponents using ${oppLeader}-led offense (${Math.round((1 - counter.win_rate) * 100)}% defense win rate)`,
          estimated_difficulty: Math.round((1 - counter.win_rate) * 100) / 100,
        });
      }
    }

    if (suggestions.length >= 5) break;
  }

  const myTopChars = myProfile.characters
    .filter((c) => !used.has(c.base_id))
    .sort((a, b) => b.power - a.power);

  while (suggestions.length < 3 && myTopChars.length >= teamSize) {
    const chunk = myTopChars.filter((c) => !used.has(c.base_id)).slice(0, teamSize);
    if (chunk.length < teamSize) break;
    chunk.forEach((c) => used.add(c.base_id));
    suggestions.push({
      characters: chunk.map((c) => c.base_id),
      leader: chunk[0]?.base_id ?? null,
      reason: "High galactic power team — difficult to clear without preparation",
      estimated_difficulty: 0.6,
    });
  }

  return suggestions.slice(0, 5);
}

// ─── Win probability ──────────────────────────────────────────────────────

export function estimateWinProbability(
  myProfile: PlayerProfile,
  opponentProfile: PlayerProfile,
  myHistory: GacRound[],
  opponentHistory: GacRound[],
  counters: CounterEntry[],
  format: "3v3" | "5v5"
): number {
  const myGP = myProfile.galactic_power;
  const oppGP = opponentProfile.galactic_power;
  const gpRatio = myGP / Math.max(oppGP, 1);
  const gpScore = Math.min(0.65, Math.max(0.35, 0.5 + (gpRatio - 1) * 0.2));

  const myWins = myHistory.filter((r) => r.format === format && r.result === "win").length;
  const myTotal = myHistory.filter((r) => r.format === format).length;
  const myWinRate = myTotal > 0 ? myWins / myTotal : 0.5;

  const oppWins = opponentHistory.filter((r) => r.format === format && r.result === "win").length;
  const oppTotal = opponentHistory.filter((r) => r.format === format).length;
  const oppWinRate = oppTotal > 0 ? oppWins / oppTotal : 0.5;

  const myIds = new Set(myProfile.characters.map((c) => c.base_id));
  const oppTopIds = opponentProfile.characters
    .sort((a, b) => b.power - a.power)
    .slice(0, 10)
    .map((c) => c.base_id);

  let counterScore = 0.5;
  let counterCount = 0;
  for (const defId of oppTopIds.slice(0, 5)) {
    const available = counters
      .filter((c) => (c.defense_leader === defId || c.defense_team.includes(defId)))
      .filter((c) => c.offense_team.every((id) => myIds.has(id)));
    if (available.length > 0) {
      counterScore += 0.05;
      counterCount++;
    }
  }
  counterScore = Math.min(0.75, counterScore);
  void counterCount;

  const raw = gpScore * 0.35 + myWinRate * 0.25 + (1 - oppWinRate) * 0.15 + (counterScore - 0.5) * 0.5 + 0.3;
  return Math.round(Math.min(0.95, Math.max(0.05, raw)) * 100) / 100;
}

// ─── Opponent offense pattern extraction ─────────────────────────────────

export function extractOpponentOffensePatterns(history: GacRound[], format: "3v3" | "5v5"): string[] {
  const leaderCounts: Record<string, number> = {};
  history
    .filter((r) => r.format === format)
    .flatMap((r) => r.opponent_offense_teams)
    .forEach((t) => {
      const leader = t.leader ?? t.characters[0];
      if (leader) leaderCounts[leader] = (leaderCounts[leader] ?? 0) + 1;
    });

  return Object.entries(leaderCounts)
    .sort(([, a], [, b]) => b - a)
    .slice(0, 8)
    .map(([id]) => id);
}
