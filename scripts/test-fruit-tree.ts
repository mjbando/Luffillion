/** The Devil Fruit Tree: everybody ends up with every fruit, and the wheel keeps to its odds. `npx tsx scripts/test-fruit-tree.ts` */
import assert from "node:assert/strict";
import { CHANCE, dealWheel, FRUITS, WON, type FruitId, type Rank } from "../src/components/ranked/roulette/data";
import { COST, dealFruits, GROWN, isBag, loanBag, rarityOfFruit, STARTERS, SUN, TRACK } from "../src/lib/fruit-tree";
const count = (L: readonly string[]) => L.reduce<Record<string, number>>((o, r) => ({ ...o, [r]: (o[r] ?? 0) + 1 }), {});
assert.deepEqual(count(STARTERS), { common: 3, uncommon: 2, rare: 1, epic: 1, legendary: 1 }); assert.deepEqual(count([...STARTERS, ...TRACK]), count(GROWN.map(rarityOfFruit)), "the tree grows exactly the fruits there are");
for (let n = 0; n < 5000; n++) { const own = new Set<string>(); [...STARTERS, ...TRACK].forEach((r, i) => { const c = dealFruits(r, own); assert.ok(c.length && c.every((f) => rarityOfFruit(f) === r && !own.has(f))); if (i < 8) assert.equal(c.length, 3); own.add(c[Math.floor(Math.random() * c.length)]); }); assert.equal(own.size, GROWN.length); assert.ok(isBag(loanBag())); }
const wins = TRACK.reduce((n, r) => n + COST[r], 0) / SUN.win; console.log(`${GROWN.length} fruits: ${STARTERS.length} to start, ${TRACK.length} to grow, about ${wins} wins for all of them.`);
for (const [name, bag] of [["eight starters", null], ["every fruit", [...GROWN]]] as const) {
  const N = 60000, seen: Record<string, number> = {}; let twins = 0; for (let n = 0; n < N; n++) { const own = bag ?? loanBag(), w = dealWheel(own), at = Math.floor(Math.random() * 12), three = [0, 1, 2].map((d) => w[(at + d) % 12]); assert.equal(w.length, 12); assert.equal(w.filter((p) => p === "stone").length, 1); assert.ok(w.every((p) => p === "stone" || p === "jackpot" || own.includes(p))); if (new Set(three).size < 3) twins++;
    for (const r of new Set(three.map((p) => (p === "stone" || p === "jackpot" ? p : FRUITS[p].rank)))) seen[r] = (seen[r] ?? 0) + 1; }
  const p = (r: string) => (seen[r] ?? 0) / N; console.log(`${name}:`, Object.entries(seen).map(([r]) => `${r} ${(p(r) * 100).toFixed(1)}%`).join(", "), `| a double among the three: ${((twins / N) * 100).toFixed(1)}%`);
  for (const [r, want] of [["uncommon", 0.67], ["rare", 0.31], ["epic", 0.1], ["legendary", 0.05], ["jackpot", 0.015], ...(bag ? [["mythic", 0.025] as const, ["celestial", 0.015] as const] : [])] as const) assert.ok(Math.abs(p(r) - want) < Math.max(0.008, want * 0.1), `${name} ${r}: ${p(r)}`); assert.ok(p("common") > 0.88); assert.ok(twins / N < 0.06);
}
assert.ok(CHANCE.mythic! < CHANCE.legendary! && CHANCE.legendary! < CHANCE.epic!); const w = Array.from({ length: 40000 }, () => dealWheel(loanBag(), ["joy"] as FruitId[])); assert.ok(w.some((x) => x.includes("joy"))); assert.ok(w.every((x) => !x.some((p) => p !== "joy" && WON.includes(p as FruitId)))); console.log("The odds on the page are the odds on the wheel.", Object.keys(count(GROWN.map((i) => FRUITS[i].rank as Rank))).length, "rarities.");
assert.deepEqual([COST.common, COST.uncommon, COST.rare, COST.epic, COST.mythic, COST.celestial], [3, 5, 8, 12, 15, 30]); assert.ok(SUN.win + SUN.loss >= COST.common, "a win and a loss ripen a common"); assert.ok(GROWN.some((i) => rarityOfFruit(i) === "celestial"));
console.log("The track:", TRACK.map((r) => (r === "celestial" ? "*" : r[0].toUpperCase())).join(""));
