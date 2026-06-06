/**
 * Scrapes swgoh.gg GAC counters season page using Cheerio.
 *
 * The per-character counter pages (/gac/counters/UNIT/) trigger Cloudflare managed
 * challenge. However the season index page (/gac/counters/season/<ID>/) passes
 * through curl's TLS bypass and contains the full defense team list with seen/win%.
 *
 * Data available per team:
 *   - base_id  — character ID (e.g. "JABBATHEHUTT")
 *   - seen     — number of times placed on defense this season
 *   - win_rate — fraction the defense *wins* (1 - offense_win_rate)
 *                 Note: swgoh.gg shows offense win% on the per-unit page but
 *                 the season index shows defense win% (74% = defense wins 74%)
 *
 * Cache: refreshes once per day per season format (3v3 / 5v5).
 */

import { execFile } from "child_process";
import { promisify } from "util";
import * as cheerio from "cheerio";
import { logger } from "../lib/logger";

const execFileAsync = promisify(execFile);

// ─── Types ────────────────────────────────────────────────────────────────────

export interface DefenseThreatEntry {
  base_id: string;
  seen: number;      // raw seen count (115000 for "115K")
  win_rate: number;  // defense win rate 0–1 (0.74 for "74%")
  season_id: string;
  format: "3v3" | "5v5";
}

export interface SeasonInfo {
  season_id: string;
  format: "3v3" | "5v5";
  label: string;     // e.g. "Season 79 - 3v3"
}

// ─── Cache ────────────────────────────────────────────────────────────────────

interface CacheEntry {
  data: DefenseThreatEntry[];
  fetched_at: number;
}

const CACHE_TTL_MS = 12 * 60 * 60 * 1000; // 12 hours
const cache = new Map<string, CacheEntry>();

// ─── HTTP (curl bypass) ───────────────────────────────────────────────────────

async function swgohHtmlFetch(path: string): Promise<string> {
  const url = `https://swgoh.gg${path}`;
  logger.debug({ url }, "[scraper] fetching");

  const { stdout } = await execFileAsync(
    "curl",
    [
      "-s",
      "--compressed",
      "--max-time", "30",
      "-H", "User-Agent: Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36",
      "-H", "Accept: text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8",
      "-H", "Accept-Language: en-US,en;q=0.9",
      "-H", "Cache-Control: max-age=0",
      "-H", "Connection: keep-alive",
      "-H", "Sec-Fetch-Dest: document",
      "-H", "Sec-Fetch-Mode: navigate",
      "-H", "Sec-Fetch-Site: none",
      "-w", "\n__STATUS__%{http_code}",
      url,
    ],
    { timeout: 35000, maxBuffer: 20 * 1024 * 1024 }
  );

  const statusMatch = stdout.match(/\n__STATUS__(\d+)$/);
  const status = statusMatch ? parseInt(statusMatch[1], 10) : 0;
  const body = stdout.replace(/\n__STATUS__\d+$/, "");

  if (status === 403 && body.includes("cf_chl_opt")) {
    throw Object.assign(
      new Error("swgoh.gg Cloudflare challenge — page is bot-protected"),
      { status: 503 }
    );
  }
  if (status < 200 || status >= 300) {
    throw Object.assign(
      new Error(`swgoh.gg returned HTTP ${status}`),
      { status: 502 }
    );
  }
  return body;
}

// ─── Season discovery ─────────────────────────────────────────────────────────

let cachedSeasons: SeasonInfo[] | null = null;
let seasonsFetchedAt = 0;

