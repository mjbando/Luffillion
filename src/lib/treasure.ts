import type { CharacterId } from "@/data/playable-characters";
import { TOURNAMENT_EXCLUSIVE_CHARACTER_IDS } from "@/data/chest-characters";
import { TREASURE_POOLS } from "@/data/roster";

export const TREASURE_CHESTS = ["common", "uncommon", "rare", "epic", "legendary", "mythic"] as const;
export type ChestRarity = (typeof TREASURE_CHESTS)[number];
export type TreasureRarity = ChestRarity;

export const TREASURE_RARITIES: TreasureRarity[] = ["mythic", "legendary", "epic", "rare", "uncommon", "common"];

export const CHEST_PRICES: Record<ChestRarity, number> = {
  common: 50,
  uncommon: 200,
  rare: 500,
  epic: 1000,
  legendary: 2000,
  mythic: 3000,
};

const CHEST_ODDS_BPS: Record<ChestRarity, Record<TreasureRarity, number>> = {
  common: { mythic: 10, legendary: 50, epic: 300, rare: 500, uncommon: 2000, common: 7000 },
  uncommon: { mythic: 50, legendary: 100, epic: 500, rare: 1000, uncommon: 6000, common: 2000 },
  rare: { mythic: 100, legendary: 300, epic: 1000, rare: 5500, uncommon: 2000, common: 1000 },
  epic: { mythic: 500, legendary: 1000, epic: 5000, rare: 2000, uncommon: 1000, common: 500 },
  legendary: { mythic: 1000, legendary: 5000, epic: 2000, rare: 1000, uncommon: 500, common: 100 },
  mythic: { mythic: 2500, legendary: 7500, epic: 0, rare: 0, uncommon: 0, common: 0 },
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
};

/** Achievement-era grades mapped to the rarity colours, so every label of one rarity matches. */
const GRADE_RARITY: Record<string, TreasureRarity> = { starter: "common", crew: "rare", elite: "epic", legendary: "legendary", mythic: "mythic" };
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

export type DailyShopRarity = "legendary" | "epic" | "rare";

export interface DailyShopOffer {
  characterId: CharacterId;
  rarity: DailyShopRarity;
  price: number;
  originalPrice: number;
}

/** Daily recruit prices: 25% off the matching chest price. */
const DAILY_SHOP_PRICES: Record<DailyShopRarity, { price: number; originalPrice: number }> = {
  legendary: { price: 1500, originalPrice: 2000 },
  epic: { price: 750, originalPrice: 1000 },
  rare: { price: 375, originalPrice: 500 },
};

/** Default board is one Legendary + one Epic; these days use different slot rarities. */
const DAILY_SHOP_SLOT_OVERRIDES: Record<string, readonly [DailyShopRarity, DailyShopRarity]> = {
  "2026-12-03": ["epic", "rare"],
};

const PINNED_DAILY_SHOP: Record<string, readonly [CharacterId, CharacterId]> = {
  "2026-11-30": ["marco", "boa-hancock"],
};

function dailyShopSlots(day: string): readonly [DailyShopRarity, DailyShopRarity] {
  return DAILY_SHOP_SLOT_OVERRIDES[day] ?? ["legendary", "epic"];
}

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
  if (pinned && pinned.every(id => !TOURNAMENT_EXCLUSIVE_CHARACTER_IDS.has(id))) return pinned;
  const [a, b] = dailyShopSlots(day);
  const pick = (rarity: DailyShopRarity) => CHARACTER_POOLS[rarity][shopSeed(`shop:${rarity}:${day}`) % CHARACTER_POOLS[rarity].length];
  return [pick(a), pick(b)];
}

/** Deterministic daily rotating shop characters (resets at 12:00 AM Eastern with `todayKey()`). */
export function getDailyShopOffers(day: string): DailyShopOffer[] {
  const slots = dailyShopSlots(day);
  const offer = (characterId: CharacterId, rarity: DailyShopRarity): DailyShopOffer => ({ characterId, rarity, ...DAILY_SHOP_PRICES[rarity] });
  const pinned = PINNED_DAILY_SHOP[day];
  if (pinned && pinned.every(id => !TOURNAMENT_EXCLUSIVE_CHARACTER_IDS.has(id))) return [offer(pinned[0], slots[0]), offer(pinned[1], slots[1])];
  // Never repeat yesterday's recruits back to back.
  const prev = priorDayKey(day);
  const yesterday = new Set<string>(prev ? rawDailyPick(prev) : []);
  return slots.map((rarity) => {
    const fresh = CHARACTER_POOLS[rarity].filter((id) => !yesterday.has(id));
    const pool = fresh.length ? fresh : CHARACTER_POOLS[rarity];
    return offer(pool[shopSeed(`shop:${rarity}:${day}`) % pool.length], rarity);
  });
}

