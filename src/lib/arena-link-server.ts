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
// Someone waiting on this server hears at once; on another server they hear on their next ask.
const waiting = new Map<string, Set<() => void>>();
const nudge = (key: string) => { for (const f of waiting.get(key) ?? []) f(); };
const listen = (key: string, ms: number) => {
  let off = () => {}; const heard = new Promise<void>((ok) => {
    const set = waiting.get(key) ?? new Set<() => void>(); waiting.set(key, set);
    const done = () => { clearTimeout(late); set.delete(done); if (!set.size && waiting.get(key) === set) waiting.delete(key); ok(); }, late = setTimeout(done, ms);
    set.add(done); off = done;
  });
  return { heard, off };
};
const uuid = (v: unknown): v is string => typeof v === "string" && /^[0-9a-f-]{36}$/i.test(v), whole = (v: unknown, max: number) => Math.max(0, Math.min(max, Math.floor(Number(v) || 0)));
const TOO_MANY = 6000;

async function seatOf(accountId: string, match: string) {
  const { rows: [m] } = await db.execute<{ role: Role | null; status: string; open: boolean; bot: boolean }>(sql`
    SELECT CASE WHEN player1_id = ${accountId}::uuid THEN 'p1' WHEN player2_id = ${accountId}::uuid THEN 'p2' END AS role, status,
      (state->'arena') IS NOT NULL AS open, coalesce(state->>'mode', 'ranked') = 'bot' AS bot FROM ranked_matches WHERE id = ${match}::uuid`);
  if (!m?.role) throw new RequestProblem(404, "Match not found."); if (!m.open || m.bot) throw new RequestProblem(409, "This battle isn't shared."); return m as { role: Role; status: string };
}

export async function arenaLink(accountId: string, body: Record<string, unknown>) {
  if (!uuid(body.match)) throw new RequestProblem(400, "Invalid match."); await ensure();
  const match = body.match.toLowerCase(), screen = String(body.screen ?? "").slice(0, 40); if (!screen) throw new RequestProblem(400, "Reload the page.");
  const { role, status } = await seatOf(accountId, match), foe: Role = role === "p1" ? "p2" : "p1", from = whole(body.from, 1e6);
  if (body.join === true) {
    // The fight can't be picked up half way, so only the first screen gets the seat.
    await db.execute(sql`INSERT INTO arena_seats (match_id, role, screen) VALUES (${match}::uuid, ${role}, ${screen}) ON CONFLICT DO NOTHING`);
    if (Math.random() < 0.05) await db.execute(sql`DELETE FROM arena_moves WHERE created_at < now() - interval '6 hours'`);
  }
  const { rows: [seat] } = await db.execute<{ screen: string }>(body.on === false
    ? sql`SELECT screen FROM arena_seats WHERE match_id = ${match}::uuid AND role = ${role}`
    : sql`UPDATE arena_seats SET seen_at = now() WHERE match_id = ${match}::uuid AND role = ${role} AND screen = ${screen} RETURNING screen`);
  if (seat?.screen !== screen) throw new RequestProblem(410, "This battle is open somewhere else.");

  const moves = (Array.isArray(body.send) ? body.send.slice(0, 40) : []).flatMap((m) => (m && typeof m === "object" && Number.isInteger(m.n) && m.n > 0 && m.n <= TOO_MANY && m.d && typeof m.d === "object" ? [{ n: m.n as number, d: m.d as object }] : []));
  if (moves.length) {
    await db.execute(sql`INSERT INTO arena_moves (match_id, role, n, body) VALUES ${sql.join(moves.map((m) => sql`(${match}::uuid, ${role}, ${m.n}, ${JSON.stringify(m.d)}::jsonb)`), sql`, `)} ON CONFLICT DO NOTHING`);
    nudge(`${match}:${foe}`);
  }
  let live = status === "active";
  if (live && body.report && typeof body.report === "object") live = await reportArena(accountId, match, body.report as Record<string, unknown>);

  const read = async () => (await db.execute<{ n: number; body: unknown }>(sql`SELECT n, body FROM arena_moves WHERE match_id = ${match}::uuid AND role = ${foe} AND n > ${from} ORDER BY n LIMIT 80`)).rows;
  // Listening starts before the look, so a move that lands in between is not missed.
  const wait = whole(body.wait, 1000), ear = wait ? listen(`${match}:${role}`, wait) : null;
  let rows: { n: number; body: unknown }[]; try { rows = await read(); if (!rows.length && ear) { await ear.heard; rows = await read(); } } finally { ear?.off(); }
  const { rows: [away] } = await db.execute<{ ms: number }>(sql`
    SELECT (extract(epoch FROM now() - coalesce((SELECT seen_at FROM arena_seats WHERE match_id = ${match}::uuid AND role = ${foe}), to_timestamp(((state->'arena'->>'startedAt')::float8 + 20000) / 1000))) * 1000)::float8 AS ms FROM ranked_matches WHERE id = ${match}::uuid`);
  const gone = Math.max(0, Math.round(Number(away?.ms ?? 0)));
  if (live && body.claim === true && gone > AWAY_MS) live = await claimArena(accountId, match);
  return { role, moves: rows.map((r) => ({ n: r.n, d: r.body })), away: gone, live };
}
