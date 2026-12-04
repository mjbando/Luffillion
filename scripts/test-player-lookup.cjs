// Disposable local database only. Requires NEXT_PUBLIC_TREASURE_UPDATE=on local app.
const assert = require('node:assert/strict');
const { randomUUID, randomBytes, createHash } = require('node:crypto');
const { Pool } = require('pg');
const { request, chromium } = require('playwright');
const dbUrl = process.env.DATABASE_URL || 'postgresql://postgres:postgres@127.0.0.1:5432/app_db';
const base = process.env.BASE_URL || 'http://localhost:8093';
if (!['localhost','127.0.0.1','::1'].includes(new URL(dbUrl).hostname) || !['localhost','127.0.0.1','::1'].includes(new URL(base).hostname)) throw Error('Local tests only');
(async () => {
  const pool = new Pool({ connectionString: dbUrl });
  const target = randomUUID(), regular = randomUUID(), marker = randomBytes(4).toString('hex');
  let creator, madeCreator = false;
  const tokens = [];
  const contexts = [];
  try {
    const found = await pool.query("select id from captain_accounts where username_key = 'luffy'");
    if (found.rowCount) creator = found.rows[0].id;
    else { creator = randomUUID(); madeCreator = true; await pool.query("insert into captain_accounts(id,username,username_key,password_hash) values ($1,'luffy','luffy','secret-hash')", [creator]); }
    const username = `Test_${marker}`;
    await pool.query('insert into captain_accounts(id,username,username_key,password_hash,coins) values ($1,$2,$3,$4,1234),($5,$6,$7,$4,0)', [target,username,username.toLowerCase(),'private-hash',regular,`Other${marker}`,`other${marker}`]);
    await pool.query("insert into captain_progression(account_id,xp,premium_s1) values ($1,600,1)",[target]);
    await pool.query("insert into character_unlocks(account_id,character_id,source) values ($1,'koleniko','battle_pass')",[target]);
    await pool.query("insert into battle_pass_purchases(order_id,account_id,provider,amount_cents,status,raw_meta) values ($1,$2,'paypal',299,'COMPLETED', $3)", [`test-${marker}`,target,JSON.stringify({sensitive:'do-not-expose'})]);
    async function ctx(id) {
      const token = randomBytes(32).toString('base64url'); const hash = createHash('sha256').update(token).digest('hex'); tokens.push(hash);
      await pool.query("insert into captain_sessions(token_hash,account_id,expires_at) values($1,$2,now()+interval '1 hour')",[hash,id]);
      const c = await request.newContext({ baseURL: base, extraHTTPHeaders: { cookie:`luffillion_session=${token}` } }); contexts.push(c); return { c, token };
    }
    const admin = await ctx(creator), nonAdmin = await ctx(regular), guest = await request.newContext({baseURL:base}); contexts.push(guest);
    for (const c of [guest, nonAdmin.c]) for (const path of [`/api/analytics/players?q=${marker}`,`/api/analytics/players?id=${target}`]) {
      const r = await c.get(path); assert.equal(r.status(),403); assert.match(r.headers()['cache-control'], /no-store/);
    }
    const query = await admin.c.get(`/api/analytics/players?q=${username.toLowerCase()}`); assert.equal(query.status(),200,await query.text());
    assert.match(query.headers()['cache-control'], /no-store/); assert((await query.json()).players.some(p => p.id === target));
    const invalid = await admin.c.get('/api/analytics/players?q=%25%25'); assert.equal(invalid.status(),400);
    const detail = await admin.c.get(`/api/analytics/players?id=${target}`); assert.equal(detail.status(),200,await detail.text());
    const data = (await detail.json()).player;
    assert.equal(data.account.username,username); assert.equal(data.account.berries,1234); assert.equal(data.progression.premiumS1,1);
    assert(data.characters.some(c => c.id === 'koleniko')); assert.equal(data.purchases[0].status,'COMPLETED');
    assert(!JSON.stringify(data).includes('private-hash')); assert(!JSON.stringify(data).includes('do-not-expose')); assert(!JSON.stringify(data).includes('tokenHash'));
    assert.equal((await admin.c.get('/api/analytics/players?id=not-a-uuid')).status(),400);
    assert.equal((await admin.c.get(`/api/analytics/players?id=${randomUUID()}`)).status(),404);
    const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || '/tmp/chromium', args:['--no-sandbox'] });
    try {
      for (const width of [390,1440]) {
        const c = await browser.newContext({viewport:{width,height:900}, reducedMotion:'reduce'});
        await c.addCookies([{name:'luffillion_session',value:admin.token,url:base}]);
        await c.addInitScript(() => sessionStorage.setItem('luffillion-ranked-season-1-out-now','1'));
        const page = await c.newPage(), errors = []; page.on('pageerror',e=>errors.push(e.message));
        await page.route('**/api/analytics?**', route => route.fulfill({status:503,json:{error:'Analytics temporarily unavailable'}}));
        await page.goto(base,{waitUntil:'domcontentloaded'});
        await page.getByTitle('Creator Match Stats & Analytics').filter({visible:true}).click({timeout:30000});
        await page.getByRole('tab',{name:'PLAYER LOOKUP'}).click();
        await page.getByLabel('Search captain username').fill(username);
        await page.getByRole('button',{name:'SEARCH',exact:true}).click();
        await page.getByRole('button',{name:username,exact:true}).click();
        await page.getByRole('heading',{name:username,exact:true}).waitFor();
        await page.getByText('koleniko', {exact:false}).first().waitFor();
        await page.getByText(/paypal · COMPLETED/).waitFor();
        await page.getByRole('button', {name:'VIEW GAME HISTORY ▸'}).click();
        assert.equal(await page.getByRole('tab', {name:/PAST GAMES/}).getAttribute('aria-selected'), 'true');
        assert.equal(await page.getByLabel('Filter games by player username').inputValue(), username);
        assert.deepEqual(errors,[]);
        await c.close();
        console.log(`${width}px: creator search and account inspection passed`);
      }
      const regularContext = await browser.newContext();
      await regularContext.addCookies([{name:'luffillion_session',value:nonAdmin.token,url:base}]);
      await regularContext.addInitScript(() => sessionStorage.setItem('luffillion-ranked-season-1-out-now','1'));
      const regularPage = await regularContext.newPage();
      await regularPage.goto(base, {waitUntil:'domcontentloaded'});
      await regularPage.getByRole('button', {name:'Open game menu'}).waitFor();
      assert.equal(await regularPage.getByTitle('Creator Match Stats & Analytics').count(),0);
      await regularContext.close();
    } finally { await browser.close(); }
    console.log('Authorization, search, payment status, safe fields and no-store headers passed');
  } finally {
    for (const c of contexts) await c.dispose();
    if (tokens.length) await pool.query('delete from captain_sessions where token_hash = any($1::varchar[])',[tokens]);
    await pool.query('delete from captain_accounts where id = any($1::uuid[])',[madeCreator ? [target,regular,creator] : [target,regular]]);
    await pool.end();
  }
})().catch(e=>{console.error(e);process.exitCode=1});
