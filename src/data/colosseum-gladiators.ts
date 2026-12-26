import type { ChestCharacterRarity } from "./chest-characters";

export const COLOSSEUM_THOR_FINISHER = "colosseum-thor-elephant";
export const COLOSSEUM_KING_PUNCH_FINISHER = "colosseum-king-punch";
export const COLOSSEUM_BARRIER_FINISHER = "colosseum-barrier-crash";
export const COLOSSEUM_HAKUBA_FINISHER = "colosseum-hakuba-blitz";
export const COLOSSEUM_HADOU_FINISHER = "colosseum-hadou-elbow";

export type NewColosseumBossFinisherId =
  | typeof COLOSSEUM_THOR_FINISHER
  | typeof COLOSSEUM_KING_PUNCH_FINISHER
  | typeof COLOSSEUM_BARRIER_FINISHER
  | typeof COLOSSEUM_HAKUBA_FINISHER
  | typeof COLOSSEUM_HADOU_FINISHER;

export const NEW_COLOSSEUM_BOSS_FINISHERS: readonly NewColosseumBossFinisherId[] = [
  COLOSSEUM_THOR_FINISHER,
  COLOSSEUM_KING_PUNCH_FINISHER,
  COLOSSEUM_BARRIER_FINISHER,
  COLOSSEUM_HAKUBA_FINISHER,
  COLOSSEUM_HADOU_FINISHER,
] as const;

export function isNewColosseumBossFinisher(id: string | null | undefined): id is NewColosseumBossFinisherId {
  return typeof id === "string" && (NEW_COLOSSEUM_BOSS_FINISHERS as readonly string[]).includes(id);
}

/**
 * Internal Corrida Colosseum gladiator sprites (kept separate from PLAYABLE_CHARACTERS and
 * CHEST_CHARACTERS so player chest drop tables and collection counts stay untouched).
 */
