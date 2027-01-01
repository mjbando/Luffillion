/** The Grand Corrida against a scratch database: npx tsx scripts/test-corrida.ts with DATABASE_URL on a throwaway Postgres and NEXT_PUBLIC_TREASURE_UPDATE=on. */
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { sql } from "drizzle-orm";
import { db } from "../src/db";
import { badgeState } from "../src/lib/badges-server";
import { equipBattlePassCosmetic } from "../src/lib/battle-pass-server";
import { colosseumAct, colosseumWinWorth, COLOSSEUM_SCHEDULED_END_ISO, COLOSSEUM_SCHEDULED_START_ISO, CORRIDA_FINISHER, CORRIDA_SKIN } from "../src/lib/colosseum";
import { ensureColosseumTables, invalidateColosseumCache, readColosseum, recordColosseumWinAtomic } from "../src/lib/colosseum-server";
import { equipCharacter } from "../src/lib/crew-server";
import { IMU_RAID_ENDS_AT, LOKI_RAID, raidPhase } from "../src/lib/raid-boss";
import { RANKED_SEASON } from "../src/lib/ranked";

if (!/127\.0\.0\.1|localhost/.test(process.env.DATABASE_URL ?? "")) throw new Error("Scratch database only.");
const H = 3_600_000, start = Date.parse(COLOSSEUM_SCHEDULED_START_ISO), end = Date.parse(COLOSSEUM_SCHEDULED_END_ISO);
async function main() {
  assert.equal(end - start, 24 * H); assert.ok(end < RANKED_SEASON.endsAt, "ends inside the season"); assert.equal(start, IMU_RAID_ENDS_AT, "opens as the Imu raid leaves"); assert.equal(raidPhase(LOKI_RAID, end), "soon", "Loki waits until he is told to open");
  assert.deepEqual(["classic", "showdown", "davyback", "roulette", undefined].map(colosseumWinWorth), [1, 1, 3, 2, 1]);
  assert.deepEqual([0, 5.99, 6, 17.9, 18, 22.99, 23, 23.99].map((h) => colosseumAct(start, start + h * H).act), [0, 0, 1, 1, 2, 2, 3, 3]);
  await db.execute(sql`CREATE TABLE IF NOT EXISTS battle_pass_migrations (name varchar(64) PRIMARY KEY, applied_at timestamptz NOT NULL DEFAULT now())`);
  // December, as it was left.
  await db.execute(sql`TRUNCATE captain_accounts CASCADE`); await db.execute(sql`DROP TABLE IF EXISTS corrida_tournament, corrida_wins, corrida_placements, colosseum_tournament, colosseum_wins, colosseum_placements`);
  await db.execute(sql`CREATE TABLE colosseum_wins (match_id uuid PRIMARY KEY, account_id uuid NOT NULL, won_at timestamptz NOT NULL)`);
  await db.execute(sql`CREATE TABLE colosseum_placements (place integer PRIMARY KEY, account_id uuid NOT NULL UNIQUE, username varchar(24) NOT NULL, wins integer NOT NULL, last_win_at timestamptz NOT NULL)`);
  const ids: string[] = []; for (let i = 0; i < 30; i++) { const id = randomUUID(), n = `t${String(i).padStart(2, "0")}${id.slice(0, 6)}`; ids.push(id); await db.execute(sql`INSERT INTO captain_accounts (id, username, username_key, password_hash) VALUES (${id}::uuid, ${n}, ${n}, 'x')`); }
  await db.execute(sql`INSERT INTO colosseum_placements VALUES (1, ${ids[29]}::uuid, 'old', 50, now()), (2, ${ids[0]}::uuid, 'old2', 40, now())`);
  let v = await readColosseum(ids[0], false); assert.equal(v.status, "waiting"); assert.equal(Date.parse(v.startsAt!), start); assert.deepEqual(v.champions?.map((c) => c.place), [1, 2]);
  const win = (id: string) => db.transaction((tx) => recordColosseumWinAtomic(tx, randomUUID(), id)); assert.equal(await win(ids[0]), false, "nothing counts before the gate opens");
  await db.execute(sql`UPDATE corrida_tournament SET starts_at = now() - interval '23 hours', ends_at = now() + interval '1 hour'`); invalidateColosseumCache();
  for (let i = 0; i < 29; i++) for (let w = 0; w < 30 - i; w++) assert.equal(await win(ids[i]), true);
  const twice = randomUUID(); await db.transaction((tx) => recordColosseumWinAtomic(tx, twice, ids[0])); assert.equal(await db.transaction((tx) => recordColosseumWinAtomic(tx, twice, ids[0])), false, "a match counts once");
  invalidateColosseumCache(); v = await readColosseum(ids[27], false); assert.equal(v.status, "active"); assert.equal(v.entries.length, 25); assert.equal(v.entries[0].wins, 31); assert.equal(v.yourResult?.place, 28); assert.equal(v.rivals?.ahead?.place, 27); assert.equal(v.rivals?.behind?.place, 29); assert.equal(v.gladiators, 29); assert.ok((v.feed?.length ?? 0) > 5); assert.ok(v.entries[0].characterId); assert.ok(!JSON.stringify(v).includes(ids[0]), "no account ids leave the server");
  v = await readColosseum(ids[3], false); assert.equal(v.yourResult?.place, 4); assert.equal(v.rivals?.ahead?.place, 3); assert.equal(v.rivals?.behind?.place, 5);
  v = await readColosseum(ids[29], false); assert.equal(v.yourResult, null);
  // A double win moves two places' worth, and is one match. Captain 6 (24 wins, 7th) passes captain 5 (25 wins).
  assert.equal(await db.transaction((tx) => recordColosseumWinAtomic(tx, randomUUID(), ids[6], 2)), true); invalidateColosseumCache(); v = await readColosseum(ids[6], false); assert.equal(v.yourResult?.wins, 26); assert.equal(v.yourResult?.place, 6); assert.equal(v.rivals?.ahead?.wins, 26); assert.deepEqual([v.feed?.[0].worth, v.feed?.[0].nth], [2, 26]);
  // A Davy Back win is worth three: 26 becomes 29, past captain 2 (28) and captain 1's 29, who got there first.
  assert.equal(await db.transaction((tx) => recordColosseumWinAtomic(tx, randomUUID(), ids[6], colosseumWinWorth("davyback"))), true); invalidateColosseumCache(); v = await readColosseum(ids[6], false); assert.equal(v.yourResult?.wins, 29); assert.equal(v.yourResult?.place, 3); assert.deepEqual([v.feed?.[0].worth, v.feed?.[0].nth], [3, 29]);
  // The last bell. Twenty people look at once; it is paid once.
  await db.execute(sql`UPDATE corrida_tournament SET starts_at = now() - interval '25 hours', ends_at = now() - interval '1 hour'`); invalidateColosseumCache();
  const all = await Promise.all(Array.from({ length: 20 }, (_, i) => readColosseum(ids[i], false))); assert.ok(all.every((x) => x.status === "finished" && x.entries.length === 25)); assert.equal(await win(ids[0]), false, "nothing counts afterwards");
  const n = async (q: ReturnType<typeof sql>) => Number((await db.execute<{ n: number }>(q)).rows[0].n);
  assert.equal(await n(sql`SELECT count(*)::int n FROM character_unlocks WHERE character_id = ${CORRIDA_SKIN}`), 3); assert.equal(await n(sql`SELECT count(*)::int n FROM cosmetic_unlocks WHERE item_id = ${CORRIDA_FINISHER}`), 3);
  assert.equal(await n(sql`SELECT count(*)::int n FROM reward_chests WHERE ref LIKE 'grand-corrida:%' AND chest_rarity = 'legendary'`), 7); assert.equal(await n(sql`SELECT count(*)::int n FROM reward_chests WHERE ref LIKE 'grand-corrida:%' AND chest_rarity = 'epic'`), 15);
  assert.equal(await n(sql`SELECT coalesce(sum(amount), 0)::int n FROM coin_ledger WHERE ref = 'grand-corrida'`), 3 * 1000 + 22 * 500);
  // Second in December, first now: the better place shows, and both stay on record.
  assert.equal((await badgeState(ids[0])).place, 1); assert.equal((await badgeState(ids[29])).place, 1);
  await assert.rejects(() => equipCharacter(ids[5], CORRIDA_SKIN), /exclusive/); await assert.rejects(() => equipBattlePassCosmetic(ids[0], "victory", CORRIDA_FINISHER), /Equip/); await equipCharacter(ids[0], CORRIDA_SKIN); await equipBattlePassCosmetic(ids[0], "victory", CORRIDA_FINISHER); await assert.rejects(() => equipBattlePassCosmetic(ids[5], "victory", CORRIDA_FINISHER), /exclusive/);
  invalidateColosseumCache(); v = await readColosseum(ids[0], false); assert.equal(v.entries[0].characterId, CORRIDA_SKIN); assert.equal(v.yourResult?.reward?.tier, "top3");
  assert.equal(await n(sql`SELECT count(*)::int n FROM colosseum_placements`), 2, "December is untouched"); await ensureColosseumTables(); console.log("Grand Corrida: schedule, wins, ties, rivals, settlement, prizes, badges and equipping all hold."); process.exit(0);
}
main().catch((e) => { console.error(e); process.exit(1); });
