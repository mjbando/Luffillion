import { CREATOR_CHARACTERS } from "@/data/playable-characters";
import { and, eq, gte, inArray, sql, ne, notInArray } from "drizzle-orm";
import { db } from "@/db";
import { accounts, achievementUnlocks, characterUnlocks, coinLedger, rankedMatches, rankedProfiles, treasureChestOpenings } from "@/db/schema";
import { ownedCharacterIdsFor } from "./crew-server";
import { creditCoins } from "./currency-server";
import { achievementXpAmount, creditXp } from "./battle-pass-server";
import { RequestProblem } from "./account-server";
import { UPDATE_LIVE } from "./release";
import { RANKED_SEASON } from "./ranked";
import { ACHIEVEMENT_SEASON_2, achievementSeason } from "./achievement-season";
import { ensureSeasonReset, seasonOpenedAt, seasonRef } from "./season-reset-server";
import {
  activeRankedAchievements,
  BOUNTY_MILESTONES,
  OUTSIDE_BATTLE_GOALS,
  rankedAchievementFor, rankedAchievementById,
  RANKED_BERRY_ACHIEVEMENTS,
  STRAW_HAT_CREW,
  type MilestoneReport,
  type RankedBerryAchievementStatus,
} from "./ranked-achievements";

type Tx = Parameters<Parameters<typeof db.transaction>[0]>[0];
type Executor = Tx | typeof db;

const MILESTONE_SOURCE = "milestone" as const;
const RANKED_BADGE_SOURCE = "ranked-badge" as const;

async function balanceOf(tx: Executor, accountId: string) {
  const [row] = await tx.select({ coins: accounts.coins }).from(accounts).where(eq(accounts.id, accountId)).limit(1);
  return row?.coins ?? 0;
}

/** Season bounty: only ranked wins (bots included) raise it. */
export async function rankedBountyFor(tx: Executor, accountId: string): Promise<number> {
  const [row] = await tx.select({ bounty: rankedProfiles.bounty }).from(rankedProfiles).where(eq(rankedProfiles.accountId, accountId)).limit(1);
  return row?.bounty ?? 0;
}

async function claimedRefs(tx: Executor, accountId: string, source: string) {
  const rows = await tx.select({ ref: coinLedger.ref }).from(coinLedger)
    .where(and(eq(coinLedger.accountId, accountId), eq(coinLedger.source, source)));
  return new Set(rows.map((row) => row.ref));
}

// ---------- Bounty milestones ----------

export async function loadMilestones(tx: Executor, accountId: string): Promise<MilestoneReport> {
  const [bounty, claimed] = await Promise.all([rankedBountyFor(tx, accountId), claimedRefs(tx, accountId, MILESTONE_SOURCE)]);
  return {
    bounty,
    milestones: BOUNTY_MILESTONES.map((m) => ({ ...m, reached: bounty >= m.bounty, claimed: claimed.has(seasonRef(m.bounty)) })),
  };
}

export async function claimMilestone(accountId: string, bounty: unknown) {
  const milestone = BOUNTY_MILESTONES.find((m) => m.bounty === bounty);
  if (!UPDATE_LIVE || !milestone) throw new RequestProblem(400, "Choose a bounty milestone to claim.");
  return db.transaction(async (tx) => {
    await tx.select({ id: accounts.id }).from(accounts).where(eq(accounts.id, accountId)).for("update");
    const total = await rankedBountyFor(tx, accountId);
    if (total < milestone.bounty) throw new RequestProblem(403, "Raise your bounty to reach this milestone first.");
    const paid = await creditCoins(tx, accountId, { source: MILESTONE_SOURCE, ref: seasonRef(milestone.bounty), amount: milestone.berries });
    return { paid, berries: await balanceOf(tx, accountId), milestones: await loadMilestones(tx, accountId) };
  });
}

// ---------- Ranked achievements that pay berries ----------

