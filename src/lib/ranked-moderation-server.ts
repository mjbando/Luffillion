import { and, eq, or, sql } from "drizzle-orm";
import { DEFAULT_CHARACTER, isCharacterId, type CharacterId } from "@/data/playable-characters";
import { currentCharacterId } from "@/data/roster";
import { db } from "@/db";
import { accounts, rankedAnswerStreaks, rankedChallenges, rankedProfiles } from "@/db/schema";
import { RequestProblem } from "./account-server";
import { UPDATE_LIVE } from "./release";

type Tx = Parameters<Parameters<typeof db.transaction>[0]>[0];
type Executor = Tx | typeof db;

export interface RankedBanInfo {
  banned: boolean;
  reason: string | null;
  bannedAt: Date | null;
}

export interface PublicBannedPlayer {
  characterId: CharacterId;
  bannedAt: string | null;
}

export const BROWNBEARD_BAN_MESSAGE = "You thought I wouldn't notice? 😂";
export const CHEATER_CAUGHT_MESSAGE = "Caught you cheating. Did you really think I wouldn't notice? :)";
export const DEFAULT_BAN_POPUP_MESSAGE = CHEATER_CAUGHT_MESSAGE;

interface SeededCheaterSpec {
  displayUsername: string;
  keys: readonly string[];
  reason: string;
}

/** Canonical roster of caught cheaters permanently banned from Ranked. */
export const SEEDED_CHEATER_BANS: readonly SeededCheaterSpec[] = [
  { displayUsername: "Jhongaint_beatsgoku", keys: ["jhongaint_beatsgoku", "jhongiant_beatsgoku"], reason: CHEATER_CAUGHT_MESSAGE },
  { displayUsername: "pocko", keys: ["pocko"], reason: CHEATER_CAUGHT_MESSAGE },
  { displayUsername: "luffythemarine", keys: ["luffythemarine"], reason: CHEATER_CAUGHT_MESSAGE },
  { displayUsername: "falcon", keys: ["falcon"], reason: CHEATER_CAUGHT_MESSAGE },
  { displayUsername: "Brownbeard", keys: ["brownbeard"], reason: BROWNBEARD_BAN_MESSAGE },
];

const ALL_SEEDED_KEYS = SEEDED_CHEATER_BANS.flatMap((s) => s.keys);
const SEED_REASON_BY_KEY = new Map<string, string>(
  SEEDED_CHEATER_BANS.flatMap((s) => s.keys.map((k) => [k, s.reason] as const)),
);

const BAN_CACHE_TTL_MS = 30_000;
const BROWNBEARD_BAN_MIGRATION_KEY = "ranked-ban-brownbeard-funny-v1";
const WAVE2_CHEATERS_BAN_MIGRATION_KEY = "ranked-ban-cheaters-wave2-v1";
const UNBAN_SEED_PREFIX = "unban-seed:";

interface ModerationGlobalState {
  schemaReady: boolean;
  schemaInFlight: Promise<void> | null;
  seededSynced?: boolean;
  banLoadInFlight?: Promise<Map<string, { reason: string; bannedAt: Date }>> | null;
  cachedBans: { map: Map<string, { reason: string; bannedAt: Date }>; expiresAt: number } | null;
  moderationVersion: number;
  changeListeners: Array<() => void>;
}

const g = globalThis as unknown as { __luffillionRankedModeration?: ModerationGlobalState };
const modState: ModerationGlobalState =
  g.__luffillionRankedModeration ??
  (g.__luffillionRankedModeration = {
    schemaReady: false,
    schemaInFlight: null,
    seededSynced: false,
    banLoadInFlight: null,
    cachedBans: null,
    moderationVersion: 1,
    changeListeners: [],
  });

export function onRankedModerationChange(listener: () => void): void {
  modState.changeListeners.push(listener);
}

export function getRankedModerationVersion(): number {
  return modState.moderationVersion;
}

export function notifyRankedModerationChanged(): void {
  modState.cachedBans = null;
  modState.moderationVersion++;
  for (const fn of modState.changeListeners) {
    try {
      fn();
    } catch {
      // ignore listener errors
    }
  }
}

