import type { HallRoom } from "./hall";
import { sql } from "drizzle-orm";
import { db } from "@/db";
import { achievementUnlocks, characterUnlocks, rewardChests } from "@/db/schema";
import { RequestProblem } from "./account-server";
import { creditCoins } from "./currency-server";
import { invalidateCosmeticCache } from "./battle-pass-server";
import { ensureRankedModerationTables, onRankedModerationChange } from "./ranked-moderation-server";
import { UPDATE_LIVE } from "./release";
import {
  ADVANCE, COLOSSEUM_NAME, BLOCKS, COLOSSEUM_SCHEDULED_END_ISO, COLOSSEUM_SCHEDULED_FINALS_ISO, COLOSSEUM_SCHEDULED_START_ISO, FINALISTS, STAGE_LIVES,
  colosseumRewardForPlace, scoreWin, sumPoints,
  type BlockId, type ColosseumEntry, type ColosseumShout, type ColosseumView, type ColosseumYou, type CorridaBout, type CorridaStage,
} from "./colosseum";

type Tx = Parameters<Parameters<typeof db.transaction>[0]>[0];
type Executor = Tx | typeof db;
export const colosseumReady = () => UPDATE_LIVE && process.env.COLOSSEUM_TOURNAMENT_READY !== "0";

// ───────── tables ─────────
const g = globalThis as unknown as { __luffillionCorrida?: { ready: boolean; inFlight: Promise<void> | null } };
const schema = (g.__luffillionCorrida ??= { ready: false, inFlight: null });
async function build(run: Executor): Promise<void> {
  await ensureRankedModerationTables(run);
  for (const q of [
    sql`CREATE TABLE IF NOT EXISTS corrida_event (
      id smallint PRIMARY KEY CHECK (id = 1), starts_at timestamptz NOT NULL, finals_at timestamptz NOT NULL, ends_at timestamptz NOT NULL,
      cut_at timestamptz, settled_at timestamptz, CHECK (starts_at < finals_at AND finals_at < ends_at))`,
    // Everyone who has drawn a ball: the block it put them in and the number on it.
    sql`CREATE TABLE IF NOT EXISTS corrida_captains (
      account_id uuid PRIMARY KEY, block smallint NOT NULL CHECK (block BETWEEN 0 AND 3), ball integer NOT NULL UNIQUE, drawn_at timestamptz NOT NULL DEFAULT clock_timestamp(),
      finalist boolean NOT NULL DEFAULT false, block_place integer)`,
    // One line for each captain in each half.
    sql`CREATE TABLE IF NOT EXISTS corrida_scores (
      account_id uuid NOT NULL, stage smallint NOT NULL CHECK (stage IN (1, 2)), points integer NOT NULL DEFAULT 0, wins integer NOT NULL DEFAULT 0, losses integer NOT NULL DEFAULT 0,
      streak integer NOT NULL DEFAULT 0, lives smallint NOT NULL CHECK (lives >= 0), scored_at timestamptz, PRIMARY KEY (account_id, stage))`,
    // Every battle that counted. The key is what stops one from ever counting twice.
    sql`CREATE TABLE IF NOT EXISTS corrida_bouts (
      match_id uuid NOT NULL, account_id uuid NOT NULL, stage smallint NOT NULL, rival_id uuid, bot boolean NOT NULL DEFAULT false, won boolean NOT NULL,
      points integer NOT NULL DEFAULT 0, total integer NOT NULL DEFAULT 0, streak integer NOT NULL DEFAULT 0, at timestamptz NOT NULL DEFAULT clock_timestamp(), PRIMARY KEY (match_id, account_id))`,
    sql`CREATE INDEX IF NOT EXISTS corrida_bouts_account_idx ON corrida_bouts (account_id, stage)`,
    sql`CREATE INDEX IF NOT EXISTS corrida_bouts_recent_idx ON corrida_bouts (at DESC) WHERE won AND points > 0`,
    sql`CREATE TABLE IF NOT EXISTS corrida_placements (
      place integer PRIMARY KEY CHECK (place BETWEEN 1 AND 100), account_id uuid NOT NULL UNIQUE, username varchar(24) NOT NULL, points integer NOT NULL, wins integer NOT NULL, block smallint NOT NULL)`,
  ]) await run.execute(q);
  const [from, mid, to] = [COLOSSEUM_SCHEDULED_START_ISO, COLOSSEUM_SCHEDULED_FINALS_ISO, COLOSSEUM_SCHEDULED_END_ISO];
  // The date can still be moved in the code until somebody has fought.
  await run.execute(sql`
    INSERT INTO corrida_event (id, starts_at, finals_at, ends_at) VALUES (1, ${from}::timestamptz, ${mid}::timestamptz, ${to}::timestamptz)
    ON CONFLICT (id) DO UPDATE SET starts_at = excluded.starts_at, finals_at = excluded.finals_at, ends_at = excluded.ends_at
    WHERE corrida_event.cut_at IS NULL AND corrida_event.settled_at IS NULL AND NOT EXISTS (SELECT 1 FROM corrida_bouts)`);
}
export async function ensureColosseumTables(run: Executor = db): Promise<void> {
  if (schema.ready || !colosseumReady()) return;
  if (run !== db) {
    // Inside somebody's match: the tables are nearly always there already, and making them here would hold everyone else up.
    const { rows } = await run.execute<{ there: boolean }>(sql`SELECT to_regclass('public.corrida_placements') IS NOT NULL AS there`);
    if (!rows[0]?.there) await build(run);
    return;
  }
  return (schema.inFlight ??= build(db).then(() => { schema.ready = true; }).finally(() => { schema.inFlight = null; }));
}

