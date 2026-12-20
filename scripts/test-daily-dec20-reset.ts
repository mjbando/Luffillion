// Integration test for the December 20, 2026 question-swap reset. Local PostgreSQL only.
// NEXT_PUBLIC_TREASURE_UPDATE=on (coin payouts) and:
// DATABASE_URL=postgresql://postgres:postgres@127.0.0.1:5433/app_db npx tsx scripts/test-daily-dec20-reset.ts
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { mock } from "node:test";
import { and, eq } from "drizzle-orm";
import { db, pool } from "../src/db";
import {
  accounts, archiveRuns, bounties, bountyGains, captainProgression, checkpoints,
  coinLedger, hintUsages, runs, xpLedger,
} from "../src/db/schema";
import { checkGuess, getDailyRun } from "../src/lib/daily";
import { archiveSave, dailySave, finishArchiveVoyage, finishVoyage, saveCheckpoint } from "../src/lib/voyage-server";
import { awardBounty, bountyGain } from "../src/lib/bounty-server";
import { creditCoins } from "../src/lib/currency-server";
import { COINS_PER_DAILY_VOYAGE } from "../src/lib/coins";
import { consumeHintToken, creditXp, ensureBattlePassTables, peekHintUsage } from "../src/lib/battle-pass-server";
import { XP_ARCHIVE_VOYAGE, XP_DAILY_FLAWLESS_BONUS, XP_DAILY_VOYAGE, XP_DAILY_WIN_BONUS } from "../src/data/battle-pass";
import { fromQuestions } from "../src/lib/voyage";

const day = "2026-12-20";
const NEW_IDS = ["daily-dec20-01", "daily-dec20-02", "daily-dec20-03", "daily-dec20-04", "daily-dec20-05", "daily-dec20-06", "daily-dec20-07"];
const OLD_IDS = ["q-god-valley", "q-skypiea-locations", "q-wano-swords", "q-vice-admirals", "q-masked", "q-body", "q-first-mates"];
const NEW_ANSWERS = ["Bartolomeo", "Franky", "Brook", "Usopp", "Sanji", "Kuma", "Vegapunk"];
const OLD_GAIN = 230;
const NEW_SCORE = 70; // 7 common answers at 10 points each.

async function seedStale(accountId: string, playerId: string) {
  // A completed voyage against the OLD question set, with the rewards it paid out.
  await db.insert(runs).values({
    dayKey: day,
    playerId,
    accountId,
    legs: OLD_IDS.map((id) => ({ questionId: id, prompt: "Old prompt", answer: "Old answer", tier: "common" as const, points: 20 })),
    score: 240,
    solved: 3,
    niche: 1,
    mistakes: 2,
    beat: 50,
    rank: 10,
  });
  await db.transaction(async (tx) => {
    await awardBounty(tx, accountId, day, OLD_GAIN);
    await creditCoins(tx, accountId, { source: "daily", ref: day, amount: COINS_PER_DAILY_VOYAGE });
    await creditXp(tx, accountId, { source: "daily", ref: day, amount: XP_DAILY_VOYAGE }, true);
  });
  await db.insert(checkpoints).values({
    accountId,
    dayKey: day,
    progress: fromQuestions(day, OLD_IDS, {}),
  }).onConflictDoNothing();
  await db.insert(hintUsages).values({
    accountId,
    mode: "daily",
    contextKey: `${day}:0`,
    revealedClue: JSON.stringify({ clue: "Old clue", answer: "Old Answer" }),
  }).onConflictDoNothing();
}

