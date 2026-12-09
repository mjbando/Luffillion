import { eq, sql } from "drizzle-orm";
import { db } from "@/db";
import { accounts } from "@/db/schema";
import {
  clearCachedSessionsForAccount,
  hashPassword,
  RequestProblem,
  verifyPassword,
} from "./account-server";
import type { Captain } from "./voyage";
import {
  ADMIN_CODE_TTL_MS,
  createRecoverySaltHex,
  generateAdminRecoveryCode,
  generatePersonalRecoveryKey,
  hashRecoverySecret,
  parseRecoveryCredential,
  verifyRecoverySecret,
} from "./account-recovery-crypto";

export * from "./account-recovery-crypto";

type Tx = Parameters<Parameters<typeof db.transaction>[0]>[0];
type Executor = Tx | typeof db;

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const USERNAME_RE = /^[a-zA-Z0-9][a-zA-Z0-9_-]{2,23}$/;
const INVALID_RECOVERY_MESSAGE =
  "That username or recovery code isn't valid, or the reset code has expired.";

interface RecoverySchemaState {
  ready: boolean;
  inFlight: Promise<void> | null;
}

const gRecovery = globalThis as unknown as { __luffillionRecoverySchema?: RecoverySchemaState };
const schemaState: RecoverySchemaState =
  gRecovery.__luffillionRecoverySchema ??
  (gRecovery.__luffillionRecoverySchema = { ready: false, inFlight: null });

export interface CaptainRecoveryStatus {
  hasRecoveryKey: boolean;
  keyHint: string | null;
  updatedAt: string | null;
}

export interface IssuedPersonalRecoveryKey {
  recoveryKey: string;
  keyHint: string;
  updatedAt: string;
}

export interface AdminRecoveryInspect {
  hasPersonalKey: boolean;
  personalKeyHint: string | null;
  personalKeyUpdatedAt: Date | null;
  activeAdminCodeHint: string | null;
  activeAdminCodeExpiresAt: Date | null;
}

export interface IssuedAdminRecoveryCode {
  code: string;
  codeHint: string;
  expiresAt: string;
}

async function runEnsureRecoveryTables(run: Executor): Promise<void> {
  const check = await run.execute<{ has_keys: boolean; has_codes: boolean }>(sql`
    SELECT
      to_regclass('public.captain_recovery_keys') IS NOT NULL AS has_keys,
      to_regclass('public.captain_recovery_codes') IS NOT NULL AS has_codes
  `);
  const row = check.rows[0];
  if (!row?.has_keys) {
    await run.execute(sql`
      CREATE TABLE IF NOT EXISTS captain_recovery_keys (
        account_id uuid PRIMARY KEY REFERENCES captain_accounts(id) ON DELETE CASCADE,
        key_salt varchar(64) NOT NULL,
        key_hash varchar(64) NOT NULL,
        key_hint text NOT NULL,
        created_at timestamptz NOT NULL DEFAULT now(),
        updated_at timestamptz NOT NULL DEFAULT now()
      )
    `);
  }
  if (!row?.has_codes) {
    await run.execute(sql`
      CREATE TABLE IF NOT EXISTS captain_recovery_codes (
        account_id uuid PRIMARY KEY REFERENCES captain_accounts(id) ON DELETE CASCADE,
        code_salt varchar(64) NOT NULL,
        code_hash varchar(64) NOT NULL,
        code_hint text NOT NULL,
        issued_by uuid REFERENCES captain_accounts(id) ON DELETE SET NULL,
        expires_at timestamptz NOT NULL,
        created_at timestamptz NOT NULL DEFAULT now()
      )
    `);
  }
}

export async function ensureRecoveryTables(): Promise<void> {
  if (schemaState.ready) return;
  if (!schemaState.inFlight) {
    schemaState.inFlight = runEnsureRecoveryTables(db)
      .then(() => {
        schemaState.ready = true;
      })
      .finally(() => {
        schemaState.inFlight = null;
      });
  }
  await schemaState.inFlight;
}

