// Local PostgreSQL only; disposable captains battle each other, never a real player.
// NEXT_PUBLIC_TREASURE_UPDATE=on DATABASE_URL=postgresql://postgres:postgres@127.0.0.1:5432/app_db npx tsx scripts/test-ranked-battle-integration.ts
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { eq } from "drizzle-orm";
import { db, pool } from "../src/db";
import { accounts, rankedChallenges, rankedMatches, rankedProfiles } from "../src/db/schema";
import { rankedAction, readRankedLobby } from "../src/lib/ranked-server";
import { getRankedQuestion } from "../src/lib/ranked-questions";
import { RANKED_TIER_BONUS_SECONDS } from "../src/lib/ranked";

async function main() {
  assert.ok(["localhost","127.0.0.1","::1"].includes(new URL(process.env.DATABASE_URL ?? "").hostname), "Local PostgreSQL only");
  const a=randomUUID(), b=randomUUID(), outsider=randomUUID();
  for(const id of [a,b,outsider]) await db.insert(accounts).values({id,username:"Battle Test",usernameKey:`bt-${id.slice(0,12)}`,passwordHash:"test"});
  try {
    await Promise.all([readRankedLobby(a,"",null),readRankedLobby(b,"",null)]);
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
    for(const id of [a,b]) {const [profile]=await db.select().from(rankedProfiles).where(eq(rankedProfiles.accountId,id));assert.equal(profile.points,0);assert.equal(profile.wins+profile.losses+profile.draws,0);}
    // Make a second disposable match rated without entering the shared matchmaking queue.
    // This isolates the test from any real local preview captain waiting for a game.
    await rankedAction(a,{action:"friendlyInvite",targetId:b});
    const pending=(await db.select().from(rankedChallenges).where(eq(rankedChallenges.fromAccountId,a))).find(c=>c.status==="pending")!;
    lobby=await rankedAction(b,{action:"acceptInvite",challengeId:pending.id});
    const ratedId=lobby.activeMatch!.id;
    for(let i=0;i<3;i++) {
      const [row]=await db.select().from(rankedMatches).where(eq(rankedMatches.id,ratedId));
      row.state.mode="ranked";
      const round=row.state.rounds[i], start=Date.now()-1000;
      round.startedAt=start;round.endsAt=start+10_000;round.p1EndsAt=start+10_000;round.p2EndsAt=start+1;
      row.state.roundStartAt=start;row.state.roundEndAt=round.endsAt;
      await db.update(rankedMatches).set({state:row.state,updatedAt:new Date()}).where(eq(rankedMatches.id,ratedId));
      const answer=getRankedQuestion(round.questionId)!.tiers.common[0].split('|')[0];
      lobby=await rankedAction(a,{action:"guess",matchId:ratedId,guess:answer});
    }
    assert.equal(lobby.activeMatch?.status,"finished");assert.equal(lobby.activeMatch?.result?.outcome,"win");
    const [winner]=await db.select().from(rankedProfiles).where(eq(rankedProfiles.accountId,a));
    const [loser]=await db.select().from(rankedProfiles).where(eq(rankedProfiles.accountId,b));
    assert.equal(winner.wins,1);assert.equal(loser.losses,1);assert.ok(winner.points>0);assert.ok(winner.bounty>0);
    const repeat=await rankedAction(a,{action:"forfeit",matchId:ratedId});assert.equal(repeat.activeMatch?.status,"finished");
    const [again]=await db.select().from(rankedProfiles).where(eq(rankedProfiles.accountId,a));assert.equal(again.wins,1);assert.equal(again.points,winner.points);
    console.log("Ranked: friend invites, access control, answers, bonuses, showdown, forfeit, friendly no-RP and rated knockout/one-time rewards verified (matchmaking not exercised).");
  } finally {
    for(const id of [a,b,outsider]) await db.delete(accounts).where(eq(accounts.id,id));
    await pool.end();
  }
}
main().catch(e=>{console.error(e);process.exitCode=1});
