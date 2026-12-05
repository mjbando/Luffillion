// Disposable accounts on local PostgreSQL only.
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { eq, sql } from 'drizzle-orm';
import { db, pool } from '../src/db';
import { accounts, adventureProgress, adventureClears, adventureAttempts, captainProgression, characterUnlocks } from '../src/db/schema';
import { adventureAction, adventureMysteryAction, pendingAdventureMystery } from '../src/lib/adventure-server';
import { ensureBattlePassTables } from '../src/lib/battle-pass-server';
import { rollMysteryBoxReward } from '../src/lib/mystery-box-server';
import { MYSTERY_OPTIONS } from '../src/lib/mystery-box';
import { CHARACTER_POOLS } from '../src/lib/treasure';
import { bossQuestion } from '../src/data/adventure/boss-questions';

async function main(){
  assert.ok(['localhost','127.0.0.1','::1'].includes(new URL(process.env.DATABASE_URL??'').hostname),'Local PostgreSQL only');
  await ensureBattlePassTables();
  const ids=Array.from({length:3},()=>randomUUID());
  for(const id of ids) await db.insert(accounts).values({id,username:'Mystery Test',usernameKey:`mb-${id.slice(0,12)}`,passwordHash:'test'});
  const [boss,old,rolls]=ids;
  try{
    await db.insert(adventureProgress).values({accountId:boss,completed:9});
    let res=await adventureAction(boss,{action:'start',level:10});const attemptId=res.attempt!.id;
    await adventureAction(boss,{action:'begin',attemptId,cursor:0});
    let [saved]=await db.select().from(adventureAttempts).where(eq(adventureAttempts.id,attemptId));
    let question=bossQuestion(saved.state.questionIds[0])!;
    for(const entry of question.entries.slice(0,3)){
      const guess=entry.split('|')[0];
      const both=await Promise.all([adventureAction(boss,{action:'guess',attemptId,cursor:0,guess}),adventureAction(boss,{action:'guess',attemptId,cursor:0,guess})]);res=both[0];
    }
    assert.equal(res.profile.completed,10);
    assert.equal((await pendingAdventureMystery(boss,10))?.level,10);
    await assert.rejects(adventureMysteryAction(boss,'ack_mystery',10),/Open the Mystery Box first/);
    await assert.rejects(adventureMysteryAction(boss,'open_mystery',20),/not been earned/);
    await Promise.all([adventureMysteryAction(boss,'open_mystery',10),adventureMysteryAction(boss,'open_mystery',10)]);
    const first=await pendingAdventureMystery(boss,10);assert.ok(first?.reward);
    await adventureMysteryAction(boss,'open_mystery',10);
    assert.deepEqual(await pendingAdventureMystery(boss,10),first,'reopening returns the same saved reward');
    await Promise.all([adventureMysteryAction(boss,'ack_mystery',10),adventureMysteryAction(boss,'ack_mystery',10)]);
    assert.equal(await pendingAdventureMystery(boss,10),null,'acknowledged box is not granted again');
    const rows=await db.execute<{n:string}>(sql`SELECT count(*)::text n FROM adventure_mystery_boxes WHERE account_id=${boss}`);assert.equal(rows.rows[0].n,'1');
    res=await adventureAction(boss,{action:'start',level:10});const replayId=res.attempt!.id;
    await adventureAction(boss,{action:'begin',attemptId:replayId,cursor:0});
    [saved]=await db.select().from(adventureAttempts).where(eq(adventureAttempts.id,replayId));
    question=bossQuestion(saved.state.questionIds[0])!;
    for(const entry of question.entries.slice(0,3)) await adventureAction(boss,{action:'guess',attemptId:replayId,cursor:0,guess:entry.split('|')[0]});
    assert.equal(await pendingAdventureMystery(boss,10),null,'replaying a boss does not grant another box');
    // A progress number alone or a non-boss clear must never create a box.
    await db.insert(adventureProgress).values({accountId:old,completed:30});
    await db.insert(adventureClears).values({accountId:old,level:9,bestScore:700});
    assert.equal(await pendingAdventureMystery(old,30),null);
    // Recorded historical boss victories backfill once and survive repeated checks.
    await db.insert(adventureClears).values([10,20,30].map(level=>({accountId:old,level,bestScore:700})));
    await Promise.all([pendingAdventureMystery(old,30),pendingAdventureMystery(old,30)]);
    let oldBoxes=await db.execute<{level:number}>(sql`SELECT level FROM adventure_mystery_boxes WHERE account_id=${old} ORDER BY level`);
    assert.deepEqual(oldBoxes.rows.map(r=>r.level),[10,20,30]);
    for(const level of [10,20,30]){
      assert.equal((await pendingAdventureMystery(old,30))?.level,level);
      await adventureMysteryAction(old,'open_mystery',level);
      await adventureMysteryAction(old,'ack_mystery',level);
    }
    assert.equal(await pendingAdventureMystery(old,30),null);
    oldBoxes=await db.execute<{level:number}>(sql`SELECT level FROM adventure_mystery_boxes WHERE account_id=${old}`);assert.equal(oldBoxes.rows.length,3);
    // Exercise each reward path deterministically and check that rarity is preserved.
    await db.insert(captainProgression).values({accountId:rolls});
    let ticket=0;
    for(const [i,option] of MYSTERY_OPTIONS.entries()){
      const result=await db.transaction(async tx=>{
        await tx.select({id:accounts.id}).from(accounts).where(eq(accounts.id,rolls)).for('update');
        return rollMysteryBoxReward(tx,rolls,`test:${i}`,ticket);
      });
      assert.equal(result.rarity,option.rarity,`rarity for ${option.kind}`);
      assert.equal(result.kind,option.kind,`kind for ${option.kind}`);
      if(option.amount!==undefined) assert.equal(result.amount,option.amount);
      ticket+=option.weight;
    }
    const [prog]=await db.select().from(captainProgression).where(eq(captainProgression.accountId,rolls));
    assert.equal(prog.hintTokens,6);assert.equal(prog.doubleXpTokens,1);assert.equal(prog.doubleRpTokens,1);
    for(const characterId of CHARACTER_POOLS.mythic) await db.insert(characterUnlocks).values({accountId:rolls,characterId,source:'test'}).onConflictDoNothing();
    const fallback=await db.transaction(async tx=>{
      await tx.select({id:accounts.id}).from(accounts).where(eq(accounts.id,rolls)).for('update');
      return rollMysteryBoxReward(tx,rolls,'fallback',0);
    });
    assert.equal(fallback.kind,'chest');assert.equal(fallback.chestRarity,'mythic','fully owned tier falls back to the same rarity chest');
    const [account]=await db.select().from(accounts).where(eq(accounts.id,rolls));assert.equal(account.coins,1850);
    console.log('Mystery Box: boss clear, concurrency, recovery, retroactive grants, and every reward type verified.');
  }finally{for(const id of ids)await db.delete(accounts).where(eq(accounts.id,id));await pool.end();}
}
main().catch(e=>{console.error(e);process.exitCode=1});
