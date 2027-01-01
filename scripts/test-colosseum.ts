import {
  canEquipColosseumBoxing,
  COLOSSEUM_DURATION_MS,
  COLOSSEUM_FINISHER,
  colosseumRewardForPlace,
  COLOSSEUM_SKIN,
  CORRIDA_FINISHER,
  CORRIDA_SKIN,
  COLOSSEUM_WINNER_ACHIEVEMENT,
  COLOSSEUM_WINNER_BADGE,
  effectiveDeathAnimation,
  effectiveVictoryAnimation,
  eligibleWinner,
  eventIsActive,
} from "../src/lib/colosseum";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { CHEST_POOLS, TOURNAMENT_EXCLUSIVE_CHARACTER_IDS } from "../src/data/chest-characters";
import { TREASURE_POOLS } from "../src/data/roster";
import { CHARACTER_POOLS, getDailyShopOffers, TREASURE_RARITIES } from "../src/lib/treasure";
import { eligibleMysteryCharacterPool, MYSTERY_BOX_EXCLUDED_CHARACTER_IDS } from "../src/lib/mystery-box";
import { rewardChestLabel } from "../src/lib/ranked-achievements";
import { EMBLEM_SPRITES } from "../src/data/achievement-emblems";
import { DEATH_ANIMATIONS, VICTORY_ANIMATIONS, BATTLE_PASS_LEVELS } from "../src/data/battle-pass";

assert.equal(COLOSSEUM_DURATION_MS, 86_400_000);
const start = new Date("2026-12-01T12:00:00Z"), end = new Date(start.getTime() + COLOSSEUM_DURATION_MS);
const row = { starts_at: start, ends_at: end, settled_at: null, clock: new Date(start.getTime() - 1) };
assert.equal(eventIsActive(row), false);
assert.equal(eventIsActive({ ...row, clock: start }), true);
assert.equal(eventIsActive({ ...row, clock: new Date(end.getTime() - 1) }), true);
assert.equal(eventIsActive({ ...row, clock: end }), false);
assert.equal(eventIsActive({ ...row, clock: start, settled_at: start }), false);
assert.equal(eventIsActive(null), false);
for (const mode of [undefined, "ranked", "bot", "friendly"]) for (const outcome of ["p1", "p2", "draw"] as const) {
  assert.equal(eligibleWinner(mode, outcome, false), mode !== "friendly" && outcome !== "draw" && !(mode === "bot" && outcome === "p2"));
  assert.equal(eligibleWinner(mode, outcome, true), false);
}
for (const pool of [CHEST_POOLS, TREASURE_POOLS, CHARACTER_POOLS]) for (const ids of Object.values(pool)) assert.ok(!ids.includes(COLOSSEUM_SKIN));
for (let day = 1; day <= 31; day++) assert.ok(getDailyShopOffers(`2026-12-${String(day).padStart(2,"0")}`).every(o => o.characterId !== COLOSSEUM_SKIN));
assert.equal(VICTORY_ANIMATIONS.find(x => x.id === COLOSSEUM_FINISHER)?.rarity, "mythic");
assert.equal(DEATH_ANIMATIONS.find(x => x.id === COLOSSEUM_FINISHER), undefined);
assert.ok(!JSON.stringify(BATTLE_PASS_LEVELS).includes(COLOSSEUM_FINISHER));
assert.ok(!JSON.stringify(BATTLE_PASS_LEVELS).includes(COLOSSEUM_SKIN));
const source = readFileSync("src/lib/codes-server.ts", "utf8");
assert.ok(source.includes("TOURNAMENT_EXCLUSIVE_CHARACTER_IDS.has(row.characterId)"), "existing codes must be blocked at redemption");
assert.ok(source.includes("TOURNAMENT_EXCLUSIVE_CHARACTER_IDS.has(characterId)"), "new codes must be blocked");
console.log("Colosseum boundaries, eligible outcomes and exclusive reward pools pass.");

// Ownership alone is not enough: switching skins suspends boxing, and boxing is a victory-only finisher.
assert.equal(effectiveVictoryAnimation("colosseum-boxing", "afro-luffy"), "colosseum-boxing");
assert.equal(effectiveVictoryAnimation("colosseum-boxing", "luffy"), "default");
assert.equal(effectiveVictoryAnimation("colosseum-boxing", undefined), "default");
assert.equal(effectiveVictoryAnimation("summon-kraken", "davy-jones"), "summon-kraken");
assert.equal(effectiveDeathAnimation("colosseum-boxing", "afro-luffy"), "default");
assert.equal(effectiveDeathAnimation("cannon", "luffy"), "cannon");
assert.equal(canEquipColosseumBoxing("colosseum-boxing", "luffy"), false);
assert.equal(canEquipColosseumBoxing("colosseum-boxing", "afro-luffy"), true);
assert.equal(canEquipColosseumBoxing("summon-kraken", "luffy"), true);

