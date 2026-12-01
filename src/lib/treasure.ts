import type { CharacterId } from "@/data/playable-characters";
import { TREASURE_POOLS } from "@/data/roster";

export const TREASURE_CHESTS = ["common", "uncommon", "rare", "epic", "legendary", "mythic", "divine"] as const;
export type ChestRarity = (typeof TREASURE_CHESTS)[number];
export type TreasureRarity = ChestRarity;

export const TREASURE_RARITIES: TreasureRarity[] = ["divine", "mythic", "legendary", "epic", "rare", "uncommon", "common"];

export const CHEST_PRICES: Record<ChestRarity, number> = {
  common: 50,
  uncommon: 200,
  rare: 500,
  epic: 1000,
  legendary: 2000,
  mythic: 3000,
  divine: 5000,
};

const CHEST_ODDS_BPS: Record<ChestRarity, Record<TreasureRarity, number>> = {
  common: { divine: 2, mythic: 10, legendary: 50, epic: 300, rare: 500, uncommon: 2000, common: 7138 },
  uncommon: { divine: 5, mythic: 50, legendary: 100, epic: 500, rare: 1000, uncommon: 6345, common: 2000 },
  rare: { divine: 15, mythic: 100, legendary: 300, epic: 1000, rare: 5585, uncommon: 2000, common: 1000 },
  epic: { divine: 40, mythic: 500, legendary: 1000, epic: 5960, rare: 2000, uncommon: 1000, common: 500 },
  legendary: { divine: 100, mythic: 1000, legendary: 5300, epic: 2000, rare: 1000, uncommon: 500, common: 100 },
  mythic: { divine: 350, mythic: 2500, legendary: 7150, epic: 0, rare: 0, uncommon: 0, common: 0 },
  divine: { divine: 1500, mythic: 8500, legendary: 0, epic: 0, uncommon: 0, rare: 0, common: 0 },
};

/** Chest drops: the chest-only crew plus the former achievement recruits (achievements now pay bounty). */
export const CHARACTER_POOLS: Record<TreasureRarity, readonly CharacterId[]> = TREASURE_POOLS;

export const TREASURE_RARITY_COLORS: Record<TreasureRarity, string> = {
  common: "#cbd5e1",
  uncommon: "#4ade80",
  rare: "#60a5fa",
  epic: "#c084fc",
  legendary: "#fbbf24",
  mythic: "#fb7185",
  divine: "#38f8ff",
};

/** Achievement-era grades mapped to the rarity colours, so every label of one rarity matches. */
const GRADE_RARITY: Record<string, TreasureRarity> = {
  starter: "common",
  crew: "rare",
  elite: "epic",
  legendary: "legendary",
  mythic: "mythic",
  divine: "divine",
};
export const CREATOR_COLOR = "#f2c56b";
export function rarityLabelColor(rarityOrGrade: string): string {
  const key = rarityOrGrade.toLowerCase();
  if (key === "creator") return CREATOR_COLOR;
  return TREASURE_RARITY_COLORS[(key in TREASURE_RARITY_COLORS ? key : GRADE_RARITY[key]) as TreasureRarity] ?? TREASURE_RARITY_COLORS.common;
}

/**
 * Odds in basis points (1/100 of a percent), always totalling exactly 10,000.
 * Some published tables add up to less than 100% (e.g. Legendary = 96%), so the
 * leftover chance goes to the chest's own rarity rather than to Common.
 */
export function chestOdds(chest: ChestRarity): Record<TreasureRarity, number> {
  const odds = { ...CHEST_ODDS_BPS[chest] };
  const remainder = 10_000 - Object.values(odds).reduce((sum, value) => sum + value, 0);
  odds[chest] += remainder;
  return odds;
}

/** Maps a ticket in [0, 10000) to a reward rarity, rarest first. */
export function rollRarity(chest: ChestRarity, ticket: number): TreasureRarity {
  const odds = chestOdds(chest);
  let cursor = 0;
  for (const rarity of TREASURE_RARITIES) {
    cursor += odds[rarity];
    if (ticket < cursor) return rarity;
  }
  return chest;
}

/** Ordinal rank used for animation intensity: common = 0 … mythic = 5. */
export function rarityRank(rarity: TreasureRarity): number {
  return TREASURE_CHESTS.indexOf(rarity);
}

export interface DailyShopOffer {
  characterId: CharacterId;
  rarity: "legendary" | "epic";
  price: number;
  originalPrice: number;
}

const PINNED_DAILY_SHOP: Record<string, readonly [CharacterId, CharacterId]> = {
  "2026-11-30": ["marco", "boa-hancock"],
};

function shopSeed(key: string): number {
  let h = 2166136261;
  for (let i = 0; i < key.length; i++) {
    h ^= key.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function priorDayKey(day: string): string {
  const dt = new Date(`${day}T12:00:00Z`);
  if (Number.isNaN(dt.getTime())) return "";
  dt.setUTCDate(dt.getUTCDate() - 1);
  return dt.toISOString().slice(0, 10);
}

function rawDailyPick(day: string): readonly [CharacterId, CharacterId] {
  const pinned = PINNED_DAILY_SHOP[day];
  if (pinned) return pinned;
  const legendPool = CHARACTER_POOLS.legendary;
  const epicPool = CHARACTER_POOLS.epic;
  const leg = legendPool[shopSeed(`shop:legendary:${day}`) % legendPool.length];
  const ep = epicPool[shopSeed(`shop:epic:${day}`) % epicPool.length];
  return [leg, ep];
}

/** Deterministic daily rotating shop characters (resets at 12:00 AM Eastern with `todayKey()`). */
export function getDailyShopOffers(day: string): DailyShopOffer[] {
  const pinned = PINNED_DAILY_SHOP[day];
  if (pinned) {
    return [
      { characterId: pinned[0], rarity: "legendary", price: 1500, originalPrice: 2000 },
      { characterId: pinned[1], rarity: "epic", price: 750, originalPrice: 1000 },
    ];
  }
  const prev = priorDayKey(day);
  const [prevLeg, prevEp] = prev ? rawDailyPick(prev) : ["", ""];
  const legendChoices = CHARACTER_POOLS.legendary.filter((id) => id !== prevLeg);
  const epicChoices = CHARACTER_POOLS.epic.filter((id) => id !== prevEp);
  const legPool = legendChoices.length ? legendChoices : CHARACTER_POOLS.legendary;
  const epPool = epicChoices.length ? epicChoices : CHARACTER_POOLS.epic;
  const leg = legPool[shopSeed(`shop:legendary:${day}`) % legPool.length];
  const ep = epPool[shopSeed(`shop:epic:${day}`) % epPool.length];
  return [
    { characterId: leg, rarity: "legendary", price: 1500, originalPrice: 2000 },
    { characterId: ep, rarity: "epic", price: 750, originalPrice: 1000 },
  ];
}

