/** Three pockets, one free pick, and what sea stone does. `npx tsx scripts/test-roulette-seastone.ts` */
import assert from "node:assert/strict";
import * as D from "../src/components/ranked/roulette/data";
import { Duel, type Options } from "../src/components/ranked/roulette/duel";
type Any = any; // eslint-disable-line @typescript-eslint/no-explicit-any
const stub = (own: Any = {}): Any => new Proxy({ heart: () => [0, 0], P: () => ({}), sun: {}, star: {}, bomb: {}, ...own } as Any, { get: (t, k) => (k in t ? t[k] : () => undefined) });
void (async () => {
  for (const side of ["you", "foe"] as const) for (const id of D.IDS) {
    const seen: string[] = [], d = new Duel(stub({ unleash: (x: string) => { seen.push(x); return { land: 0.1, end: 0.2 }; }, nullify: () => { seen.push("cancelled"); return { land: 0.1, end: 0.2 }; } }), stub(), { rival: D.RIVALS[0], player: D.PLAYERS[0], fruit: null } as Options, () => undefined) as Any, other = side === "you" ? "foe" : "you";
    d.v.round = 1; d.playing = true; Object.assign(d.v[side], { fruit: id, gauge: 1, hp: 700 }); Object.assign(d.v[other], { fruit: null, ward: 1, hp: 700 }); const go = async () => { void d.unleash(side); for (let i = 0; i < 14; i++) { d.tick(0.05); await new Promise((r) => setImmediate(r)); } };
    await go(); assert.deepEqual(seen, ["cancelled"], id); assert.equal(d.busy, false, id); assert.equal(d.v[other].hp, 700); assert.equal(d.v[side].hp, 700); assert.equal(d.v[side].gauge, 0); assert.equal(d.v[other].ward, 0); assert.equal(d.v.bomb ?? d.v.star ?? d.v.sun, null);
    if (id === "fury") continue; d.v[side].gauge = 1; await go(); assert.notEqual(seen[1], "cancelled", `${id}: only the first one fails`); assert.equal(seen.length, 2, id);
  }
  console.log(`Sea stone cancels the first special and only the first: checked all ${D.IDS.length} fruits, both sides.`);
})();
