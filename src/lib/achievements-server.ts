import { and, eq, inArray, lte, sql } from "drizzle-orm";
import { db } from "@/db";
import { accounts, achievementUnlocks, archiveRuns, checkpoints, coinLedger, runs } from "@/db/schema";
import { BOUNTY_ACHIEVEMENTS, evaluateAchievements, type AchievementReport, type RunLike } from "./achievements";
import { creditCoins } from "./currency-server";
import { achievementXpAmount, creditXp, ensureBattlePassTables } from "./battle-pass-server";
import { todayKey } from "./daily";
import { RequestProblem } from "./account-server";
import { UPDATE_LIVE } from "./release";

type AchievementDB = Parameters<Parameters<typeof db.transaction>[0]>[0] | typeof db;
type ScoreBucket = { day: string; score: number; count: number };

/** Past Eastern calendar days (< today) are immutable; cache their score histograms per worker. */
const finalizedDayBuckets = new Map<string, ScoreBucket[]>();
const recentDailyAchievementCheck = new Map<string, number>();
const dailyAchievementChecksInFlight = new Map<string, Promise<{ newlyUnlocked: string[] }>>();

export function invalidateDailyAchievementCheck(accountId: string) {
  recentDailyAchievementCheck.delete(accountId);
  // Do not let an older in-flight check re-establish the throttle after invalidation.
  dailyAchievementChecksInFlight.delete(accountId);
}

/** Called with a transaction client or root db pool (parallelizes reads when using root pool). */
export async function evaluateAchievementsFor(tx: AchievementDB, accountId: string): Promise<AchievementReport> {
  const today = todayKey();
  const isRootPool = tx === db;
  let rows: RunLike[];
  let active: { progress: RunLike extends never ? never : typeof checkpoints.$inferSelect["progress"] }[];
  let archived: RunLike[];
  let unlocked: { id: string; at: Date }[];

  if (isRootPool) {
    [rows, active, archived, unlocked] = await Promise.all([
      db.select({ dayKey: runs.dayKey, score: runs.score, solved: runs.solved,
        niche: runs.niche, mistakes: runs.mistakes, legs: runs.legs,
      }).from(runs).where(and(eq(runs.accountId, accountId), lte(runs.dayKey, today))),
      db.select({ progress: checkpoints.progress }).from(checkpoints)
        .where(and(eq(checkpoints.accountId, accountId), lte(checkpoints.dayKey, today))),
      UPDATE_LIVE ? db.select({ dayKey: archiveRuns.dayKey, score: archiveRuns.score, solved: archiveRuns.solved,
        niche: archiveRuns.niche, mistakes: archiveRuns.mistakes, legs: archiveRuns.legs,
      }).from(archiveRuns).where(eq(archiveRuns.accountId, accountId)) : Promise.resolve([] as RunLike[]),
      db.select({ id: achievementUnlocks.achievementId, at: achievementUnlocks.unlockedAt })
        .from(achievementUnlocks).where(eq(achievementUnlocks.accountId, accountId)),
    ]);
  } else {
    rows = await tx.select({ dayKey: runs.dayKey, score: runs.score, solved: runs.solved,
      niche: runs.niche, mistakes: runs.mistakes, legs: runs.legs,
    }).from(runs).where(and(eq(runs.accountId, accountId), lte(runs.dayKey, today)));
    active = await tx.select({ progress: checkpoints.progress }).from(checkpoints)
      .where(and(eq(checkpoints.accountId, accountId), lte(checkpoints.dayKey, today)));
    archived = UPDATE_LIVE ? await tx.select({ dayKey: archiveRuns.dayKey, score: archiveRuns.score, solved: archiveRuns.solved,
      niche: archiveRuns.niche, mistakes: archiveRuns.mistakes, legs: archiveRuns.legs,
    }).from(archiveRuns).where(eq(archiveRuns.accountId, accountId)) : [];
    unlocked = await tx.select({ id: achievementUnlocks.achievementId, at: achievementUnlocks.unlockedAt })
      .from(achievementUnlocks).where(eq(achievementUnlocks.accountId, accountId));
  }
  const existing = new Map(unlocked.map(u => [u.id, u.at]));

  // A rank at submission is provisional. Use the actual scores of ALL players
  // for that daily challenge once its Eastern calendar day has ended.
  const days = [...new Set(rows.map(r => r.dayKey).filter(day => day < today))];
  const uncachedDays = days.filter((d) => !finalizedDayBuckets.has(d));
  if (uncachedDays.length) {
    const freshScores = await tx.select({ day: runs.dayKey, score: runs.score, count: sql<number>`count(*)::int` })
      .from(runs).where(inArray(runs.dayKey, uncachedDays)).groupBy(runs.dayKey, runs.score);
    for (const d of uncachedDays) finalizedDayBuckets.set(d, []);
    for (const row of freshScores) finalizedDayBuckets.get(row.day)!.push(row);
  }
  const byDay = new Map<string, ScoreBucket[]>();
  for (const d of days) byDay.set(d, finalizedDayBuckets.get(d) ?? []);
  for (const row of rows) {
    const buckets = byDay.get(row.dayKey) ?? [];
    row.standing = {
      finalized: row.dayKey < today,
      others: Math.max(0, buckets.reduce((n, b) => n + b.count, 0) - 1),
      beaten: buckets.reduce((n, b) => n + (b.score < row.score ? b.count : 0), 0),
      rank: 1 + buckets.reduce((n, b) => n + (b.score > row.score ? b.count : 0), 0),
    };
  }

  const report = evaluateAchievements(rows, existing, active.map(a => a.progress), archived);
  const inserted = report.newlyUnlocked.length ? await tx.insert(achievementUnlocks)
    .values(report.newlyUnlocked.map(id => ({ accountId, achievementId: id })))
    .onConflictDoNothing().returning({ id: achievementUnlocks.achievementId, at: achievementUnlocks.unlockedAt }) : [];
  for (const row of inserted) existing.set(row.id, row.at);
  if (inserted.length) {
    const xpAwards = inserted.map((row) => {
      const goal = row.id.replace(/^bounty-/, "");
      return { source: "achievement" as const, ref: goal, amount: achievementXpAmount(goal) };
    });
    await creditXp(tx, accountId, xpAwards, true);
  }
  const result = evaluateAchievements(rows, existing, active.map(a => a.progress), archived);
  // Each earned achievement's berries can be claimed once (including ones earned before the update).
  const claimed = UPDATE_LIVE ? new Set((await tx.select({ ref: coinLedger.ref }).from(coinLedger)
    .where(and(eq(coinLedger.accountId, accountId), eq(coinLedger.source, VOYAGE_BADGE_SOURCE)))).map(row => row.ref)) : new Set<string>();
  const achievements = result.achievements.map(a => UPDATE_LIVE
    ? { ...a, claimed: claimed.has(a.id), claimable: a.unlocked && !!a.berries && !claimed.has(a.id) }
    : a);
  return { achievements, newlyUnlocked: inserted.map(row => row.id) };
}