export interface SeasonRecord { wins: number; pvpWins: number; streak: number; bestStreak: number }
/** A captain's ranked and bot battles since the new season opened (friendly battles don't count). */
export async function seasonRecordFor(tx: Executor, accountId: string): Promise<SeasonRecord> {
  const result = await tx.execute<{ won: boolean; lost: boolean; bot: boolean; shielded: boolean }>(sql`
    SELECT coalesce(winner_id = ${accountId}::uuid, false) AS won,
           (is_draw = 0 AND winner_id IS DISTINCT FROM ${accountId}::uuid) AS lost,
           coalesce(state->>'mode', 'ranked') = 'bot' AS bot,
           coalesce((state->'result'->(CASE WHEN player1_id = ${accountId}::uuid THEN 'p1' ELSE 'p2' END)->>'streakProtected')::boolean, false) AS shielded
    FROM ranked_matches
    WHERE (player1_id = ${accountId}::uuid OR player2_id = ${accountId}::uuid) AND status = 'finished'
      AND created_at >= ${new Date(seasonOpenedAt()).toISOString()}::timestamptz
      AND coalesce(state->>'mode', 'ranked') <> 'friendly'
    ORDER BY updated_at, id`);
  const record: SeasonRecord = { wins: 0, pvpWins: 0, streak: 0, bestStreak: 0 };
  for (const row of result.rows) {
    if (row.won) { record.wins++; if (!row.bot) record.pvpWins++; record.streak++; record.bestStreak = Math.max(record.bestStreak, record.streak); }
    else if (row.lost && !row.shielded) record.streak = 0;
  }
  return record;
}

/** Records a ranked berry achievement as earned (idempotent). Returns true if newly earned. */
export async function unlockRankedBerryAchievement(tx: Executor, accountId: string, id: string): Promise<boolean> {
  if (!UPDATE_LIVE || !rankedAchievementById(id)) return false;
  const inserted = await tx.insert(achievementUnlocks).values({ accountId, achievementId: id }).onConflictDoNothing()
    .returning({ id: achievementUnlocks.achievementId });
  return inserted.length > 0;
}

/** Batch-unlock ranked berry achievements in a single round trip. */
export async function unlockRankedBerryAchievements(
  tx: Executor,
  unlocks: readonly { accountId: string; achievementId: string }[],
): Promise<void> {
  if (!UPDATE_LIVE || !unlocks.length) return;
  const valid = unlocks.filter((u) => rankedAchievementById(u.achievementId));
  if (!valid.length) return;
  await tx.insert(achievementUnlocks).values(valid).onConflictDoNothing();
}

/** A One in a Luffillion answer, in any ranked battle or in a raid: the ranked achievement and the captain's own badge. */
export async function foundLuffillion(tx: Executor, accountIds: readonly string[]): Promise<void> {
  const ids = [...new Set(accountIds)].filter((id) => id && !id.startsWith("~")); if (!UPDATE_LIVE || !ids.length) return;
  await unlockRankedBerryAchievements(tx, ids.map((accountId) => ({ accountId, achievementId: rankedAchievementFor("luffillion")! })));
  const fresh = await tx.insert(achievementUnlocks).values(ids.map((accountId) => ({ accountId, achievementId: "one-in-a-luffillion" }))).onConflictDoNothing().returning({ id: achievementUnlocks.accountId });
  for (const { id } of fresh) await creditXp(tx, id, { source: "achievement", ref: "one-in-a-luffillion", amount: achievementXpAmount("one-in-a-luffillion") });
}
/** How many of them this captain has given in raids. Nothing until the first raid with them counted. */
export async function raidFinds(tx: Executor, accountId: string): Promise<number> {
  const { rows: [has] } = await tx.execute<{ ok: boolean }>(sql`SELECT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_schema = current_schema() AND table_name = 'raid_runs' AND column_name = 'gold') AS ok`); if (!has?.ok) return 0;
  const { rows: [r] } = await tx.execute<{ n: number }>(sql`SELECT coalesce(sum(gold), 0)::int AS n FROM raid_runs WHERE account_id = ${accountId}::uuid`); return Number(r?.n ?? 0);
}

/** Reset missed-question answer streaks for one or more captains in a single query. */
export async function resetRankedAnswerStreaks(tx: Tx, accountIds: readonly string[]): Promise<void> {
  if (!UPDATE_LIVE || !accountIds.length) return;
  const sorted = [...new Set(accountIds)].sort();
  await tx.execute(sql`
    INSERT INTO ranked_answer_streaks (account_id, current_streak)
    VALUES ${sql.join(sorted.map((id) => sql`(${id}::uuid, 0)`), sql`, `)}
    ON CONFLICT (account_id) DO UPDATE SET current_streak = 0
  `);
}

