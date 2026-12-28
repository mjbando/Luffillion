/** Ranked only pairs captains up to two ranks apart. `npx tsx scripts/test-rank-gap.ts` */
import assert from "node:assert/strict";
import { baseRankDelta, canMatchRanks, RANK_TIERS, RANKED_MAX_TIER_GAP } from "../src/lib/ranked";
assert.equal(RANKED_MAX_TIER_GAP, 2);
const row = (i: number) => Math.min(i, 6); // every Legend division and Immortal is one rank
RANK_TIERS.forEach((a, i) => RANK_TIERS.forEach((b, j) => { for (const [x, y] of [[a.min, b.min], [a.min, (b.nextMin ?? 99999) - 1], [(a.nextMin ?? 99999) - 1, b.min]]) { assert.equal(canMatchRanks(x, y), Math.abs(row(i) - row(j)) <= 2, `${a.name} v ${b.name}`); assert.ok(canMatchRanks(x, y, true)); } }));
assert.deepEqual([3, 2, 1, 0, -1, -2, -3].map((g) => baseRankDelta(RANK_TIERS[3].min, RANK_TIERS[3 + g].min, "loss")).filter((_, i) => i !== 3), [-11, -13, -16, -25, -30, -37]);
for (const [i, t] of RANK_TIERS.slice(0, 7).entries()) console.log(t.name.padEnd(9), "meets", RANK_TIERS.slice(0, 7).filter((o) => canMatchRanks(t.min, o.min)).map((o) => o.name).join(", "), i ? "" : "");

// With a local database: the queue itself, two disposable captains at a time.
async function queue() {
  const { randomUUID } = await import("node:crypto"), { eq, inArray, or } = await import("drizzle-orm"), { db, pool } = await import("../src/db"), { accounts, rankedMatches, rankedProfiles } = await import("../src/db/schema"), { rankedAction, readRankedLobby } = await import("../src/lib/ranked-server");
  assert.ok(["localhost", "127.0.0.1"].includes(new URL(process.env.DATABASE_URL!).hostname), "local PostgreSQL only");
  for (const [p, q] of [[0, 800], [0, 1599], [0, 1600], [799, 1600], [799, 3000], [1000, 3500], [1000, 5000], [1600, 7499], [1600, 7500], [2999, 15000], [3000, 15000], [5000, 9000]]) {
    const ids = [randomUUID(), randomUUID()];
    try {
      for (const id of ids) { await db.insert(accounts).values({ id, username: "Gap Test", usernameKey: `gt-${id.slice(0, 12)}`, passwordHash: "test" }); await readRankedLobby(id, "", null, true); }
      await rankedAction(ids[0], { action: "queue" }); await db.update(rankedProfiles).set({ points: p }).where(eq(rankedProfiles.accountId, ids[0]));
      await rankedAction(ids[1], { action: "queue" }); await db.update(rankedProfiles).set({ points: q }).where(eq(rankedProfiles.accountId, ids[1]));
      const got = Boolean((await readRankedLobby(ids[0], "", null, true)).activeMatch) || Boolean((await readRankedLobby(ids[1], "", null, true)).activeMatch);
      assert.equal(got, canMatchRanks(p, q), `${p} RP v ${q} RP`); console.log(`${p} RP v ${q} RP:`, got ? "paired" : "kept apart");
    } finally { await db.delete(rankedMatches).where(or(inArray(rankedMatches.player1Id, ids), inArray(rankedMatches.player2Id, ids))); await db.delete(accounts).where(inArray(accounts.id, ids)); }
  }
  await pool.end();
}
if (process.env.DATABASE_URL) queue().then(() => process.exit(0), (e) => { console.error(e); process.exit(1); });