/** coin_ledger source for Daily Voyage achievement rewards (ref = achievement id). */
export const VOYAGE_BADGE_SOURCE = "voyage-badge" as const;

/**
 * Claim a Daily Voyage achievement's berries (once). Works for achievements earned before the
 * update too: the captain keeps the character it gave them and the new id is recorded.
 */
export async function claimVoyageAchievement(accountId: string, id: unknown): Promise<AchievementReport & { paid: number }> {
  const def = BOUNTY_ACHIEVEMENTS.find((a) => a.id === id);
  if (!UPDATE_LIVE || !def?.berries) throw new RequestProblem(400, "There's nothing to claim for that achievement.");
  await ensureBattlePassTables();
  return db.transaction(async tx => {
    await tx.select({ id: accounts.id }).from(accounts).where(eq(accounts.id, accountId)).for("update");
    const before = await evaluateAchievementsFor(tx, accountId);
    if (!before.achievements.find((a) => a.id === def.id)?.unlocked) throw new RequestProblem(403, "Earn this achievement first.");
    await tx.insert(achievementUnlocks).values({ accountId, achievementId: def.id }).onConflictDoNothing();
    const paid = await creditCoins(tx, accountId, { source: VOYAGE_BADGE_SOURCE, ref: def.id, amount: def.berries! });
    return { ...await evaluateAchievementsFor(tx, accountId), paid };
  });
}

// Opening the collection also backfills eligible old voyages and finalized leaderboards.
export async function loadAchievements(accountId: string): Promise<AchievementReport> {
  await ensureBattlePassTables();
  return evaluateAchievementsFor(db, accountId);
}

/** Throttled lock-free check for /api/daily page loads so opening the home page stays fast. */
export async function loadAchievementsForDailyLoad(accountId: string): Promise<{ newlyUnlocked: string[] }> {
  const pending = dailyAchievementChecksInFlight.get(accountId);
  if (pending) return pending;
  const now = Date.now();
  const prev = recentDailyAchievementCheck.get(accountId) ?? 0;
  if (now - prev < 300_000) return { newlyUnlocked: [] };
  if (recentDailyAchievementCheck.size > 2000) recentDailyAchievementCheck.clear();
  const work = (async () => {
    await ensureBattlePassTables();
    const report = await evaluateAchievementsFor(db, accountId);
    return { newlyUnlocked: report.newlyUnlocked };
  })();
  dailyAchievementChecksInFlight.set(accountId, work);
  try {
    const result = await work;
    if (dailyAchievementChecksInFlight.get(accountId) === work) recentDailyAchievementCheck.set(accountId, Date.now());
    return result;
  } finally {
    if (dailyAchievementChecksInFlight.get(accountId) === work) dailyAchievementChecksInFlight.delete(accountId);
  }
}
