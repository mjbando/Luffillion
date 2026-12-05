// Run only against disposable local PostgreSQL.
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { eq } from 'drizzle-orm';
import { db,pool } from '../src/db';
import { accounts,adventureAttempts,adventureProgress } from '../src/db/schema';
import { adventureAction,readAdventure } from '../src/lib/adventure-server';
import { bossQuestion } from '../src/data/adventure/boss-questions';
import { ADVENTURE_FACTS } from '../src/data/adventure/questions';
import { consumeHintToken } from '../src/lib/battle-pass-server';
async function main(){
  assert.ok(['localhost','127.0.0.1','::1'].includes(new URL(process.env.DATABASE_URL??'').hostname));
  const id=randomUUID();await db.insert(accounts).values({id,username:'Boss Test',usernameKey:`boss-${id.slice(0,12)}`,passwordHash:'test'});
  try {
    await db.insert(adventureProgress).values({accountId:id,completed:9});
    // Legacy boss in progress is restarted under the new, honest rules on resume.
    const legacy=randomUUID();
    const ids=ADVENTURE_FACTS.filter(q=>q.arc==='loguetown').slice(0,7).map(q=>q.id);
    await db.insert(adventureAttempts).values({id:legacy,accountId:id,level:10,status:'active',state:{questionIds:ids,cursor:1,rounds:{0:{startedAt:Date.now()-1000,attempts:1,status:'solved',answer:'old'}}}});
    const migrated=await readAdventure(id,legacy);
    assert.equal(migrated.attempt?.bossMode,true);assert.equal(migrated.attempt?.cursor,0);assert.equal(migrated.attempt?.question,null);
    await adventureAction(id,{action:'abandon',attemptId:legacy,cursor:0});
    let r=await adventureAction(id,{action:'start',level:10});const first=r.attempt!.id;
    assert.equal(r.attempt?.bossMode,true);assert.equal(r.attempt?.question,null);
    r=await adventureAction(id,{action:'begin',attemptId:first,cursor:0});const deadline=r.attempt!.deadline!;
    const [saved]=await db.select().from(adventureAttempts).where(eq(adventureAttempts.id,first));
    const q=bossQuestion(saved.state.questionIds[0])!;
    assert.ok(q.entries.length>=3);
    await assert.rejects(consumeHintToken(id,{mode:'adventure',attemptId:first,questionIndex:0}),/Hints are not available/);
    r=await adventureAction(id,{action:'guess',attemptId:first,cursor:0,guess:'not a character xx'});
    assert.equal(r.feedback?.kind,'wrong');assert.equal(r.attempt?.deadline,deadline-3000);
    r=await adventureAction(id,{action:'guess',attemptId:first,cursor:0,guess:q.entries[0].split('|')[0]});
    assert.equal(r.attempt?.correct,1);assert.equal(r.attempt?.status,'active');
    r=await adventureAction(id,{action:'guess',attemptId:first,cursor:0,guess:q.entries[0].split('|').at(-1)});
    assert.equal(r.feedback?.kind,'duplicate');assert.equal(r.attempt?.correct,1);assert.equal(r.attempt?.deadline,deadline-3000);
    const copy=await readAdventure(id,first);assert.equal(copy.attempt?.correct,1);assert.equal(copy.attempt?.deadline,deadline-3000);
    const [row]=await db.select().from(adventureAttempts).where(eq(adventureAttempts.id,first));
    row.state.rounds[0].startedAt=Date.now()-23000;
    await db.update(adventureAttempts).set({state:row.state}).where(eq(adventureAttempts.id,first));
    r=await adventureAction(id,{action:'guess',attemptId:first,cursor:0,guess:q.entries[1].split('|')[0]});
    assert.equal(r.attempt?.status,'failed');assert.equal(r.attempt?.correct,1);assert.equal(r.profile.completed,9);
    r=await adventureAction(id,{action:'start',level:10});const second=r.attempt!.id;
    const [again]=await db.select().from(adventureAttempts).where(eq(adventureAttempts.id,second));
    assert.notEqual(again.state.questionIds[0],q.id,'failed retry changes the question');
    await adventureAction(id,{action:'begin',attemptId:second,cursor:0});
    const newQ=bossQuestion(again.state.questionIds[0])!;
    for(const entry of newQ.entries.slice(0,3))r=await adventureAction(id,{action:'guess',attemptId:second,cursor:0,guess:entry.split('|').at(-1)});
    assert.equal(r.attempt?.status,'passed');assert.equal(r.attempt?.correct,3);assert.equal(r.profile.completed,10);
    assert.equal(r.attempt?.recap?.[0].accepted.length,newQ.entries.length);
    // Existing multi-answer boss IDs stay intact even if they are no longer in this level's pool.
    await db.update(adventureProgress).set({completed:19}).where(eq(adventureProgress.accountId,id));
    const oldBoss=randomUUID();
    await db.insert(adventureAttempts).values({id:oldBoss,accountId:id,level:20,status:'active',state:{questionIds:['boss-monster-trio'],cursor:0,rounds:{}}});
    const oldStarted=await adventureAction(id,{action:'begin',attemptId:oldBoss,cursor:0});
    assert.equal(oldStarted.attempt?.question?.id,'boss-monster-trio');
    const oldGuess=await adventureAction(id,{action:'guess',attemptId:oldBoss,cursor:0,guess:'Zoro'});
    assert.equal(oldGuess.attempt?.correct,1);
    await adventureAction(id,{action:'abandon',attemptId:oldBoss,cursor:0});
    const afterOld=await adventureAction(id,{action:'start',level:20});
    const [newSaved]=await db.select().from(adventureAttempts).where(eq(adventureAttempts.id,afterOld.attempt!.id));
    assert.notEqual(newSaved.state.questionIds[0],'boss-monster-trio');
    assert.equal(bossQuestion(newSaved.state.questionIds[0])?.arc,'alabasta');
    console.log('Boss: 25 seconds, penalties, aliases, duplicates, legacy resume, timeout, new retry and clear verified.');
  } finally {await db.delete(accounts).where(eq(accounts.id,id));await pool.end();}
}
main().catch(e=>{console.error(e);process.exitCode=1});
