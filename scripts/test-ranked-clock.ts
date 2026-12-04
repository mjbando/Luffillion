import assert from "node:assert/strict";
import { rankedClockOffset } from "../src/lib/ranked-clock";
assert.equal(rankedClockOffset(10_000, 9_800, 10_000), 100);
assert.equal(rankedClockOffset(10_000, 9_000, 10_000), 250);
assert.equal(rankedClockOffset(10_000, 10_001, 10_000), 0);
assert.equal(rankedClockOffset(15_000, 9_800, 10_000), 5100);
console.log("Ranked display clock estimates transit and limits slow-request correction.");
