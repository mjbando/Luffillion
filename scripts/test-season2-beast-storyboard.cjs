/* Checks the isolated blocking page, not the quality or completion of a cinematic.
 * Run a Next dev server with SEASON2_ART_PREVIEW=1 on port 3001 first. */
const assert = require('node:assert/strict');
const { chromium } = require('@playwright/test');
const poses = ['guard', 'crouch', 'reach', 'prep-overhead', 'overhead', 'recatch-side', 'prep-side', 'side', 'recatch-down', 'prep-down', 'down', 'gather', 'release', 'land'];

(async () => {
  const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || '/tmp/chromium', args: ['--no-sandbox'] });
  try {
    for (const width of [1440, 390, 320]) for (const reducedMotion of ['reduce', 'no-preference']) {
      const page = await browser.newPage({ viewport: { width, height: 900 }, reducedMotion });
      const errors = [], api = [];
      page.on('pageerror', error => errors.push(error.message));
      page.on('request', request => { if (new URL(request.url()).pathname.startsWith('/api/')) api.push(request.url()); });
      const response = await page.goto(process.env.SEASON2_BEAST_STORYBOARD_URL || 'http://127.0.0.1:3001/preview-season2-beast-storyboard', { waitUntil: 'networkidle' });
      assert.equal(response.status(), 200);
      assert.deepEqual(await page.locator('[data-board]').evaluateAll(nodes => nodes.map(node => node.getAttribute('data-board'))), poses);
      assert.equal(await page.locator('[data-board] svg[role="img"][aria-label]').count(), poses.length);
      assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true, 'storyboard must fit the viewport');
      assert.deepEqual(errors, []);
      assert.deepEqual(api, [], 'storyboard must not contact account or game APIs');
      console.log(`${width}px ${reducedMotion}: ordered blocking panels, viewport and API isolation passed`);
      await page.close();
    }
  } finally { await browser.close(); }
})().catch(error => { console.error(error); process.exitCode = 1; });
