import { sql } from "drizzle-orm";
import { db } from "@/db";
import { RequestProblem } from "./account-server";
import { equippedCharacterFor } from "./crew-server";
import { IMU_FIGHT, IMU_FIGHT_VERSION } from "./raid-boss";
import { raidState } from "./raid-server";
import { CREW_DOOR_MS, CREW_MAX, CREW_SECONDS, FIGHT_GONE_MS, LOAD_MS, LOBBY_GONE_MS, STEP_MS, type CrewLine, type CrewReply, type CrewSeat } from "./raid-crew";

/**
 * Lets captains gather for a minute and then fight side by side. Every screen plays the whole raid from the same dice; what
 * each captain does goes into one numbered list here, and a step only counts once everyone's part of it is in that list.
 * All of it lives in the database, so a restart costs a moment and never a raid.
 */
let ready: Promise<unknown> | null = null;
const ensure = () => (ready ??= db.execute(sql.raw(`
  CREATE TABLE IF NOT EXISTS raid_crews (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    boss varchar(16) NOT NULL,
    build varchar(40) NOT NULL,
    status varchar(8) NOT NULL DEFAULT 'open',
    created_at timestamptz NOT NULL DEFAULT now(),
    closes_at timestamptz NOT NULL
  );
  CREATE TABLE IF NOT EXISTS raid_crew_seats (
    crew_id uuid NOT NULL REFERENCES raid_crews(id) ON DELETE CASCADE,
    seat integer NOT NULL,
    account_id uuid NOT NULL REFERENCES captain_accounts(id) ON DELETE CASCADE,
    name varchar(40) NOT NULL,
    character_id varchar(60) NOT NULL,
    screen varchar(40) NOT NULL,
    ready boolean NOT NULL DEFAULT false,
    gone boolean NOT NULL DEFAULT false,
    seen_at timestamptz NOT NULL DEFAULT now(),
    PRIMARY KEY (crew_id, seat)
  );
  CREATE TABLE IF NOT EXISTS raid_crew_log (
    crew_id uuid NOT NULL REFERENCES raid_crews(id) ON DELETE CASCADE,
    n integer NOT NULL,
    seat integer NOT NULL,
    k integer,
    body jsonb NOT NULL,
    created_at timestamptz NOT NULL DEFAULT now(),
    PRIMARY KEY (crew_id, n)
  );
  CREATE UNIQUE INDEX IF NOT EXISTS raid_crew_log_step_idx ON raid_crew_log(crew_id, seat, k) WHERE k IS NOT NULL;
  CREATE INDEX IF NOT EXISTS raid_crews_open_idx ON raid_crews(status, closes_at);
  CREATE INDEX IF NOT EXISTS raid_crew_seats_account_idx ON raid_crew_seats(account_id);
  ALTER TABLE raid_crews ENABLE ROW LEVEL SECURITY;
  ALTER TABLE raid_crew_seats ENABLE ROW LEVEL SECURITY;
  ALTER TABLE raid_crew_log ENABLE ROW LEVEL SECURITY
`)).catch((e) => { ready = null; throw e; }));

type Tx = Parameters<Parameters<typeof db.transaction>[0]>[0];
interface Row { id: string; status: "open" | "going"; left: number }
interface SeatRow extends Record<string, unknown> { seat: number; account: string; name: string; character: string; screen: string; ready: boolean; gone: boolean; quiet: number }
/** Who is waiting for news of a crew on this server, and what each captain is doing this instant. */
const mem = ((globalThis as unknown as { __luffillionCrews?: { ears: Map<string, Set<() => void>>; now: Map<string, { t: number; v: Record<number, number> }>; checked: Map<string, number> } }).__luffillionCrews ??= { ears: new Map(), now: new Map(), checked: new Map() });
const wake = (crew: string) => { for (const f of [...(mem.ears.get(crew) ?? [])]) f(); };
const uuid = (v: unknown): v is string => typeof v === "string" && /^[0-9a-f-]{36}$/i.test(v), whole = (v: unknown, max: number) => Math.max(0, Math.min(max, Math.floor(Number(v) || 0)));

