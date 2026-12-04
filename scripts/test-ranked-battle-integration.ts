// Local PostgreSQL only; disposable captains battle each other, never a real player.
// NEXT_PUBLIC_TREASURE_UPDATE=on DATABASE_URL=postgresql://postgres:postgres@127.0.0.1:5432/app_db npx tsx scripts/test-ranked-battle-integration.ts
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { eq } from "drizzle-orm";
import { db, pool } from "../src/db";
import { accounts, rankedChallenges, rankedMatches, rankedProfiles, captainProgression, xpLedger } from "../src/db/schema";
import { rankedAction, readRankedLobby } from "../src/lib/ranked-server";
import { activateDoubleRpToken, activateDoubleXpToken, consumeHintToken, peekHintUsage } from "../src/lib/battle-pass-server";
import { getRankedQuestion } from "../src/lib/ranked-questions";
import { RANKED_TIER_BONUS_SECONDS } from "../src/lib/ranked";

async function main() {
  assert.ok(["localhost","127.0.0.1","::1"].includes(new URL(process.env.DATABASE_URL ?? "").hostname), "Local PostgreSQL only");
  const a=randomUUID(), b=randomUUID(), outsider=randomUUID();
  for(const id of [a,b,outsider]) await db.insert(accounts).values({id,username:"Battle Test",usernameKey:`bt-${id.slice(0,12)}`,passwordHash:"test"});
  try {
    await Promise.all([readRankedLobby(a,"",null),readRankedLobby(b,"",null)]);
    for(const id of [a,b]) await db.insert(captainProgression).values({accountId:id,placementV3:1,backfilledV2:1,hintTokens:2,doubleXpTokens:2,doubleRpTokens:2,streakProtectors:1}).onConflictDoUpdate({target:captainProgression.accountId,set:{hintTokens:2,doubleXpTokens:2,doubleRpTokens:2,streakProtectors:1}});
    await activateDoubleRpToken(a); await activateDoubleRpToken(a); await activateDoubleRpToken(b); await activateDoubleXpToken(a);
    await db.update(rankedProfiles).set({winStreak:3,bestStreak:3}).where(eq(rankedProfiles.accountId,a));
    const [activeBoost]=await db.select().from(captainProgression).where(eq(captainProgression.accountId,a));
    assert.ok(activeBoost.doubleRpUntil!.getTime()>Date.now()+59*60_000);
    await assert.rejects(rankedAction(a,{action:"playBot"}),/wait 20 seconds/);
    await assert.rejects(rankedAction(a,{action:"friendlyInvite",targetId:b}),/Add this captain/);
    await rankedAction(a,{action:"addFriend",targetId:b});
    await rankedAction(a,{action:"friendlyInvite",targetId:b});
    const [invite]=await db.select().from(rankedChallenges).where(eq(rankedChallenges.fromAccountId,a));
    await assert.rejects(rankedAction(outsider,{action:"acceptInvite",challengeId:invite.id}),/expired/);
    let lobby=await rankedAction(b,{action:"acceptInvite",challengeId:invite.id});
    const matchId=lobby.activeMatch!.id;assert.equal(lobby.activeMatch?.mode,"friendly");
    await assert.rejects(rankedAction(outsider,{action:"guess",matchId,guess:"anything"}),/not found/);
    // Advance intro/reveal waits only in this disposable match; the server still resolves every round.
    for(let i=0;i<6;i++) {
      const [row]=await db.select().from(rankedMatches).where(eq(rankedMatches.id,matchId));
      assert.equal(row.state.roundIndex,i);
      const round=row.state.rounds[i], start=Date.now()-100;
      round.startedAt=start;round.endsAt=start+10000;round.p1EndsAt=start+10000;round.p2EndsAt=start+10000;
      row.state.roundStartAt=start;row.state.roundEndAt=start+10000;
      await db.update(rankedMatches).set({state:row.state,updatedAt:new Date()}).where(eq(rankedMatches.id,matchId));
      const q=getRankedQuestion(round.questionId)!;
      assert.ok(q);assert.equal(!!round.showdown,i===5);
      const answerA=q.tiers.common[0].split('|')[0], answerB=q.tiers.epic[0].split('|')[0];
      if(i===0) {const wrong=await rankedAction(a,{action:"guess",matchId,guess:"zzqx wrong answer"});assert.equal(wrong.feedback?.kind,"wrong");}
      const hitA=await rankedAction(a,{action:"guess",matchId,guess:answerA}); assert.equal(hitA.feedback?.kind,"correct");
      // Repeat submissions cannot replace an already locked answer.
      await rankedAction(a,{action:"guess",matchId,guess:answerB});
      const [saved]=await db.select().from(rankedMatches).where(eq(rankedMatches.id,matchId));
      assert.equal(saved.state.rounds[i].p1?.tier,"common");
      lobby=await rankedAction(b,{action:"guess",matchId,guess:answerB});assert.equal(lobby.feedback?.kind,"correct");
      const [resolved]=await db.select().from(rankedMatches).where(eq(rankedMatches.id,matchId));
      assert.equal(resolved.state.roundIndex,i+1);assert.equal(resolved.state.rounds[i].loser,i===5?"p1":null);
      assert.equal(resolved.state.rounds[i+1].p1BonusSeconds,RANKED_TIER_BONUS_SECONDS.common);
      assert.equal(resolved.state.rounds[i+1].p2BonusSeconds,RANKED_TIER_BONUS_SECONDS.epic);
    }
    lobby=await rankedAction(a,{action:"forfeit",matchId});
    assert.equal(lobby.activeMatch?.status,"finished");assert.equal(lobby.activeMatch?.result?.outcome,"loss");
    assert.equal((await db.select().from(captainProgression).where(eq(captainProgression.accountId,a)))[0].streakProtectors,1);
    assert.equal((await db.select().from(xpLedger).where(eq(xpLedger.accountId,a))).filter(x=>x.source.startsWith("ranked_")).length,0);
    for(const id of [a,b]) {const [profile]=await db.select().from(rankedProfiles).where(eq(rankedProfiles.accountId,id));assert.equal(profile.points,0);assert.equal(profile.wins+profile.losses+profile.draws,0);}
    // Make a second disposable match rated without entering the shared matchmaking queue.
    // This isolates the test from any real local preview captain waiting for a game.
    await db.update(rankedProfiles).set({winStreak:0,bestStreak:0}).where(eq(rankedProfiles.accountId,a));
    await rankedAction(a,{action:"friendlyInvite",targetId:b});
    const pending=(await db.select().from(rankedChallenges).where(eq(rankedChallenges.fromAccountId,a))).find(c=>c.status==="pending")!;
    lobby=await rankedAction(b,{action:"acceptInvite",challengeId:pending.id});
    const ratedId=lobby.activeMatch!.id;
    await db.update(rankedProfiles).set({winStreak:3,bestStreak:3}).where(eq(rankedProfiles.accountId,b));
    for(let i=0;i<3;i++) {
      const [row]=await db.select().from(rankedMatches).where(eq(rankedMatches.id,ratedId));
      row.state.mode="ranked";
      const round=row.state.rounds[i], start=Date.now()-1000;
      round.startedAt=start;round.endsAt=start+10_000;round.p1EndsAt=start+10_000;round.p2EndsAt=start+1;
      row.state.roundStartAt=start;row.state.roundEndAt=round.endsAt;
      await db.update(rankedMatches).set({state:row.state,updatedAt:new Date()}).where(eq(rankedMatches.id,ratedId));
      const answer=getRankedQuestion(round.questionId)!.tiers.common[0].split('|')[0];
      if(i===0) {
        const payload={mode:"ranked" as const,matchId:ratedId,questionIndex:0};
        await assert.rejects(consumeHintToken(outsider,payload),/current unanswered/);
        const hints=await Promise.all([consumeHintToken(a,payload),consumeHintToken(a,payload)]);
        assert.equal(hints.filter(h=>!h.alreadyUsed).length,1);
        assert.equal((await peekHintUsage(a,payload)).answer,hints[0].answer);
      } else if(i===1) {
        const payload={mode:"ranked" as const,matchId:ratedId,questionIndex:1};
        assert.equal((await peekHintUsage(a,payload)).matchExhausted,true);
        await assert.rejects(consumeHintToken(a,payload),/already used your one Hint Token/);
      }
      lobby=await rankedAction(a,{action:"guess",matchId:ratedId,guess:answer});
    }
    assert.equal(lobby.activeMatch?.status,"finished");assert.equal(lobby.activeMatch?.result?.outcome,"win");
    const [winner]=await db.select().from(rankedProfiles).where(eq(rankedProfiles.accountId,a));
    const [loser]=await db.select().from(rankedProfiles).where(eq(rankedProfiles.accountId,b));
    assert.equal(winner.wins,1);assert.equal(loser.losses,1);assert.ok(winner.points>0);assert.ok(winner.bounty>0);
    const [finished]=await db.select().from(rankedMatches).where(eq(rankedMatches.id,ratedId));
    assert.equal(finished.state.result!.p1.delta,60); assert.equal(finished.state.result!.p1.rpBoostBonus,30);
    assert.equal(loser.winStreak,3); assert.equal(finished.state.result!.p2.streakProtected,true);
    assert.ok(!finished.state.result!.p2.rpBoostBonus,'RP boost never doubles a loss');
    assert.equal((await db.select().from(captainProgression).where(eq(captainProgression.accountId,b)))[0].streakProtectors,0);
    const earned=await db.select().from(xpLedger).where(eq(xpLedger.accountId,a));
    assert.equal(earned.find(x=>x.source==="ranked_play"&&x.ref===ratedId)?.amount,90);
    assert.equal(earned.find(x=>x.source==="ranked_win"&&x.ref===ratedId)?.amount,160);
    const repeat=await rankedAction(a,{action:"forfeit",matchId:ratedId});assert.equal(repeat.activeMatch?.status,"finished");
    const [again]=await db.select().from(rankedProfiles).where(eq(rankedProfiles.accountId,a));assert.equal(again.wins,1);assert.equal(again.points,winner.points);
    // A fresh rated match ends before a round is completed. Expired boosts do not apply,
    // and an early-forfeit win cannot be farmed for battle XP by either side.
    await db.update(captainProgression).set({doubleRpUntil:new Date(Date.now()-1000)}).where(eq(captainProgression.accountId,a));
    await rankedAction(a,{action:"friendlyInvite",targetId:b});
    const third=(await db.select().from(rankedChallenges).where(eq(rankedChallenges.fromAccountId,a))).find(c=>c.status==="pending")!;
    lobby=await rankedAction(b,{action:"acceptInvite",challengeId:third.id});
    const earlyId=lobby.activeMatch!.id;
    const [early]=await db.select().from(rankedMatches).where(eq(rankedMatches.id,earlyId));
    early.state.mode="ranked";
    await db.update(rankedMatches).set({state:early.state}).where(eq(rankedMatches.id,earlyId));
    await rankedAction(b,{action:"forfeit",matchId:earlyId});
    const [done]=await db.select().from(rankedMatches).where(eq(rankedMatches.id,earlyId));
    assert.ok(!done.state.result!.p1.rpBoostBonus,'expired RP boost does not apply');
    assert.equal((await db.select().from(rankedProfiles).where(eq(rankedProfiles.accountId,b)))[0].winStreak,0,'streak resets once shield is spent');
    for(const id of [a,b]) assert.equal((await db.select().from(xpLedger).where(eq(xpLedger.accountId,id))).filter(x=>x.ref===earlyId && (x.source==='ranked_play'||x.source==='ranked_win')).length,0);
    console.log("Ranked: friend invites, access control, answers, bonuses, showdown, forfeit, friendly no-RP and rated knockout/one-time rewards verified (matchmaking not exercised).");
  } finally {
    for(const id of [a,b,outsider]) await db.delete(accounts).where(eq(accounts.id,id));
    await pool.end();
  }
}
main().catch(e=>{console.error(e);process.exitCode=1});
