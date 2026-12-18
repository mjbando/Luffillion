/* Isolated demo only. Start SEASON2_ART_PREVIEW=1 on port 3001 before running. */
const assert = require("node:assert/strict");
const { chromium } = require("@playwright/test");

(async () => {
  const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || "/tmp/chromium", args: ["--no-sandbox"] });
  for (const width of [1440, 390, 320]) {
    const page = await browser.newPage({ viewport: { width, height: 900 }, reducedMotion: "reduce" });
    const errors = [];
    const networkApiRequests = [];
    page.on("pageerror", e => errors.push(e.message));
    page.on("request", req => { if (new URL(req.url()).pathname.startsWith("/api/")) networkApiRequests.push(req.url()); });
    await page.goto(process.env.SEASON2_URL || "http://127.0.0.1:3001/", { waitUntil: "domcontentloaded" });
    await page.locator('[data-portrait="season2-emet-study"]').first().waitFor();
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true, `${width}px overflow`);
    await page.getByRole("button", { name: "Compare: existing Afro Luffy" }).click();
    assert.equal(await page.locator('[data-portrait="season2-emet-study"]').count(), 0);
    assert.ok(await page.locator('[data-portrait="afro-luffy"]').count());
    await page.getByRole("button", { name: "Show Emet artwork" }).click();
    await page.getByRole("button", { name: "FIND MATCH" }).click();
    await page.locator('.rk-battle [data-portrait="season2-emet-study"]').waitFor();
    assert.deepEqual(errors, []);
    assert.deepEqual(networkApiRequests, [], "preview must not contact account/game APIs");
    console.log(`${width}px: compare, existing Ranked battle, no overflow, and isolated API passed`);
    await page.close();
  }
  await browser.close();
})().catch(error => { console.error(error); process.exit(1); });
