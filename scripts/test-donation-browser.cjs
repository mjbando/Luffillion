// Run against a local app at BASE_URL (defaults to port 8091), with Chromium available.
const { chromium } = require('playwright');
const assert = require('node:assert/strict');
const base = process.env.BASE_URL || 'http://localhost:8091';
const url = 'https://www.paypal.com/donate/?hosted_button_id=ZTRQMLTUDVMC2';
(async () => {
  const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || '/tmp/chromium', args: ['--no-sandbox'] });
  try {
    for (const width of [390, 1440]) {
      const context = await browser.newContext({ viewport: { width, height: 900 }, reducedMotion: 'reduce' });
      await context.addInitScript(() => sessionStorage.setItem('luffillion-ranked-season-1-out-now', '1'));
      const page = await context.newPage();
      const errors = [];
      page.on('pageerror', e => errors.push(e.message));
      const lobby = { captain:null, profile:null, inQueue:false, onlineCount:1, friends:[], searchResult:null, friendlyInvites:[], activeMatch:null, recentMatches:[], leaderboard:[], serverNow:Date.now() };
      await page.route('**/api/ranked**', route => route.fulfill({ json:lobby }));
      await page.goto(`${base}/ranked`, { waitUntil:'domcontentloaded' });
      const chest = page.getByRole('link', { name: /donate with paypal/i });
      await chest.waitFor();
      assert.equal(await chest.getAttribute('href'), url);
      assert.equal(await chest.getAttribute('target'), '_blank');
      assert.match(await chest.innerText(), /Helps keep the game running/);
      await chest.click({ trial:true }); // Must not be hidden or blocked by the scene/HUD.
      await page.getByRole('button', { name:'SIGN IN TO BATTLE' }).click({ trial:true });
      const chestBox = await chest.boundingBox();
      const titleBox = await page.getByRole('heading', { name:'Ranked Battle Arena' }).boundingBox();
      assert(chestBox.x + chestBox.width <= titleBox.x || titleBox.x + titleBox.width <= chestBox.x ||
        chestBox.y + chestBox.height <= titleBox.y || titleBox.y + titleBox.height <= chestBox.y,
        'chest must not overlap the arena title');
      await page.goto(base, { waitUntil:'domcontentloaded' });
      await page.getByRole('button', { name:'Open game menu' }).click({ timeout:30000 });
      const donate = page.getByRole('tab', { name:'Donate' });
      await donate.click();
      assert.equal(await donate.getAttribute('aria-selected'), 'true');
      const panel = page.getByRole('tabpanel', { name:'Donate' });
      await panel.getByText(/donation helps keep the game running/i).waitFor();
      const link = panel.getByRole('link', { name:/donate with paypal/i });
      assert.equal(await link.getAttribute('href'), url);
      assert.equal(await link.getAttribute('target'), '_blank');
      await link.click({ trial:true });
      await donate.focus(); await page.keyboard.press('ArrowRight');
      assert.equal(await page.evaluate(() => document.activeElement.id), 'menu-tab-log');
      assert.deepEqual(errors, []);
      console.log(`${width}px: accessible chest link, donation tab, message and keyboard navigation passed`);
      await context.close();
    }
  } finally { await browser.close(); }
})().catch(e => { console.error(e); process.exit(1); });
