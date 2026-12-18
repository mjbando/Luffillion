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
      for (const variant of ["vanguard", "predator", "storm"]) {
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
      await selector.selectOption("vanguard");
      assert.ok(await page.locator('.rk-battle [data-portrait="season2-beast-study"]').count());
      assert.deepEqual(errors, []);
      assert.deepEqual(api, [], "demo must never send account/game API requests");
      console.log(`${width}px ${reducedMotion}: isolated lobby, three variants, original comparison and real battle passed`);
      await page.close();
    }
  } finally { await browser.close(); }
})().catch(error => { console.error(error); process.exitCode = 1; });
