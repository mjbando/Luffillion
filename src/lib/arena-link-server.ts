import { sql } from "drizzle-orm";
import { db } from "@/db";
import { RequestProblem } from "./account-server";
import { claimArena, reportArena } from "./ranked-server";
import { AWAY_MS } from "./arena-link";

/** Carries two captains' moves to each other while they play a battle outside Classic. */
let ready: Promise<unknown> | null = null;
const ensure = () => (ready ??= db.execute(sql`
  CREATE TABLE IF NOT EXISTS arena_moves (
    match_id uuid NOT NULL REFERENCES ranked_matches(id) ON DELETE CASCADE,
    role varchar(2) NOT NULL,
    n integer NOT NULL,
    body jsonb NOT NULL,
    created_at timestamptz NOT NULL DEFAULT now(),
    PRIMARY KEY (match_id, role, n)
  );
  CREATE TABLE IF NOT EXISTS arena_seats (
    match_id uuid NOT NULL REFERENCES ranked_matches(id) ON DELETE CASCADE,
    role varchar(2) NOT NULL,
    screen varchar(40) NOT NULL,
    seen_at timestamptz NOT NULL DEFAULT now(),
    PRIMARY KEY (match_id, role)
  );
  CREATE INDEX IF NOT EXISTS arena_moves_created_idx ON arena_moves(created_at);
  ALTER TABLE arena_moves ENABLE ROW LEVEL SECURITY;
  ALTER TABLE arena_seats ENABLE ROW LEVEL SECURITY
`).catch((e) => { ready = null; throw e; }));

type Role = "p1" | "p2";
interface Seat { screen: string; seen: number; saved: number }
/**
 * One shared battle, kept in this server's memory so a move reaches the other captain at once. Everything is
 * also written to the database, and read back every couple of seconds, so a restart or a second server only
 * costs a moment and never a battle.
 */
interface Room { id: string; players: Record<Role, string>; startedAt: number; live: boolean; seats: Partial<Record<Role, Seat>>; moves: Record<Role, Map<number, object>>; ears: Record<Role, Set<() => void>>; used: number; synced: number; syncing: boolean }
const mem = ((globalThis as unknown as { __luffillionArena?: { rooms: Map<string, Promise<Room>> } }).__luffillionArena ??= { rooms: new Map() });
const SYNC_MS = 2500, SEEN_MS = 4000, KEEP_MS = 10 * 60_000, TOO_MANY = 6000;
const uuid = (v: unknown): v is string => typeof v === "string" && /^[0-9a-f-]{36}$/i.test(v), whole = (v: unknown, max: number) => Math.max(0, Math.min(max, Math.floor(Number(v) || 0)));
const other = (r: Role): Role => (r === "p1" ? "p2" : "p1"), quiet = (what: string) => (e: unknown) => console.error(`arena ${what}:`, e instanceof Error ? e.message : e);

async function pull(id: string, from: Record<Role, number>) {
  const [m, seats, moves] = await Promise.all([
    db.execute<{ p1: string; p2: string; status: string; started: number | null; bot: boolean }>(sql`SELECT player1_id AS p1, player2_id AS p2, status, (state->'arena'->>'startedAt')::float8 AS started, coalesce(state->>'mode', 'ranked') = 'bot' AS bot FROM ranked_matches WHERE id = ${id}::uuid`),
    db.execute<{ role: Role; screen: string; seen: number }>(sql`SELECT role, screen, (extract(epoch FROM seen_at) * 1000)::float8 AS seen FROM arena_seats WHERE match_id = ${id}::uuid`),
    db.execute<{ role: Role; n: number; body: object }>(sql`SELECT role, n, body FROM arena_moves WHERE match_id = ${id}::uuid AND ((role = 'p1' AND n > ${from.p1}) OR (role = 'p2' AND n > ${from.p2})) ORDER BY n LIMIT 2000`),
  ]);
  return { m: m.rows[0], seats: seats.rows, moves: moves.rows };
}
function take(room: Room, got: Awaited<ReturnType<typeof pull>>) {
  room.live = got.m?.status === "active"; for (const s of got.seats) { const have = room.seats[s.role]; if (!have) room.seats[s.role] = { screen: s.screen, seen: Number(s.seen), saved: Number(s.seen) }; else have.seen = Math.max(have.seen, Number(s.seen)); }
  for (const r of got.moves) if (!room.moves[r.role].has(r.n)) { room.moves[r.role].set(r.n, r.body); for (const f of room.ears[other(r.role)]) f(); }
}
/** The highest move with none missing before it. */
const upTo = (moves: Map<number, object>, from = 0) => { let n = from; while (moves.has(n + 1)) n++; return n; };
function roomFor(id: string): Promise<Room> {
  let p = mem.rooms.get(id);
  if (!p) {
    p = (async () => {
      await ensure(); const got = await pull(id, { p1: 0, p2: 0 }); if (!got.m) throw new RequestProblem(404, "Match not found."); if (got.m.started === null || got.m.bot) throw new RequestProblem(409, "This battle isn't shared.");
      const room: Room = { id, players: { p1: got.m.p1, p2: got.m.p2 }, startedAt: Number(got.m.started), live: true, seats: {}, moves: { p1: new Map(), p2: new Map() }, ears: { p1: new Set(), p2: new Set() }, used: Date.now(), synced: Date.now(), syncing: false }; take(room, got); return room;
    })(); mem.rooms.set(id, p); p.catch(() => mem.rooms.delete(id));
    for (const [k, q] of mem.rooms) if (k !== id) void q.then((r: Room) => { if (Date.now() - r.used > KEEP_MS) mem.rooms.delete(k); }, () => undefined);
  }
  return p;
}
/** Runs beside the battle, never in front of it. */
function sync(room: Room) {
  if (room.syncing || Date.now() - room.synced < SYNC_MS) return; room.syncing = true;
  void pull(room.id, { p1: upTo(room.moves.p1), p2: upTo(room.moves.p2) }).then((g) => take(room, g), quiet("sync")).finally(() => { room.synced = Date.now(); room.syncing = false; });
}