async function upsertPersonalKeyOnExecutor(
  run: Executor,
  accountId: string,
): Promise<IssuedPersonalRecoveryKey> {
  const { formatted, body, hint } = generatePersonalRecoveryKey();
  const salt = createRecoverySaltHex();
  const hash = hashRecoverySecret("personal", accountId, salt, body);

  const res = await run.execute<{ updated_at: Date | string }>(sql`
    INSERT INTO captain_recovery_keys (account_id, key_salt, key_hash, key_hint, created_at, updated_at)
    VALUES (${accountId}::uuid, ${salt}, ${hash}, ${hint}, now(), now())
    ON CONFLICT (account_id) DO UPDATE SET
      key_salt = EXCLUDED.key_salt,
      key_hash = EXCLUDED.key_hash,
      key_hint = EXCLUDED.key_hint,
      updated_at = now()
    RETURNING updated_at
  `);
  const rawUpdated = res.rows[0]?.updated_at;
  const updatedAt =
    rawUpdated instanceof Date
      ? rawUpdated.toISOString()
      : typeof rawUpdated === "string"
        ? new Date(rawUpdated).toISOString()
        : new Date().toISOString();

  return { recoveryKey: formatted, keyHint: hint, updatedAt };
}

export async function issuePersonalRecoveryKey(accountId: string): Promise<IssuedPersonalRecoveryKey> {
  if (!UUID_RE.test(accountId)) throw new RequestProblem(400, "Invalid account ID.");
  await ensureRecoveryTables();
  return upsertPersonalKeyOnExecutor(db, accountId);
}

export async function getCaptainRecoveryStatus(accountId: string): Promise<CaptainRecoveryStatus> {
  if (!UUID_RE.test(accountId)) {
    return { hasRecoveryKey: false, keyHint: null, updatedAt: null };
  }
  const check = await db.execute<{ present: boolean }>(
    sql`SELECT to_regclass('public.captain_recovery_keys') IS NOT NULL AS present`,
  );
  if (!check.rows[0]?.present) {
    return { hasRecoveryKey: false, keyHint: null, updatedAt: null };
  }
  const res = await db.execute<{ key_hint: string; updated_at: Date | string }>(sql`
    SELECT key_hint, updated_at
    FROM captain_recovery_keys
    WHERE account_id = ${accountId}::uuid
    LIMIT 1
  `);
  const row = res.rows[0];
  if (!row) {
    return { hasRecoveryKey: false, keyHint: null, updatedAt: null };
  }
  const updatedAt =
    row.updated_at instanceof Date
      ? row.updated_at.toISOString()
      : new Date(row.updated_at).toISOString();
  return { hasRecoveryKey: true, keyHint: row.key_hint, updatedAt };
}

export async function getAdminRecoveryInspect(accountId: string): Promise<AdminRecoveryInspect> {
  const empty: AdminRecoveryInspect = {
    hasPersonalKey: false,
    personalKeyHint: null,
    personalKeyUpdatedAt: null,
    activeAdminCodeHint: null,
    activeAdminCodeExpiresAt: null,
  };
  if (!UUID_RE.test(accountId)) return empty;

  const check = await db.execute<{ has_keys: boolean; has_codes: boolean }>(sql`
    SELECT
      to_regclass('public.captain_recovery_keys') IS NOT NULL AS has_keys,
      to_regclass('public.captain_recovery_codes') IS NOT NULL AS has_codes
  `);
  const tables = check.rows[0];
  if (!tables) return empty;

  const [keyRes, codeRes] = await Promise.all([
    tables.has_keys
      ? db.execute<{ key_hint: string; updated_at: Date | string }>(sql`
          SELECT key_hint, updated_at
          FROM captain_recovery_keys
          WHERE account_id = ${accountId}::uuid
          LIMIT 1
        `)
      : Promise.resolve({ rows: [] as Array<{ key_hint: string; updated_at: Date | string }> }),
    tables.has_codes
      ? db.execute<{ code_hint: string; expires_at: Date | string }>(sql`
          SELECT code_hint, expires_at
          FROM captain_recovery_codes
          WHERE account_id = ${accountId}::uuid
            AND expires_at > now()
          LIMIT 1
        `)
      : Promise.resolve({ rows: [] as Array<{ code_hint: string; expires_at: Date | string }> }),
  ]);

  const keyRow = keyRes.rows[0];
  const codeRow = codeRes.rows[0];

  return {
    hasPersonalKey: Boolean(keyRow),
    personalKeyHint: keyRow?.key_hint ?? null,
    personalKeyUpdatedAt: keyRow
      ? keyRow.updated_at instanceof Date
        ? keyRow.updated_at
        : new Date(keyRow.updated_at)
      : null,
    activeAdminCodeHint: codeRow?.code_hint ?? null,
    activeAdminCodeExpiresAt: codeRow
      ? codeRow.expires_at instanceof Date
        ? codeRow.expires_at
        : new Date(codeRow.expires_at)
      : null,
  };
}

