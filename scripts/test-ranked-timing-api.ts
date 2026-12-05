// Local HTTP server and disposable local PostgreSQL only.
import assert from "node:assert/strict";
import { createHash, randomBytes, randomUUID } from "node:crypto";
import { request } from "@playwright/test";
import { eq } from "drizzle-orm";
import { db, pool } from "../src/db";
import { accounts, rankedChallenges, rankedMatches } from "../src/db/schema";
import { rankedAction } from "../src/lib/ranked-server";

async function main() {
  assert.ok(["localhost","127.0.0.1","::1"].includes(new URL(process.env.DATABASE_URL ?? "").hostname));
  const base=process.env.LOCAL_TEST_BASE_URL ?? "http://127.0.0.1:8090";
  const url=new URL(base); assert.equal(url.protocol,"http:"); assert.ok(["localhost","127.0.0.1","::1"].includes(url.hostname));
  const a=randomUUID(), b=randomUUID(), token=randomBytes(32).toString("base64url");
  const ctx=await request.newContext({baseURL:base,extraHTTPHeaders:{origin:base,cookie:`luffillion_session=${token}`}});
  for(const id of [a,b]) await db.insert(accounts).values({id,username:"Timing Test",usernameKey:`tt-${id.slice(0,12)}`,passwordHash:"test"});
  try {
    await pool.query("INSERT INTO captain_sessions(account_id,token_hash,expires_at) VALUES ($1,$2,now()+interval '1 day')",[a,createHash("sha256").update(token).digest("hex")]);
    let res=await ctx.post('/api/ranked',{data:{action:'queue'}});
    assert.equal(res.status(),200,await res.text());
    const queueTiming=res.headers()['server-timing'];
    assert.match(queueTiming,/auth;dur=\d/);assert.match(queueTiming,/setup;dur=\d/);assert.match(queueTiming,/total;dur=\d/);
    assert.equal((await res.json()).inQueue,true);
    await rankedAction(a,{action:'unqueue'});
    await rankedAction(a,{action:'addFriend',targetId:b});
    await rankedAction(a,{action:'friendlyInvite',targetId:b});
    const [invite]=await db.select().from(rankedChallenges).where(eq(rankedChallenges.fromAccountId,a));
    const lobby=await rankedAction(b,{action:'acceptInvite',challengeId:invite.id});
    const matchId=lobby.activeMatch!.id;
    const [match]=await db.select().from(rankedMatches).where(eq(rankedMatches.id,matchId));
    const round=match.state.rounds[0],start=Date.now()-1000;
    round.startedAt=start;round.endsAt=start+60_000;round.p1EndsAt=round.endsAt;round.p2EndsAt=round.endsAt;
    match.state.roundStartAt=start;match.state.roundEndAt=round.endsAt;
    await db.update(rankedMatches).set({state:match.state,updatedAt:new Date()}).where(eq(rankedMatches.id,matchId));
    res=await ctx.post('/api/ranked',{data:{action:'guess',matchId,guess:'zzqx wrong answer'}});
    assert.equal(res.status(),200,await res.text());
    const timing=res.headers()['server-timing'];
    for(const metric of ['auth','setup','lock','save','total']) assert.match(timing,new RegExp(`${metric};dur=\\d`));
    assert.equal((await res.json()).feedback.kind,'wrong');
    assert.ok(!timing.includes(a)&&!timing.includes(matchId)&&!timing.includes('zzqx'),'timings contain no account, match, or answer');
    console.log('Ranked HTTP: queue and answer Server-Timing breakdowns verified without personal data.');
  } finally { await ctx.dispose();for(const id of [a,b]) await db.delete(accounts).where(eq(accounts.id,id));await pool.end(); }
}
main().catch(e=>{console.error(e);process.exitCode=1});
