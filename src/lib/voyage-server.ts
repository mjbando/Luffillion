import { and, eq, isNull, notExists, sql } from "drizzle-orm";
import { alias } from "drizzle-orm/pg-core";
import { db } from "@/db";
import { accounts, archiveRuns, checkpoints, runs } from "@/db/schema";
import { questAnswers } from "./creator-quest";
import { questEvent } from "./creator-quest-server";
import { DAILY_QUESTION_COUNT } from "@/data/tiers";
import { checkGuess, getDailyRun, todayKey } from "./daily";
import { RequestProblem } from "./account-server";
import { countMistakes } from "./achievements";
import { evaluateAchievementsFor } from "./achievements-server";
import { COINS_PER_DAILY_VOYAGE } from "./coins";
import { creditCoins } from "./currency-server";
import { creditXp, ensureBattlePassTables, type XpAward } from "./battle-pass-server";
import { XP_ARCHIVE_VOYAGE, XP_DAILY_FLAWLESS_BONUS, XP_DAILY_VOYAGE, XP_DAILY_WIN_BONUS } from "@/data/battle-pass";
import { awardBounty, bountyGain } from "./bounty-server";
import { isOldDec20Progress, firstOpen, fromQuestions, mergeProgress, type FinishedVoyage, type Progress, type VoyageLeg } from "./voyage";
import { savedDec17ImuRarity } from "./voyage-rarity";

export interface Owner { accountId: string | null; playerId: string }
export function ownerOf(accountId: string | null, guest: string | null): Owner | null {
  if (accountId) return { accountId, playerId: `account:${accountId}` };
  return guest ? { accountId: null, playerId: guest } : null;
}
export const ownsRun = (owner: Owner) => owner.accountId
  ? eq(runs.accountId, owner.accountId)
  : and(isNull(runs.accountId), eq(runs.playerId, owner.playerId));
export const runFields = { day: runs.dayKey, score: runs.score, solved: runs.solved, legs: runs.legs, niche: runs.niche, mistakes: runs.mistakes, beat: runs.beat, rank: runs.rank };

export async function dailySave(day: string, owner: Owner | null) {
  if (!owner) return { finished: null, checkpoint: null };
  const [finishedRows, savedRows] = await Promise.all([
    db.select(runFields).from(runs).where(and(eq(runs.dayKey, day), ownsRun(owner))).limit(1),
    owner.accountId ? db.select({ progress: checkpoints.progress }).from(checkpoints)
      .where(and(eq(checkpoints.accountId, owner.accountId), eq(checkpoints.dayKey, day))).limit(1) : Promise.resolve([]),
  ]);
  const finished = finishedRows[0];
  if (finished || !owner.accountId) return { finished: finished ?? null, checkpoint: null };
  const saved = savedRows[0];
  return { finished: null, checkpoint: hasCurrentQuestionIds(saved?.progress, day) ? saved.progress : null };
}

const obj = (v: unknown): v is Record<string, unknown> => v !== null && typeof v === "object" && !Array.isArray(v);

function hasCurrentQuestionIds(raw: unknown, day: string): raw is Progress {
  if (!obj(raw) || raw.day !== day || !Array.isArray(raw.ids) || !raw.ids.every((id) => typeof id === "string") || !obj(raw.q) || !Array.isArray(raw.runs)) {
    return false;
  }
  const ids = getDailyRun(day).map((question) => question.id);
  return raw.ids.length === ids.length && raw.ids.every((id, index) => id === ids[index]) && !isOldDec20Progress(raw as unknown as Progress);
}

// Accept only the current daily set; never trust incoming points, tiers or positions.
export function readCheckpoint(raw: unknown): Progress {
  const day = todayKey();
  if (!obj(raw) || raw.day !== day || !obj(raw.q)) throw new RequestProblem(400, "That checkpoint is not for today's voyage.");
  const questions = getDailyRun(day), ids = questions.map(q => q.id);
  if (!Array.isArray(raw.ids) || raw.ids.join() !== ids.join()) throw new RequestProblem(409, "The daily questions changed. Reload the game.");
  const q: Progress["q"] = {};
  for (let i = 0; i < questions.length; i++) {
    const item = raw.q[String(i)];
    if (item === undefined) break;
    if (!obj(item)) throw new RequestProblem(400, "Invalid question checkpoint.");
    const attempts = typeof item.attempts === "number" && Number.isInteger(item.attempts) ? Math.max(0, Math.min(100000, item.attempts)) : 0;
    const wrong = Array.isArray(item.wrong) ? item.wrong.filter((w): w is string => typeof w === "string").slice(0, 40).map(w => w.slice(0, 80)) : [];
    const started = typeof item.started === "number" && Number.isFinite(item.started) && item.started > 0 ? Math.min(Date.now(), item.started) : undefined;
    if (item.status === "solved") {
      const match = typeof item.answer === "string" && checkGuess(questions[i], item.answer.slice(0, 256));
      if (!match) throw new RequestProblem(400, "One of the saved answers doesn't match today's question.");
      q[i] = { started, status: "solved", answer: match.name, points: match.points, tier: match.tier, wrong, attempts };
    } else if (item.status === "expired") q[i] = { started, status: "expired", points: 0, attempts, wrong };
    else if (item.status == null) {
      if (started) q[i] = { started, attempts, wrong };
      break;
    } else throw new RequestProblem(400, "Unrecognized question state.");
  }
  return fromQuestions(day, ids, q);
}

