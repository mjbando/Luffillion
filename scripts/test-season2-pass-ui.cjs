const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const { chromium } = require("playwright");

const BASE_URL = process.env.BASE_URL || "http://127.0.0.1:3001";
const OUT_DIR = path.join(process.cwd(), "docs/season2-reference/pass");

(async () => {
  fs.mkdirSync(OUT_DIR, { recursive: true });
  const browser = await chromium.launch({
    executablePath: process.env.CHROMIUM_PATH || "/tmp/chromium",
    args: ["--no-sandbox", "--disable-setuid-sandbox"],
  });

  try {
    // 1. Desktop 1440×900 — Free Track Lv 11 (Veiled Showcase, matching s1-original-pass-1440.png)
    {
      const ctx = await browser.newContext({
        viewport: { width: 1440, height: 900 },
        reducedMotion: "reduce",
      });
      await ctx.addInitScript(() => {
        sessionStorage.setItem("luffillion-ranked-season-1-out-now", "1");
      });
      const page = await ctx.newPage();
      const pageErrors = [];
      page.on("pageerror", (e) => pageErrors.push(e.message));

      await page.goto(`${BASE_URL}/preview-season2-lobby?char=luffy&premium=0&xp=2200`, {
        waitUntil: "domcontentloaded",
      });
      const strip = page.locator("section.bp-logbook.bp-season-2");
      await strip.waitFor({ state: "visible", timeout: 20_000 });

      const text = await strip.innerText();
      assert.match(text, /SEASON 02 BATTLE PASS · ENDS JAN 20/);
      assert.match(text, /THE VOID CENTURY/);
      assert.match(text, /THE PRIMAL STORM/);
      assert.match(text, /FREE LV 30 · MYTHIC/);
      assert.match(text, /\?\?\? · Free Finale/);
      assert.match(text, /Bonfire Dance/);
      assert.match(text, /Wrath of the Storm/);
      assert.match(text, /BUY · \$2\.99/);

      const zuneshaMarkerCount = await strip.locator(".bp-zunesha-mark").count();
      assert.equal(zuneshaMarkerCount, 1, "Current tier should show ZuneshaMarker");

      const overflow = await page.evaluate(
        () => document.documentElement.scrollWidth > window.innerWidth,
      );
      assert.equal(overflow, false, "No horizontal page overflow at 1440×900");
      assert.deepEqual(pageErrors, []);

      await strip.scrollIntoViewIfNeeded();
      await strip.screenshot({ path: path.join(OUT_DIR, "void-century-pass-1440-veiled.png") });
      await ctx.close();
    }

    // 2. Desktop 1440×900 — Season Pass Owned Lv 30 (Revealed + Interactive Claim & Equip)
    {
      const ctx = await browser.newContext({
        viewport: { width: 1440, height: 900 },
        reducedMotion: "no-preference",
      });
      await ctx.addInitScript(() => {
        sessionStorage.setItem("luffillion-ranked-season-1-out-now", "1");
      });
      const page = await ctx.newPage();
      const pageErrors = [];
      page.on("pageerror", (e) => pageErrors.push(e.message));

      await page.goto(
        `${BASE_URL}/preview-season2-lobby?premium=1&xp=12000&char=beast-luffy`,
        { waitUntil: "domcontentloaded" },
      );
      const strip = page.locator("section.bp-logbook.bp-season-2");
      await strip.waitFor({ state: "visible", timeout: 20_000 });

      const text = await strip.innerText();
      assert.match(text, /SEASON PASS OWNED/);
      assert.match(text, /BEAST LUFFY/);
      assert.match(text, /Sun God Nika/);
      assert.match(text, /Emet/);

      // Verify exact Season 2 slot labels across the 30-level track
      const expectedSlots = [
        ["paid:2", "2× Double XP"],
        ["paid:12", "Zunesha"],
        ["paid:18", "Joy Boy's Haki Knot"],
        ["paid:23", "Emet"],
        ["paid:24", "Bonfire Dance"],
        ["free:25", "Legendary Chest"],
        ["paid:27", "Wrath of the Storm"],
        ["free:30", "Sun God Nika"],
        ["paid:30", "Beast Luffy"],
      ];
      for (const [slotKey, expectedTitle] of expectedSlots) {
        const title = await strip
          .locator(`[data-bp-slot="${slotKey}"] .bp-hslot-title`)
          .innerText();
        assert.equal(title.trim(), expectedTitle, `Slot ${slotKey} should be ${expectedTitle}`);
      }

      await strip.scrollIntoViewIfNeeded();
      await strip.screenshot({
        path: path.join(OUT_DIR, "void-century-pass-1440-unlocked-lv30.png"),
      });

      // Scroll horizontal track to Tiers 12–18 (Zunesha + Joy Boy's Haki Knot)
      const scroller = strip.getByTestId("bp-horizontal-scroller");
      await scroller.evaluate((el) => {
        const lv12 = el.querySelector('[data-bp-level="12"]');
        if (lv12) el.scrollLeft = lv12.offsetLeft - 64;
      });
      await page.waitForTimeout(150);
      await strip.screenshot({
        path: path.join(OUT_DIR, "void-century-pass-1440-mid-track.png"),
      });

      // Scroll horizontal track right to Tiers 23–30 and capture finale tiers!
      await scroller.evaluate((el) => {
        el.scrollLeft = el.scrollWidth;
      });
      await page.waitForTimeout(150);
      await strip.screenshot({
        path: path.join(OUT_DIR, "void-century-pass-1440-tier30-track.png"),
      });

      // Test interactive CLAIM ALL + character-bound finisher quick-equip!
      const claimAllBtn = strip.getByRole("button", { name: /CLAIM ALL/ });
      await claimAllBtn.click();
      await strip.getByRole("button", { name: "ALL CLAIMED" }).waitFor({ timeout: 5_000 });

      // Since equipped character is beast-luffy:
      // - paid:18 (emet-haki-knot) should say NEEDS EMET
      // - paid:24 (nika-bonfire-dance) should say NEEDS SUN GOD NIKA
      // - paid:27 (beast-storm-wrath) should say EQUIP ▸ and become EQUIPPED when clicked!
      const emetFinisherTag = await strip
        .locator('[data-bp-slot="paid:18"] .bp-hslot-tag')
        .innerText();
      assert.equal(emetFinisherTag.trim(), "NEEDS EMET");

      const nikaFinisherTag = await strip
        .locator('[data-bp-slot="paid:24"] .bp-hslot-tag')
        .innerText();
      assert.equal(nikaFinisherTag.trim(), "NEEDS SUN GOD NIKA");

      const beastFinisherBtn = strip.locator('[data-bp-slot="paid:27"]');
      const beforeTag = await beastFinisherBtn.locator(".bp-hslot-tag").innerText();
      assert.equal(beforeTag.trim(), "EQUIP ▸");
      await beastFinisherBtn.click();
      await page.waitForFunction(
        () =>
          document
            .querySelector('[data-bp-slot="paid:27"] .bp-hslot-tag')
            ?.textContent?.trim() === "EQUIPPED",
      );

      assert.deepEqual(pageErrors, []);
      await ctx.close();
    }

    // 3. Mobile 390×900 — Veiled & Unlocked captures + zero overflow
    for (const mode of [
      { qs: "char=luffy&premium=0&xp=2200", file: "void-century-pass-390-veiled.png" },
      { qs: "premium=1&xp=12000&char=beast-luffy", file: "void-century-pass-390-unlocked.png" },
    ]) {
      const ctx = await browser.newContext({
        viewport: { width: 390, height: 900 },
        reducedMotion: "reduce",
      });
      await ctx.addInitScript(() => {
        sessionStorage.setItem("luffillion-ranked-season-1-out-now", "1");
      });
      const page = await ctx.newPage();
      const pageErrors = [];
      page.on("pageerror", (e) => pageErrors.push(e.message));

      await page.goto(`${BASE_URL}/preview-season2-lobby?${mode.qs}`, {
        waitUntil: "domcontentloaded",
      });
      const strip = page.locator("section.bp-logbook.bp-season-2");
      await strip.waitFor({ state: "visible", timeout: 20_000 });

      const overflow = await page.evaluate(
        () => document.documentElement.scrollWidth > window.innerWidth,
      );
      assert.equal(overflow, false, `No horizontal page overflow at 390×900 (${mode.qs})`);
      assert.deepEqual(pageErrors, []);

      // Hide sticky top nav during isolated pass element capture so top header isn't occluded
      await page.addStyleTag({ content: "header, nav { position: static !important; }" });
      await strip.scrollIntoViewIfNeeded();
      await strip.screenshot({ path: path.join(OUT_DIR, mode.file) });
      await ctx.close();
    }

    console.log(
      "Season 2 Battle Pass UI verified at 1440×900 & 390×900 (veiled, Tier 30 unlocked, claim_all, character-bound quick-equip, reduced-motion, zero overflow).",
    );
  } finally {
    await browser.close();
  }
})().catch((err) => {
  console.error(err);
  process.exitCode = 1;
});
