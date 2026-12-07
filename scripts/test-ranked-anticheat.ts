// Disposable local PostgreSQL + local HTTP server verification for Ranked anti-cheat & creator moderation.
import assert from "node:assert/strict";
import { createHash, randomBytes, randomUUID } from "node:crypto";
import { chromium, request } from "@playwright/test";
import { eq, sql } from "drizzle-orm";
import { db, pool } from "../src/db";
import { accounts, rankedChallenges, rankedMatches, rankedProfiles } from "../src/db/schema";
import { getRankedQuestion } from "../src/lib/ranked-questions";
import { MIN_RANKED_HUMAN_ANSWER_MS, rankedAction, readRankedLobby } from "../src/lib/ranked-server";

async function main() {
  const dbUrl = process.env.DATABASE_URL ?? "postgresql://postgres:postgres@127.0.0.1:5432/app_db";
  assert.ok(["localhost", "127.0.0.1", "::1"].includes(new URL(dbUrl).hostname), "Local DB only");
  const base = process.env.LOCAL_TEST_BASE_URL ?? "http://127.0.0.1:3115";
  assert.ok(["localhost", "127.0.0.1", "::1"].includes(new URL(base).hostname), "Local HTTP server only");

  const a = randomUUID();
  const b = randomUUID();
  const cheater = randomUUID();
  const marker = randomBytes(3).toString("hex");
  let creatorId = "";
  let createdCreator = false;
  const sessionHashes: string[] = [];
  const contexts: Awaited<ReturnType<typeof request.newContext>>[] = [];

  async function makeClient(accountId: string) {
    const token = randomBytes(32).toString("base64url");
    const hash = createHash("sha256").update(token).digest("hex");
    sessionHashes.push(hash);
    await pool.query(
      "INSERT INTO captain_sessions(account_id, token_hash, expires_at) VALUES ($1, $2, now() + interval '1 hour')",
      [accountId, hash],
    );
    const ctx = await request.newContext({
      baseURL: base,
      extraHTTPHeaders: { origin: base, cookie: `luffillion_session=${token}` },
    });
    contexts.push(ctx);
    return { ctx, token };
  }

  try {
    const foundCreator = await pool.query("SELECT id FROM captain_accounts WHERE username_key = 'luffy'");
    if (foundCreator.rowCount) {
      creatorId = foundCreator.rows[0].id;
    } else {
      creatorId = randomUUID();
      createdCreator = true;
      await db.insert(accounts).values({
        id: creatorId,
        username: "luffy",
        usernameKey: "luffy",
        passwordHash: "test-hash",
      });
    }

    await db.insert(accounts).values([
      { id: a, username: `FairA_${marker}`, usernameKey: `faira_${marker}`, passwordHash: "test" },
      { id: b, username: `FairB_${marker}`, usernameKey: `fairb_${marker}`, passwordHash: "test" },
      { id: cheater, username: `Cheat_${marker}`, usernameKey: `cheat_${marker}`, passwordHash: "test", equippedCharacter: "zoro" },
    ]);

    const clientA = await makeClient(a);
    const clientCheater = await makeClient(cheater);
    const clientAdmin = await makeClient(creatorId);

    // 1. Create a match and verify Round 1 `intro` hides `prompt` & `hint` and blocks pre-start guesses.
    await Promise.all([readRankedLobby(a, "", null), readRankedLobby(b, "", null)]);
    await rankedAction(a, { action: "addFriend", targetId: b });
    await rankedAction(a, { action: "friendlyInvite", targetId: b });
    const [invite] = await db.select().from(rankedChallenges).where(eq(rankedChallenges.fromAccountId, a));
    const accepted = await rankedAction(b, { action: "acceptInvite", challengeId: invite.id });
    const matchId = accepted.activeMatch!.id;

    // During intro (`now < startsAt`), prompt and hint MUST be empty strings!
    const introPoll = await clientA.ctx.get(`/api/ranked?match=${matchId}`);
    assert.equal(introPoll.status(), 200);
    const introJson = await introPoll.json();
    assert.equal(introJson.activeMatch.round.phase, "intro");
    assert.equal(introJson.activeMatch.round.prompt, "", "Round 1 intro must redact prompt");
    assert.equal(introJson.activeMatch.round.hint, "", "Round 1 intro must redact hint");

    const [matchRow1] = await db.select().from(rankedMatches).where(eq(rankedMatches.id, matchId));
    const q1 = getRankedQuestion(matchRow1.state.rounds[0].questionId)!;
    const validAnswer1 = q1.tiers.common[0].split("|")[0];

    // Pre-start submission 150ms early (previously allowed by +250ms grace!) must now fail with 409.
    matchRow1.state.rounds[0].startedAt = Date.now() + 180;
    await db.update(rankedMatches).set({ state: matchRow1.state, updatedAt: new Date() }).where(eq(rankedMatches.id, matchId));
    const preFireRes = await clientA.ctx.post("/api/ranked", {
      data: { action: "guess", matchId, guess: validAnswer1 },
    });
    assert.equal(preFireRes.status(), 409, "Pre-start submission must be rejected");

    // Superhuman bot submission 100ms after round start (< 450ms) over HTTP must fail with 409.
    matchRow1.state.rounds[0].startedAt = Date.now() - 100;
    await db.update(rankedMatches).set({ state: matchRow1.state, updatedAt: new Date() }).where(eq(rankedMatches.id, matchId));
    const botSpeedRes = await clientA.ctx.post("/api/ranked", {
      data: { action: "guess", matchId, guess: validAnswer1 },
    });
    assert.equal(botSpeedRes.status(), 409, "Sub-450ms automated HTTP submission must be rejected");

    // Once >= MIN_RANKED_HUMAN_ANSWER_MS has elapsed, prompt/hint are visible and guess succeeds!
    const validStart1 = Date.now() - (MIN_RANKED_HUMAN_ANSWER_MS + 150);
    matchRow1.state.rounds[0].startedAt = validStart1;
    matchRow1.state.rounds[0].endsAt = validStart1 + 20_000;
    matchRow1.state.rounds[0].p1EndsAt = validStart1 + 20_000;
    matchRow1.state.rounds[0].p2EndsAt = validStart1 + 20_000;
    await db.update(rankedMatches).set({ state: matchRow1.state, updatedAt: new Date() }).where(eq(rankedMatches.id, matchId));

    const livePoll = await clientA.ctx.get(`/api/ranked?match=${matchId}`);
    const liveJson = await livePoll.json();
    assert.equal(liveJson.activeMatch.round.phase, "answering");
    assert.equal(liveJson.activeMatch.round.prompt, q1.prompt, "Active round must expose prompt");
    assert.ok(liveJson.activeMatch.round.hint.length > 0, "Active round must expose hint");

    const okGuessA = await clientA.ctx.post("/api/ranked", {
      data: { action: "guess", matchId, guess: validAnswer1 },
    });
    assert.equal(okGuessA.status(), 200, await okGuessA.text());
    assert.equal((await okGuessA.json()).feedback?.kind, "correct");

    // Player B answers -> Round 2 enters `reveal`, which must ALSO redact Round 2's prompt & hint!
    const afterB = await rankedAction(b, { action: "guess", matchId, guess: validAnswer1 });
    assert.equal(afterB.activeMatch?.round?.roundNumber, 2);
    assert.equal(afterB.activeMatch?.round?.phase, "reveal");
    assert.equal(afterB.activeMatch?.round?.prompt, "", "Round 2 reveal must redact next prompt");
    assert.equal(afterB.activeMatch?.round?.hint, "", "Round 2 reveal must redact next hint");

    // 2. Playwright browser check: verify `Ranked.tsx` polls right at `round.startsAt` and reveals Round 2 prompt seamlessly!
    const [matchRow2] = await db.select().from(rankedMatches).where(eq(rankedMatches.id, matchId));
    const q2 = getRankedQuestion(matchRow2.state.rounds[1].questionId)!;

    const browser = await chromium.launch({
      headless: true,
      executablePath: process.env.CHROMIUM_PATH || "/tmp/chromium",
      args: ["--no-sandbox"],
    });
    try {
      const bCtx = await browser.newContext({ viewport: { width: 1280, height: 900 }, reducedMotion: "reduce" });
      await bCtx.addCookies([{ name: "luffillion_session", value: clientA.token, url: base }]);
      const page = await bCtx.newPage();
      const pageErrors: string[] = [];
      page.on("pageerror", (e) => pageErrors.push(e.message));
      const targetStart2 = Date.now() + 1400;
      matchRow2.state.rounds[1].startedAt = targetStart2;
      matchRow2.state.rounds[1].endsAt = targetStart2 + 20_000;
      matchRow2.state.rounds[1].p1EndsAt = targetStart2 + 20_000;
      matchRow2.state.rounds[1].p2EndsAt = targetStart2 + 20_000;
      await db.update(rankedMatches).set({ state: matchRow2.state, updatedAt: new Date() }).where(eq(rankedMatches.id, matchId));
      await page.goto(`${base}/ranked`, { waitUntil: "domcontentloaded" });
      // Wait for Round 2 prompt to appear automatically right after `targetStart2`!
      await page.getByRole("heading", { name: q2.prompt }).waitFor({ timeout: 4000 });
      const revealedDelayMs = Date.now() - targetStart2;
      assert.ok(revealedDelayMs >= -20 && revealedDelayMs < 1200, `Prompt appeared promptly after startsAt (${revealedDelayMs}ms)`);
      assert.deepEqual(pageErrors, []);
      await bCtx.close();
    } finally {
      await browser.close();
    }
    await rankedAction(a, { action: "forfeit", matchId });

    // 3. Cheat Audit telemetry & Creator Ranked Ban / Reset moderation verification.
    await readRankedLobby(cheater, "", null);
    await db
      .update(rankedProfiles)
      .set({ points: 99999, wins: 50, losses: 0, bounty: 5_000_000, winStreak: 50, bestStreak: 50 })
      .where(eq(rankedProfiles.accountId, cheater));
    const { notifyRankedModerationChanged, readMostWanted } = await import("../src/lib/ranked-moderation-server").then(async (m) => ({
      notifyRankedModerationChanged: m.notifyRankedModerationChanged,
      readMostWanted: (await import("../src/lib/ranked-server")).readMostWanted,
    }));
    notifyRankedModerationChanged();

    // Seed historical match with blatant sub-second / 0ms answers + an active match vs player A.
    await rankedAction(cheater, { action: "addFriend", targetId: a });
    await rankedAction(cheater, { action: "friendlyInvite", targetId: a });
    const [cheatInv1] = await db.select().from(rankedChallenges).where(eq(rankedChallenges.fromAccountId, cheater));
    const histLobby = await rankedAction(a, { action: "acceptInvite", challengeId: cheatInv1.id });
    const histMatchId = histLobby.activeMatch!.id;
    const [histMatch] = await db.select().from(rankedMatches).where(eq(rankedMatches.id, histMatchId));
    histMatch.state.mode = "ranked";
    const fakeResponseTimes = [0, 180, 290, 410, 620, 790];
    for (let i = 0; i < fakeResponseTimes.length; i++) {
      const baseTs = Date.now() - (10 - i) * 15_000;
      const qId = histMatch.state.questionIds[i];
      const ans = getRankedQuestion(qId)!.tiers.epic[0].split("|")[0];
      histMatch.state.rounds[i] = {
        questionId: qId,
        startedAt: baseTs,
        endsAt: baseTs + 15_000,
        p1Attempts: 1,
        p2Attempts: 0,
        p1: { answer: ans, tier: "epic", answeredAt: baseTs + fakeResponseTimes[i] },
        p2: null,
        resolvedAt: baseTs + 15_000,
        loser: "p2",
      };
    }
    await db
      .update(rankedMatches)
      .set({ status: "finished", winnerId: cheater, state: histMatch.state, updatedAt: new Date() })
      .where(eq(rankedMatches.id, histMatchId));

    // Verify Cheater currently appears on leaderboard & Most Wanted before ban.
    const preBanLobby = await readRankedLobby(a, "", null);
    assert.ok(preBanLobby.leaderboard.some((e) => e.accountId === cheater), "Cheater initially on leaderboard");
    assert.equal((await readMostWanted())?.accountId, cheater, "Cheater initially Most Wanted");

    // Inspect Cheater via creator endpoint.
    const inspectRes = await clientAdmin.ctx.get(`/api/analytics/players?id=${cheater}`);
    assert.equal(inspectRes.status(), 200);
    const inspected = (await inspectRes.json()).player;
    assert.equal(inspected.rankedAudit.verdict, "flagged");
    assert.equal(inspected.rankedAudit.answeredRounds, 6);
    assert.equal(inspected.rankedAudit.zeroMsCount, 1);
    assert.equal(inspected.rankedAudit.under500MsCount, 4);
    assert.equal(inspected.rankedAudit.under1000MsCount, 6);
    assert.equal(inspected.rankedAudit.under1000Pct, 100);
    assert.equal(inspected.rankedAudit.fastestMs, 0);
    assert.equal(inspected.rankedAudit.fastestRounds[0]?.opponentUsername, `FairA_${marker}`);
    assert.equal(inspected.rankedTelemetry.pvp.matches, 1);
    assert.equal(inspected.rankedTelemetry.pvp.wins, 1);
    assert.equal(inspected.rankedTelemetry.opponents[0]?.opponentUsername, `FairA_${marker}`);
    assert.equal(inspected.rankedTelemetry.opponents[0]?.wins, 1);
    assert.equal(inspected.rankedTelemetry.matchHistory[0]?.opponentUsername, `FairA_${marker}`);
    assert.equal(inspected.rankedTelemetry.matchHistory[0]?.rounds.length, 6);
    assert.ok(inspected.friends.some((f: { username: string }) => f.username === `FairA_${marker}`));
    assert.ok(inspected.challenges.some((c: { otherUsername: string }) => c.otherUsername === `FairA_${marker}`));

    // Non-admin cannot moderate!
    const unauthMod = await clientA.ctx.post("/api/analytics/players", {
      data: { targetId: cheater, action: "banRanked", reason: "nope" },
    });
    assert.equal(unauthMod.status(), 403);

    // Start a second active match between cheater and A so we verify banning auto-forfeits it!
    await rankedAction(cheater, { action: "friendlyInvite", targetId: a });
    const [cheatInv2] = (await db.select().from(rankedChallenges).where(eq(rankedChallenges.fromAccountId, cheater))).filter(
      (c) => c.status === "pending",
    );
    const liveCheatLobby = await rankedAction(a, { action: "acceptInvite", challengeId: cheatInv2.id });
    const liveCheatMatchId = liveCheatLobby.activeMatch!.id;

    // Admin executes BAN + WIPE with the funny pop-up message!
    const funnyMsg = "You thought I wouldn't notice? 😂";
    const banRes = await clientAdmin.ctx.post("/api/analytics/players", {
      data: { targetId: cheater, action: "banAndResetRanked", reason: funnyMsg },
    });
    assert.equal(banRes.status(), 200, await banRes.text());
    const afterBanPlayer = (await banRes.json()).player;
    assert.equal(afterBanPlayer.rankedAudit.ban.banned, true);
    assert.equal(afterBanPlayer.rankedAudit.ban.reason, funnyMsg);
    assert.equal(afterBanPlayer.ranked.points, 0);
    assert.equal(afterBanPlayer.ranked.wins, 0);
    assert.equal(afterBanPlayer.ranked.bounty, 0);

    // Active match was forfeited in favor of player A!
    const [forfeitedMatch] = await db.select().from(rankedMatches).where(eq(rankedMatches.id, liveCheatMatchId));
    assert.equal(forfeitedMatch.status, "finished");
    assert.equal(forfeitedMatch.winnerId, a);

    // Verify GET /api/ranked/bans returns equipped characterIds for all banned cheaters (including Cheat_<marker>'s "zoro") with NO usernames exposed!
    const bansApiRes = await clientA.ctx.get("/api/ranked/bans");
    assert.equal(bansApiRes.status(), 200);
    const bansApiJson = (await bansApiRes.json()) as { bans: Array<Record<string, unknown>> };
    assert.ok(bansApiJson.bans.length >= 6, `Expected >= 6 jailed entries, got ${bansApiJson.bans.length}`);
    for (const entry of bansApiJson.bans) {
      assert.equal("username" in entry, false, "/api/ranked/bans must not expose player usernames");
      assert.equal(typeof entry.characterId, "string");
    }
    assert.equal(
      bansApiJson.bans.some((x) => x.characterId === "zoro"),
      true,
      "Expected banned Cheat_<marker>'s equipped character ('zoro') in /api/ranked/bans",
    );

    // Verify Playwright browser shows the full-screen Banned Pop-Up modal to the banned cheater,
    // AND verify the Hammer button (`data-ranked-menu="bans"`) shows all banned players!
    const modalBrowser = await chromium.launch({
      headless: true,
      executablePath: process.env.CHROMIUM_PATH || "/tmp/chromium",
      args: ["--no-sandbox"],
    });
    try {
      const cheatCtx = await modalBrowser.newContext({ viewport: { width: 1280, height: 900 }, reducedMotion: "reduce" });
      await cheatCtx.addCookies([{ name: "luffillion_session", value: clientCheater.token, url: base }]);
      const cheatPage = await cheatCtx.newPage();
      await cheatPage.goto(`${base}/ranked`, { waitUntil: "domcontentloaded" });
      const dialog = cheatPage.getByRole("alertdialog");
      await dialog.waitFor({ timeout: 5000 });
      const dialogText = await dialog.innerText();
      assert.match(dialogText, /YOU'RE BANNED FROM RANKED/);
      assert.ok(dialogText.includes(funnyMsg), `Modal must show "${funnyMsg}", got: ${dialogText}`);
      await cheatPage.getByRole("button", { name: "Close ban notice" }).click();
      assert.equal(await dialog.count(), 0, "Clicking GOT IT closes the ban modal");
      await cheatCtx.close();

      // Verify seeded cheater account (`falcon`) automatically gets banned, wiped, and shown the caught-cheating popup on /ranked!
      let createdFalconId: string | null = null;
      const existingFalcon = await pool.query("SELECT id FROM captain_accounts WHERE username_key = 'falcon'");
      const falconId: string = existingFalcon.rowCount ? existingFalcon.rows[0].id : randomUUID();
      if (!existingFalcon.rowCount) {
        createdFalconId = falconId;
        await db.insert(accounts).values({
          id: falconId,
          username: "falcon",
          usernameKey: "falcon",
          passwordHash: "test",
        });
        await db.insert(rankedProfiles).values({
          accountId: falconId,
          points: 2500,
          wins: 40,
          bounty: 400000,
        }).onConflictDoNothing();
      }
      try {
        const clientFalcon = await makeClient(falconId);
        const falconCtx = await modalBrowser.newContext({ viewport: { width: 1280, height: 900 }, reducedMotion: "reduce" });
        await falconCtx.addCookies([{ name: "luffillion_session", value: clientFalcon.token, url: base }]);
        const falconPage = await falconCtx.newPage();
        await falconPage.goto(`${base}/ranked`, { waitUntil: "domcontentloaded" });
        const falconDialog = falconPage.getByRole("alertdialog");
        await falconDialog.waitFor({ timeout: 5000 });
        await falconPage.screenshot({ path: "/tmp/ranked-falcon-ban-popup.png" });
        const falconText = await falconDialog.innerText();
        assert.match(falconText, /YOU'RE BANNED FROM RANKED/);
        assert.match(falconText, /Did you really think I wouldn't notice\? :\)/);
        const [falconProf] = await db.select().from(rankedProfiles).where(eq(rankedProfiles.accountId, falconId));
        if (falconProf) {
          assert.equal(falconProf.points, 0, "Seeded cheater RP wiped to 0");
          assert.equal(falconProf.bounty, 0, "Seeded cheater bounty wiped to 0");
        }
        await falconCtx.close();
      } finally {
        if (createdFalconId) {
          await db.execute(sql`DELETE FROM captain_accounts WHERE id = ${createdFalconId}::uuid`);
        }
      }

      const fairCtx = await modalBrowser.newContext({ viewport: { width: 1280, height: 900 }, reducedMotion: "reduce" });
      await fairCtx.addCookies([{ name: "luffillion_session", value: clientA.token, url: base }]);
      const fairPage = await fairCtx.newPage();
      await fairPage.goto(`${base}/ranked`, { waitUntil: "domcontentloaded" });
      await fairPage.waitForTimeout(400);
      assert.equal(await fairPage.getByRole("alertdialog").count(), 0, "Unbanned player never sees ban modal");

      // Click the Hammer button (`data-ranked-menu="bans"`) in the Ranked menu bar and verify Impel Down Level 6 shows jailed characters with NO usernames!
      const hammerBtn = fairPage.locator('[data-ranked-menu="bans"]');
      await hammerBtn.waitFor({ timeout: 5000 });
      await fairPage.screenshot({ path: "/tmp/ranked-menu-hammer.png" });
      await hammerBtn.click();
      const bannedPanel = fairPage.locator('[data-banned-panel="true"]');
      await bannedPanel.waitFor({ timeout: 5000 });
      await fairPage.waitForFunction(
        () => document.querySelectorAll("[data-jailed-character]").length >= 6,
        undefined,
        { timeout: 5000 },
      );
      await fairPage.screenshot({ path: "/tmp/ranked-banned-modal.png" });
      assert.ok(
        (await bannedPanel.locator('[data-jailed-character="zoro"]').count()) >= 1,
        "Hammer modal must display banned player's equipped character ('zoro') behind bars",
      );
      const panelText = (await bannedPanel.innerText()).toLowerCase();
      assert.match(panelText, /impel down/i);
      for (const hiddenName of ["falcon", "luffythemarine", "jhongaint_beatsgoku", "brownbeard", `cheat_${marker}`]) {
        assert.equal(panelText.includes(hiddenName), false, `Impel Down Level 6 must not display username ${hiddenName}`);
      }
      await fairCtx.close();
    } finally {
      await modalBrowser.close();
    }

    // Banned cheater is blocked from queueing and removed from leaderboard!
    const blockedQueue = await clientCheater.ctx.post("/api/ranked", { data: { action: "queue" } });
    assert.equal(blockedQueue.status(), 403);
    const postBanHttpRes = await clientA.ctx.get("/api/ranked");
    assert.equal(postBanHttpRes.status(), 200);
    const postBanHttp = await postBanHttpRes.json();
    assert.equal(postBanHttp.leaderboard.some((e: { accountId: string }) => e.accountId === cheater), false, "Banned cheater removed from HTTP leaderboard");
    notifyRankedModerationChanged();
    const postBanLobby = await readRankedLobby(a, "", null);
    assert.equal(postBanLobby.leaderboard.some((e) => e.accountId === cheater), false, "Banned cheater removed from leaderboard");
    assert.notEqual((await readMostWanted())?.accountId, cheater, "Banned cheater removed from Most Wanted");

    // Admin can unban cleanly.
    const unbanRes = await clientAdmin.ctx.post("/api/analytics/players", {
      data: { targetId: cheater, action: "unbanRanked" },
    });
    assert.equal(unbanRes.status(), 200);
    assert.equal((await unbanRes.json()).player.rankedAudit.ban.banned, false);

    console.log("Ranked anti-cheat (pre-round redaction, pre-fire block, 450ms floor, browser startsAt sync) and creator moderation passed.");
  } finally {
    for (const c of contexts) await c.dispose();
    if (sessionHashes.length) {
      await pool.query("DELETE FROM captain_sessions WHERE token_hash = ANY($1::varchar[])", [sessionHashes]);
    }
    const toDelete = createdCreator ? [a, b, cheater, creatorId] : [a, b, cheater];
    await db.execute(sql`DELETE FROM captain_accounts WHERE id IN (${sql.join(toDelete.map((id) => sql`${id}::uuid`), sql`, `)})`);
    await pool.end();
  }
}

main().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
