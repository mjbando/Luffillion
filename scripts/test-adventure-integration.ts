// Disposable accounts and local PostgreSQL only; never run against production.
// NEXT_PUBLIC_TREASURE_UPDATE=on DATABASE_URL=postgresql://postgres:postgres@127.0.0.1:5432/app_db npx tsx scripts/test-adventure-integration.ts
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { eq } from "drizzle-orm";
import { db, pool } from "../src/db";
import { accounts, adventureAttempts, coinLedger, xpLedger, captainProgression } from "../src/db/schema";
import { adventureAction, readAdventure } from "../src/lib/adventure-server";
import { adventureFact } from "../src/data/adventure/questions";
import { consumeHintToken, peekHintUsage } from "../src/lib/battle-pass-server";
import { COINS_PER_ADVENTURE_LEVEL } from "../src/lib/coins";

async function main() {
  const url = new URL(process.env.DATABASE_URL ?? "");
  assert.ok(["localhost", "127.0.0.1", "::1"].includes(url.hostname), "Local PostgreSQL only");
  const id = randomUUID(), other = randomUUID();
  for (const accountId of [id,other]) await db.insert(accounts).values({id:accountId,username:"Adventure Test",usernameKey:`adv-${accountId.slice(0,12)}`,passwordHash:"test"});
  try {
    await db.insert(captainProgression).values({accountId:id, hintTokens:3, doubleXpUntil:new Date(Date.now()+3_600_000), placementV3:1, backfilledV2:1});
    // A regular run saved before the curated pool still resumes its original IDs.
    const legacyId=randomUUID();
    const legacyIds=['adv-romance-dawn-deep-2','adv-romance-dawn-deep-3','adv-romance-dawn-deep-4','adv-romance-dawn-deep-5','adv-romance-dawn-core-0','adv-romance-dawn-core-1','adv-romance-dawn-core-2'];
    await db.insert(adventureAttempts).values({id:legacyId,accountId:other,level:1,status:'active',state:{questionIds:legacyIds,cursor:0,rounds:{}}});
    const oldRun=await adventureAction(other,{action:'begin',attemptId:legacyId,cursor:0});
    assert.equal(oldRun.attempt?.question?.id,legacyIds[0]);
    const oldAnswer=await adventureAction(other,{action:'guess',attemptId:legacyId,cursor:0,guess:'Rika'});
    assert.equal(oldAnswer.attempt?.cursor,1);
    assert.equal((await readAdventure(other,legacyId)).attempt?.cursor,1);

    await assert.rejects(adventureAction(id,{action:"start",level:2}),/Clear level 1/);
    let res = await adventureAction(id,{action:"start",level:1});
    const attemptId = res.attempt!.id;
    assert.equal(res.attempt!.question,null, "question remains hidden before starting");
    await assert.rejects(adventureAction(other,{action:"begin",attemptId,cursor:0}), /not in your Captain/);
    const duplicate = await Promise.all([adventureAction(id,{action:"start",level:1}),adventureAction(id,{action:"start",level:1})]);
    assert.ok(duplicate.every(r => r.attempt?.id===attemptId));
    for (let i=0;i<7;i++) {
      res = await adventureAction(id,{action:"begin",attemptId,cursor:i});
      assert.ok(res.attempt?.question); assert.equal(res.attempt.cursor,i);
      const [stored] = await db.select().from(adventureAttempts).where(eq(adventureAttempts.id,attemptId));
      const answer = adventureFact(stored.state.questionIds[i]).answers.split("|")[0].trim();
      if (i===0) {
        const payload={mode:"adventure" as const,attemptId,questionIndex:0};
        await assert.rejects(consumeHintToken(other,payload),/current active/);
        const hints=await Promise.all([consumeHintToken(id,payload),consumeHintToken(id,payload)]);
        assert.equal(hints.filter(h=>!h.alreadyUsed).length,1); assert.equal(hints[0].answer,answer);
        assert.equal((await peekHintUsage(id,payload)).answer,answer);
        const wrong = await adventureAction(id,{action:"guess",attemptId,cursor:i,guess:"not an answer zzqq"});
        assert.equal(wrong.feedback?.kind,"wrong"); assert.equal(wrong.attempt?.cursor,0);
      }
      const results = await Promise.all([adventureAction(id,{action:"guess",attemptId,cursor:i,guess:answer}),adventureAction(id,{action:"guess",attemptId,cursor:i,guess:answer})]);
      assert.ok(results.every(r=>r.attempt?.cursor===i+1)); res=results[0];
    }
    await assert.rejects(consumeHintToken(id,{mode:"adventure",attemptId,questionIndex:0}),/current active/);
    assert.equal(res.attempt?.status,"passed"); assert.equal(res.attempt?.score,700); assert.equal(res.profile.unlockedThrough,2);
    assert.equal((await readAdventure(id,attemptId)).attempt?.recap?.length,7);
    let coins = await db.select().from(coinLedger).where(eq(coinLedger.accountId,id));
    assert.equal(coins.filter(c=>c.source==="adventure").length,1); assert.equal(coins.find(c=>c.source==="adventure")?.amount,COINS_PER_ADVENTURE_LEVEL);
    const xp = await db.select().from(xpLedger).where(eq(xpLedger.accountId,id));
    assert.equal(xp.filter(x=>x.source==="adventure").length,1);
    assert.equal(xp.find(x=>x.source==="adventure")?.amount,190);
    assert.equal(xp.find(x=>x.source==="adventure_play")?.amount,50);
    // Replaying a cleared island must not grant its first-clear rewards again.
    res=await adventureAction(id,{action:"start",level:1}); const replay=res.attempt!.id;
    for(let i=0;i<7;i++) {
      await adventureAction(id,{action:"begin",attemptId:replay,cursor:i});
      const [saved]=await db.select().from(adventureAttempts).where(eq(adventureAttempts.id,replay));
      const answer=adventureFact(saved.state.questionIds[i]).answers.split('|')[0].trim();
      res=await adventureAction(id,{action:"guess",attemptId:replay,cursor:i,guess:answer});
    }
    assert.equal(res.attempt?.status,"passed");
    coins=await db.select().from(coinLedger).where(eq(coinLedger.accountId,id)); assert.equal(coins.filter(c=>c.source==="adventure").length,1);
    const replayXp=await db.select().from(xpLedger).where(eq(xpLedger.accountId,id));
    assert.equal(replayXp.filter(x=>x.source==="adventure").length,1);
    assert.equal(replayXp.filter(x=>x.source==="adventure_play").length,2);
    assert.ok(replayXp.filter(x=>x.source==="adventure_play").every(x=>x.amount===50));
    // Timeout is server-enforced; an expired question cannot accept a late answer.
    res=await adventureAction(id,{action:"start",level:2}); const expiredId=res.attempt!.id;
    await adventureAction(id,{action:"begin",attemptId:expiredId,cursor:0});
    const [stored]=await db.select().from(adventureAttempts).where(eq(adventureAttempts.id,expiredId));
    const answer=adventureFact(stored.state.questionIds[0]).answers.split('|')[0].trim();
    stored.state.rounds[0].startedAt=Date.now()-30_000;
    await db.update(adventureAttempts).set({state:stored.state}).where(eq(adventureAttempts.id,expiredId));
    res=await adventureAction(id,{action:"guess",attemptId:expiredId,cursor:0,guess:answer});
    assert.equal(res.attempt?.outcomes[0],"expired");assert.equal(res.attempt?.score,0);
    console.log("Adventure: locked levels, hidden questions, guesses, concurrency, save, replay rewards and timeout verified.");
  } finally {
    for(const accountId of [id,other]) await db.delete(accounts).where(eq(accounts.id,accountId));
    await pool.end();
  }
}
main().catch(e=>{console.error(e);process.exitCode=1});
