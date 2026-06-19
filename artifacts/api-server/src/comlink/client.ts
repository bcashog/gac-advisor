import http from "http";
import { getComlinkUrl } from "./manager";
import { logger } from "../lib/logger";
import type { Character, PlayerProfile, Datacron } from "../routes/gac/swgoh";

// ─── Known Galactic Legends ────────────────────────────────────────────────
const GL_BASE_IDS = new Set([
  "SLKR",             // Supreme Leader Kylo Ren
  "GLREY",            // Rey
  "JMLUKE",           // Jedi Master Luke Skywalker
  "GLAHSOKATANO",     // Ahsoka Tano (GL)
  "LORDVADER",        // Lord Vader
  "JABBATHEHUTT",     // Jabba the Hutt
  "GLHONDO",          // Hondo Ohnaka
  "GRANDMASTEROBIWAN",// Grand Master Obi-Wan
  "HERMITYODA",       // Hermit Yoda
  "GLLEIA",           // Princess Leia (GL)
]);

// ─── Name map for common meta characters ──────────────────────────────────
const UNIT_NAMES: Record<string, string> = {
  // Galactic Legends
  SLKR: "Supreme Leader Kylo Ren", GLREY: "Rey (GL)",
  JMLUKE: "Jedi Master Luke Skywalker", GLAHSOKATANO: "Ahsoka Tano (GL)",
  LORDVADER: "Lord Vader", JABBATHEHUTT: "Jabba the Hutt",
  GLHONDO: "Hondo Ohnaka (GL)", GRANDMASTEROBIWAN: "Grand Master Obi-Wan",
  HERMITYODA: "Hermit Yoda", GLLEIA: "Princess Leia (GL)",
  GRANDMASTERLUKE: "Grand Master Luke Skywalker",
  // Jabba crime syndicate
  KRRSANTAN: "Black Krrsantan", BOUSHH: "Boushh (Leia)", BOBA: "Boba Fett",
  BOKATAN: "Bo-Katan Kryze", HK47: "HK-47", ENFYSNEST: "Enfys Nest",
  MANDO: "The Mandalorian", GROGU: "Grogu", KUIIL: "Kuiil",
  // First Order
  FIRSTORDEROFFICERMALE: "First Order Officer", FOSFTP: "First Order SF TIE Pilot",
  KYLORENMASKED: "Kylo Ren", GENERALHUXTFA: "General Hux",
  FIRSTORDERTROOPER: "First Order Stormtrooper", CAPITALEXECUTOR: "Executor",
  FOTROOPER: "First Order Stormtrooper",
  // Jedi / Republic
  JEDIKNIGHTLUKE: "Jedi Knight Luke", JEDIKNIGHTREVAN: "Jedi Knight Revan",
  JKANAKIN: "Jedi Knight Anakin", COMMANDERAHSOKA: "Commander Ahsoka",
  GRANDMASTERYODA: "Grand Master Yoda", QUIGONJINN: "Qui-Gon Jinn",
  GENERALSKYWALKER: "General Skywalker", CLONESERGEANTPHASELL: "Clone Sgt Phase I",
  ECHOCLONETROOPER: "Echo", ARCTROOPERS: "ARC Trooper", CLONETROOPERPHASE1: "Clone Trooper",
  REX: "Captain Rex", SHAAKTI: "Shaak Ti", PADMEAMIDALA: "Padmé Amidala",
  KITFISTO: "Kit Fisto", MACEWINDU: "Mace Windu", LUMINARA: "Luminara Unduli",
  BARRISSOFFEE: "Barriss Offee", AAYLA: "Aayla Secura",
  // Sith / Empire
  SITHASSASSIN: "Sith Assassin", SITHTROOPER: "Sith Trooper",
  DARTHMALAK: "Darth Malak", DARTHREVAN: "Darth Revan",
  DARTHSIDIOUS: "Darth Sidious", DARTHVADER: "Darth Vader",
  EMBO: "Embo", GRIEVOUS: "General Grievous", MAGMATROOPER: "Magma Trooper",
  ROYALGUARD: "Royal Guard", IMPERIALPROBEDROID: "Imperial Probe Droid",
  TARKIN: "Grand Moff Tarkin", PIETT: "Admiral Piett",
  DEATHTROOPER: "Death Trooper", RANGETROOPER: "Range Trooper",
  STORMTROOPER: "Stormtrooper", TFPTIE: "TIE Fighter Pilot",
  VEERS: "General Veers", DARKTROOPERS: "Dark Trooper",
  THRAWN: "Grand Admiral Thrawn", SHORETROOPER: "Shore Trooper",
  // Bounty Hunters
  BOSSK: "Bossk", DENGAR: "Dengar", IG88: "IG-88", JANGOFETT: "Jango Fett",
  BOBAFETTNEW: "Boba Fett (Scion)", CADSANE: "Cad Bane",
  // Rebel / Resistance
  DEATHTROOPER2: "Death Trooper (RWK)", CASSIANANDOR: "Cassian Andor",
  JYNGSO: "Jyn Erso", K2SO: "K-2SO", SCARIFREBEL: "Scarif Rebel",
  HANSOLO: "Han Solo", LEIA: "Princess Leia", CHEWBACCA: "Chewbacca",
  LANDOCALRISSIAN: "Lando Calrissian", LOBOT: "Lobot",
  FARMBOYLUKE: "Luke Skywalker (Farmboy)",
  REBELPILOTS: "Rebel Pilot", ANAKINKNIGHT: "Anakin (Knight)",
  // Ewoks
  CHIEFCHIRPA: "Chief Chirpa", LOGRAY: "Logray", PAPLOO: "Paploo",
  WICKET: "Wicket", EWOKSCOUT: "Ewok Scout", ELDEREWOK: "Elder Ewok",
  // Galactic Republic / Clone Wars
  YOUNGQUEENPADME: "Young Queen Padmé", SENATORIALPADME: "Senatorial Padmé",
  // Separatists
  DROIDEKA: "Droideka", B2SUPERBATTLEDROID: "B2 Super Battle Droid",
  B1BATTLEDROID: "B1 Battle Droid", ASSAJVENTRESS: "Asajj Ventress",
  COUNTDOOKU: "Count Dooku", NUTE: "Nute Gunray",
  // Bad Batch
  HUNTER: "Hunter", WRECKER: "Wrecker", TECHBBTEAM: "Tech", CROSSHAIR: "Crosshair",
  OMEGABADBACH: "Omega",
  // Mandalorian/CW
  SABINEWREN: "Sabine Wren", EZRABRIDGER: "Ezra Bridger", KANAN: "Kanan Jarrus",
  ZEBSREBELLION: "Zeb", HERAPILOT: "Hera Syndulla", CHOPPERS: "Chopper",
  ZEBS3: "Zeb (Season 3)", GREEFKARGA: "Greef Karga",
  // Nightsisters
  MOTHERTALZIN: "Mother Talzin", ZOMBIESISTER: "Zombie Sister",
  NIGHTSISTERACOLYTE: "Nightsister Acolyte", DAKA: "Old Daka",
  // Geonosians
  GEONOSIANBROODALPHA: "Geo Brood Alpha", GEOROYALGUARD: "Geo Royal Guard",
  GEOSOLDIER: "Geo Soldier", GEO_SPY: "Geo Spy", GEOSPY: "Geo Spy",
  // Rancor/Special
  MAGICKINGGAMORREAN: "Gamorrean Guard", TUSKENSHAMANESS: "Tusken Shaman",
  WAMPA: "Wampa", RANCOR: "The Rancor", RADDUS: "Admiral Raddus",
  // Inquisitors
  GRANDINQUISITOR: "Grand Inquisitor", FOURTHINQUISITOR: "Fourth Sister",
  FIFTHBROTHER: "Fifth Brother", SEVENTHSISTER: "Seventh Sister",
  // New
  BAZEMALBUS: "Baze Malbus", CHRRUT: "Chirrut Imwe",
  IMWE: "Chirrut Imwe", BAZEMALBU: "Baze Malbus",
};

