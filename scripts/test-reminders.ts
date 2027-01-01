/** npx tsx scripts/test-reminders.ts  (needs a local DATABASE_URL) */
import assert from "node:assert/strict";
import crypto from "node:crypto";
import { createRequire } from "node:module";
import { sql } from "drizzle-orm";
import webpush from "web-push";
import { db } from "../src/db";
import { bellPush, bellsDue, isPushAddress, isZone, voyageDue } from "../src/lib/reminders";
import { readReminder, reminderKey, saveReminder, sendDue, type Sender } from "../src/lib/reminders-server";
import { todayKey } from "../src/lib/daily";

const ece = createRequire(import.meta.url)("http_ece") as { decrypt: (b: Buffer, o: object) => Buffer };
if (!/127\.0\.0\.1|localhost/.test(process.env.DATABASE_URL ?? "")) throw new Error("Only against a local database.");
async function main() {
  const H = 3_600_000, e = { starts: 100 * H, finals: 124 * H, ends: 148 * H };
  assert.deepEqual(bellsDue(e, 99 * H + 1), ["soon"]); assert.deepEqual(bellsDue(e, 98 * H), []); assert.deepEqual(bellsDue(e, 100 * H), ["open"]); assert.deepEqual(bellsDue(e, 110 * H), []); assert.deepEqual(bellsDue(e, 124 * H + 1), ["finals"]); assert.deepEqual(bellsDue(e, 147 * H + 1), ["last"]); assert.deepEqual(bellsDue(e, 148 * H + 180_000), ["over"]);
  assert.equal(bellPush("last", false, true), null); assert.match(bellPush("finals", true, true)!.title, /You made the finals/);
  const six = Date.parse("2027-01-05T23:10:00Z"); assert.ok(voyageDue(18, six, "America/New_York")); assert.ok(!voyageDue(18, six, "Europe/London")); assert.ok(voyageDue(23, six, "Europe/London")); assert.ok(voyageDue(23, Date.parse("2027-01-05T05:30:00Z"), "America/New_York"), "past midnight still counts");
  for (const u of ["http://fcm.googleapis.com/x", "https://evil.com/fcm.googleapis.com", "https://fcm.googleapis.com.evil.com/a", "https://127.0.0.1/", "https://fcm.googleapis.com:8443/a"]) assert.ok(!isPushAddress(u), u); assert.ok(isPushAddress("https://web.push.apple.com/abc") && isPushAddress("https://fcm.googleapis.com/fcm/send/a")); assert.ok(!isZone("Mars/Base") && isZone("Asia/Kolkata"));

  const ecdh = crypto.createECDH("prime256v1"); ecdh.generateKeys(); const auth = crypto.randomBytes(16), p256dh = ecdh.getPublicKey("base64url"), at = (n: number) => `https://fcm.googleapis.com/fcm/send/test-${process.pid}-${n}`, sub = (n: number) => ({ endpoint: at(n), keys: { p256dh, auth: auth.toString("base64url") } });
  const key = await reminderKey(); assert.equal(Buffer.from(key, "base64url").length, 65); assert.equal(await reminderKey(), key);
  await db.execute(sql`DELETE FROM reminders`);
  const was = (await db.execute<Record<string, string>>(sql`SELECT starts_at::text AS s, finals_at::text AS f, ends_at::text AS e FROM corrida_event WHERE id = 1`)).rows[0], now = Date.now(), zone = "America/New_York", hour = Number(new Intl.DateTimeFormat("en-US", { timeZone: zone, hour: "numeric", hourCycle: "h23" }).format(now)), day = todayKey(new Date(now));
  const ids = (await db.execute<{ id: string }>(sql`SELECT id FROM captain_accounts ORDER BY created_at LIMIT 2`)).rows.map((r) => r.id);
  await saveReminder({ accountId: ids[0], playerId: `account:${ids[0]}` }, { subscription: sub(1), zone, hour, voyage: true, tournaments: true });
  await saveReminder({ accountId: null, playerId: "guest-test" }, { subscription: sub(2), zone, hour, voyage: true, tournaments: false });
  await saveReminder({ accountId: ids[1], playerId: `account:${ids[1]}` }, { subscription: sub(3), zone, hour: (hour + 6) % 24, voyage: true, tournaments: true });
  await assert.rejects(saveReminder({ accountId: null, playerId: null }, { subscription: sub(4), zone, hour: 25, voyage: true, tournaments: false })); await assert.rejects(saveReminder({ accountId: null, playerId: null }, { subscription: { ...sub(4), endpoint: "https://127.0.0.1/a" }, zone, hour: 2, voyage: true, tournaments: false }));
  assert.deepEqual(await readReminder(at(1)), { voyage: true, hour, tournaments: true });
  const got: string[] = [], stub: Sender = async (to, what) => { got.push(`${to.endpoint.split("-").pop()}:${what.tag}`); return 201; };
  try {
    await db.execute(sql`UPDATE corrida_event SET starts_at = now() + interval '30 days', finals_at = now() + interval '31 days', ends_at = now() + interval '32 days'`);
    await db.execute(sql`DELETE FROM runs WHERE player_id = 'guest-test' OR account_id = ${ids[0]}::uuid AND day_key = ${day}`); await db.execute(sql`INSERT INTO runs (day_key, player_id, score, solved) VALUES (${day}, 'guest-test', 10, 1)`);
    const both = await Promise.all([sendDue(now, stub), sendDue(now, stub)]); assert.equal(both[0] + both[1], 1); assert.deepEqual(got, [`1:voyage-${day}`], "only the captain who has not played, and only once"); await sendDue(now, stub); assert.equal(got.length, 1);
    got.length = 0; await db.execute(sql`UPDATE corrida_event SET starts_at = now() + interval '40 minutes', finals_at = now() + interval '25 hours', ends_at = now() + interval '49 hours'`);
    await Promise.all([sendDue(now, stub), sendDue(now, stub)]); assert.deepEqual(got.sort(), ["1:corrida-soon", "3:corrida-soon"]); got.length = 0; await sendDue(now, stub); assert.equal(got.length, 0);
    await sendDue(now + 45 * 60_000, stub); assert.deepEqual(got.sort(), ["1:corrida-open", "3:corrida-open"]);
    await sendDue(now + 24 * H + 41 * 60_000 + H, async () => 410); const left = (await db.execute<{ endpoint: string }>(sql`SELECT endpoint FROM reminders`)).rows.length; assert.ok(left <= 1, "browsers that are gone are forgotten");
    await saveReminder({ accountId: null, playerId: "guest-test" }, { subscription: sub(2), off: true }); assert.equal(await readReminder(at(2)), null);
    // The message itself: signed with our key, and only this browser can open it.
    const { rows: [k] } = await db.execute<{ private_key: string }>(sql`SELECT private_key FROM push_keys`), q = webpush.generateRequestDetails(sub(1), JSON.stringify({ title: "Hello" }), { vapidDetails: { subject: "https://luffillion.com", publicKey: key, privateKey: k.private_key } });
    assert.deepEqual(JSON.parse(ece.decrypt(q.body as Buffer, { version: "aes128gcm", privateKey: ecdh, authSecret: auth.toString("base64url") }).toString()), { title: "Hello" });
  } finally { await db.execute(sql`UPDATE corrida_event SET starts_at = ${was.s}::timestamptz, finals_at = ${was.f}::timestamptz, ends_at = ${was.e}::timestamptz`); await db.execute(sql`DELETE FROM reminders`); await db.execute(sql`DELETE FROM runs WHERE player_id = 'guest-test'`); }
  console.log("reminders ok"); process.exit(0);
}
main().catch((e) => { console.error(e); process.exit(1); });
