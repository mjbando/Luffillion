import assert from "node:assert/strict";
import { FIGHTER_LIST } from "../src/grand-clash/data/fighters";
import { STAGE_LIST } from "../src/grand-clash/data/stages";
import { computeAiInput } from "../src/grand-clash/engine/ai";
import { cloneMatchState, createMatchState, stepMatchTick } from "../src/grand-clash/engine/simulation";
import { FIGHTER_IDS, INPUT_BITS, MOVE_IDS, type MatchRules } from "../src/grand-clash/types";

const BASE_RULES: MatchRules = {
  mode: "quick-play",
  stocks: 3,
  durationSeconds: 300,
  competitiveStage: false,
  hazardsEnabled: true,
  itemsEnabled: true,
  itemSpawnRate: "medium",
  ultimatesEnabled: true,
  teamsEnabled: false,
  damageMultiplier: 1.0,
  knockbackMultiplier: 1.0,
};

// 1. Verify all 10 Straw Hat fighters & 250 moves exist with valid frame data
assert.equal(FIGHTER_LIST.length, 10, "Must have all 10 Straw Hat fighters");
for (const fighter of FIGHTER_LIST) {
  for (const moveId of MOVE_IDS) {
    const move = fighter.moves[moveId];
    assert.ok(move, `Missing move ${moveId} on ${fighter.id}`);
    assert.ok(move.startup >= 2 && move.active >= 4 && move.recovery >= 6, `Invalid frames on ${fighter.id}.${moveId}`);
  }
  assert.ok(fighter.palettes.length >= 4, `${fighter.id} needs >=4 palettes`);
}

// 2. Verify all 5 stages have both casual & competitive platforms
assert.equal(STAGE_LIST.length, 5, "Must have all 5 launch battlefields");
for (const stage of STAGE_LIST) {
  assert.ok(stage.casualPlatforms.length >= 4, `${stage.id} casual platforms`);
  assert.ok(stage.competitivePlatforms.length >= 3, `${stage.id} competitive platforms`);
}

// 3. Verify 100% deterministic simulation (critical for rollback/reconciliation netcode!)
{
  const simA = createMatchState({
    matchId: "det-test",
    seed: 123456,
    stageId: "marineford",
    rules: BASE_RULES,
    skipIntro: true,
    participants: [
      { playerId: "p1", username: "Luffy", fighterId: "luffy", isBot: true, botDifficulty: "hard" },
      { playerId: "p2", username: "Zoro", fighterId: "zoro", isBot: true, botDifficulty: "hard" },
    ],
  });
  const simB = cloneMatchState(simA);

  for (let t = 0; t < 600; t++) {
    const inA = {
      0: computeAiInput(simA, simA.fighters[0], "hard"),
      1: computeAiInput(simA, simA.fighters[1], "hard"),
    };
    const inB = {
      0: computeAiInput(simB, simB.fighters[0], "hard"),
      1: computeAiInput(simB, simB.fighters[1], "hard"),
    };
    stepMatchTick(simA, inA);
    stepMatchTick(simB, inB);
  }

  assert.deepEqual(simA, simB, "Identical simulations diverged in full match state");
  assert.ok(
    simA.fighters[0].damage > 0 || simA.fighters[1].damage > 0,
    "Hard AI fighters must actively engage and deal damage",
  );
}

// 4. Verify Short Hop vs Full Hop physics
{
  const simShort = createMatchState({
    matchId: "hop-short",
    stageId: "marineford",
    rules: { ...BASE_RULES, competitiveStage: true },
    skipIntro: true,
    participants: [
      { playerId: "p1", username: "P1", fighterId: "sanji" },
      { playerId: "p2", username: "P2", fighterId: "jinbe" },
    ],
  });
  const simFull = cloneMatchState(simShort);

  // Tap Jump for 1 frame -> Short Hop
  stepMatchTick(simShort, { 0: { buttons: INPUT_BITS.JUMP, aimX: 0, aimY: 0 } });
  for (let i = 0; i < 4; i++) stepMatchTick(simShort, { 0: { buttons: 0, aimX: 0, aimY: 0 } });

  // Hold Jump through jumpsquat -> Full Hop
  for (let i = 0; i < 5; i++) stepMatchTick(simFull, { 0: { buttons: INPUT_BITS.JUMP, aimX: 0, aimY: 0 } });

  assert.ok(simFull.fighters[0].vy < simShort.fighters[0].vy, "Full hop must launch higher than short hop");
}

