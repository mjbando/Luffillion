const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const { chromium } = require("@playwright/test");

const BASE_URL = process.env.PREVIEW_URL || "http://127.0.0.1:3001";
const OUT_DIR = path.join(process.cwd(), "docs", "season2-reference", "lobby");

async function main() {
  fs.mkdirSync(OUT_DIR, { recursive: true });

  const browser = await chromium.launch({
    executablePath: process.env.CHROMIUM_PATH || "/tmp/chromium",
    headless: true,
    args: ["--no-sandbox", "--disable-dev-shm-usage"],
  });

  try {
    // 1. Desktop 1440x900
    {
      const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
      const page = await ctx.newPage();
      const pageErrors = [];
      const serverApiRequests = [];
      page.on("pageerror", (e) => pageErrors.push(e.message));
      page.on("request", (req) => {
        if (req.url().startsWith(BASE_URL + "/api/")) {
          serverApiRequests.push(req.url());
        }
      });

      await page.goto(`${BASE_URL}/preview-season2-lobby?char=nika`, { waitUntil: "domcontentloaded" });
      await page.locator(".rk-vc .rk-port").waitFor({ state: "visible", timeout: 15000 });
      await page.locator(".rk-season-clock:not(.is-loading)").waitFor({ state: "visible", timeout: 10000 });
      await page.waitForTimeout(350);

      assert.equal(pageErrors.length, 0, `Page errors on 1440 lobby: ${pageErrors.join("; ")}`);
      assert.equal(serverApiRequests.length, 0, `Unexpected network /api/ leaks: ${serverApiRequests.join(", ")}`);

      const overflow = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth);
      assert.equal(overflow, false, "Horizontal overflow detected at 1440x900");

      const heroBox = await page.locator(".rk-port").boundingBox();
      assert.ok(heroBox, "Missing .rk-port bounding box at 1440x900");
      console.log(`Desktop 1440x900 .rk-port size: ${Math.round(heroBox.width)}x${Math.round(heroBox.height)}`);
      assert.equal(Math.round(heroBox.width), 1200, `Expected desktop .rk-port width 1200, got ${heroBox.width}`);
      assert.equal(Math.round(heroBox.height), 462, `Expected desktop .rk-port height 462, got ${heroBox.height}`);

      const seasonText = await page.locator(".rk-season").innerText();
      assert.match(seasonText, /SEASON 2.*THE VOID CENTURY/i);

      await page.locator(".rk-port").screenshot({ path: path.join(OUT_DIR, "void-century-hero-1440.png") });
      await page.screenshot({ path: path.join(OUT_DIR, "void-century-viewport-1440.png") });

      // Click FIND MATCH -> verify searching state & sunwheel
      await page.locator(".rk-find-btn").click();
      await page.locator(".rk-port.is-searching").waitFor({ state: "visible", timeout: 5000 });
      await page.waitForTimeout(650);
      const searchTitle = await page.locator(".rk-search-title").innerText();
      assert.match(searchTitle, /SCANNING THE VOID CENTURY/i);
      await page.locator(".rk-port").screenshot({ path: path.join(OUT_DIR, "void-century-searching-1440.png") });

      await ctx.close();
    }

    // 2. Mobile 390x900
    {
      const ctx = await browser.newContext({ viewport: { width: 390, height: 900 } });
      const page = await ctx.newPage();
      const pageErrors = [];
      page.on("pageerror", (e) => pageErrors.push(e.message));

      await page.goto(`${BASE_URL}/preview-season2-lobby?char=beast-luffy`, { waitUntil: "domcontentloaded" });
      await page.locator(".rk-vc .rk-port").waitFor({ state: "visible", timeout: 15000 });
      await page.locator(".rk-season-clock:not(.is-loading)").waitFor({ state: "visible", timeout: 10000 });
      await page.waitForTimeout(350);

      assert.equal(pageErrors.length, 0, `Page errors on 390 lobby: ${pageErrors.join("; ")}`);
      const overflow = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth);
      assert.equal(overflow, false, "Horizontal overflow detected at 390x900");

      const heroBox = await page.locator(".rk-port").boundingBox();
      assert.ok(heroBox, "Missing .rk-port bounding box at 390x900");
      console.log(`Mobile 390x900 .rk-port size: ${Math.round(heroBox.width)}x${Math.round(heroBox.height)}`);
      assert.equal(Math.round(heroBox.width), 350, `Expected mobile .rk-port width 350, got ${heroBox.width}`);
      assert.ok(Math.abs(Math.round(heroBox.height) - 407) <= 2, `Expected mobile .rk-port height ~407, got ${heroBox.height}`);

      await page.locator(".rk-port").screenshot({ path: path.join(OUT_DIR, "void-century-hero-390.png") });
      await ctx.close();
    }

    // 3. Reduced motion check
    {
      const ctx = await browser.newContext({
        viewport: { width: 1440, height: 900 },
        reducedMotion: "reduce",
      });
      const page = await ctx.newPage();
      await page.goto(`${BASE_URL}/preview-season2-lobby?char=emet`, { waitUntil: "domcontentloaded" });
      await page.locator(".rk-vc .rk-port").waitFor({ state: "visible", timeout: 15000 });
      const animState = await page.evaluate(() => {
        const stride = document.querySelector(".vc-horizon-stride");
        const motes = document.querySelector(".vc-motes");
        return {
          strideAnim: stride ? getComputedStyle(stride).animationName : null,
          motesDisplay: motes ? getComputedStyle(motes).display : null,
        };
      });
      assert.equal(animState.strideAnim, "none", `Expected stride animation disabled under reduced-motion, got ${animState.strideAnim}`);
      assert.equal(animState.motesDisplay, "none", `Expected motes hidden under reduced-motion, got ${animState.motesDisplay}`);
      await ctx.close();
    }

    console.log("Void Century Ranked Scenery passed desktop (1200x462), mobile (350x407), searching, & reduced-motion checks!");
  } finally {
    await browser.close();
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