interface Event { starts: Date; finals: Date; ends: Date; cut: boolean; settled: boolean; now: Date }
const date = (v: unknown) => (v instanceof Date ? v : new Date(String(v)));
const asEvent = (r: Record<string, unknown>): Event => ({ starts: date(r.starts_at), finals: date(r.finals_at), ends: date(r.ends_at), cut: !!r.cut_at, settled: !!r.settled_at, now: date(r.now) });
/** Which half is being fought. Null outside the 48 hours. */
const stageOf = (e: Event): CorridaStage | null => (e.now < e.starts || e.now >= e.ends ? null : e.now < e.finals ? 1 : 2);
const notBanned = sql`a.username_key NOT LIKE '~%' AND NOT EXISTS (SELECT 1 FROM ranked_bans rb WHERE rb.account_id = s.account_id)`;
/** More points first; level on points, whoever got there first. */
const inOrder = sql`s.points DESC, s.scored_at ASC, s.account_id ASC`;

// ───────── the draw ─────────
/** Puts a captain into one of the emptiest blocks, picked at random. The lock keeps the four within one captain of each other however many draw at once. */
async function drawBall(tx: Tx, accountId: string): Promise<{ block: BlockId; ball: number }> {
  const mine = async () => (await tx.execute<{ block: BlockId; ball: number }>(sql`SELECT block, ball FROM corrida_captains WHERE account_id = ${accountId}::uuid`)).rows[0];
  const had = await mine(); if (had) return had;
  await tx.execute(sql`SELECT pg_advisory_xact_lock(hashtext('corrida-draw'))`);
  const { rows: [made] } = await tx.execute<{ block: BlockId; ball: number }>(sql`
    INSERT INTO corrida_captains (account_id, block, ball)
    SELECT ${accountId}::uuid, (SELECT b.id FROM generate_series(0, 3) b(id) LEFT JOIN corrida_captains c ON c.block = b.id GROUP BY b.id ORDER BY count(c.account_id), random() LIMIT 1),
      (SELECT coalesce(max(ball), 0) + 1 FROM corrida_captains)
    ON CONFLICT (account_id) DO NOTHING RETURNING block, ball`);
  if (!made) return (await mine())!;
  await tx.execute(sql`INSERT INTO corrida_scores (account_id, stage, lives) VALUES (${accountId}::uuid, 1, ${STAGE_LIVES[1]}) ON CONFLICT DO NOTHING`);
  return made;
}
const readEvent = async (run: Executor, lock = sql``): Promise<Event | null> => { const { rows } = await run.execute(sql`SELECT starts_at, finals_at, ends_at, cut_at, settled_at, clock_timestamp() AS now FROM corrida_event WHERE id = 1 ${lock}`); return rows[0] ? asEvent(rows[0] as Record<string, unknown>) : null; };
/** A captain reaches into the box. */
export async function drawBlock(accountId: string): Promise<{ block: BlockId; ball: number }> {
  if (!colosseumReady()) throw new RequestProblem(409, "The Colosseum is closed.");
  await ensureColosseumTables();
  const out = await db.transaction(async (tx) => {
    const e = await readEvent(tx, sql`FOR SHARE`); if (!e || stageOf(e) !== 1) throw new RequestProblem(409, e && e.now < e.starts ? "The gate hasn't opened yet." : "The draw is closed. The blocks have been fought.");
    const { rows: [banned] } = await tx.execute(sql`SELECT 1 FROM ranked_bans WHERE account_id = ${accountId}::uuid`); if (banned) throw new RequestProblem(403, "You can't enter the Colosseum.");
    return drawBall(tx, accountId);
  });
  forgetCorrida(); return out;
}

