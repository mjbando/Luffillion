import { sql } from "drizzle-orm";
import { db } from "@/db";
import { achievementUnlocks, characterUnlocks, cosmeticUnlocks, rewardChests } from "@/db/schema";
import { RequestProblem } from "./account-server";
import { creditCoins } from "./currency-server";
import { invalidateCosmeticCache } from "./battle-pass-server";
import { rankedSeasonOver, RANKED_SEASON } from "./ranked";
import { ensureRankedModerationTables, onRankedModerationChange } from "./ranked-moderation-server";
import { UPDATE_LIVE } from "./release";
import {
  COLOSSEUM_DURATION_MS,
  COLOSSEUM_SCHEDULED_END_ISO,
  COLOSSEUM_SCHEDULED_START_ISO,
  colosseumRewardForPlace,
  type ColosseumView,
  type ColosseumViewerResult,
  type ColosseumClock,
  eventIsActive,
} from "./colosseum";

type Tx = Parameters<Parameters<typeof db.transaction>[0]>[0];
type Executor = Tx | typeof db;
type EventRow = ColosseumClock;
type Standing = { account_id: string; username: string; wins: number; last_win_at: Date };
export const colosseumReady = () => UPDATE_LIVE && process.env.COLOSSEUM_TOURNAMENT_READY !== "0";

const ACTIVE_CACHE_TTL_MS = 2_000;
const IDLE_CACHE_TTL_MS = 10_000;
const SETTLED_SKIP_TTL_MS = 30_000;

const gCol = globalThis as unknown as {
  __luffillionColosseumSchema?: { ready: boolean; inFlight: Promise<void> | null };
};
const colSchemaState =
  gCol.__luffillionColosseumSchema ?? (gCol.__luffillionColosseumSchema = { ready: false, inFlight: null });

async function runColosseumSchema(run: Executor): Promise<void> {
  await ensureRankedModerationTables(run);
  const check = await run.execute<{ present: boolean }>(
    sql`SELECT to_regclass('public.colosseum_tournament') IS NOT NULL AS present`,
  );
  if (!check.rows[0]?.present) {
    await run.execute(sql`
      CREATE TABLE IF NOT EXISTS colosseum_tournament (
        id smallint PRIMARY KEY CHECK (id = 1),
        starts_at timestamptz,
        ends_at timestamptz,
        settled_at timestamptz,
        CHECK ((starts_at IS NULL AND ends_at IS NULL) OR (starts_at IS NOT NULL AND ends_at = starts_at + interval '24 hours'))
      )
    `);
    await run.execute(sql`
      CREATE TABLE IF NOT EXISTS colosseum_wins (
        match_id uuid PRIMARY KEY,
        account_id uuid NOT NULL,
        won_at timestamptz NOT NULL
      )
    `);
    await run.execute(sql`CREATE INDEX IF NOT EXISTS colosseum_wins_account_idx ON colosseum_wins (account_id, won_at)`);
    await run.execute(sql`
      CREATE TABLE IF NOT EXISTS colosseum_placements (
        place integer PRIMARY KEY CHECK (place BETWEEN 1 AND 25),
        account_id uuid NOT NULL UNIQUE,
        username varchar(24) NOT NULL,
        wins integer NOT NULL CHECK (wins > 0),
        last_win_at timestamptz NOT NULL
      )
    `);
  }
  await run.execute(sql`
    INSERT INTO colosseum_tournament (id, starts_at, ends_at)
    VALUES (1, ${COLOSSEUM_SCHEDULED_START_ISO}::timestamptz, ${COLOSSEUM_SCHEDULED_END_ISO}::timestamptz)
    ON CONFLICT (id) DO NOTHING
  `);
  await run.execute(sql`
    UPDATE colosseum_tournament
    SET starts_at = ${COLOSSEUM_SCHEDULED_START_ISO}::timestamptz,
        ends_at = ${COLOSSEUM_SCHEDULED_END_ISO}::timestamptz
    WHERE id = 1
      AND settled_at IS NULL
      AND (starts_at IS NULL OR starts_at = '2026-12-07T01:00:00Z'::timestamptz)
  `);
}