const given = (p: Progress | null | undefined) => Object.values(p?.q ?? {}).filter((q) => q.status === "solved").map((q) => ({ name: q.answer, tier: q.tier }));
/** Tells a creator's road about answers in a Daily Voyage that weren't there before. */
async function tellQuest(tx: Pick<typeof db, "execute">, accountId: string, now: { name?: string | null; tier?: string | null }[], before: { name?: string | null; tier?: string | null }[]) {
  const a = questAnswers(now), b = questAnswers(before), epic = Math.max(0, a.epic - b.epic), jack = a.jack && !b.jack; if (!epic && !jack) return;
  const { rows: [r] } = await tx.execute<{ name: string }>(sql`SELECT username_key AS name FROM captain_accounts WHERE id = ${accountId}::uuid`); await questEvent(tx, accountId, r?.name, { is: "answers", epic, jack });
}

export async function saveCheckpoint(accountId: string, incoming: Progress, importing = false) {
  return db.transaction(async tx => {
    const key = and(eq(checkpoints.accountId, accountId), eq(checkpoints.dayKey, incoming.day));
    const [complete] = await tx.select({ id: runs.id }).from(runs).where(and(eq(runs.accountId, accountId), eq(runs.dayKey, incoming.day))).limit(1);
    if (complete) return { complete: true, progress: null, newlyUnlocked: [] as string[] };
    // Lock only this day's checkpoint row (if any) instead of the entire account row or running full achievement scans.
    const [old] = await tx.select({ p: checkpoints.progress }).from(checkpoints).where(key).for("update");
    const progress = old && hasCurrentQuestionIds(old.p, incoming.day)
      ? (importing ? old.p : mergeProgress(old.p, incoming))
      : incoming;
    await tx.insert(checkpoints).values({ accountId, dayKey: progress.day, progress }).onConflictDoUpdate({
      target: [checkpoints.accountId, checkpoints.dayKey], set: { progress },
    });
    await tellQuest(tx, accountId, given(progress), given(old?.p));
    return { complete: false, progress, newlyUnlocked: [] as string[] };
  });
}

export function validAnswers(value: unknown): value is string[] {
  return Array.isArray(value) && value.length === DAILY_QUESTION_COUNT && value.every(a => typeof a === "string" && a.length <= 256);
}