// ───────── a battle is over ─────────
export interface BoutSide { id: string; /** Which rank they stood at when it began, lowest first. */ rank: number }
/**
 * Counts a finished Ranked battle for both captains. It has to begin and end inside the same half.
 * The caller already holds both accounts, so a captain's own battles are counted one at a time.
 */
export async function scoreCorrida(tx: Tx, m: { id: string; began: Date; mode: string | null | undefined; bot: boolean; winner: "p1" | "p2" | null; p1: BoutSide; p2: BoutSide }): Promise<{ p1?: CorridaBout; p2?: CorridaBout }> {
  if (!colosseumReady() || !m.winner || Date.now() < quietUntil) return {};
  await ensureColosseumTables(tx);
  const seen = await readEvent(tx), first = seen && stageOf(seen); if (!seen || !first || seen.settled) return {};
  // Nobody has rung the first bell yet, so this battle does. Otherwise a locked event means a bell has just rung and the places are being read: too late.
  const late = first === 2 && !seen.cut, e = await readEvent(tx, late ? sql`FOR UPDATE` : sql`FOR SHARE SKIP LOCKED`); if (!e) return {};
  const stage = stageOf(e); if (!stage || e.settled || m.began < (stage === 1 ? e.starts : e.finals)) return {};
  if (stage === 2 && !e.cut) { if (!late) return {}; await cut(tx); }
  const sides = (["p1", "p2"] as const).filter((s) => !(m.bot && s === "p2")); if (stage === 1) for (const s of [...sides].sort((a, b) => (m[a].id < m[b].id ? -1 : 1))) await drawBall(tx, m[s].id);
  type Row = { account_id: string; block: BlockId; points: number; streak: number; lives: number; leads: boolean };
  const { rows } = await tx.execute<Row>(sql`
    SELECT s.account_id, c.block, s.points, s.streak, s.lives::int AS lives,
      s.points > 0 AND NOT EXISTS (SELECT 1 FROM corrida_scores o JOIN corrida_captains oc ON oc.account_id = o.account_id WHERE o.stage = s.stage AND o.account_id <> s.account_id ${stage === 1 ? sql`AND oc.block = c.block` : sql``}
        AND (o.points > s.points OR (o.points = s.points AND o.scored_at < s.scored_at)) AND NOT EXISTS (SELECT 1 FROM ranked_bans rb WHERE rb.account_id = o.account_id)) AS leads
    FROM corrida_scores s JOIN corrida_captains c ON c.account_id = s.account_id
    WHERE s.stage = ${stage} AND s.account_id IN (${sql.join(sides.map((s) => sql`${m[s].id}::uuid`), sql`, `)})`);
  const out: { p1?: CorridaBout; p2?: CorridaBout } = {};
  for (const side of sides) {
    const foe = side === "p1" ? "p2" : "p1", me = rows.find((r) => r.account_id === m[side].id), rival = rows.find((r) => r.account_id === m[foe].id), won = m.winner === side; if (!me) continue;
    if (me.lives <= 0) { out[side] = { stage, block: me.block, won, points: 0, parts: [], total: me.points, streak: me.streak, lives: 0, out: true }; continue; }
    let parts: CorridaBout["parts"] = []; const streak = won ? me.streak + 1 : 0, lives = won ? me.lives : me.lives - 1;
    if (won) {
      const { rows: [before] } = await tx.execute<{ same: number; bots: number }>(sql`SELECT count(*) FILTER (WHERE rival_id = ${m[foe].id}::uuid)::int AS same, count(*) FILTER (WHERE bot)::int AS bots FROM corrida_bouts WHERE account_id = ${me.account_id}::uuid AND stage = ${stage} AND won`);
      parts = scoreWin({ mode: m.mode, bot: m.bot, beatBefore: before?.same ?? 0, botsBefore: before?.bots ?? 0, ranksAbove: m[foe].rank - m[side].rank, streak, leader: !!rival?.leads, lives: me.lives });
    }
    const points = sumPoints(parts), { rows: fresh } = await tx.execute(sql`
      INSERT INTO corrida_bouts (match_id, account_id, stage, rival_id, bot, won, points, total, streak)
      VALUES (${m.id}::uuid, ${me.account_id}::uuid, ${stage}, ${m.bot ? null : m[foe].id}::uuid, ${m.bot}, ${won}, ${points}, ${me.points + points}, ${streak}) ON CONFLICT DO NOTHING RETURNING match_id`);
    if (!fresh.length) continue;
    await tx.execute(sql`UPDATE corrida_scores SET points = points + ${points}, wins = wins + ${won ? 1 : 0}, losses = losses + ${won ? 0 : 1}, streak = ${streak}, lives = ${lives}, scored_at = CASE WHEN ${points} > 0 THEN clock_timestamp() ELSE scored_at END WHERE account_id = ${me.account_id}::uuid AND stage = ${stage}`);
    out[side] = { stage, block: me.block, won, points, parts, total: me.points + points, streak, lives };
  }
  forgetCorrida(); return out;
}

