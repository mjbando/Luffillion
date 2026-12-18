import assert from "node:assert/strict";
import { FixedTickClock } from "../src/grand-clash/engine/fixed-tick-clock";

const clock = new FixedTickClock(0);
let ticks = 0;
for (let now = 8; now <= 1000; now += 8) ticks += clock.advance(now);
assert.equal(ticks, 60, "8ms timer polling must yield 60 fixed ticks per second");
assert.equal(clock.advance(999), 0, "monotonic time must not run backward");
assert.equal(clock.advance(1000 + 10_000), 5, "long stalls must not create an unbounded catch-up spiral");
assert.equal(clock.advance(1000 + 10_000), 0, "dropped backlog cannot be replayed on next poll");
assert.throws(() => new FixedTickClock(0, 0));
assert.throws(() => new FixedTickClock(NaN));
console.log("Grand Clash fixed-tick clock tests passed.");
