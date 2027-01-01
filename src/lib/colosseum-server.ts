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
  type ColosseumEntry,
  type ColosseumShout,
  type ColosseumWorth,
  eventIsActive,
} from "./colosseum";

type Tx = Parameters<Parameters<typeof db.transaction>[0]>[0];
type Executor = Tx | typeof db;
type EventRow = ColosseumClock;
type Standing = { account_id: string; username: string; wins: number; last_win_at: Date; character?: string | null };
/** What everyone sees around the standings: the crier's calls, the size of the field and the last champions. */
interface Scenery { feed: ColosseumShout[]; gladiators: number; battles: number; champions: ColosseumEntry[] }
const EMPTY: Scenery = { feed: [], gladiators: 0, battles: 0, champions: [] };
interface Mine { result: ColosseumViewerResult; ahead: ColosseumEntry | null; behind: ColosseumEntry | null }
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
    sql`SELECT to_regclass('public.corrida_tournament') IS NOT NULL AS present`,
  );
  if (!check.rows[0]?.present) {
    await run.execute(sql`
      CREATE TABLE IF NOT EXISTS corrida_tournament (
        id smallint PRIMARY KEY CHECK (id = 1),
        starts_at timestamptz,
        ends_at timestamptz,
        settled_at timestamptz,
        CHECK ((starts_at IS NULL AND ends_at IS NULL) OR (starts_at IS NOT NULL AND ends_at = starts_at + interval '24 hours'))
      )
    `);
    await run.execute(sql`
      CREATE TABLE IF NOT EXISTS corrida_wins (
        match_id uuid PRIMARY KEY,
        account_id uuid NOT NULL,
        won_at timestamptz NOT NULL,
        worth smallint NOT NULL DEFAULT 1 CHECK (worth BETWEEN 1 AND 3)
      )
    `);
    await run.execute(sql`CREATE INDEX IF NOT EXISTS corrida_wins_account_idx ON corrida_wins (account_id, won_at)`);
    await run.execute(sql`CREATE INDEX IF NOT EXISTS corrida_wins_recent_idx ON corrida_wins (won_at DESC)`);
    await run.execute(sql`
      CREATE TABLE IF NOT EXISTS corrida_placements (
        place integer PRIMARY KEY CHECK (place BETWEEN 1 AND 25),
        account_id uuid NOT NULL UNIQUE,
        username varchar(24) NOT NULL,
        wins integer NOT NULL CHECK (wins > 0),
        last_win_at timestamptz NOT NULL
      )
    `);
  }
  await run.execute(sql`
    INSERT INTO corrida_tournament (id, starts_at, ends_at)
    VALUES (1, ${COLOSSEUM_SCHEDULED_START_ISO}::timestamptz, ${COLOSSEUM_SCHEDULED_END_ISO}::timestamptz)
    ON CONFLICT (id) DO NOTHING
  `);
  await run.execute(sql`
    UPDATE corrida_tournament
    SET starts_at = ${COLOSSEUM_SCHEDULED_START_ISO}::timestamptz,
        ends_at = ${COLOSSEUM_SCHEDULED_END_ISO}::timestamptz
    WHERE id = 1
      AND settled_at IS NULL
      AND (starts_at IS NULL OR starts_at <> ${COLOSSEUM_SCHEDULED_START_ISO}::timestamptz)
      AND NOT EXISTS (SELECT 1 FROM corrida_wins)
  `);
}

