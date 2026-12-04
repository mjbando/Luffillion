import { and, desc, eq, or, sql } from "drizzle-orm";
import { db } from "@/db";
import {
  accounts, achievementUnlocks, adventureClears, adventureProgress, archiveRuns,
  battlePassClaims, battlePassPurchases, bounties, captainProgression, characterUnlocks,
  cosmeticUnlocks, rankedMatches, rankedProfiles, rewardChests, runs, treasureChestOpenings,
} from "@/db/schema";
import { computeLevelProgress } from "@/data/battle-pass";
import { RequestProblem } from "./account-server";

/** Only deliberately selected game data is returned. Never expose password hashes, sessions,
 * payment metadata, or other accounts' secrets. No backfills or writes on an inspection. */
export async function searchPlayers(query: string) {
  const term = query.trim().toLowerCase();
  if (!/^[a-z0-9_-]{2,24}$/.test(term)) throw new RequestProblem(400, "Search using 2–24 letters, numbers, underscores or dashes.");
  // Escape LIKE metacharacters so '_' is a literal username character.
  const escaped = term.replace(/[_%\\]/g, "\\$&");
  return db.select({ id: accounts.id, username: accounts.username })
    .from(accounts).where(sql`${accounts.usernameKey} LIKE ${`%${escaped}%`} ESCAPE '\\'`)
    .orderBy(accounts.usernameKey).limit(21);
}

export async function inspectPlayer(id: string) {
  if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id)) throw new RequestProblem(400, "Invalid captain.");
  const [account] = await db.select({ username: accounts.username, createdAt: accounts.createdAt, character: accounts.equippedCharacter, berries: accounts.coins })
    .from(accounts).where(eq(accounts.id, id)).limit(1);
  if (!account) throw new RequestProblem(404, "Captain not found.");

  const [[progress], [ranked], [bounty], [adventure], characters, achievements, cosmetics, claims, purchases, chests, openings, daily, archive, clears, matches] = await Promise.all([
    db.select({ xp: captainProgression.xp, premiumS1: captainProgression.premiumS1, premiumUnlockedAt: captainProgression.premiumUnlockedAt,
      hintTokens: captainProgression.hintTokens, doubleXpTokens: captainProgression.doubleXpTokens, doubleXpUntil: captainProgression.doubleXpUntil,
      doubleRpTokens: captainProgression.doubleRpTokens, doubleRpUntil: captainProgression.doubleRpUntil, streakProtectors: captainProgression.streakProtectors,
      nameColor: captainProgression.equippedNameColor, frame: captainProgression.equippedFrame, banner: captainProgression.equippedBanner,
      victory: captainProgression.equippedVictory, death: captainProgression.equippedDeath }).from(captainProgression).where(eq(captainProgression.accountId, id)).limit(1),
    db.select({ points: rankedProfiles.points, wins: rankedProfiles.wins, losses: rankedProfiles.losses, draws: rankedProfiles.draws,
      winStreak: rankedProfiles.winStreak, bestStreak: rankedProfiles.bestStreak, bounty: rankedProfiles.bounty, lastSeenAt: rankedProfiles.lastSeenAt })
      .from(rankedProfiles).where(eq(rankedProfiles.accountId, id)).limit(1),
    db.select({ total: bounties.total }).from(bounties).where(eq(bounties.accountId, id)).limit(1),
    db.select({ completed: adventureProgress.completed }).from(adventureProgress).where(eq(adventureProgress.accountId, id)).limit(1),
    db.select({ id: characterUnlocks.characterId, source: characterUnlocks.source, unlockedAt: characterUnlocks.unlockedAt })
      .from(characterUnlocks).where(eq(characterUnlocks.accountId, id)).orderBy(characterUnlocks.characterId),
    db.select({ id: achievementUnlocks.achievementId, unlockedAt: achievementUnlocks.unlockedAt }).from(achievementUnlocks).where(eq(achievementUnlocks.accountId, id)).orderBy(achievementUnlocks.achievementId),
    db.select({ kind: cosmeticUnlocks.kind, id: cosmeticUnlocks.itemId }).from(cosmeticUnlocks).where(eq(cosmeticUnlocks.accountId, id)).orderBy(cosmeticUnlocks.kind, cosmeticUnlocks.itemId),
    db.select({ season: battlePassClaims.season, level: battlePassClaims.level, track: battlePassClaims.track, claimedAt: battlePassClaims.claimedAt })
      .from(battlePassClaims).where(eq(battlePassClaims.accountId, id)).orderBy(desc(battlePassClaims.season), battlePassClaims.track, battlePassClaims.level),
    db.select({ provider: battlePassPurchases.provider, status: battlePassPurchases.status, amountCents: battlePassPurchases.amountCents, createdAt: battlePassPurchases.createdAt })
      .from(battlePassPurchases).where(eq(battlePassPurchases.accountId, id)).orderBy(desc(battlePassPurchases.createdAt)).limit(20),
    db.select({ rarity: rewardChests.chestRarity, source: rewardChests.source, createdAt: rewardChests.createdAt })
      .from(rewardChests).where(and(eq(rewardChests.accountId, id), sql`${rewardChests.openedAt} IS NULL`)).orderBy(desc(rewardChests.createdAt)).limit(50),
    db.select({ chest: treasureChestOpenings.chestRarity, reward: treasureChestOpenings.rewardRarity, character: treasureChestOpenings.characterId, createdAt: treasureChestOpenings.createdAt })
      .from(treasureChestOpenings).where(eq(treasureChestOpenings.accountId, id)).orderBy(desc(treasureChestOpenings.createdAt)).limit(20),
    db.select({ day: runs.dayKey, score: runs.score, solved: runs.solved, createdAt: runs.createdAt }).from(runs).where(eq(runs.accountId, id)).orderBy(desc(runs.dayKey)).limit(20),
    db.select({ day: archiveRuns.dayKey, score: archiveRuns.score, solved: archiveRuns.solved, createdAt: archiveRuns.createdAt }).from(archiveRuns).where(eq(archiveRuns.accountId, id)).orderBy(desc(archiveRuns.dayKey)).limit(20),
    db.select({ level: adventureClears.level, score: adventureClears.bestScore, clearedAt: adventureClears.clearedAt }).from(adventureClears).where(eq(adventureClears.accountId, id)).orderBy(desc(adventureClears.level)).limit(20),
    db.select({ status: rankedMatches.status, winnerId: rankedMatches.winnerId, isDraw: rankedMatches.isDraw, createdAt: rankedMatches.createdAt })
      .from(rankedMatches).where(or(eq(rankedMatches.player1Id, id), eq(rankedMatches.player2Id, id))).orderBy(desc(rankedMatches.createdAt)).limit(20),
  ]);
  return { account, progression: progress ?? null, levels: computeLevelProgress(progress?.xp ?? 0, Boolean(progress?.premiumS1)),
    ranked: ranked ?? null, dailyBounty: bounty?.total ?? 0, adventureCompleted: adventure?.completed ?? 0,
    characters, achievements, cosmetics, claims, purchases, unopenedChests: chests, recentChestOpenings: openings,
    recentDaily: daily, recentArchive: archive, recentAdventureClears: clears,
    recentRanked: matches.map(({ winnerId, ...m }) => ({ ...m, outcome: m.status !== "finished" ? "ongoing" : m.isDraw ? "draw" : winnerId === id ? "win" : winnerId ? "loss" : "unknown" })) };
}
