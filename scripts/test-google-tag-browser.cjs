// Run against a local server: BASE_URL=http://localhost:8092 node scripts/test-google-tag-browser.cjs
const assert = require('node:assert/strict');
const { chromium } = require('playwright');
const base = process.env.BASE_URL || 'http://localhost:8092';
const tagUrl = 'https://www.googletagmanager.com/gtm.js?id=GTM-PXVD8MGG';

(async () => {
  const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || '/tmp/chromium', args: ['--no-sandbox'] });
  try {
    const context = await browser.newContext();
    const page = await context.newPage();
    let requests = 0;
    // The sandbox cannot reach Google: replace only the external script, and verify
    // the real browser requests the correct URL and runs the supplied bootstrap.
    await page.route('https://www.googletagmanager.com/gtm.js*', async (route) => {
      assert.equal(route.request().url(), tagUrl);
      requests++;
      await route.fulfill({ contentType: 'application/javascript', body: 'window.__testTagLoaded = (window.__testTagLoaded || 0) + 1;' });
    });
    await page.route('https://pagead2.googlesyndication.com/**', route => route.abort());
    for (const path of ['/', '/ranked', '/adventure']) {
      const before = requests;
      const response = await page.goto(`${base}${path}`, { waitUntil: 'domcontentloaded' });
      assert.equal(response.status(), 200, path);
      await page.waitForFunction(() => window.__testTagLoaded === 1);
      assert.equal(requests - before, 1, `${path}: expected exactly one tag request`);
      const state = await page.evaluate(() => ({
        scriptCount: document.querySelectorAll('script[src="https://www.googletagmanager.com/gtm.js?id=GTM-PXVD8MGG"]').length,
        inHead: !!document.head.querySelector('script[src="https://www.googletagmanager.com/gtm.js?id=GTM-PXVD8MGG"]'),
        initCount: (window.dataLayer || []).filter(item => item[0] === 'js' && item[1] instanceof Date).length,
      }));
      assert.deepEqual(state, { scriptCount: 1, inHead: true, initCount: 1 }, path);
      console.log(`${path}: one tag in head, one request, one initialization`);
    }
    // The shared layout persists across Next.js client-side navigation.
    await page.goto(`${base}/ranked`, { waitUntil: 'networkidle' });
    await page.waitForFunction(() => window.__testTagLoaded === 1);
    const countBeforeNavigation = requests;
    const link = page.locator('a[href="/"]').first();
    await link.waitFor({ state: 'attached' });
    await link.evaluate(el => el.click());
    await page.waitForURL(`${base}/`);
    assert.equal(requests, countBeforeNavigation, 'client navigation must not load the container again');
    assert.equal(await page.locator(`script[src="${tagUrl}"]`).count(), 1);
    assert.equal(await page.evaluate(() => window.__testTagLoaded), 1);
    console.log('Client-side navigation: container not reloaded');
    await context.close();
  } finally { await browser.close(); }
})().catch(error => { console.error(error); process.exitCode = 1; });
