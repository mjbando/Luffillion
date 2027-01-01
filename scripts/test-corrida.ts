/** The Grand Corrida against a scratch database: npx tsx scripts/test-corrida.ts with DATABASE_URL on a throwaway Postgres and NEXT_PUBLIC_TREASURE_UPDATE=on. */
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { sql } from "drizzle-orm";
import { db } from "../src/db";
import { wonFruits } from "../src/lib/battle-pass-server";
import { badgeState } from "../src/lib/badges-server";
import { ADVANCE, colosseumAct, colosseumRewardForPlace, COLOSSEUM_SCHEDULED_END_ISO, COLOSSEUM_SCHEDULED_FINALS_ISO, COLOSSEUM_SCHEDULED_START_ISO, CORRIDA_CAPTAIN, modePoints, scoreWin, sumPoints, type BoutFacts } from "../src/lib/colosseum";
import { drawBlock, invalidateColosseumCache, readColosseum, scoreCorrida } from "../src/lib/colosseum-server";
import { equipCharacter } from "../src/lib/crew-server";
import { RANKED_SEASON } from "../src/lib/ranked";

if (!/127\.0\.0\.1|localhost/.test(process.env.DATABASE_URL ?? "")) throw new Error("Scratch database only.");
const H = 3_600_000, at = (iso: string) => Date.parse(iso), start = at(COLOSSEUM_SCHEDULED_START_ISO), end = at(COLOSSEUM_SCHEDULED_END_ISO);
const pay = (f: Partial<BoutFacts>) => sumPoints(scoreWin({ mode: "classic", ranksAbove: 0, streak: 1, lives: 5, ...f }));
const num = async (q: ReturnType<typeof sql>) => Number((await db.execute<{ n: number }>(q)).rows[0].n);
/** Moves the whole event so that it began `hours` ago. */
const clock = async (hours: number) => { await db.execute(sql`UPDATE corrida_event SET starts_at = now() - ${hours}::float8 * interval '1 hour', finals_at = now() + (24 - ${hours}::float8) * interval '1 hour', ends_at = now() + (48 - ${hours}::float8) * interval '1 hour'`); invalidateColosseumCache(); };
const fight = (w: string, l: string, o: { mode?: string; bot?: boolean; lost?: boolean; draw?: boolean; began?: Date; id?: string; wr?: number; lr?: number } = {}) => db.transaction(async (tx) => {
  for (const id of [w, l].sort()) await tx.execute(sql`SELECT 1 FROM captain_accounts WHERE id = ${id}::uuid FOR UPDATE`);
  return scoreCorrida(tx, { id: o.id ?? randomUUID(), began: o.began ?? new Date(), mode: o.mode ?? "classic", bot: !!o.bot, winner: o.draw ? null : o.lost ? "p2" : "p1", p1: { id: w, rank: o.wr ?? 2 }, p2: { id: l, rank: o.lr ?? 2 } }); });