export async function ensureColosseumTables(run: Executor = db): Promise<void> {
  if (colSchemaState.ready || !colosseumReady()) return;
  if (run !== db) {
    const fast = await run.execute<{ present: boolean }>(
      sql`SELECT to_regclass('public.colosseum_tournament') IS NOT NULL AS present`,
    );
    if (fast.rows[0]?.present) {
      colSchemaState.ready = true;
      return;
    }
    await runColosseumSchema(run);
    colSchemaState.ready = true;
    return;
  }
  if (colSchemaState.inFlight) return colSchemaState.inFlight;
  colSchemaState.inFlight = (async () => {
    try {
      await runColosseumSchema(db);
      colSchemaState.ready = true;
    } finally {
      colSchemaState.inFlight = null;
    }
  })();
  return colSchemaState.inFlight;
}

let cachedStandings: {
  status: "waiting" | "active" | "finished";
  startsAt: string | null;
  endsAt: string | null;
  entries: Standing[];
  expiresAt: number;
} | null = null;
let settledSkipUntil = 0;
const viewerResultCache = new Map<string, ColosseumViewerResult | null>();
const liveViewerCache = new Map<string, { value: ColosseumViewerResult | null; expiresAt: number }>();

export function invalidateColosseumCache(): void {
  cachedStandings = null;
  settledSkipUntil = 0;
  viewerResultCache.clear();
  liveViewerCache.clear();
}

onRankedModerationChange(invalidateColosseumCache);

function asDate(v: unknown): Date | null {
  if (!v) return null;
  if (v instanceof Date) return v;
  const parsed = new Date(String(v));
  return Number.isNaN(parsed.getTime()) ? null : parsed;
}

function normalizeEventRow(raw: Record<string, unknown>, clockVal?: unknown): EventRow {
  return {
    starts_at: asDate(raw.starts_at),
    ends_at: asDate(raw.ends_at),
    settled_at: asDate(raw.settled_at),
    clock: asDate(clockVal ?? raw.clock) ?? new Date(),
  };
}

/** Lock before locking player accounts: settlement and match wins use the same lock order. */
export async function lockColosseum(tx: Tx, skipSettled = false): Promise<EventRow | null> {
  if (!colosseumReady()) return null;
  // Once frozen, future Ranked matches need not queue behind the event row.
  if (skipSettled && Date.now() < settledSkipUntil) return null;
  await ensureColosseumTables(tx);
  const result = await tx.execute(sql`SELECT starts_at, ends_at, settled_at FROM colosseum_tournament WHERE id = 1 FOR UPDATE`);
  const row = result.rows[0] as Record<string, unknown> | undefined;
  if (!row) throw new Error("Colosseum migration is missing its event row");
  if (row.settled_at) {
    settledSkipUntil = Date.now() + SETTLED_SKIP_TTL_MS;
    if (skipSettled) return null;
  } else if (skipSettled && !row.starts_at) {
    return null;
  }
  // clock_timestamp is read after acquiring the lock so settlement boundaries stay exact.
  const clock = await tx.execute(sql`SELECT clock_timestamp() AS clock`);
  return normalizeEventRow(row, (clock.rows[0] as Record<string, unknown>)?.clock);
}
export async function recordColosseumWin(tx: Tx, row: EventRow | null, matchId: string, winnerId: string | null): Promise<boolean> {
  if (!eventIsActive(row) || !winnerId) return false;
  const inserted = await tx.execute<{ match_id: string }>(
    sql`INSERT INTO colosseum_wins (match_id, account_id, won_at) VALUES (${matchId}, ${winnerId}, ${row!.clock}) ON CONFLICT (match_id) DO NOTHING RETURNING match_id`,
  );
  cachedStandings = null;
  liveViewerCache.clear();
  return inserted.rows.length > 0;
}

/**
 * Lock-free tournament win recording: avoids taking a global FOR UPDATE lock on
 * `colosseum_tournament WHERE id = 1` across every finishing match in the game,
 * preventing single-file lock serialization under heavy tournament concurrency.
 */