async function wipeCaptainRankedState(run: Executor, accountId: string): Promise<void> {
  await run
    .update(rankedProfiles)
    .set({
      points: 0,
      wins: 0,
      losses: 0,
      draws: 0,
      winStreak: 0,
      bestStreak: 0,
      showdownStreak: 0,
      bounty: 0,
      queuedAt: null,
      updatedAt: new Date(),
    })
    .where(eq(rankedProfiles.accountId, accountId));
  await run
    .update(rankedAnswerStreaks)
    .set({ currentStreak: 0 })
    .where(eq(rankedAnswerStreaks.accountId, accountId));
  await run
    .update(rankedChallenges)
    .set({ status: "cancelled" })
    .where(
      and(
        eq(rankedChallenges.status, "pending"),
        or(eq(rankedChallenges.fromAccountId, accountId), eq(rankedChallenges.toAccountId, accountId)),
      ),
    );
  for (const table of ["colosseum_wins", "corrida_bouts", "corrida_scores", "corrida_captains"] as const) {
    const there = await run.execute<{ present: boolean }>(sql`SELECT to_regclass(${`public.${table}`}) IS NOT NULL AS present`);
    if (there.rows[0]?.present) await run.execute(sql`DELETE FROM ${sql.identifier(table)} WHERE account_id = ${accountId}::uuid`);
  }
}

/** Ensures any DB account matching SEEDED_CHEATER_BANS (that hasn't been explicitly unbanned by creator) is banned & wiped. */
async function syncSeededCheaterAccounts(run: Executor): Promise<void> {
  const keySql = sql.join(ALL_SEEDED_KEYS.map((k) => sql`${k}`), sql`, `);
  const unbanKeysSql = sql.join(ALL_SEEDED_KEYS.map((k) => sql`${`${UNBAN_SEED_PREFIX}${k}`}`), sql`, `);

  const [candidatesRes, unbannedRes] = await Promise.all([
    run.execute<{ id: string; username_key: string; already_banned: boolean }>(sql`
      SELECT ca.id, ca.username_key,
             EXISTS (SELECT 1 FROM ranked_bans rb WHERE rb.account_id = ca.id) AS already_banned
      FROM captain_accounts ca
      WHERE ca.username_key IN (${keySql})
    `),
    run.execute<{ migration_key: string }>(sql`
      SELECT migration_key FROM coin_backfill_migrations
      WHERE migration_key IN (${unbanKeysSql})
    `),
  ]);

  if (candidatesRes.rows.length === 0) return;
  const unbannedSet = new Set(unbannedRes.rows.map((r) => r.migration_key.slice(UNBAN_SEED_PREFIX.length)));

  for (const row of candidatesRes.rows) {
    if (row.already_banned || unbannedSet.has(row.username_key)) continue;
    const reason = SEED_REASON_BY_KEY.get(row.username_key) ?? CHEATER_CAUGHT_MESSAGE;
    await run.execute(sql`
      INSERT INTO ranked_bans (account_id, reason, created_at)
      VALUES (${row.id}::uuid, ${reason}, now())
      ON CONFLICT (account_id) DO NOTHING
    `);
    await wipeCaptainRankedState(run, row.id);
  }
}