export const COLOSSEUM_GLADIATOR_CHARACTERS = [
  // Champion Bosses
  {
    id: "chinjao-drill",
    name: "Don Chinjao",
    shortName: "Don Chinjao",
    epithet: "The Drill",
    rarity: "mythic" as ChestCharacterRarity,
    color: "#ffe169",
    detail: "Prime Happo Navy 12th Leader: his legendary Haki-clad pointed drill skull that split the Ice Continent open.",
  },
  {
    id: "colosseum-lucy",
    name: "Gladiator Lucy",
    shortName: "Lucy",
    epithet: "Gladiator #0556",
    rarity: "mythic" as ChestCharacterRarity,
    color: "#f43f5e",
    detail: "Luffy disguised in a horned Viking helmet, crimson cape, shades, and white beard for the Mera Mera no Mi tournament.",
  },
  // Diamond Bosses (bespoke 2× HD rigs with signature tournament victory finishers)
  {
    id: "colosseum-elizabello",
    name: "Elizabello II",
    shortName: "Elizabello II",
    epithet: "The Fighting King",
    rarity: "mythic" as ChestCharacterRarity,
    color: "#f59e0b",
    detail: "King of the Prodence Kingdom whose full-power King Punch can fell an Emperor.",
  },
  {
    id: "colosseum-bartolomeo",
    name: "Bartolomeo",
    shortName: "Bartolomeo",
    epithet: "Block B Winner",
    rarity: "mythic" as ChestCharacterRarity,
    color: "#34d399",
    detail: "Superfan captain of the Barto Club crossing his fingers to unleash an unbreakable Barrier Crash.",
  },
  {
    id: "colosseum-cavendish",
    name: "Cavendish",
    shortName: "Cavendish",
    epithet: "Pirate Prince · Hakuba",
    rarity: "mythic" as ChestCharacterRarity,
    color: "#38bdf8",
    detail: "Genius swordsman wielding Durandal — when he falls asleep, the demonic Wind of Rommel Hakuba awakens.",
  },
  {
    id: "colosseum-burgess",
    name: "Jesus Burgess",
    shortName: "Burgess",
    epithet: "Block A Champion",
    rarity: "mythic" as ChestCharacterRarity,
    color: "#a855f7",
    detail: "First Ship Captain of the Blackbeard Pirates who crushed Block A with his Hadou Elbow shockwave.",
  },
  // Platinum — Block D Winner & Block Semi-Finalists
  {
    id: "colosseum-rebecca",
    name: "Rebecca",
    shortName: "Rebecca",
    epithet: "Undefeated Woman",
    rarity: "epic" as ChestCharacterRarity,
    color: "#fbbf24",
    detail: "Kyros's daughter and Block D winner in her golden Dressrosa gown and braided pink hair.",
  },
  {
    id: "colosseum-sai",
    name: "Sai",
    shortName: "Sai",
    epithet: "13th Happo Leader",
    rarity: "epic" as ChestCharacterRarity,
    color: "#3b82f6",
    detail: "13th Leader of the Happo Navy wielding his bisento polearm with Hasshoken shockwaves.",
  },
  {
    id: "colosseum-ideo",
    name: "Ideo",
    shortName: "Ideo",
    epithet: "Destruction Cannon",
    rarity: "epic" as ChestCharacterRarity,
    color: "#ef4444",
    detail: "XXX Gym Martial Arts champion whose long-arm punches detonate on contact in Block C.",
  },
  {
    id: "colosseum-hajrudin",
    name: "Hajrudin",
    shortName: "Hajrudin",
    epithet: "Giant Mercenary",
    rarity: "epic" as ChestCharacterRarity,
    color: "#f59e0b",
    detail: "Proud Elbaph giant warrior who dominated Block C before clashing with Lucy.",
  },
  // Gold — Strong Block Contenders
  {
    id: "colosseum-bellamy",
    name: "Bellamy",
    shortName: "Bellamy",
    epithet: "The Hyena",
    rarity: "rare" as ChestCharacterRarity,
    color: "#facc15",
    detail: "Spring-Spring gladiator of Block B draped in a gold-trimmed navy coat over his pink tank top.",
  },
  {
    id: "colosseum-orlumbus",
    name: "Orlumbus",
    shortName: "Orlumbus",
    epithet: "Massacre Ruler",
    rarity: "rare" as ChestCharacterRarity,
    color: "#60a5fa",
    detail: "Commodore of the Yonta Maria Grand Fleet commanding Block D with his whip.",
  },
  {
    id: "colosseum-blue-gilly",
    name: "Blue Gilly",
    shortName: "Blue Gilly",
    epithet: "Jao Kun Do Master",
    rarity: "rare" as ChestCharacterRarity,
    color: "#38bdf8",
    detail: "Longleg Tribe martial artist whose whip-fast kicks swept Dagama's alliance in Block B.",
  },
  {
    id: "colosseum-suleiman",
    name: "Suleiman",
    shortName: "Suleiman",
    epithet: "The Beheader",
    rarity: "rare" as ChestCharacterRarity,
    color: "#94a3b8",
    detail: "Exiled war hero of the Dias Sea Battle who fought into the final stretch of Block D.",
  },
  // Silver — Mid-Card Block Gladiators
  {
    id: "colosseum-hack",
    name: "Hack",
    shortName: "Hack",
    epithet: "100-Dan Fish-Man Karate",
    rarity: "uncommon" as ChestCharacterRarity,
    color: "#fb923c",
    detail: "Japanese soldierfish master of Fish-Man Karate competing in Block B.",
  },
  {
    id: "colosseum-boo",
    name: "Boo",
    shortName: "Boo",
    epithet: "Happo Vice-Leader",
    rarity: "uncommon" as ChestCharacterRarity,
    color: "#22c55e",
    detail: "Happo Navy vice-leader and Sai's younger brother fighting in Block C.",
  },
  {
    id: "colosseum-jeet",
    name: "Jeet & Abdullah",
    shortName: "Jeet & Abdullah",
    epithet: "Sabers & Tridents Duo",
    rarity: "uncommon" as ChestCharacterRarity,
    color: "#eab308",
    detail: "Ruthless bounty-hunting duo fighting side-by-side: Jeet's twin scimitars on the left and Abdullah's twin tridents on the right.",
  },
  {
    id: "colosseum-dagama",
    name: "Dagama",
    shortName: "Dagama",
    epithet: "Prodence Strategist",
    rarity: "uncommon" as ChestCharacterRarity,
    color: "#a78bfa",
    detail: "Scheming tactician of Prodence Kingdom guarding Elizabello II's warm-up in Block B.",
  },
  // Bronze — Early Eliminations
  {
    id: "colosseum-jean-ango",
    name: "Jean Ango",
    shortName: "Jean Ango",
    epithet: "Bandit Sniper",
    rarity: "common" as ChestCharacterRarity,
    color: "#84cc16",
    detail: "Cactus-hatted bounty hunter hurling stolen Colosseum weapons in Block C.",
  },
  {
    id: "colosseum-damask",
    name: "Damask",
    shortName: "Damask",
    epithet: "Pyro Gladiator",
    rarity: "common" as ChestCharacterRarity,
    color: "#f97316",
    detail: "Fire-breathing masked gladiator of Block D.",
  },
  {
    id: "colosseum-logan",
    name: "Rolling Logan",
    shortName: "Rolling Logan",
    epithet: "Spiked Brawler",
    rarity: "common" as ChestCharacterRarity,
    color: "#cbd5e1",
    detail: "Spiked-chest military commander eager to crush bones in Block D.",
  },
  {
    id: "colosseum-spartan",
    name: "Spartan",
    shortName: "Spartan",
    epithet: "51× Monthly Winner",
    rarity: "common" as ChestCharacterRarity,
    color: "#cd7f32",
    detail: "Corrida Colosseum's massive veteran star — slammed flat by Lucy before Block A even began.",
  },
] as const;