// ───────── the two bells ─────────
/** The first bell: the top 25 of each block go through with three new lives and nothing on the board. */
async function cut(tx: Tx): Promise<void> {
  await tx.execute(sql`
    WITH board AS (SELECT s.account_id, row_number() OVER (PARTITION BY c.block ORDER BY ${inOrder})::int AS place FROM corrida_scores s JOIN corrida_captains c ON c.account_id = s.account_id JOIN captain_accounts a ON a.id = s.account_id WHERE s.stage = 1 AND s.points > 0 AND ${notBanned})
    UPDATE corrida_captains c SET block_place = b.place, finalist = b.place <= ${ADVANCE} FROM board b WHERE b.account_id = c.account_id`);
  await tx.execute(sql`INSERT INTO corrida_scores (account_id, stage, lives) SELECT account_id, 2, ${STAGE_LIVES[2]} FROM corrida_captains WHERE finalist ON CONFLICT DO NOTHING`);
  await tx.execute(sql`UPDATE corrida_event SET cut_at = clock_timestamp() WHERE id = 1`);
}
/** The last bell: the places are written down and every prize is paid, all at once and only once. */
async function settle(tx: Tx): Promise<string[]> {
  if (!UPDATE_LIVE) throw new Error("Cannot settle the Colosseum while the berry ledger is disabled");
  const { rows } = await tx.execute<{ account_id: string; username: string; points: number; wins: number; block: number }>(sql`
    SELECT s.account_id, a.username, s.points, s.wins, c.block FROM corrida_scores s JOIN corrida_captains c ON c.account_id = s.account_id JOIN captain_accounts a ON a.id = s.account_id
    WHERE s.stage = 2 AND s.points > 0 AND c.finalist AND ${notBanned} ORDER BY ${inOrder} LIMIT ${FINALISTS}`);
  for (const [i, r] of rows.entries()) {
    const place = i + 1, prize = colosseumRewardForPlace(place);
    await tx.execute(sql`INSERT INTO corrida_placements (place, account_id, username, points, wins, block) VALUES (${place}, ${r.account_id}::uuid, ${r.username}, ${r.points}, ${r.wins}, ${r.block})`);
    if (!prize) continue;
    if (prize.captain) await tx.insert(characterUnlocks).values({ accountId: r.account_id, characterId: prize.captain, source: "colosseum" }).onConflictDoNothing();
    if (prize.badge) await tx.insert(achievementUnlocks).values({ accountId: r.account_id, achievementId: prize.badge }).onConflictDoNothing();
    if (prize.chestRarity) await tx.insert(rewardChests).values({ accountId: r.account_id, chestRarity: prize.chestRarity, source: "colosseum", ref: "grand-corrida" }).onConflictDoNothing();
    await creditCoins(tx, r.account_id, { source: "colosseum", ref: "grand-corrida", amount: prize.berries });
  }
  await tx.execute(sql`UPDATE corrida_event SET settled_at = clock_timestamp() WHERE id = 1`);
  return rows.slice(0, 3).map((r) => r.account_id);
}
/** Rings whichever bell is due. Any visit to Ranked does this, and only the first one finds work to do. */
async function ring(e: Event): Promise<Event> {
  if (e.settled || e.now < e.finals || (e.cut && e.now < e.ends)) return e;
  const done = await db.transaction(async (tx) => {
    const now = (await readEvent(tx, sql`FOR UPDATE`))!; let winners: string[] = [];
    if (!now.cut && now.now >= now.finals) { await cut(tx); now.cut = true; }
    if (!now.settled && now.now >= now.ends) { winners = await settle(tx); now.settled = true; }
    return { now, winners };
  });
  for (const id of done.winners) invalidateCosmeticCache(id);
  forgetCorrida(); return done.now;
}