async function runRankedModerationSchema(run: Executor): Promise<void> {
  const check = await run.execute<{ present: boolean }>(
    sql`SELECT to_regclass('public.ranked_bans') IS NOT NULL AS present`,
  );
  if (!check.rows[0]?.present) {
    await run.execute(sql`
      CREATE TABLE IF NOT EXISTS ranked_bans (
        account_id uuid PRIMARY KEY REFERENCES captain_accounts(id) ON DELETE CASCADE,
        reason text NOT NULL DEFAULT 'Ranked fair-play violation',
        banned_by uuid REFERENCES captain_accounts(id) ON DELETE SET NULL,
        created_at timestamptz NOT NULL DEFAULT now()
      )
    `);
  }

  await run.execute(sql`
    CREATE TABLE IF NOT EXISTS coin_backfill_migrations (
      migration_key varchar(64) PRIMARY KEY,
      applied_at timestamptz NOT NULL DEFAULT now()
    )
  `);

  // Wave 1: Brownbeard
  const mig1 = await run.execute<{ migration_key: string }>(sql`
    INSERT INTO coin_backfill_migrations (migration_key)
    VALUES (${BROWNBEARD_BAN_MIGRATION_KEY})
    ON CONFLICT (migration_key) DO NOTHING
    RETURNING migration_key
  `);
  if (mig1.rows.length > 0) {
    const targetRes = await run.execute<{ id: string }>(
      sql`SELECT id FROM captain_accounts WHERE username_key = 'brownbeard' LIMIT 1`,
    );
    const brownbeardId = targetRes.rows[0]?.id;
    if (brownbeardId) {
      await run.execute(sql`
        INSERT INTO ranked_bans (account_id, reason, created_at)
        VALUES (${brownbeardId}::uuid, ${BROWNBEARD_BAN_MESSAGE}, now())
        ON CONFLICT (account_id) DO UPDATE
        SET reason = EXCLUDED.reason,
            created_at = now()
      `);
      await wipeCaptainRankedState(run, brownbeardId);
    }
  }

  // Wave 2: falcon, luffythemarine, pocko, Jhongaint_beatsgoku
  const mig2 = await run.execute<{ migration_key: string }>(sql`
    INSERT INTO coin_backfill_migrations (migration_key)
    VALUES (${WAVE2_CHEATERS_BAN_MIGRATION_KEY})
    ON CONFLICT (migration_key) DO NOTHING
    RETURNING migration_key
  `);
  if (mig2.rows.length > 0) {
    const wave2Keys = ["falcon", "luffythemarine", "pocko", "jhongaint_beatsgoku", "jhongiant_beatsgoku"];
    const wave2Sql = sql.join(wave2Keys.map((k) => sql`${k}`), sql`, `);
    const targets = await run.execute<{ id: string }>(sql`
      SELECT id FROM captain_accounts
      WHERE username_key IN (${wave2Sql})
         OR LOWER(TRIM(username)) IN (${wave2Sql})
    `);
    for (const target of targets.rows) {
      await run.execute(sql`
        INSERT INTO ranked_bans (account_id, reason, created_at)
        VALUES (${target.id}::uuid, ${CHEATER_CAUGHT_MESSAGE}, now())
        ON CONFLICT (account_id) DO UPDATE
        SET reason = EXCLUDED.reason,
            created_at = now()
      `);
      await wipeCaptainRankedState(run, target.id);
    }
  }

  await syncSeededCheaterAccounts(run);
}

export async function ensureRankedModerationTables(run: Executor = db): Promise<void> {
  if (modState.schemaReady) return;
  if (run !== db) {
    await runRankedModerationSchema(run);
    modState.schemaReady = true;
    return;
  }
  if (modState.schemaInFlight) return modState.schemaInFlight;
  modState.schemaInFlight = (async () => {
    try {
      await runRankedModerationSchema(db);
      modState.schemaReady = true;
    } finally {
      modState.schemaInFlight = null;
    }
  })();
  return modState.schemaInFlight;
}

function asDate(v: unknown): Date {
  if (v instanceof Date) return v;
  const parsed = new Date(String(v ?? ""));
  return Number.isNaN(parsed.getTime()) ? new Date() : parsed;
}

async function loadBanMap(): Promise<Map<string, { reason: string; bannedAt: Date }>> {
  const now = Date.now();
  if (modState.cachedBans && now < modState.cachedBans.expiresAt) {
    return modState.cachedBans.map;
  }
  if (modState.banLoadInFlight) return modState.banLoadInFlight;
  modState.banLoadInFlight = (async () => {
    try {
      await ensureRankedModerationTables();
      if (!modState.seededSynced) {
        await syncSeededCheaterAccounts(db);
        modState.seededSynced = true;
      }
      const res = await db.execute<{ account_id: string; reason: string; created_at: Date | string }>(
        sql`SELECT account_id, reason, created_at FROM ranked_bans`,
      );
      const map = new Map<string, { reason: string; bannedAt: Date }>();
      for (const row of res.rows) {
        map.set(row.account_id, {
          reason: row.reason || DEFAULT_BAN_POPUP_MESSAGE,
          bannedAt: asDate(row.created_at),
        });
      }
      modState.cachedBans = { map, expiresAt: Date.now() + BAN_CACHE_TTL_MS };
      return map;
    } finally {
      modState.banLoadInFlight = null;
    }
  })();
  return modState.banLoadInFlight;
}

