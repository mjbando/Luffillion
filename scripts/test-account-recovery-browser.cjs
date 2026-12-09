// Full-stack E2E test on local disposable PostgreSQL (app_db) + real Next.js server + Chromium.
// Follows scripts/test-player-lookup.cjs & scripts/test-local-api-integration.ts cleanup conventions.
const assert = require('node:assert/strict');
const { spawn } = require('node:child_process');
const { randomBytes, randomUUID, createHash } = require('node:crypto');
const { Pool } = require('pg');
const { chromium, request } = require('playwright');

const port = 8300 + Math.floor(Math.random() * 500);
const base = `http://127.0.0.1:${port}`;
const dbUrl = process.env.DATABASE_URL || 'postgresql://postgres:postgres@127.0.0.1:5432/app_db';

async function waitForServer(url, timeoutMs = 20000) {
  const start = Date.now();
  while (Date.now() - start < timeoutMs) {
    try {
      const res = await fetch(`${url}/api/health`);
      if (res.status < 500) return;
    } catch {
      // booting
    }
    await new Promise((r) => setTimeout(r, 250));
  }
  throw new Error(`Timed out waiting for ${url}`);
}

(async () => {
  assert.ok(['127.0.0.1', 'localhost', '::1'].includes(new URL(dbUrl).hostname), 'Local PostgreSQL only');
  const pool = new Pool({ connectionString: dbUrl });

  let creatorId;
  let madeCreator = false;
  let createdPlayerId = null;
  const creatorToken = randomBytes(32).toString('base64url');
  const creatorTokenHash = createHash('sha256').update(creatorToken).digest('hex');
  const playerName = `Zoro_${randomBytes(3).toString('hex')}`;

  let server;
  let browser;

  try {
    const foundCreator = await pool.query("SELECT id FROM captain_accounts WHERE username_key = 'luffy'");
    if (foundCreator.rowCount) {
      creatorId = foundCreator.rows[0].id;
    } else {
      creatorId = randomUUID();
      madeCreator = true;
      await pool.query(
        "INSERT INTO captain_accounts (id, username, username_key, password_hash) VALUES ($1, 'luffy', 'luffy', 'creator-hash')",
        [creatorId],
      );
    }
    await pool.query(
      "INSERT INTO captain_sessions (token_hash, account_id, expires_at) VALUES ($1, $2, now() + interval '1 hour')",
      [creatorTokenHash, creatorId],
    );

    server = spawn('./node_modules/.bin/next', ['start', '-H', '127.0.0.1', '-p', String(port)], {
      env: {
        ...process.env,
        DATABASE_URL: dbUrl,
      },
      detached: true,
      stdio: 'ignore',
    });

    await waitForServer(base);

    browser = await chromium.launch({
      executablePath: process.env.CHROMIUM_PATH || '/tmp/chromium',
      args: ['--no-sandbox'],
    });

    // =========================================================================
    // PART 1: Register -> Save Personal Recovery Key -> Sign out -> Forgot password? -> Recover!
    // =========================================================================
    const playerCtx = await browser.newContext({
      viewport: { width: 390, height: 900 },
      reducedMotion: 'reduce',
    });
    await playerCtx.addInitScript(() => sessionStorage.setItem('luffillion-ranked-season-1-out-now', '1'));
    const page = await playerCtx.newPage();
    const pageErrors = [];
    page.on('pageerror', (e) => pageErrors.push(e.message));

    const initialPw = 'three-sword-style-1080';
    const secondPw = 'king-of-hell-passphrase';
    const thirdPw = 'ashura-blades-drawn-99';

    await page.goto(base, { waitUntil: 'domcontentloaded' });
    await page.locator('.captain-entry').filter({ visible: true }).click({ timeout: 15000 });
    await page.getByRole('heading', { name: "Captain's Log" }).waitFor();

    // Create account
    await page.getByRole('button', { name: 'Create account' }).click();
    await page.getByLabel('USERNAME').fill(playerName);
    await page.getByLabel('PASSWORD', { exact: true }).fill(initialPw);
    await page.getByLabel('CONFIRM PASSWORD').fill(initialPw);
    await page.getByRole('button', { name: 'CREATE MY ACCOUNT ▸' }).click();

    // Personal Recovery Key banner appears!
    const saveRegion = page.getByRole('region', { name: "Save your Captain's Recovery Key" });
    await saveRegion.waitFor({ timeout: 10000 });
    const firstKeyText = (await saveRegion.locator('.font-mono').innerText()).trim();
    assert.match(firstKeyText, /^LUFFY-[A-HJ-NP-Z2-9]{4}-[A-HJ-NP-Z2-9]{4}-[A-HJ-NP-Z2-9]{4}-[A-HJ-NP-Z2-9]{4}$/);

    const acctRes = await pool.query('SELECT id FROM captain_accounts WHERE username_key = $1', [
      playerName.toLowerCase(),
    ]);
    assert.equal(acctRes.rowCount, 1);
    createdPlayerId = acctRes.rows[0].id;

    // Verify plaintext key is NOT stored in DB (only salted hash + hint)
    const dbKeyRow = await pool.query(
      'SELECT key_salt, key_hash, key_hint FROM captain_recovery_keys WHERE account_id = $1',
      [createdPlayerId],
    );
    assert.equal(dbKeyRow.rowCount, 1);
    assert.ok(!JSON.stringify(dbKeyRow.rows[0]).includes(firstKeyText.slice(6)));
    assert.equal(dbKeyRow.rows[0].key_hint, `LUFFY-••••-••••-••••-${firstKeyText.slice(-4)}`);

    await page.getByRole('button', { name: "I've saved it" }).click();
    await page.getByRole('button', { name: 'Sign out' }).click();
    await page.locator('dialog').waitFor({ state: 'detached', timeout: 10000 }).catch(() => {});

    // Re-open Captain's Log -> Forgot password? -> Recover using firstKeyText (in lowercase with spaces!)
    await page.locator('.captain-entry').filter({ visible: true }).click({ timeout: 10000 });
    await page.getByLabel('USERNAME').fill(playerName);
    await page.getByRole('button', { name: 'Forgot password?' }).click();
    await page.getByLabel('RECOVERY KEY OR RESET CODE').fill(firstKeyText.toLowerCase().replace(/-/g, ' '));
    await page.getByLabel('NEW PASSWORD', { exact: true }).fill(secondPw);
    await page.getByLabel('CONFIRM NEW PASSWORD').fill(secondPw);
    await page.getByRole('button', { name: 'RESET PASSWORD & SIGN IN ▸' }).click();

    // Rotated Recovery Key is shown immediately
    await saveRegion.waitFor({ timeout: 10000 });
    const rotatedKeyAfterRecover = (await saveRegion.locator('.font-mono').innerText()).trim();
    assert.match(rotatedKeyAfterRecover, /^LUFFY-[A-HJ-NP-Z2-9]{4}-[A-HJ-NP-Z2-9]{4}-[A-HJ-NP-Z2-9]{4}-[A-HJ-NP-Z2-9]{4}$/);
    assert.notEqual(rotatedKeyAfterRecover, firstKeyText, 'Recovery key must rotate after use');
    await page.getByRole('button', { name: "I've saved it" }).click();

    // Verify old key & old password both fail over HTTP API
    const apiGuest = await request.newContext({ baseURL: base, extraHTTPHeaders: { origin: base } });
    const oldLoginRes = await apiGuest.post('/api/account', {
      data: { action: 'login', username: playerName, password: initialPw },
    });
    assert.equal(oldLoginRes.status(), 401, 'Old password must no longer work');

    const replayKeyRes = await apiGuest.post('/api/account/recovery', {
      data: {
        action: 'recover',
        username: playerName,
        recoveryCode: firstKeyText,
        newPassword: 'another-valid-passphrase-123',
      },
    });
    assert.equal(replayKeyRes.status(), 401, 'Used personal recovery key must not be replayable');

    // Signed-in Captain's Log: Change Password
    await page.getByText('ACCOUNT RECOVERY & PASSWORD').click();
    await page.getByText('KEY ACTIVE').waitFor();
    await page.getByRole('button', { name: 'CHANGE PASSWORD' }).click();
    await page.getByLabel('CURRENT PASSWORD').fill(secondPw);
    await page.getByLabel('NEW PASSWORD', { exact: true }).fill(thirdPw);
    await page.getByLabel('CONFIRM NEW PASSWORD').fill(thirdPw);
    await page.getByRole('button', { name: 'UPDATE PASSWORD ▸' }).click();
    await page.getByText('Your password has been updated.').waitFor();

    await page.getByRole('button', { name: 'Sign out' }).click();
    assert.deepEqual(pageErrors, []);
    await playerCtx.close();

    // =========================================================================
    // PART 2: Creator `luffy` issues a 24h 1-Time Reset Code in Player Lookup -> Player recovers!
    // =========================================================================
    const adminCtx = await browser.newContext({
      viewport: { width: 1440, height: 900 },
      reducedMotion: 'reduce',
    });
    await adminCtx.addCookies([{ name: 'luffillion_session', value: creatorToken, url: base }]);
    await adminCtx.addInitScript(() => sessionStorage.setItem('luffillion-ranked-season-1-out-now', '1'));
    const adminPage = await adminCtx.newPage();
    const adminErrors = [];
    adminPage.on('pageerror', (e) => adminErrors.push(e.message));

    await adminPage.goto(base, { waitUntil: 'domcontentloaded' });
    await adminPage.getByTitle('Creator Match Stats & Analytics').filter({ visible: true }).click({ timeout: 15000 });
    await adminPage.getByRole('tab', { name: 'PLAYER LOOKUP' }).click();
    await adminPage.getByLabel('Search captain username').fill(playerName);
    await adminPage.getByRole('button', { name: 'SEARCH', exact: true }).click();
    await adminPage.getByRole('button', { name: playerName, exact: true }).click();

    await adminPage.getByText('ACCOUNT RECOVERY · FORGOT PASSWORD SUPPORT').waitFor();
    await adminPage.getByRole('button', { name: 'GENERATE 1-TIME RESET CODE (24H)' }).click();

    const adminCodeEl = adminPage.locator('code').filter({ hasText: /^RESET-/ });
    await adminCodeEl.waitFor({ timeout: 10000 });
    const oneTimeAdminCode = (await adminCodeEl.innerText()).trim();
    assert.match(oneTimeAdminCode, /^RESET-[A-HJ-NP-Z2-9]{4}-[A-HJ-NP-Z2-9]{4}-[A-HJ-NP-Z2-9]{4}$/);

    // Non-admin cannot access /api/analytics/players
    assert.equal((await apiGuest.get(`/api/analytics/players?q=${playerName}`)).status(), 403);
    assert.equal(
      (await apiGuest.post('/api/analytics/players', {
        data: { targetId: createdPlayerId, action: 'issueRecoveryCode' },
      })).status(),
      403,
    );

    // Player recovers via the creator-issued 1-time reset code
    const fourthPw = 'recovered-by-admin-code-999';
    const adminRecoverRes = await apiGuest.post('/api/account/recovery', {
      data: {
        action: 'recover',
        username: playerName,
        recoveryCode: oneTimeAdminCode,
        newPassword: fourthPw,
      },
    });
    assert.equal(adminRecoverRes.status(), 200, await adminRecoverRes.text());
    const recoveredBody = await adminRecoverRes.json();
    assert.equal(recoveredBody.captain.username, playerName);
    assert.match(recoveredBody.recoveryKey, /^LUFFY-/);

    // Replaying the same 1-time admin reset code a second time MUST fail with 401!
    const apiGuest2 = await request.newContext({ baseURL: base, extraHTTPHeaders: { origin: base } });
    const replayAdminRes = await apiGuest2.post('/api/account/recovery', {
      data: {
        action: 'recover',
        username: playerName,
        recoveryCode: oneTimeAdminCode,
        newPassword: 'yet-another-passphrase-456',
      },
    });
    assert.equal(replayAdminRes.status(), 401, '1-time admin reset code must be single-use');

    // Login with fourthPw succeeds!
    const finalLoginRes = await apiGuest2.post('/api/account', {
      data: { action: 'login', username: playerName, password: fourthPw },
    });
    assert.equal(finalLoginRes.status(), 200);

    await apiGuest.dispose();
    await apiGuest2.dispose();
    assert.deepEqual(adminErrors, []);
    await adminCtx.close();

    console.log(
      'PASS: Full-stack PostgreSQL + Next.js + Chromium E2E verified (signup recovery key, self-serve recovery + rotation, password change, creator 1-time reset code, single-use enforcement, and authorization).',
    );
  } finally {
    if (browser) await browser.close();
    if (server?.pid) {
      try { process.kill(-server.pid, 'SIGTERM'); } catch {}
    }
    await pool.query('DELETE FROM captain_sessions WHERE token_hash = $1', [creatorTokenHash]).catch(() => {});
    if (createdPlayerId) {
      await pool.query('DELETE FROM captain_accounts WHERE id = $1', [createdPlayerId]).catch(() => {});
    } else {
      await pool.query('DELETE FROM captain_accounts WHERE username_key = $1', [playerName.toLowerCase()]).catch(() => {});
    }
    if (madeCreator && creatorId) {
      await pool.query('DELETE FROM captain_accounts WHERE id = $1', [creatorId]).catch(() => {});
    }
    await pool.end().catch(() => {});
  }
})().catch((err) => {
  console.error(err);
  process.exitCode = 1;
});
