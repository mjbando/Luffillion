// Browser checkout UI regression; local server and disposable PostgreSQL accounts only.
// Start the isolated app on 127.0.0.1:8090, then:
// DATABASE_URL=postgresql://postgres:postgres@127.0.0.1:5432/app_db node scripts/test-pass-checkout-browser.cjs
const assert = require('node:assert/strict');
const crypto = require('node:crypto');
const { Client } = require('pg');
const { chromium } = require('playwright');

(async () => {
  const dbUrl = new URL(process.env.DATABASE_URL || '');
  assert.ok(['localhost', '127.0.0.1', '::1'].includes(dbUrl.hostname), 'Local database only');
  const base = 'http://127.0.0.1:8090';
  const db = new Client({ connectionString: dbUrl.toString() });
  await db.connect();
  const id = crypto.randomUUID();
  const token = crypto.randomBytes(32).toString('base64url');
  const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || '/tmp/chromium', args: ['--no-sandbox'], headless: true });
  try {
    await db.query('INSERT INTO captain_accounts(id,username,username_key,password_hash) VALUES ($1,$2,$3,$4)', [id, 'Checkout UI', `ui-${id.slice(0, 12)}`, 'test']);
    await db.query("INSERT INTO captain_sessions(account_id,token_hash,expires_at) VALUES ($1,$2,now()+interval '1 day')", [id, crypto.createHash('sha256').update(token).digest('hex')]);
    for (const width of [390, 1440]) {
      for (const scenario of ['guest', 'unconfigured', 'configured', 'owned']) {
        const context = await browser.newContext({ viewport: { width, height: 900 } });
        try {
          if (scenario !== 'guest') await context.addCookies([{ name: 'luffillion_session', value: token, url: base }]);
          const page = await context.newPage();
          const errors = [];
          page.on('pageerror', e => errors.push(e.message));
          page.setDefaultTimeout(15000);
          let postCount = 0;
          await page.route('**/api/battle-pass/paypal', async route => {
            postCount++;
            await route.fulfill({ json: { approveUrl: `${base}/ranked?checkout-test=1` } });
          });
          await page.route('**/api/battle-pass', async route => {
            if (route.request().method() !== 'GET') return route.continue();
            const response = await route.fetch();
            const state = await response.json();
            state.paypalConfigured = scenario === 'configured' || scenario === 'owned';
            if (scenario === 'owned') state.premium = true;
            await route.fulfill({ response, json: state });
          });
          await page.goto(`${base}/ranked`, { waitUntil: 'domcontentloaded' });
          if (scenario === 'guest') {
            await page.getByRole('button', { name: 'SIGN IN TO BUY · $2.99 ▸' }).waitFor();
          } else if (scenario === 'owned') {
            await page.getByText('SEASON PASS OWNED', { exact: true }).waitFor();
            assert.equal(await page.getByRole('button', { name: /BUY WITH PAYPAL/ }).count(), 0);
          } else {
            const button = page.getByRole('button', { name: 'BUY WITH PAYPAL · $2.99' });
            await button.waitFor();
            if (scenario === 'unconfigured') {
              assert.equal(await button.isDisabled(), true);
              await page.getByText('PayPal checkout is temporarily unavailable.', { exact: true }).waitFor();
              assert.equal(postCount, 0);
            } else {
              assert.equal(await button.isEnabled(), true);
              await button.click();
              await page.waitForURL('**/ranked?checkout-test=1');
              assert.equal(postCount, 1);
            }
          }
          assert.equal(await page.evaluate(() => document.documentElement.scrollWidth > innerWidth), false);
          assert.deepEqual(errors, []);
        } finally { await context.close(); }
      }
    }
    console.log('Checkout UI: guest, unavailable, configured redirect (mocked), owned and mobile/desktop passed. No payment sent.');
  } finally {
    await browser.close();
    await db.query('DELETE FROM captain_accounts WHERE id=$1', [id]);
    await db.end();
  }
})().catch(error => { console.error(error); process.exitCode = 1; });
