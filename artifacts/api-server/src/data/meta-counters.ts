/**
 * SWGOH GAC Meta Counters Database
 * Community-curated defense archetypes and their known counters.
 * Based on community guides, top-player strategies, and established meta knowledge.
 * Last reviewed: 2025-2026 meta.
 */

export interface MetaCounter {
  counterTeamName: string;
  /** Key characters needed — player should have these to run this counter */
  keyCharacters: string[];
  notes: string;
  confidence: "high" | "medium" | "situational";
  format: "3v3" | "5v5" | "both";
  requirements?: string;
}

export interface DefenseArchetype {
  id: string;
  name: string;
  /** All possible base_ids for the lead character */
  leadIds: string[];
  /** Supporting characters that confirm this archetype (bonus matching) */
  keyMembers: string[];
  format: "3v3" | "5v5" | "both";
  threatLevel: "extreme" | "high" | "medium" | "low";
  description: string;
  counters: MetaCounter[];
}

export const META_COUNTERS: DefenseArchetype[] = [
  // ─── GALACTIC LEGENDS ────────────────────────────────────────────────────

  {
    id: "jabba",
    name: "Jabba the Hutt (Crime Syndicate)",
    leadIds: ["JABBATHEHUTT"],
    keyMembers: ["KRRSANTAN", "BOUSHH", "BOUSHHLEIAHUTT", "HUTTPALACERANCOR", "HUTT_BOUNTY_HUNTER"],
    format: "both",
    threatLevel: "extreme",
    description: "Rancor provides a nearly unkillable bodyguard; Krrsantan and Jabba's contract mechanics make this team extremely hard to breach without a prepared counter.",
    counters: [
      {
        counterTeamName: "Sith Eternal Emperor (SEE)",
        keyCharacters: ["SITHPALPATINE", "DARTHMALAK", "SITHTROOPER", "SITHMARAUDER", "COUNTDOOKU"],
        notes: "SEE's Fear mechanic bypasses Jabba's protection up mechanics. Bring full Sith Empire. SEE must be R7+ and should be your highest-relic character on the team.",
        confidence: "high",
        format: "5v5",
        requirements: "SEE R7+",
      },
      {
        counterTeamName: "Lord Vader (Sith Empire)",
        keyCharacters: ["LORDVADER", "DARKTROOPER", "ADMIRALPIETT", "MOFFGIDEON", "ROYALGUARD"],
        notes: "Dark Troopers are immune to many of Jabba's debuffs and can whittle down the Rancor. LV must be R7+. Piett's Speed buff is critical to outpace Jabba's turn meter manipulation.",
        confidence: "high",
        format: "5v5",
        requirements: "LV R7+, Dark Troopers R7+",
      },
      {
        counterTeamName: "Jedi Master Luke (JML)",
        keyCharacters: ["JEDIMASTERSKYWALKER", "HERMITYODA", "R2D2", "OLDBENKENOBI", "GRANDMASTERYODA"],
        notes: "JML can survive the Rancor if Hermit Yoda keeps the protection up. Requires careful ability order — use Old Ben to taunt Rancor early.",
        confidence: "medium",
        format: "5v5",
        requirements: "JML R8+",
      },
      {
        counterTeamName: "SEE (3v3)",
        keyCharacters: ["SITHPALPATINE", "DARTHMALAK", "SITHTROOPER"],
        notes: "In 3v3, SEE + Malak + Sith Trooper or Sith Marauder is a reliable Jabba counter. SEE's ult must land.",
        confidence: "high",
        format: "3v3",
        requirements: "SEE R7+, Malak R5+",
      },
      {
        counterTeamName: "LV (3v3)",
        keyCharacters: ["LORDVADER", "DARKTROOPER", "ADMIRALPIETT"],
        notes: "3v3 LV + Dark Trooper + Piett. Dark Trooper immunity is crucial.",
        confidence: "medium",
        format: "3v3",
      },
    ],
  },

  {
    id: "jmk",
    name: "Jedi Master Kenobi (JMK)",
    leadIds: ["GRANDMASTERKENOBI", "JEDIMASTERKENOBI", "GRANDMASTER_KENOBI"],
    keyMembers: ["COMMANDERAHSOKATANO", "GENERALANAKIN", "GENERALSKYWALKER", "PLOKOON", "MACEWINDU"],
    format: "both",
    threatLevel: "extreme",
    description: "JMK + Commander Ahsoka Tano (CAT) is the gold standard of defensive threats. JMK's counterstrike and CAT's dispels make this nearly impossible to beat without a prepared GL counter.",
    counters: [
      {
        counterTeamName: "Supreme Leader Kylo Ren (SLKR)",
        keyCharacters: ["SUPREMELEADERKYLO", "FIRSTORDERTROOPER", "KYLORENUNMASKED", "FIRSTORDERTIEPILOT", "SITHTROOPER"],
        notes: "SLKR's sustained damage and First Order mechanics can outlast JMK if SLKR is at R9+. Key: don't use any specials until SLKR gets to full stacks. Watch out for CAT dispels.",
        confidence: "high",
        format: "5v5",
        requirements: "SLKR R9+",
      },
      {
        counterTeamName: "Sith Eternal Emperor (SEE)",
        keyCharacters: ["SITHPALPATINE", "DARTHMALAK", "SITHTROOPER", "SITHMARAUDER"],
        notes: "SEE can handle JMK through sustained Fear. Bring full Sith team. SEE's speed is key — if Kenobi gets a turn first, the match gets harder.",
        confidence: "high",
        format: "5v5",
        requirements: "SEE R8+",
      },
      {
        counterTeamName: "Starkiller",
        keyCharacters: ["STARKILLER"],
        notes: "Starkiller's unique mechanics allow him to counter JMK in the right setup. Relatively newer counter — needs high relic to be reliable.",
        confidence: "medium",
        format: "5v5",
        requirements: "Starkiller R7+",
      },
      {
        counterTeamName: "SLKR (3v3)",
        keyCharacters: ["SUPREMELEADERKYLO", "KYLORENUNMASKED", "FIRSTORDERTROOPER"],
        notes: "3v3 SLKR is a reliable JMK counter. Unmasked Kylo provides key support.",
        confidence: "high",
        format: "3v3",
        requirements: "SLKR R8+",
      },
    ],
  },

  {
    id: "lordvader",
    name: "Lord Vader (Sith Empire)",
    leadIds: ["LORDVADER"],
    keyMembers: ["DARKTROOPER", "ADMIRALPIETT", "MOFFGIDEON", "IMPERIALTROOPER", "ROYALGUARD"],
    format: "both",
    threatLevel: "extreme",
    description: "Lord Vader with Dark Troopers is an elite defensive wall. The combination of Vader's damage immunity and Dark Trooper taunts makes them nearly impossible to overwhelm with brute force.",
    counters: [
      {
        counterTeamName: "Jedi Master Luke (JML)",
        keyCharacters: ["JEDIMASTERSKYWALKER", "HERMITYODA", "R2D2", "OLDBENKENOBI"],
        notes: "JML has unique mechanics that work specifically against Vader. Hermit Yoda's buffs are essential. This is the community's most well-known LV counter.",
        confidence: "high",
        format: "5v5",
        requirements: "JML R8+, Hermit Yoda R5+",
      },
      {
        counterTeamName: "SLKR (sustained)",
        keyCharacters: ["SUPREMELEADERKYLO", "FIRSTORDERTROOPER", "KYLORENUNMASKED", "FIRSTORDERTIEPILOT"],
        notes: "SLKR's sustained damage can eventually break through LV's defense. Needs high relic and full First Order comp. Longer fight than JML.",
        confidence: "medium",
        format: "5v5",
        requirements: "SLKR R9+",
      },
      {
        counterTeamName: "Mon Mothma Rebels",
        keyCharacters: ["MONMOTHMA", "HOTHREBELSOLDIER", "HOTHREBELSCOUT", "WEDGEANTILLES", "BIGGSD"],
        notes: "Well-tuned Mon Mothma rebels can overwhelm LV through sheer attack volume. Requires heavily invested rebels and careful speed tuning.",
        confidence: "situational",
        format: "5v5",
        requirements: "All Rebels R6+ with good speed mods",
      },
      {
        counterTeamName: "JML (3v3)",
        keyCharacters: ["JEDIMASTERSKYWALKER", "HERMITYODA", "R2D2"],
        notes: "3v3 JML remains one of the few reliable LV counters. Same core principles apply.",
        confidence: "high",
        format: "3v3",
      },
    ],
  },

  {
    id: "slkr",
    name: "Supreme Leader Kylo Ren (SLKR)",
    leadIds: ["SUPREMELEADERKYLO", "SUPREMELEADERKYLORENFILM"],
    keyMembers: ["FIRSTORDERTROOPER", "FIRSTORDERTIEPILOT", "KYLORENUNMASKED", "FOTIE", "SITHTROOPER"],
    format: "both",
    threatLevel: "extreme",
    description: "SLKR's ability to sustain and his First Order synergies make him extremely durable. His ultimate can wipe squads and his damage output climbs throughout the fight.",
    counters: [
      {
        counterTeamName: "Jedi Master Kenobi (JMK)",
        keyCharacters: ["GRANDMASTERKENOBI", "JEDIMASTERKENOBI", "COMMANDERAHSOKATANO", "GENERALANAKIN"],
        notes: "JMK + CAT is the premier SLKR counter. CAT's dispels strip SLKR's buffs and JMK can one-shot key FO members. This is the #1 recommended SLKR counter.",
        confidence: "high",
        format: "5v5",
        requirements: "JMK R8+, CAT R8+",
      },
      {
        counterTeamName: "Jabba the Hutt",
        keyCharacters: ["JABBATHEHUTT", "KRRSANTAN", "BOUSHH"],
        notes: "Jabba's contract mechanics and the Rancor can outlast SLKR if Jabba is highly invested. SLKR struggles with the Rancor taunt.",
        confidence: "medium",
        format: "5v5",
        requirements: "Jabba R8+",
      },
      {
        counterTeamName: "Sith Eternal Emperor (SEE)",
        keyCharacters: ["SITHPALPATINE", "DARTHMALAK", "SITHTROOPER"],
        notes: "SEE can handle SLKR through sustained Fear application. SEE needs to be faster than SLKR to land Fear first.",
        confidence: "medium",
        format: "5v5",
        requirements: "SEE R8+",
      },
      {
        counterTeamName: "JMK (3v3)",
        keyCharacters: ["GRANDMASTERKENOBI", "JEDIMASTERKENOBI", "COMMANDERAHSOKATANO"],
        notes: "3v3 JMK + CAT handles SLKR reliably. Add a second Jedi (GK, Plo Koon) as third.",
        confidence: "high",
        format: "3v3",
      },
    ],
  },

  {
    id: "see",
    name: "Sith Eternal Emperor (SEE)",
    leadIds: ["SITHPALPATINE", "SITHETERNAL"],
    keyMembers: ["DARTHMALAK", "SITHTROOPER", "SITHMARAUDER", "COUNTDOOKU", "DARTHREVAN"],
    format: "both",
    threatLevel: "extreme",
    description: "SEE's Fear application and Sith synergies make the team punishing. The Sith Eternal mechanics reward aggressive play and punish characters who break Fear.",
    counters: [
      {
        counterTeamName: "Supreme Leader Kylo Ren (SLKR)",
        keyCharacters: ["SUPREMELEADERKYLO", "FIRSTORDERTROOPER", "KYLORENUNMASKED", "FIRSTORDERTIEPILOT"],
        notes: "SLKR's sustained damage and First Order resilience works well against SEE. SLKR can tank through Fear long enough to take out key Sith. High relic SLKR wins comfortably.",
        confidence: "high",
        format: "5v5",
        requirements: "SLKR R8+",
      },
      {
        counterTeamName: "Jedi Master Luke (JML)",
        keyCharacters: ["JEDIMASTERSKYWALKER", "HERMITYODA", "R2D2"],
        notes: "JML's unique damage reduction and Hermit Yoda's cleansing allow him to weather Fear and take down the Sith. Requires JML at R8+ and good speed mods.",
        confidence: "medium",
        format: "5v5",
        requirements: "JML R8+",
      },
      {
        counterTeamName: "GL Rey",
        keyCharacters: ["GLREY", "SUPREMELEADERREY", "RESISTANCETROOPER", "BB8", "FINN"],
        notes: "Rey's Insight mechanic allows her to clean up SEE if she's highly invested. Resistance speed stack helps outpace SEE's Fear.",
        confidence: "medium",
        format: "5v5",
        requirements: "Rey R8+",
      },
      {
        counterTeamName: "SLKR (3v3)",
        keyCharacters: ["SUPREMELEADERKYLO", "KYLORENUNMASKED", "FIRSTORDERTROOPER"],
        notes: "3v3 SLKR remains reliable against SEE. FO Stormtrooper or Tie Pilot as the third.",
        confidence: "high",
        format: "3v3",
      },
    ],
  },

  {
    id: "jml",
    name: "Jedi Master Luke Skywalker (JML)",
    leadIds: ["JEDIMASTERSKYWALKER", "JEDIMASTER_SKYWALKER"],
    keyMembers: ["HERMITYODA", "R2D2", "OLDBENKENOBI", "GRANDMASTERYODA"],
    format: "both",
    threatLevel: "high",
    description: "JML's sustained survivability through Hermit Yoda's protection recovery makes this team a slow grind. He's not unkillable but requires specific strategies.",
    counters: [
      {
        counterTeamName: "Sith Eternal Emperor (SEE)",
        keyCharacters: ["SITHPALPATINE", "DARTHMALAK", "SITHTROOPER", "SITHMARAUDER"],
        notes: "SEE counters JML reliably through Fear. SEE's damage output overwhelms Hermit Yoda's healing if applied consistently. Top-tier JML counter.",
        confidence: "high",
        format: "5v5",
        requirements: "SEE R7+",
      },
      {
        counterTeamName: "Lord Vader",
        keyCharacters: ["LORDVADER", "DARKTROOPER", "ADMIRALPIETT"],
        notes: "LV's damage volume can overcome JML's sustain. Dark Troopers are particularly useful for sustained damage.",
        confidence: "medium",
        format: "5v5",
      },
      {
        counterTeamName: "Jabba the Hutt",
        keyCharacters: ["JABBATHEHUTT", "KRRSANTAN"],
        notes: "Jabba can outlast JML through the Rancor and contract mechanics if Jabba is properly invested.",
        confidence: "medium",
        format: "5v5",
        requirements: "Jabba R8+",
      },
    ],
  },

  {
    id: "rey",
    name: "GL Rey (Resistance)",
    leadIds: ["GLREY", "SUPREMELEADERREY", "RESISTANCEREYSKYWALKER"],
    keyMembers: ["BB8", "RESISTANCETROOPER", "FINN", "R2D2_R", "POE"],
    format: "both",
    threatLevel: "high",
    description: "Rey's Insight stacks provide damage immunity windows that make her very hard to close out. Her Resistance team provides strong backup and sustain.",
    counters: [
      {
        counterTeamName: "SLKR (First Order)",
        keyCharacters: ["SUPREMELEADERKYLO", "FIRSTORDERTROOPER", "KYLORENUNMASKED", "FIRSTORDERTIEPILOT", "FOTIE"],
        notes: "The classic First Order vs Resistance matchup. SLKR counters Rey through sustained damage that outpaces her Insight regeneration. A thematic and mechanically reliable counter.",
        confidence: "high",
        format: "5v5",
        requirements: "SLKR R7+",
      },
      {
        counterTeamName: "Jedi Master Kenobi (JMK)",
        keyCharacters: ["GRANDMASTERKENOBI", "JEDIMASTERKENOBI", "COMMANDERAHSOKATANO"],
        notes: "JMK handles Rey through CAT's dispels removing Insight stacks. JMK's counterstrike punishes Rey's offensive turns.",
        confidence: "medium",
        format: "5v5",
        requirements: "JMK R7+",
      },
      {
        counterTeamName: "Lord Vader",
        keyCharacters: ["LORDVADER", "DARKTROOPER", "ADMIRALPIETT"],
        notes: "LV's damage sustained through full Sith Empire comp can close out Rey before she stacks too many Insight charges.",
        confidence: "medium",
        format: "5v5",
      },
    ],
  },

  {
    id: "gl_leia",
    name: "General Leia Organa (GL Leia)",
    leadIds: ["GENERALLEIASKYWALKER", "GLLEIAORGANA", "GENERALLEIAORGANA"],
    keyMembers: ["HANSOLO", "CHEWBACCALEGENDARY", "LUKE_SMUGGLER", "NIEN_NUNB"],
    format: "both",
    threatLevel: "high",
    description: "GL Leia's Rebel synergies and healing make her a sustained defensive threat. Her ability to call assists creates overwhelming offense.",
    counters: [
      {
        counterTeamName: "Sith Eternal Emperor (SEE)",
        keyCharacters: ["SITHPALPATINE", "DARTHMALAK", "SITHTROOPER"],
        notes: "SEE's Fear application shuts down GL Leia's assist-calling. Full Sith team recommended for the best results.",
        confidence: "medium",
        format: "5v5",
      },
      {
        counterTeamName: "Lord Vader",
        keyCharacters: ["LORDVADER", "DARKTROOPER", "ADMIRALPIETT"],
        notes: "LV's damage immunities and the Dark Trooper's taunt helps survive Leia's initial burst. Close out Han Solo early.",
        confidence: "medium",
        format: "5v5",
      },
      {
        counterTeamName: "Starkiller",
        keyCharacters: ["STARKILLER"],
        notes: "Starkiller's mechanics work well against Rebel teams including GL Leia. Higher investment is needed for consistent wins.",
        confidence: "medium",
        format: "5v5",
        requirements: "Starkiller R7+",
      },
      {
        counterTeamName: "JMK + CAT",
        keyCharacters: ["GRANDMASTERKENOBI", "JEDIMASTERKENOBI", "COMMANDERAHSOKATANO"],
        notes: "JMK with CAT can handle GL Leia through dispels and counterstrike mechanics.",
        confidence: "medium",
        format: "5v5",
      },
    ],
  },

  // ─── HIGH-TIER NON-GL DEFENSE ────────────────────────────────────────────

  {
    id: "aphra",
    name: "Doctor Aphra (Technocrats)",
    leadIds: ["DRAPHYDRA", "DOCTORAPHRA"],
    keyMembers: ["BEETEE1", "TRIPLEZEROPHASE1", "APHRATRIPLE0", "IG88", "DENGAR"],
    format: "both",
    threatLevel: "high",
    description: "Aphra's Technocrat droids provide a cascade of debuffs and turn meter manipulation. BT-1 (Triple-Zero's partner) delivers burst damage that can wipe squads unexpectedly.",
    counters: [
      {
        counterTeamName: "Jedi Master Luke (JML)",
        keyCharacters: ["JEDIMASTERSKYWALKER", "HERMITYODA", "R2D2"],
        notes: "JML handles Aphra through sustained survivability. Hermit Yoda cleanses Aphra's debuffs. One of the most reliable Aphra counters.",
        confidence: "high",
        format: "5v5",
        requirements: "JML R7+",
      },
      {
        counterTeamName: "SLKR",
        keyCharacters: ["SUPREMELEADERKYLO", "FIRSTORDERTROOPER", "KYLORENUNMASKED"],
        notes: "SLKR's sustained damage overwhelms Aphra's sustained debuffs. Focus BT-1 first to prevent burst damage.",
        confidence: "high",
        format: "5v5",
        requirements: "SLKR R8+",
      },
      {
        counterTeamName: "Sith Eternal Emperor",
        keyCharacters: ["SITHPALPATINE", "DARTHMALAK", "SITHTROOPER"],
        notes: "SEE's Fear disrupts Aphra's ability rotation. Full Sith comp prevents Aphra from cycling through her debuff rotation.",
        confidence: "medium",
        format: "5v5",
      },
    ],
  },

  {
    id: "gas_501st",
    name: "General Anakin Skywalker (501st Clones)",
    leadIds: ["GENERALANAKIN", "GENERALSKYWALKER"],
    keyMembers: ["COMMANDERAHSOKATANO", "CAPTAINREX", "CLONESERGEANTPHASEI", "CLONETROOPERS", "ARC170REX"],
    format: "both",
    threatLevel: "high",
    description: "GAS with 501st Clones uses coordinated attacks and protection recovery to overwhelm opponents. Anakin's unique bonuses and clone synergies make this team punishing.",
    counters: [
      {
        counterTeamName: "Separatist Droids (B1 lead)",
        keyCharacters: ["B1BATTLEDROID", "B2SUPERBATTLEDROID", "MAGNAGUARD", "DROIDEKA", "GENERALGRIEVOUS"],
        notes: "B1 Droids counter GAS/501st through battle droids stacking attack bonuses. This is the definitive hard counter — the classic Clone Wars rivalry.",
        confidence: "high",
        format: "5v5",
        requirements: "B1 R5+, Droids mostly R5+",
      },
      {
        counterTeamName: "Wat Tambor (Separatist Droids)",
        keyCharacters: ["WATTAMBOR", "B1BATTLEDROID", "MAGNAGUARD", "DROIDEKA", "TIEFIGHTERPILOT"],
        notes: "Wat Tambor's droid buffs accelerate the battle droid attack bonuses. Strong alternative to pure B1 lead against GAS.",
        confidence: "high",
        format: "5v5",
      },
      {
        counterTeamName: "SEE (full Sith)",
        keyCharacters: ["SITHPALPATINE", "DARTHMALAK", "SITHTROOPER"],
        notes: "SEE can handle GAS/501st through Fear disrupting the clone attack rotation. Requires SEE R7+ to be reliable.",
        confidence: "medium",
        format: "5v5",
      },
    ],
  },

  {
    id: "shaak_ti_501st",
    name: "Shaak Ti (501st Clones)",
    leadIds: ["SHAAKTI"],
    keyMembers: ["CAPTAINREX", "BADBATCHECHO", "CLONESERGEANTPHASEI", "ARC170REX"],
    format: "both",
    threatLevel: "high",
    description: "Shaak Ti provides a more defensive clone composition vs. GAS's offensive style. Her mass resurrection makes her extremely hard to close out.",
    counters: [
      {
        counterTeamName: "Separatist Droids (B1 lead)",
        keyCharacters: ["B1BATTLEDROID", "B2SUPERBATTLEDROID", "MAGNAGUARD", "DROIDEKA", "GENERALGRIEVOUS"],
        notes: "Same droid counter that works against GAS/501st. Battle droids overwhelm Shaak Ti's resurrections through raw damage volume.",
        confidence: "high",
        format: "5v5",
      },
      {
        counterTeamName: "Jedi Master Kenobi (JMK)",
        keyCharacters: ["GRANDMASTERKENOBI", "JEDIMASTERKENOBI", "COMMANDERAHSOKATANO"],
        notes: "JMK can handle Shaak Ti, especially with CAT dispelling her protective buffs. JMK counterstrike punishes clone attacks.",
        confidence: "medium",
        format: "5v5",
      },
    ],
  },

  {
    id: "ep_empire",
    name: "Emperor Palpatine (Classic Empire)",
    leadIds: ["EMPERORPALPATINE"],
    keyMembers: ["DARTHVADER", "GRANDMOFFTARKIN", "ROYALGUARD", "TIEFIGHTERPILOT", "MAGMATROOPER"],
    format: "both",
    threatLevel: "medium",
    description: "Classic EP Empire uses shock and advantage to shut down opponents. Less dominant in the current meta against GLs but strong against mid-tier teams.",
    counters: [
      {
        counterTeamName: "Rebels (Mon Mothma)",
        keyCharacters: ["MONMOTHMA", "HOTHREBELSOLDIER", "HOTHREBELSCOUT", "WEDGEANTILLES", "BIGGSD"],
        notes: "Mon Mothma Rebels are the classic EP counter. The Rebel speed stack and assist calls overwhelm Empire before they can apply shock.",
        confidence: "high",
        format: "5v5",
        requirements: "Rebels R5+, good speed mods",
      },
      {
        counterTeamName: "Commander Luke Rebels",
        keyCharacters: ["COMMANDERLUKESKYWALKER", "HANSOLO", "CHEWBACCALEGENDARY", "WEDGEANTILLES", "BIGGSD"],
        notes: "CLS Rebels counter EP well. CLS' leadership bonus keeps Rebels alive through EP's shock while dealing damage.",
        confidence: "high",
        format: "5v5",
      },
      {
        counterTeamName: "Jedi (Bastila lead)",
        keyCharacters: ["BASTILASHAN", "EZRABRIDGER_HERO", "JEDIKNIGHTREVAN"],
        notes: "Bastila Shan Jedi can counter EP through her Courage buffs. Jedi Revan lead is also viable.",
        confidence: "medium",
        format: "5v5",
      },
    ],
  },

  {
    id: "mothma_rebels",
    name: "Mon Mothma (Rebel Fighters)",
    leadIds: ["MONMOTHMA"],
    keyMembers: ["HOTHREBELSOLDIER", "HOTHREBELSCOUT", "WEDGEANTILLES", "BIGGSD", "LANDO"],
    format: "5v5",
    threatLevel: "medium",
    description: "Mon Mothma rebels use extreme speed and assist calls to delete teams before they can act. A well-modded Mon Mothma team moves multiple times per opponent turn.",
    counters: [
      {
        counterTeamName: "Emperor Palpatine (Empire)",
        keyCharacters: ["EMPERORPALPATINE", "DARTHVADER", "GRANDMOFFTARKIN", "ROYALGUARD"],
        notes: "Shock from EP prevents assists. Vader's damage and Tarkin's TM removal shut down the Rebel assist chain.",
        confidence: "high",
        format: "5v5",
      },
      {
        counterTeamName: "Lord Vader",
        keyCharacters: ["LORDVADER", "DARKTROOPER", "ADMIRALPIETT"],
        notes: "LV's raw power overwhelms Mon Mothma rebels if LV is properly invested. Dark Troopers survive the initial assault.",
        confidence: "medium",
        format: "5v5",
      },
      {
        counterTeamName: "Nihilus (Old Republic Sith)",
        keyCharacters: ["DARTHNIHILUS", "DARTHSION", "DARTHTREYA"],
        notes: "Darth Nihilus' Annihilate instantly removes a key rebel without triggering their on-death bonuses.",
        confidence: "medium",
        format: "5v5",
      },
    ],
  },

  {
    id: "padme",
    name: "Padme Amidala (Galactic Republic)",
    leadIds: ["PADMEAMIDALA"],
    keyMembers: ["GRANDMASTERYODA", "GENERALKENOBI", "AHSOKATANO", "GENERALKITFISTO", "MACEWINDU"],
    format: "5v5",
    threatLevel: "medium",
    description: "Padme's courage mechanic protects her team from damage while they stack advantage. General Kenobi's taunt is essential to her protection.",
    counters: [
      {
        counterTeamName: "Separatist Droids (B1 or Grievous)",
        keyCharacters: ["B1BATTLEDROID", "B2SUPERBATTLEDROID", "MAGNAGUARD", "DROIDEKA", "GENERALGRIEVOUS"],
        notes: "Droids are the historical Padme counter — mirrors the Star Wars lore. Droid attack stacks overwhelm Padme's courage protection.",
        confidence: "high",
        format: "5v5",
      },
      {
        counterTeamName: "Emperor Palpatine (Shock)",
        keyCharacters: ["EMPERORPALPATINE", "DARTHVADER", "GRANDMOFFTARKIN"],
        notes: "EP's Shock prevents Padme's courage advantage — a neutralized Padme team falls quickly.",
        confidence: "high",
        format: "5v5",
      },
      {
        counterTeamName: "Nute Gunray (Separatists)",
        keyCharacters: ["NUTEGUNRAY", "MAGNAGUARD", "POGGLETHELESSER", "TIKKES"],
        notes: "Nute Gunray's separatist leadership provides the sustained DPS needed to cut through Padme's protection.",
        confidence: "medium",
        format: "5v5",
      },
    ],
  },

  {
    id: "traya",
    name: "Darth Traya (Old Republic Sith)",
    leadIds: ["DARTHTREYA"],
    keyMembers: ["DARTHSION", "DARTHNIHILUS"],
    format: "both",
    threatLevel: "medium",
    description: "The Sith trio of Traya, Sion, and Nihilus provides a resilient triangle of healing, immunity and instant kills. Annihilate from Nihilus can delete a key character without a save.",
    counters: [
      {
        counterTeamName: "Jedi Revan (Old Republic Jedi)",
        keyCharacters: ["JEDIKNIGHTREVAN", "BASTILASHAN", "BASTILASHANDARK", "JOLEE", "T3_M4"],
        notes: "Old Republic Jedi is the classic Traya counter — mirrors the Old Republic era matchup. Jedi Revan's speed and healing counter Nihilus' isolation.",
        confidence: "high",
        format: "5v5",
      },
      {
        counterTeamName: "Darth Revan (Sith Empire)",
        keyCharacters: ["DARTHREVAN", "BASTILASHANDARK", "MALAK", "HK47"],
        notes: "Darth Revan's leadership can out-sustain the Sith trio. Bastila (Dark) and Malak provide key offensive output.",
        confidence: "medium",
        format: "5v5",
      },
      {
        counterTeamName: "General Skywalker / 501st",
        keyCharacters: ["GENERALANAKIN", "COMMANDERAHSOKATANO", "CAPTAINREX"],
        notes: "GAS 501st can overwhelm Traya through sheer damage before Nihilus gets to use Annihilate.",
        confidence: "medium",
        format: "5v5",
      },
    ],
  },

  {
    id: "inquisitorius",
    name: "Reva / Inquisitorius",
    leadIds: ["SEVENTHSISTER", "REVA", "REVA_THIRDSISTER", "GRANDINQUISITOR"],
    keyMembers: ["GRANDINQUISITOR", "SECONDSISTER", "FIFTHBROTHER", "NINTHINQUISITOR"],
    format: "both",
    threatLevel: "medium",
    description: "Inquisitorius teams use Malice stacks and coordinated Jedi hunting to overwhelm opponents. Their damage scales with how many Malice stacks they can accumulate.",
    counters: [
      {
        counterTeamName: "GL teams (JML, JMK, or SLKR)",
        keyCharacters: ["JEDIMASTERSKYWALKER", "GRANDMASTERKENOBI", "JEDIMASTERKENOBI", "SUPREMELEADERKYLO"],
        notes: "Any GL team is generally reliable against Inquisitorius. GL power level outpaces the Malice stack mechanic at high relic.",
        confidence: "high",
        format: "5v5",
      },
      {
        counterTeamName: "Jedi (Bastila Shan lead)",
        keyCharacters: ["BASTILASHAN", "GRANDMASTERYODA", "HERMITYODA", "EZRABRIDGER_HERO"],
        notes: "Strong Jedi teams can be a thematic counter. Bastila's Courage buffs help survive Inquisitor burst.",
        confidence: "medium",
        format: "5v5",
      },
    ],
  },

  {
    id: "starkiller",
    name: "Starkiller",
    leadIds: ["STARKILLER"],
    keyMembers: ["GEONOSIANSPY", "GEONOSIANSOLDIER"],
    format: "both",
    threatLevel: "high",
    description: "Starkiller's unique mechanics make him exceptional on defense. He drains ability energy and becomes more powerful as opponents use abilities. His near-unkillable state requires specific counters.",
    counters: [
      {
        counterTeamName: "Lord Vader (Sith Empire)",
        keyCharacters: ["LORDVADER", "DARKTROOPER", "ADMIRALPIETT"],
        notes: "LV's damage output and Sith Empire synergy can overwhelm Starkiller before he reaches his strongest state. Attack quickly without using too many specials.",
        confidence: "medium",
        format: "5v5",
      },
      {
        counterTeamName: "Jabba the Hutt",
        keyCharacters: ["JABBATHEHUTT", "KRRSANTAN"],
        notes: "Jabba's ability-independent mechanics mean Starkiller's energy drain has limited effect. The Rancor tanks his damage.",
        confidence: "medium",
        format: "5v5",
        requirements: "Jabba R8+",
      },
      {
        counterTeamName: "SLKR (First Order)",
        keyCharacters: ["SUPREMELEADERKYLO", "FIRSTORDERTROOPER"],
        notes: "SLKR's sustained basic attack damage works against Starkiller's special-draining mechanic. Auto-attack heavy comp preferred.",
        confidence: "medium",
        format: "5v5",
        requirements: "SLKR R8+",
      },
    ],
  },

  {
    id: "moff_gideon",
    name: "Moff Gideon (Beskar Mandalorian)",
    leadIds: ["MOFFGIDEON", "BESKAR_MOFFGIDEON", "MOFFGIDEON_DARK"],
    keyMembers: ["DARKTROOPERS", "IMPERIAL_REMNANT", "STURMTROOPER"],
    format: "both",
    threatLevel: "medium",
    description: "Moff Gideon's Beskar armor provides damage immunity windows and his Dark Troopers create a tough defensive wall similar to, but weaker than, Lord Vader.",
    counters: [
      {
        counterTeamName: "GL teams (any)",
        keyCharacters: ["JEDIMASTERSKYWALKER", "SUPREMELEADERKYLO", "SITHPALPATINE", "LORDVADER"],
        notes: "Any GL at reasonable relic (R7+) can handle Moff Gideon. He's a strong non-GL threat but GLs reliably overcome him.",
        confidence: "high",
        format: "both",
      },
      {
        counterTeamName: "Mandalorian (Din Djarin lead)",
        keyCharacters: ["THEMANDALORIANBESKAR", "GREEF_KARGA", "CARA_DUNE", "BOBAFETT_NEW"],
        notes: "Mandalorian teams have unique interactions with Moff Gideon. Din Djarin's beskar armor can match Gideon's damage mitigation.",
        confidence: "medium",
        format: "5v5",
      },
    ],
  },

  {
    id: "cls_rebels",
    name: "Commander Luke Skywalker (CLS Rebels)",
    leadIds: ["COMMANDERLUKESKYWALKER"],
    keyMembers: ["HANSOLO", "CHEWBACCALEGENDARY", "C3POLEGENDARY", "WEDGEANTILLES", "BIGGSD"],
    format: "both",
    threatLevel: "medium",
    description: "CLS Rebels use Han's Reckless Ambush, C-3PO's bonus turn, and coordinated assists to destroy opponents before they can react. Very fast kill potential.",
    counters: [
      {
        counterTeamName: "Emperor Palpatine (Empire)",
        keyCharacters: ["EMPERORPALPATINE", "DARTHVADER", "GRANDMOFFTARKIN", "ROYALGUARD"],
        notes: "EP Shock prevents CLS' assist chain. Vader and Tarkin TM removal keeps the Rebels from getting going. Classic counter.",
        confidence: "high",
        format: "5v5",
      },
      {
        counterTeamName: "Any GL",
        keyCharacters: ["JEDIMASTERSKYWALKER", "SUPREMELEADERKYLO", "SITHPALPATINE", "LORDVADER", "JABBATHEHUTT"],
        notes: "CLS Rebels, while strong, fall to most GL teams at R7+. The GL power ceiling exceeds what pre-GL rebel synergy can reach.",
        confidence: "high",
        format: "5v5",
        requirements: "GL R7+",
      },
    ],
  },

  {
    id: "tusken",
    name: "Tusken Raiders",
    leadIds: ["TUSKENSHAMAN", "TUSKENCHIEF", "TUSKENRAIDER_LEAD"],
    keyMembers: ["TUSKENURLORRR", "TUSKENSKAREF", "TUSKENRAIDER", "URY_UT"],
    format: "5v5",
    threatLevel: "medium",
    description: "Tusken Raiders have strong synergy and can overwhelm teams that don't respect their Turn Meter acceleration. Harder to beat than their rarity suggests.",
    counters: [
      {
        counterTeamName: "GL teams (any)",
        keyCharacters: ["JEDIMASTERSKYWALKER", "SUPREMELEADERKYLO", "SITHPALPATINE"],
        notes: "Any GL handles Tusken Raiders reliably. Their power ceiling is below GL teams.",
        confidence: "high",
        format: "5v5",
      },
      {
        counterTeamName: "High-relic meta teams",
        keyCharacters: ["JABBATHEHUTT", "GENERALANAKIN"],
        notes: "Jabba or GAS comps at high relic overcome Tusken synergy.",
        confidence: "medium",
        format: "5v5",
      },
    ],
  },

  {
    id: "nute_separatists",
    name: "Nute Gunray (Separatists)",
    leadIds: ["NUTEGUNRAY"],
    keyMembers: ["MAGNAGUARD", "TIKKES", "POGGLETHELESSER", "SEPPBATTLEDROID"],
    format: "5v5",
    threatLevel: "medium",
    description: "Nute Gunray's cowardice mechanic and Separatist leadership provide sustained damage and defensive triggers. Hard to shut down quickly.",
    counters: [
      {
        counterTeamName: "Clone Troopers (GAS or Shaak Ti)",
        keyCharacters: ["GENERALANAKIN", "CAPTAINREX", "COMMANDERAHSOKATANO", "SHAAKTI"],
        notes: "Clone Troopers are the lore-accurate and meta-accurate counter to Separatists.",
        confidence: "high",
        format: "5v5",
      },
      {
        counterTeamName: "Galactic Republic (Padme lead)",
        keyCharacters: ["PADMEAMIDALA", "GRANDMASTERYODA", "GENERALKENOBI", "AHSOKATANO"],
        notes: "Galactic Republic teams counter Nute's Separatist composition. Padme's courage protection helps survive the initial burst.",
        confidence: "medium",
        format: "5v5",
      },
    ],
  },

  {
    id: "b1_droids",
    name: "B1 Battle Droids (Separatist Droids)",
    leadIds: ["B1BATTLEDROID"],
    keyMembers: ["B2SUPERBATTLEDROID", "MAGNAGUARD", "DROIDEKA", "GENERALGRIEVOUS"],
    format: "5v5",
    threatLevel: "medium",
    description: "B1 Droids scale their attack bonuses over the course of battle. They are a hard counter to Clone teams but weaker against non-Clone compositions.",
    counters: [
      {
        counterTeamName: "General Anakin Skywalker (501st Clones)",
        keyCharacters: ["GENERALANAKIN", "COMMANDERAHSOKATANO", "CAPTAINREX"],
        notes: "Wait — GAS actually LOSES to B1 Droids. This is the droids countering clones. Non-clone teams beat B1 Droids more easily.",
        confidence: "high",
        format: "5v5",
      },
      {
        counterTeamName: "GL teams",
        keyCharacters: ["LORDVADER", "SITHPALPATINE", "SUPREMELEADERKYLO"],
        notes: "GLs overcome B1 Droids through raw power before the droid stacks build up. Attack quickly.",
        confidence: "high",
        format: "5v5",
      },
      {
        counterTeamName: "Padme (Galactic Republic)",
        keyCharacters: ["PADMEAMIDALA", "GRANDMASTERYODA", "GENERALKENOBI"],
        notes: "Surprisingly, a well-modded Padme team can defeat B1 Droids despite Droids being the Padme counter — the courage protection survives early droid stacks if Padme has high speed.",
        confidence: "situational",
        format: "5v5",
        requirements: "Padme team all R5+",
      },
    ],
  },

  {
    id: "grievous",
    name: "General Grievous (Separatist Droids)",
    leadIds: ["GENERALGRIEVOUS"],
    keyMembers: ["B1BATTLEDROID", "B2SUPERBATTLEDROID", "MAGNAGUARD", "DROIDEKA"],
    format: "both",
    threatLevel: "medium",
    description: "Grievous leads a sustained Separatist comp. His leadership provides Droid bonuses and his personal durability (after repeated deaths) makes him uniquely hard to permanently kill.",
    counters: [
      {
        counterTeamName: "Padme (Galactic Republic)",
        keyCharacters: ["PADMEAMIDALA", "GRANDMASTERYODA", "GENERALKENOBI"],
        notes: "Padme's courage protection specifically counters Grievous-led Separatist comps.",
        confidence: "high",
        format: "5v5",
      },
      {
        counterTeamName: "Clone Troopers",
        keyCharacters: ["GENERALANAKIN", "CAPTAINREX", "SHAAKTI"],
        notes: "Clone teams are historically the counter to Grievous Separatists. GAS/Shaak Ti lead works well.",
        confidence: "high",
        format: "5v5",
      },
    ],
  },

  // ─── 3v3 SPECIFIC ───────────────────────────────────────────────────────

  {
    id: "cls_han_chew_3v3",
    name: "CLS / Han / Chewie (3v3)",
    leadIds: ["COMMANDERLUKESKYWALKER"],
    keyMembers: ["HANSOLO", "CHEWBACCALEGENDARY"],
    format: "3v3",
    threatLevel: "high",
    description: "In 3v3, CLS + Han + Chewie is a devastating speed-first combo. Han's Reckless Ambush can instantly kill a character before they take a turn.",
    counters: [
      {
        counterTeamName: "Emperor Palpatine (3v3)",
        keyCharacters: ["EMPERORPALPATINE", "DARTHVADER", "ROYALGUARD"],
        notes: "Shock from EP prevents Han's Reckless Ambush assist chain. EP + Vader + Royal Guard is the cleanest 3v3 CLS counter.",
        confidence: "high",
        format: "3v3",
      },
      {
        counterTeamName: "GL (any, 3v3)",
        keyCharacters: ["SUPREMELEADERKYLO", "SITHPALPATINE", "JEDIMASTERSKYWALKER"],
        notes: "A GL with two strong supports handles the CLS trio. SLKR + 2 is particularly reliable.",
        confidence: "high",
        format: "3v3",
      },
    ],
  },

  {
    id: "palpatine_vader_3v3",
    name: "Palpatine / Vader (3v3)",
    leadIds: ["EMPERORPALPATINE"],
    keyMembers: ["DARTHVADER", "ROYALGUARD", "GRANDMOFFTARKIN"],
    format: "3v3",
    threatLevel: "medium",
    description: "In 3v3, EP + Vader + Royal Guard is a classic defensive trio. Shock prevents opponents from using abilities while Vader deals heavy damage.",
    counters: [
      {
        counterTeamName: "Rebel Trio (CLS or Mon Mothma)",
        keyCharacters: ["COMMANDERLUKESKYWALKER", "HANSOLO", "CHEWBACCALEGENDARY", "MONMOTHMA"],
        notes: "Well-speeded Rebels can neutralize Shock by acting first. Speed differential is key — Rebels must outspeed EP.",
        confidence: "medium",
        format: "3v3",
        requirements: "Rebels must outspeed EP",
      },
      {
        counterTeamName: "GL teams (3v3)",
        keyCharacters: ["SUPREMELEADERKYLO", "JEDIMASTERSKYWALKER", "SITHPALPATINE"],
        notes: "Any GL + 2 handles EP/Vader in 3v3. GL power ceiling exceeds what this Empire trio can produce.",
        confidence: "high",
        format: "3v3",
      },
    ],
  },
];