const lock = async (tx: Tx, crew: string): Promise<Row | null> => { const { rows: [r] } = await tx.execute<{ id: string; status: "open" | "going"; left: number }>(sql`SELECT id, status, (extract(epoch FROM closes_at - now()) * 1000)::float8 AS left FROM raid_crews WHERE id = ${crew}::uuid FOR UPDATE`); return r ?? null; };
const seatsOf = async (tx: Pick<Tx, "execute">, crew: string) => (await tx.execute<SeatRow>(sql`SELECT seat, account_id AS account, name, character_id AS character, screen, ready, gone, (extract(epoch FROM now() - seen_at) * 1000)::float8 AS quiet FROM raid_crew_seats WHERE crew_id = ${crew}::uuid ORDER BY seat`)).rows;
const write = (tx: Tx, crew: string, seat: number, k: number | null, d: object) => tx.execute(sql`INSERT INTO raid_crew_log (crew_id, n, seat, k, body) SELECT ${crew}::uuid, coalesce(max(n), 0) + 1, ${seat}, ${k}, ${JSON.stringify(d)}::jsonb FROM raid_crew_log WHERE crew_id = ${crew}::uuid HAVING ${k}::int IS NULL OR NOT EXISTS (SELECT 1 FROM raid_crew_log WHERE crew_id = ${crew}::uuid AND seat = ${seat} AND k = ${k}::int)`);
async function drop(tx: Tx, crew: string, seat: number) { await tx.execute(sql`UPDATE raid_crew_seats SET gone = true WHERE crew_id = ${crew}::uuid AND seat = ${seat}`); await write(tx, crew, seat, null, { left: true }); }

/** Clears away captains who vanished, starts the raid when it is time, and never lets one frozen screen hold up the rest. */
async function tend(crew: string, force = false) {
  const last = mem.checked.get(crew) ?? 0; if (!force && Date.now() - last < 900) return; mem.checked.set(crew, Date.now()); if (mem.checked.size > 500) for (const [k, t] of mem.checked) if (Date.now() - t > 600_000) { mem.checked.delete(k); mem.now.delete(k); }
  const moved = await db.transaction(async (tx) => {
    const c = await lock(tx, crew); if (!c) return false; let L = await seatsOf(tx, crew), any = false;
    if (c.status === "open") {
      for (const s of L) if (s.quiet > LOBBY_GONE_MS) { await tx.execute(sql`DELETE FROM raid_crew_seats WHERE crew_id = ${crew}::uuid AND seat = ${s.seat}`); any = true; } L = L.filter((s) => s.quiet <= LOBBY_GONE_MS);
      if (!L.length) { await tx.execute(sql`DELETE FROM raid_crews WHERE id = ${crew}::uuid`); return true; }
      // Alone, only the captain decides to go. With company it starts when all are ready, or when the minute is up.
      if (L.every((s) => s.ready) || (L.length > 1 && c.left <= 0)) { await tx.execute(sql`UPDATE raid_crews SET status = 'going' WHERE id = ${crew}::uuid`); return true; }
      return any;
    }
    for (const s of L) if (!s.gone && s.quiet > FIGHT_GONE_MS) { await drop(tx, crew, s.seat); s.gone = true; any = true; }
    const here = L.filter((s) => !s.gone); if (here.length < 2) return any;
    const { rows: [step] } = await tx.execute<{ k: number; age: number; seats: number[] }>(sql`SELECT k, (extract(epoch FROM now() - min(created_at)) * 1000)::float8 AS age, array_agg(seat) AS seats FROM raid_crew_log WHERE crew_id = ${crew}::uuid AND k IS NOT NULL GROUP BY k ORDER BY k DESC LIMIT 1`);
    if (step && step.age > (step.k === 0 ? LOAD_MS : STEP_MS)) for (const s of here) if (!step.seats.includes(s.seat)) {
      const { rows: [was] } = await tx.execute<{ skip: boolean | null }>(sql`SELECT (body->>'skip')::boolean AS skip FROM raid_crew_log WHERE crew_id = ${crew}::uuid AND seat = ${s.seat} AND k = ${step.k - 1}`);
      if (step.k === 0 || was?.skip) await drop(tx, crew, s.seat); else await write(tx, crew, s.seat, step.k, { skip: true }); any = true;
    }
    return any;
  });
  if (moved) wake(crew);
}

