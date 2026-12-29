/** Everything somebody could try from the browser's console: made-up results, rare answers nobody typed, early claims, farmed sunlight, fed accounts and looped packs. Needs a local DATABASE_URL. `npx tsx scripts/test-fair-play.ts` */
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { sql } from "drizzle-orm";
import { db } from "../src/db";
import { PIRATES } from "../src/data/davy-roster";
import { proveAnswers } from "../src/lib/answer-proof";
import { arenaQuestions } from "../src/lib/arena-questions";
import { ensureArenaTables } from "../src/lib/arena-tables";
import { parseEntries } from "../src/lib/daily";
import { deckAction, openPlunder, readDecks } from "../src/lib/davy-deck-server";
import { readTree } from "../src/lib/fruit-tree-server";
import { finishRaid, startRaid } from "../src/lib/raid-server";
import { rankedAction, reportArena } from "../src/lib/ranked-server";
import { tally, typed, type Typed } from "../src/components/ranked/tally";
void (async () => {
  if (!/127\.0\.0\.1|localhost/.test(process.env.DATABASE_URL ?? "")) throw new Error("local databases only");
  const ids: string[] = [], made: string[] = [], no = (p: Promise<unknown>, m: RegExp) => assert.rejects(p, m);
  const captain = async () => { const id = randomUUID(); ids.push(id); await db.execute(sql`INSERT INTO captain_accounts (id, username, username_key, password_hash, coins) VALUES (${id}::uuid, ${"f" + id.slice(0, 8)}, ${"f" + id.slice(0, 8)}, 'x', 0)`); await db.execute(sql`INSERT INTO ranked_profiles (account_id) VALUES (${id}::uuid) ON CONFLICT DO NOTHING`); return id; };
  const row = async (id: string) => (await db.execute<{ status: string; winner: string | null; draw: number; state: { arena: Record<string, { gold?: number }> } }>(sql`SELECT status, winner_id AS winner, is_draw AS draw, state FROM ranked_matches WHERE id = ${id}::uuid`)).rows[0];
  await ensureArenaTables();
  /** A battle between two captains (or against the bot) that opened `ago` seconds back. */
  const battle = async (a: string, b: string | null, mode: string, ago: number) => {
    const card = (id: string) => ({ id, username: "f" + id.slice(0, 8), characterId: "luffy", rankPoints: 0, lives: 3, winStreak: 0, level: 1 }), bot = (await db.execute<{ id: string }>(sql`SELECT player2_id AS id FROM ranked_matches WHERE state->>'mode' = 'bot' LIMIT 1`)).rows[0]?.id, two = b ?? bot, now = Date.now(), id = randomUUID(); made.push(id);
    const state = { mode: b ? "ranked" : "bot", gameMode: mode, roundIndex: 0, rounds: {}, questionIds: [], roundStartAt: now - ago * 1000, roundEndAt: now + 9e5, arena: { startedAt: now - ago * 1000, ...(mode === "roulette" ? { bags: { p1: { fruits: [], borrowed: true }, p2: { fruits: [], borrowed: true } } } : {}) }, p1: card(a), p2: card(two) };
    await db.execute(sql`INSERT INTO ranked_matches (id, player1_id, player2_id, status, state) VALUES (${id}::uuid, ${a}::uuid, ${two}::uuid, 'active', ${JSON.stringify(state)}::jsonb)`); return id;
  };
  const seat = (m: string, role: string, seen: number, moved: number) => db.execute(sql`WITH s AS (INSERT INTO arena_seats (match_id, role, screen, seen_at) VALUES (${m}::uuid, ${role}, 'x', now() - ${seen} * interval '1 second')) INSERT INTO arena_moves (match_id, role, n, body, created_at) VALUES (${m}::uuid, ${role}, 1, '{}'::jsonb, now() - ${moved} * interval '1 second')`);
  const told = (m: string, s: number) => db.execute(sql`UPDATE ranked_matches SET state = jsonb_set(state, '{arena,toldAt}', to_jsonb((state->'arena'->>'toldAt')::numeric - ${s * 1000}::numeric)) WHERE id = ${m}::uuid`);
  const win = { won: true, lives: 3, stolen: 0, lost: 0 }, loss = { won: false, lives: 0, stolen: 0, lost: 0 }, look = (id: string, m: string) => rankedAction(id, { action: "vote", matchId: m, mode: "classic" }).catch(() => undefined);
  try {
    // Counts sent by a screen mean nothing. Only the answers do, and only once each.
    const q = arenaQuestions(12, 72).find((x) => parseEntries(x).filter((e) => e.tier === "luffillion").length)!, gold = parseEntries(q).find((e) => e.tier === "luffillion")!, easy = parseEntries(q).find((e) => e.tier === "common")!;
    assert.deepEqual(proveAnswers([[q.id, gold.name], [q.id, gold.name], [q.id, easy.name], [q.id, "nobody at all"], ["made-up", gold.name], 7, null]), { right: 2, epic: 1, gold: 1, jack: false }); for (const x of [undefined, 9, "x", {}]) assert.equal(proveAnswers(x).right, 0);
    for (const x of arenaQuestions(12, 72)) for (const e of parseEntries(x)) if (e.tier === "luffillion") assert.equal(proveAnswers([[x.id, e.name]]).gold, 1, `${x.id}: ${e.name}`);
    const s: Typed = {}; for (let i = 0; i < 90; i++) tally(s, gold, q.id); assert.ok(JSON.stringify(typed(s)).length < 3000);
    // Against the bot: not at once, not without an answer unless it took as long as a real fight, and no rare answers out of thin air.
    let a = await captain(); const bot = (m: string, body: Record<string, unknown>, id = a) => rankedAction(id, { action: "arenaResult", matchId: m, ...body });
    let m = await battle(a, null, "showdown", 10); await no(bot(m, { ...win, said: [[q.id, easy.name]] }), /too soon/); await db.execute(sql`DELETE FROM ranked_matches WHERE id = ${m}::uuid`);
    m = await battle(a, null, "showdown", 70); await no(bot(m, { ...win, gold: 20, epic: 60 }), /too soon/); await bot(m, { ...win, gold: 20, epic: 60, jack: true, said: [[q.id, easy.name]] }); let r = await row(m); assert.equal(r.winner, a); assert.equal(r.state.arena.p1.gold, undefined, "a made-up count was believed");
    assert.equal((await db.execute(sql`SELECT 1 FROM achievement_unlocks WHERE account_id = ${a}::uuid AND achievement_id IN ('one-in-a-luffillion', 'moment-impossible')`)).rows.length, 0);
    m = await battle(a, null, "davyback", 200); await bot(m, { ...win, said: [[q.id, gold.name]] }); assert.equal((await row(m)).state.arena.p1.gold, 1); assert.equal((await db.execute(sql`SELECT 1 FROM achievement_unlocks WHERE account_id = ${a}::uuid AND achievement_id = 'one-in-a-luffillion'`)).rows.length, 1);
    // An early claim waits while the other captain is still fighting, and is thrown out if they went on alone.
    let b = await captain(); m = await battle(a, b, "showdown", 100); await seat(m, "p1", 1, 1); await seat(m, "p2", 1, 1); await reportArena(a, m, win); await told(m, 20); await look(b, m); assert.equal((await row(m)).status, "active", "an early claim ended somebody's fight"); await reportArena(b, m, win); r = await row(m); assert.equal(r.draw, 1);
    m = await battle(a, b, "showdown", 100); await seat(m, "p1", 1, 80); await seat(m, "p2", 1, 1); await reportArena(a, m, win); await told(m, 100); await look(b, m); assert.equal((await row(m)).winner, b, "stopped fighting, claimed it, and got it");
    // A real winner still gets it: from a rival who says so, one who has gone, and one who keeps quiet.
    m = await battle(a, b, "showdown", 100); await reportArena(a, m, win); await reportArena(b, m, loss); assert.equal((await row(m)).winner, a);
    m = await battle(a, b, "showdown", 100); await seat(m, "p1", 1, 2); await seat(m, "p2", 30, 30); await reportArena(a, m, win); await told(m, 13); await look(b, m); assert.equal((await row(m)).winner, a);
    m = await battle(a, b, "showdown", 100); await seat(m, "p1", 1, 2); await seat(m, "p2", 1, 2); await reportArena(a, m, win); await told(m, 91); await look(b, m); assert.equal((await row(m)).winner, a);
    // Somebody who never admits to losing gets away with it twice, as a draw, and then stops getting away with it.
    const liar = await captain(); for (let i = 0; i < 4; i++) { b = await captain(); m = await battle(liar, b, "roulette", 100); await reportArena(liar, m, i % 2 ? { ...loss, draw: true } : win); await reportArena(b, m, win); r = await row(m); assert.equal(r.winner, i < 2 ? null : b, `dispute ${i + 1}`); }
    // Two screens that give up at once grow nothing. A real fight does.
    a = await captain(); b = await captain(); m = await battle(a, b, "roulette", 5); await reportArena(a, m, loss); await reportArena(b, m, loss); assert.equal((await row(m)).status, "finished"); assert.equal((await readTree(a)).sun, 0); m = await battle(a, b, "roulette", 100); await reportArena(a, m, win); await reportArena(b, m, loss); assert.deepEqual([(await readTree(a)).sun, (await readTree(b)).sun], [2, 1]);
    // A brand-new account has nothing to steal. After five real matches it does, once a day.
    const plunder = async (w: string, l: string) => { const x = await battle(w, l, "davyback", 100); await openPlunder(db, x, w, l, [...PIRATES.keys()].slice(0, 5)); return (await db.execute(sql`SELECT 1 FROM davy_plunder WHERE match_id = ${x}::uuid`)).rows.length; };
    await readDecks(a); a = await captain(); b = await captain(); assert.equal(await plunder(a, b), 0); for (let i = 0; i < 5; i++) { const x = await battle(b, a, "showdown", 100); await reportArena(b, x, win); await reportArena(a, x, loss); } assert.equal(await plunder(a, b), 1); assert.equal(await plunder(a, b), 0);
    // The Forge can't be used to empty a job for the free pack that would follow.
    let d = await readDecks(a); while (d.starting) { d = await deckAction(a, { action: "open" }); d = await deckAction(a, { action: "choose", pirate: d.offer!.cards[0] }); } await db.execute(sql`DELETE FROM davy_crew WHERE account_id = ${a}::uuid`);
    const commons = [...PIRATES.values()].filter((p) => p.rarity === "common"), jobs = [...new Set(commons.map((p) => p.job))], one = (j: string) => commons.find((p) => p.job === j)!.id, hold = (L: string[]) => Promise.all(L.map((p) => db.execute(sql`INSERT INTO davy_crew (account_id, pirate) VALUES (${a}::uuid, ${p}) ON CONFLICT DO NOTHING`)));
    await hold(jobs.slice(0, 4).map(one)); await no(deckAction(a, { action: "forge", pirates: jobs.slice(0, 3).map(one) }), /free pack/); await hold([one(jobs[4])]); await no(deckAction(a, { action: "forge", pirates: jobs.slice(0, 3).map(one) }), /leave you/);
    // The Locker's lock jams before anybody can try the whole list.
    await deckAction(a, { action: "locker-ask" }); for (let i = 0; i < 20; i++) await deckAction(a, { action: "locker-answer", text: `zz${i}` }); await no(deckAction(a, { action: "locker-answer", text: "zz" }), /jammed/);
    // Imu: not without fighting him, and not without answering.
    if ((await db.execute(sql`SELECT 1`)).rows.length && Date.now() < Date.parse("2026-12-31T18:00:00-05:00")) { await no(startRaid(a, 3), /Refresh/); const { run } = await startRaid(a, 4); await no(finishRaid(a, run, true), /can't be counted/); await db.execute(sql`UPDATE raid_runs SET started_at = now() - interval '9 minutes' WHERE id = ${run}::uuid`); await no(finishRaid(a, run, true, { right: 0 }), /can't be counted/); assert.equal((await finishRaid(a, run, true, { right: 9 })).state.won, true); }
    console.log("Made-up wins, rare answers, early claims, farmed sunlight, fed accounts and looped packs all come to nothing.");
  } finally { for (const x of made) await db.execute(sql`DELETE FROM ranked_matches WHERE id = ${x}::uuid`); for (const id of ids) await db.execute(sql`DELETE FROM captain_accounts WHERE id = ${id}::uuid`); }
  process.exit(0);
})().catch((e) => { console.error(e); process.exit(1); });