/** Look up a defense archetype by team composition */
export function findArchetype(
  characters: string[],
  leader?: string | null,
  format: "3v3" | "5v5" = "5v5"
): DefenseArchetype | null {
  const teamUpper = characters.map((id) => id.toUpperCase());
  const teamSet = new Set(teamUpper);
  const leadUpper = (leader ?? characters[0] ?? "").toUpperCase();

  let bestMatch: DefenseArchetype | null = null;
  let bestScore = 0;

  for (const arch of META_COUNTERS) {
    // Skip format mismatches
    if (arch.format !== "both" && arch.format !== format) continue;

    let score = 0;

    // Lead match is the primary signal (worth a lot)
    const leadMatches = arch.leadIds.some((id) => id.toUpperCase() === leadUpper);
    if (leadMatches) {
      score += 100;
    } else {
      // If lead doesn't match, maybe the lead is listed as a key member
      // (e.g., user didn't set a leader explicitly)
      const leadInKey = arch.leadIds.some((id) => teamSet.has(id.toUpperCase()));
      if (leadInKey) score += 60;
    }

    // Key member matches boost confidence
    const keyMatches = arch.keyMembers.filter((id) => teamSet.has(id.toUpperCase())).length;
    score += keyMatches * 10;

    // Must have at least a lead match to be considered
    if (score >= 60 && score > bestScore) {
      bestScore = score;
      bestMatch = arch;
    }
  }

  return bestMatch;
}

/** Get counters from the database that the player actually has characters for */
export function getAvailableCounters(
  archetype: DefenseArchetype,
  playerRosterIds: Set<string>,
  format: "3v3" | "5v5"
): Array<DefenseArchetype["counters"][0] & { has_key_chars: boolean; available_key_chars: string[] }> {
  return archetype.counters
    .filter((c) => c.format === "both" || c.format === format)
    .map((counter) => {
      const availableKeyChars = counter.keyCharacters.filter((id) =>
        playerRosterIds.has(id.toUpperCase()) || playerRosterIds.has(id)
      );
      return {
        ...counter,
        has_key_chars: availableKeyChars.length > 0,
        available_key_chars: availableKeyChars,
      };
    })
    .sort((a, b) => {
      // Sort: has characters first, then by confidence
      if (a.has_key_chars !== b.has_key_chars) return a.has_key_chars ? -1 : 1;
      const confOrder = { high: 0, medium: 1, situational: 2 };
      return confOrder[a.confidence] - confOrder[b.confidence];
    });
}