export async function finishVoyage(owner: Owner, day: string, answers: string[], opts: { mistakes?: number } = {}): Promise<{ final: FinishedVoyage | null; newlyUnlocked: string[]; xpGained: number }> {
  if (owner.accountId) await ensureBattlePassTables();
  return db.transaction(async tx => {
    let newlyUnlocked: string[] = [];
    let xpGained = 0;
    let checkpoint: Progress | undefined;
    if (owner.accountId) {
      await tx.select({ id: accounts.id }).from(accounts).where(eq(accounts.id, owner.accountId)).for("update");
      const [saved] = await tx.select({ p: checkpoints.progress }).from(checkpoints).where(and(eq(checkpoints.accountId, owner.accountId), eq(checkpoints.dayKey, day)));
      checkpoint = hasCurrentQuestionIds(saved?.p, day) ? saved.p : undefined;
    }
    const legs: VoyageLeg[] = getDailyRun(day).map((q, i) => {
      const settled = checkpoint?.q[i];
      const answer = settled?.status ? (settled.status === "solved" ? settled.answer : "") : answers[i];
      const match = answer ? checkGuess(q, answer) : null;
      // Only an existing server-side checkpoint can preserve an earned historical tier;
      // client-submitted rarity and points are never used for scoring.
      const earned = match && settled ? savedDec17ImuRarity(day, q.id, match, settled) : null;
      return { questionId: q.id, prompt: q.prompt, answer: match?.name ?? null, tier: earned?.tier ?? match?.tier ?? null, points: earned?.points ?? match?.points ?? 0 };
    });
    const score = legs.reduce((sum, leg) => sum + leg.points, 0);
    const solved = legs.filter(leg => leg.tier).length;
    const niche = legs.filter(leg => leg.tier === "rare" || leg.tier === "epic" || leg.tier === "luffillion").length;
    // Missing history is unknown, not flawless. A previously recorded wrong
    // guess cannot be erased by sending a smaller mistake count at completion.
    const recordedErrors = checkpoint ? Object.values(checkpoint.q).reduce((n, q) =>
      n + Math.max(q.wrong.length, q.attempts - (q.status === "solved" ? 1 : 0)), 0) : 0;
    const reported = typeof opts.mistakes === "number" && Number.isInteger(opts.mistakes) && opts.mistakes >= 0 ? opts.mistakes : null;
    const mistakes = reported !== null ? Math.max(recordedErrors, reported) : recordedErrors > 0 ? recordedErrors : null;
    const where = and(eq(runs.dayKey, day), ownsRun(owner));
    const [inserted] = await tx.insert(runs).values({ ...owner, dayKey: day, score, solved, niche, mistakes, legs }).onConflictDoNothing().returning({ id: runs.id });
    // Preserve old score-only records. Backfill recap and achievement fields only if
    // re-scoring agrees with what the old row already says.
    await tx.update(runs).set({ legs, niche }).where(and(where, isNull(runs.legs), eq(runs.score, score), eq(runs.solved, solved)));
    const [saved] = await tx.select({ id: runs.id, ...runFields }).from(runs).where(where).limit(1);
    if (!saved) return { final: null, newlyUnlocked: [], xpGained: 0 };
    // Snapshot for the run recap only. Achievement evaluation recomputes the
    // final standing after this Eastern day closes (ties don't count as beaten).
    const [standing] = await tx.select({
      others: sql<number>`count(*)::int`,
      lower: sql<number>`count(*) filter (where ${runs.score} < ${saved.score})::int`,
      higher: sql<number>`count(*) filter (where ${runs.score} > ${saved.score})::int`,
    }).from(runs).where(and(eq(runs.dayKey, day), sql`${runs.id} <> ${saved.id}`));
    const othersCount = standing?.others ?? 0;
    const beat = othersCount ? (100 * (standing?.lower ?? 0)) / othersCount : 0;
    const rank = 1 + (standing?.higher ?? 0);
    await tx.update(runs).set({ beat: Math.floor(beat), rank }).where(and(eq(runs.id, saved.id), isNull(runs.rank)));
    const [final] = await tx.select(runFields).from(runs).where(eq(runs.id, saved.id)).limit(1);
    if (owner.accountId) await tx.delete(checkpoints).where(and(eq(checkpoints.accountId, owner.accountId), eq(checkpoints.dayKey, day)));
    if (owner.accountId && inserted) await tellQuest(tx, owner.accountId, legs.map((l) => ({ name: l.answer, tier: l.tier })), given(checkpoint));
    // Credit the captain exactly once per voyage — the insert above only runs on a
    // newly completed record, never on a backfill or resubmission.
    if (owner.accountId && inserted) {
      await awardBounty(tx, owner.accountId, day, bountyGain(legs));
      await creditCoins(tx, owner.accountId, { source: "daily", ref: day, amount: COINS_PER_DAILY_VOYAGE });
      const xpAwards: XpAward[] = [{ source: "daily", ref: day, amount: XP_DAILY_VOYAGE }];
      if (solved >= 5) xpAwards.push({ source: "daily_win", ref: day, amount: XP_DAILY_WIN_BONUS });
      if (solved >= 7) xpAwards.push({ source: "daily_flawless", ref: day, amount: XP_DAILY_FLAWLESS_BONUS });
      xpGained = await creditXp(tx, owner.accountId, xpAwards, true);
    }
    if (owner.accountId) newlyUnlocked = (await evaluateAchievementsFor(tx, owner.accountId)).newlyUnlocked;
    return { final, newlyUnlocked, xpGained };
  });
}