/** Update the answer streak and any exact-threshold unlock in one round trip inside the match transaction. */
export async function recordRankedAnswer(tx: Tx, accountId: string, correct: boolean): Promise<number> {
  if (!UPDATE_LIVE) return 0;
  if (!correct) {
    await tx.execute(sql`
      INSERT INTO ranked_answer_streaks (account_id, current_streak)
      VALUES (${accountId}::uuid, 0)
      ON CONFLICT (account_id) DO UPDATE SET current_streak = 0
    `);
    return 0;
  }
  const streakGoals = activeRankedAchievements().filter((a) => a.goal === "answer-streak");
  const goals = streakGoals.length
    ? sql`VALUES ${sql.join(streakGoals.map((def) => sql`(${def.id}::text, ${def.target}::integer)`), sql`, `)}`
    : sql`SELECT NULL::text, NULL::integer WHERE false`;
  const result = await tx.execute<{ current_streak: number }>(sql`
    WITH streak AS (
      INSERT INTO ranked_answer_streaks (account_id, current_streak)
      VALUES (${accountId}::uuid, 1)
      ON CONFLICT (account_id) DO UPDATE
      SET current_streak = ranked_answer_streaks.current_streak + 1
      RETURNING current_streak
    ), awards AS (
      INSERT INTO achievement_unlocks (account_id, achievement_id)
      SELECT ${accountId}::uuid, goals.id
      FROM streak JOIN (${goals}) AS goals(id, target) ON goals.target = streak.current_streak
      ON CONFLICT DO NOTHING
      RETURNING achievement_id
    )
    SELECT streak.current_streak, (SELECT count(*) FROM awards) AS award_count FROM streak
  `);
  return Number(result.rows[0]?.current_streak ?? 0);
}

/** Characters owned beyond the starting Luffy (the creator-only Gear 6 doesn't count either). */
export async function unlockedCharacterCount(accountId: string): Promise<number> {
  const owned = await ownedCharacterIdsFor(accountId);
  return owned.filter((id) => id !== "luffy" && !CREATOR_CHARACTERS.has(id)).length;
}

/**
 * Every finished ranked or bot battle this captain won this season (friendly battles don't count).
 * Records were reset to zero when Season 1 launched, so earlier wins don't count.
 */
async function lifetimeRankedWins(tx: Executor, accountId: string): Promise<number> {
  const [row] = await tx.select({ n: sql<number>`count(*)::int` }).from(rankedMatches).where(and(
    eq(rankedMatches.winnerId, accountId),
    eq(rankedMatches.status, "finished"),
    gte(rankedMatches.updatedAt, new Date(RANKED_SEASON.startsAt)),
    sql`coalesce(${rankedMatches.state}->>'mode', 'ranked') <> 'friendly'`,
  ));
  return row?.n ?? 0;
}

/** Season 1 is over: ranked achievements earned in it and never claimed are paid out, once. */
async function payFinishedRankedSeason(tx: Executor, accountId: string, claimed: ReadonlySet<string>): Promise<void> {
  const unpaid = RANKED_BERRY_ACHIEVEMENTS.filter((a) => !claimed.has(a.id));
  if (!unpaid.length) return;
  const earned = new Set((await tx.select({ id: achievementUnlocks.achievementId }).from(achievementUnlocks)
    .where(and(eq(achievementUnlocks.accountId, accountId), inArray(achievementUnlocks.achievementId, unpaid.map((a) => a.id))))).map((row) => row.id));
  const owed = unpaid.filter((a) => earned.has(a.id));
  if (!owed.length) return;
  const settle = async (t: Tx) => { await creditCoins(t, accountId, owed.map((a) => ({ source: RANKED_BADGE_SOURCE, ref: a.id, amount: a.berries }))); };
  if (tx === db) await db.transaction(settle); else await settle(tx as Tx);
}

