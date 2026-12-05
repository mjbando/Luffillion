// Run against the local preview; no production account, database, or API is used.
const assert = require('node:assert/strict');
const { chromium } = require('playwright');

(async () => {
  const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || undefined, headless: true, args: ['--no-sandbox'] });
  try {
    for (const viewport of [{ width: 390, height: 844 }, { width: 1440, height: 900 }]) {
      const page = await browser.newPage({ viewport });
      const errors = [], apiRequests = [];
      page.on('pageerror', error => errors.push(error.message));
      page.on('request', request => { if (new URL(request.url()).pathname.startsWith('/api/')) apiRequests.push(request.url()); });
      await page.goto(process.env.VOYAGE_PREVIEW_URL || 'http://127.0.0.1:8099');
      await page.getByRole('button', { name: 'Play final arrival →' }).click();
      assert.ok(await page.getByText('Practice only', { exact: false }).isVisible());
      await page.getByLabel('Your answer').fill('not a character');
      await page.getByRole('button', { name: 'Set sail →' }).click();
      await page.getByRole('alert').waitFor();
      await page.getByLabel('Your answer').fill('luffy');
      await page.getByRole('button', { name: 'Set sail →' }).click();
      await page.getByText('Monkey D. Luffy · Common · +10 points').waitFor();
      const banner = page.locator('.saga-banner-final');
      await banner.getByText('THE FINAL ISLAND').waitFor({ timeout: 12000 });
      assert.ok(await banner.getByText('Laugh Tale', { exact: true }).isVisible());
      assert.ok(await banner.getByText('The end of the Grand Line').isVisible());
      await page.getByText('You reached Laugh Tale!', { exact: false }).waitFor({ timeout: 12000 });
      const replay = page.getByRole('button', { name: 'Play again' });
      assert.ok(await replay.isEnabled());
      await replay.click();
      await page.getByText('Final practice question').waitFor();
      assert.equal(await page.getByLabel('Your answer').inputValue(), '');
      assert.deepEqual(apiRequests, []);
      assert.deepEqual(errors, []);
      console.log(`${viewport.width}x${viewport.height}: wrong answer, correct answer, final banner, arrival and replay passed`);
      await page.close();
    }
  } finally { await browser.close(); }
})().catch(error => { console.error(error); process.exitCode = 1; });