// Placement prize tiers: Top 3 (skin + victory + champion badge + 1,000 berries), 4–10 (Legendary Chest + 500 berries), 11–25 (Epic Chest + 500 berries).
assert.equal(colosseumRewardForPlace(0), null);
assert.equal(colosseumRewardForPlace(-1), null);
assert.equal(colosseumRewardForPlace(1.5), null);
assert.equal(colosseumRewardForPlace(26), null);
assert.equal(colosseumRewardForPlace(50), null);
for (let place = 1; place <= 3; place++) {
  assert.deepEqual(colosseumRewardForPlace(place), {
    tier: "top3",
    berries: 1000,
    chestRarity: null,
    skin: CORRIDA_SKIN,
    victoryAnimation: CORRIDA_FINISHER,
    winnerBadge: COLOSSEUM_WINNER_BADGE,
  });
}
for (let place = 4; place <= 10; place++) {
  assert.deepEqual(colosseumRewardForPlace(place), {
    tier: "top10",
    berries: 500,
    chestRarity: "legendary",
    skin: null,
    victoryAnimation: null,
    winnerBadge: null,
  });
}
for (let place = 11; place <= 25; place++) {
  assert.deepEqual(colosseumRewardForPlace(place), {
    tier: "top25",
    berries: 500,
    chestRarity: "epic",
    skin: null,
    victoryAnimation: null,
    winnerBadge: null,
  });
}
assert.equal(rewardChestLabel("colosseum", "dressrosa-24h:4"), "Colosseum Tournament · #4");
assert.equal(rewardChestLabel("colosseum", "dressrosa-24h:12"), "Colosseum Tournament · #12");
assert.equal(rewardChestLabel("colosseum", "dressrosa-24h"), "Colosseum Tournament");
assert.equal(EMBLEM_SPRITES[COLOSSEUM_WINNER_ACHIEVEMENT.emblem]?.rows.length, 16);

// Afro Luffy must be strictly impossible to obtain from Mystery Boxes, chests, shop, pass, or codes.
assert.equal(TOURNAMENT_EXCLUSIVE_CHARACTER_IDS.has(COLOSSEUM_SKIN), true);
assert.equal(MYSTERY_BOX_EXCLUDED_CHARACTER_IDS.has(COLOSSEUM_SKIN), true);
assert.equal(TOURNAMENT_EXCLUSIVE_CHARACTER_IDS.has(CORRIDA_SKIN), true);
assert.equal(MYSTERY_BOX_EXCLUDED_CHARACTER_IDS.has(CORRIDA_SKIN), true);
for (const pool of [CHEST_POOLS, TREASURE_POOLS, CHARACTER_POOLS]) for (const ids of Object.values(pool)) assert.ok(!(ids as readonly string[]).includes(CORRIDA_SKIN), "Lucy is never in a chest");
assert.equal(canEquipColosseumBoxing(CORRIDA_FINISHER, CORRIDA_SKIN), true);
assert.equal(canEquipColosseumBoxing(CORRIDA_FINISHER, "luffy"), false);
for (const rarity of TREASURE_RARITIES) {
  assert.equal(eligibleMysteryCharacterPool(rarity).includes(COLOSSEUM_SKIN), false, `${rarity} mystery pool must exclude Afro Luffy`);
}
const mysteryServerSource = readFileSync("src/lib/mystery-box-server.ts", "utf8");
assert.ok(mysteryServerSource.includes("eligibleMysteryCharacterPool(option.rarity)"), "Mystery Box roller must filter with eligibleMysteryCharacterPool");
assert.ok(mysteryServerSource.includes("MYSTERY_BOX_EXCLUDED_CHARACTER_IDS"), "Mystery Box roller must enforce MYSTERY_BOX_EXCLUDED_CHARACTER_IDS");
const colosseumServerSource = readFileSync("src/lib/colosseum-server.ts", "utf8");
assert.ok(colosseumServerSource.includes("colosseumRewardForPlace(place)"), "Settlement must pay all Colosseum placement tiers");
console.log("Colosseum placement rewards, Top 3 Champion badge, and Mystery Box exclusion pass.");
