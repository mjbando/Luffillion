import { randomInt, randomUUID } from "node:crypto";
import { seasonRef } from "./season-reset-server";
import { and, asc, eq, isNull } from "drizzle-orm";
import type { db } from "@/db";
import { accounts, achievementUnlocks, characterUnlocks, rankedProfiles, rewardChests, treasureChestOpenings } from "@/db/schema";
import { characterById } from "@/data/playable-characters";
import { rosterEntry } from "@/data/roster";
import { CELESTIAL_BONUS, CELESTIAL_CHEST_PRICE, CELESTIAL_POOL } from "@/data/season2-characters";
import { LEGEND_MIN, RANK_TIERS } from "./ranked";
import { UPDATE_LIVE } from "./release";
import { CHARACTER_POOLS, CHEST_PRICES, TREASURE_CHESTS, rollRarity, type ChestRarity, type TreasureRarity } from "./treasure";
import {
  RANKED_ACHIEVEMENTS,
  rankOfChestRef,
  RANK_CHEST_SOURCE,
  rewardChestLabel,
  type RankedAchievementStatus,
  type UnopenedChest,
} from "./ranked-achievements";

type Tx = Parameters<Parameters<typeof db.transaction>[0]>[0];
type Executor = Tx | typeof db;

/** Every chest that can sit in a captain's collection: the six sold in the shop, and the Celestial Chest. */
export type AnyChest = ChestRarity | "celestial";
const isAnyChest = (id: string): id is AnyChest => id === "celestial" || TREASURE_CHESTS.includes(id as ChestRarity);

export interface ChestRollResult {
  chestRarity: AnyChest;
  rewardRarity: TreasureRarity | "celestial";
  /** A Celestial Chest turned up as well. It waits with the other unopened chests. */
  celestialChest?: true;
  characterId: string;
  characterName: string;
  duplicateCoins: number;
  cost: number;
}

/**
 * Rolls a chest for an account whose captain_accounts row is already locked (FOR UPDATE) in `tx`.
 * Records the opening and unlocks the character; duplicates refund half the chest's shop price.
 * Returns the reward and the coin change caused by the duplicate refund (the caller handles cost).
 */
export async function rollChestFor(tx: Tx, accountId: string, chest: AnyChest, cost: number): Promise<ChestRollResult> {
  if (chest === "celestial") return rollCelestialChest(tx, accountId, cost);
  const rewardRarity = rollRarity(chest, randomInt(10_000));
  const pool = CHARACTER_POOLS[rewardRarity];
  const character = characterById(pool[randomInt(pool.length)]);
  const [earned] = await tx.select({ id: characterUnlocks.characterId }).from(characterUnlocks)
    .where(and(eq(characterUnlocks.accountId, accountId), eq(characterUnlocks.characterId, character.id))).limit(1);
  // Former achievement recruits are also owned by anyone who earned them through the old achievement.
  const legacyAchievementId = rosterEntry(character.id)?.legacyAchievementId;
  const [earnedLegacy] = !earned && legacyAchievementId
    ? await tx.select({ id: achievementUnlocks.achievementId }).from(achievementUnlocks)
      .where(and(eq(achievementUnlocks.accountId, accountId), eq(achievementUnlocks.achievementId, legacyAchievementId))).limit(1)
    : [];
  const duplicateCoins = earned || earnedLegacy ? Math.floor(CHEST_PRICES[chest] / 2) : 0;
  if (!duplicateCoins) {
    await tx.insert(characterUnlocks).values({ accountId, characterId: character.id, source: "chest" }).onConflictDoNothing();
  }
  await tx.insert(treasureChestOpenings).values({ accountId, chestRarity: chest, rewardRarity, characterId: character.id, duplicateCoins, cost });
  const bonus = randomInt(1000) < (CELESTIAL_BONUS[chest] ?? 0);
  if (bonus) await tx.insert(rewardChests).values({ accountId, chestRarity: "celestial", source: "celestial-bonus", ref: randomUUID() });
  return { chestRarity: chest, rewardRarity, characterId: character.id, characterName: character.name, duplicateCoins, cost, ...(bonus ? { celestialChest: true as const } : {}) };
}