/** The new season's list: everything is measured from the day it opened. */
async function loadSeasonRanked(tx: Executor, accountId: string): Promise<RankedBerryAchievementStatus[]> {
  await ensureSeasonReset();
  const defs = activeRankedAchievements(), since = new Date(seasonOpenedAt());
  const [unlocks, claimed, [profile], answerRow, record, [chests], [recruits]] = await Promise.all([
    tx.select({ id: achievementUnlocks.achievementId, at: achievementUnlocks.unlockedAt }).from(achievementUnlocks)
      .where(and(eq(achievementUnlocks.accountId, accountId), inArray(achievementUnlocks.achievementId, defs.map((a) => a.id)))),
    claimedRefs(tx, accountId, RANKED_BADGE_SOURCE),
    tx.select({ showdownStreak: rankedProfiles.showdownStreak }).from(rankedProfiles).where(eq(rankedProfiles.accountId, accountId)).limit(1),
    tx.execute<{ current_streak: number }>(sql`SELECT current_streak FROM ranked_answer_streaks WHERE account_id = ${accountId}`),
    seasonRecordFor(tx, accountId),
    tx.select({ n: sql<number>`count(*)::int` }).from(treasureChestOpenings)
      .where(and(eq(treasureChestOpenings.accountId, accountId), gte(treasureChestOpenings.createdAt, since))),
    tx.select({ n: sql<number>`count(*)::int` }).from(characterUnlocks)
      .where(and(eq(characterUnlocks.accountId, accountId), gte(characterUnlocks.unlockedAt, since), notInArray(characterUnlocks.characterId, ["koleniko", "maccus", "davy-jones"]), ne(characterUnlocks.source, "mystery_box"))) // left over from the Season 1 pass, not new,
  ]);
  await payFinishedRankedSeason(tx, accountId, claimed);
  const unlockedAt = new Map(unlocks.map((row) => [row.id, row.at]));
  // `have` decides the unlock; `shown` is the progress bar (a streak shows the one you're on).
  const measured: Partial<Record<string, { have: number; shown: number }>> = {
    "wins": { have: record.wins, shown: record.wins },
    "pvp-wins": { have: record.pvpWins, shown: record.pvpWins },
    "streak": { have: record.bestStreak, shown: record.streak },
    "chests": { have: chests?.n ?? 0, shown: chests?.n ?? 0 },
    "recruits": { have: recruits?.n ?? 0, shown: recruits?.n ?? 0 },
  };
  const live: Partial<Record<string, number>> = { "answer-streak": Number(answerRow.rows[0]?.current_streak ?? 0), "showdowns": profile?.showdownStreak ?? 0 };
  for (const def of defs) {
    const have = measured[def.goal]?.have;
    if (have === undefined || have < def.target || unlockedAt.has(def.id)) continue;
    await unlockRankedBerryAchievement(tx, accountId, def.id);
    unlockedAt.set(def.id, new Date());
  }
  return defs.map((def) => {
    const at = unlockedAt.get(def.id);
    const progress = at ? def.target : measured[def.goal]?.shown ?? live[def.goal] ?? 0;
    return { ...def, unlocked: Boolean(at), unlockedAt: at?.toISOString() ?? null, claimed: claimed.has(def.id), progress: Math.min(progress, def.target) };
  });
}

export async function loadRankedBerryAchievements(tx: Executor, accountId: string, ownedIds?: readonly string[]): Promise<RankedBerryAchievementStatus[]> {
  if (UPDATE_LIVE && achievementSeason() === 2) return loadSeasonRanked(tx, accountId);
  const owned = new Set<string>(ownedIds ?? await ownedCharacterIdsFor(accountId));
  const crew = [...owned].filter((id) => id !== "luffy" && !CREATOR_CHARACTERS.has(id)).length;
  const strawHats = STRAW_HAT_CREW.filter((id) => id === "luffy" || owned.has(id)).length;
  const characterProgress = (goal: string) => goal === "crew" ? crew : goal === "straw-hats" ? strawHats : null;
  // Character goals are re-checked whenever the list is read; owning characters never goes backwards.
  for (const def of RANKED_BERRY_ACHIEVEMENTS) {
    const have = characterProgress(def.goal);
    if (have !== null && have >= def.target) await unlockRankedBerryAchievement(tx, accountId, def.id);
  }
  const ids = RANKED_BERRY_ACHIEVEMENTS.map((a) => a.id);
  const [unlocks, claimed, [profile], answerRow] = await Promise.all([
    tx.select({ id: achievementUnlocks.achievementId, at: achievementUnlocks.unlockedAt }).from(achievementUnlocks)
      .where(and(eq(achievementUnlocks.accountId, accountId), inArray(achievementUnlocks.achievementId, ids))),
    claimedRefs(tx, accountId, RANKED_BADGE_SOURCE),
    tx.select({ showdownStreak: rankedProfiles.showdownStreak, wins: rankedProfiles.wins, winStreak: rankedProfiles.winStreak, bestStreak: rankedProfiles.bestStreak }).from(rankedProfiles).where(eq(rankedProfiles.accountId, accountId)).limit(1),
    tx.execute(sql`SELECT current_streak FROM ranked_answer_streaks WHERE account_id = ${accountId}`),
  ]);
  const answerStreak = Number(answerRow.rows[0]?.current_streak ?? 0);
  const unlockedAt = new Map(unlocks.map((row) => [row.id, row.at]));
  // Win milestones count every ranked win ever, including ones from before they existed and bot wins
  // from before bot battles counted toward your record; wins never go down.
  const wins = Math.max(profile?.wins ?? 0, await lifetimeRankedWins(tx, accountId));
  // Streak goals count your best streak ever, so streaks from before they paid berries count too.
  const bestStreak = Math.max(profile?.bestStreak ?? 0, profile?.winStreak ?? 0);
  for (const def of RANKED_BERRY_ACHIEVEMENTS) {
    const have = def.goal === "wins" ? wins : def.goal === "streak" ? bestStreak : null;
    if (have === null || unlockedAt.has(def.id) || have < def.target) continue;
    if (await unlockRankedBerryAchievement(tx, accountId, def.id)) unlockedAt.set(def.id, new Date());
  }
  return RANKED_BERRY_ACHIEVEMENTS.map((def) => {
    const at = unlockedAt.get(def.id);
    const progress = at ? def.target : characterProgress(def.goal)
      ?? (def.goal === "answer-streak" ? answerStreak : def.goal === "showdowns" ? profile?.showdownStreak ?? 0 : def.goal === "wins" ? wins : def.goal === "streak" ? profile?.winStreak ?? 0 : 0);
    return { ...def, unlocked: Boolean(at), unlockedAt: at?.toISOString() ?? null, claimed: claimed.has(def.id), progress: Math.min(progress, def.target) };
  });
}

