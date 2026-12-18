/* Season Two Victory Cinematics — Live RankedBattle Playwright Verification & Frame Capture */
const assert = require("node:assert/strict");
const fs = require("node:fs");
const { chromium } = require("@playwright/test");

async function scrubTo(page, timeMs) {
  await page.evaluate((ms) => {
    for (const anim of document.getAnimations({ subtree: true })) {
      anim.pause();
      anim.currentTime = ms;
    }
  }, timeMs);
  await page.waitForTimeout(35);
}

(async () => {
  fs.mkdirSync("docs/season2-reference/finishers", { recursive: true });
  const browser = await chromium.launch({
    executablePath: process.env.CHROMIUM_PATH || "/tmp/chromium",
    args: ["--no-sandbox"],
  });

  const baseUrl = process.env.SEASON2_FINISHER_URL || "http://127.0.0.1:3001/preview-season2-finishers";

  try {
    // 1. Verify persistent 1.30x Beast Luffy sizing BEFORE (active), DURING, and AFTER on left & right slots
    for (const winner of ["left", "right"]) {
      for (const mode of ["active", "finisher"]) {
        const page = await browser.newPage({ viewport: { width: 1440, height: 900 }, reducedMotion: "no-preference" });
        const errors = [], apis = [];
        page.on("pageerror", (e) => errors.push(e.message));
        page.on("request", (req) => {
          const u = new URL(req.url());
          if (u.origin === new URL(page.url()).origin && u.pathname.startsWith("/api/")) apis.push(u.pathname);
        });
        await page.goto(`${baseUrl}?finisher=beast-storm-wrath&winner=${winner}&mode=${mode}`, {
          waitUntil: "domcontentloaded",
        });
        await page.locator('.rk-battle svg[data-portrait="beast-luffy"]').waitFor();
        if (mode === "finisher") await scrubTo(page, 9500);

        const widths = await page.evaluate(() => {
          const beast = document.querySelector('.rk-battle .rk-body svg[data-portrait="beast-luffy"]');
          const foe = document.querySelector('.rk-battle .rk-body svg[data-portrait="saint-saturn"]');
          return {
            beastCssW: parseFloat(getComputedStyle(beast).width),
            foeCssW: parseFloat(getComputedStyle(foe).width),
          };
        });
        const ratio = widths.beastCssW / widths.foeCssW;
        assert.ok(
          Math.abs(ratio - 1.3) < 0.02,
          `Expected Beast Luffy CSS width ratio ~1.30x (${winner}/${mode}), got ${ratio.toFixed(3)} (${widths.beastCssW} vs ${widths.foeCssW})`,
        );
        assert.equal(errors.length, 0);
        assert.equal(apis.length, 0);
        await page.close();
      }
    }

    // 2. Scrub intermediate timeline beats & verify multi-pose rig frames, opponent dissolution, and banner delay
    const timelines = [
      {
        id: "emet-haki-knot",
        attr: "data-emet-frame",
        victimSel: ".pose-emet-victim",
        dissolvedAt: 8200,
        bannerReadyAt: 10250,
        samples: [
          { ms: 2000, pose: "chest-unlatch", tag: "01-unlatch" },
          { ms: 5000, pose: "two-hand-grip", tag: "02-grip" },
          { ms: 6000, pose: "pull-taut", tag: "03-taut" },
          { ms: 6900, pose: "knot-unleash", tag: "04-unleash" },
          { ms: 9400, pose: "aftermath-stand", tag: "05-aftermath" },
        ],
      },
      {
        id: "beast-storm-wrath",
        attr: "data-beast-frame",
        victimSel: ".pose-beast-victim",
        dissolvedAt: 8500,
        bannerReadyAt: 10750,
        samples: [
          { ms: 800, pose: "storm-crouch", tag: "01-crouch" },
          { ms: 2250, pose: "bolt-catch", tag: "02-bolt1-catch" },
          { ms: 3120, pose: "bolt-release", tag: "03-bolt1-shock" },
          { ms: 6800, pose: "titan-spear-hoist", tag: "04-great-lance" },
          { ms: 7950, pose: "titan-spear-hurl", tag: "05-lance-strike" },
          { ms: 9600, pose: "hero-landing", tag: "06-landing" },
        ],
      },
      {
        id: "nika-bonfire-dance",
        attr: "data-nika-frame",
        victimSel: ".pose-nika-victim",
        dissolvedAt: 4600,
        bannerReadyAt: 10450,
        samples: [
          { ms: 700, pose: "rush", tag: "01-rush" },
          { ms: 2200, pose: "lift-spin", tag: "02-spin-hoist" },
          { ms: 3100, pose: "toss-release", tag: "03-arc-toss" },
          { ms: 3650, pose: "dance-arms-up", tag: "04-bonfire-plunge" },
          { ms: 4500, pose: "dance-kick-l", tag: "05-dance-beat-l" },
          { ms: 5500, pose: "dance-kick-r", tag: "06-dance-beat-r" },
        ],
      },
    ];

    for (const spec of timelines) {
      for (const width of [1440, 390]) {
        for (const winner of ["left", "right"]) {
          const page = await browser.newPage({ viewport: { width, height: 900 }, reducedMotion: "no-preference" });
          const errors = [], apis = [];
          page.on("pageerror", (e) => errors.push(e.message));
          page.on("request", (req) => {
            const u = new URL(req.url());
            if (u.origin === new URL(page.url()).origin && u.pathname.startsWith("/api/")) apis.push(u.pathname);
          });
          await page.goto(`${baseUrl}?finisher=${spec.id}&winner=${winner}`, { waitUntil: "domcontentloaded" });
          await page.locator(".rk-stage.has-s2-finisher").waitFor();

          for (const sample of spec.samples) {
            await scrubTo(page, sample.ms);
            const activeOpacity = await page.evaluate(
              ([attr, pose]) => {
                const el = document.querySelector(`[${attr}="${pose}"]`);
                return el ? parseFloat(getComputedStyle(el).opacity) : -1;
              },
              [spec.attr, sample.pose],
            );
            assert.equal(
              activeOpacity,
              1,
              `${spec.id} (${width}px, winner=${winner}) at ${sample.ms}ms expected ${sample.pose} opacity=1, got ${activeOpacity}`,
            );

            // Banner must NOT prematurely cover the 8-12s cinematic!
            if (sample.ms < 9000) {
              const bannerOpacity = await page.evaluate(() => {
                const b = document.querySelector(".rk-result-banner");
                return b ? parseFloat(getComputedStyle(b).opacity) : -1;
              });
              assert.equal(
                bannerOpacity,
                0,
                `${spec.id} banner appeared prematurely (${bannerOpacity}) at ${sample.ms}ms`,
              );
            }

            if (winner === "left" && (width === 1440 || sample.tag.includes("04"))) {
              await page
                .locator(".rk-stage")
                .screenshot({ path: `docs/season2-reference/finishers/${spec.id}-${width}-${sample.tag}.png` });
            }
          }

          // Verify opponent dissolved into ash/sparks after climax
          await scrubTo(page, spec.dissolvedAt);
          const victimOpacity = await page.evaluate((sel) => {
            const v = document.querySelector(sel);
            return v ? parseFloat(getComputedStyle(v).opacity) : -1;
          }, spec.victimSel);
          assert.equal(
            victimOpacity,
            0,
            `${spec.id} (${width}px, winner=${winner}) victim should be dissolved (opacity 0) at ${spec.dissolvedAt}ms, got ${victimOpacity}`,
          );

          // Verify result banner appears cleanly once the cinematic completes
          await scrubTo(page, spec.bannerReadyAt);
          const finalBannerOpacity = await page.evaluate(() => {
            const b = document.querySelector(".rk-result-banner");
            return b ? parseFloat(getComputedStyle(b).opacity) : -1;
          });
          assert.equal(
            finalBannerOpacity,
            1,
            `${spec.id} (${width}px, winner=${winner}) result banner should be visible at ${spec.bannerReadyAt}ms, got ${finalBannerOpacity}`,
          );

          assert.equal(errors.length, 0, `Page errors on ${spec.id}: ${errors.join("; ")}`);
          assert.equal(apis.length, 0, `Unexpected API calls on ${spec.id}: ${apis.join(", ")}`);
          await page.close();
        }
      }

      // 3. Verify prefers-reduced-motion: reduce (strobe-free, shake-free, immediate banner & clean end state)
      const rmPage = await browser.newPage({ viewport: { width: 1440, height: 900 }, reducedMotion: "reduce" });
      await rmPage.goto(`${baseUrl}?finisher=${spec.id}&winner=left`, { waitUntil: "domcontentloaded" });
      await rmPage.locator(".rk-stage.has-s2-finisher").waitFor();
      await rmPage.waitForTimeout(80);
      const rmCheck = await rmPage.evaluate(() => {
        const inner = document.querySelector(".rk-stage-inner");
        const banner = document.querySelector(".rk-result-banner");
        return {
          stageTransform: inner ? getComputedStyle(inner).transform : "",
          bannerOpacity: banner ? parseFloat(getComputedStyle(banner).opacity) : 0,
        };
      });
      assert.equal(rmCheck.stageTransform, "none", `${spec.id} reduced-motion must have zero camera shake`);
      assert.equal(rmCheck.bannerOpacity, 1, `${spec.id} reduced-motion banner should show without 10s wait`);
      await rmPage
        .locator(".rk-stage")
        .screenshot({ path: `docs/season2-reference/finishers/${spec.id}-reduced-motion.png` });
      await rmPage.close();
    }

    console.log("All 3 Season Two 8–12s Victory Cinematics passed desktop/mobile, left/right, & reduced-motion checks!");
  } finally {
    await browser.close();
  }
})();
