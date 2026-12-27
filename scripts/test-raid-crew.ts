/** Real captains in one Imu raid, against a disposable local database. DATABASE_URL=postgresql://...127.0.0.1... NEXT_PUBLIC_TREASURE_UPDATE=on npx tsx scripts/test-raid-crew.ts */
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { sql } from "drizzle-orm";
import { db } from "../src/db";
import { accounts } from "../src/db/schema";
import { raidCrew } from "../src/lib/raid-crew-server";
import { CREW_SECONDS, type CrewReply } from "../src/lib/raid-crew";
import { IMU_FIGHT_VERSION } from "../src/lib/raid-boss";
import { parseEntries } from "../src/lib/daily";
import type { Scene } from "../src/components/ranked/raid/scene";
import type { RaidSound } from "../src/components/ranked/raid/sound";
import * as R from "../src/components/ranked/raid/rules";
assert.match(process.env.DATABASE_URL ?? "", /127\.0\.0\.1|localhost/, "only ever a local database");
const W = globalThis as unknown as Record<string, unknown>, still: object = new Proxy(function () {} as object, { get: (_, k) => (k === "width" || k === "height" ? 10 : k === "toDataURL" ? () => "" : still), apply: () => still }); W.window = { setTimeout, clearTimeout, addEventListener() {}, removeEventListener() {}, matchMedia: () => ({ matches: false }) }; W.document = { createElement: () => still };
const rest = (ms: number) => new Promise((r) => setTimeout(r, ms));
async function main() {
const names = ["Ana", "Bo", "Cy", "Di", "Ed"], who = names.map((n) => ({ id: randomUUID(), name: `${n}${randomUUID().slice(0, 6)}`, screen: randomUUID().slice(0, 12) }));
await db.insert(accounts).values(who.map((w) => ({ id: w.id, username: w.name, usernameKey: `rc-${w.id.slice(0, 12)}`, passwordHash: "test" })));
type Who = (typeof who)[number]; const build = randomUUID().slice(0, 12), join = async (w: Who, b = build) => (await raidCrew(w.id, w.name, { action: "join", screen: w.screen, fight: IMU_FIGHT_VERSION, build: b })) as CrewReply, poll = async (w: Who, crew: string, x: object = {}) => (await raidCrew(w.id, w.name, { action: "poll", crew, screen: w.screen, from: 0, ...x })) as CrewReply, no = (p: Promise<unknown>, re: RegExp) => assert.rejects(p, re);
const age = (crew: string, s: number) => db.execute(sql`UPDATE raid_crews SET closes_at = closes_at - ${s} * interval '1 second' WHERE id = ${crew}::uuid`), [a, b, c, d, e] = who;

// ---- the minute before
let r = await join(a); assert.equal(r.status, "open"); assert.equal(r.seats.length, 1); assert.ok(r.left > (CREW_SECONDS - 3) * 1000 && r.left <= CREW_SECONDS * 1000, "a full minute"); const c1 = r.crew;
await age(c1, 40); r = await poll(a, c1); assert.ok(r.left < 21_000); r = await join(b); assert.equal(r.crew, c1, "the second captain lands in the same lobby"); assert.ok(r.left > 57_000, "and the first arrival starts a fresh minute"); assert.deepEqual(r.seats.map((s) => s.name), [a.name, b.name]);
await age(c1, 30); r = await join(c); assert.equal(r.crew, c1); assert.ok(r.left < 31_000, "after that the clock is left alone"); r = await join(d); assert.equal(r.seats.length, 4); r = await join(e); assert.notEqual(r.crew, c1, "four is the most"); await raidCrew(e.id, e.name, { action: "leave", crew: r.crew, screen: e.screen });
await raidCrew(d.id, d.name, { action: "leave", crew: c1, screen: d.screen }); await no(poll(d, c1), /no longer/); r = await poll(a, c1, { ready: true }); assert.equal(r.status, "open", "one ready of three isn't enough"); r = await poll(b, c1, { ready: true }); r = await poll(c, c1, { ready: true }); assert.equal(r.status, "going", "all ready starts it"); r = await join(d); assert.notEqual(r.crew, c1, "nobody walks into a fight"); await raidCrew(d.id, d.name, { action: "leave", crew: r.crew, screen: d.screen });
// alone: never by the clock, only by choice
r = await join(d); const solo = r.crew; await age(solo, 70); await rest(950); r = await poll(d, solo); assert.equal(r.status, "open", "the clock never sends anyone in alone"); assert.equal(r.left, 0); r = await poll(d, solo, { more: true }); assert.ok(r.left > 57_000, "another minute"); await age(solo, 70); r = await join(e); assert.equal(r.crew, solo, "a waiting captain can still be found"); assert.ok(r.left > 57_000); await age(solo, 61); await rest(950); r = await poll(d, solo); assert.equal(r.status, "going", "with company the clock starts it");
r = await join(d); await raidCrew(d.id, d.name, { action: "poll", crew: r.crew, screen: d.screen, from: 0, ready: true }); r = await poll(d, r.crew); assert.equal(r.status, "going", "ready, alone"); const tab = await join({ ...d, screen: "another-tab" }); await no(poll(d, r.crew), /lost touch/); await raidCrew(d.id, d.name, { action: "leave", crew: tab.crew, screen: "another-tab" });
const other = await join(e, "older-build"); r = await join(a); assert.notEqual(r.crew, other.crew, "only the same questions can fight together"); for (const w of [a, e]) await raidCrew(w.id, w.name, { action: "leave", crew: w === a ? r.crew : other.crew, screen: w.screen });
// the list: first word counts, orders match, nobody can write for someone else
r = await join(a); const c2 = r.crew; await join(b); await join(c); for (const w of [a, b, c]) await poll(w, c2, { ready: true }); await Promise.all([poll(a, c2, { send: [{ k: 0, d: {} }] }), poll(b, c2, { send: [{ k: 0, d: {} }, { k: 1, d: { t: "x", skip: true } }] }), poll(c, c2, { send: [{ k: 0, d: {} }] })]); await poll(b, c2, { send: [{ k: 1, d: { t: "changed" } }] }); const [la, lb] = [await poll(a, c2), await poll(b, c2)]; assert.deepEqual(la.log, lb.log); assert.deepEqual(la.log.map((l) => l.n), [1, 2, 3, 4]); assert.deepEqual(la.log.find((l) => l.k === 1)!.d, { t: "x" });
// a frozen screen is skipped once, then left behind; a vanished one is dropped
await poll(a, c2, { send: [{ k: 1, d: {} }] }); await db.execute(sql`UPDATE raid_crew_log SET created_at = created_at - interval '40 seconds' WHERE crew_id = ${c2}::uuid`); await rest(950); await poll(c, c2); r = await poll(a, c2); assert.ok(r.log.some((l) => l.seat === 2 && l.k === 1 && l.d.skip)); await poll(a, c2, { send: [{ k: 2, d: {} }] }); await poll(b, c2, { send: [{ k: 2, d: {} }] }); await db.execute(sql`UPDATE raid_crew_log SET created_at = created_at - interval '40 seconds' WHERE crew_id = ${c2}::uuid`); await rest(950); r = await poll(a, c2); assert.ok(r.seats[2].gone && r.log.some((l) => l.seat === 2 && l.k === null)); await no(poll(c, c2), /lost touch/);
await db.execute(sql`UPDATE raid_crew_seats SET seen_at = now() - interval '20 seconds' WHERE crew_id = ${c2}::uuid AND account_id = ${b.id}::uuid`); await rest(950); r = await poll(a, c2); assert.ok(r.seats[1].gone);
// someone with no attempts left can't take a place
await db.execute(sql`INSERT INTO raid_runs (account_id, boss) SELECT ${e.id}::uuid, 'imu-3'`); await no(join(e), /used today/); await db.execute(sql`DELETE FROM raid_runs WHERE account_id = ${e.id}::uuid`);
console.log("lobby and list: all good");

// ---- whole fights, each screen on its own, all through the real server code
const { Fight } = await import("../src/components/ranked/raid/fight"), { CrewLink } = await import("../src/components/ranked/raid/crew");
const scene = () => { const s: Record<string, unknown> = { actors: [], fx: [], tw: [], wrap: { clientHeight: 700, clientWidth: 390 }, imu: {}, motes: { burst() {}, rubble() {} }, st: {}, cam: {} }; return new Proxy(s, { get: (t, k: string) => { if (k in t) return t[k]; if (k === "addActor") return async (id: string, name: string) => { const a = { id, name, img: { height: 10 }, fw: 10, h: 40, x: 0, y: 0, hx: 0, hy: 0, lift: 0 }; (t.actors as object[]).push(a); return a; }; if (k === "mid" || k === "heart") return () => [0, 0]; if (k === "attack") return (_: unknown, __: unknown, ___: unknown, f: () => void) => { f(); return { at: 0.2, len: 0.4 }; }; if (k === "release") return (_: unknown, L: unknown[], __: unknown, f: (i: number) => void) => { L.forEach((_x, i) => f(i)); return 0.9; }; if (k === "later") return () => undefined; if (k === "tell") return (_: string, __: unknown, ___: number, m: string) => { t.told = m; }; return () => 2; }, set: (t, k: string, v) => { t[k] = v; return true; } }) as unknown as Scene; };
const sound = new Proxy({}, { get: () => () => undefined, set: () => true }) as unknown as RaidSound;
async function raid(L: Who[], skill: number, quitAt = 0, frozen = false) {
  const seed = randomUUID().slice(0, 12), links = [] as InstanceType<typeof CrewLink>[], logs: string[][] = L.map(() => []), out: string[] = []; const F = [] as InstanceType<typeof Fight>[];
  for (const w of L) { const l = new CrewLink(IMU_FIGHT_VERSION, seed, async (b) => { await rest(Math.random() * 12); try { return { status: 200, data: (await raidCrew(w.id, w.name, { ...b, screen: b.screen })) as CrewReply }; } catch (x) { return { status: (x as { status?: number }).status ?? 500, data: { error: (x as Error).message } as never }; } }); await l.join(); links.push(l); }
  L.forEach((w, i) => { let last = ""; const f = new Fight(scene(), sound, { startForm: 0, immortal: false, captain: { id: "luffy", name: w.name, color: "#fff" }, crew: links[i], cut: (why) => { out[i] = `cut: ${why}`; } }, () => { const v = f.v; if (v.stage === "won" || v.stage === "lost") out[i] = v.stage; const now = `${v.round} ${v.question}`; if (v.stage === "question" && now !== last) { last = now; logs[i].push(`${now} | ${v.form} ${v.hp}/${v.maxHp} | ${v.fighters.map((x) => `${x.seat}:${x.hearts}${x.thrall ? `T${x.will}` : ""}s${x.streak}r${x.returns}`).join(" ")}`); } }); F.push(f); void f.run(); });
  const did = L.map(() => ""), t0 = Date.now(); let dead = -1;
  while (Date.now() - t0 < 170_000 && F.some((_, i) => !out[i])) {
    await rest(4); for (let i = 0; i < L.length; i++) { if (out[i] && !F[i].dead) continue; const f = F[i], v = f.v; if (f.dead || i === dead) continue; f.tick(0.1); await Promise.resolve(); const me = v.fighters.find((x) => x.you); if (!me) continue;
      if (v.stage === "lobby" && v.fighters.length === L.length && !me.ready) f.ready(true); const key = `${v.stage}${v.round}${v.combo}${v.feint}`; if (did[i] === key) continue;
      if (v.stage === "question" && v.left < v.total - 0.5 - i * 0.7) { did[i] = key; if (Math.random() < 0.94) { const q = (f as unknown as { q: Parameters<typeof parseEntries>[0] }).q, E = parseEntries(q), T = ["common", "uncommon", "rare", "epic"].slice(skill > 0.9 ? 3 : 1), P = E.filter((x) => T.includes(x.tier)); if (P.length) f.answer(P[Math.floor(Math.random() * P.length)].name); } }
      if (v.stage === "pick" && !me.thrall) { did[i] = key; f.choose(v.picks.at(Math.random() < 0.5 ? 0 : -1)!); }
      if (v.stage === "read" && v.combo && !me.thrall && v.left < v.total * 0.6) { did[i] = key; const told = (f.s as unknown as { told: R.Move }).told; f.move(Math.random() < skill ? told : R.MOVES[Math.floor(Math.random() * 4)].id); }
      if (v.stage === "clash") f.tap(); }
    if (quitAt && dead < 0 && F[0].v.round === quitAt && F[0].v.stage === "question") { dead = L.length - 1; out[dead] = "quit"; if (frozen) { (links[dead] as unknown as { ask: unknown }).ask = () => new Promise(() => {}); await db.execute(sql`UPDATE raid_crew_seats SET seen_at = now() - interval '20 seconds' WHERE account_id = ${L[dead].id}::uuid AND NOT gone`); } else await links[dead].leave(); }
  }
  const on = L.map((_, i) => i).filter((i) => i !== dead), A = logs[on[0]]; for (const i of on.slice(1)) assert.deepEqual(logs[i], A, `screen ${i} saw another fight`); assert.ok(on.every((i) => out[i] === out[on[0]]), out.join()); assert.ok(out[on[0]] === "won" || out[on[0]] === "lost", String(out[on[0]])); for (const f of F) f.stop(); for (const [i, l] of links.entries()) if (!(frozen && i === dead)) await l.leave();
  if (quitAt) assert.ok(A.some((x) => x.split("|")[2].trim().split(" ").length === L.length - 1), "the crew got smaller"); return `${L.length} captains, ${out[on[0]]} after ${A.length} rounds: ${A.at(-1)!.split("|").slice(1).join("|")}`;
}
for (const [L, k, q, fz] of [[[a, b, c, d], 0.97, 0, false], [[a, b], 0.97, 0, false], [[a, b, c], 0.7, 0, false], [[a, b, c, d], 0.6, 0, false], [[a, b, c], 0.8, 4, false], [[a, b], 0.8, 3, true], [[d], 0.8, 0, false]] as [Who[], number, number, boolean][]) console.log(await raid(L, k, q, fz));
await db.execute(sql`DELETE FROM captain_accounts WHERE id IN (${sql.join(who.map((w) => sql`${w.id}::uuid`), sql`, `)})`); console.log("Imu crews: lobby, order, dropouts and matching screens all hold."); process.exit(0);
}
void main().catch((x) => { console.error(x); process.exit(1); });
