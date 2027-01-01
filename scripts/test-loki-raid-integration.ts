/** Loki's attempts, dates and rewards against a disposable local database. DATABASE_URL=postgresql://...127.0.0.1... NEXT_PUBLIC_TREASURE_UPDATE=on npx tsx scripts/test-loki-raid-integration.ts */
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { eq, sql } from "drizzle-orm";
import { db } from "../src/db";
import { accounts, achievementUnlocks, captainProgression, characterUnlocks } from "../src/db/schema";
import { finishLoki, lokiHint, lokiState, startLoki } from "../src/lib/loki-raid-server";
import { IMU_RAID_ENDS_AT, LOKI_FIGHT_VERSION, LOKI_RAID, LOKI_FINISHER, LOKI_RAID_OPENS_AT, lokiDates, RAID_BOSS_BADGE } from "../src/lib/raid-boss";
import { raidState } from "../src/lib/raid-server";
import { equipBattlePassCosmetic } from "../src/lib/battle-pass-server";
import { equipCharacter, equippedCharacterFor } from "../src/lib/crew-server";
import { RANKED_QUESTIONS } from "../src/lib/ranked-questions";

const real = Date.now, at = (t: number) => { Date.now = () => t; };
async function main() {
  assert.ok(["localhost", "127.0.0.1", "::1"].includes(new URL(process.env.DATABASE_URL ?? "").hostname), "Local database only");
  const id = randomUUID(); await db.insert(accounts).values({ id, username: "Loki test", usernameKey: `lk-${id.slice(0, 12)}`, passwordHash: "test" });
  const Q = RANKED_QUESTIONS.filter((q) => (q.tiers.epic?.length ?? 0) >= 2), pick = (i: number, r: number) => ({ q: Q[i].id, a: Q[i].tiers.epic[0].split("|")[0], r }), report = { log: Array.from({ length: 26 }, (_, i) => pick(i, i + 1)), finish: pick(40, 26), rounds: 26 };
  const age = (run: string, s: number) => db.execute(sql`UPDATE raid_runs SET started_at = now() - make_interval(secs => ${s}) WHERE id = ${run}::uuid`);
  try {
    await lokiState(id); await db.insert(captainProgression).values({ accountId: id, placementV3: 1, backfilledV2: 1, hintTokens: 2 });
    if (LOKI_RAID_OPENS_AT === null) { at(IMU_RAID_ENDS_AT + 60 * 86_400_000); assert.equal((await lokiState(id)).open, false); await assert.rejects(startLoki(id, LOKI_FIGHT_VERSION), /still in chains/, "shut until a date is set"); }
    Object.assign(LOKI_RAID, lokiDates(IMU_RAID_ENDS_AT + 8 * 86_400_000)); // the rest is checked as if a date had been set
    at(LOKI_RAID.opens - 1000); assert.equal((await lokiState(id)).open, false); await assert.rejects(startLoki(id, LOKI_FIGHT_VERSION), /still in chains/);
    at(LOKI_RAID.ends + 1000); await assert.rejects(startLoki(id, LOKI_FIGHT_VERSION), /has left/);
    at(LOKI_RAID.opens + 1000); await assert.rejects(startLoki(id, 0), /updated/); const { run, state } = await startLoki(id, LOKI_FIGHT_VERSION); assert.equal(state.left, 0); await assert.rejects(startLoki(id, LOKI_FIGHT_VERSION), /today's raid attempt/); assert.equal((await raidState(id)).left, 1, "Imu's attempts are counted apart");
    assert.equal((await lokiHint(id, run)).hintTokens, 1); await assert.rejects(lokiHint(id, run), /already used/);
    // a win has to be long enough and add up
    await assert.rejects(finishLoki(id, run, true, report), /can't be counted/); await age(run, 400); await assert.rejects(finishLoki(id, run, true, undefined), /can't be counted/); await assert.rejects(equipCharacter(id, "celestial-loki"), /Beat Loki/); assert.equal((await lokiState(id)).won, false);
    const done = await finishLoki(id, run, true, report); assert.equal(done.state.won, true); await finishLoki(id, run, true, report);
    assert.equal((await db.select().from(characterUnlocks).where(eq(characterUnlocks.accountId, id))).filter((c) => c.characterId === "celestial-loki").length, 1); assert.ok((await db.select().from(achievementUnlocks).where(eq(achievementUnlocks.accountId, id))).some((a) => a.achievementId === RAID_BOSS_BADGE)); assert.equal((await raidState(id)).won, false, "beating Loki doesn't win Imu's rewards");
    await assert.rejects(equipBattlePassCosmetic(id, "victory", LOKI_FINISHER), /Equip .*Loki before/); await equipCharacter(id, "celestial-loki"); assert.equal((await equipBattlePassCosmetic(id, "victory", LOKI_FINISHER)).equipped.victory, LOKI_FINISHER, "his second finisher comes with the win"); assert.equal(await equippedCharacterFor(id), "celestial-loki");
    // somebody else can't finish it, and a loss pays nothing
    const other = randomUUID(); await db.insert(accounts).values({ id: other, username: "Other", usernameKey: `lk-${other.slice(0, 12)}`, passwordHash: "test" }); await assert.rejects(finishLoki(other, run, true, report), /wasn't found/); const b = await startLoki(other, LOKI_FIGHT_VERSION); assert.equal((await finishLoki(other, b.run, false, undefined)).state.won, false); await age(b.run, 400); await finishLoki(other, b.run, true, report); await assert.rejects(equipBattlePassCosmetic(other, "victory", LOKI_FINISHER), /Defeat Loki/); assert.equal((await lokiState(other)).won, false, "a finished raid can't be turned into a win"); await db.delete(accounts).where(eq(accounts.id, other));
  } finally { Date.now = real; await db.delete(accounts).where(eq(accounts.id, id)); }
  console.log("Loki raid: dates, attempts, hints, win checks and rewards all hold."); process.exit(0);
}
main().catch((e) => { console.error(e); process.exit(1); });
