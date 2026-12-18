// Browser regression test verifying Season 1 ("Curse of Davy Jones") remains 100% untouched
// when NEXT_PUBLIC_SEASON_TWO is unset.
const assert = require("node:assert/strict");
const { chromium } = require("playwright");

const BASE_URL = process.env.BASE_URL || "http://127.0.0.1:3114";

const MOCK_NOW = Date.parse("2026-12-18T18:00:00.000Z");

const MOCK_RANKED_RESPONSE = {
  captain: {
    id: "acc-s1-smoke",
    username: "StrawHatLuffy",
    title: "Supernova",
    bounty: 300_000_000,
    berries: 1250,
    characterId: "luffy",
    ownedCharacters: ["luffy", "zoro", "koleniko", "maccus", "davy-jones"],
  },
  profile: {
    accountId: "acc-s1-smoke",
    username: "StrawHatLuffy",
    title: "Supernova",
    bounty: 300_000_000,
    rankPoints: 1850,
    rankTier: "commander",
    rankName: "Commander",
    wins: 19,
    losses: 6,
    draws: 0,
    winStreak: 3,
    characterId: "luffy",
    hp: 100,
    maxHp: 100,
    cosmetics: {
      nameColor: "default",
      frame: "default",
      banner: "default",
      victory: "default",
      death: "default",
      character: "luffy",
    },
  },
  inQueue: false,
  onlineCount: 18,
  friends: [],
  searchResult: null,
  friendlyInvites: [],
  activeMatch: null,
  recentMatches: [],
  leaderboard: [
    {
      rank: 1,
      accountId: "acc-s1-1",
      username: "DavyCaptain",
      title: "Pirate King",
      bounty: 1_500_000_000,
      rankPoints: 3420,
      rankTier: "immortal",
      rankName: "Immortal",
      wins: 64,
      losses: 9,
      draws: 0,
      winStreak: 8,
      characterId: "davy-jones",
      isYou: false,
    },
  ],
  serverNow: MOCK_NOW,
};

const MOCK_S1_PASS_STATE = {
  signedIn: true,
  season: 1,
  title: "Curse of Davy Jones",
  priceUsd: "2.99",
  headStartLevels: 0,
  premium: false,
  premiumUnlockedAt: null,
  progress: {
    totalXp: 4800,
    xpLevel: 18,
    captainLevel: 18,
    passLevel: 18,
    currentLevelXp: 241,
    nextLevelXp: 455,
    progressPct: 52,
  },
  hintTokens: 2,
  doubleXpTokens: 1,
  doubleXpUntil: null,
  doubleXpActive: false,
  doubleRpTokens: 0,
  doubleRpUntil: null,
  doubleRpActive: false,
  streakProtectors: 1,
  claimedFree: [1, 3],
  claimedPaid: [],
  claimableCount: 2,
  ownedCosmetics: {
    name_color: ["default"],
    frame: ["default"],
    banner: ["default"],
    victory: ["default"],
    death_anim: ["default"],
  },
  equipped: {
    nameColor: "default",
    frame: "default",
    banner: "default",
    victory: "default",
    death: "default",
    character: "luffy",
  },
  ownsDavyJones: false,
  ownsMaccus: false,
  ownsZunesha: false,
  ownsEmet: false,
  ownsBeastLuffy: false,
  ownsNika: false,
  xpBreakdown: { ranked_win: 3200, daily: 1600 },
  paypalConfigured: true,
  creator: false,
};

