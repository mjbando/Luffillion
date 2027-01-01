import { sql } from "drizzle-orm";
import webpush from "web-push";
import { db } from "@/db";
import { RequestProblem } from "./account-server";
import { ensureColosseumTables, readColosseum } from "./colosseum-server";
import { todayKey } from "./daily";
import { bellPush, bellsDue, isPushAddress, isZone, voyageDue, voyagePush, type Push, type ReminderChoice } from "./reminders";

/** Reminders are sent to a browser, not to a person: nothing is kept but its address, its keys and what it asked for. */
let ready: Promise<unknown> | null = null;
const ensureTables = () => (ready ??= (async () => {
  await ensureColosseumTables();
  await db.execute(sql`
    CREATE TABLE IF NOT EXISTS push_keys (id smallint PRIMARY KEY DEFAULT 1 CHECK (id = 1), public_key text NOT NULL, private_key text NOT NULL);
    CREATE TABLE IF NOT EXISTS reminders (
      endpoint text PRIMARY KEY, p256dh varchar(200) NOT NULL, auth varchar(80) NOT NULL,
      player_id varchar(64), account_id uuid REFERENCES captain_accounts(id) ON DELETE CASCADE,
      zone varchar(48) NOT NULL, voyage boolean NOT NULL, hour smallint NOT NULL, tournaments boolean NOT NULL,
      voyage_sent varchar(10), bells text[] NOT NULL DEFAULT '{}', fails smallint NOT NULL DEFAULT 0, created_at timestamptz NOT NULL DEFAULT now()
    );
    ALTER TABLE push_keys ENABLE ROW LEVEL SECURITY;
    ALTER TABLE reminders ENABLE ROW LEVEL SECURITY`);
  const k = webpush.generateVAPIDKeys(); await db.execute(sql`INSERT INTO push_keys (id, public_key, private_key) VALUES (1, ${k.publicKey}, ${k.privateKey}) ON CONFLICT DO NOTHING`);
  const { rows: [have] } = await db.execute<{ public_key: string; private_key: string }>(sql`SELECT public_key, private_key FROM push_keys WHERE id = 1`);
  return have;
})().catch((e) => { ready = null; throw e; })) as Promise<{ public_key: string; private_key: string }>;

export const reminderKey = async () => (await ensureTables()).public_key;
export async function readReminder(endpoint: unknown): Promise<ReminderChoice | null> {
  if (!isPushAddress(endpoint)) return null; await ensureTables(); const { rows: [r] } = await db.execute<ReminderChoice & Record<string, unknown>>(sql`SELECT voyage, hour::int AS hour, tournaments FROM reminders WHERE endpoint = ${endpoint}`); return r ? { voyage: r.voyage, hour: r.hour, tournaments: r.tournaments } : null;
}
export async function saveReminder(who: { accountId: string | null; playerId: string | null }, body: Record<string, unknown>): Promise<ReminderChoice | null> {
  const s = body.subscription as { endpoint?: unknown; keys?: { p256dh?: unknown; auth?: unknown } } | undefined; if (!isPushAddress(s?.endpoint)) throw new RequestProblem(400, "This browser can't be reminded."); await ensureTables();
  if (body.off === true) { await db.execute(sql`DELETE FROM reminders WHERE endpoint = ${s!.endpoint}`); return null; }
  const key = (v: unknown, n: number) => (typeof v === "string" && v.length <= n && /^[\w-]+=*$/.test(v) ? v : null), p = key(s!.keys?.p256dh, 200), a = key(s!.keys?.auth, 80), hour = Number(body.hour), voyage = body.voyage === true, tournaments = body.tournaments === true;
  if (!p || !a || !isZone(body.zone) || !Number.isInteger(hour) || hour < 0 || hour > 23 || (!voyage && !tournaments)) throw new RequestProblem(400, "Choose at least one reminder.");
  await db.execute(sql`
    INSERT INTO reminders (endpoint, p256dh, auth, player_id, account_id, zone, voyage, hour, tournaments) VALUES (${s!.endpoint}, ${p}, ${a}, ${who.playerId}, ${who.accountId}::uuid, ${body.zone}, ${voyage}, ${hour}, ${tournaments})
    ON CONFLICT (endpoint) DO UPDATE SET p256dh = excluded.p256dh, auth = excluded.auth, player_id = excluded.player_id, account_id = excluded.account_id, zone = excluded.zone, voyage = excluded.voyage, hour = excluded.hour, tournaments = excluded.tournaments, fails = 0`);
  return { voyage, hour, tournaments };
}

