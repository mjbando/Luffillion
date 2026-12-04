// Disposable local captains only. Refuses to enter a queue if another local player could match.
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { and, eq, gt, isNotNull } from "drizzle-orm";
import { db, pool } from "../src/db";
import { accounts, rankedProfiles } from "../src/db/schema";
import { rankedAction, readRankedLobby } from "../src/lib/ranked-server";
import { canMatchRanks } from "../src/lib/ranked";

async function main() {
  assert.ok(["localhost", "127.0.0.1", "::1"].includes(new URL(process.env.DATABASE_URL ?? "").hostname), "local PostgreSQL only");
  const waiting = await db.select({ points: rankedProfiles.points }).from(rankedProfiles).where(and(
    isNotNull(rankedProfiles.queuedAt), gt(rankedProfiles.queuedAt, new Date(Date.now() - 45_000)),
    gt(rankedProfiles.lastSeenAt, new Date(Date.now() - 45_000)),
  ));
  assert.ok(waiting.every(p => !canMatchRanks(0, p.points)), "another compatible local captain is queued; try later");
  const [a, b, bot] = [randomUUID(), randomUUID(), randomUUID()];
  for (const id of [a,b,bot]) await db.insert(accounts).values({id, username:"Queue Test", usernameKey:`qt-${id.slice(0,12)}`, passwordHash:"test"});
  try {
    // Solo queue and cancel must return only the changed state, not a stale full lobby.
    let result = await rankedAction(a, {action:"queue"});
    assert.equal(result.partial, true); assert.equal(result.inQueue, true); assert.equal(result.activeMatch, null);
    assert.ok((await db.select().from(rankedProfiles).where(eq(rankedProfiles.accountId,a)))[0].queuedAt);
    result = await rankedAction(a, {action:"unqueue"});
    assert.equal(result.partial, true); assert.equal(result.inQueue, false);
    assert.equal((await db.select().from(rankedProfiles).where(eq(rankedProfiles.accountId,a)))[0].queuedAt,null);
    // Match the two test accounts: both see the same server-created match and player data.
    await rankedAction(b, {action:"queue"});
    result = await rankedAction(a, {action:"queue"});
    assert.equal(result.partial, true); assert.equal(result.activeMatch?.status,"active");
    assert.equal(result.activeMatch?.mode,"ranked");
    assert.ok(result.activeMatch?.you.cosmetics); assert.ok(result.activeMatch?.opponent.cosmetics);
    const id=result.activeMatch!.id;
    const other=await readRankedLobby(b,"",null,true);
    assert.equal(other.activeMatch?.id,id);
    // Cancel racing an already-created match must return that match, not hide it.
    const cancel=await rankedAction(a,{action:"unqueue"});
    assert.equal(cancel.activeMatch?.id,id); assert.equal(cancel.partial,true);
    // Bot still requires the server-enforced wait, then returns the actual match immediately.
    await rankedAction(bot,{action:"queue"});
    await assert.rejects(rankedAction(bot,{action:"playBot"}),/wait 20 seconds/);
    await db.update(rankedProfiles).set({queuedAt:new Date(Date.now()-21_000)}).where(eq(rankedProfiles.accountId,bot));
    const botMatch=await rankedAction(bot,{action:"playBot"});
    assert.equal(botMatch.partial,true); assert.equal(botMatch.activeMatch?.mode,"bot");
    console.log("Queue: partial responses, cancellation, real matching, match/cancel race and enforced bot wait passed.");
  } finally {
    for (const id of [a,b,bot]) await db.delete(accounts).where(eq(accounts.id,id));
    await pool.end();
  }
}
main().catch(e=>{console.error(e);process.exitCode=1});
