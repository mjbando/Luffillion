import { and, desc, eq, or, sql } from "drizzle-orm";
import { db } from "@/db";
import {
  accounts, achievementUnlocks, adventureClears, adventureProgress, archiveRuns,
  battlePassClaims, battlePassPurchases, bounties, captainProgression, characterUnlocks,
  cosmeticUnlocks, rankedMatches, rankedProfiles, rewardChests, runs, treasureChestOpenings,
} from "@/db/schema";
import { computeLevelProgress } from "@/data/battle-pass";
import type { Tier } from "@/data/tiers";
import { RequestProblem } from "./account-server";
import { getQuestionById } from "./daily";
import { getRankedQuestion } from "./ranked-questions";
import { peekRankedBanInfo, type RankedBanInfo } from "./ranked-moderation-server";
import type { RankedMatchState, RankedRoundState } from "./ranked-types";

export interface RankedAuditRoundSample {
  matchId: string;
  createdAt: Date;
  mode: "ranked" | "bot" | "friendly";
  roundNumber: number;
  prompt: string;
  answer: string;
  tier: Tier;
  responseMs: number;
  attempts: number;
}

export interface RankedCheatAudit {
  ban: RankedBanInfo;
  matchesScanned: number;
  answeredRounds: number;
  zeroMsCount: number;
  under500MsCount: number;
  under1000MsCount: number;
  under1500MsCount: number;
  under1000Pct: number;
  fastestMs: number | null;
  medianMs: number | null;
  averageMs: number | null;
  verdict: "clean" | "suspicious" | "flagged";
  reasons: string[];
  fastestRounds: RankedAuditRoundSample[];
  recentRounds: RankedAuditRoundSample[];
}

function resolvePrompt(questionId: string): string {
  return getRankedQuestion(questionId)?.prompt ?? getQuestionById(questionId)?.prompt ?? questionId;
}

