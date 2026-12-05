// Fresh disposable localhost PostgreSQL only. Verifies ordered one-time grants and rollback/retry.
import assert from "node:assert/strict";
import { randomBytes, randomUUID } from "node:crypto";
import { readFile } from "node:fs/promises";
import { Client } from "pg";
import { execFile } from "node:child_process";
import { promisify } from "node:util";

const execFileAsync = promisify(execFile);

async function main() {
  const url = new URL(process.env.DATABASE_URL ?? "");
  assert.ok(["localhost", "127.0.0.1", "::1"].includes(url.hostname), "Local PostgreSQL only");
  const name = `luffillion_grants_${randomBytes(6).toString("hex")}`;
  const adminUrl = new URL(url); adminUrl.pathname = "/postgres";
  const admin = new Client({ connectionString: adminUrl.toString() }); await admin.connect();
  let created = false, client: Client | undefined;
  try {
    await admin.query(`CREATE DATABASE "${name}"`); created = true; url.pathname = `/${name}`;
    client = new Client({ connectionString: url.toString() }); await client.connect();
    await client.query(await readFile("scripts/supabase-setup.sql", "utf8"));
    const creator = randomUUID(), other = randomUUID();
    await client.query("INSERT INTO captain_accounts (id, username, username_key, password_hash) VALUES ($1,'luffy','luffy','test'),($2,'test','test','test')", [creator, other]);
    await client.query("INSERT INTO ranked_profiles (account_id, wins, best_streak) VALUES ($1, 10, 17)", [creator]);
    process.env.DATABASE_URL = url.toString();
    const { ensureScheduledCharacterGrants } = await import("../src/lib/crew-server");
    const { pool } = await import("../src/db");
    try {
      await client.query('ALTER TABLE coin_backfill_migrations RENAME TO hidden_coin_backfill_migrations');
      const originalError = console.error; console.error = () => undefined;
      try { await ensureScheduledCharacterGrants(); } finally { console.error = originalError; }
      assert.equal((await client.query('SELECT * FROM character_unlocks')).rowCount, 0, 'failed batch must not partially grant');
      await client.query('ALTER TABLE hidden_coin_backfill_migrations RENAME TO coin_backfill_migrations');
      await Promise.all([ensureScheduledCharacterGrants(), ensureScheduledCharacterGrants()]);
      const profile = (await client.query('SELECT points,wins,win_streak,best_streak FROM ranked_profiles WHERE account_id=$1',[creator])).rows[0];
      assert.deepEqual(profile,{points:1886,wins:33,win_streak:11,best_streak:17});
      assert.deepEqual((await client.query('SELECT character_id FROM character_unlocks WHERE account_id=$1 ORDER BY character_id',[creator])).rows.map(r=>r.character_id), ['crocodile','vergo']);
      assert.equal((await client.query("SELECT * FROM reward_chests WHERE source='compensation'")).rowCount, 2);
      await ensureScheduledCharacterGrants();
      assert.equal((await client.query('SELECT wins FROM ranked_profiles WHERE account_id=$1',[creator])).rows[0].wins,33);
      assert.equal((await client.query("SELECT * FROM reward_chests WHERE source='compensation'")).rowCount,2);
      // Fresh workers must not reset the captain's later progress or award the
      // 11 wins again, even if they start at the same time.
      await client.query('UPDATE ranked_profiles SET points=1900,wins=34,win_streak=12 WHERE account_id=$1',[creator]);
      const child = `import { ensureScheduledCharacterGrants } from './src/lib/crew-server'; import { pool } from './src/db'; ensureScheduledCharacterGrants().then(() => pool.end()).catch(e => { console.error(e); process.exitCode = 1; });`;
      await Promise.all([1,2].map(() => execFileAsync('./node_modules/.bin/tsx',['-e',child], { env: process.env, timeout: 30000 })));
      const afterRestart = (await client.query('SELECT points,wins,win_streak,best_streak FROM ranked_profiles WHERE account_id=$1',[creator])).rows[0];
      assert.deepEqual(afterRestart,{points:1900,wins:34,win_streak:12,best_streak:17});
      console.log('Batched grants roll back on failure, retry, retain order, and award only once.');
    } finally { await pool.end(); }
  } finally {
    await client?.end();
    if (created) await admin.query(`DROP DATABASE "${name}"`);
    await admin.end();
  }
}
main().catch(e => { console.error(e); process.exitCode = 1; });
