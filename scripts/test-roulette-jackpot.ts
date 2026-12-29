/** Celestial and creator fruits only ever show up for captains who have won them, and the jackpot only offers a captain's own. `npx tsx scripts/test-roulette-jackpot.ts` */
import assert from "node:assert/strict";
import { dealWheel, WON, FRUITS, IDS, jackpotPrizes, RANKS, type FruitId, type Pocket } from "../src/components/ranked/roulette/data";
import { loanBag } from "../src/lib/fruit-tree";
const sets: FruitId[][] = [[], ["joy"], ["akuma"], ["joy", "akuma"], ["band"], ["joy", "akuma", "band"]], isW = (p: Pocket) => WON.includes(p as FruitId);
assert.ok(!IDS.filter((i) => !isW(i)).slice(0, 12).some(isW), "the wheel behind the title shows no Celestial");
for (const won of sets) {
  let shown = 0, both = 0;
  for (let i = 0; i < 40_000; i++) {
    const bag = loanBag(), w = dealWheel(bag, won), c = w.filter(isW) as FruitId[]; assert.equal(w.length, 12); assert.ok(c.every((x) => won.includes(x))); if (c.length) shown++; if (!w.includes("jackpot")) continue; if (c.length) both++;
    const p = jackpotPrizes(w, bag, won); assert.equal(new Set(p).size, 3); assert.ok(p.every((x) => bag.includes(x) || c.includes(x)), "never a fruit they don't own"); assert.deepEqual(p.filter(isW).sort(), [...c].sort().slice(0, 3)); const n = p.map((x) => RANKS[FRUITS[x].rank].n); assert.deepEqual(n, [...n].sort((a, b) => b - a), "best first");
  }
  assert.equal(shown > 0, won.length > 0); console.log(`won ${won.join(" + ") || "none"}: on ${(shown / 400).toFixed(1)}% of wheels, ${both} jackpots offered one`);
}
console.log("Only captains who have won a Celestial ever see it.");