const fresh = async (id: string) => { invalidateColosseumCache(); return readColosseum(id, false); };
async function main() {
  // ---- the rules
  assert.equal(end - start, 48 * H); assert.equal(at(COLOSSEUM_SCHEDULED_FINALS_ISO) - start, 24 * H); assert.ok(end < RANKED_SEASON.endsAt, "ends inside the season");
  assert.deepEqual([0, 5.9, 6, 23.9, 24, 46.9, 47, 47.9].map((h) => colosseumAct(start, start + h * H).act), [0, 0, 1, 1, 2, 2, 3, 3]);
  assert.deepEqual(["classic", "showdown", "roulette", "davyback", undefined].map(modePoints), [10, 10, 20, 30, 10]);
  assert.equal(pay({}), 10); assert.equal(pay({ ranksAbove: 2 }), 20); assert.equal(pay({ ranksAbove: 9 }), 25); assert.equal(pay({ ranksAbove: -4 }), 10); assert.equal(pay({ streak: 4 }), 16); assert.equal(pay({ streak: 40 }), 20); assert.equal(pay({ leader: true }), 20); assert.equal(pay({ lives: 1 }), 15);
  assert.equal(pay({ mode: "davyback", ranksAbove: 3, streak: 9, leader: true, lives: 1 }), 70); assert.equal(pay({ bot: true, mode: "davyback", streak: 9, leader: true, lives: 1 }), 15); assert.equal(pay({ bot: true, botsBefore: 10 }), 0); assert.equal(pay({ beatBefore: 3, mode: "roulette", streak: 9 }), 10);
  assert.deepEqual([1, 3, 4, 10, 11, 25, 26, 50].map((p) => [colosseumRewardForPlace(p)!.berries, colosseumRewardForPlace(p)!.chestRarity]), [[5000, null], [5000, null], [2000, "mythic"], [2000, "mythic"], [1000, "legendary"], [1000, "legendary"], [500, "epic"], [500, "epic"]]); assert.equal(colosseumRewardForPlace(51), null);
  // ---- a clean house
  await db.execute(sql`CREATE TABLE IF NOT EXISTS battle_pass_migrations (name varchar(64) PRIMARY KEY, applied_at timestamptz NOT NULL DEFAULT now())`);
  await db.execute(sql`TRUNCATE captain_accounts CASCADE`); await db.execute(sql`DROP TABLE IF EXISTS corrida_tournament, corrida_wins, corrida_placements, corrida_event, corrida_captains, corrida_scores, corrida_bouts, colosseum_placements`);
  const ids: string[] = []; for (let i = 0; i < 130; i++) { const id = randomUUID(); ids.push(id); await db.execute(sql`INSERT INTO captain_accounts (id, username, username_key, password_hash) VALUES (${id}::uuid, ${`t${i}${id.slice(0, 6)}`}, ${`t${i}${id.slice(0, 6)}`}, 'x')`); }
  const bot = randomUUID();
  let v = await readColosseum(ids[0], false); assert.equal(v.status, "waiting"); assert.equal(at(v.startsAt!), start); await assert.rejects(() => drawBlock(ids[0]), /hasn't opened/); assert.deepEqual(await fight(ids[0], ids[1]), {}, "nothing counts before the gate opens");
  // ---- the draw: everyone at once, twice each, and the blocks stay within one of each other
  await clock(1); const drawn = await Promise.all(ids.slice(0, 120).flatMap((id) => [drawBlock(id), drawBlock(id)])); for (let i = 0; i < 240; i += 2) assert.deepEqual(drawn[i], drawn[i + 1], "a block never changes");
  const sizes = (await db.execute<{ n: number }>(sql`SELECT count(*)::int n FROM corrida_captains GROUP BY block`)).rows.map((r) => r.n); assert.deepEqual(sizes, [30, 30, 30, 30]); assert.equal(new Set(drawn.map((d) => d.ball)).size, 120);
  assert.ok(drawn.filter((_, i) => i % 2 === 0).some((d, i) => d.block !== i % 4), "picked at random, not in turn");
  // ---- lives, streaks and who still scores
  const [a, b] = ids; let r = await fight(a, b); assert.equal(r.p1!.points, 10); assert.equal(r.p1!.lives, 5); assert.equal(r.p2!.lives, 4); assert.equal(r.p2!.points, 0);
  const once = randomUUID(); await fight(a, ids[2], { id: once }); assert.deepEqual(await fight(a, ids[2], { id: once }), {}, "a battle counts once"); assert.deepEqual(await fight(a, b, { draw: true }), {}, "a draw does nothing"); assert.deepEqual(await fight(a, b, { began: new Date(Date.now() - 2 * H) }), {}, "one that began before the bell doesn't count");
  for (let i = 0; i < 4; i++) r = await fight(ids[3 + i], b); assert.equal(r.p2!.lives, 0); r = await fight(ids[8], b); assert.equal(r.p2!.out, true); assert.ok(r.p1!.points >= 10, "beating somebody who is out still scores"); r = await fight(b, ids[9]); assert.equal(r.p1!.out, true); assert.equal(r.p1!.points, 0, "no lives, no points"); assert.equal(r.p2!.lives, 4, "but the one they beat still loses a life");
  // ---- rank, leader, repeat and bots
  r = await fight(ids[10], ids[11], { wr: 1, lr: 3, mode: "davyback" }); assert.deepEqual(r.p1!.parts.map((p) => [p.why, p.points]), [["mode", 30], ["rank", 10]]); r = await fight(ids[12], ids[10]); assert.ok(r.p1!.parts.some((p) => p.why === "leader"), "beating a block's leader pays more");
  for (let i = 0; i < 3; i++) await fight(ids[13], ids[14]); r = await fight(ids[13], ids[14]); assert.deepEqual(r.p1!.parts, [{ why: "again", points: 5 }]);
  for (let i = 0; i < 10; i++) { r = await fight(ids[15], bot, { bot: true }); assert.equal(r.p1!.points, 5); assert.equal(r.p2, undefined); } r = await fight(ids[15], bot, { bot: true }); assert.equal(r.p1!.points, 0, "the eleventh bot pays nothing"); r = await fight(ids[15], bot, { bot: true, lost: true }); assert.equal(r.p1!.lives, 4, "losing to a bot costs a life");
  // Somebody who never drew is given a block by their first battle.
  r = await fight(ids[125], ids[126]); assert.ok(r.p1 && r.p2); assert.equal(await num(sql`SELECT count(*)::int n FROM corrida_captains`), 122);
  // Two battles at once for the same captain add up.
  await Promise.all([fight(ids[20], ids[21]), fight(ids[20], ids[22]), fight(ids[20], ids[23])]); v = await fresh(ids[20]); assert.equal(v.you!.points, 10 + 12 + 14); assert.equal(v.you!.streak, 3);
  // ---- the cut: everyone in block A scores, the lowest miss out
  const lane = (await db.execute<{ account_id: string }>(sql`SELECT account_id FROM corrida_captains WHERE block = 0 ORDER BY ball`)).rows.map((x) => x.account_id); await db.execute(sql`UPDATE corrida_scores s SET points = 1000 + c.ball, scored_at = now() FROM corrida_captains c WHERE c.account_id = s.account_id`); await db.execute(sql`UPDATE corrida_scores s SET points = 0 FROM corrida_captains c WHERE c.account_id = s.account_id AND c.block = 3 AND c.ball > 60`);
  v = await fresh(lane.at(-1)!); assert.equal(v.stage, 1); assert.equal(v.blocks!.length, 4); assert.equal(v.blocks![0].entries.length, ADVANCE); assert.equal(v.you!.place, 1); assert.equal(v.rivals!.ahead, null); assert.equal(v.rivals!.behind!.place, 2); assert.ok(!JSON.stringify(v).includes(lane[3]), "no account ids leave the server");
  const mid = new Date(); await clock(24.001); const many = await Promise.all(Array.from({ length: 15 }, (_, i) => readColosseum(ids[i], false))); assert.ok(many.every((x) => x.stage === 2)); assert.equal(await num(sql`SELECT count(*)::int n FROM corrida_captains WHERE finalist AND block = 0`), ADVANCE); assert.ok(await num(sql`SELECT count(*)::int n FROM corrida_captains c JOIN corrida_scores s ON s.account_id = c.account_id AND s.stage = 1 WHERE finalist AND s.points = 0`) === 0, "nobody goes through without a point");
  assert.equal(await num(sql`SELECT count(*)::int n FROM corrida_scores WHERE stage = 2 AND points = 0 AND lives = 3`), await num(sql`SELECT count(*)::int n FROM corrida_captains WHERE finalist`)); await assert.rejects(() => drawBlock(ids[129]), /closed/);
  // ---- the finals
  await clock(25); const gone = lane[0], fin = (await db.execute<{ account_id: string }>(sql`SELECT account_id FROM corrida_captains WHERE finalist ORDER BY ball`)).rows.map((x) => x.account_id); assert.ok(fin.length > 75 && fin.length < 100, `${fin.length} finalists`); assert.ok(!fin.includes(gone));
  assert.deepEqual(await fight(fin[0], fin[1], { began: new Date(mid.getTime() - 2 * H) }), {}, "one that began in the blocks doesn't count in the finals"); r = await fight(fin[0], gone); assert.equal(r.p1!.points, 10, "a finalist can score against anybody"); assert.equal(r.p2, undefined); r = await fight(gone, fin[0]); assert.equal(r.p1, undefined); assert.equal(r.p2!.lives, 2);
  v = await fresh(gone); assert.equal(v.you!.finalist, false); assert.ok(v.you!.blockPlace! > ADVANCE); assert.equal(v.yourResult, null);
  await db.execute(sql`UPDATE corrida_scores s SET points = 500 - c.ball, scored_at = now() FROM corrida_captains c WHERE c.account_id = s.account_id AND stage = 2 AND c.account_id <> ${fin[30]}::uuid`); const order = fin.filter((id) => id !== fin[30]); await db.execute(sql`INSERT INTO ranked_bans (account_id, username) VALUES (${order[0]}::uuid, 'x')`).catch(async () => { await db.execute(sql`UPDATE corrida_scores SET points = 0 WHERE stage = 2 AND account_id = ${order[0]}::uuid`); }); const ranked = order.slice(1);
  v = await fresh(ranked[4]); assert.equal(v.you!.place, 5); assert.equal(v.yourResult!.reward!.chestRarity, "mythic"); assert.equal(v.entries[0].points, v.entries[0].points);
  // ---- the last bell, rung by twenty people at once, and paid once
  await clock(48.001); const done = await Promise.all(Array.from({ length: 20 }, (_, i) => readColosseum(ids[i], false))); assert.ok(done.every((x) => x.status === "finished" && x.entries.length === Math.min(100, ranked.length))); assert.deepEqual(await fight(ranked[0], ranked[1]), {}, "nothing counts afterwards");
  assert.equal(await num(sql`SELECT count(*)::int n FROM character_unlocks WHERE character_id = ${CORRIDA_CAPTAIN}`), 3); for (const [c, n] of [["mythic", 7], ["legendary", 15], ["epic", Math.min(25, ranked.length - 25)]] as const) assert.equal(await num(sql`SELECT count(*)::int n FROM reward_chests WHERE ref = 'grand-corrida' AND chest_rarity = ${c}`), n, c);
  assert.equal(await num(sql`SELECT coalesce(sum(amount), 0)::int n FROM coin_ledger WHERE ref = 'grand-corrida'`), 3 * 5000 + 7 * 2000 + 15 * 1000 + Math.min(25, ranked.length - 25) * 500); assert.equal(await num(sql`SELECT coins::int n FROM captain_accounts WHERE id = ${ranked[0]}::uuid`), 5000);
  assert.deepEqual(await wonFruits(ranked[2]), ["flame"], "third place gets the Flame Fruit"); assert.deepEqual(await wonFruits(ranked[3]), [], "fourth place does not");
  const badge = await badgeState(ranked[2]); assert.ok(badge.owned.includes("corrida") && badge.worn.includes("corrida")); assert.ok(!badge.owned.includes("colosseum"), "December's badge stays with December's champions"); assert.ok(!(await badgeState(ranked[3])).owned.includes("corrida"));
  await equipCharacter(ranked[0], CORRIDA_CAPTAIN); await assert.rejects(() => equipCharacter(ranked[3], CORRIDA_CAPTAIN)); v = await fresh(ranked[0]); assert.equal(v.entries[0].characterId, CORRIDA_CAPTAIN); assert.equal(v.yourResult!.reward!.berries, 5000);
  console.log("Grand Corrida: the draw, lives, points, the cut, the finals, the prizes and the badge all hold."); process.exit(0);
}
main().catch((e) => { console.error(e); process.exit(1); });