export async function arenaLink(accountId: string, body: Record<string, unknown>) {
  if (!uuid(body.match)) throw new RequestProblem(400, "Invalid match.");
  const match = body.match.toLowerCase(), screen = String(body.screen ?? "").slice(0, 40); if (!screen) throw new RequestProblem(400, "Reload the page.");
  const room = await roomFor(match), role: Role | null = room.players.p1 === accountId ? "p1" : room.players.p2 === accountId ? "p2" : null; if (!role) throw new RequestProblem(404, "Match not found.");
  const foe = other(role), from = whole(body.from, 1e6), now = Date.now(); room.used = now;
  if (body.join === true && !room.seats[role]) {
    // The fight can't be picked up half way, so only the first screen gets the seat.
    const { rows: [s] } = await db.execute<{ screen: string }>(sql`INSERT INTO arena_seats (match_id, role, screen) VALUES (${match}::uuid, ${role}, ${screen}) ON CONFLICT (match_id, role) DO UPDATE SET match_id = arena_seats.match_id RETURNING screen`);
    room.seats[role] ??= { screen: s.screen, seen: now, saved: now };
    if (Math.random() < 0.05) void db.execute(sql`DELETE FROM arena_moves WHERE created_at < now() - interval '6 hours'`).catch(quiet("tidy"));
  }
  const seat = room.seats[role]; if (seat?.screen !== screen) throw new RequestProblem(410, "This battle is open somewhere else.");
  if (body.on !== false) { seat.seen = Date.now(); if (seat.seen - seat.saved > SEEN_MS) { seat.saved = seat.seen; void db.execute(sql`UPDATE arena_seats SET seen_at = now() WHERE match_id = ${match}::uuid AND role = ${role}`).catch(quiet("seat")); } }

  const moves = (Array.isArray(body.send) ? body.send.slice(0, 40) : []).flatMap((m) => (m && typeof m === "object" && Number.isInteger(m.n) && m.n > 0 && m.n <= TOO_MANY && m.d && typeof m.d === "object" && !room.moves[role].has(m.n) ? [{ n: m.n as number, d: m.d as object }] : []));
  if (moves.length) {
    for (const m of moves) room.moves[role].set(m.n, m.d); for (const f of room.ears[foe]) f();
    void db.execute(sql`INSERT INTO arena_moves (match_id, role, n, body) VALUES ${sql.join(moves.map((m) => sql`(${match}::uuid, ${role}, ${m.n}, ${JSON.stringify(m.d)}::jsonb)`), sql`, `)} ON CONFLICT DO NOTHING`).catch(quiet("moves"));
  }
  if (room.live && body.report && typeof body.report === "object") room.live = await reportArena(accountId, match, body.report as Record<string, unknown>);
  const fresh = () => { const L: { n: number; d: object }[] = []; for (let n = from + 1; L.length < 80; n++) { const d = room.moves[foe].get(n); if (!d) break; L.push({ n, d }); } return L; };
  let rows = fresh(); const wait = whole(body.wait, 1000);
  if (!rows.length && wait) { await new Promise<void>((ok) => { const ears = room.ears[role], done = () => { clearTimeout(late); ears.delete(done); ok(); }, late = setTimeout(done, wait); ears.add(done); }); rows = fresh(); }
  sync(room);
  const gone = Math.max(0, Math.round(Date.now() - (room.seats[foe]?.seen ?? room.startedAt + 20_000)));
  if (room.live && body.claim === true && gone > AWAY_MS) room.live = await claimArena(accountId, match);
  return { role, moves: rows, away: gone, live: room.live };
}
