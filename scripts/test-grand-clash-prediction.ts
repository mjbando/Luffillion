import assert from "node:assert/strict";
import { cloneMatchState, createMatchState, stepMatchTick } from "../src/grand-clash/engine/simulation";
import { MatchPredictor } from "../src/grand-clash/net/prediction";
import { INPUT_BITS, type MatchRules, type PlayerInputFrame } from "../src/grand-clash/types";

const rules: MatchRules = { mode: "quick-play", stocks: 3, durationSeconds: 300, competitiveStage: true,
  hazardsEnabled: false, itemsEnabled: false, itemSpawnRate: "medium", ultimatesEnabled: true, teamsEnabled: false,
  damageMultiplier: 1, knockbackMultiplier: 1 };
const initial = createMatchState({ matchId: "prediction", seed: 123, stageId: "marineford", rules, skipIntro: true,
  participants: [{ playerId: "a", username: "A", fighterId: "luffy" }, { playerId: "b", username: "B", fighterId: "zoro" }] });
const authoritative = cloneMatchState(initial);
const predictor = new MatchPredictor(initial);
const right: PlayerInputFrame = { buttons: INPUT_BITS.RIGHT, aimX: 100, aimY: 0 };
const left: PlayerInputFrame = { buttons: INPUT_BITS.LEFT, aimX: -100, aimY: 0 };
let snapshot = cloneMatchState(initial);
for (let t = 0; t < 20; t++) {
  // The client guessed the opponent's first ten inputs incorrectly.
  stepMatchTick(authoritative, { 0: right, 1: left });
  predictor.predict({ 0: right, 1: t < 10 ? right : left });
  if (t === 9) snapshot = cloneMatchState(authoritative);
}
assert.notDeepEqual(predictor.getState(), authoritative);
assert.deepEqual(predictor.reconcile(snapshot), { accepted: true, replayedTicks: 10, historyMissing: false });
assert.deepEqual(predictor.getState(), authoritative, "rollback must replay from the authoritative world");
assert.equal(predictor.reconcile(snapshot).accepted, false, "duplicate snapshot ignored");
assert.equal(predictor.reconcile({ ...snapshot, matchId: "other", tick: 11 }).accepted, false);
const exposed = predictor.getState();
exposed.fighters[0].x = 999999;
assert.notEqual(predictor.getState().fighters[0].x, 999999);

const short = new MatchPredictor(initial, 3);
for (let i = 0; i < 8; i++) short.predict({ 0: right });
const older = cloneMatchState(initial);
stepMatchTick(older, {});
assert.deepEqual(short.reconcile(older), { accepted: true, replayedTicks: 0, historyMissing: true });
assert.deepEqual(short.getState(), older, "missing history snaps safely");
const ahead = cloneMatchState(authoritative);
assert.equal(short.reconcile(ahead).accepted, true);
assert.equal(short.getState().tick, ahead.tick, "future snapshot replaces local prediction");
console.log("Grand Clash rollback prediction tests passed.");
