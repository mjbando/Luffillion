// Local server only: simulated stalled Ranked requests must show retry and recover.
// LD_LIBRARY_PATH=/tmp/al2023/lib node scripts/test-ranked-loading-browser.cjs
const assert = require('node:assert/strict');
const { chromium } = require('playwright');

(async () => {
  const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || '/tmp/chromium', args: ['--no-sandbox'], headless: true });
  const context = await browser.newContext();
  try {
    const page = await context.newPage();
    let requests = 0;
    const held = [];
    await page.route('**/api/ranked*', async route => {
      requests++;
      if (requests <= 2) {
        await new Promise(resolve => held.push(resolve));
        await route.abort().catch(() => {});
      } else await route.continue();
    });
    await page.goto('http://127.0.0.1:8090/ranked', { waitUntil: 'domcontentloaded' });
    await page.getByRole('alert').getByText('Ranked is taking too long to respond. Please try again.').waitFor({ timeout: 15000 });
    assert.equal(requests, 2);
    held.forEach(resolve => resolve());
    await page.getByRole('button', { name: 'Try again' }).click();
    await page.getByRole('heading', { name: 'Ranked Battle Arena' }).waitFor({ timeout: 15000 });
    assert.ok(requests >= 3);
    console.log('Ranked stalled-request timeout and retry recovery passed.');
  } finally { await context.close(); await browser.close(); }
})().catch(err => { console.error(err); process.exitCode = 1; });