/** One of three captains, each as likely as the others. A repeat pays back half the chest's price. */
async function rollCelestialChest(tx: Tx, accountId: string, cost: number): Promise<ChestRollResult> {
  const character = characterById(CELESTIAL_POOL[randomInt(CELESTIAL_POOL.length)]);
  const added = await tx.insert(characterUnlocks).values({ accountId, characterId: character.id, source: "celestial" }).onConflictDoNothing().returning({ id: characterUnlocks.characterId });
  const duplicateCoins = added.length ? 0 : CELESTIAL_CHEST_PRICE / 2;
  await tx.insert(treasureChestOpenings).values({ accountId, chestRarity: "celestial", rewardRarity: "celestial", characterId: character.id, duplicateCoins, cost });
  return { chestRarity: "celestial", rewardRarity: "celestial", characterId: character.id, characterName: character.name, duplicateCoins, cost };
}

/**
 * Grants the chest for every rank up to the one `points` reaches (once each; Bronze is free for
 * everyone). Returns the newly earned rank-chest achievement ids.
 */
export async function grantRankChests(tx: Executor, accountId: string, points: number): Promise<string[]> {
  if (!UPDATE_LIVE || accountId.startsWith("~")) return [];
  const reached = RANKED_ACHIEVEMENTS.filter((a) => rankTierMin(a.tier) <= Math.max(0, points));
  if (!reached.length) return [];
  const inserted = await tx.insert(rewardChests)
    .values(reached.map((a) => ({ accountId, chestRarity: a.chest, source: RANK_CHEST_SOURCE, ref: seasonRef(a.tier) })))
    .onConflictDoNothing()
    .returning({ ref: rewardChests.ref });
  return inserted.map((row) => `rank-${rankOfChestRef(row.ref)}`);
}

const rankTierMin = (tier: string) => RANK_TIERS.find((t) => t.id === tier)?.min ?? Infinity;

export async function listUnopenedChests(tx: Executor, accountId: string): Promise<UnopenedChest[]> {
  const rows = await tx.select().from(rewardChests)
    .where(and(eq(rewardChests.accountId, accountId), isNull(rewardChests.openedAt)))
    .orderBy(asc(rewardChests.createdAt));
  return rows
    .filter((row) => isAnyChest(row.chestRarity))
    .map((row) => ({
      id: row.id,
      chestRarity: row.chestRarity as AnyChest,
      source: row.source,
      ref: row.ref,
      label: rewardChestLabel(row.source, row.ref),
      createdAt: row.createdAt.toISOString(),
    }));
}

/** Rank chest progress. Also grants any rank chest already earned (Bronze for everyone, or a rank reached before this shipped). */
export async function loadRankedAchievements(tx: Executor, accountId: string): Promise<RankedAchievementStatus[]> {
  const [profile] = await tx.select({ points: rankedProfiles.points })
    .from(rankedProfiles).where(eq(rankedProfiles.accountId, accountId)).limit(1);
  await grantRankChests(tx, accountId, profile?.points ?? 0);
  const rows = await tx.select().from(rewardChests).where(and(
    eq(rewardChests.accountId, accountId),
    eq(rewardChests.source, RANK_CHEST_SOURCE),
  ));
  const byRef = new Map(rows.map((row) => [row.ref, row]));
  return RANKED_ACHIEVEMENTS.map((a) => {
    const row = byRef.get(seasonRef(a.tier));
    return {
      ...a,
      ...(a.tier === "legend" && (profile?.points ?? 0) < LEGEND_MIN
        ? { title: "Legend Rank", description: "Reach Legend rank in Ranked." }
        : {}),
      unlocked: Boolean(row),
      unlockedAt: row ? row.createdAt.toISOString() : null,
      minPoints: rankTierMin(a.tier),
      progress: Math.min(rankTierMin(a.tier), Math.max(0, profile?.points ?? 0)),
      unopenedChestId: row && !row.openedAt ? row.id : null,
    };
  });
}

/** Opens one of the account's unopened reward chests (free). */
export async function openRewardChest(tx: Tx, accountId: string, rewardChestId: string) {
  const [account] = await tx.select({ coins: accounts.coins }).from(accounts).where(eq(accounts.id, accountId)).for("update");
  if (!account) return null;
  const [chestRow] = await tx.select().from(rewardChests)
    .where(and(eq(rewardChests.id, rewardChestId), eq(rewardChests.accountId, accountId)))
    .for("update").limit(1);
  if (!chestRow || chestRow.openedAt || !isAnyChest(chestRow.chestRarity)) return { account, chest: null };
  const result = await rollChestFor(tx, accountId, chestRow.chestRarity, 0);
  await tx.update(rewardChests).set({ openedAt: new Date() }).where(eq(rewardChests.id, chestRow.id));
  const coins = account.coins + result.duplicateCoins;
  if (result.duplicateCoins) await tx.update(accounts).set({ coins }).where(eq(accounts.id, accountId));
  return { account: { coins }, chest: result };
}
