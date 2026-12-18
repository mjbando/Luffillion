/* Development-only, in-memory Ranked review. No production API calls permitted.
 * Run SEASON2_ART_PREVIEW=1 Next dev on port 3001 first. */
const assert = require("node:assert/strict");
const { chromium } = require("@playwright/test");

(async () => {
  const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || "/tmp/chromium", args: ["--no-sandbox"] });
  try {
    for (const width of [1440, 390, 320]) for (const reducedMotion of ["reduce", "no-preference"]) {
      const page = await browser.newPage({ viewport: { width, height: 900 }, reducedMotion });
      const errors = [], api = [];
      page.on("pageerror", e => errors.push(e.message));
      page.on("request", req => {
        const url = new URL(req.url());
        if (url.origin === new URL(page.url()).origin && url.pathname.startsWith("/api/")) api.push(url.pathname);
      });
      await page.goto(process.env.SEASON2_BEAST_URL || "http://127.0.0.1:3001/preview-season2-beast-ranked", { waitUntil: "domcontentloaded" });
      await page.locator('.rk-port [data-portrait="season2-beast-study"]').first().waitFor();
      const selector = page.getByLabel("Compare");
      await selector.selectOption("original");
      assert.equal(await page.locator('[data-portrait="season2-beast-study"]').count(), 0);
      assert.ok(await page.locator('.rk-port [data-portrait="afro-luffy"]').count());
      for (const variant of ["vanguard", "predator", "storm", "warrior-refined"]) {
        await selector.selectOption(variant);
        assert.ok(await page.locator('.rk-port [data-portrait="season2-beast-study"]').count());
      }
      await selector.selectOption("vanguard");
      assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true);
      await page.getByRole("button", { name: "FIND MATCH" }).click();
      await page.locator('.rk-battle [data-portrait="season2-beast-study"]').first().waitFor();
      const draftWidth = await page.evaluate(() => document.documentElement.scrollWidth);
      await selector.selectOption("original");
      assert.ok(await page.locator('.rk-battle [data-portrait="afro-luffy"]').count());
      const originalWidth = await page.evaluate(() => document.documentElement.scrollWidth);
      // At 320px the original battle answer row already overflows; don't mask it
      // with a review-only CSS change, but ensure the draft adds no overflow.
      assert.equal(draftWidth, originalWidth, "draft must not worsen baseline overflow");
      if (originalWidth > width) console.log(`${width}px: original battle also overflows (${originalWidth}px)`);
      await selector.selectOption("warrior-refined");
      assert.ok(await page.locator('.rk-battle [data-portrait="season2-beast-study"]').count());
      const sizing = await page.evaluate(() => {
        const player = document.querySelector('.rk-battle .rk-fighter-slot.is-left .rk-body');
        const enemy = document.querySelector('.rk-battle .rk-fighter-slot.is-right .rk-body svg[data-portrait]');
        const portrait = player.querySelector('svg[data-portrait]');
        const before = player.className;
        const ratios = [];
        // Exercise generic match poses deterministically. This does not test a
        // Beast-specific finisher, which does not yet exist.
        for (const pose of ['idle', 'enter', 'charged', 'attack', 'clash', 'hit', 'ko', 'winner']) {
          player.className = `rk-body pose-${pose}`;
          for (const animation of player.getAnimations()) animation.pause();
          for (const t of [0, 200, 400, 800]) {
            for (const animation of player.getAnimations()) animation.currentTime = t;
            ratios.push({ pose, t, layout: parseFloat(getComputedStyle(portrait).width) / parseFloat(getComputedStyle(enemy).width), visible: portrait.getBoundingClientRect().width / enemy.getBoundingClientRect().width });
          }
        }
        player.className = before;
        return ratios;
      });
      for (const value of sizing) {
        assert.ok(value.layout > 1.29 && value.layout < 1.31, `unexpected layout size ${JSON.stringify(value)}`);
        assert.ok(value.visible > 1.15, `pose visually shrank the draft ${JSON.stringify(value)}`);
      }
      assert.deepEqual(errors, []);
      assert.deepEqual(api, [], "demo must never send account/game API requests");
      console.log(`${width}px ${reducedMotion}: isolated lobby, three variants, original comparison and real battle passed`);
      await page.close();
    }
  } finally { await browser.close(); }
})().catch(error => { console.error(error); process.exitCode = 1; });
