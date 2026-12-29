/** The road to the Last Stop: nine stops, in order, for one captain. Needs a local DATABASE_URL. `npx tsx scripts/test-creator-quest.ts` */
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { sql } from "drizzle-orm";
import { db } from "../src/db";
import { QUEST_STOPS, questNext, type QuestEvent, type QuestState } from "../src/lib/creator-quest";
import { battleOf, claimQuest, earnedParts, questEvent, questFor, wearsCreator } from "../src/lib/creator-quest-server";
import type { RankedMatchState } from "../src/lib/ranked-types";
const M = (o: Partial<Extract<QuestEvent, { is: "match" }>> = {}): QuestEvent => ({ is: "match", result: "win", left: false, mode: "classic", higher: false, rankUp: false, ...o }), ans = (epic: number, jack = false): QuestEvent => ({ is: "answers", epic, jack }), all = M({ higher: true, rankUp: true });
const run = (s: QuestState, ...L: QuestEvent[]) => L.reduce(questNext, s), at = (step: number): QuestState => ({ step, n: 0, won: [], claimed: [] }), says = (s: QuestState, step: number, n = 0) => assert.deepEqual([s.step, s.n], [step, n]);
assert.equal(QUEST_STOPS.length, 9);
says(run(at(0), M({ result: "loss", left: true })), 0); says(run(at(0), M({ result: "loss" })), 1); says(run(at(0), all), 1); // one match, one stop
says(run(at(1), M({ result: "loss" }), M({ result: "draw" })), 1); says(run(at(1), M()), 2);
says(run(at(2), M(), M({ higher: true, result: "loss" })), 2); says(run(at(2), M({ higher: true })), 3);
says(run(at(3), M(), ans(4), ans(5)), 3, 9); says(run(at(3), ans(9), ans(3)), 4);
says(run(at(4), M(), M(), M({ result: "loss" }), M(), M({ result: "draw" })), 4, 1); says(run(at(4), M(), M(), M()), 5);
says(run(at(5), M()), 5); says(run(at(5), M({ rankUp: true })), 6);
says(run(at(6), M(), M(), M({ mode: "roulette" }), M({ mode: null }), M({ mode: "showdown", result: "loss" })), 6, 2); says(run(at(6), M(), M({ mode: "roulette" }), M({ mode: "showdown" }), M({ mode: "davyback" })), 7);
says(run(at(7), ans(9), M()), 7); says(run(at(7), ans(0, true)), 8); says(run(at(8), all, ans(9, true)), 8); says(run(at(8), { is: "raid" }), 9); for (let i = 0; i < 8; i++) { const e = run(at(i), { is: "raid" }); says(e, i); assert.equal(e.boss, true); } says(run(at(7), { is: "raid" }, ans(0, true)), 9); says(run(at(6), { is: "raid" }, M(), M({ mode: "roulette" }), M({ mode: "showdown" }), M({ mode: "davyback" })), 7); says(run(at(9), all, { is: "raid" }), 9);
for (let i = 0; i < 9; i++) for (const e of [all, ans(50, true), { is: "raid" } as const]) assert.ok(questNext(at(i), e).step <= i + 1);
void (async () => {
  if (!/127\.0\.0\.1|localhost/.test(process.env.DATABASE_URL ?? "")) throw new Error("local databases only");
  const id = randomUUID(), name = "q" + id.slice(0, 8), me = { id, username: "JackTheBus" }, else1 = { id, username: "somebody" }, skin = "headband-captain", tell = (e: QuestEvent, who = me) => questEvent(db, id, who.username, e), no = (p: Promise<unknown>, m: RegExp) => assert.rejects(p, m);
  await db.execute(sql`INSERT INTO captain_accounts (id, username, username_key, password_hash) VALUES (${id}::uuid, ${name}, ${name}, 'x')`);
  try {
    assert.equal(await questFor(else1), null); await no(claimQuest(else1, 0), /Nothing here/); await tell(all, else1);
    assert.equal((await questFor(me))!.step, 0); await no(claimQuest(me, 0), /first/); await tell({ is: "raid" }); assert.equal((await questFor(me))!.step, 0, "a boss beaten early moves nothing yet"); assert.equal((await questFor(me))!.boss, true); await no(claimQuest(me, 8), /Finish stop 9/);
    await tell(all); await no(claimQuest(me, 1), /first/); const c = await claimQuest(me, 0); assert.equal(c.result!.chestRarity, "common"); assert.deepEqual(c.quest.claimed, [0]); await no(claimQuest(me, 0), /already/);
    for (const e of [all, all, ans(12), M(), M(), M(), all]) await tell(e); assert.equal((await questFor(me))!.step, 6); for (const [i, r] of ["uncommon", "rare", "epic", "legendary", "mythic"].entries()) assert.equal((await claimQuest(me, i + 1)).result!.chestRarity, r);
    for (const mode of ["classic", "roulette", "showdown", "davyback"] as const) await tell(M({ mode })); assert.deepEqual(await earnedParts(id, me.username), [], "nothing is theirs until it is collected"); await claimQuest(me, 6); assert.deepEqual(await earnedParts(id, me.username), ["fruit"]); assert.equal(await wearsCreator(skin, id, me.username), false);
    await no(claimQuest(me, 8), /Finish/); await tell(ans(0, true)); assert.equal((await questFor(me))!.step, 9, "the boss from before is remembered"); await claimQuest(me, 7); assert.equal(await wearsCreator(skin, id, me.username), true); await claimQuest(me, 8); assert.deepEqual(await earnedParts(id, me.username), ["fruit", "skin", "film"]);
    await db.execute(sql`UPDATE creator_journeys SET step = 2, boss = false, claimed = '{}' WHERE account_id = ${id}::uuid`); await db.execute(sql`INSERT INTO character_unlocks (account_id, character_id, source) VALUES (${id}::uuid, 'celestial-imu', 'raid') ON CONFLICT DO NOTHING`); const old = (await questFor(me))!; assert.deepEqual([old.step, old.boss], [2, true], "a boss beaten before the road opened"); await db.execute(sql`UPDATE creator_journeys SET step = 9, claimed = '{0,1,2,3,4,5,6,7,8}' WHERE account_id = ${id}::uuid`);
    const twice = await Promise.allSettled([claimQuest(me, 8), claimQuest(me, 8)]); assert.ok(twice.every((t) => t.status === "rejected")); assert.deepEqual(await earnedParts(id, "somebody"), []); assert.equal(await wearsCreator(skin, id, "somebody"), false); assert.equal(await wearsCreator("gear-6", id, "luffy"), true, "Luffy's own skins are untouched");
    assert.equal(battleOf({ vote: {} } as RankedMatchState), null); assert.equal(battleOf({} as RankedMatchState), "classic"); assert.equal(battleOf({ vote: {}, gameMode: "showdown" } as RankedMatchState), "showdown");
    console.log("Nine stops, one at a time, each reward once, and only for him.");
  } finally { await db.execute(sql`DELETE FROM captain_accounts WHERE id = ${id}::uuid`); }
  process.exit(0);
})().catch((e) => { console.error(e); process.exit(1); });
