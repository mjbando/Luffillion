import { and, eq, or, sql } from "drizzle-orm";
import { db } from "@/db";
import { accounts, rankedAnswerStreaks, rankedChallenges, rankedProfiles } from "@/db/schema";
import { RequestProblem } from "./account-server";

type Tx = Parameters<Parameters<typeof db.transaction>[0]>[0];
type Executor = Tx | typeof db;

export interface RankedBanInfo {
  banned: boolean;
  reason: string | null;
  bannedAt: Date | null;
}

export const DEFAULT_BAN_POPUP_MESSAGE = "You thought I wouldn't notice? 😂";

const BAN_CACHE_TTL_MS = 1_500;
const BROWNBEARD_BAN_MIGRATION_KEY = "ranked-ban-brownbeard-funny-v1";

interface ModerationGlobalState {
  schemaReady: boolean;
  schemaInFlight: Promise<void> | null;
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
  const mig = await run.execute<{ migration_key: string }>(sql`
    INSERT INTO coin_backfill_migrations (migration_key)
    VALUES (${BROWNBEARD_BAN_MIGRATION_KEY})
    ON CONFLICT (migration_key) DO NOTHING
    RETURNING migration_key
  `);
  if (mig.rows.length > 0) {
    const targetRes = await run.execute<{ id: string }>(
      sql`SELECT id FROM captain_accounts WHERE username_key = 'brownbeard' LIMIT 1`,
    );
    const brownbeardId = targetRes.rows[0]?.id;
    if (brownbeardId) {
      await run.execute(sql`
        INSERT INTO ranked_bans (account_id, reason, created_at)
        VALUES (${brownbeardId}::uuid, ${DEFAULT_BAN_POPUP_MESSAGE}, now())
        ON CONFLICT (account_id) DO UPDATE
        SET reason = EXCLUDED.reason,
            created_at = now()
      `);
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
        .where(eq(rankedProfiles.accountId, brownbeardId));
      await run
        .update(rankedAnswerStreaks)
        .set({ currentStreak: 0 })
        .where(eq(rankedAnswerStreaks.accountId, brownbeardId));
      await run
        .update(rankedChallenges)
        .set({ status: "cancelled" })
        .where(
          and(
            eq(rankedChallenges.status, "pending"),
            or(eq(rankedChallenges.fromAccountId, brownbeardId), eq(rankedChallenges.toAccountId, brownbeardId)),
          ),
        );
      const colosseumWinsCheck = await run.execute<{ present: boolean }>(
        sql`SELECT to_regclass('public.colosseum_wins') IS NOT NULL AS present`,
      );
      if (colosseumWinsCheck.rows[0]?.present) {
        await run.execute(sql`DELETE FROM colosseum_wins WHERE account_id = ${brownbeardId}::uuid`);
      }
    }
  }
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
  await ensureRankedModerationTables();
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
}

export async function peekRankedBanInfo(accountId: string): Promise<RankedBanInfo> {
  const check = await db.execute<{ present: boolean }>(
    sql`SELECT to_regclass('public.ranked_bans') IS NOT NULL AS present`,
  );
  if (!check.rows[0]?.present) {
    return { banned: false, reason: null, bannedAt: null };
  }
  const res = await db.execute<{ reason: string; created_at: Date | string }>(
    sql`SELECT reason, created_at FROM ranked_bans WHERE account_id = ${accountId}::uuid LIMIT 1`,
  );
  const row = res.rows[0];
  if (!row) return { banned: false, reason: null, bannedAt: null };
  return { banned: true, reason: row.reason || DEFAULT_BAN_POPUP_MESSAGE, bannedAt: asDate(row.created_at) };
}

export async function getRankedBanInfo(accountId: string, fresh = false): Promise<RankedBanInfo> {
  if (fresh) {
    await ensureRankedModerationTables();
    const res = await db.execute<{ reason: string; created_at: Date | string }>(
      sql`SELECT reason, created_at FROM ranked_bans WHERE account_id = ${accountId}::uuid LIMIT 1`,
    );
    const row = res.rows[0];
    if (!row) return { banned: false, reason: null, bannedAt: null };
    return { banned: true, reason: row.reason || DEFAULT_BAN_POPUP_MESSAGE, bannedAt: asDate(row.created_at) };
  }
  const map = await loadBanMap();
  const entry = map.get(accountId);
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

async function assertModeratableAccount(targetId: string) {
  const [target] = await db
    .select({ id: accounts.id, usernameKey: accounts.usernameKey })
    .from(accounts)
    .where(eq(accounts.id, targetId))
    .limit(1);
  if (!target) throw new RequestProblem(404, "Captain not found.");
  if (target.usernameKey.startsWith("~")) {
    throw new RequestProblem(400, "System bot accounts cannot be moderated.");
  }
}

export async function banRankedCaptain(adminId: string, targetId: string, reason?: string): Promise<void> {
  validateTargetUuid(targetId, adminId);
  await assertModeratableAccount(targetId);
  await ensureRankedModerationTables();
  const cleanReason = (reason ?? "").trim().slice(0, 160) || DEFAULT_BAN_POPUP_MESSAGE;

  await db.transaction(async (tx) => {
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
  await ensureRankedModerationTables();
  await db.execute(sql`DELETE FROM ranked_bans WHERE account_id = ${targetId}::uuid`);
  notifyRankedModerationChanged();
}

export async function resetRankedCaptain(adminId: string, targetId: string): Promise<void> {
  validateTargetUuid(targetId, adminId);
  await assertModeratableAccount(targetId);
  await ensureRankedModerationTables();

  await db.transaction(async (tx) => {
    await tx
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
      .where(eq(rankedProfiles.accountId, targetId));
    await tx
      .update(rankedAnswerStreaks)
      .set({ currentStreak: 0 })
      .where(eq(rankedAnswerStreaks.accountId, targetId));
    const colosseumWinsCheck = await tx.execute<{ present: boolean }>(
      sql`SELECT to_regclass('public.colosseum_wins') IS NOT NULL AS present`,
    );
    if (colosseumWinsCheck.rows[0]?.present) {
      await tx.execute(sql`DELETE FROM colosseum_wins WHERE account_id = ${targetId}::uuid`);
    }
  });

  notifyRankedModerationChanged();
}
