/**
 * Meta squad compositions for SWGOH GAC.
 * When a leader is selected in TeamBuilder, matching teammates are boosted to the top of the roster list.
 * Uses case-insensitive substring matching on character names.
 */
export interface MetaLead {
  leaderKeywords: string[];
  teammateKeywords: string[];
}

export const META_LEADS: MetaLead[] = [
  {
    leaderKeywords: ["jedi master kenobi", "jmk"],
    teammateKeywords: [
      "commander ahsoka",
      "ahsoka tano",
      "general skywalker",
      "padme",
      "clone sergeant",
      "arc trooper",
      "ct-",
      "clone",
    ],
  },
  {
    leaderKeywords: ["supreme leader kylo", "slkr"],
    teammateKeywords: [
      "first order",
      "general pryde",
      "captain phasma",
      "hux",
      "tie fighter pilot",
      "kylo ren (unmasked)",
    ],
  },
  {
    leaderKeywords: ["jabba"],
    teammateKeywords: [
      "krrsantan",
      "boushh",
      "skiff guard",
      "tusken",
      "bib fortuna",
      "gamorrean",
    ],
  },
  {
    leaderKeywords: ["lord vader"],
    teammateKeywords: [
      "admiral piett",
      "magmatrooper",
      "dark trooper",
      "snowtrooper",
      "stormtrooper",
    ],
  },
  {
    leaderKeywords: ["jedi master luke", "jmls"],
    teammateKeywords: [
      "jedi knight luke",
      "princess leia",
      "han solo",
      "artoo",
      "old ben",
      "r2-d2",
    ],
  },
  {
    leaderKeywords: ["leia organa"],
    teammateKeywords: [
      "r2-d2",
      "han solo",
      "chewbacca",
      "c-3po",
      "rebel",
      "finn",
    ],
  },
  {
    leaderKeywords: ["pirate king hondo"],
    teammateKeywords: [
      "kuiil",
      "cara dune",
      "greef",
      "the mandalorian",
      "mando",
      "bounty hunter wookie",
      "fennec",
    ],
  },
  {
    leaderKeywords: ["rey"],
    teammateKeywords: [
      "hermit yoda",
      "jedi knight revan",
      "jedi master kenobi",
      "grand master yoda",
    ],
  },
  {
    leaderKeywords: ["sith eternal", "sith palpatine", "sep"],
    teammateKeywords: [
      "malak",
      "darth revan",
      "hk-47",
      "bastila",
      "sith trooper",
      "darth sion",
    ],
  },
  {
    leaderKeywords: ["ahsoka tano (fulcrum)", "fulcrum"],
    teammateKeywords: [
      "sith assassin",
      "captain rex",
      "kanan",
      "ezra",
      "sabine",
      "hera",
    ],
  },
  {
    leaderKeywords: ["darth revan"],
    teammateKeywords: [
      "malak",
      "bastila shan (fallen)",
      "sith trooper",
      "marauder",
      "hk-47",
    ],
  },
  {
    leaderKeywords: ["jedi knight revan"],
    teammateKeywords: [
      "bastila shan",
      "jolee bindo",
      "zaalbar",
      "mission vao",
      "t3-m4",
    ],
  },
  {
    leaderKeywords: ["grand admiral thrawn"],
    teammateKeywords: [
      "admiral piett",
      "moff gideon",
      "imperial",
      "tie",
      "stormtrooper",
      "death trooper",
    ],
  },
  {
    leaderKeywords: ["mother talzin"],
    teammateKeywords: [
      "old daka",
      "asajj",
      "nightsister",
      "zombie",
      "spirit",
    ],
  },
  {
    leaderKeywords: ["padme"],
    teammateKeywords: [
      "jedi knight anakin",
      "commander ahsoka",
      "ahsoka tano",
      "general kenobi",
      "clone sergeant",
      "r2-d2",
    ],
  },
  {
    leaderKeywords: ["dr. aphra", "doctor aphra"],
    teammateKeywords: [
      "0-0-0",
      "bt-1",
      "sana starros",
      "krrsantan",
      "triple-zero",
    ],
  },
  {
    leaderKeywords: ["imperial probe", "stormtrooper"],
    teammateKeywords: [
      "emperor palpatine",
      "royal guard",
      "imperial",
      "tarkin",
      "tie advanced",
    ],
  },
  {
    leaderKeywords: ["general skywalker", "gas"],
    teammateKeywords: [
      "arc trooper",
      "rex",
      "fives",
      "echo",
      "clone sergeant",
      "ct-",
      "501st",
    ],
  },
  {
    leaderKeywords: ["executor", "sith assassin"],
    teammateKeywords: [
      "mara jade",
      "inquisitorius",
      "grand inquisitor",
      "second sister",
      "seventh sister",
    ],
  },
];

/**
 * Given a selected leader character name, return teammate name keywords to promote.
 */
export function getMetaTeammateKeywords(leaderName: string): string[] {
  const lower = leaderName.toLowerCase();
  for (const entry of META_LEADS) {
    if (entry.leaderKeywords.some((k) => lower.includes(k.toLowerCase()))) {
      return entry.teammateKeywords;
    }
  }
  return [];
}
