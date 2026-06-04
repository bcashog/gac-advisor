import { logger } from "../../lib/logger";

const SWGOH_BASE = "https://swgoh.gg/api";

function normalizeAllyCode(code: string): string {
  return code.replace(/[-\s]/g, "");
}

async function swgohFetch<T>(path: string): Promise<T> {
  const url = `${SWGOH_BASE}${path}`;
  logger.debug({ url }, "swgoh.gg fetch");
  const res = await fetch(url, {
    headers: { "Accept": "application/json" },
    signal: AbortSignal.timeout(15000),
  });
  if (res.status === 404) {
    throw Object.assign(new Error("Player not found on swgoh.gg"), { status: 404 });
  }
  if (!res.ok) {
    throw Object.assign(new Error(`swgoh.gg error: ${res.status}`), { status: 502 });
  }
  return res.json() as Promise<T>;
}

// ─── Raw swgoh.gg shapes ───────────────────────────────────────────────────

interface RawUnit {
  data: {
    base_id: string;
    name: string;
    gear_level: number;
    relic_current_tier: number;
    power: number;
    omicron_abilities: string[];
    combat_type: number;
    url: string;
    image: string;
  };
}

interface RawPlayer {
  data: {
    ally_code: number;
    name: string;
    galactic_power: number;
    portrait_image?: string;
    title?: string;
  };
  units: RawUnit[];
}

interface RawGacGroup {
  player_defense: Array<{ squad: { base_id: string; player_leader_id?: string }[] }>;
  opponent_defense: Array<{ squad: { base_id: string; player_leader_id?: string }[] }>;
  player_offense: Array<{ squad: { base_id: string; player_leader_id?: string }[] }>;
  opponent_offense: Array<{ squad: { base_id: string; player_leader_id?: string }[] }>;
}

interface RawGacEvent {
  event_id: string;
  format: string;
  status: string;
  league_name?: string;
  division_number?: number;
  result?: string;
  opponent?: { player_name: string; ally_code: number };
  groups?: RawGacGroup[];
}

interface RawGacHistory {
  count: number;
  next: string | null;
  results: RawGacEvent[];
}

interface RawCounter {
  leader_base_id: string;
  counterpart_leader_base_id: string;
  squad_base_ids: string[];
  counterpart_squad_base_ids: string[];
  win_rate: number;
  avg_banners: number;
  count: number;
  is_squad: boolean;
}

// ─── Normalized domain types ───────────────────────────────────────────────

export interface Character {
  base_id: string;
  name: string;
  gear_level: number;
  relic_tier: number;
  power: number;
  omicrons: string[];
  image_url: string | null;
}

export interface Datacron {
  id: number;
  level: number;
  description: string | null;
  affinity: string | null;
}

export interface PlayerProfile {
  ally_code: string;
  name: string;
  galactic_power: number;
  characters: Character[];
  datacrons: Datacron[];
  portrait_image: string | null;
}

export interface GacTeam {
  characters: string[];
  leader: string | null;
}

export interface GacRound {
  event_id: string;
  opponent_name: string;
  result: "win" | "loss" | "unknown";
  format: "3v3" | "5v5";
  my_defense_teams: GacTeam[];
  opponent_defense_teams: GacTeam[];
  my_offense_teams: GacTeam[];
  opponent_offense_teams: GacTeam[];
}

export interface CounterEntry {
  defense_team: string[];
  defense_leader: string | null;
  offense_team: string[];
  offense_leader: string | null;
  win_rate: number;
  avg_banners: number | null;
  sample_size: number;
}

// ─── Fetch functions ────────────────────────────────────────────────────────

export async function fetchPlayerProfile(allyCode: string): Promise<PlayerProfile> {
  const code = normalizeAllyCode(allyCode);
  const raw = await swgohFetch<RawPlayer>(`/players/${code}/`);

  const characters: Character[] = raw.units
    .filter((u) => u.data.combat_type === 1)
    .map((u) => ({
      base_id: u.data.base_id,
      name: u.data.name,
      gear_level: u.data.gear_level,
      relic_tier: Math.max(0, u.data.relic_current_tier - 2),
      power: u.data.power,
      omicrons: u.data.omicron_abilities ?? [],
      image_url: u.data.image
        ? `https://swgoh.gg/static/img/chars/${u.data.image}`
        : null,
    }));

  return {
    ally_code: String(raw.data.ally_code),
    name: raw.data.name,
    galactic_power: raw.data.galactic_power,
    characters,
    datacrons: [],
    portrait_image: raw.data.portrait_image ?? null,
  };
}

export async function fetchPlayerHistory(allyCode: string): Promise<GacRound[]> {
  const code = normalizeAllyCode(allyCode);
  let raw: RawGacHistory;
  try {
    raw = await swgohFetch<RawGacHistory>(`/players/${code}/gac-history/?limit=20`);
  } catch (err: unknown) {
    const e = err as { status?: number };
    if (e.status === 404) throw err;
    logger.warn({ allyCode, err }, "GAC history fetch failed, returning empty");
    return [];
  }

  return (raw.results ?? []).map((ev): GacRound => {
    const squadsToTeam = (
      squads: Array<{ squad: { base_id: string; player_leader_id?: string }[] }>
    ): GacTeam[] =>
      (squads ?? []).map((s) => ({
        characters: s.squad.map((c) => c.base_id),
        leader: s.squad.find((c) => c.base_id === s.squad[0]?.player_leader_id)?.base_id ?? s.squad[0]?.base_id ?? null,
      }));

    const group = ev.groups?.[0];
    return {
      event_id: ev.event_id,
      opponent_name: ev.opponent?.player_name ?? "Unknown",
      result: ev.result === "win" ? "win" : ev.result === "loss" ? "loss" : "unknown",
      format: ev.format === "3v3" ? "3v3" : "5v5",
      my_defense_teams: squadsToTeam(group?.player_defense ?? []),
      opponent_defense_teams: squadsToTeam(group?.opponent_defense ?? []),
      my_offense_teams: squadsToTeam(group?.player_offense ?? []),
      opponent_offense_teams: squadsToTeam(group?.opponent_offense ?? []),
    };
  });
}

export async function fetchCounters(format: "3v3" | "5v5" = "5v5"): Promise<CounterEntry[]> {
  const squad = format === "3v3" ? "true" : "false";
  let raw: RawCounter[];
  try {
    raw = await swgohFetch<RawCounter[]>(`/gac-counters/?is_squad=${squad}&min_count=10`);
  } catch (err) {
    logger.warn({ err }, "Counter fetch failed, returning empty");
    return [];
  }

  return (raw ?? []).map((c): CounterEntry => ({
    defense_team: [c.counterpart_leader_base_id, ...c.counterpart_squad_base_ids],
    defense_leader: c.counterpart_leader_base_id,
    offense_team: [c.leader_base_id, ...c.squad_base_ids],
    offense_leader: c.leader_base_id,
    win_rate: c.win_rate,
    avg_banners: c.avg_banners ?? null,
    sample_size: c.count,
  }));
}
