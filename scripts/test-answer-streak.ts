/** Integration test against a disposable local database account. No matches are started. */
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { eq } from "drizzle-orm";
import { db, pool } from "@/db";
import { accounts, achievementUnlocks } from "@/db/schema";
import { ensureBattlePassTables } from "@/lib/battle-pass-server";
import { claimRankedBerryAchievement, loadRankedBerryAchievements, recordRankedAnswer } from "@/lib/berries-server";
import { RANKED_BERRY_ACHIEVEMENTS } from "@/lib/ranked-achievements";

async function main() {
  assert.equal(process.env.NEXT_PUBLIC_TREASURE_UPDATE, "on");
  await ensureBattlePassTables();
  const key = `streak-${randomUUID().slice(0, 8)}`;
  const [account] = await db.insert(accounts).values({ username: key, usernameKey: key, passwordHash: "test" }).returning();
  const answer = (correct: boolean) => db.transaction(tx => recordRankedAnswer(tx, account.id, correct));
  try {
    const defs = RANKED_BERRY_ACHIEVEMENTS.filter(a => a.goal === "answer-streak");
    assert.deepEqual(defs.map(a => [a.target, a.berries]), [[10,50],[25,100],[50,250],[100,500]]);
    const concurrent = await Promise.all(Array.from({length: 9}, () => answer(true)));
    assert.deepEqual([...concurrent].sort((a,b) => a-b), [1,2,3,4,5,6,7,8,9]);
    let list = await loadRankedBerryAchievements(db, account.id);
    assert.equal(list.find(a => a.id === "ranked-answers-10")?.progress, 9);
    assert.equal(await answer(false), 0);
    assert.equal(await answer(true), 1);
    for (let i = 2; i <= 100; i++) assert.equal(await answer(true), i);
    list = await loadRankedBerryAchievements(db, account.id);
    assert.ok(defs.every(d => list.find(a => a.id === d.id)?.unlocked));
    const unlocks = await db.select().from(achievementUnlocks).where(eq(achievementUnlocks.accountId, account.id));
    assert.equal(unlocks.filter(a => a.achievementId.startsWith("ranked-answers-")).length, 4);
    assert.equal(await answer(false), 0);
    list = await loadRankedBerryAchievements(db, account.id);
    assert.ok(defs.every(d => list.find(a => a.id === d.id)?.unlocked));
    const claims = await Promise.all([claimRankedBerryAchievement(account.id, defs[0].id), claimRankedBerryAchievement(account.id, defs[0].id)]);
    assert.equal(claims.reduce((sum, c) => sum + c.paid, 0), 50);
    for (const def of defs.slice(1)) assert.equal((await claimRankedBerryAchievement(account.id, def.id)).paid, def.berries);
    const [saved] = await db.select().from(accounts).where(eq(accounts.id, account.id));
    assert.equal(saved.coins, 900);
    console.log("Answer streak thresholds, resets, concurrency, persistent unlocks, and one-time claims passed.");
  } finally {
    await db.delete(accounts).where(eq(accounts.id, account.id));
    await pool.end();
  }
}
main().catch(err => { console.error(err); process.exitCode = 1; });