export async function recordColosseumWinAtomic(tx: Tx, matchId: string, winnerId: string | null): Promise<boolean> {
  if (!colosseumReady() || !winnerId || Date.now() < settledSkipUntil) return false;
  await ensureColosseumTables(tx);
  const inserted = await tx.execute<{ match_id: string }>(sql`
    INSERT INTO colosseum_wins (match_id, account_id, won_at)
    SELECT ${matchId}::uuid, ${winnerId}::uuid, clock_timestamp()
    FROM colosseum_tournament
    WHERE id = 1
      AND settled_at IS NULL
      AND starts_at IS NOT NULL
      AND ends_at IS NOT NULL
      AND clock_timestamp() >= starts_at
      AND clock_timestamp() < ends_at
    ON CONFLICT (match_id) DO NOTHING
    RETURNING match_id
  `);
  if (inserted.rows.length > 0) {
    cachedStandings = null;
    liveViewerCache.clear();
    return true;
  }
  return false;
}
async function standings(run: Executor): Promise<Standing[]> {
  await ensureRankedModerationTables(run);
  const result = await run.execute(sql`
    SELECT w.account_id, a.username, count(*)::int AS wins, max(w.won_at) AS last_win_at
    FROM colosseum_wins w JOIN captain_accounts a ON a.id = w.account_id
    WHERE a.username_key NOT LIKE '~%'
      AND NOT EXISTS (SELECT 1 FROM ranked_bans rb WHERE rb.account_id = w.account_id)
    GROUP BY w.account_id, a.username
    ORDER BY wins DESC, last_win_at ASC, w.account_id ASC LIMIT 25`);
  return result.rows as Standing[];
}
/** Freezes standings and pays all placement rewards in the same transaction, once. */
async function settleIfDue(tx: Tx, event: EventRow) {
  if (!event.ends_at || event.settled_at || event.clock < event.ends_at) return;
  if (!UPDATE_LIVE) throw new Error("Cannot settle Colosseum while the berry ledger is disabled");
  const entries = await standings(tx);
  for (const [i, entry] of entries.entries()) {
    const place = i + 1;
    await tx.execute(sql`INSERT INTO colosseum_placements (place, account_id, username, wins, last_win_at) VALUES (${place}, ${entry.account_id}, ${entry.username}, ${entry.wins}, ${entry.last_win_at}) ON CONFLICT DO NOTHING`);
    const reward = colosseumRewardForPlace(place);
    if (!reward) continue;
    if (reward.skin) {
      await tx.insert(characterUnlocks).values({ accountId: entry.account_id, characterId: reward.skin, source: "colosseum" }).onConflictDoNothing();
    }
    if (reward.victoryAnimation) {
      await tx.insert(cosmeticUnlocks).values({ accountId: entry.account_id, kind: "victory", itemId: reward.victoryAnimation }).onConflictDoNothing();
    }
    if (reward.winnerBadge) {
      await tx.insert(achievementUnlocks).values({ accountId: entry.account_id, achievementId: reward.winnerBadge }).onConflictDoNothing();
    }
    if (reward.chestRarity) {
      await tx.insert(rewardChests).values({
        accountId: entry.account_id,
        chestRarity: reward.chestRarity,
        source: "colosseum",
        ref: `dressrosa-24h:${place}`,
      }).onConflictDoNothing();
    }
    if (reward.berries > 0) {
      await creditCoins(tx, entry.account_id, { source: "colosseum", ref: "dressrosa-24h", amount: reward.berries });
    }
  }
  await tx.execute(sql`UPDATE colosseum_tournament SET settled_at = clock_timestamp() WHERE id = 1`);
  settledSkipUntil = Date.now() + SETTLED_SKIP_TTL_MS;
  cachedStandings = null;
}