export async function issueAdminRecoveryCode(
  issuerAccountId: string,
  targetAccountId: string,
): Promise<IssuedAdminRecoveryCode> {
  if (!UUID_RE.test(targetAccountId)) {
    throw new RequestProblem(400, "Invalid player ID.");
  }
  const [target] = await db
    .select({ id: accounts.id, usernameKey: accounts.usernameKey })
    .from(accounts)
    .where(eq(accounts.id, targetAccountId))
    .limit(1);
  if (!target || target.usernameKey.startsWith("~")) {
    throw new RequestProblem(404, "Player not found.");
  }

  await ensureRecoveryTables();

  const { formatted, body, hint } = generateAdminRecoveryCode();
  const salt = createRecoverySaltHex();
  const hash = hashRecoverySecret("admin", target.id, salt, body);
  const expiresAt = new Date(Date.now() + ADMIN_CODE_TTL_MS);

  await db.execute(sql`
    INSERT INTO captain_recovery_codes (account_id, code_salt, code_hash, code_hint, issued_by, expires_at, created_at)
    VALUES (${target.id}::uuid, ${salt}, ${hash}, ${hint}, ${issuerAccountId}::uuid, ${expiresAt.toISOString()}::timestamptz, now())
    ON CONFLICT (account_id) DO UPDATE SET
      code_salt = EXCLUDED.code_salt,
      code_hash = EXCLUDED.code_hash,
      code_hint = EXCLUDED.code_hint,
      issued_by = EXCLUDED.issued_by,
      expires_at = EXCLUDED.expires_at,
      created_at = now()
  `);

  return { code: formatted, codeHint: hint, expiresAt: expiresAt.toISOString() };
}

export async function revokeAdminRecoveryCode(targetAccountId: string): Promise<void> {
  if (!UUID_RE.test(targetAccountId)) {
    throw new RequestProblem(400, "Invalid player ID.");
  }
  const check = await db.execute<{ present: boolean }>(
    sql`SELECT to_regclass('public.captain_recovery_codes') IS NOT NULL AS present`,
  );
  if (!check.rows[0]?.present) return;
  await db.execute(sql`
    DELETE FROM captain_recovery_codes
    WHERE account_id = ${targetAccountId}::uuid
  `);
}

