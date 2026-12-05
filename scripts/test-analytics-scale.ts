// Creates and drops a disposable local DB populated with synthetic history.
import assert from "node:assert/strict";
import { randomBytes, randomUUID } from "node:crypto";
import { readFile } from "node:fs/promises";
import { Client } from "pg";

async function main() {
  const url = new URL(process.env.DATABASE_URL ?? "");
  assert.ok(["localhost", "127.0.0.1", "::1"].includes(url.hostname), "Local PostgreSQL only");
  const name = `luffillion_analytics_${randomBytes(6).toString("hex")}`;
  const adminUrl = new URL(url); adminUrl.pathname = "/postgres";
  const admin = new Client({connectionString:adminUrl.toString()}); await admin.connect();
  let created=false, client:Client | undefined;
  try {
    await admin.query(`CREATE DATABASE "${name}"`); created=true; url.pathname=`/${name}`;
    client=new Client({connectionString:url.toString()}); await client.connect();
    await client.query(await readFile('scripts/supabase-setup.sql','utf8'));
    const a=randomUUID(), b=randomUUID();
    await client.query("INSERT INTO captain_accounts(id,username,username_key,password_hash) VALUES($1,'one','one','test'),($2,'two','two','test')",[a,b]);
    await client.query(`INSERT INTO runs(day_key,player_id,score,solved,created_at)
      SELECT to_char(date '2026-11-01'+(g%28),'YYYY-MM-DD'),'guest-'||g, g%701, g%8, now()-(g%90000)*interval '1 second'
      FROM generate_series(1,30000) g`);
    await client.query(`INSERT INTO ranked_matches(player1_id,player2_id,status,state,created_at,updated_at)
      SELECT $1,$2,'finished',jsonb_build_object('mode', CASE WHEN g%3=0 THEN 'bot' WHEN g%3=1 THEN 'ranked' ELSE 'friendly' END),
        now()-(g%90000)*interval '1 second'-interval '2 minutes',now()-(g%90000)*interval '1 second'
      FROM generate_series(1,20000) g`,[a,b]);
    await client.query('ANALYZE runs; ANALYZE ranked_matches');
    process.env.DATABASE_URL=url.toString();
    const {buildLiveAnalytics,buildAnalyticsHistory,loadSummaryAndTimeline}=await import('../src/lib/analytics-server');
    const {pool}=await import('../src/db');
    try {
      const options={mode:'all' as const,window:'all' as const,player:'',offset:0};
      const measure=async<T>(f:()=>Promise<T>)=>{const t=Date.now(),value=await f();return {value,ms:Date.now()-t};};
      const live=await measure(()=>buildLiveAnalytics(options));
      const history=await measure(()=>buildAnalyticsHistory(options));
      const stats=await measure(()=>loadSummaryAndTimeline(true));
      assert.equal(stats.value.summary.rankedFinishedTotal,20000);
      assert.equal(stats.value.summary.dailyRunsTotal,30000);
      assert.equal(stats.value.summary.rankedPvpFinished,6667);
      assert.equal(stats.value.summary.rankedFriendlyFinished,6667);
      assert.equal(stats.value.summary.rankedBotFinished,6666);
      assert.equal(stats.value.summary.rankedUniquePlayers,2);
      assert.equal(stats.value.summary.rankedAvgDurationSec,120);
      assert.equal(history.value.totalMatching,50000);
      assert.equal(history.value.items.length,35);
      assert.ok(history.value.hasMore);
      const next=await buildAnalyticsHistory({...options,offset:35});
      assert.equal(next.totalMatching,50000); assert.equal(next.items.length,35);
      assert.ok(next.items.every(item => !history.value.items.some(first => first.id===item.id)));
      const bots=await buildAnalyticsHistory({...options,mode:'ranked-bot'});
      assert.equal(bots.totalMatching,6666); assert.ok(bots.items.every(item=>item.kind==='ranked' && item.mode==='bot'));
      const byPlayer=await buildAnalyticsHistory({...options,player:'one'});
      assert.equal(byPlayer.totalMatching,20000);
      const daily=await buildAnalyticsHistory({...options,mode:'daily'});
      assert.equal(daily.totalMatching,30000);
      assert.equal(live.value.ongoing.ranked.length,0);
      console.log(`Synthetic 30,000 voyages + 20,000 battles: live ${live.ms}ms, history ${history.ms}ms, stats ${stats.ms}ms on local PostgreSQL; counts and paging verified.`);
    } finally { await pool.end(); }
  } finally {
    await client?.end(); if(created) await admin.query(`DROP DATABASE "${name}"`); await admin.end();
  }
}
main().catch(e=>{console.error(e);process.exitCode=1});
