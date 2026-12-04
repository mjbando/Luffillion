// Run against a local app at BASE_URL (defaults to port 8091), with Chromium available.
const { chromium } = require('playwright');
const assert = require('node:assert/strict');
const base = process.env.BASE_URL || 'http://localhost:8091';
const url = 'https://www.paypal.com/donate/?hosted_button_id=ZTRQMLTUDVMC2';
(async () => {
  const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || '/tmp/chromium', args: ['--no-sandbox'] });
  try {
    for (const width of [320, 390, 1440]) {
      const context = await browser.newContext({ viewport: { width, height: 900 }, reducedMotion: 'reduce' });
      await context.addInitScript(() => sessionStorage.setItem('luffillion-ranked-season-1-out-now', '1'));
      const page = await context.newPage();
      const errors = [];
      page.on('pageerror', e => errors.push(e.message));
      const lobby = { captain:null, profile:null, inQueue:false, onlineCount:1, friends:[], searchResult:null, friendlyInvites:[], activeMatch:null, recentMatches:[], leaderboard:[], serverNow:Date.now() };
      await page.route('**/api/ranked**', route => route.fulfill({ json:lobby }));
      await page.goto(`${base}/ranked`, { waitUntil:'domcontentloaded' });
      const chest = page.getByRole('link', { name: /Donate \(opens PayPal in a new tab\)/i });
      await chest.waitFor();
      assert.equal(await chest.getAttribute('href'), url);
      assert.equal(await chest.getAttribute('target'), '_blank');
      assert.match(await chest.innerText(), /DONATE/);
      assert.doesNotMatch(await chest.innerText(), /helps keep the game running/i);
      await chest.click({ trial:true }); // Must not be hidden or blocked by the scene/HUD.
      await page.getByRole('button', { name:'SIGN IN TO BATTLE' }).click({ trial:true });
      const chestBox = await chest.boundingBox();
      const titleBox = await page.getByRole('heading', { name:'Ranked Battle Arena' }).boundingBox();
      assert(chestBox.x + chestBox.width <= titleBox.x || titleBox.x + titleBox.width <= chestBox.x ||
        chestBox.y + chestBox.height <= titleBox.y || titleBox.y + titleBox.height <= chestBox.y,
        'chest must not overlap the arena title');
      await page.goto(base, { waitUntil:'domcontentloaded' });
      const donate = page.getByRole('button', { name:'Donate', exact:true, includeHidden:false });
      await donate.waitFor({ timeout:30000 });
      const menuButton = page.getByRole('button', { name:'Open game menu' });
      const menuBox = await menuButton.boundingBox(), donateBox = await donate.boundingBox();
      assert(donateBox.y >= menuBox.y + menuBox.height, 'donate square must be below hamburger');
      assert.equal(donateBox.width, donateBox.height, 'donate control should be square');
      await donate.click();
      const dialog = page.getByRole('dialog', { name:'Support Luffillion' });
      await dialog.getByText(/donation helps keep the game running/i).waitFor();
      const link = dialog.getByRole('link', { name:/^donate/i });
      assert.match((await link.innerText()).trim(), /^DONATE\s+\(opens in a new tab\)$/);
      assert.equal(await link.getAttribute('href'), url);
      assert.equal(await link.getAttribute('target'), '_blank');
      await link.click({ trial:true });
      await page.keyboard.press('Escape');
      await dialog.waitFor({ state:'hidden' });
      await donate.waitFor({ state:'visible' });
      await page.waitForFunction(() => document.activeElement?.getAttribute('aria-label') === 'Donate');
      await menuButton.click();
      const menu = page.getByRole('dialog', { name:'Game menu' });
      assert.equal(await menu.getByRole('tab', { name:'Donate' }).count(), 0);
      assert.equal(await menu.getByRole('tab').count(), 4);
      await page.keyboard.press('Escape');
      assert.deepEqual(errors, []);
      console.log(`${width}px: accessible chest link, donation square, dialog and keyboard navigation passed`);
      await context.close();
    }
  } finally { await browser.close(); }
})().catch(e => { console.error(e); process.exit(1); });
