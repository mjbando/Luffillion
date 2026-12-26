import assert from "node:assert/strict";
import { RANK_TIERS, rankTierFor, rankFloorFor, legendLadderTiers, isLegendTier, computeSingleDelta, canMatchRanks, LEADERBOARD_SIZE, bountyTitle } from "../src/lib/ranked";
import { RANKED_ACHIEVEMENTS } from "../src/lib/ranked-achievements";
import { BATTLE_PASS_LEVELS } from "../src/data/battle-pass";
import { CHARACTER_POOLS } from "../src/lib/treasure";
import { isCharacterId } from "../src/data/playable-characters";
import { runnerSprite, portraitSprite } from "../src/components/pixel/runners";

for (const tier of RANK_TIERS) {
  assert.equal(rankTierFor(tier.min).id, tier.id);
  assert.equal(rankFloorFor(tier.min), tier.min);
  if (tier.nextMin !== null) assert.equal(rankTierFor(tier.nextMin - 1).id, tier.id);
}
assert.equal(isLegendTier(7499), false);
assert.equal(isLegendTier(7500), true);
assert.deepEqual(legendLadderTiers().map(t => t.min), [7500, 9000, 10500, 12000, 13500, 15000]);
assert.equal(rankTierFor(50000).id, "immortal");
for (const tier of legendLadderTiers()) {
  assert.equal(RANKED_ACHIEVEMENTS.find(a => a.tier === tier.id)?.chest, "mythic");
  assert.ok(computeSingleDelta(tier.min, tier.min, 0, "loss", false).newPoints >= tier.min);
}
const reward = BATTLE_PASS_LEVELS.find(l => l.level === 2)?.paid;
assert.equal(reward?.type, "character");
assert.equal(reward?.itemId, "koleniko");
assert.equal(reward?.rarity, "epic");
assert.ok(isCharacterId("koleniko"));
assert.ok(Object.values(CHARACTER_POOLS).every(pool => !pool.includes("koleniko")));
for (const sprite of [runnerSprite("koleniko"), runnerSprite("koleniko", true), portraitSprite("koleniko")]) {
  assert.ok(sprite.width > 0 && sprite.height > 0 && sprite.rows.length > 0);
}
console.log("Legend ladder, rank protection, Mythic chests and Koleniko checks passed");

assert.ok(canMatchRanks(7500, 1600));
assert.ok(canMatchRanks(15000, 1600));
assert.ok(canMatchRanks(1600, 13500));
assert.ok(!canMatchRanks(7500, 1599));
assert.ok(!canMatchRanks(800, 7500));
assert.equal(LEADERBOARD_SIZE, 50);
assert.equal(bountyTitle(5_000_000), "Yonko");
assert.equal(bountyTitle(100_000_000), "Pirate King");
