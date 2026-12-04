// Disposable accounts in local PostgreSQL only.
// NEXT_PUBLIC_TREASURE_UPDATE=on DATABASE_URL=postgresql://postgres:postgres@127.0.0.1:5432/app_db npx tsx scripts/test-pass-features-integration.ts
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { eq } from 'drizzle-orm';
import { db, pool } from '../src/db';
import { accounts, battlePassClaims, captainProgression, characterUnlocks, coinLedger, cosmeticUnlocks, rewardChests, xpLedger } from '../src/db/schema';
import { BATTLE_PASS_LEVELS, cumulativeXpForLevel, computeLevelProgress, xpForLevelStep, DOUBLE_XP_DURATION_MS, DOUBLE_RP_DURATION_MS } from '../src/data/battle-pass';
import { activateDoubleRpToken, activateDoubleXpToken, claimAllBattlePassRewards, claimBattlePassReward, consumeHintToken, creditXp, equipBattlePassCosmetic, peekHintUsage, cosmeticsForAccount, ensureBattlePassTables } from '../src/lib/battle-pass-server';
import { todayKey, getDailyRun, parseEntries } from '../src/lib/daily';
import { openRewardChest } from '../src/lib/treasure-server';

async function main() {
  assert.ok(['localhost','127.0.0.1','::1'].includes(new URL(process.env.DATABASE_URL ?? '').hostname), 'Local database only');
  // Early levels and one-time placement are unchanged; Level 30 has an exact boundary.
  for (let level=1; level<=14; level++) assert.equal(xpForLevelStep(level),150+(level-1)*14);
  assert.equal(cumulativeXpForLevel(15),3374);
  assert.equal(cumulativeXpForLevel(30),12000);
  assert.equal(computeLevelProgress(11999,false).captainLevel,29);
  assert.equal(computeLevelProgress(12000,false).captainLevel,30);
  assert.equal(computeLevelProgress(12000,true).passLevel,30);
  assert.ok(23 * (150 + 3 * 90 + 120) >= cumulativeXpForLevel(30));
  assert.ok(22 * (150 + 3 * 90 + 120) < cumulativeXpForLevel(30));
  await ensureBattlePassTables();
  const ids=[randomUUID(),randomUUID(),randomUUID()];
  for(const id of ids) await db.insert(accounts).values({id, username:'Pass test', usernameKey:`pf-${id.slice(0,12)}`, passwordHash:'test'});
  const [id,free,pace]=ids;
  try {
    for(const accountId of ids) await db.insert(captainProgression).values({accountId,placementV3:1,backfilledV2:1,xp:accountId===pace?0:cumulativeXpForLevel(30),premiumS1:accountId===id?1:0});
    await assert.rejects(claimBattlePassReward(free,1,'paid'),/Unlock/);
    await assert.rejects(claimBattlePassReward(pace,3,'free'),/Reach Battle Pass Level/);
    const freeResult=await claimAllBattlePassRewards(free);
    assert.equal(freeResult.claimedCount,BATTLE_PASS_LEVELS.filter(d=>d.free && d.free.type!=='placeholder').length);
    assert.ok((await db.select().from(battlePassClaims).where(eq(battlePassClaims.accountId,free))).every(c=>c.track==='free'));
    await assert.rejects(equipBattlePassCosmetic(free,'victory','summon-kraken'),/Unlock/);
    const slots=BATTLE_PASS_LEVELS.flatMap(d=>[...(d.free && d.free.type!=='placeholder'?[{level:d.level,track:'free' as const,reward:d.free}]:[]),...(d.paid.type!=='placeholder'?[{level:d.level,track:'paid' as const,reward:d.paid}]:[])]);
    const result=await Promise.all([claimAllBattlePassRewards(id),claimAllBattlePassRewards(id),claimBattlePassReward(id,1,'paid')]);
    assert.equal(result[0].claimedCount+result[1].claimedCount+(result[2].claimed?1:0),slots.length);
    assert.equal(result[0].mysteryRewards.length+result[1].mysteryRewards.length,2,'both mystery rolls are returned');
    assert.equal((await db.select().from(battlePassClaims).where(eq(battlePassClaims.accountId,id))).length,slots.length);
    const unlocks=await db.select().from(cosmeticUnlocks).where(eq(cosmeticUnlocks.accountId,id));
    const chars=await db.select().from(characterUnlocks).where(eq(characterUnlocks.accountId,id));
    const chests=await db.select().from(rewardChests).where(eq(rewardChests.accountId,id));
    const coins=await db.select().from(coinLedger).where(eq(coinLedger.accountId,id));
    for(const {track,level,reward} of slots) {
      if(['name_color','death_anim','victory'].includes(reward.type)) assert.ok(unlocks.some(x=>x.kind===reward.type && x.itemId===reward.itemId),`${track} ${level} cosmetic`);
      if(reward.type==='character') assert.ok(chars.some(x=>x.characterId===reward.itemId),`${track} ${level} character`);
      if(reward.type==='chest') assert.ok(chests.some(x=>x.source==='battle_pass'&&x.ref===`s1:${track}:${level}`&&x.chestRarity===reward.itemId),`${track} ${level} chest`);
      if(reward.type==='berries') assert.ok(coins.some(x=>x.source==='pass'&&x.ref===`s1:${track}:${level}`&&x.amount===reward.amount),`${track} ${level} berries`);
    }
    for(const chest of chests.filter(c=>c.source==='battle_pass')) {
      const results=await Promise.all([db.transaction(tx=>openRewardChest(tx,id,chest.id)),db.transaction(tx=>openRewardChest(tx,id,chest.id))]);
      assert.equal(results.filter(r=>r?.chest).length,1,`chest ${chest.ref} opens once`);
    }
    let [p]=await db.select().from(captainProgression).where(eq(captainProgression.accountId,id));
    // Mystery boxes may grant additional consumables, so check the guaranteed minimums.
    for(const [type,key] of [['hint_token','hintTokens'],['double_xp','doubleXpTokens'],['double_rp','doubleRpTokens'],['streak_protector','streakProtectors']] as const) {
      const guaranteed=slots.filter(s=>s.reward.type===type).reduce((n,s)=>n+(s.reward.amount??1),0);
      assert.ok(p[key]>=guaranteed,`${type} guaranteed amount`);
    }
    for(const {reward} of slots) if((reward.type==='name_color'||reward.type==='death_anim'||reward.type==='victory')&&reward.itemId) {
      await equipBattlePassCosmetic(id,reward.type,reward.itemId);
      const equipped=await cosmeticsForAccount(id);
      assert.equal(equipped[reward.type==='name_color'?'nameColor':reward.type==='death_anim'?'death':'victory'],reward.itemId);
    }
    await equipBattlePassCosmetic(id,'death_anim','default');
    assert.equal((await cosmeticsForAccount(id)).death,'default');
    const before=Date.now(); await activateDoubleXpToken(id); await activateDoubleXpToken(id);
    await activateDoubleRpToken(id); // only one is guaranteed
    [p]=await db.select().from(captainProgression).where(eq(captainProgression.accountId,id));
    assert.ok(p.doubleXpUntil!.getTime()>=before+2*DOUBLE_XP_DURATION_MS);
    assert.ok(p.doubleRpUntil!.getTime()>=before+DOUBLE_RP_DURATION_MS);
    assert.equal(await creditXp(db,id,{source:'daily',ref:'boost-test',amount:75}),150);
    assert.equal(await creditXp(db,id,{source:'daily',ref:'boost-test',amount:75}),0);
    await db.update(captainProgression).set({doubleXpUntil:new Date(Date.now()-1000)}).where(eq(captainProgression.accountId,id));
    assert.equal(await creditXp(db,id,{source:'daily',ref:'expired-test',amount:75}),75);
    const day=todayKey(), payload={mode:'daily' as const,day,questionIndex:0};
    const hints=await Promise.all([consumeHintToken(id,payload),consumeHintToken(id,payload)]);
    assert.equal(hints.filter(h=>!h.alreadyUsed).length,1); assert.equal(hints[0].answer,hints[1].answer);
    assert.ok(parseEntries(getDailyRun(day)[0]).some(e=>e.name===hints[0].answer && e.tier!=='luffillion'));
    assert.equal((await peekHintUsage(id,payload)).answer,hints[0].answer);
    assert.equal((await peekHintUsage(id,{...payload,questionIndex:1})).answer,null);
    for(let n=0;n<21;n++) {
      const got=await creditXp(db,pace,[{source:'ranked_play',ref:`pace-${n}`,amount:45},{source:'ranked_win',ref:`pace-${n}`,amount:45}]);
      assert.equal(got,n<10?90:n<20?46:22,`match ${n+1}`);
    }
    assert.equal(await creditXp(db,pace,[{source:'ranked_play',ref:'pace-20',amount:45},{source:'ranked_win',ref:'pace-20',amount:45}]),0);
    assert.equal(await creditXp(db,pace,{source:'achievement',ref:'unaffected',amount:125}),125);
    await db.update(captainProgression).set({doubleXpUntil:new Date(Date.now()+60_000)}).where(eq(captainProgression.accountId,pace));
    assert.equal(await creditXp(db,pace,[{source:'ranked_play',ref:'boosted-taper',amount:45},{source:'ranked_win',ref:'boosted-taper',amount:45}]),44);
    await db.update(xpLedger).set({createdAt:new Date(Date.now()-3*86400_000)}).where(eq(xpLedger.accountId,pace));
    assert.equal(await creditXp(db,pace,[{source:'ranked_play',ref:'next-day',amount:45},{source:'ranked_win',ref:'next-day',amount:45}]),180);
    const concurrent=await Promise.all(Array.from({length:12},(_,n)=>creditXp(db,free,[{source:'ranked_play',ref:`parallel-${n}`,amount:45},{source:'ranked_win',ref:`parallel-${n}`,amount:45}])));
    assert.equal(concurrent.filter(n=>n===90).length,10); assert.equal(concurrent.filter(n=>n===46).length,2);
    console.log(`Pass: ${slots.length} slots, concurrency, ownership, cosmetics, boosts, Daily hints, and Ranked XP pacing verified.`);
  } finally { for(const id of ids) await db.delete(accounts).where(eq(accounts.id,id)); await pool.end(); }
}
main().catch(e=>{console.error(e);process.exitCode=1});
