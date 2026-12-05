// Local PostgreSQL and server only. Simulates slow requests without touching production.
const assert = require('node:assert/strict');
const { randomUUID, randomBytes, createHash } = require('node:crypto');
const { Pool } = require('pg');
const { chromium } = require('playwright');
const base = process.env.BASE_URL || 'http://localhost:8095';
const dbUrl = process.env.DATABASE_URL || 'postgresql://postgres:postgres@127.0.0.1:5432/app_db';
for (const url of [base, dbUrl]) assert(['localhost','127.0.0.1','::1'].includes(new URL(url).hostname), 'local use only');
(async () => {
  const pool = new Pool({connectionString:dbUrl});
  const browser = await chromium.launch({executablePath:process.env.CHROMIUM_PATH || '/tmp/chromium',args:['--no-sandbox']});
  let id, created = false, hash;
  try {
    const creator = await pool.query("select id from captain_accounts where username_key='luffy'");
    if (creator.rowCount) id = creator.rows[0].id;
    else { id = randomUUID(); created=true; await pool.query("insert into captain_accounts(id,username,username_key,password_hash) values($1,'luffy','luffy','test')",[id]); }
    const token=randomBytes(32).toString('base64url'); hash=createHash('sha256').update(token).digest('hex');
    await pool.query("insert into captain_sessions(token_hash,account_id,expires_at) values ($1,$2,now()+interval '1 hour')",[hash,id]);
    const context = await browser.newContext({viewport:{width:390,height:900},reducedMotion:'reduce'});
    await context.addCookies([{name:'luffillion_session',value:token,url:base}]);
    await context.addInitScript(() => sessionStorage.setItem('luffillion-ranked-season-1-out-now','1'));
    try {
      const guest = await browser.newContext();
      const unauthorized = await guest.request.get(base + '/api/daily/achievements');
      assert.equal(unauthorized.status(), 401);
      await guest.close();
      const awardResponses = await Promise.all([context.request.get(base + '/api/daily/achievements'), context.request.get(base + '/api/daily/achievements')]);
      for (const response of awardResponses) {
        assert.equal(response.status(), 200);
        assert.match(response.headers()['cache-control'], /no-store/);
        assert.equal((await response.json()).captainId, id);
      }
      // An old completed run is backfilled once even with concurrent page loads.
      const backfillId=randomUUID(), backfillName='load-'+randomUUID().slice(0,12);
      const backfillToken=randomBytes(32).toString('base64url');
      const backfillHash=createHash('sha256').update(backfillToken).digest('hex');
      try {
        await pool.query('insert into captain_accounts(id,username,username_key,password_hash) values($1,$2,$2,$3)',[backfillId,backfillName,'test']);
        await pool.query("insert into runs(day_key,player_id,account_id,score,solved) values('2020-01-01',$1,$2,0,0)",[backfillId,backfillId]);
        await pool.query("insert into captain_sessions(token_hash,account_id,expires_at) values ($1,$2,now()+interval '1 hour')",[backfillHash,backfillId]);
        const backfill = await browser.newContext();
        try {
          await backfill.addCookies([{name:'luffillion_session',value:backfillToken,url:base}]);
          const responses=await Promise.all([backfill.request.get(base+'/api/daily/achievements'),backfill.request.get(base+'/api/daily/achievements')]);
          const results=await Promise.all(responses.map(async response => {assert.equal(response.status(),200); return response.json();}));
          assert.ok(results.some(result=>result.newlyUnlocked.includes('bounty-first-voyage')));
          const unlock=await pool.query("select count(*)::int as n from achievement_unlocks where account_id=$1 and achievement_id='bounty-first-voyage'",[backfillId]);
          const xp=await pool.query("select count(*)::int as n from xp_ledger where account_id=$1 and source='achievement' and ref='first-voyage'",[backfillId]);
          assert.equal(unlock.rows[0].n,1); assert.equal(xp.rows[0].n,1);
          const repeated=await backfill.request.get(base+'/api/daily/achievements');
          assert.deepEqual((await repeated.json()).newlyUnlocked,[]);
        } finally { await backfill.close(); }
      } finally {
        await pool.query('delete from captain_sessions where token_hash=$1',[backfillHash]);
        await pool.query('delete from captain_accounts where id=$1',[backfillId]);
      }
      // Slow achievement backfill no longer blocks restoration of today's saved run.
      const page = await context.newPage(); let awardsStarted=0, releaseAwards;
      await page.route('**/api/daily/achievements', async route => {
        awardsStarted++;
        await new Promise(resolve => { releaseAwards=resolve; });
        await route.fulfill({status:200,contentType:'application/json',body:JSON.stringify({captainId:id,newlyUnlocked:['bounty-first-voyage']})}).catch(()=>{});
      });
      await page.goto(base,{waitUntil:'domcontentloaded'});
      await page.getByRole('button',{name:'Open game menu'}).waitFor({timeout:4000});
      await page.waitForFunction(() => true);
      assert.equal(awardsStarted,1,'achievement request should be sent without blocking the page');
      releaseAwards();
      await page.getByRole('status').getByText('First Voyage').waitFor({timeout:4000});
      await page.close();

      // A request that never answers must expose retry and recover, not spin forever.
      const stalled = await context.newPage(); let dailyRequests=0, releaseDaily;
      await stalled.route('**/api/daily', async route => {
        dailyRequests++;
        if (dailyRequests===1) { await new Promise(resolve => {releaseDaily=resolve;}); await route.abort().catch(()=>{}); }
        else await route.continue().catch(()=>{});
      });
      await stalled.goto(base,{waitUntil:'domcontentloaded'});
      await stalled.getByRole('alert').getByText(/taking too long/i).waitFor({timeout:11000});
      assert.equal(dailyRequests,1,'timed-out daily load must not trigger repeated slow requests');
      releaseDaily();
      await stalled.getByRole('button',{name:'Try again'}).click();
      await stalled.getByRole('button',{name:'Open game menu'}).waitFor({timeout:5000});
      await stalled.close();

      // An eleven-and-a-half-second analytics response should not be invalidated by
      // the ten-second auto-refresh; it must complete with no overlapping request.
      const stats = await context.newPage(); let analyticsCalls=0, active=0, maxActive=0;
      await stats.route('**/api/analytics?**', async route => {
        analyticsCalls++; active++; maxActive=Math.max(active,maxActive);
        try { const response=await route.fetch(); await new Promise(r=>setTimeout(r,11500)); await route.fulfill({response}); }
        catch {} finally { active--; }
      });
      await stats.goto(base,{waitUntil:'domcontentloaded'});
      await stats.getByTitle('Creator Match Stats & Analytics').filter({visible:true}).click({timeout:7000});
      await stats.getByText('Loading live match telemetry…').waitFor();
      await stats.waitForTimeout(10600);
      assert.equal(analyticsCalls,1,'refresh must not invalidate the in-flight request');
      await stats.getByText('WHO IS ONLINE & IN QUEUE RIGHT NOW').waitFor({timeout:12000});
      assert.equal(maxActive,1);
      await stats.close();

      const timeoutStats = await context.newPage(); let timeoutCalls=0, releaseStats;
      await timeoutStats.route('**/api/analytics?**', async route => {
        timeoutCalls++;
        if (timeoutCalls === 1) { await new Promise(resolve => {releaseStats=resolve;}); await route.abort().catch(()=>{}); }
        else await route.continue().catch(()=>{});
      });
      await timeoutStats.goto(base,{waitUntil:'domcontentloaded'});
      await timeoutStats.getByTitle('Creator Match Stats & Analytics').filter({visible:true}).click({timeout:7000});
      await timeoutStats.getByRole('alert').getByText(/This section is taking too long/i).waitFor({timeout:23000});
      assert.equal(timeoutCalls,1);
      releaseStats();
      await timeoutStats.getByRole('button',{name:'Try again'}).click();
      await timeoutStats.getByText('WHO IS ONLINE & IN QUEUE RIGHT NOW').waitFor({timeout:12000});
      await timeoutStats.close();

      const ranked=await context.newPage(); let rankedCalls=0, releaseRanked;
      await ranked.route('**/api/ranked', async route => {
        rankedCalls++;
        if(rankedCalls===1) { await new Promise(resolve => {releaseRanked=resolve;}); await route.abort().catch(()=>{}); }
        else await route.continue().catch(()=>{});
      });
      await ranked.goto(base+'/ranked',{waitUntil:'domcontentloaded'});
      await ranked.getByRole('alert').getByText(/Ranked is taking too long/i).waitFor({timeout:11000});
      assert.equal(rankedCalls,1);
      releaseRanked();
      await ranked.getByRole('button',{name:'Try again'}).click();
      await ranked.getByRole('heading',{name:'Ranked Battle Arena'}).waitFor({timeout:12000});
      await ranked.close();
      console.log('Daily awards access, restoration and timeout/retry; analytics slow response and timeout/retry; Ranked timeout/retry passed.');
    } finally { await context.close(); }
  } finally {
    await browser.close();
    if(hash) await pool.query('delete from captain_sessions where token_hash=$1',[hash]);
    if(created) await pool.query('delete from captain_accounts where id=$1',[id]);
    await pool.end();
  }
})().catch(e=>{console.error(e);process.exitCode=1});