async function queryViewerRank(viewerId: string): Promise<ColosseumViewerResult | null> {
  await ensureRankedModerationTables(db);
  const res = await db.execute(sql`
    WITH mine AS (
      SELECT w.account_id, a.username, count(*)::int AS wins, max(w.won_at) AS last_win_at
      FROM colosseum_wins w
      JOIN captain_accounts a ON a.id = w.account_id
      WHERE w.account_id = ${viewerId}
        AND a.username_key NOT LIKE '~%'
        AND NOT EXISTS (SELECT 1 FROM ranked_bans rb WHERE rb.account_id = w.account_id)
      GROUP BY w.account_id, a.username
    )
    SELECT m.username, m.wins,
      (1 + (
        SELECT count(*)::int FROM (
          SELECT w2.account_id, count(*)::int AS wins, max(w2.won_at) AS last_win_at
          FROM colosseum_wins w2
          JOIN captain_accounts a2 ON a2.id = w2.account_id
          WHERE a2.username_key NOT LIKE '~%'
            AND NOT EXISTS (SELECT 1 FROM ranked_bans rb WHERE rb.account_id = w2.account_id)
          GROUP BY w2.account_id
        ) r
        WHERE r.wins > m.wins
           OR (r.wins = m.wins AND r.last_win_at < m.last_win_at)
           OR (r.wins = m.wins AND r.last_win_at = m.last_win_at AND r.account_id < m.account_id)
      ))::int AS place
    FROM mine m
  `);
  const row = res.rows[0] as { username: string; wins: number; place: number } | undefined;
  return row && row.wins > 0
    ? { place: row.place, wins: row.wins, username: row.username, reward: colosseumRewardForPlace(row.place) }
    : null;
}

async function viewerOutsideTop25Result(viewerId: string, settled: boolean): Promise<ColosseumViewerResult | null> {
  if (settled) {
    if (viewerResultCache.has(viewerId)) return viewerResultCache.get(viewerId) ?? null;
    const out = await queryViewerRank(viewerId);
    if (viewerResultCache.size > 512) viewerResultCache.clear();
    viewerResultCache.set(viewerId, out);
    return out;
  }
  const hit = liveViewerCache.get(viewerId);
  const now = Date.now();
  if (hit && now < hit.expiresAt) return hit.value;
  const out = await queryViewerRank(viewerId);
  if (liveViewerCache.size > 512) liveViewerCache.clear();
  liveViewerCache.set(viewerId, { value: out, expiresAt: now + ACTIVE_CACHE_TTL_MS });
  return out;
}

async function toColosseumView(
  status: "waiting" | "active" | "finished",
  startsAt: string | null,
  endsAt: string | null,
  entries: Standing[],
  viewerId: string | null,
  creator: boolean,
): Promise<ColosseumView> {
  const mapped = entries.map((e, i) => ({
    place: i + 1,
    username: e.username,
    wins: e.wins,
    isYou: e.account_id === viewerId,
  }));
  let yourResult: ColosseumViewerResult | null = null;
  if ((status === "active" || status === "finished") && viewerId) {
    const inTop25 = mapped.find((e) => e.isYou);
    if (inTop25) {
      yourResult = {
        place: inTop25.place,
        wins: inTop25.wins,
        username: inTop25.username,
        reward: colosseumRewardForPlace(inTop25.place),
      };
    } else {
      yourResult = await viewerOutsideTop25Result(viewerId, status === "finished");
    }
  }
  return {
    status,
    startsAt,
    endsAt,
    creator,
    signedIn: Boolean(viewerId),
    entries: mapped,
    yourResult,
  };
}

