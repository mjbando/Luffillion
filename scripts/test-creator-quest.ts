/** JackTheBus's three things are earned in order. Needs a local DATABASE_URL. `npx tsx scripts/test-creator-quest.ts` */
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { sql } from "drizzle-orm";
import { db } from "../src/db";
import { battleOf, creatorFind, creatorWin, earnedParts, startQuest, wearsCreator } from "../src/lib/creator-quest-server";
import type { RankedMatchState } from "../src/lib/ranked-types";
void (async () => {
  if (!/127\.0\.0\.1|localhost/.test(process.env.DATABASE_URL ?? "")) throw new Error("local databases only");
  const me = randomUUID(), J = "JackTheBus", skin = "headband-captain", has = () => earnedParts(me, J);
  // Everything happens on an account that is removed again; its name is kept out of the way of the real one.
  await db.execute(sql`INSERT INTO captain_accounts (id, username, username_key, password_hash, password_salt) VALUES (${me}::uuid, ${"q" + me.slice(0, 8)}, ${"q" + me.slice(0, 8)}, 'x', 'x')`);
  try {
    await startQuest(me); assert.deepEqual(await has(), []); assert.equal(await wearsCreator(skin, me, J), false);
    await creatorWin(db, me, J, "roulette"); assert.deepEqual((await startQuest(me)).won, [], "wins before the fruit don't count");
    await creatorFind(db, me, J); assert.deepEqual(await has(), ["fruit"]);
    await creatorFind(db, me, J); assert.deepEqual(await has(), ["fruit"], "a second find can't skip the skin");
    for (const m of ["classic", "roulette", "roulette", "showdown"] as const) await creatorWin(db, me, J, m); assert.deepEqual(await has(), ["fruit"]); assert.equal(await wearsCreator(skin, me, J), false);
    await creatorWin(db, me, J, null); assert.equal((await startQuest(me)).won.length, 3);
    await creatorWin(db, me, J, "davyback"); assert.deepEqual(await has(), ["fruit", "skin"]); assert.equal(await wearsCreator(skin, me, J), true);
    await creatorFind(db, me, J); assert.deepEqual(await has(), ["fruit", "skin", "film"]);
    assert.deepEqual(await earnedParts(me, "somebody"), []); assert.equal(await wearsCreator(skin, me, "somebody"), false); assert.equal(await wearsCreator("gear-6", me, "luffy"), true, "Luffy's own skins are untouched");
    assert.equal(battleOf({ vote: {} } as RankedMatchState), null); assert.equal(battleOf({} as RankedMatchState), "classic"); assert.equal(battleOf({ vote: {}, gameMode: "showdown" } as RankedMatchState), "showdown");
    console.log("One step at a time, in order, and only for him.");
  } finally { await db.execute(sql`DELETE FROM captain_accounts WHERE id = ${me}::uuid`); }
  process.exit(0);
})().catch((e) => { console.error(e); process.exit(1); });