// 5. Verify Sanji Black Leg Momentum rewards varied moves & rejects move spam!
{
  const sim = createMatchState({
    matchId: "sanji-mom",
    stageId: "onigashima",
    rules: { ...BASE_RULES, competitiveStage: true },
    skipIntro: true,
    participants: [
      { playerId: "p1", username: "Sanji", fighterId: "sanji" },
      { playerId: "p2", username: "Franky", fighterId: "franky" },
    ],
  });
  sim.fighters[0].x = -20;
  sim.fighters[1].x = 12;

  // Land nlight once
  stepMatchTick(sim, { 0: { buttons: INPUT_BITS.LIGHT, aimX: 0, aimY: 0 } });
  for (let i = 0; i < 16; i++) stepMatchTick(sim, {});
  assert.equal(sim.fighters[0].sanjiMomentum, 1, "First hit builds 1 Momentum");

  // Reset positions & repeat nlight -> should NOT gain extra stack!
  sim.fighters[0].x = -20;
  sim.fighters[1].x = 12;
  sim.fighters[1].hitstunTicks = 0;
  stepMatchTick(sim, { 0: { buttons: INPUT_BITS.LIGHT, aimX: 0, aimY: 0 } });
  for (let i = 0; i < 16; i++) stepMatchTick(sim, {});
  assert.equal(sim.fighters[0].sanjiMomentum, 1, "Repeating same move must NOT build Momentum");

  // Land slight -> distinct move builds 2nd stack!
  sim.fighters[0].x = -20;
  sim.fighters[1].x = 14;
  sim.fighters[1].hitstunTicks = 0;
  stepMatchTick(sim, { 0: { buttons: INPUT_BITS.LIGHT | INPUT_BITS.RIGHT, aimX: 100, aimY: 0 } });
  for (let i = 0; i < 18; i++) stepMatchTick(sim, {});
  assert.equal(sim.fighters[0].sanjiMomentum, 2, "Distinct move builds 2nd Momentum stack");
}

// 6. Verify Willpower -> Ultimate Finisher Cinematic Lockstep -> Knockback Resolution!
{
  const sim = createMatchState({
    matchId: "ult-test",
    stageId: "thriller-bark",
    rules: { ...BASE_RULES, infiniteWillpower: true },
    skipIntro: true,
    participants: [
      { playerId: "p1", username: "Brook", fighterId: "brook" },
      { playerId: "p2", username: "Jinbe", fighterId: "jinbe" },
    ],
  });
  sim.fighters[0].x = -24;
  sim.fighters[1].x = 20;

  stepMatchTick(sim, { 0: { buttons: INPUT_BITS.ULTIMATE, aimX: 100, aimY: 0 } });
  for (let i = 0; i < 15 && sim.phase !== "cinematic"; i++) stepMatchTick(sim, {});
  assert.equal(sim.phase, "cinematic", "Connecting Ultimate must enter synchronized cinematic phase");
  assert.ok(sim.cinematic, "Cinematic state must be populated");

  while (sim.phase === "cinematic") {
    stepMatchTick(sim, {});
  }
  assert.equal(sim.fighters[0].stats.ultimatesLanded, 1, "Ultimates landed stat incremented");
  assert.ok(sim.fighters[1].damage >= 30, "Victim received Ultimate damage");
}

// 7. Smoke test every fighter's Unique ability across all 10 Straw Hats
for (const fid of FIGHTER_IDS) {
  const sim = createMatchState({
    matchId: `uniq-${fid}`,
    stageId: "zou",
    rules: BASE_RULES,
    skipIntro: true,
    participants: [
      { playerId: "p1", username: fid, fighterId: fid },
      { playerId: "p2", username: "Dummy", fighterId: "luffy" },
    ],
  });
  stepMatchTick(sim, { 0: { buttons: INPUT_BITS.UNIQUE, aimX: 100, aimY: 0 } });
  for (let i = 0; i < 20; i++) stepMatchTick(sim, {});
  assert.equal(sim.fighters[0].stats.uniqueUses, 1, `${fid} Unique ability triggered cleanly`);
}

// A tap during hitstop must remain buffered even if released before play resumes.
{
  const sim = createMatchState({
    matchId: "hitstop-buffer",
    stageId: "marineford",
    rules: { ...BASE_RULES, itemsEnabled: false, hazardsEnabled: false },
    skipIntro: true,
    participants: [
      { playerId: "p1", username: "P1", fighterId: "luffy" },
      { playerId: "p2", username: "P2", fighterId: "zoro" },
    ],
  });
  const fighter = sim.fighters[0];
  fighter.hitstopTicks = 3;
  stepMatchTick(sim, { 0: { buttons: INPUT_BITS.LIGHT, aimX: 0, aimY: 0 } });
  stepMatchTick(sim, {});
  stepMatchTick(sim, {});
  assert.equal(fighter.bufferedAction?.action, "light");
  assert.equal(fighter.bufferedAction?.ttl, 8, "Hitstop must not exhaust the buffer window");
  stepMatchTick(sim, {});
  assert.equal(fighter.activeMove, "nlight", "Buffered attack should start after hitstop");
}

// Jumping Point boosts both short and full jumps, not only full jumps.
{
  const base = createMatchState({
    matchId: "chopper-hop",
    stageId: "marineford",
    rules: { ...BASE_RULES, competitiveStage: true, itemsEnabled: false },
    skipIntro: true,
    participants: [
      { playerId: "p1", username: "Chopper", fighterId: "chopper" },
      { playerId: "p2", username: "P2", fighterId: "jinbe" },
    ],
  });
  const jumping = cloneMatchState(base);
  jumping.fighters[0].chopperForm = "jumping";
  jumping.fighters[0].chopperFormTicks = 300;
  for (const sim of [base, jumping]) {
    stepMatchTick(sim, { 0: { buttons: INPUT_BITS.JUMP, aimX: 0, aimY: 0 } });
    for (let i = 0; i < 4; i++) stepMatchTick(sim, {});
  }
  assert.ok(jumping.fighters[0].vy < base.fighters[0].vy, "Jumping Point should improve a short hop");
}

console.log("Grand Clash engine smoke tests passed (including full-state determinism, hitstop buffering and short hops).");