type Row = { endpoint: string; p256dh: string; auth: string };
export type Sender = (to: Row, what: Push) => Promise<number>;
const post: Sender = async (to, what) => {
  const k = await ensureTables(); try { const r = await webpush.sendNotification({ endpoint: to.endpoint, keys: { p256dh: to.p256dh, auth: to.auth } }, JSON.stringify(what), { vapidDetails: { subject: "https://luffillion.com", publicKey: k.public_key, privateKey: k.private_key }, TTL: 7200, urgency: "high", topic: what.tag.slice(0, 32), timeout: 10_000 }); return r.statusCode; }
  catch (e) { return e instanceof webpush.WebPushError ? e.statusCode : 0; }
};
/** Ten at a time. A browser that is gone is forgotten at once, and one that keeps failing after a while. */
async function deliver(L: readonly { row: Row; what: Push }[], send: Sender): Promise<number> {
  let n = 0, at = 0; await Promise.all(Array.from({ length: Math.min(10, L.length) }, async () => {
    while (at < L.length) { const { row, what } = L[at++], code = await send(row, what); if (code >= 200 && code < 300) { n++; continue; } await (code === 404 || code === 410 ? db.execute(sql`DELETE FROM reminders WHERE endpoint = ${row.endpoint}`) : db.execute(sql`WITH f AS (UPDATE reminders SET fails = fails + 1 WHERE endpoint = ${row.endpoint} RETURNING endpoint, fails) DELETE FROM reminders r USING f WHERE r.endpoint = f.endpoint AND f.fails > 12`)).catch(() => undefined); }
  })); return n;
}
const BATCH = 400;
/** Sends everything that is due. Each reminder is claimed in the database before it goes out, so nobody gets one twice, however many servers are running. */
export async function sendDue(now = Date.now(), send: Sender = post): Promise<number> {
  await ensureTables(); let sent = 0; const day = todayKey(new Date(now));
  const { rows: zones } = await db.execute<{ zone: string; hour: number }>(sql`SELECT DISTINCT zone, hour::int AS hour FROM reminders WHERE voyage AND voyage_sent IS DISTINCT FROM ${day}`), due = zones.filter((z) => voyageDue(z.hour, now, z.zone));
  if (due.length) {
    const { rows } = await db.execute<Row & { played: boolean }>(sql`
      UPDATE reminders r SET voyage_sent = ${day} WHERE r.endpoint IN (SELECT q.endpoint FROM reminders q WHERE q.voyage AND q.voyage_sent IS DISTINCT FROM ${day} AND (q.zone, q.hour) IN (${sql.join(due.map((z) => sql`(${z.zone}, ${z.hour})`), sql`, `)}) LIMIT ${BATCH} FOR UPDATE SKIP LOCKED)
      RETURNING r.endpoint, r.p256dh, r.auth, EXISTS (SELECT 1 FROM runs u WHERE u.day_key = ${day} AND (u.player_id = r.player_id OR u.account_id = r.account_id)) AS played`);
    sent += await deliver(rows.filter((r) => !r.played).map((row) => ({ row, what: voyagePush(day) })), send);
  }
  const { rows: [e] } = await db.execute<{ s: number; f: number; e: number }>(sql`SELECT (extract(epoch FROM starts_at) * 1000)::float8 AS s, (extract(epoch FROM finals_at) * 1000)::float8 AS f, (extract(epoch FROM ends_at) * 1000)::float8 AS e FROM corrida_event WHERE id = 1`); if (!e) return sent;
  for (const bell of bellsDue({ starts: e.s, finals: e.f, ends: e.e }, now)) {
    // The cut and the prizes are settled by whoever looks first, and this is somebody looking.
    if (bell === "finals" || bell === "over") await readColosseum(null, false); const tag = `${bell}@${e.s}`;
    const { rows } = await db.execute<Row & { drew: boolean; finalist: boolean }>(sql`
      UPDATE reminders r SET bells = (array_append(r.bells, ${tag}))[greatest(1, cardinality(r.bells) - 8):] WHERE r.endpoint IN (SELECT q.endpoint FROM reminders q WHERE q.tournaments AND NOT (${tag} = ANY(q.bells)) LIMIT ${BATCH} FOR UPDATE SKIP LOCKED)
      RETURNING r.endpoint, r.p256dh, r.auth, EXISTS (SELECT 1 FROM corrida_captains c WHERE c.account_id = r.account_id) AS drew, EXISTS (SELECT 1 FROM corrida_captains c WHERE c.account_id = r.account_id AND c.finalist) AS finalist`);
    sent += await deliver(rows.flatMap((row) => { const what = bellPush(bell, row.finalist, row.drew); return what ? [{ row, what }] : []; }), send);
  }
  return sent;
}
/** Looks once a minute for as long as the server runs. */
export function startReminders(): void {
  const g = globalThis as unknown as { __luffillionBells?: NodeJS.Timeout }; if (g.__luffillionBells) return; let busy = false;
  g.__luffillionBells = setInterval(() => { if (busy) return; busy = true; sendDue().catch((e) => console.error("reminders:", e instanceof Error ? e.message : e)).finally(() => { busy = false; }); }, 60_000); g.__luffillionBells.unref();
}
