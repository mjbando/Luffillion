import assert from "node:assert/strict";
import { forOldPages } from "../src/lib/art-version";
// A page left open since before a captain existed is shown Luffy in their place; an up to date one sees the captain.
const body = { activeMatch: { opponent: { username: "JackTheBus", characterId: "headband-captain" } }, leaderboard: [{ characterId: "law" }] };
assert.equal(forOldPages(body, 0).activeMatch.opponent.characterId, "luffy");
assert.equal(forOldPages(body, NaN).activeMatch.opponent.characterId, "luffy");
assert.equal(forOldPages(body, 0).leaderboard[0].characterId, "law");
assert.equal(forOldPages(body, 1), body);
console.log("Old pages never get a captain they can't draw.");
