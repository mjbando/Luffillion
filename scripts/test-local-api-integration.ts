// Production-like HTTP test: disposable account on localhost and local PostgreSQL only.
// NEXT_PUBLIC_TREASURE_UPDATE=on DATABASE_URL=postgresql://postgres:postgres@127.0.0.1:5432/app_db npx tsx scripts/test-local-api-integration.ts
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { eq } from "drizzle-orm";
import { request } from "@playwright/test";
import { db, pool } from "../src/db";
import { accounts } from "../src/db/schema";
import { getDailyRun } from "../src/lib/daily";

async function main() {
  assert.ok(["localhost","127.0.0.1","::1"].includes(new URL(process.env.DATABASE_URL ?? "").hostname));
  const baseURL=process.env.LOCAL_TEST_BASE_URL ?? "http://127.0.0.1:8082";
  const target = new URL(baseURL);
  assert.equal(target.protocol,"http:");
  assert.ok(["localhost","127.0.0.1","::1"].includes(target.hostname),"Local test server only");
  const ctx=await request.newContext({baseURL,extraHTTPHeaders:{origin:baseURL}});
  const username=`api-${randomUUID().slice(0,12)}`, password="a secure test passphrase"; let id="";
  const post=(url:string,data:unknown)=>ctx.post(url,{data});
  try {
    let res=await post('/api/account',{action:'register',username,password}); assert.equal(res.status(),201,await res.text());
    id=(await res.json()).captain.id;
    res=await ctx.get('/api/account');assert.equal((await res.json()).captain.id,id);
    res=await post('/api/battle-pass',{action:'claim',level:1,track:'paid'});assert.equal(res.status(),403);
    res=await post('/api/battle-pass',{action:'creator_grant'});assert.equal(res.status(),403);
    res=await post('/api/battle-pass',{action:'claim',level:30,track:'free'});assert.ok(res.status()>=400);
    const before=(await db.select().from(accounts).where(eq(accounts.id,id)))[0].coins;
    res=await post('/api/battle-pass',{action:'claim',level:1,track:'free'});assert.equal(res.status(),200,await res.text());
    res=await post('/api/battle-pass',{action:'claim',level:1,track:'free'});assert.equal(res.status(),200);
    assert.equal((await db.select().from(accounts).where(eq(accounts.id,id)))[0].coins,before+50);
    res=await ctx.get('/api/treasure');assert.equal(res.status(),200,await res.text());let shop=await res.json();
    assert.ok(shop.unopenedChests.length>0,'welcome chest');
    const chestId=shop.unopenedChests[0].id;
    res=await post('/api/treasure',{rewardChestId:chestId});assert.equal(res.status(),200,await res.text());
    res=await post('/api/treasure',{rewardChestId:chestId});assert.equal(res.status(),409);
    res=await post('/api/treasure',{buyCharacterId:'invalid-recruit'});assert.equal(res.status(),400);
    const offer=shop.dailyShop.offers[0]; assert.ok(offer);
    await db.update(accounts).set({coins:10000}).where(eq(accounts.id,id));
    res=await post('/api/treasure',{buyCharacterId:offer.characterId});assert.equal(res.status(),200,await res.text());
    const after=(await db.select().from(accounts).where(eq(accounts.id,id)))[0].coins;assert.equal(after,10000-offer.price);
    res=await post('/api/treasure',{buyCharacterId:offer.characterId});assert.equal(res.status(),409);
    assert.equal((await db.select().from(accounts).where(eq(accounts.id,id)))[0].coins,after);
    res=await ctx.get('/api/daily');const daily=await res.json();assert.equal(daily.captain.id,id);assert.equal(daily.questions.length,7);
    const questions=getDailyRun(daily.day);const answers=questions.map(q=>q.tiers.common[0].split('|')[0]);
    res=await post('/api/guess',{questionId:questions[0].id,guess:'zzqx clearly incorrect'});assert.equal((await res.json()).correct,false);
    for(let i=0;i<7;i++){res=await post('/api/guess',{questionId:questions[i].id,guess:answers[i]});assert.equal((await res.json()).correct,true);}
    res=await post('/api/run',{day:daily.day,accountId:id,answers,mistakes:1});assert.equal(res.status(),200,await res.text());let result=await res.json();assert.equal(result.finished.solved,7);assert.ok(result.xpGained>0);
    const accountAfter=(await db.select().from(accounts).where(eq(accounts.id,id)))[0].coins;
    res=await post('/api/run',{day:daily.day,accountId:id,answers,mistakes:1});assert.equal(res.status(),200);result=await res.json();assert.equal(result.xpGained,0);
    assert.equal((await db.select().from(accounts).where(eq(accounts.id,id)))[0].coins,accountAfter);
    res=await ctx.get('/api/account/achievements');assert.equal(res.status(),200,await res.text());
    res=await ctx.get('/api/account/history');assert.equal(res.status(),200,await res.text());assert.ok((await res.json()).voyages.some((v:{day:string})=>v.day===daily.day));
    res=await post('/api/account',{action:'logout',accountId:id});assert.equal(res.status(),200);
    res=await post('/api/battle-pass',{action:'claim',level:1,track:'free'});assert.equal(res.status(),401);
    res=await post('/api/account',{action:'login',username,password:'wrong password'});assert.equal(res.status(),401);
    res=await post('/api/account',{action:'login',username,password});assert.equal(res.status(),200,await res.text());assert.equal((await res.json()).captain.id,id);
    res=await ctx.get('/api/daily');assert.equal((await res.json()).finished.solved,7);
    res=await ctx.post('/api/battle-pass',{headers:{origin:'https://example.invalid'},data:{action:'claim',level:1,track:'free'}});assert.equal(res.status(),403);
    console.log('HTTP: registration/login/logout, Daily answer/save, one-time rewards, Pass restrictions/claim, shop and chest purchases verified.');
  } finally {
    if(id)await db.delete(accounts).where(eq(accounts.id,id));
    await ctx.dispose();await pool.end();
  }
}
main().catch(e=>{console.error(e);process.exitCode=1});