export async function ensureColosseumTables(run: Executor = db): Promise<void> {
  if (colSchemaState.ready || !colosseumReady()) return;
  if (run !== db) {
    const fast = await run.execute<{ present: boolean }>(
      sql`SELECT to_regclass('public.corrida_tournament') IS NOT NULL AS present`,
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
  scenery: Scenery;
  expiresAt: number;
} | null = null;
let settledSkipUntil = 0;
const viewerResultCache = new Map<string, Mine | null>();
const liveViewerCache = new Map<string, { value: Mine | null; expiresAt: number }>();

export function invalidateColosseumCache(): void {
  cachedStandings = null;
  settledSkipUntil = 0;
  past = null;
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

let past: ColosseumEntry[] | null = null;
/** December's podium. The table is only there if that tournament was held. */
async function lastChampions(): Promise<ColosseumEntry[]> {
  if (past) return past;
  const there = await db.execute<{ present: boolean }>(sql`SELECT to_regclass('public.colosseum_placements') IS NOT NULL AS present`);
  if (!there.rows[0]?.present) return (past = []);
  const { rows } = await db.execute<{ place: number; username: string; wins: number; character: string | null }>(sql`
    SELECT p.place, coalesce(a.username, p.username) AS username, p.wins, a.equipped_character AS character
    FROM colosseum_placements p LEFT JOIN captain_accounts a ON a.id = p.account_id WHERE p.place <= 3 ORDER BY p.place`);
  return (past = rows.map((r) => ({ place: r.place, username: r.username, wins: r.wins, isYou: false, characterId: r.character ?? undefined })));
}
async function scenery(active: boolean): Promise<Scenery> {
  const champions = await lastChampions().catch(() => []);
  if (!active) return { ...EMPTY, champions };
  const [calls, size] = await Promise.all([
    db.execute<{ match_id: string; username: string; character: string | null; nth: number; worth: number; won_at: Date }>(sql`
      SELECT w.match_id, a.username, a.equipped_character AS character, w.won_at,
        w.worth,
        (SELECT sum(b.worth)::int FROM corrida_wins b WHERE b.account_id = w.account_id AND b.won_at <= w.won_at) AS nth
      FROM (SELECT * FROM corrida_wins ORDER BY won_at DESC LIMIT 40) w JOIN captain_accounts a ON a.id = w.account_id
      WHERE a.username_key NOT LIKE '~%' AND NOT EXISTS (SELECT 1 FROM ranked_bans rb WHERE rb.account_id = w.account_id)
      ORDER BY w.won_at DESC LIMIT 14`),
    db.execute<{ gladiators: number; battles: number }>(sql`SELECT count(DISTINCT account_id)::int AS gladiators, count(*)::int AS battles FROM corrida_wins`),
  ]);
  return {
    // The match id stays on the server: a shortened one is enough to tell two calls apart.
    feed: calls.rows.map((r) => ({ id: r.match_id.slice(0, 13), username: r.username, characterId: r.character ?? undefined, nth: r.nth, worth: r.worth, at: (asDate(r.won_at) ?? new Date()).toISOString() })),
    gladiators: size.rows[0]?.gladiators ?? 0, battles: size.rows[0]?.battles ?? 0, champions,
  };
}

/** Lock before locking player accounts: settlement and match wins use the same lock order. */
export async function lockColosseum(tx: Tx, skipSettled = false): Promise<EventRow | null> {
  if (!colosseumReady()) return null;
  // Once frozen, future Ranked matches need not queue behind the event row.
  if (skipSettled && Date.now() < settledSkipUntil) return null;
  await ensureColosseumTables(tx);
  const result = await tx.execute(sql`SELECT starts_at, ends_at, settled_at FROM corrida_tournament WHERE id = 1 FOR UPDATE`);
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
export async function recordColosseumWin(tx: Tx, row: EventRow | null, matchId: string, winnerId: string | null, worth: ColosseumWorth = 1): Promise<boolean> {
  if (!eventIsActive(row) || !winnerId) return false;
  const inserted = await tx.execute<{ match_id: string }>(
    sql`INSERT INTO corrida_wins (match_id, account_id, won_at, worth) VALUES (${matchId}, ${winnerId}, ${row!.clock}, ${worth}) ON CONFLICT (match_id) DO NOTHING RETURNING match_id`,
  );
  cachedStandings = null;
  liveViewerCache.clear();
  return inserted.rows.length > 0;
}

/**
 * Lock-free tournament win recording: avoids taking a global FOR UPDATE lock on
 * `corrida_tournament WHERE id = 1` across every finishing match in the game,
 * preventing single-file lock serialization under heavy tournament concurrency.
 */
export async function recordColosseumWinAtomic(tx: Tx, matchId: string, winnerId: string | null, worth: ColosseumWorth = 1): Promise<boolean> {
  if (!colosseumReady() || !winnerId || Date.now() < settledSkipUntil) return false;
  await ensureColosseumTables(tx);
  const inserted = await tx.execute<{ match_id: string }>(sql`
    INSERT INTO corrida_wins (match_id, account_id, won_at, worth)
    SELECT ${matchId}::uuid, ${winnerId}::uuid, clock_timestamp(), ${worth}::smallint
    FROM corrida_tournament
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
    SELECT w.account_id, a.username, a.equipped_character AS character, sum(w.worth)::int AS wins, max(w.won_at) AS last_win_at
    FROM corrida_wins w JOIN captain_accounts a ON a.id = w.account_id
    WHERE a.username_key NOT LIKE '~%'
      AND NOT EXISTS (SELECT 1 FROM ranked_bans rb WHERE rb.account_id = w.account_id)
    GROUP BY w.account_id, a.username, a.equipped_character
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
    await tx.execute(sql`INSERT INTO corrida_placements (place, account_id, username, wins, last_win_at) VALUES (${place}, ${entry.account_id}, ${entry.username}, ${entry.wins}, ${entry.last_win_at}) ON CONFLICT DO NOTHING`);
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
        ref: `grand-corrida:${place}`,
      }).onConflictDoNothing();
    }
    if (reward.berries > 0) {
      await creditCoins(tx, entry.account_id, { source: "colosseum", ref: "grand-corrida", amount: reward.berries });
    }
  }
  await tx.execute(sql`UPDATE corrida_tournament SET settled_at = clock_timestamp() WHERE id = 1`);
  settledSkipUntil = Date.now() + SETTLED_SKIP_TTL_MS;
  cachedStandings = null;
}

/** A captain's place, with the one just ahead and the one just behind. */
async function queryViewerRank(viewerId: string): Promise<Mine | null> {
  await ensureRankedModerationTables(db);
  const res = await db.execute<{ account_id: string; username: string; character: string | null; wins: number; place: number }>(sql`
    WITH board AS (
      SELECT w.account_id, a.username, a.equipped_character AS character, sum(w.worth)::int AS wins,
        (row_number() OVER (ORDER BY sum(w.worth) DESC, max(w.won_at) ASC, w.account_id ASC))::int AS place
      FROM corrida_wins w JOIN captain_accounts a ON a.id = w.account_id
      WHERE a.username_key NOT LIKE '~%' AND NOT EXISTS (SELECT 1 FROM ranked_bans rb WHERE rb.account_id = w.account_id)
      GROUP BY w.account_id, a.username, a.equipped_character
    )
    SELECT b.* FROM board b JOIN board m ON m.account_id = ${viewerId}::uuid AND b.place BETWEEN m.place - 1 AND m.place + 1 ORDER BY b.place`);
  const me = res.rows.find((r) => r.account_id === viewerId);
  if (!me) return null;
  const near = (place: number): ColosseumEntry | null => { const r = res.rows.find((q) => q.place === place); return r ? { place: r.place, username: r.username, wins: r.wins, isYou: false, characterId: r.character ?? undefined } : null; };
  return { result: { place: me.place, wins: me.wins, username: me.username, reward: colosseumRewardForPlace(me.place) }, ahead: near(me.place - 1), behind: near(me.place + 1) };
}

async function viewerOutsideTop25Result(viewerId: string, settled: boolean): Promise<Mine | null> {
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
  around: Scenery,
  viewerId: string | null,
  creator: boolean,
): Promise<ColosseumView> {
  const mapped = entries.map((e, i) => ({
    place: i + 1,
    username: e.username,
    wins: e.wins,
    isYou: e.account_id === viewerId,
    characterId: e.character ?? undefined,
  }));
  let yourResult: ColosseumViewerResult | null = null;
  let rivals: ColosseumView["rivals"] = null;
  if ((status === "active" || status === "finished") && viewerId) {
    const inTop25 = mapped.find((e) => e.isYou);
    if (inTop25) {
      yourResult = {
        place: inTop25.place,
        wins: inTop25.wins,
        username: inTop25.username,
        reward: colosseumRewardForPlace(inTop25.place),
      };
      rivals = { ahead: mapped[inTop25.place - 2] ?? null, behind: mapped[inTop25.place] ?? null };
    } else {
      const mine = await viewerOutsideTop25Result(viewerId, status === "finished");
      yourResult = mine?.result ?? null;
      if (mine && status === "active") rivals = { ahead: mine.ahead, behind: mine.behind };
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
    rivals,
    ...around,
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
    return toColosseumView(cachedStandings.status, cachedStandings.startsAt, cachedStandings.endsAt, cachedStandings.entries, cachedStandings.scenery, viewerId, creator);
  }

  // Lock-free read in the 99.999% case; only acquire the tournament row lock at settlement time.
  const stateRes = await db.execute(sql`SELECT starts_at, ends_at, settled_at, clock_timestamp() AS clock FROM corrida_tournament WHERE id = 1`);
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
        SELECT p.account_id,p.username,p.wins,p.last_win_at,a.equipped_character AS character FROM corrida_placements p LEFT JOIN captain_accounts a ON a.id = p.account_id ORDER BY p.place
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
    const around = await scenery(result.status === "active");
    if (result.settled) for (const id of result.winners) invalidateCosmeticCache(id);
    cachedStandings = {
      status: result.status,
      startsAt: result.startsAt,
      endsAt: result.endsAt,
      entries: result.entries,
      scenery: around,
      expiresAt: Date.now() + IDLE_CACHE_TTL_MS,
    };
    return toColosseumView(result.status, result.startsAt, result.endsAt, result.entries, around, viewerId, creator);
  }

  if (unlocked.settled_at) settledSkipUntil = Date.now() + SETTLED_SKIP_TTL_MS;
  const status: "waiting" | "active" | "finished" =
    !unlocked.starts_at || unlocked.clock < unlocked.starts_at
      ? "waiting"
      : unlocked.clock < unlocked.ends_at!
        ? "active"
        : "finished";
  const entries = status === "finished"
    ? ((await db.execute(sql`SELECT p.account_id,p.username,p.wins,p.last_win_at,a.equipped_character AS character FROM corrida_placements p LEFT JOIN captain_accounts a ON a.id = p.account_id ORDER BY p.place`)).rows as Standing[])
    : status === "active"
      ? await standings(db)
      : [];
  const around = await scenery(status === "active");
  const startsAt = unlocked.starts_at?.toISOString() ?? null;
  const endsAt = unlocked.ends_at?.toISOString() ?? null;
  cachedStandings = {
    status,
    startsAt,
    endsAt,
    entries,
    scenery: around,
    expiresAt: Date.now() + (status === "active" ? ACTIVE_CACHE_TTL_MS : IDLE_CACHE_TTL_MS),
  };
  return toColosseumView(status, startsAt, endsAt, entries, around, viewerId, creator);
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
    await tx.execute(sql`UPDATE corrida_tournament SET starts_at = ${event.clock}, ends_at = ${new Date(event.clock.getTime() + COLOSSEUM_DURATION_MS)} WHERE id = 1`);
  });
  invalidateColosseumCache();
}
