/** The pack shop, the daily Locker, the Forge, and One in a Luffillion counting everywhere. Needs a local DATABASE_URL. `npx tsx scripts/test-davy-server.ts` */
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { sql } from "drizzle-orm";
import { db } from "../src/db";
import { PIRATES, type Rarity } from "../src/data/davy-roster";
import { FORGE, lockerRarity, PACK_PRICES } from "../src/lib/davy-deck";
import { deckAction, readDecks } from "../src/lib/davy-deck-server";
import { lockerAnswers, lockerQuestion } from "../src/lib/davy-locker";
import { todayKey } from "../src/lib/daily";
import { foundLuffillion, raidFinds } from "../src/lib/berries-server";
import { finishRaid } from "../src/lib/raid-server";
import { luffillionFinds, momentsEarned } from "../src/lib/ranked-moments";
import type { RankedMatchState } from "../src/lib/ranked-types";
void (async () => {
  if (!/127\.0\.0\.1|localhost/.test(process.env.DATABASE_URL ?? "")) throw new Error("local databases only");
  const A = randomUUID(), B = randomUUID(), no = (p: Promise<unknown>, m: RegExp) => assert.rejects(p, m), act = (b: Record<string, unknown>, id = A) => deckAction(id, b), coins = async () => Number((await db.execute<{ coins: number }>(sql`SELECT coins FROM captain_accounts WHERE id = ${A}::uuid`)).rows[0].coins), unlocked = async (id: string) => (await db.execute<{ a: string }>(sql`SELECT achievement_id AS a FROM achievement_unlocks WHERE account_id = ${id}::uuid`)).rows.map((r) => r.a);
  for (const id of [A, B]) await db.execute(sql`INSERT INTO captain_accounts (id, username, username_key, password_hash, coins) VALUES (${id}::uuid, ${"t" + id.slice(0, 8)}, ${"t" + id.slice(0, 8)}, 'x', 2000)`);
  try {
    // Nothing is open until the eight starting packs are.
    for (const b of [{ action: "buy", rarity: "common" }, { action: "locker-ask" }, { action: "forge", pirates: [] }]) await no(act(b), /starting packs/); assert.equal((await readDecks(A)).locker, null);
    let s = await readDecks(A); while (s.starting) { s = await act({ action: "open" }); s = await act({ action: "choose", pirate: s.offer!.cards[0] }); } assert.equal(s.crew.reduce((n, c) => n + c.n, 0), 8); assert.ok(s.decks.length);
    // The shop: paid for once, one of each a day, never on credit, even with two taps at once.
    await no(act({ action: "buy", rarity: "mythic" }), /Pick a pack/); await no(act({ action: "buy", rarity: "celestial" }), /Pick a pack/); const two = await Promise.allSettled([act({ action: "buy", rarity: "legendary" }), act({ action: "buy", rarity: "legendary" })]); assert.equal(two.filter((t) => t.status === "fulfilled").length, 1); assert.equal(await coins(), 2000 - PACK_PRICES.legendary);
    await no(act({ action: "buy", rarity: "epic" }), /enough berries/); assert.equal(await coins(), 500); s = await act({ action: "buy", rarity: "rare" }); assert.deepEqual([...s.shop.bought].sort(), ["legendary", "rare"]); assert.deepEqual(s.packs, ["rare", "legendary"]);
    s = await act({ action: "open" }); assert.equal(s.offer!.rarity, "rare"); s = await act({ action: "buy", rarity: "common" }); assert.deepEqual(s.packs, ["rare", "common", "legendary"], "an open pack stays first"); s = await act({ action: "choose", pirate: s.offer!.cards[0] }); for (const r of ["common", "legendary"]) { s = await act({ action: "open" }); assert.equal(s.offer!.rarity, r); assert.ok(s.offer!.cards.every((c) => PIRATES.get(c)!.rarity === r)); s = await act({ action: "choose", pirate: s.offer!.cards[0] }); } assert.equal(s.packs.length, 0); await no(act({ action: "open" }), /no packs/); assert.ok(s.shop.resets > Date.now() && s.shop.resets - Date.now() <= 90_000_000);
    await db.execute(sql`UPDATE davy_shop SET day = day - 1 WHERE account_id = ${A}::uuid`); assert.deepEqual((await readDecks(A)).shop.bought, []);
    // The Locker: today's rarity, one question, one prize, and nothing more until tomorrow.
    const r = lockerRarity(todayKey()); assert.equal(s.locker!.rarity, r); s = await act({ action: "locker-ask" }); assert.equal(s.locker!.stage, "asked"); const { rows: [q] } = await db.execute<{ q: string }>(sql`SELECT question AS q FROM davy_locker_days WHERE account_id = ${A}::uuid`); await act({ action: "locker-ask" }); assert.equal((await db.execute<{ q: string }>(sql`SELECT question AS q FROM davy_locker_days WHERE account_id = ${A}::uuid`)).rows[0].q, q.q, "asking again changed the question");
    s = await act({ action: "locker-answer", text: "zzz" }); assert.equal(s.locker!.said, "wrong"); s = await act({ action: "locker-answer", text: lockerAnswers(q.q)[0] }); assert.equal(s.locker!.stage, "open", lockerQuestion(q.q)!.prompt); assert.ok(s.locker!.cards.every((c) => PIRATES.get(c)!.rarity === r)); s = await act({ action: "locker-choose", pirate: s.locker!.cards[1] }); assert.equal(s.locker!.stage, "done"); await no(act({ action: "locker-choose", pirate: s.locker!.cards[0] }), /aren't in/); await no(act({ action: "locker-answer", text: lockerAnswers(q.q)[0] }), /already sunk/); assert.equal((await act({ action: "locker-ask" })).locker!.stage, "done");
    await db.execute(sql`UPDATE davy_locker_days SET day = day - 1 WHERE account_id = ${A}::uuid`); assert.equal((await readDecks(A)).locker!.stage, "sealed"); await act({ action: "locker-ask" }); await db.execute(sql`UPDATE davy_locker_days SET asked_at = now() - interval '20 seconds' WHERE account_id = ${A}::uuid AND taken IS NULL`); s = await readDecks(A); assert.equal(s.locker!.stage, "sunk"); await no(act({ action: "locker-answer", text: "x" }), /already sunk/);
    // The Forge, all the way up to a Celestial, taking exactly what it was given.
    const give = async (rarity: Rarity, n: number) => { const L = [...PIRATES.values()].filter((p) => p.rarity === rarity).slice(0, n).map((p) => p.id); for (const id of L) await db.execute(sql`INSERT INTO davy_crew (account_id, pirate) VALUES (${A}::uuid, ${id}) ON CONFLICT (account_id, pirate) DO UPDATE SET n = davy_crew.n + 1`); return L; }, total = (x: typeof s) => x.crew.reduce((n, c) => n + c.n, 0);
    for (const from of ["common", "uncommon", "rare", "epic", "legendary", "mythic"] as const) { const w = FORGE[from]!, L = [...(await give(from, w.n)), ...[]].slice(0, w.n); while (L.length < w.n) L.push(L[0]); const before = total(await readDecks(A)); await no(act({ action: "forge", pirates: L.slice(1) }), /takes/); s = await act({ action: "forge", pirates: L }); assert.equal(PIRATES.get(s.made!)!.rarity, w.to); assert.equal(total(s), before - w.n + 1); assert.ok(s.crew.some((c) => c.id === s.made && c.from === "the Forge")); assert.ok(s.decks.every((d) => d.pirates.every((p) => s.crew.some((c) => c.id === p))), "a deck kept somebody who was melted"); }
    const spare = await give("common", 3), race = await Promise.allSettled([act({ action: "forge", pirates: spare }), act({ action: "forge", pirates: spare })]); assert.ok(race.some((x) => x.status === "fulfilled")); assert.equal((await act({ action: "equip", slot: 0 })).made, undefined);
    await no(act({ action: "boss-start" }), /Unknown/);
    // One in a Luffillion: the ranked achievement and the captain's own badge, from any battle and from a raid.
    await foundLuffillion(db, [A, "~bot"]); assert.ok((await unlocked(A)).includes("one-in-a-luffillion") && (await unlocked(A)).some((a) => /luffillion$/.test(a) && a !== "one-in-a-luffillion")); await foundLuffillion(db, [A]);
    const st = (gold: number, mode: string) => ({ gameMode: mode, p1: { lives: 0 }, p2: { lives: 1 }, arena: { p1: { won: false, gold } } }) as unknown as RankedMatchState; for (const m of ["davyback", "roulette", "showdown"]) { assert.equal(luffillionFinds(st(2, m), "p1"), 2); assert.ok(momentsEarned(st(1, m), "p1", false, false, 3).includes("moment-impossible")); assert.ok(!momentsEarned(st(0, m), "p1", false, false, 3).length); }
    await finishRaid(B, randomUUID(), false).catch(() => undefined); const run = async (gold: number) => { const { rows: [x] } = await db.execute<{ id: string }>(sql`INSERT INTO raid_runs (account_id, boss) SELECT ${B}::uuid, boss FROM (SELECT ${"x"}::text AS boss) q RETURNING id`); const { IMU_FIGHT } = await import("../src/lib/raid-boss"); await db.execute(sql`UPDATE raid_runs SET boss = ${IMU_FIGHT} WHERE id = ${x.id}::uuid`); await finishRaid(B, x.id, false, { gold }); };
    await run(0); assert.ok(!(await unlocked(B)).includes("one-in-a-luffillion")); await run(1); assert.ok((await unlocked(B)).includes("one-in-a-luffillion")); assert.ok(!(await unlocked(B)).includes("moment-impossible")); await run(2); assert.equal(await raidFinds(db, B), 3); assert.ok((await unlocked(B)).includes("moment-impossible"));
    console.log("The shop, the Locker, the Forge and every Luffillion answer hold up.");
  } finally { await db.execute(sql`DELETE FROM captain_accounts WHERE id IN (${A}::uuid, ${B}::uuid)`); }
  process.exit(0);
})().catch((e) => { console.error(e); process.exit(1); });