function buildRankedCheatAudit(
  accountId: string,
  ban: RankedBanInfo,
  matches: Array<{
    id: string;
    player1Id: string;
    player2Id: string;
    state: RankedMatchState;
    createdAt: Date;
  }>,
): RankedCheatAudit {
  const samples: RankedAuditRoundSample[] = [];

  for (const match of matches) {
    const isP1 = match.player1Id === accountId;
    const mode: "ranked" | "bot" | "friendly" = match.state?.mode ?? "ranked";
    const roundsObj = match.state?.rounds ?? {};
    const indices = Object.keys(roundsObj)
      .map((k) => Number(k))
      .filter((n) => Number.isInteger(n) && n >= 0)
      .sort((a, b) => a - b);

    // Push in reverse round order per newest-first match so `samples` starts newest-first.
    const matchSamples: RankedAuditRoundSample[] = [];
    for (const idx of indices) {
      const r: RankedRoundState | undefined = roundsObj[idx];
      if (!r || typeof r.startedAt !== "number") continue;
      const pick = isP1 ? r.p1 : r.p2;
      if (!pick || typeof pick.answeredAt !== "number") continue;
      const responseMs = Math.max(0, Math.round(pick.answeredAt - r.startedAt));
      matchSamples.push({
        matchId: match.id,
        createdAt: match.createdAt,
        mode,
        roundNumber: idx + 1,
        prompt: resolvePrompt(r.questionId),
        answer: pick.answer,
        tier: pick.tier,
        responseMs,
        attempts: isP1 ? (r.p1Attempts ?? 1) : (r.p2Attempts ?? 1),
      });
    }
    for (let i = matchSamples.length - 1; i >= 0; i--) {
      samples.push(matchSamples[i]);
    }
  }

  const answeredRounds = samples.length;
  let zeroMsCount = 0;
  let under500MsCount = 0;
  let under1000MsCount = 0;
  let under1500MsCount = 0;
  let totalMs = 0;
  const sortedMs: number[] = [];

  for (const s of samples) {
    if (s.responseMs === 0) zeroMsCount++;
    if (s.responseMs < 500) under500MsCount++;
    if (s.responseMs < 1000) under1000MsCount++;
    if (s.responseMs < 1500) under1500MsCount++;
    totalMs += s.responseMs;
    sortedMs.push(s.responseMs);
  }
  sortedMs.sort((a, b) => a - b);

  const fastestMs = sortedMs.length ? sortedMs[0] : null;
  const medianMs = sortedMs.length
    ? sortedMs.length % 2 === 1
      ? sortedMs[(sortedMs.length - 1) / 2]
      : Math.round((sortedMs[sortedMs.length / 2 - 1] + sortedMs[sortedMs.length / 2]) / 2)
    : null;
  const averageMs = sortedMs.length ? Math.round(totalMs / sortedMs.length) : null;
  const under1000Pct = answeredRounds > 0 ? Math.round((under1000MsCount / answeredRounds) * 100) : 0;

  const reasons: string[] = [];
  let verdict: "clean" | "suspicious" | "flagged" = "clean";

  if (zeroMsCount >= 2) {
    verdict = "flagged";
    reasons.push(`${zeroMsCount} rounds locked at 0ms (pre-start submission exploit).`);
  } else if (zeroMsCount === 1) {
    verdict = "suspicious";
    reasons.push("1 round locked at 0ms (pre-start submission timing).");
  }

  if (under500MsCount >= 2) {
    verdict = "flagged";
    reasons.push(`${under500MsCount} rounds answered in under 500ms (automated script speed).`);
  } else if (under500MsCount === 1 && verdict === "clean") {
    verdict = "suspicious";
    reasons.push("1 round answered in under 500ms.");
  }

  if (answeredRounds >= 5 && under1000Pct >= 40) {
    verdict = "flagged";
    reasons.push(`${under1000MsCount}/${answeredRounds} rounds (${under1000Pct}%) answered in under 1.00s.`);
  } else if ((answeredRounds >= 4 && under1000Pct >= 20) || under1000MsCount >= 3) {
    if (verdict === "clean") verdict = "suspicious";
    reasons.push(`${under1000MsCount}/${answeredRounds} rounds (${under1000Pct}%) answered in under 1.00s.`);
  }

  if (answeredRounds >= 5 && medianMs !== null && medianMs < 1100) {
    verdict = "flagged";
    reasons.push(`Median answer time is ${medianMs}ms across ${answeredRounds} rounds.`);
  } else if (answeredRounds >= 5 && medianMs !== null && medianMs < 1500 && verdict === "clean") {
    verdict = "suspicious";
    reasons.push(`Unusually fast median answer time (${medianMs}ms across ${answeredRounds} rounds).`);
  }

  const fastestRounds = [...samples]
    .sort((a, b) => a.responseMs - b.responseMs || b.createdAt.getTime() - a.createdAt.getTime())
    .slice(0, 15);
  const recentRounds = samples.slice(0, 25);

  return {
    ban,
    matchesScanned: matches.length,
    answeredRounds,
    zeroMsCount,
    under500MsCount,
    under1000MsCount,
    under1500MsCount,
    under1000Pct,
    fastestMs,
    medianMs,
    averageMs,
    verdict,
    reasons,
    fastestRounds,
    recentRounds,
  };
}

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
  const [account] = await db.select({ id: accounts.id, username: accounts.username, createdAt: accounts.createdAt, character: accounts.equippedCharacter, berries: accounts.coins })
    .from(accounts).where(eq(accounts.id, id)).limit(1);
  if (!account) throw new RequestProblem(404, "Captain not found.");

  const [[progress], [ranked], [bounty], [adventure], characters, achievements, cosmetics, claims, purchases, chests, openings, daily, archive, clears, matches, ban] = await Promise.all([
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
    db.select({
      id: rankedMatches.id,
      player1Id: rankedMatches.player1Id,
      player2Id: rankedMatches.player2Id,
      status: rankedMatches.status,
      winnerId: rankedMatches.winnerId,
      isDraw: rankedMatches.isDraw,
      state: rankedMatches.state,
      createdAt: rankedMatches.createdAt,
    }).from(rankedMatches).where(or(eq(rankedMatches.player1Id, id), eq(rankedMatches.player2Id, id))).orderBy(desc(rankedMatches.createdAt)).limit(50),
    peekRankedBanInfo(id),
  ]);

  const rankedAudit = buildRankedCheatAudit(id, ban, matches);

  return {
    account,
    progression: progress ?? null,
    levels: computeLevelProgress(progress?.xp ?? 0, Boolean(progress?.premiumS1)),
    ranked: ranked ?? null,
    rankedAudit,
    dailyBounty: bounty?.total ?? 0,
    adventureCompleted: adventure?.completed ?? 0,
    characters,
    achievements,
    cosmetics,
    claims,
    purchases,
    unopenedChests: chests,
    recentChestOpenings: openings,
    recentDaily: daily,
    recentArchive: archive,
    recentAdventureClears: clears,
    recentRanked: matches.slice(0, 20).map(({ status, winnerId, isDraw, createdAt }) => ({
      status,
      isDraw,
      createdAt,
      outcome: status !== "finished" ? "ongoing" : isDraw ? "draw" : winnerId === id ? "win" : winnerId ? "loss" : "unknown",
    })),
  };
}
