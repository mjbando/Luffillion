/** Celestial and creator fruits only ever show up for captains who have won them, on the wheel and in the jackpot. `npx tsx scripts/test-roulette-jackpot.ts` */
import assert from "node:assert/strict";
import { WON as CELESTIALS, FRUITS, IDS, jackpotPrizes, type FruitId, type Pocket } from "../src/components/ranked/roulette/data";
import { Duel } from "../src/components/ranked/roulette/duel";
const sets: FruitId[][] = [[], ["joy"], ["akuma"], ["joy", "akuma"], ["band"], ["joy", "akuma", "band"]], isC = (p: Pocket) => CELESTIALS.includes(p as FruitId);
assert.ok(!IDS.slice(0, 12).some(isC), "the wheel behind the title shows no Celestial");
const deal = (Duel.prototype as unknown as { deal: () => Pocket[] }).deal;
for (const owned of sets) {
  let shown = 0, both = 0; const me = { o: { owned, foeOwned: ["joy", "akuma", "band"] }, v: { round: 1 }, lastWheel: new Set<Pocket>(), roll: () => Math.random };
  for (let i = 0; i < 100_000; i++) {
    const w = deal.call(me), c = w.filter(isC) as FruitId[]; assert.equal(w.length, 12); assert.ok(c.every((x) => owned.includes(x))); if (c.length) shown++; if (!w.includes("jackpot")) continue;
    if (c.length) both++; const p = jackpotPrizes(w, owned); assert.equal(new Set(p).size, 3); assert.deepEqual(p.filter(isC).sort(), [...c].sort());
    assert.deepEqual(p.map((x) => FRUITS[x].rank), [...CELESTIALS.filter((x) => c.includes(x)).map((x) => FRUITS[x].rank), "mythic", "epic", "epic"].slice(0, 3));
  }
  assert.equal(shown > 0, owned.length > 0); console.log(`owns ${owned.join(" + ") || "none"}: Celestial on ${(shown / 1000).toFixed(1)}% of wheels, ${both} jackpots offered one`);
}
for (const owned of sets) assert.deepEqual(jackpotPrizes(["stone", "joy", "akuma", "band"], owned).filter(isC), owned); // Even if one were somehow on the wheel.
console.log("Only captains who have won a Celestial ever see it.");