export type ColosseumGladiatorId = (typeof COLOSSEUM_GLADIATOR_CHARACTERS)[number]["id"];

const GLADIATOR_BY_ID = new Map<string, (typeof COLOSSEUM_GLADIATOR_CHARACTERS)[number]>(
  COLOSSEUM_GLADIATOR_CHARACTERS.map((g) => [g.id, g]),
);

export function isColosseumGladiatorId(id: unknown): id is ColosseumGladiatorId {
  return typeof id === "string" && GLADIATOR_BY_ID.has(id);
}

export function colosseumGladiatorById(id: string | null | undefined) {
  return id ? GLADIATOR_BY_ID.get(id) : undefined;
}

export type ColosseumBotRankId = "bronze" | "silver" | "gold" | "platinum" | "diamond" | "champion";

export interface ColosseumTournamentBotSpec {
  id: string;
  name: string;
  characterId: string;
  rankTier: ColosseumBotRankId;
  rankIndex: 0 | 1 | 2 | 3 | 4 | 5;
  rankName: string;
  rankPoints: number;
  bounty: number;
  title: string;
  block: string;
  victoryAnimation?: string;
}

/**
 * Complete Dressrosa Corrida Colosseum Bot Roster (`Bronze` -> `Champion`):
 * - Every bot is an authentic Corrida Colosseum tournament participant.
 * - Ranked strictly by how well they performed in the Dressrosa tournament.
 * - ONLY Don Chinjao and Lucy appear at Champion (`3000+ RP`).
 * - Every Diamond and Champion bot carries its signature tournament special-attack finisher!
 */
