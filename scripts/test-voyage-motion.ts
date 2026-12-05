import assert from "node:assert/strict";
import { seaKingX } from "../src/components/pixel/sea-king";
import { LAUGH_ARRIVAL_MS, laughArrivalOpacity } from "../src/components/pixel/laugh-arrival";
import { marineMeteor, METEOR_FALL_MS, METEOR_IMPACT_MS, METEOR_PERIOD, rightwardSwimOffset, seaKingForVoyage, wanoDragonX } from "../src/components/pixel/voyage-motion";

for (const width of [98, 360]) {
  for (const cycle of [0, 1, 2]) {
    const t = cycle * METEOR_PERIOD;
    const start = marineMeteor(t, width, 167);
    const before = marineMeteor(t + METEOR_FALL_MS - 0.001, width, 167);
    const impact = marineMeteor(t + METEOR_FALL_MS, width, 167);
    assert.equal(start.phase, "fall");
    assert.equal(before.phase, "fall");
    assert.equal(impact.phase, "impact");
    if (start.phase !== "fall" || before.phase !== "fall" || impact.phase !== "impact") throw new Error("Unexpected meteor phase");
    assert.equal(impact.y, 167 - 25); // Inside the bay, not the sky.
    assert.ok(Math.abs(before.x - impact.x) < 0.001 && Math.abs(before.y - impact.y) < 0.001);
    assert.equal(impact.progress, 0);
    assert.equal(marineMeteor(t + METEOR_FALL_MS + METEOR_IMPACT_MS, width, 167).phase, "idle");
    assert.equal(marineMeteor(t + METEOR_PERIOD - 1, width, 167).phase, "idle");
  }
}
// Tile positions subtract this offset; decreasing the offset moves right-facing
// fish and mermaids to the right, without flipping the camera's parallax.
for (const [parallax, speed] of [[0.35, 0.015], [0.3, 0.02]]) {
  assert.ok(rightwardSwimOffset(1000, 1000, parallax, speed) < rightwardSwimOffset(1000, 0, parallax, speed));
  assert.ok(rightwardSwimOffset(1010, 0, parallax, speed) > rightwardSwimOffset(1000, 0, parallax, speed));
}
// The selection is stable per day/player, varies across days and players, and
// produces a moderate frequency rather than every day or an extreme rarity.
const selected = Array.from({ length: 1000 }, (_, i) => seaKingForVoyage(`2026-12-${String(i % 30 + 1).padStart(2, "0")}:player-${i}`));
assert.ok(selected.filter(Boolean).length > 330 && selected.filter(Boolean).length < 470);
assert.equal(seaKingForVoyage("2026-12-01:player-1"), seaKingForVoyage("2026-12-01:player-1"));
for (const width of [98, 360]) {
  for (const t of [0, 1000, 5000]) assert.ok(wanoDragonX(width, t + 100) > wanoDragonX(width, t));
  const wrapT = (width + 235 - width * 0.55) / 0.022;
  assert.ok(wanoDragonX(width, wrapT - 0.01) > width + 190, "tail must clear the screen before wrap");
  assert.ok(wanoDragonX(width, wrapT + 0.01) < -37, "head must enter from offscreen");
  for (const t of [0, 1000, 5000]) assert.ok(seaKingX(width, t + 100) < seaKingX(width, t), "Sea King should swim left");
  const seaWrap = (width * 0.6 + 230) / 0.025;
  assert.ok(seaKingX(width, seaWrap - 0.01) < -229, "Sea King tail must leave before wrapping");
  assert.ok(seaKingX(width, seaWrap + 0.01) > width + 249, "Sea King head must return from offscreen");
}
assert.equal(laughArrivalOpacity(-1), 0);
assert.equal(laughArrivalOpacity(0), 0);
assert.ok(laughArrivalOpacity(350) > 0 && laughArrivalOpacity(350) < 1);
assert.equal(laughArrivalOpacity(1500), 1);
assert.ok(laughArrivalOpacity(LAUGH_ARRIVAL_MS - 200) < 0.2);
assert.equal(laughArrivalOpacity(LAUGH_ARRIVAL_MS), 0);
assert.equal(laughArrivalOpacity(LAUGH_ARRIVAL_MS + 500), 0);
console.log("Marineford timing, swimming, dragon flight, Sea King selection and Laugh Tale arrival passed");