async function join(accountId: string, name: string, screen: string, build: string) {
  await ensure(); const [s, character] = await Promise.all([raidState(accountId), equippedCharacterFor(accountId)]);
  if (!s.open) throw new RequestProblem(410, "Imu has left. This raid is over."); if (s.left === 0) throw new RequestProblem(403, "You have used today's raid attempt. Come back tomorrow, or get the Season II Pass for unlimited attempts.");
  const crew = await db.transaction(async (tx) => {
    await tx.execute(sql`SELECT pg_advisory_xact_lock(hashtext('raid-crew-join'))`);
    // Whoever is still sitting somewhere from another tab or an earlier visit gets up first.
    const { rows: old } = await tx.execute<{ crew: string; seat: number; status: string }>(sql`SELECT s.crew_id AS crew, s.seat, c.status FROM raid_crew_seats s JOIN raid_crews c ON c.id = s.crew_id WHERE s.account_id = ${accountId}::uuid AND NOT s.gone AND c.created_at > now() - interval '3 hours'`);
    for (const o of old) { const c = await lock(tx, o.crew); if (!c) continue; if (c.status === "open") await tx.execute(sql`DELETE FROM raid_crew_seats WHERE crew_id = ${o.crew}::uuid AND seat = ${o.seat}`); else await drop(tx, o.crew, o.seat); }
    const { rows: open } = await tx.execute<{ id: string }>(sql`
      SELECT c.id FROM raid_crews c JOIN raid_crew_seats s ON s.crew_id = c.id AND s.seen_at > now() - ${LOBBY_GONE_MS} * interval '1 millisecond'
      WHERE c.status = 'open' AND c.boss = ${IMU_FIGHT} AND c.build = ${build} AND c.created_at > now() - interval '1 hour'
      GROUP BY c.id, c.closes_at HAVING count(*) < ${CREW_MAX} AND (count(*) = 1 OR c.closes_at > now() + ${CREW_DOOR_MS} * interval '1 millisecond') ORDER BY count(*) DESC, c.closes_at LIMIT 5`);
    for (const o of open) {
      const c = await lock(tx, o.id); if (!c || c.status !== "open") continue; const L = await seatsOf(tx, o.id), here = L.filter((x) => x.quiet <= LOBBY_GONE_MS); if (!here.length || here.length >= CREW_MAX) continue;
      for (const x of L) if (x.quiet > LOBBY_GONE_MS) await tx.execute(sql`DELETE FROM raid_crew_seats WHERE crew_id = ${o.id}::uuid AND seat = ${x.seat}`);
      const seat = [0, 1, 2, 3].find((i) => !here.some((x) => x.seat === i))!; await tx.execute(sql`INSERT INTO raid_crew_seats (crew_id, seat, account_id, name, character_id, screen) VALUES (${o.id}::uuid, ${seat}, ${accountId}::uuid, ${name}, ${character}, ${screen})`);
      // The first to arrive starts a fresh minute, so there is time for more.
      if (here.length === 1) await tx.execute(sql`UPDATE raid_crews SET closes_at = now() + ${CREW_SECONDS} * interval '1 second' WHERE id = ${o.id}::uuid`); return o.id;
    }
    const { rows: [n] } = await tx.execute<{ id: string }>(sql`INSERT INTO raid_crews (boss, build, closes_at) VALUES (${IMU_FIGHT}, ${build}, now() + ${CREW_SECONDS} * interval '1 second') RETURNING id`);
    await tx.execute(sql`INSERT INTO raid_crew_seats (crew_id, seat, account_id, name, character_id, screen) VALUES (${n.id}::uuid, 0, ${accountId}::uuid, ${name}, ${character}, ${screen})`); return n.id;
  });
  if (Math.random() < 0.05) void db.execute(sql`DELETE FROM raid_crews WHERE created_at < now() - interval '1 day'`).catch(() => undefined); wake(crew); return crew;
}

async function look(crew: string, accountId: string, screen: string, from: number): Promise<CrewReply> {
  const [{ rows: [c] }, L, log] = await Promise.all([
    db.execute<{ status: "open" | "going"; left: number }>(sql`SELECT status, (extract(epoch FROM closes_at - now()) * 1000)::float8 AS left FROM raid_crews WHERE id = ${crew}::uuid`), seatsOf(db, crew),
    db.execute<{ n: number; seat: number; k: number | null; d: Record<string, unknown> }>(sql`SELECT n, seat, k, body AS d FROM raid_crew_log WHERE crew_id = ${crew}::uuid AND n > ${from} ORDER BY n LIMIT 200`),
  ]);
  const me = L.find((s) => s.account === accountId && s.screen === screen); if (!c || !me) throw new RequestProblem(410, "You're no longer in this lobby."); if (me.gone) throw new RequestProblem(410, "You lost touch with your crew, and they fought on without you.");
  return { crew, me: me.seat, status: c.status, left: Math.max(0, Math.round(c.left)), seats: L.map((s): CrewSeat => ({ seat: s.seat, name: s.name, character: s.character, ready: s.ready, gone: s.gone })), log: log.rows as CrewLine[], now: mem.now.get(crew)?.v ?? {} };
}
const face = (r: CrewReply) => `${r.status}${r.seats.map((s) => `${s.seat}${s.name}${s.ready ? 1 : 0}${s.gone ? 1 : 0}`).join()}`;