export async function readColosseum(viewerId: string | null, creator: boolean): Promise<ColosseumView> {
  if (!colosseumReady()) return { status: "unavailable", startsAt: null, endsAt: null, entries: [], creator };
  await ensureColosseumTables(db);
  const now = Date.now();
  if (
    cachedStandings &&
    now < cachedStandings.expiresAt &&
    !(cachedStandings.status === "waiting" && cachedStandings.startsAt && now >= Date.parse(cachedStandings.startsAt)) &&
    !(cachedStandings.status === "active" && cachedStandings.endsAt && now >= Date.parse(cachedStandings.endsAt))
  ) {
    return toColosseumView(cachedStandings.status, cachedStandings.startsAt, cachedStandings.endsAt, cachedStandings.entries, viewerId, creator);
  }

  // Lock-free read in the 99.999% case; only acquire the tournament row lock at settlement time.
  const stateRes = await db.execute(sql`SELECT starts_at, ends_at, settled_at, clock_timestamp() AS clock FROM colosseum_tournament WHERE id = 1`);
  const rawUnlocked = stateRes.rows[0] as Record<string, unknown> | undefined;
  if (!rawUnlocked) throw new Error("Colosseum migration is missing its event row");
  const unlocked = normalizeEventRow(rawUnlocked);

  if (unlocked.ends_at && !unlocked.settled_at && unlocked.clock >= unlocked.ends_at) {
    const result = await db.transaction(async tx => {
      const event = (await lockColosseum(tx))!;
      const wasUnsettled = !event.settled_at;
      await settleIfDue(tx, event);
      const status: "waiting" | "active" | "finished" =
        !event.starts_at || event.clock < event.starts_at ? "waiting" : event.clock < event.ends_at! ? "active" : "finished";
      const results = status === "finished" ? await tx.execute(sql`
        SELECT p.account_id,p.username,p.wins,p.last_win_at FROM colosseum_placements p ORDER BY p.place
      `) : null;
      const entries = results ? results.rows as Standing[] : status === "active" ? await standings(tx) : [];
      return {
        status,
        startsAt: event.starts_at?.toISOString() ?? null,
        endsAt: event.ends_at?.toISOString() ?? null,
        entries,
        settled: wasUnsettled && status === "finished",
        winners: entries.slice(0, 3).map(e => e.account_id),
      };
    });
    if (result.settled) for (const id of result.winners) invalidateCosmeticCache(id);
    cachedStandings = {
      status: result.status,
      startsAt: result.startsAt,
      endsAt: result.endsAt,
      entries: result.entries,
      expiresAt: Date.now() + IDLE_CACHE_TTL_MS,
    };
    return toColosseumView(result.status, result.startsAt, result.endsAt, result.entries, viewerId, creator);
  }

  if (unlocked.settled_at) settledSkipUntil = Date.now() + SETTLED_SKIP_TTL_MS;
  const status: "waiting" | "active" | "finished" =
    !unlocked.starts_at || unlocked.clock < unlocked.starts_at
      ? "waiting"
      : unlocked.clock < unlocked.ends_at!
        ? "active"
        : "finished";
  const entries = status === "finished"
    ? ((await db.execute(sql`SELECT p.account_id,p.username,p.wins,p.last_win_at FROM colosseum_placements p ORDER BY p.place`)).rows as Standing[])
    : status === "active"
      ? await standings(db)
      : [];
  const startsAt = unlocked.starts_at?.toISOString() ?? null;
  const endsAt = unlocked.ends_at?.toISOString() ?? null;
  cachedStandings = {
    status,
    startsAt,
    endsAt,
    entries,
    expiresAt: Date.now() + (status === "active" ? ACTIVE_CACHE_TTL_MS : IDLE_CACHE_TTL_MS),
  };
  return toColosseumView(status, startsAt, endsAt, entries, viewerId, creator);
}
export async function startColosseum() {
  if (!colosseumReady()) throw new RequestProblem(503, "Tournament setup is not enabled yet.");
  await ensureColosseumTables(db);
  await db.transaction(async tx => {
    const event = (await lockColosseum(tx))!;
    if (event.starts_at) throw new RequestProblem(409, "The one-time Colosseum tournament has already started.");
    if (!UPDATE_LIVE) throw new RequestProblem(409, "Ranked and berry rewards must be enabled first.");
    if (rankedSeasonOver(event.clock.getTime()) || event.clock.getTime() + COLOSSEUM_DURATION_MS > RANKED_SEASON.endsAt)
      throw new RequestProblem(409, "A full 24-hour tournament must fit within the active Ranked season.");
    await tx.execute(sql`UPDATE colosseum_tournament SET starts_at = ${event.clock}, ends_at = ${new Date(event.clock.getTime() + COLOSSEUM_DURATION_MS)} WHERE id = 1`);
  });
  invalidateColosseumCache();
}