export const COLOSSEUM_TOURNAMENT_BOTS: readonly ColosseumTournamentBotSpec[] = [
  // BRONZE (0–299 RP) — Early Eliminations & Preliminaries
  {
    id: "spartan",
    name: "Spartan",
    characterId: "colosseum-spartan",
    rankTier: "bronze",
    rankIndex: 0,
    rankName: "Bronze",
    rankPoints: 95,
    bounty: 15_000,
    title: "51× Monthly Gladiator",
    block: "Preliminaries",
  },
  {
    id: "rolling-logan",
    name: "Rolling Logan",
    characterId: "colosseum-logan",
    rankTier: "bronze",
    rankIndex: 0,
    rankName: "Bronze",
    rankPoints: 155,
    bounty: 20_000,
    title: "Spiked Brawler · Block D",
    block: "Block D",
  },
  {
    id: "damask",
    name: "Damask",
    characterId: "colosseum-damask",
    rankTier: "bronze",
    rankIndex: 0,
    rankName: "Bronze",
    rankPoints: 210,
    bounty: 25_000,
    title: "Pyro Gladiator · Block D",
    block: "Block D",
  },
  {
    id: "jean-ango",
    name: "Jean Ango",
    characterId: "colosseum-jean-ango",
    rankTier: "bronze",
    rankIndex: 0,
    rankName: "Bronze",
    rankPoints: 265,
    bounty: 35_000,
    title: "Bandit Sniper · Block C",
    block: "Block C",
  },

  // SILVER (300–799 RP) — Notable Block Mid-Carders
  {
    id: "dagama",
    name: "Dagama",
    characterId: "colosseum-dagama",
    rankTier: "silver",
    rankIndex: 1,
    rankName: "Silver",
    rankPoints: 380,
    bounty: 55_000,
    title: "Prodence Tactician · Block B",
    block: "Block B",
  },
  {
    id: "abdullah-jeet",
    name: "Jeet & Abdullah",
    characterId: "colosseum-jeet",
    rankTier: "silver",
    rankIndex: 1,
    rankName: "Silver",
    rankPoints: 510,
    bounty: 70_000,
    title: "Trident Bombers · Block B",
    block: "Block B",
  },
  {
    id: "boo",
    name: "Boo",
    characterId: "colosseum-boo",
    rankTier: "silver",
    rankIndex: 1,
    rankName: "Silver",
    rankPoints: 630,
    bounty: 85_000,
    title: "Happo Vice-Leader · Block C",
    block: "Block C",
  },
  {
    id: "hack",
    name: "Hack",
    characterId: "colosseum-hack",
    rankTier: "silver",
    rankIndex: 1,
    rankName: "Silver",
    rankPoints: 750,
    bounty: 100_000,
    title: "100-Dan Karate · Block B",
    block: "Block B",
  },

  // GOLD (800–1599 RP) — Late-Block Contenders
  {
    id: "orlumbus",
    name: "Orlumbus",
    characterId: "colosseum-orlumbus",
    rankTier: "gold",
    rankIndex: 2,
    rankName: "Gold",
    rankPoints: 935,
    bounty: 148_000,
    title: "Yonta Maria Commodore · Block D",
    block: "Block D",
  },
  {
    id: "blue-gilly",
    name: "Blue Gilly",
    characterId: "colosseum-blue-gilly",
    rankTier: "gold",
    rankIndex: 2,
    rankName: "Gold",
    rankPoints: 1130,
    bounty: 165_000,
    title: "Jao Kun Do Master · Block B",
    block: "Block B",
  },
  {
    id: "suleiman",
    name: "Suleiman",
    characterId: "colosseum-suleiman",
    rankTier: "gold",
    rankIndex: 2,
    rankName: "Gold",
    rankPoints: 1320,
    bounty: 180_000,
    title: "The Beheader · Block D",
    block: "Block D",
  },
  {
    id: "bellamy",
    name: "Bellamy",
    characterId: "colosseum-bellamy",
    rankTier: "gold",
    rankIndex: 2,
    rankName: "Gold",
    rankPoints: 1510,
    bounty: 195_000,
    title: "The Hyena · Block B",
    block: "Block B",
  },

  // PLATINUM (1600–2999 RP) — Elite Block Semi-Finalists & Block D Winner
  {
    id: "ideo",
    name: "Ideo",
    characterId: "colosseum-ideo",
    rankTier: "platinum",
    rankIndex: 3,
    rankName: "Platinum",
    rankPoints: 1850,
    bounty: 235_000,
    title: "Destruction Cannon · Block C",
    block: "Block C",
  },
  {
    id: "hajrudin",
    name: "Hajrudin",
    characterId: "colosseum-hajrudin",
    rankTier: "platinum",
    rankIndex: 3,
    rankName: "Platinum",
    rankPoints: 2215,
    bounty: 260_000,
    title: "Giant Warrior · Block C",
    block: "Block C",
  },
  {
    id: "sai",
    name: "Sai",
    characterId: "colosseum-sai",
    rankTier: "platinum",
    rankIndex: 3,
    rankName: "Platinum",
    rankPoints: 2565,
    bounty: 280_000,
    title: "13th Happo Leader · Block C",
    block: "Block C",
  },
  {
    id: "rebecca",
    name: "Rebecca",
    characterId: "colosseum-rebecca",
    rankTier: "platinum",
    rankIndex: 3,
    rankName: "Platinum",
    rankPoints: 2875,
    bounty: 300_000,
    title: "Undefeated · Block D Winner",
    block: "Block D",
  },

  // DIAMOND (3000–4999 RP) — Block Winners & Ultimate Heavyweights (Custom Special-Attack Finishers!)
  {
    id: "elizabello",
    name: "Elizabello II",
    characterId: "colosseum-elizabello",
    rankTier: "diamond",
    rankIndex: 4,
    rankName: "Diamond",
    rankPoints: 3440,
    bounty: 360_000,
    title: "The Fighting King · Block B",
    block: "Block B",
    victoryAnimation: COLOSSEUM_KING_PUNCH_FINISHER,
  },
  {
    id: "cavendish",
    name: "Cavendish",
    characterId: "colosseum-cavendish",
    rankTier: "diamond",
    rankIndex: 4,
    rankName: "Diamond",
    rankPoints: 3920,
    bounty: 380_000,
    title: "Pirate Prince · Hakuba",
    block: "Block D",
    victoryAnimation: COLOSSEUM_HAKUBA_FINISHER,
  },
  {
    id: "bartolomeo",
    name: "Bartolomeo",
    characterId: "colosseum-bartolomeo",
    rankTier: "diamond",
    rankIndex: 4,
    rankName: "Diamond",
    rankPoints: 4360,
    bounty: 400_000,
    title: "Block B Winner · The Cannibal",
    block: "Block B",
    victoryAnimation: COLOSSEUM_BARRIER_FINISHER,
  },
  {
    id: "burgess",
    name: "Jesus Burgess",
    characterId: "colosseum-burgess",
    rankTier: "diamond",
    rankIndex: 4,
    rankName: "Diamond",
    rankPoints: 4780,
    bounty: 440_000,
    title: "Block A Winner · Champion",
    block: "Block A",
    victoryAnimation: COLOSSEUM_HADOU_FINISHER,
  },

  // CHAMPION (3000+ RP) — ONLY Don Chinjao & Lucy! (Custom Special-Attack Finishers!)
  {
    id: "don-chinjao",
    name: "Don Chinjao",
    characterId: "chinjao-drill",
    rankTier: "champion",
    rankIndex: 5,
    rankName: "Champion",
    rankPoints: 5440,
    bounty: 542_000,
    title: "The Drill · Block C Finalist",
    block: "Block C",
    victoryAnimation: "chinjao-drill-meteor",
  },
  {
    id: "lucy",
    name: "Lucy",
    characterId: "colosseum-lucy",
    rankTier: "champion",
    rankIndex: 5,
    rankName: "Champion",
    rankPoints: 5850,
    bounty: 550_000,
    title: "Gladiator #0556 · Champion",
    block: "Finals",
    victoryAnimation: COLOSSEUM_THOR_FINISHER,
  },
] as const;

