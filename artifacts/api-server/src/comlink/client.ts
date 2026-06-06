import http from "http";
import { getComlinkUrl } from "./manager";
import { logger } from "../lib/logger";

async function comlinkPost<T>(path: string, payload: unknown): Promise<T> {
  const base = getComlinkUrl();
  if (!base) {
    throw Object.assign(new Error("Comlink is not ready"), { status: 503 });
  }
  return new Promise((resolve, reject) => {
    const body = JSON.stringify({ payload, enums: false });
    const req = http.request(
      `${base}${path}`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json", "Content-Length": Buffer.byteLength(body) },
      },
      (res) => {
        const chunks: Buffer[] = [];
        res.on("data", (d: Buffer) => chunks.push(d));
        res.on("end", () => {
          try {
            resolve(JSON.parse(Buffer.concat(chunks).toString()) as T);
          } catch (err) {
            reject(new Error("Comlink returned non-JSON"));
          }
        });
        res.on("error", reject);
      }
    );
    req.on("error", reject);
    req.setTimeout(15000, () => { req.destroy(); reject(new Error("Comlink timeout")); });
    req.write(body);
    req.end();
  });
}

interface ComlinkSeasonStatus {
  seasonId: string;
  eventInstanceId: string;
  league: string;
  wins: number;
  losses: number;
  seasonPoints: number;
  division: number;
  rank: number;
}

interface ComlinkPlayerResponse {
  name: string;
  allyCode: string;
  seasonStatus: ComlinkSeasonStatus[];
  pvpProfile: Array<{ tab: number; rank: number }>;
}

function formatLeague(league: string): string {
  return league.charAt(0) + league.slice(1).toLowerCase();
}

function formatSeasonId(seasonId: string): string {
  // e.g. "4zone_5v5_ga2_c3s1_78a" → "5v5 Season 78A"
  const m = seasonId.match(/(\d+v\d+).*?_(\d+[a-z])$/i);
  if (m) return `${m[1].toUpperCase()} Season ${m[2].toUpperCase()}`;
  return seasonId;
}

export interface GacSeasonProfile {
  name: string;
  ally_code: string;
  current_league: string | null;
  current_division: number | null;
  current_rank: number | null;
  recent_seasons: Array<{
    season: string;
    format: string;
    league: string;
    division: number;
    rank: number;
    season_points: number;
  }>;
}

export async function fetchGacSeasonProfile(allyCode: string): Promise<GacSeasonProfile> {
  const code = allyCode.replace(/[-\s]/g, "");
  try {
    const data = await comlinkPost<ComlinkPlayerResponse>("/player", { allyCode: code });
    const seasons = (data.seasonStatus ?? []).slice(-5).reverse(); // most recent first
    const current = seasons[0];

    return {
      name: data.name ?? allyCode,
      ally_code: code,
      current_league: current ? formatLeague(current.league) : null,
      current_division: current?.division ?? null,
      current_rank: current?.rank ?? null,
      recent_seasons: seasons.map((s) => ({
        season: formatSeasonId(s.seasonId),
        format: s.seasonId.includes("3v3") ? "3v3" : "5v5",
        league: formatLeague(s.league),
        division: s.division,
        rank: s.rank,
        season_points: s.seasonPoints,
      })),
    };
  } catch (err) {
    logger.warn({ err, allyCode }, "[comlink] fetchGacSeasonProfile failed");
    throw err;
  }
}