(async () => {
  const browser = await chromium.launch({
    headless: true,
    executablePath: process.env.CHROMIUM_PATH || "/tmp/chromium",
    args: ["--no-sandbox"],
  });

  try {
    const context = await browser.newContext({ viewport: { width: 1440, height: 900 } });
    const page = await context.newPage();
    const pageErrors = [];
    page.on("pageerror", (e) => pageErrors.push(e.message));

    await page.route("**/api/account/achievements**", async (route) => {
      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({ achievements: [] }),
      });
    });
    await page.route("**/api/presence**", async (route) => {
      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({ ok: true }),
      });
    });
    await page.route("**/api/ranked**", async (route) => {
      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify(MOCK_RANKED_RESPONSE),
      });
    });
    await page.route("**/api/ranked/colosseum**", async (route) => {
      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({ status: "unavailable", startsAt: null, endsAt: null, entries: [], creator: false }),
      });
    });
    await page.route("**/api/battle-pass**", async (route) => {
      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify(MOCK_S1_PASS_STATE),
      });
    });
    await page.route("**/api/voyage**", async (route) => {
      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({ captain: MOCK_RANKED_RESPONSE.captain, progress: null }),
      });
    });

    // 1. Season 2 preview route must return 404 when SEASON2_ART_PREVIEW is unset
    const previewRes = await page.goto(`${BASE_URL}/preview-season2-lobby`, { waitUntil: "domcontentloaded" });
    assert.equal(previewRes.status(), 404, "/preview-season2-lobby must 404 when SEASON2_ART_PREVIEW is unset");

    // 2. Visit /ranked in Season 1 default mode
    await page.goto(`${BASE_URL}/ranked`, { waitUntil: "domcontentloaded" });
    await page.locator(".rk-dj .rk-port").waitFor({ state: "visible", timeout: 15000 });
    assert.equal(await page.locator(".rk-vc").count(), 0, "VoidCentury (.rk-vc) must NOT render when SEASON_TWO_LIVE is false");
    assert.equal(await page.locator(".vc-sunwheel").count(), 0, ".vc-sunwheel must NOT render when SEASON_TWO_LIVE is false");
    assert.equal(await page.locator(".dj-maelstrom").count(), 1, ".dj-maelstrom must render when SEASON_TWO_LIVE is false");

    const desktopBox = await page.locator(".rk-dj .rk-port").boundingBox();
    assert.equal(Math.round(desktopBox.width), 1200, "Desktop .rk-dj .rk-port width must be 1200px");
    assert.equal(Math.round(desktopBox.height), 462, "Desktop .rk-dj .rk-port height must be 462px");

    const lobbyText = await page.locator(".rk-lobby").innerText();
    assert.match(lobbyText, /SEASON 1/i, "Ranked Lobby must display SEASON 1 when flag is off");
    assert.match(lobbyText, /cursed captains online/i, "Ranked Lobby must display cursed captains online when flag is off");
    assert.doesNotMatch(lobbyText, /awakened captains online/i, "Ranked Lobby must NOT display awakened captains online when flag is off");

    // 3. Verify embedded BattlePassPanel renders Season 1 ("Curse of Davy Jones") with zero Season 2 leaks
    await page.locator("section.bp-logbook").waitFor({ state: "visible", timeout: 10000 });
    assert.equal(await page.locator(".bp-season-2").count(), 0, ".bp-season-2 must NOT be present in Season 1 mode");
    assert.equal(await page.locator('[data-testid="vc-pass-showcase"]').count(), 0, "VoidCenturyPassArt must NOT render in Season 1 mode");

    const modalText = await page.locator("section.bp-logbook").innerText();
    assert.match(modalText, /SEASON 01 BATTLE PASS/i);
    assert.match(modalText, /CURSE OF DAVY JONES/i);
    assert.match(modalText, /THE CURSED CAPTAIN/i);
    assert.match(modalText, /Koleniko/i);
    assert.match(modalText, /Cursed Doubloon/i);
    assert.match(modalText, /Abyssal Locker/i);
    assert.match(modalText, /TIER 23 · LEGENDARY[\s\S]*\?\?\? · Pass Exclusive/i);
    assert.match(modalText, /Summon the Kraken/i);
    assert.doesNotMatch(modalText, /THE VOID CENTURY|DRUMS OF LIBERATION|Zunesha|Beast Luffy|Emet's Haki Knot|Nika's Bonfire Dance|Storm-God Wrath/i);

    // 4. Check mobile 390x900 .rk-dj .rk-port dimensions
    await page.setViewportSize({ width: 390, height: 900 });
    await page.waitForTimeout(150);
    const mobileBox = await page.locator(".rk-dj .rk-port").boundingBox();
    assert.equal(Math.round(mobileBox.width), 350, "Mobile .rk-dj .rk-port width must be 350px");
    assert.equal(Math.round(mobileBox.height), 407, "Mobile .rk-dj .rk-port height must be 407px");

    assert.equal(pageErrors.length, 0, `Unexpected page errors: ${pageErrors.join("; ")}`);
    console.log("Season 1 flag-off isolation verified: .rk-dj (1200x462 / 350x407), Season 01 Curse of Davy Jones Pass, zero S2 leaks, /preview-season2-lobby 404.");
  } finally {
    await browser.close();
  }
})();
