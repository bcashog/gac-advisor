import type { PlayerProfile, GacRound, CounterEntry } from "./swgoh";

// ─── Defense pattern analysis ─────────────────────────────────────────────

export interface DefensePatternAnalysis {
  consistency_score: number;
  always_uses: string[];
  sometimes_uses: string[];
}

export function analyzeDefensePattern(history: GacRound[], _format: "3v3" | "5v5"): DefensePatternAnalysis {
  if (history.length === 0) {
    return { consistency_score: 0, always_uses: [], sometimes_uses: [] };
  }

  const leaderCounts: Record<string, number> = {};
  for (const round of history) {
    for (const team of round.opponent_defense_teams) {
      const leader = team.leader ?? team.characters[0];
      if (leader) leaderCounts[leader] = (leaderCounts[leader] ?? 0) + 1;
    }
  }

  const total = history.length;
  const alwaysUses = Object.entries(leaderCounts)
    .filter(([, count]) => count === total)
    .map(([id]) => id);
  const sometimesUses = Object.entries(leaderCounts)
    .filter(([, count]) => count > 1 && count < total)
    .map(([id]) => id);

  const consistencyScore =
    alwaysUses.length > 0 ? Math.max(0.3, 1 - (total - alwaysUses.length) / Math.max(total, 1)) : 0.1;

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
  const usedInPrediction = new Set<string>();
  const predictions: PredictedTeam[] = [];

  // First: use historical defense teams if available
  if (history.length > 0) {
    const historicalGroups = history
      .flatMap((r) => r.opponent_defense_teams)
      .filter((t) => !t.characters.some((id) => placed.has(id)));

    const alwaysDefended = new Set(pattern.always_uses);
    const sometimesDefended = new Set(pattern.sometimes_uses);

    for (const team of historicalGroups) {
      if (predictions.length >= 3) break;
      const allAvailable = team.characters.every((id) => !placed.has(id) && !usedInPrediction.has(id));
      if (!allAvailable) continue;
      const leader = team.leader ?? team.characters[0] ?? null;
      const isAlways = leader ? alwaysDefended.has(leader) : false;
      const isSometimes = leader ? sometimesDefended.has(leader) : false;
      const confidence = isAlways ? 0.85 : isSometimes ? 0.6 : 0.35;
      team.characters.forEach((id) => usedInPrediction.add(id));
      predictions.push({ characters: team.characters, leader, confidence, wall: 3 });
    }
  }

  // Fallback: top GP characters not yet placed
  const teamsNeeded = format === "3v3" ? 3 : 2;
  while (predictions.length < teamsNeeded) {
    const chunk = available.filter((c) => !usedInPrediction.has(c.base_id)).slice(0, teamSize);
    if (chunk.length < Math.ceil(teamSize / 2)) break;
    chunk.forEach((c) => usedInPrediction.add(c.base_id));
    predictions.push({
      characters: chunk.map((c) => c.base_id),
      leader: chunk[0]?.base_id ?? null,
      confidence: 0.35,
      wall: 3,
    });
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

function teamKey(chars: string[]): string {
  return [...chars].sort().join("|");
}

export function findBestCounter(
  defenseTeam: string[],
  myProfile: PlayerProfile,
  counters: CounterEntry[],
  usedTeams: Set<string>
): MatchedCounter | null {
  const myIds = new Set(myProfile.characters.map((c) => c.base_id));
  const myLearnedOmicrons = new Set(myProfile.characters.flatMap((c) => c.learned_omicrons));

  const candidates = counters
    .filter((c) => teamOverlap(c.defense_team, defenseTeam) >= 0.5)
    .filter((c) => {
      const key = teamKey(c.offense_team);
      return !usedTeams.has(key) && c.offense_team.every((id) => myIds.has(id));
    })
    .sort(
      (a, b) =>
        b.win_rate * Math.log(b.sample_size + 1) - a.win_rate * Math.log(a.sample_size + 1)
    );

  if (candidates.length === 0) return null;

  const best = candidates[0];
  const leader = best.offense_leader;
  const leaderChar = myProfile.characters.find((c) => c.base_id === leader);
  const hasOmicronAbility = (leaderChar?.omicrons.length ?? 0) > 0;
  const hasLearnedOmicron = (leaderChar?.learned_omicrons.length ?? 0) > 0;
  const isOmicronDependent = hasOmicronAbility;

  let omicronWarning: string | null = null;
  if (isOmicronDependent && !hasLearnedOmicron && leader) {
    omicronWarning = `This counter requires a GAC omicron on ${leader} that you have not learned`;
  } else if (isOmicronDependent && hasLearnedOmicron && leader) {
    omicronWarning = `Omicron confirmed on ${leader} — counter is fully operational`;
  }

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

// ─── Defense suggestions (GP-based when no counter data) ─────────────────

export interface DefenseSuggestion {
  characters: string[];
  leader: string | null;
  reason: string;
  estimated_difficulty: number;
}

export function suggestMyDefense(
  myProfile: PlayerProfile,
  _opponentHistory: GacRound[],
  counters: CounterEntry[],
  format: "3v3" | "5v5"
): DefenseSuggestion[] {
  const teamSize = format === "3v3" ? 3 : 5;
  const suggestions: DefenseSuggestion[] = [];
  const used = new Set<string>();
  const myIds = new Set(myProfile.characters.map((c) => c.base_id));

  // If we have counter data, suggest hard-to-counter teams
  if (counters.length > 0) {
    // Find which of my teams have the lowest counter win rates
    const myTopLeaders = myProfile.characters.slice(0, 20).map((c) => c.base_id);

    for (const leaderId of myTopLeaders) {
      if (suggestions.length >= 5) break;
      if (used.has(leaderId)) continue;

      // Find counters that target this character
      const countersAgainstMe = counters.filter(
        (c) =>
          c.defense_leader === leaderId ||
          c.defense_team.includes(leaderId)
      );

      if (countersAgainstMe.length === 0) {
        // Nobody counters this — good defensive team
        const team = myProfile.characters
          .filter((c) => !used.has(c.base_id))
          .slice(0, teamSize);
        if (team.length >= teamSize - 1 && team[0]?.base_id === leaderId) {
          team.forEach((c) => used.add(c.base_id));
          suggestions.push({
            characters: team.map((c) => c.base_id),
            leader: leaderId,
            reason: `No common counters exist for ${leaderId}-led teams in this format`,
            estimated_difficulty: 0.75,
          });
        }
      } else {
        const bestCounter = countersAgainstMe.sort((a, b) => b.win_rate - a.win_rate)[0];
        const counterAvailable = bestCounter.offense_team.every((id) => myIds.has(id));
        if (!counterAvailable) {
          const team = myProfile.characters
            .filter((c) => !used.has(c.base_id) && (c.base_id === leaderId || true))
            .slice(0, teamSize);
          if (team.length >= teamSize - 1) {
            team.forEach((c) => used.add(c.base_id));
            suggestions.push({
              characters: team.map((c) => c.base_id),
              leader: leaderId,
              reason: `Opponent lacks the counter team (${bestCounter.offense_leader} lead) — strong defensive placement`,
              estimated_difficulty: Math.round((1 - bestCounter.win_rate) * 100) / 100,
            });
          }
        }
      }
    }
  }

  // GP-based fallback: suggest top power teams
  const galacticLegends = myProfile.characters.filter((c) => c.is_galactic_legend && !used.has(c.base_id));
  const highRelicChars = myProfile.characters.filter((c) => c.relic_tier >= 7 && !c.is_galactic_legend && !used.has(c.base_id));
  const remaining = myProfile.characters.filter((c) => !used.has(c.base_id));

  const pools = [galacticLegends, highRelicChars, remaining];

  for (const pool of pools) {
    if (suggestions.length >= 5) break;
    const available = pool.filter((c) => !used.has(c.base_id));
    if (available.length < teamSize) continue;
    const chunk = available.slice(0, teamSize);
    chunk.forEach((c) => used.add(c.base_id));
    const leader = chunk[0];
    const tierLabel = leader?.is_galactic_legend
      ? "Galactic Legend"
      : leader?.relic_tier >= 7
      ? `Relic ${leader.relic_tier}`
      : "High GP";
    suggestions.push({
      characters: chunk.map((c) => c.base_id),
      leader: chunk[0]?.base_id ?? null,
      reason: `${tierLabel} team — high power makes this difficult to clear for most opponents`,
      estimated_difficulty: leader?.is_galactic_legend ? 0.85 : leader?.relic_tier >= 7 ? 0.7 : 0.55,
    });
  }

  return suggestions.slice(0, 5);
}

// ─── Win probability ──────────────────────────────────────────────────────

export function estimateWinProbability(
  myProfile: PlayerProfile,
  opponentProfile: PlayerProfile,
  _myHistory: GacRound[],
  _opponentHistory: GacRound[],
  _counters: CounterEntry[],
  _format: "3v3" | "5v5"
): number {
  const myGP = myProfile.galactic_power;
  const oppGP = opponentProfile.galactic_power;
  const gpRatio = myGP / Math.max(oppGP, 1);

  // GP comparison — strongest signal we have without history
  const gpScore = Math.min(0.78, Math.max(0.22, 0.5 + (gpRatio - 1) * 0.35));

  // Galactic Legend advantage
  const myGLs = myProfile.characters.filter((c) => c.is_galactic_legend).length;
  const oppGLs = opponentProfile.characters.filter((c) => c.is_galactic_legend).length;
  const glBonus = (myGLs - oppGLs) * 0.04;

  // High relic advantage (R7+)
  const myHighRelic = myProfile.characters.filter((c) => c.relic_tier >= 7).length;
  const oppHighRelic = opponentProfile.characters.filter((c) => c.relic_tier >= 7).length;
  const relicBonus = Math.min(0.08, Math.max(-0.08, (myHighRelic - oppHighRelic) * 0.005));

  const raw = gpScore + glBonus + relicBonus;
  return Math.round(Math.min(0.92, Math.max(0.08, raw)) * 100) / 100;
}

// ─── Opponent offense pattern extraction ─────────────────────────────────

export function extractOpponentOffensePatterns(history: GacRound[], _format: "3v3" | "5v5"): string[] {
  if (history.length === 0) return [];

  const leaderCounts: Record<string, number> = {};
  history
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
