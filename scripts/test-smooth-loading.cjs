// Local PostgreSQL and locally built server only; no production accounts or payments.
const assert = require('node:assert/strict');
const { randomUUID, randomBytes, createHash } = require('node:crypto');
const { Pool } = require('pg');
const { chromium, request } = require('playwright');
const base = process.env.BASE_URL || 'http://localhost:8096';
const dbUrl = process.env.DATABASE_URL || 'postgresql://postgres:postgres@127.0.0.1:5432/app_db';
for (const url of [base, dbUrl]) assert(['localhost','127.0.0.1','::1'].includes(new URL(url).hostname), 'local tests only');
(async () => {
  const pool = new Pool({connectionString:dbUrl});
  const browser = await chromium.launch({executablePath:process.env.CHROMIUM_PATH || '/tmp/chromium',args:['--no-sandbox']});
  let id, made=false, hash;
  try {
    const found = await pool.query("select id from captain_accounts where username_key='luffy'");
    if (found.rowCount) id=found.rows[0].id;
    else { id=randomUUID(); made=true; await pool.query("insert into captain_accounts(id,username,username_key,password_hash) values($1,'luffy','luffy','test')",[id]); }
    const token=randomBytes(32).toString('base64url'); hash=createHash('sha256').update(token).digest('hex');
    await pool.query("insert into captain_sessions(token_hash,account_id,expires_at) values($1,$2,now()+interval '1 hour')",[hash,id]);
    const api=await request.newContext({baseURL:base,extraHTTPHeaders:{cookie:`luffillion_session=${token}`}});
    const guest=await request.newContext({baseURL:base});
    try {
      for (const part of ['live','history','stats']) {
        assert.equal((await guest.get(`/api/analytics?part=${part}`)).status(),403);
      }
      const fullRes=await api.get('/api/analytics?mode=all&window=all'); assert.equal(fullRes.status(),200,await fullRes.text());
      const full=await fullRes.json();
      const results={};
      for (const part of ['live','history','stats']) {
        const response=await api.get(`/api/analytics?part=${part}&mode=all&window=all`);
        assert.equal(response.status(),200,await response.text()); assert.match(response.headers()['cache-control'],/no-store/);
        results[part]=await response.json();
      }
      assert.deepEqual(results.stats.summary,full.summary); assert.deepEqual(results.stats.timeline,full.timeline);
      assert.equal(results.history.totalMatching,full.pastGames.totalMatching);
      assert.deepEqual(results.history.items.map(i=>i.id),full.pastGames.items.map(i=>i.id));
      assert.ok(results.live.livePulse && results.live.ongoing);
      assert.equal(results.live.summary,undefined); assert.equal(results.live.pastGames,undefined);
    } finally { await api.dispose(); await guest.dispose(); }

    for (const width of [390,1440]) {
      const context=await browser.newContext({viewport:{width,height:900},reducedMotion:'reduce'});
      await context.addCookies([{name:'luffillion_session',value:token,url:base}]);
      await context.addInitScript(()=>sessionStorage.setItem('luffillion-ranked-season-1-out-now','1'));
      const page=await context.newPage(), parts=[], errors=[]; let releaseHistory, releaseStats, allowHistory=false;
      let historyStarted, statsStarted;
      const historySeen=new Promise(resolve=>{historyStarted=resolve});
      const statsSeen=new Promise(resolve=>{statsStarted=resolve});
      page.on('pageerror',e=>errors.push(e.message));
      await page.route('**/api/analytics?**',async route=>{
        const part=new URL(route.request().url()).searchParams.get('part'); parts.push(part);
        if (part==='history' && !allowHistory) { historyStarted(); await new Promise(resolve=>{releaseHistory=resolve}); }
        if (part==='stats') { statsStarted(); await new Promise(resolve=>{releaseStats=resolve}); }
        await route.continue().catch(()=>{});
      });
      await page.goto(base,{waitUntil:'domcontentloaded'});
      await page.getByTitle('Creator Match Stats & Analytics').filter({visible:true}).click({timeout:10000});
      await page.getByText('WHO IS ONLINE & IN QUEUE RIGHT NOW').waitFor({timeout:10000});
      assert.deepEqual(parts,['live'],'initial view must not query all-time stats or history');
      await page.getByRole('tab',{name:/PAST GAMES/}).click();
      await page.getByText('Loading game history…').waitFor();
      await historySeen;
      await page.getByRole('tab',{name:/ONGOING GAMES/}).click();
      await page.getByText('WHO IS ONLINE & IN QUEUE RIGHT NOW').waitFor({timeout:2000});
      await page.getByRole('tab',{name:'TIMES & STATS'}).click();
      await page.getByText('Loading activity statistics…').waitFor();
      await statsSeen;
      releaseStats();
      await page.getByText('LAST 24 HOURS · HOUR-BY-HOUR GAME ACTIVITY').waitFor({timeout:10000});
      allowHistory=true; releaseHistory();
      await page.getByRole('tab',{name:/PAST GAMES/}).click();
      await page.getByText(/Showing .* of/).waitFor({timeout:10000});
      if (width===390) {
        let lookupCalls=0, releaseLookup;
        await page.route('**/api/analytics/players?**',async route=>{
          lookupCalls++;
          if (lookupCalls===1) { await new Promise(resolve=>{releaseLookup=resolve}); await route.abort().catch(()=>{}); }
          else await route.continue().catch(()=>{});
        });
        await page.getByRole('tab',{name:'PLAYER LOOKUP'}).click();
        await page.getByLabel('Search captain username').fill('luffy');
        await page.getByRole('button',{name:'SEARCH',exact:true}).click();
        await page.getByRole('alert').getByText(/Player lookup is taking too long/).waitFor({timeout:15000});
        releaseLookup();
        await page.getByRole('button',{name:'SEARCH',exact:true}).click();
        await page.getByRole('button',{name:'luffy',exact:true}).waitFor({timeout:6000});
      }
      assert.deepEqual(errors,[]);
      await context.close();
      console.log(`${width}px: live stats load separately from history and totals`);
    }
  } finally {
    await browser.close();
    if(hash) await pool.query('delete from captain_sessions where token_hash=$1',[hash]);
    if(made) await pool.query('delete from captain_accounts where id=$1',[id]);
    await pool.end();
  }
})().catch(e=>{console.error(e);process.exitCode=1});