/** Public Impel Down Level 6 prisoner roster: each banned cheater's equipped character (names erased). */
export async function listRankedBans(): Promise<PublicBannedPlayer[]> {
  await ensureRankedModerationTables();
  await syncSeededCheaterAccounts(db);

  const unbanKeysSql = sql.join(ALL_SEEDED_KEYS.map((k) => sql`${`${UNBAN_SEED_PREFIX}${k}`}`), sql`, `);
  const [dbRows, unbannedRes] = await Promise.all([
    db.execute<{
      username_key: string;
      equipped_character: string | null;
      created_at: Date | string;
    }>(sql`
      SELECT ca.username_key, ca.equipped_character, rb.created_at
      FROM ranked_bans rb
      JOIN captain_accounts ca ON ca.id = rb.account_id
      WHERE ca.username_key NOT LIKE '~%'
      ORDER BY rb.created_at DESC, ca.username_key ASC
    `),
    db.execute<{ migration_key: string }>(sql`
      SELECT migration_key FROM coin_backfill_migrations
      WHERE migration_key IN (${unbanKeysSql})
    `),
  ]);

  const unbannedSeedKeys = new Set(unbannedRes.rows.map((r) => r.migration_key.slice(UNBAN_SEED_PREFIX.length)));
  const seenKeys = new Set<string>();
  const list: PublicBannedPlayer[] = [];

  for (const row of dbRows.rows) {
    const key = row.username_key.toLowerCase();
    if (seenKeys.has(key)) continue;
    seenKeys.add(key);
    const rawChar: CharacterId =
      row.equipped_character && isCharacterId(row.equipped_character) ? row.equipped_character : DEFAULT_CHARACTER;
    const charId: CharacterId = UPDATE_LIVE ? currentCharacterId(rawChar) : rawChar;
    list.push({
      characterId: charId,
      bannedAt: asDate(row.created_at).toISOString(),
    });
  }

  for (const seed of SEEDED_CHEATER_BANS) {
    const alreadyListed = seed.keys.some((k) => seenKeys.has(k));
    const explicitlyUnbanned = seed.keys.some((k) => unbannedSeedKeys.has(k));
    if (alreadyListed || explicitlyUnbanned) continue;
    for (const k of seed.keys) seenKeys.add(k);
    list.push({
      characterId: DEFAULT_CHARACTER,
      bannedAt: null,
    });
  }

  return list;
}

export async function peekRankedBanInfo(accountId: string): Promise<RankedBanInfo> {
  return getRankedBanInfo(accountId, true);
}

export async function getRankedBanInfo(accountId: string, fresh = false, usernameHint?: string): Promise<RankedBanInfo> {
  if (fresh) {
    await ensureRankedModerationTables();
    await syncSeededCheaterAccounts(db);
    const res = await db.execute<{ reason: string; created_at: Date | string }>(
      sql`SELECT reason, created_at FROM ranked_bans WHERE account_id = ${accountId}::uuid LIMIT 1`,
    );
    const row = res.rows[0];
    if (!row) return { banned: false, reason: null, bannedAt: null };
    return { banned: true, reason: row.reason || DEFAULT_BAN_POPUP_MESSAGE, bannedAt: asDate(row.created_at) };
  }
  let map = await loadBanMap();
  let entry = map.get(accountId);
  if (!entry && usernameHint && SEED_REASON_BY_KEY.has(usernameHint.trim().toLowerCase())) {
    modState.cachedBans = null;
    modState.seededSynced = false;
    map = await loadBanMap();
    entry = map.get(accountId);
  }
  if (!entry) return { banned: false, reason: null, bannedAt: null };
  return { banned: true, reason: entry.reason, bannedAt: entry.bannedAt };
}