export async function getLatestSeasons(): Promise<SeasonInfo[]> {
  const now = Date.now();
  if (cachedSeasons && now - seasonsFetchedAt < CACHE_TTL_MS) {
    return cachedSeasons;
  }

  const html = await swgohHtmlFetch("/gac/counters/");
  const $ = cheerio.load(html);

  const seasons: SeasonInfo[] = [];

  // Season links are in <a href="/gac/counters/season/<ID>/"> elements
  $("a[href*='/gac/counters/season/']").each((_, el) => {
    const href = $(el).attr("href") ?? "";
    const text = $(el).text().trim();
    const seasonMatch = href.match(/\/gac\/counters\/season\/([^/]+)\//);
    if (!seasonMatch) return;

    const season_id = seasonMatch[1];
    // Odd season numbers = 3v3, even = 5v5
    const numMatch = season_id.match(/SEASON_(\d+)/i);
    const num = numMatch ? parseInt(numMatch[1], 10) : 0;
    const format: "3v3" | "5v5" = num % 2 !== 0 ? "3v3" : "5v5";

    if (!seasons.find((s) => s.season_id === season_id)) {
      seasons.push({ season_id, format, label: text });
    }
  });

  // Sort by season number descending (highest = most recent)
  seasons.sort((a, b) => {
    const aNum = parseInt(a.season_id.match(/SEASON_(\d+)/i)?.[1] ?? "0", 10);
    const bNum = parseInt(b.season_id.match(/SEASON_(\d+)/i)?.[1] ?? "0", 10);
    return bNum - aNum;
  });

  cachedSeasons = seasons;
  seasonsFetchedAt = now;
  logger.info({ count: seasons.length, latest: seasons[0]?.season_id }, "[scraper] seasons discovered");
  return seasons;
}

export async function getLatestSeasonId(format: "3v3" | "5v5"): Promise<string | null> {
  const seasons = await getLatestSeasons();
  return seasons.find((s) => s.format === format)?.season_id ?? null;
}

// ─── Seen count parser ("115K" → 115000, "82.3K" → 82300, "1.2M" → 1200000) ──

function parseSeenCount(raw: string): number {
  const s = raw.trim().replace(/,/g, "");
  const num = parseFloat(s);
  if (isNaN(num)) return 0;
  if (s.endsWith("M")) return Math.round(num * 1_000_000);
  if (s.endsWith("K")) return Math.round(num * 1_000);
  return Math.round(num);
}

function parseWinRate(raw: string): number {
  const s = raw.trim().replace("%", "");
  const num = parseFloat(s);
  if (isNaN(num)) return 0;
  return Math.min(1, Math.max(0, num / 100));
}

// ─── Season page scraper ──────────────────────────────────────────────────────

async function scrapeSeasonPage(seasonId: string, format: "3v3" | "5v5"): Promise<DefenseThreatEntry[]> {
  const html = await swgohHtmlFetch(`/gac/counters/season/${seasonId}/`);
  const $ = cheerio.load(html);

  const entries: DefenseThreatEntry[] = [];

  // Each defense team sits in a .panel.panel--size-sm block.
  // Structure:
  //   .panel--size-sm
  //     [data-unit-def-tooltip-app="UNIT_ID"]   ← base_id
  //     .font-bold × 2                           ← seen count, then win%
  //     a[href*="/gac/counters/UNIT/"]           ← confirms which unit

  $(".panel--size-sm").each((_, panel) => {
    const portrait = $(panel).find("[data-unit-def-tooltip-app]").first();
    const base_id = portrait.attr("data-unit-def-tooltip-app");
    if (!base_id) return;

    const boldDivs = $(panel).find(".font-bold");
    const seenRaw = boldDivs.eq(0).text().trim();
    const winRaw = boldDivs.eq(1).text().trim();

    const seen = parseSeenCount(seenRaw);
    const win_rate = parseWinRate(winRaw);

    if (seen === 0 && win_rate === 0) return; // skip empty/malformed rows

    entries.push({ base_id, seen, win_rate, season_id: seasonId, format });
  });

  logger.info(
    { seasonId, count: entries.length, top3: entries.slice(0, 3).map((e) => e.base_id) },
    "[scraper] season page scraped"
  );

  return entries;
}

// ─── Public API ───────────────────────────────────────────────────────────────

export async function getDefenseThreatData(format: "3v3" | "5v5"): Promise<DefenseThreatEntry[]> {
  const seasonId = await getLatestSeasonId(format);
  if (!seasonId) {
    logger.warn({ format }, "[scraper] no season ID found");
    return [];
  }

  const cacheKey = `${format}:${seasonId}`;
  const cached = cache.get(cacheKey);
  if (cached && Date.now() - cached.fetched_at < CACHE_TTL_MS) {
    logger.debug({ cacheKey, count: cached.data.length }, "[scraper] cache hit");
    return cached.data;
  }

  try {
    const data = await scrapeSeasonPage(seasonId, format);
    cache.set(cacheKey, { data, fetched_at: Date.now() });
    return data;
  } catch (err) {
    logger.error({ err, seasonId }, "[scraper] scrape failed");
    // Return stale cache if available
    if (cached) {
      logger.warn({ cacheKey }, "[scraper] returning stale cache due to error");
      return cached.data;
    }
    return [];
  }
}

/**
 * Returns threat data as a map from base_id → entry for fast lookups.
 */
export async function getDefenseThreatMap(format: "3v3" | "5v5"): Promise<Map<string, DefenseThreatEntry>> {
  const data = await getDefenseThreatData(format);
  return new Map(data.map((e) => [e.base_id, e]));
}

/**
 * Format a concise threat summary for a list of base_ids, for GPT context.
 * Returns a string like:
 *   JABBATHEHUTT: defense win 74%, seen 82K times this season
 *   GLREY: defense win 69%, seen 115K times this season
 */
export function formatThreatSummary(
  baseIds: string[],
  threatMap: Map<string, DefenseThreatEntry>
): string {
  const lines = baseIds
    .map((id) => {
      const e = threatMap.get(id);
      if (!e) return null;
      const seen = e.seen >= 1000 ? `${Math.round(e.seen / 1000)}K` : String(e.seen);
      return `${id}: defense win rate ${Math.round(e.win_rate * 100)}%, seen ${seen}x this season`;
    })
    .filter((l): l is string => l !== null);

  return lines.length > 0 ? lines.join("\n") : "(no live data for these units)";
}
