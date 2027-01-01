import assert from "node:assert/strict";
import {
  COLOSSEUM_BARRIER_FINISHER,
  COLOSSEUM_HADOU_FINISHER,
  COLOSSEUM_HAKUBA_FINISHER,
  COLOSSEUM_KING_PUNCH_FINISHER,
  COLOSSEUM_THOR_FINISHER,
  COLOSSEUM_TOURNAMENT_BOTS,
  colosseumBotTierProbabilities,
  pickColosseumTournamentBot,
} from "../src/data/colosseum-gladiators";
import { characterById, isBattleCharacterId, isCharacterId } from "../src/data/playable-characters";
import { CHINJAO_DRILL_FINISHER, effectiveVictoryAnimation, isColosseumTournamentDay } from "../src/lib/colosseum";
import { canMatchRanks, computeBotDelta } from "../src/lib/ranked";
import { portraitSprite, runnerSprite } from "../src/components/pixel/runners";
import { colosseumBossFinisherAuraFrames, colosseumBossFinisherFrames, COLOSSEUM_BOSS_POSES } from "../src/components/pixel/colosseum-gladiators-hd";

// 1. Today's tournament window + All Ranks Collide
assert.equal(isColosseumTournamentDay(Date.parse("2026-12-31T20:30:00.000Z")), true);
assert.equal(canMatchRanks(0, 10_000, true), true);
assert.equal(canMatchRanks(5000, 250, true), true);
assert.equal(canMatchRanks(7500, 1599, false), false);

// 2. Champion tier has ONLY Chinjao & Lucy, both with bespoke finishers
const champions = COLOSSEUM_TOURNAMENT_BOTS.filter((b) => b.rankTier === "champion");
assert.deepEqual(
  champions.map((b) => b.id).sort(),
  ["don-chinjao", "lucy"],
);
assert.equal(champions.find((b) => b.id === "don-chinjao")?.victoryAnimation, CHINJAO_DRILL_FINISHER);
assert.equal(champions.find((b) => b.id === "lucy")?.victoryAnimation, COLOSSEUM_THOR_FINISHER);

// 3. Diamond tier has the 4 core bosses, all with bespoke finishers
const diamonds = COLOSSEUM_TOURNAMENT_BOTS.filter((b) => b.rankTier === "diamond");
assert.deepEqual(
  diamonds.map((b) => b.id).sort(),
  ["bartolomeo", "burgess", "cavendish", "elizabello"],
);
for (const d of diamonds) {
  assert.ok(d.victoryAnimation, `Diamond boss ${d.name} must have a victoryAnimation`);
  assert.equal(
    effectiveVictoryAnimation(d.victoryAnimation, d.characterId),
    d.victoryAnimation,
    `effectiveVictoryAnimation should preserve ${d.victoryAnimation} for ${d.characterId}`,
  );
}

// 4. All 22 Colosseum bots have valid sprites & NPC IDs cannot be spoof-equipped by players
assert.equal(COLOSSEUM_TOURNAMENT_BOTS.length, 22);
for (const bot of COLOSSEUM_TOURNAMENT_BOTS) {
  assert.ok(isBattleCharacterId(bot.characterId), `Expected battle character ID: ${bot.characterId}`);
  if (bot.characterId.startsWith("colosseum-") && bot.characterId !== "colosseum-lucy") {
    // Lucy is the exception: the top 3 of the Grand Corrida win him.
    assert.equal(isCharacterId(bot.characterId), false, `NPC gladiator ${bot.characterId} must not be player-equippable`);
  }
  const pSprite = portraitSprite(bot.characterId);
  const rSprite = runnerSprite(bot.characterId, true, 110);
  assert.ok(pSprite.width >= 20 && pSprite.height >= 20);
  assert.ok(rSprite.width >= 16 && rSprite.height >= 16);
  assert.ok(characterById(bot.characterId).name.length > 0);
}

// 5. All 5 new Colosseum Boss Finisher rigs produce all 8 poses + aura layers at 2× HD
for (const fin of [
  COLOSSEUM_THOR_FINISHER,
  COLOSSEUM_KING_PUNCH_FINISHER,
  COLOSSEUM_BARRIER_FINISHER,
  COLOSSEUM_HAKUBA_FINISHER,
  COLOSSEUM_HADOU_FINISHER,
] as const) {
  const bodies = colosseumBossFinisherFrames(fin);
  const auras = colosseumBossFinisherAuraFrames(fin);
  for (const pose of COLOSSEUM_BOSS_POSES) {
    assert.ok(bodies[pose].width >= 132 && bodies[pose].height >= 100, `${fin}:${pose} body size`);
    assert.equal(auras[pose].width, bodies[pose].width);
  }
}

// 6. Weighted randomization: monotonic expectation + nonzero probability for every tier in both directions
const samplePoints = [100, 450, 1000, 2000, 3500, 5500];
let prevMean = -1;
for (const pts of samplePoints) {
  const probs = colosseumBotTierProbabilities(pts);
  assert.equal(probs.length, 6);
  for (const p of probs) assert.ok(p > 0.01, `Every bot rank must have >1% chance at ${pts} RP`);
  const mean = probs.reduce((acc, p, idx) => acc + p * idx, 0);
  assert.ok(mean > prevMean, `Expected bot tier must strictly increase with player RP (${mean} > ${prevMean})`);
  prevMean = mean;
}

// Deterministic PRNG check across 6,000 draws from Bronze & Champion
let seed = 123456789;
const rand = () => {
  seed = (seed * 1664525 + 1013904223) >>> 0;
  return seed / 0x100000000;
};
const bronzeSeen = new Set<string>();
const champSeen = new Set<string>();
for (let i = 0; i < 3000; i++) {
  bronzeSeen.add(pickColosseumTournamentBot(100, rand).rankTier);
  champSeen.add(pickColosseumTournamentBot(5500, rand).rankTier);
}
assert.equal(bronzeSeen.size, 6, "Bronze players can encounter all 6 Colosseum bot ranks");
assert.equal(champSeen.size, 6, "Champion players can encounter all 6 Colosseum bot ranks");

// 7. RP delta scales with opponent bot rank
const evenBotWin = computeBotDelta(400, 1, "win", 400);
const upsetVsLucy = computeBotDelta(400, 1, "win", 5850);
const lossVsLucy = computeBotDelta(400, 1, "loss", 5850);
const evenBotLoss = computeBotDelta(400, 1, "loss", 400);
assert.ok(upsetVsLucy.delta > evenBotWin.delta, `Upset vs Champion Lucy (+${upsetVsLucy.delta}) > even (+${evenBotWin.delta})`);
assert.ok(Math.abs(lossVsLucy.delta) < Math.abs(evenBotLoss.delta), `Loss vs Champion Lucy (${lossVsLucy.delta}) hurts less than even loss (${evenBotLoss.delta})`);

console.log("All Colosseum Tournament Bot, Matchmaking & Finisher tests passed!");
