/** The one-of-one Headband Fruit: whose it is, what it does, and that Mirror and Trade cannot take it. `npx tsx scripts/test-creator-fruit.ts` */
import assert from "node:assert/strict";
import { ONE_OF_ONE } from "../src/data/playable-characters";
import { CREATOR_FRUITS } from "../src/lib/celestial-fruits";
import * as D from "../src/components/ranked/roulette/data";
import { Duel, type Options } from "../src/components/ranked/roulette/duel";
import type { FruitId } from "../src/components/ranked/roulette/data";
type Any = any; // eslint-disable-line @typescript-eslint/no-explicit-any
const stub = (): Any => new Proxy({ heart: () => [0, 0], unleash: () => ({ land: 0.1, end: 0.2 }), P: () => ({}), sun: {}, star: {}, bomb: {} } as Any, { get: (t, k) => (k in t ? t[k] : () => undefined) });
async function use(you: FruitId, foe: FruitId, side: "you" | "foe" = "you", from?: Any) {
  const seen: string[] = [], s = stub(); s.unleash = (id: string) => { seen.push(id); return { land: 0.1, end: 0.2 }; };
  const d = new Duel(s, stub(), { rival: D.RIVALS[0], player: D.PLAYERS[0], fruit: null } as Options, () => undefined) as Any; const said: string[] = [], banner = d.banner.bind(d); d.banner = (...a: Any[]) => { said.push(a[0]); banner(...a); };
  d.v.round = 1; d.playing = true; Object.assign(d.v.you, { fruit: you, gauge: 1 }); Object.assign(d.v.foe, { fruit: foe, gauge: 1 }); void d.unleash(side, from); for (let i = 0; i < 40; i++) { d.tick(0.05); await new Promise((r) => setImmediate(r)); } return { v: d.v, seen, said };
}
void (async () => {
  for (const f of CREATOR_FRUITS) { assert.ok(f.skin in ONE_OF_ONE); assert.ok(D.WON.includes(f.id)); assert.equal(D.FRUITS[f.id].rank, "creator"); }
  let r = await use("band", "flame"); assert.deepEqual(r.seen, ["band"]); assert.equal(r.v.foe.hp, D.HEALTH - D.POWER.band); assert.equal(r.v.you.gauge, D.LOCKED_IN); assert.ok(r.said.includes("LOCKED IN!"));
  r = await use("flame", "ice"); assert.equal(r.v.you.gauge, 0);
  r = await use("mirror", "band"); assert.deepEqual(r.seen, ["light"], "Mirror cannot copy it"); assert.equal(r.v.you.gauge, 0);
  r = await use("trade", "band"); assert.equal(r.v.you.fruit, "trade"); assert.equal(r.v.foe.fruit, "band", "Trade cannot take it"); assert.ok(r.said.includes("THE HEADBAND STAYS ON!"));
  r = await use("trade", "quake"); assert.equal(r.v.you.fruit, "quake");
  r = await use("ice", "flame", "foe", { k: "ult", id: "band", roll: 1 }); assert.deepEqual(r.seen, ["light"], "nor can a captain claim it from the other end");
  // Damage over a full bar's worth of power, next to the Mythics' own (whose extra effects come on top).
  const worth = D.POWER.band / (1 - D.LOCKED_IN); assert.ok(D.POWER.band < D.POWER.quake && worth > D.POWER.quake && worth < D.POWER.joy * 1.25, String(worth)); console.log(`Headband Fruit: about ${Math.round(worth)} a bar. test-fruit-balance.ts weighs it among the Mythics.`);
  console.log("One owner, no copies, no trades.");
})();