// ───────── what everyone sees ─────────
const LIVE_MS = 2_000, IDLE_MS = 10_000;
/** After the last bell, finished battles have nothing to ask. */
let quietUntil = 0;
type Line = ColosseumEntry & { id: string };
type Shared = Omit<ColosseumView, "creator" | "signedIn" | "you" | "yourResult" | "rivals" | "entries" | "blocks"> & { entries: Line[]; lanes: { id: BlockId; size: number; entries: Line[] }[] };
let shared: { view: Shared; until: number; turns: number } | null = null, past: ColosseumEntry[] | null = null;
const own = new Map<string, { value: Mine; until: number }>();
function forgetCorrida(): void { shared = null; own.clear(); }
export function invalidateColosseumCache(): void { forgetCorrida(); quietUntil = 0; past = null; hall = null; }
onRankedModerationChange(invalidateColosseumCache);

/** December's podium. The table is only there if that tournament was held. */
async function lastChampions(): Promise<ColosseumEntry[]> {
  if (past) return past;
  const { rows: [t] } = await db.execute<{ there: boolean }>(sql`SELECT to_regclass('public.colosseum_placements') IS NOT NULL AS there`); if (!t?.there) return (past = []);
  const { rows } = await db.execute<{ place: number; username: string; wins: number; character: string | null }>(sql`
    SELECT p.place, coalesce(a.username, p.username) AS username, p.wins, a.equipped_character AS character FROM colosseum_placements p LEFT JOIN captain_accounts a ON a.id = p.account_id WHERE p.place <= 3 ORDER BY p.place`);
  return (past = rows.map((r) => ({ place: r.place, username: r.username, wins: r.wins, points: r.wins, isYou: false, characterId: r.character ?? undefined })));
}
type Board = { account_id: string; username: string; character: string | null; block: BlockId; points: number; wins: number; lives: number; place: number };
const line = (r: Board): Line => ({ id: r.account_id, place: r.place, username: r.username, points: r.points, wins: r.wins, lives: r.lives, block: r.block, isYou: false, characterId: r.character ?? undefined });
const board = (stage: CorridaStage) => sql`
  SELECT s.account_id, a.username, a.equipped_character AS character, c.block, s.points, s.wins, s.lives::int AS lives, row_number() OVER (${stage === 1 ? sql`PARTITION BY c.block` : sql``} ORDER BY ${inOrder})::int AS place
  FROM corrida_scores s JOIN corrida_captains c ON c.account_id = s.account_id JOIN captain_accounts a ON a.id = s.account_id WHERE s.stage = ${stage} AND s.points > 0 AND ${notBanned}`;