/**
 * Distance decay weights across the 6 active ladder tiers (`0: Bronze` .. `5: Champion`).
 * Closer ranks are much more likely (`38` same tier, `24` ±1 tier), while cross-spectrum
 * upsets (`1.0` at 5 tiers apart) remain possible in both directions!
 */
const TIER_DISTANCE_WEIGHTS = [38, 24, 11, 5, 2.2, 1.0] as const;

export function playerColosseumTierIndex(points: number): 0 | 1 | 2 | 3 | 4 | 5 {
  const safe = Math.max(0, points);
  if (safe >= 5000) return 5;
  if (safe >= 3000) return 4;
  if (safe >= 1600) return 3;
  if (safe >= 800) return 2;
  if (safe >= 300) return 1;
  return 0;
}

export function colosseumBotTierProbabilities(playerPoints: number): number[] {
  const pTier = playerColosseumTierIndex(playerPoints);
  const raw = [0, 1, 2, 3, 4, 5].map((t) => TIER_DISTANCE_WEIGHTS[Math.abs(t - pTier)] ?? 1);
  const sum = raw.reduce((a, b) => a + b, 0);
  return raw.map((w) => w / sum);
}

/**
 * Picks a randomized Bronze->Champion Corrida Colosseum bot weighted toward the player's rank,
 * while keeping both lower-rank and higher-rank cross-matchups possible.
 */
export function pickColosseumTournamentBot(
  playerPoints: number,
  rand: () => number = Math.random,
): ColosseumTournamentBotSpec {
  const probs = colosseumBotTierProbabilities(playerPoints);
  let roll = rand();
  let chosenTier: 0 | 1 | 2 | 3 | 4 | 5 = 0;
  for (let t = 0; t < probs.length; t++) {
    roll -= probs[t];
    if (roll <= 0) {
      chosenTier = t as 0 | 1 | 2 | 3 | 4 | 5;
      break;
    }
  }
  const pool = COLOSSEUM_TOURNAMENT_BOTS.filter((b) => b.rankIndex === chosenTier);
  return pool[Math.min(pool.length - 1, Math.floor(rand() * pool.length))];
}
