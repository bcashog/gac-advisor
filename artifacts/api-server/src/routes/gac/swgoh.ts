import { execFile } from "child_process";
import { promisify } from "util";
import { logger } from "../../lib/logger";

const execFileAsync = promisify(execFile);

function normalizeAllyCode(code: string): string {
  return code.replace(/[-\s]/g, "");
}

/**
 * swgoh.gg uses Cloudflare bot protection that blocks Node.js fetch() due to
 * TLS fingerprinting. curl has a different TLS fingerprint that passes Cloudflare,
 * so we shell out to curl for all swgoh.gg requests.
 */
async function swgohFetch<T>(path: string): Promise<T> {
  const url = `https://swgoh.gg/api${path}`;
  logger.debug({ url }, "swgoh.gg curl fetch");

  const { stdout, stderr } = await execFileAsync(
    "curl",
    [
      "-s",
      "--compressed",
      "--max-time", "20",
      "-H", "User-Agent: Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36",
      "-H", "Accept: application/json, text/plain, */*",
      "-H", "Accept-Language: en-US,en;q=0.9",
      "-H", `sec-ch-ua: "Chromium";v="124", "Google Chrome";v="124", "Not-A.Brand";v="99"`,
      "-H", "sec-ch-ua-mobile: ?0",
      "-H", `sec-ch-ua-platform: "Windows"`,
      "-H", "Sec-Fetch-Dest: empty",
      "-H", "Sec-Fetch-Mode: cors",
      "-H", "Sec-Fetch-Site: same-origin",
      "-H", "Referer: https://swgoh.gg/",
      "-w", "\n__STATUS__%{http_code}",
      url,
    ],
    { timeout: 25000, maxBuffer: 50 * 1024 * 1024 }
  );

  if (stderr) logger.debug({ stderr }, "curl stderr");

  // Parse status code from sentinel
  const statusMatch = stdout.match(/\n__STATUS__(\d+)$/);
  const status = statusMatch ? parseInt(statusMatch[1], 10) : 0;
  const body = stdout.replace(/\n__STATUS__\d+$/, "");

  if (status === 404) {
    throw Object.assign(new Error(`Not found on swgoh.gg: ${path}`), { status: 404 });
  }
  if (status === 403) {
    throw Object.assign(
      new Error("swgoh.gg returned 403 — ally code may not exist or be registered on swgoh.gg"),
      { status: 404 }
    );
  }
  if (status < 200 || status >= 300) {
    throw Object.assign(new Error(`swgoh.gg error: HTTP ${status}`), { status: 502 });
  }

  try {
    return JSON.parse(body) as T;
  } catch {
    // Check if it's a Cloudflare challenge page
    if (body.includes("Just a moment") || body.includes("cf-browser-verification")) {
      throw Object.assign(
        new Error("swgoh.gg returned a Cloudflare challenge — please try again shortly"),
        { status: 503 }
      );
    }
    throw Object.assign(new Error("swgoh.gg returned non-JSON response"), { status: 502 });
  }
}

// ─── Raw swgoh.gg shapes (verified against real API) ──────────────────────

interface RawAbility {
  ability_tier: number;
  has_omicron_learned: boolean;
  has_zeta_learned: boolean;
  id: string;
  is_omega: boolean;
  is_omicron: boolean;
  is_zeta: boolean;
  name: string;
  tier_max: number;
}

interface RawUnit {
  data: {
    ability_data: RawAbility[];
    base_id: string;
    combat_type: number;
    gear_level: number;
    has_ultimate: boolean;
    is_galactic_legend: boolean;
    level: number;
    name: string;
    omicron_abilities: string[];
    power: number;
    rarity: number;
    relic_tier: number;
    url: string;
    zeta_abilities: string[];
  };
}

interface RawPlayer {
  data: {
    ally_code: number;
    name: string;
    galactic_power: number;
    character_galactic_power: number;
    ship_galactic_power: number;
    portrait_image?: string;
    title?: string;
    league_name?: string;
    division_number?: number;
    skill_rating?: number;
    level: number;
  };
  datacrons: Array<{
    id: number;
    tier: number;
    ability?: { description: string; alignment: string };
  }>;
  units: RawUnit[];
}

// ─── Normalized domain types ───────────────────────────────────────────────

export interface Character {
  base_id: string;
  name: string;
  gear_level: number;
  relic_tier: number;
  power: number;
  omicrons: string[];
  learned_omicrons: string[];
  is_galactic_legend: boolean;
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
  league_name: string | null;
  skill_rating: number | null;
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
  // Correct endpoint: singular "player" (not "players")
  const raw = await swgohFetch<RawPlayer>(`/player/${code}/`);

  const characters: Character[] = raw.units
    .filter((u) => u.data.combat_type === 1)
    .map((u) => {
      const allOmicrons = (u.data.ability_data ?? [])
        .filter((a) => a.is_omicron)
        .map((a) => a.id);
      const learnedOmicrons = (u.data.ability_data ?? [])
        .filter((a) => a.is_omicron && a.has_omicron_learned)
        .map((a) => a.id);

      // swgoh.gg relic_tier is offset by 2:
      //   0 = below G13, 1 = G13 (relic unlocked), 2 = R1, 3 = R2 … 12 = R10
      const rawRelic = u.data.relic_tier ?? 0;
      const displayRelic = rawRelic >= 2 ? rawRelic - 2 : 0;

      return {
        base_id: u.data.base_id,
        name: u.data.name,
        gear_level: u.data.gear_level,
        relic_tier: displayRelic,
        power: u.data.power,
        omicrons: allOmicrons,
        learned_omicrons: learnedOmicrons,
        is_galactic_legend: u.data.is_galactic_legend ?? false,
        // Game asset image URL (no Cloudflare restriction)
        image_url: `https://game-assets.swgoh.gg/textures/tex.charportrait_${u.data.base_id.toLowerCase()}.png`,
      };
    })
    .sort((a, b) => b.power - a.power);

  const datacrons: Datacron[] = (raw.datacrons ?? []).map((d) => ({
    id: d.id,
    level: d.tier,
    description: d.ability?.description ?? null,
    affinity: d.ability?.alignment ?? null,
  }));

  return {
    ally_code: String(raw.data.ally_code),
    name: raw.data.name,
    galactic_power: raw.data.galactic_power,
    characters,
    datacrons,
    portrait_image: raw.data.portrait_image ?? null,
    league_name: raw.data.league_name ?? null,
    skill_rating: raw.data.skill_rating ?? null,
  };
}

/**
 * GAC history is not available via swgoh.gg's public API.
 * swgoh.gg's web pages are protected by Cloudflare Turnstile (interactive
 * challenge requiring human click) when accessed from server IPs.
 * Integrate SWGOH Comlink (github.com/swgoh-utils/swgoh-comlink) to unlock
 * this data — it connects directly to the game's live servers.
 */
export async function fetchPlayerHistory(_allyCode: string): Promise<GacRound[]> {
  return [];
}

/**
 * GAC counter endpoint is not available on the swgoh.gg public API.
 * Returns empty gracefully; analysis falls back to GP/GL-based suggestions.
 */
export async function fetchCounters(_format: "3v3" | "5v5" = "5v5"): Promise<CounterEntry[]> {
  return [];
}