export async function claimGuestVoyages(accountId: string, guest: string, current: Progress | null) {
  if (current && firstOpen(current) === DAILY_QUESTION_COUNT) {
    await finishVoyage({ playerId: guest, accountId: null }, current.day,
      Array.from({ length: DAILY_QUESTION_COUNT }, (_, i) => current.q[i]?.answer ?? ""),
      { mistakes: countMistakes(current) ?? undefined });
  }
  await ensureBattlePassTables();
  const count = await db.transaction(async tx => {
    await tx.select({ id: accounts.id }).from(accounts).where(eq(accounts.id, accountId)).for("update");
    const owned = alias(runs, "already_owned");
    // Link in place: no extra scoreboard entry, and an existing account result wins.
    const moved = await tx.update(runs).set({ accountId }).where(and(
      eq(runs.playerId, guest), isNull(runs.accountId),
      notExists(tx.select({ id: owned.id }).from(owned).where(and(eq(owned.accountId, accountId), eq(owned.dayKey, runs.dayKey)))),
      notExists(tx.select({ day: checkpoints.dayKey }).from(checkpoints).where(and(eq(checkpoints.accountId, accountId), eq(checkpoints.dayKey, runs.dayKey)))),
    )).returning({ id: runs.id, dayKey: runs.dayKey, legs: runs.legs });
    // Backfill each linked voyage's bounty. Idempotent per captain-day.
    for (const row of moved) {
      const gain = bountyGain((row.legs ?? []) as VoyageLeg[]);
      if (gain > 0) await awardBounty(tx, accountId, row.dayKey, gain);
      await creditCoins(tx, accountId, { source: "daily", ref: row.dayKey, amount: COINS_PER_DAILY_VOYAGE });
      const solvedCount = ((row.legs ?? []) as VoyageLeg[]).filter((leg) => leg.tier).length;
      const xpAwards: XpAward[] = [{ source: "daily", ref: row.dayKey, amount: XP_DAILY_VOYAGE }];
      if (solvedCount >= 5) xpAwards.push({ source: "daily_win", ref: row.dayKey, amount: XP_DAILY_WIN_BONUS });
      if (solvedCount >= 7) xpAwards.push({ source: "daily_flawless", ref: row.dayKey, amount: XP_DAILY_FLAWLESS_BONUS });
      await creditXp(tx, accountId, xpAwards, false);
    }
    return moved.length;
  });
  if (current && Object.keys(current.q).length && firstOpen(current) < DAILY_QUESTION_COUNT) await saveCheckpoint(accountId, current, true);
  return count;
}

// ---------- Archive replays (past days) ----------
// They count toward achievements and bounty, never toward the daily leaderboard or Top 50. A day the
// captain never sailed live pays the usual daily berries once (archive replays of a sailed day are refused).

export const archiveFields = { day: archiveRuns.dayKey, score: archiveRuns.score, solved: archiveRuns.solved, legs: archiveRuns.legs, niche: archiveRuns.niche, mistakes: archiveRuns.mistakes };

/** The saved state of a past day for this captain: their live run if they played it that day, else their archive replay. */
export async function archiveSave(day: string, accountId: string) {
  const [live] = await db.select(runFields).from(runs).where(and(eq(runs.dayKey, day), eq(runs.accountId, accountId))).limit(1);
  if (live) return { finished: live, replayed: false };
  const [replay] = await db.select(archiveFields).from(archiveRuns).where(and(eq(archiveRuns.dayKey, day), eq(archiveRuns.accountId, accountId))).limit(1);
  return { finished: replay ? { ...replay, beat: null, rank: null } : null, replayed: Boolean(replay) };
}

export async function finishArchiveVoyage(accountId: string, day: string, answers: string[], opts: { mistakes?: number } = {}) {
  await ensureBattlePassTables();
  return db.transaction(async tx => {
    await tx.select({ id: accounts.id }).from(accounts).where(eq(accounts.id, accountId)).for("update");
    const [live] = await tx.select({ id: runs.id }).from(runs).where(and(eq(runs.dayKey, day), eq(runs.accountId, accountId))).limit(1);
    if (live) throw new RequestProblem(409, "You already sailed this voyage on its own day.");
    const legs: VoyageLeg[] = getDailyRun(day).map((q, i) => {
      const match = answers[i] ? checkGuess(q, answers[i]) : null;
      return { questionId: q.id, prompt: q.prompt, answer: match?.name ?? null, tier: match?.tier ?? null, points: match?.points ?? 0 };
    });
    const score = legs.reduce((sum, leg) => sum + leg.points, 0);
    const solved = legs.filter(leg => leg.tier).length;
    const niche = legs.filter(leg => leg.tier === "rare" || leg.tier === "epic" || leg.tier === "luffillion").length;
    const mistakes = typeof opts.mistakes === "number" ? opts.mistakes : null;
    // First completion wins; replaying the same day again can't overwrite it.
    const inserted = await tx.insert(archiveRuns).values({ accountId, dayKey: day, score, solved, niche, mistakes, legs }).onConflictDoNothing()
      .returning({ day: archiveRuns.dayKey });
    // Same ledger key as the live voyage, so one day can never pay twice.
    const berriesEarned = inserted.length ? await creditCoins(tx, accountId, { source: "daily", ref: day, amount: COINS_PER_DAILY_VOYAGE }) : 0;
    if (inserted.length) {
      await creditXp(tx, accountId, { source: "archive", ref: day, amount: XP_ARCHIVE_VOYAGE }, true);
    }
    const [saved] = await tx.select(archiveFields).from(archiveRuns).where(and(eq(archiveRuns.accountId, accountId), eq(archiveRuns.dayKey, day))).limit(1);
    const { newlyUnlocked } = await evaluateAchievementsFor(tx, accountId);
    return { finished: { ...saved, beat: null, rank: null }, newlyUnlocked, berriesEarned };
  });
}