async function everyone(): Promise<Shared> {
  const e = await ring((await readEvent(db))!), stage = stageOf(e), status = e.now < e.starts ? "waiting" : stage ? "active" : "finished", champions = await lastChampions().catch(() => []);
  const head = { status, stage: stage ?? undefined, startsAt: e.starts.toISOString(), finalsAt: e.finals.toISOString(), endsAt: e.ends.toISOString(), champions } as const;
  if (status === "waiting") return { ...head, entries: [], lanes: [] };
  if (status === "finished") {
    quietUntil = Date.now() + 30_000;
    const { rows } = await db.execute<Board>(sql`SELECT p.account_id, coalesce(a.username, p.username) AS username, a.equipped_character AS character, p.block, p.points, p.wins, 0 AS lives, p.place FROM corrida_placements p LEFT JOIN captain_accounts a ON a.id = p.account_id ORDER BY p.place`);
    return { ...head, entries: rows.map(line), lanes: [] };
  }
  const [top, sizes, calls, fought] = await Promise.all([
    db.execute<Board>(sql`SELECT * FROM (${board(stage!)}) b WHERE place <= ${stage === 1 ? ADVANCE : FINALISTS} ORDER BY place, block`),
    db.execute<{ block: BlockId; n: number }>(sql`SELECT block, count(*)::int AS n FROM corrida_captains ${stage === 2 ? sql`WHERE finalist` : sql``} GROUP BY block`),
    db.execute<{ match_id: string; username: string; character: string | null; block: BlockId; points: number; total: number; streak: number; at: Date }>(sql`
      SELECT s.match_id, a.username, a.equipped_character AS character, c.block, s.points, s.total, s.streak, s.at FROM (SELECT * FROM corrida_bouts WHERE won AND points > 0 AND stage = ${stage} ORDER BY at DESC LIMIT 40) s
      JOIN corrida_captains c ON c.account_id = s.account_id JOIN captain_accounts a ON a.id = s.account_id WHERE ${notBanned} ORDER BY s.at DESC LIMIT 14`),
    db.execute<{ n: number }>(sql`SELECT count(*)::int AS n FROM corrida_bouts WHERE won AND stage = ${stage}`),
  ]);
  const size = (b: number) => sizes.rows.find((r) => r.block === b)?.n ?? 0, rows = top.rows.map(line);
  return {
    ...head, entries: stage === 2 ? rows : [], lanes: stage === 1 ? BLOCKS.map((b) => ({ id: b.id, size: size(b.id), entries: rows.filter((r) => r.block === b.id) })) : [],
    gladiators: sizes.rows.reduce((n, r) => n + r.n, 0), battles: fought.rows[0]?.n ?? 0,
    // The match id stays on the server: a shortened one is enough to tell two calls apart.
    feed: calls.rows.map((r): ColosseumShout => ({ id: r.match_id.slice(0, 13), username: r.username, characterId: r.character ?? undefined, block: r.block, points: r.points, total: r.total, streak: r.streak, at: date(r.at).toISOString() })),
  };
}
type Mine = Pick<ColosseumView, "you" | "yourResult" | "rivals" | "captain">;
async function mine(v: Shared, id: string): Promise<Mine> {
  if (v.status === "waiting") return {};
  const { rows: [me] } = await db.execute<{ username: string; character: string | null; block: BlockId; ball: number; finalist: boolean; block_place: number | null; p1: number; w1: number; s1: number; l1: number; p2: number | null; w2: number | null; s2: number | null; l2: number | null }>(sql`
    SELECT a.username, a.equipped_character AS character, c.block, c.ball, c.finalist, c.block_place, one.points AS p1, one.wins AS w1, one.streak AS s1, one.lives::int AS l1, two.points AS p2, two.wins AS w2, two.streak AS s2, two.lives::int AS l2
    FROM corrida_captains c JOIN captain_accounts a ON a.id = c.account_id JOIN corrida_scores one ON one.account_id = c.account_id AND one.stage = 1 LEFT JOIN corrida_scores two ON two.account_id = c.account_id AND two.stage = 2 WHERE c.account_id = ${id}::uuid`);
  if (!me) return { you: null, yourResult: null, rivals: null };
  const captain = { username: me.username, characterId: me.character ?? "luffy" }, two = v.status === "finished" || v.stage === 2, you: ColosseumYou = { block: me.block, ball: me.ball, finalist: me.finalist, lives: (two ? me.l2 : me.l1) ?? 0, points: (two ? me.p2 : me.p1) ?? 0, wins: (two ? me.w2 : me.w1) ?? 0, streak: (two ? me.s2 : me.s1) ?? 0, place: null, blockPlace: me.block_place, blockPoints: me.p1 };
  if (v.status === "finished") { const r = v.entries.find((x) => x.id === id); you.place = r?.place ?? null; return { captain, you, rivals: null, yourResult: r ? { place: r.place, points: r.points, username: r.username, reward: colosseumRewardForPlace(r.place) } : null }; }
  if (two && !me.finalist) return { captain, you, yourResult: null, rivals: null };
  // Just past the edge of the board counts too, so nobody is ever without a next rung.
  const { rows } = await db.execute<Board>(sql`WITH b AS (${board(v.stage!)}) SELECT b.* FROM b JOIN b m ON m.account_id = ${id}::uuid ${v.stage === 1 ? sql`AND b.block = m.block` : sql``} AND b.place BETWEEN m.place - 1 AND m.place + 1 ORDER BY b.place`);
  const at = rows.findIndex((r) => r.account_id === id); if (at < 0) return { captain, you, yourResult: null, rivals: null };
  const near = (r?: Board) => { if (!r) return null; const { id: _hidden, ...rest } = line(r); void _hidden; return rest; };
  you.place = rows[at].place; return { captain, you, yourResult: v.stage === 2 ? { place: you.place, points: you.points, username: rows[at].username, reward: colosseumRewardForPlace(you.place) } : null, rivals: { ahead: near(rows[at - 1]), behind: near(rows[at + 1]) } };
}
let asking: Promise<Shared> | null = null;
export async function readColosseum(viewerId: string | null, creator: boolean): Promise<ColosseumView> {
  if (!colosseumReady()) return { status: "unavailable", startsAt: null, endsAt: null, entries: [], creator };
  await ensureColosseumTables(db);
  const now = Date.now(); let v = shared && now < shared.until && now < shared.turns ? shared.view : null;
  if (!v) {
    v = await (asking ??= everyone().finally(() => { asking = null; }));
    // Nothing is remembered past a bell.
    const bells = [v.startsAt, v.finalsAt, v.endsAt].map((t) => Date.parse(t!)).filter((t) => t > now); shared = { view: v, until: now + (v.status === "active" ? LIVE_MS : IDLE_MS), turns: bells[0] ?? Infinity };
  }
  const { lanes, entries, ...rest } = v, show = ({ id, ...e }: Line): ColosseumEntry => ({ ...e, isYou: id === viewerId });
  let me: Mine = { you: null, yourResult: null, rivals: null };
  if (viewerId) { const hit = own.get(viewerId); if (hit && now < hit.until) me = hit.value; else { me = await mine(v, viewerId); if (own.size > 512) own.clear(); own.set(viewerId, { value: me, until: now + LIVE_MS }); } }
  return { ...rest, creator, signedIn: !!viewerId, entries: entries.map(show), blocks: lanes.length ? lanes.map((b) => ({ id: b.id, size: b.size, entries: b.entries.map(show) })) : undefined, ...me };
}