async function main() {
  assert.ok(["localhost", "127.0.0.1", "::1"].includes(new URL(process.env.DATABASE_URL ?? "").hostname), "Local PostgreSQL only");
  // Pin "today" to the swap day so checkpoints and hints validate the same way after Dec 20.
  mock.timers.enable({ apis: ["Date"], now: new Date("2026-12-20T15:00:00Z") });
  const questions = getDailyRun(day);
  assert.deepEqual(questions.map((q) => q.id), NEW_IDS);
  await ensureBattlePassTables();
  const a1 = randomUUID(), a2 = randomUUID(), a3 = randomUUID();
  const ids = [a1, a2, a3];
  try {
    for (const id of ids) {
      await db.insert(accounts).values({ id, username: `Test_${id.slice(0, 8)}`, usernameKey: `t20-${id.slice(0, 12)}`, passwordHash: "test" });
    }
    const owner1 = { accountId: a1, playerId: `account:${a1}` };
    await seedStale(a1, owner1.playerId);

    // The stale completion is invisible: no finished run and no usable checkpoint.
    const before = await dailySave(day, owner1);
    assert.equal(before.finished, null);
    assert.equal(before.checkpoint, null);
    const staleArchive = await archiveSave(day, a1);
    assert.equal(staleArchive.finished, null);

    // The old hint never surfaces, and spending refunds the stale token so the
    // captain hints the NEW question exactly once.
    assert.equal((await peekHintUsage(a1, { mode: "daily", day, questionIndex: 0 })).clue, null);
    const hint = await consumeHintToken(a1, { mode: "daily", day, questionIndex: 0 });
    assert.equal(hint.alreadyUsed, false);
    assert.ok(checkGuess(questions[0], hint.answer), `hint must answer the new question, got ${hint.answer}`);
    const [progRow] = await db.select().from(captainProgression).where(eq(captainProgression.accountId, a1));
    assert.equal(progRow.hintTokens, 0, "stale hint refunded then re-spent exactly once");
    // A hint spent on the new set stays visible and cannot be charged again.
    const peekFresh = await peekHintUsage(a1, { mode: "daily", day, questionIndex: 0 });
    assert.equal(peekFresh.clue, hint.clue);
    const hintAgain = await consumeHintToken(a1, { mode: "daily", day, questionIndex: 0 });
    assert.equal(hintAgain.alreadyUsed, true);
    assert.equal(hintAgain.answer, hint.answer);
    const [progAfter] = await db.select().from(captainProgression).where(eq(captainProgression.accountId, a1));
    assert.equal(progAfter.hintTokens, 0);

    // A checkpoint against the NEW ids saves even though the old run exists.
    const savedCp = await saveCheckpoint(a1, fromQuestions(day, NEW_IDS, {}));
    assert.equal(savedCp.complete, false);
    const mid = await dailySave(day, owner1);
    assert.equal(mid.finished, null);
    assert.deepEqual(mid.checkpoint?.ids, NEW_IDS);

    // Completing the NEW voyage reverses the old rewards and pays the new ones once.
    const fin = await finishVoyage(owner1, day, NEW_ANSWERS, { mistakes: 0 });
    assert.equal(fin.final?.score, NEW_SCORE);
    assert.equal(fin.final?.solved, 7);
    assert.deepEqual(fin.final?.legs?.map((l) => l.questionId), NEW_IDS);
    assert.ok(fin.final?.legs);
    const newGain = bountyGain(fin.final.legs);
    const [bounty] = await db.select().from(bounties).where(eq(bounties.accountId, a1));
    assert.equal(bounty.total, newGain, "old bounty reversed, new bounty paid");
    const gains = await db.select().from(bountyGains).where(and(eq(bountyGains.accountId, a1), eq(bountyGains.dayKey, day)));
    assert.equal(gains.length, 1);
    assert.equal(gains[0].amount, newGain);
    const [acct1] = await db.select().from(accounts).where(eq(accounts.id, a1));
    assert.equal(acct1.coins, COINS_PER_DAILY_VOYAGE, "old berries reversed, new berries paid");
    const coinRows = await db.select().from(coinLedger)
      .where(and(eq(coinLedger.accountId, a1), eq(coinLedger.source, "daily"), eq(coinLedger.ref, day)));
    assert.equal(coinRows.length, 1);
    assert.equal(coinRows[0].amount, COINS_PER_DAILY_VOYAGE);
    const xpRows = await db.select().from(xpLedger).where(and(eq(xpLedger.accountId, a1), eq(xpLedger.ref, day)));
    const expectedXp = XP_DAILY_VOYAGE + XP_DAILY_WIN_BONUS + XP_DAILY_FLAWLESS_BONUS;
    assert.equal(xpRows.reduce((sum, row) => sum + row.amount, 0), expectedXp, "old XP reversed, new XP paid");
    assert.deepEqual(xpRows.map((row) => `${row.source}:${row.amount}`).sort(),
      [`daily:${XP_DAILY_VOYAGE}`, `daily_flawless:${XP_DAILY_FLAWLESS_BONUS}`, `daily_win:${XP_DAILY_WIN_BONUS}`].sort());
    // Progression XP mirrors the whole ledger (voyage XP plus any achievement XP the finish granted).
    const allXp1 = await db.select().from(xpLedger).where(eq(xpLedger.accountId, a1));
    const ledgerSum1 = allXp1.reduce((sum, row) => sum + row.amount, 0);
    const [prog1] = await db.select().from(captainProgression).where(eq(captainProgression.accountId, a1));
    assert.equal(prog1.xp, ledgerSum1, "progression XP mirrors the ledger");

    // The finished voyage now reports, and a repeat finish cannot pay twice.
    const after = await dailySave(day, owner1);
    assert.deepEqual(after.finished?.legs?.map((l) => l.questionId), NEW_IDS);
    const liveArchive = await archiveSave(day, a1);
    assert.equal(liveArchive.finished?.score, NEW_SCORE);
    assert.equal(liveArchive.replayed, false);
    await finishVoyage(owner1, day, NEW_ANSWERS, { mistakes: 0 });
    const [bounty2] = await db.select().from(bounties).where(eq(bounties.accountId, a1));
    assert.equal(bounty2.total, newGain, "repeat finish must not re-award bounty");
    const [acct1b] = await db.select().from(accounts).where(eq(accounts.id, a1));
    assert.equal(acct1b.coins, COINS_PER_DAILY_VOYAGE, "repeat finish must not re-award berries");
    const [prog1b] = await db.select().from(captainProgression).where(eq(captainProgression.accountId, a1));
    assert.equal(prog1b.xp, ledgerSum1, "repeat finish must not re-award XP");
    const allXp1b = await db.select().from(xpLedger).where(eq(xpLedger.accountId, a1));
    assert.equal(allXp1b.length, allXp1.length, "repeat finish must not add XP ledger rows");

    // A captain who never played can archive-replay the NEW questions.
    const finArch = await finishArchiveVoyage(a2, day, NEW_ANSWERS);
    assert.equal(finArch.finished.score, NEW_SCORE);
    assert.deepEqual(finArch.finished.legs?.map((l) => l.questionId), NEW_IDS);
    const allXp2 = await db.select().from(xpLedger).where(eq(xpLedger.accountId, a2));
    assert.deepEqual(allXp2.filter((row) => row.ref === day).map((row) => `${row.source}:${row.amount}`), [`archive:${XP_ARCHIVE_VOYAGE}`],
      "archive captain: only archive XP for the day (achievements use their own refs)");
    const [prog2] = await db.select().from(captainProgression).where(eq(captainProgression.accountId, a2));
    assert.equal(prog2.xp, allXp2.reduce((sum, row) => sum + row.amount, 0), "progression XP mirrors the ledger");

    // A stale LIVE run is cleared by an archive finish: old rewards reversed,
    // archive rewards paid exactly once, old checkpoint and run removed.
    const owner3 = { accountId: a3, playerId: `account:${a3}` };
    await seedStale(a3, owner3.playerId);
    const fin3 = await finishArchiveVoyage(a3, day, NEW_ANSWERS);
    assert.equal(fin3.finished.score, NEW_SCORE);
    assert.deepEqual(fin3.finished.legs?.map((l) => l.questionId), NEW_IDS);
    const runs3 = await db.select().from(runs).where(and(eq(runs.dayKey, day), eq(runs.accountId, a3)));
    assert.equal(runs3.length, 0, "stale live run cleared");
    const cp3 = await db.select().from(checkpoints).where(and(eq(checkpoints.dayKey, day), eq(checkpoints.accountId, a3)));
    assert.equal(cp3.length, 0, "stale checkpoint cleared");
    const bounties3 = await db.select().from(bounties).where(eq(bounties.accountId, a3));
    assert.equal(bounties3.length, 0, "old bounty fully reversed; archive pays no bounty");
    const [acct3] = await db.select().from(accounts).where(eq(accounts.id, a3));
    assert.equal(acct3.coins, COINS_PER_DAILY_VOYAGE, "old berries reversed; archive pays berries once");
    const allXp3 = await db.select().from(xpLedger).where(eq(xpLedger.accountId, a3));
    assert.deepEqual(allXp3.filter((row) => row.ref === day).map((row) => `${row.source}:${row.amount}`), [`archive:${XP_ARCHIVE_VOYAGE}`],
      "old daily XP reversed; archive XP paid once");
    const [prog3] = await db.select().from(captainProgression).where(eq(captainProgression.accountId, a3));
    assert.equal(prog3.xp, allXp3.reduce((sum, row) => sum + row.amount, 0), "progression XP mirrors the ledger");
    const [arch3] = await db.select().from(archiveRuns).where(and(eq(archiveRuns.accountId, a3), eq(archiveRuns.dayKey, day)));
    assert.ok(arch3);
    assert.equal((arch3.legs ?? []).map((l) => l.questionId).join(","), NEW_IDS.join(","));
    assert.equal((await peekHintUsage(a3, { mode: "daily", day, questionIndex: 0 })).clue, null, "stale hint stays hidden");

    console.log("December 20 reset: stale runs, reward reversal, hint refunds, and replays passed.");
  } finally {
    mock.timers.reset();
    for (const id of ids) await db.delete(accounts).where(eq(accounts.id, id));
    await pool.end();
  }
}
main().catch((error) => { console.error(error); process.exitCode = 1; });
