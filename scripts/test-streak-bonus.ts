/** Win streaks pay the same extra RP at every rank, and never against bots. `npx tsx scripts/test-streak-bonus.ts` */
import assert from "node:assert/strict";
import { computeBotDelta, computeSingleDelta, RANK_TIERS } from "../src/lib/ranked";
for (const { name, min } of RANK_TIERS) for (const [before, pays] of [[0, 0], [1, 0], [2, 3], [3, 3], [4, 6], [8, 6], [9, 10], [40, 10]]) {
  const p = min + 50, flat = computeSingleDelta(p, p, 0, "win"), run = computeSingleDelta(p, p, before, "win");
  assert.equal(run.streakBonus, pays, `${name}: win ${before + 1}`); assert.equal(run.newPoints - flat.newPoints, pays); assert.equal(run.newStreak, before + 1);
  assert.equal(computeBotDelta(p, before, "win", p).streakBonus, 0); assert.equal(computeSingleDelta(p, p, before, "loss").streakBonus, 0);
}
console.log(`Streak bonus: +3, +6 and +10 at all ${RANK_TIERS.length} ranks.`);