export async function claimRankedBerryAchievement(accountId: string, id: unknown) {
  const def = activeRankedAchievements().find((a) => a.id === id);
  if (UPDATE_LIVE && !def && typeof id === "string" && rankedAchievementById(id))
    throw new RequestProblem(409, "That season has ended. Anything you hadn't claimed was added to your berries. Reload to see the new achievements.");
  if (!UPDATE_LIVE || !def) throw new RequestProblem(400, "Choose a ranked achievement to claim.");
  return db.transaction(async (tx) => {
    await tx.select({ id: accounts.id }).from(accounts).where(eq(accounts.id, accountId)).for("update");
    const list = await loadRankedBerryAchievements(tx, accountId);
    if (!list.find((a) => a.id === def.id)?.unlocked) throw new RequestProblem(403, `Earn ${def.title} first.`);
    const paid = await creditCoins(tx, accountId, { source: RANKED_BADGE_SOURCE, ref: def.id, amount: def.berries });
    return { paid, berries: await balanceOf(tx, accountId), rankedBerryAchievements: await loadRankedBerryAchievements(tx, accountId) };
  });
}

/**
 * Showdown streaks for "Win 3 Showdowns in a row". Called when a ranked Showdown is decided:
 * the winner's streak grows, the loser's resets. Returns true if the winner just earned it.
 */
export async function recordShowdownResult(tx: Tx, winnerId: string | null, loserIds: string[]): Promise<boolean> {
  if (!UPDATE_LIVE) return false;
  if (!winnerId) {
    if (loserIds.length) {
      await tx.update(rankedProfiles).set({ showdownStreak: 0 }).where(inArray(rankedProfiles.accountId, loserIds));
    }
    return false;
  }
  const allIds = [...new Set([winnerId, ...loserIds])];
  const def = activeRankedAchievements().find((a) => a.goal === "showdowns")!;
  const result = await tx.execute<{ unlocked: number }>(sql`
    WITH updated AS (
      UPDATE ranked_profiles
      SET showdown_streak = CASE WHEN account_id = ${winnerId}::uuid THEN showdown_streak + 1 ELSE 0 END
      WHERE account_id IN (${sql.join(allIds.map((id) => sql`${id}::uuid`), sql`, `)})
      RETURNING account_id, showdown_streak
    ), awards AS (
      INSERT INTO achievement_unlocks (account_id, achievement_id)
      SELECT updated.account_id, ${def.id}
      FROM updated
      WHERE updated.account_id = ${winnerId}::uuid AND updated.showdown_streak >= ${def.target}
      ON CONFLICT DO NOTHING
      RETURNING achievement_id
    )
    SELECT count(*)::int AS unlocked FROM awards
  `);
  return Number(result.rows[0]?.unlocked ?? 0) > 0;
}

/** Ranked berry achievements this captain earned since `since` (for the battle results screen). */
export async function rankedBerryUnlocksSince(tx: Executor, accountId: string, since: Date): Promise<string[]> {
  if (!UPDATE_LIVE || accountId.startsWith("~")) return [];
  const rows = await tx.select({ id: achievementUnlocks.achievementId }).from(achievementUnlocks).where(and(
    eq(achievementUnlocks.accountId, accountId),
    inArray(achievementUnlocks.achievementId, activeRankedAchievements().filter((a) => !OUTSIDE_BATTLE_GOALS.includes(a.goal)).map((a) => a.id)),
    gte(achievementUnlocks.unlockedAt, since),
  ));
  return rows.map((row) => row.id);
}