function formatBaseId(baseId: string): string {
  const known = UNIT_NAMES[baseId.toUpperCase()];
  if (known) return known;
  return baseId
    .replace(/([a-z])([A-Z])/g, "$1 $2")
    .replace(/_/g, " ")
    .replace(/\b\w/g, (c) => c.toUpperCase());
}

function estimatePower(gearLevel: number, relicTier: number): number {
  if (gearLevel >= 13) {
    return 15000 + relicTier * 2500;
  }
  return Math.max(1000, gearLevel * 1200);
}

export async function comlinkPost<T>(path: string, payload: unknown): Promise<T> {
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

interface ComlinkRosterUnit {
  definitionId: string;
  currentTier: number;
  currentRarity: number;
  currentLevel: number;
  relic?: { currentTier: number };
}

interface ComlinkProfileStat {
  nameKey: string;
  value: string;
}

interface ComlinkFullPlayerResponse extends ComlinkPlayerResponse {
  rosterUnit: ComlinkRosterUnit[];
  profileStat: ComlinkProfileStat[];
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

export async function fetchPlayerProfile(allyCode: string): Promise<PlayerProfile> {
  const code = allyCode.replace(/[-\s]/g, "");
  const raw = await comlinkPost<ComlinkFullPlayerResponse>("/player", { allyCode: code });

  const gpStat = (raw.profileStat ?? []).find(
    (s) => s.nameKey === "STAT_GALACTIC_POWER_ACQUIRED_NAME"
  );
  const galacticPower = gpStat ? parseInt(gpStat.value, 10) : 0;

  // Ships have definitionId that contains "CAPITAL" or end in patterns like _SHIP.
  // We detect characters by excluding known ship patterns — all combat characters have
  // 7-star rarity (currentRarity=7) and a gear tier (currentTier 1-13).
  // Ships can have currentTier > 13 or rarity-based patterns differ.
  // Safest filter: only include units where currentTier <= 13 (character gear range).
  const characters: Character[] = (raw.rosterUnit ?? [])
    .filter((u) => {
      if (!u.definitionId) return false;
      const baseId = u.definitionId.split(":")[0] ?? "";
      // Ships in SWGOH have base_ids containing CAPITAL, XWING, FALCON, etc.
      // Simpler heuristic: characters have gear level 1-13; ships use a different tier scale.
      // Also exclude if gear tier is clearly out of range.
      return u.currentTier >= 1 && u.currentTier <= 13;
    })
    .map((u) => {
      const baseId = u.definitionId.split(":")[0] ?? u.definitionId;
      const gearLevel = u.currentTier ?? 1;
      // Comlink relic.currentTier: 1 = G13 no relic, 2 = R1, 3 = R2 …
      const relicCurrentTier = u.relic?.currentTier ?? 0;
      const displayRelic = relicCurrentTier >= 2 ? relicCurrentTier - 1 : 0;
      const power = estimatePower(gearLevel, displayRelic);
      const isGL = GL_BASE_IDS.has(baseId);

      return {
        base_id: baseId,
        name: formatBaseId(baseId),
        gear_level: gearLevel,
        relic_tier: displayRelic,
        power,
        omicrons: [],
        learned_omicrons: [],
        is_galactic_legend: isGL,
        image_url: `https://game-assets.swgoh.gg/textures/tex.charportrait_${baseId.toLowerCase()}.png`,
      } satisfies Character;
    })
    .sort((a, b) => b.power - a.power);

  const datacrons: Datacron[] = [];

  return {
    ally_code: raw.allyCode ?? code,
    name: raw.name ?? code,
    galactic_power: galacticPower,
    characters,
    datacrons,
    portrait_image: null,
    league_name: null,
    skill_rating: null,
  } satisfies PlayerProfile;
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