export async function isRankedBanned(accountId: string): Promise<boolean> {
  const map = await loadBanMap();
  return map.has(accountId);
}

export async function assertNotRankedBanned(accountId: string): Promise<void> {
  const info = await getRankedBanInfo(accountId);
  if (!info.banned) return;
  throw new RequestProblem(
    403,
    `You're banned from Ranked — ${info.reason || DEFAULT_BAN_POPUP_MESSAGE}`,
  );
}

function validateTargetUuid(targetId: string, adminId?: string) {
  if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(targetId)) {
    throw new RequestProblem(400, "Invalid captain.");
  }
  if (adminId && targetId.toLowerCase() === adminId.toLowerCase()) {
    throw new RequestProblem(400, "You cannot moderate your own creator account.");
  }
}

async function assertModeratableAccount(targetId: string): Promise<{ id: string; usernameKey: string }> {
  const [target] = await db
    .select({ id: accounts.id, usernameKey: accounts.usernameKey })
    .from(accounts)
    .where(eq(accounts.id, targetId))
    .limit(1);
  if (!target) throw new RequestProblem(404, "Captain not found.");
  if (target.usernameKey.startsWith("~")) {
    throw new RequestProblem(400, "System bot accounts cannot be moderated.");
  }
  return target;
}

export async function banRankedCaptain(adminId: string, targetId: string, reason?: string): Promise<void> {
  validateTargetUuid(targetId, adminId);
  const target = await assertModeratableAccount(targetId);
  await ensureRankedModerationTables();
  const cleanReason = (reason ?? "").trim().slice(0, 160) || DEFAULT_BAN_POPUP_MESSAGE;

  await db.transaction(async (tx) => {
    await tx.execute(sql`
      DELETE FROM coin_backfill_migrations
      WHERE migration_key = ${`${UNBAN_SEED_PREFIX}${target.usernameKey}`}
    `);
    await tx.execute(sql`
      INSERT INTO ranked_bans (account_id, reason, banned_by, created_at)
      VALUES (${targetId}::uuid, ${cleanReason}, ${adminId}::uuid, now())
      ON CONFLICT (account_id) DO UPDATE
      SET reason = EXCLUDED.reason,
          banned_by = EXCLUDED.banned_by,
          created_at = now()
    `);
    await tx
      .update(rankedProfiles)
      .set({ queuedAt: null, updatedAt: new Date() })
      .where(eq(rankedProfiles.accountId, targetId));
    await tx
      .update(rankedChallenges)
      .set({ status: "cancelled" })
      .where(
        and(
          eq(rankedChallenges.status, "pending"),
          or(eq(rankedChallenges.fromAccountId, targetId), eq(rankedChallenges.toAccountId, targetId)),
        ),
      );
  });

  notifyRankedModerationChanged();
}

export async function unbanRankedCaptain(adminId: string, targetId: string): Promise<void> {
  validateTargetUuid(targetId, adminId);
  const target = await assertModeratableAccount(targetId);
  await ensureRankedModerationTables();
  await db.transaction(async (tx) => {
    await tx.execute(sql`DELETE FROM ranked_bans WHERE account_id = ${targetId}::uuid`);
    if (SEED_REASON_BY_KEY.has(target.usernameKey)) {
      await tx.execute(sql`
        INSERT INTO coin_backfill_migrations (migration_key)
        VALUES (${`${UNBAN_SEED_PREFIX}${target.usernameKey}`})
        ON CONFLICT (migration_key) DO NOTHING
      `);
    }
  });
  notifyRankedModerationChanged();
}

export async function resetRankedCaptain(adminId: string, targetId: string): Promise<void> {
  validateTargetUuid(targetId, adminId);
  await assertModeratableAccount(targetId);
  await ensureRankedModerationTables();

  await db.transaction(async (tx) => {
    await wipeCaptainRankedState(tx, targetId);
  });

  notifyRankedModerationChanged();
}