export async function recoverAccountWithCode(
  username: string,
  rawCode: string,
  newPassword: string,
): Promise<{ captain: Captain; recoveryKey: string; keyHint: string }> {
  const trimmedUsername = username.trim();
  if (!USERNAME_RE.test(trimmedUsername)) {
    throw new RequestProblem(
      400,
      "Use 3–24 letters, numbers, underscores or dashes. Start with a letter or number.",
    );
  }
  if (typeof newPassword !== "string" || newPassword.length < 12 || newPassword.length > 128) {
    throw new RequestProblem(400, "Use a new password or passphrase of 12–128 characters.");
  }
  if (typeof rawCode !== "string" || !rawCode.trim() || rawCode.length > 128) {
    throw new RequestProblem(400, "Enter your Captain's Recovery Key or one-time reset code.");
  }

  const parsed = parseRecoveryCredential(rawCode);
  // Always run scrypt outside the DB transaction so (1) response timing never leaks
  // whether a username exists, and (2) Postgres pooler slots aren't held during CPU KDF.
  const nextPasswordHash = await hashPassword(newPassword);

  await ensureRecoveryTables();

  const usernameKey = trimmedUsername.toLowerCase();
  const [found] = await db
    .select({ id: accounts.id, username: accounts.username, usernameKey: accounts.usernameKey })
    .from(accounts)
    .where(eq(accounts.usernameKey, usernameKey))
    .limit(1);

  if (!found || found.usernameKey.startsWith("~") || !parsed) {
    throw new RequestProblem(401, INVALID_RECOVERY_MESSAGE);
  }

  const outcome = await db.transaction(async (tx) => {
    // Serialize concurrent recovery attempts on the same account.
    await tx.execute(sql`
      SELECT id FROM captain_accounts WHERE id = ${found.id}::uuid FOR UPDATE
    `);

    let valid = false;
    if (parsed.kind === "personal") {
      const keyRes = await tx.execute<{ key_salt: string; key_hash: string }>(sql`
        SELECT key_salt, key_hash
        FROM captain_recovery_keys
        WHERE account_id = ${found.id}::uuid
        FOR UPDATE
      `);
      const row = keyRes.rows[0];
      if (row) {
        valid = verifyRecoverySecret("personal", found.id, row.key_salt, parsed.body, row.key_hash);
      }
    } else {
      const codeRes = await tx.execute<{ code_salt: string; code_hash: string }>(sql`
        SELECT code_salt, code_hash
        FROM captain_recovery_codes
        WHERE account_id = ${found.id}::uuid
          AND expires_at > now()
        FOR UPDATE
      `);
      const row = codeRes.rows[0];
      if (row) {
        valid = verifyRecoverySecret("admin", found.id, row.code_salt, parsed.body, row.code_hash);
      }
    }

    if (!valid) {
      throw new RequestProblem(401, INVALID_RECOVERY_MESSAGE);
    }

    await tx.execute(sql`
      UPDATE captain_accounts
      SET password_hash = ${nextPasswordHash}
      WHERE id = ${found.id}::uuid
    `);

    // Consume any one-time admin code and rotate the personal recovery key so
    // used credentials cannot be replayed and the captain leaves with a fresh key.
    await tx.execute(sql`
      DELETE FROM captain_recovery_codes
      WHERE account_id = ${found.id}::uuid
    `);
    const nextPersonalKey = await upsertPersonalKeyOnExecutor(tx, found.id);

    // Revoke all existing sessions for this account.
    await tx.execute(sql`
      DELETE FROM captain_sessions
      WHERE account_id = ${found.id}::uuid
    `);

    return {
      captain: { id: found.id, username: found.username },
      recoveryKey: nextPersonalKey.recoveryKey,
      keyHint: nextPersonalKey.keyHint,
    };
  });

  clearCachedSessionsForAccount(found.id);
  return outcome;
}

export async function changeCaptainPassword(
  accountId: string,
  currentPassword: string,
  newPassword: string,
): Promise<void> {
  if (!UUID_RE.test(accountId)) throw new RequestProblem(400, "Invalid account ID.");
  if (typeof currentPassword !== "string" || !currentPassword.length || currentPassword.length > 128) {
    throw new RequestProblem(400, "Enter your current password.");
  }
  if (typeof newPassword !== "string" || newPassword.length < 12 || newPassword.length > 128) {
    throw new RequestProblem(400, "Use a new password or passphrase of 12–128 characters.");
  }

  const [found] = await db
    .select({ id: accounts.id, hash: accounts.passwordHash })
    .from(accounts)
    .where(eq(accounts.id, accountId))
    .limit(1);

  if (!(await verifyPassword(currentPassword, found?.hash)) || !found) {
    throw new RequestProblem(401, "Your current password is incorrect.");
  }

  const nextHash = await hashPassword(newPassword);
  await db.transaction(async (tx) => {
    await tx.execute(sql`
      UPDATE captain_accounts
      SET password_hash = ${nextHash}
      WHERE id = ${accountId}::uuid
    `);
    await tx.execute(sql`
      DELETE FROM captain_sessions
      WHERE account_id = ${accountId}::uuid
    `);
  });

  clearCachedSessionsForAccount(accountId);
}