// ───────── the Hall of Champions ─────────
let hall: { rooms: HallRoom[]; until: number } | null = null;
/** Every tournament that was ever held, newest first, with the three captains who won it. */
export async function readHall(): Promise<HallRoom[]> {
  if (!colosseumReady()) return []; const now = Date.now(); if (hall && now < hall.until) return hall.rooms;
  const v = await readColosseum(null, false), over = v.status === "finished"; const { rows: [f] } = await db.execute<{ n: number }>(sql`SELECT count(*)::int AS n FROM corrida_captains`);
  const rooms: HallRoom[] = v.status === "unavailable" ? [] : [{ id: "corrida", number: "II", name: COLOSSEUM_NAME, format: "48 hours, four blocks and a final 100", from: v.startsAt!, to: v.endsAt!, status: v.status, unit: "points", field: f?.n || null,
    top: over ? v.entries.slice(0, 3).map((e) => ({ place: e.place, username: e.username, characterId: e.characterId, score: e.points, wins: e.wins, block: e.block })) : [] }];
  const first = await lastChampions(); if (first.length) rooms.push({ id: "dressrosa", number: "I", name: "Dressrosa Colosseum", format: "24 hours, most wins takes it", from: "2026-12-07T23:00:00.000Z", to: "2026-12-08T23:00:00.000Z", status: "finished", unit: "wins", field: null, top: first.map((e) => ({ place: e.place, username: e.username, characterId: e.characterId, score: e.wins, wins: e.wins })) });
  const bell = [v.startsAt, v.endsAt].map((t) => Date.parse(t ?? "")).filter((t) => t > now)[0] ?? Infinity; hall = { rooms, until: Math.min(bell, now + 60_000) }; return rooms;
}