export async function raidCrew(accountId: string, name: string, body: Record<string, unknown>): Promise<CrewReply | { ok: true }> {
  const screen = String(body.screen ?? "").slice(0, 40); if (!screen) throw new RequestProblem(400, "Reload the page.");
  if (body.action === "join") { if (body.fight !== IMU_FIGHT_VERSION) throw new RequestProblem(409, "This raid was updated. Refresh the page to fight the real Imu."); const crew = await join(accountId, name.slice(0, 40), screen, String(body.build ?? "").slice(0, 40)); return look(crew, accountId, screen, 0); }
  if (!uuid(body.crew)) throw new RequestProblem(400, "Enter the raid first."); const crew = body.crew.toLowerCase(); await ensure();
  const mine = sql`crew_id = ${crew}::uuid AND account_id = ${accountId}::uuid AND screen = ${screen} AND NOT gone`;
  if (body.action === "leave") {
    await db.transaction(async (tx) => { const c = await lock(tx, crew); if (!c) return; const { rows: [s] } = await tx.execute<{ seat: number }>(sql`SELECT seat FROM raid_crew_seats WHERE ${mine}`); if (!s) return; if (c.status === "open") await tx.execute(sql`DELETE FROM raid_crew_seats WHERE ${mine}`); else await drop(tx, crew, s.seat); });
    wake(crew); await tend(crew, true); return { ok: true };
  }
  if (body.action !== "poll") throw new RequestProblem(400, "Unknown raid action.");
  const from = whole(body.from, 1e6), { rows: [s] } = await db.execute<{ seat: number }>(sql`UPDATE raid_crew_seats SET seen_at = now() WHERE ${mine} RETURNING seat`); let act = false;
  if (s && typeof body.ready === "boolean") { await db.execute(sql`UPDATE raid_crew_seats SET ready = ${body.ready} WHERE ${mine} AND EXISTS (SELECT 1 FROM raid_crews WHERE id = ${crew}::uuid AND status = 'open')`); act = true; }
  // Nobody came: another minute, for as long as they like to wait.
  if (s && body.more === true) { await db.execute(sql`UPDATE raid_crews SET closes_at = now() + ${CREW_SECONDS} * interval '1 second' WHERE id = ${crew}::uuid AND status = 'open' AND (SELECT count(*) FROM raid_crew_seats WHERE crew_id = ${crew}::uuid) = 1`); act = true; }
  if (s && Number.isFinite(body.now)) { const m = mem.now.get(crew) ?? { t: 0, v: {} }; m.t = Date.now(); m.v[s.seat] = whole(body.now, 5000); mem.now.set(crew, m); }
  const send = (Array.isArray(body.send) ? body.send.slice(0, 20) : []).filter((m) => m && typeof m === "object" && Number.isInteger(m.k) && m.k >= 0 && m.k < 2000 && m.d && typeof m.d === "object" && JSON.stringify(m.d).length < 400);
  if (s && send.length) { await db.transaction(async (tx) => { const c = await lock(tx, crew); if (c?.status !== "going") return; const { rows: [still] } = await tx.execute<{ seat: number }>(sql`SELECT seat FROM raid_crew_seats WHERE ${mine}`); if (still) for (const m of send) { const d = { ...m.d }; delete d.skip; delete d.left; await write(tx, crew, still.seat, m.k, d); } }); wake(crew); }
  await tend(crew, act); let r = await look(crew, accountId, screen, from); if (act) wake(crew);
  const wait = whole(body.wait, 1000), seen = String(body.seen ?? "");
  if (wait && !r.log.length && face(r) === seen) {
    await new Promise<void>((ok) => { let ears = mem.ears.get(crew); if (!ears) mem.ears.set(crew, (ears = new Set())); const set = ears, done = () => { clearTimeout(late); set.delete(done); if (!set.size && mem.ears.get(crew) === set) mem.ears.delete(crew); ok(); }, late = setTimeout(done, wait); set.add(done); });
    r = await look(crew, accountId, screen, from);
  }
  return r;
}
export const crewFace = face;
