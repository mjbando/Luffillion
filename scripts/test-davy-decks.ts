/** npx tsx scripts/test-davy-decks.ts — the packs always give a full crew, and every pirate in them can be drawn. */
import { JOBS, PIRATES, RARITIES, ROSTER, type Rarity } from "../src/data/davy-roster";
import { bestDeck, dealPack, isDeck, loanDeck, repairDeck, STARTER_PACKS } from "../src/lib/davy-deck";
import { characterById } from "../src/data/playable-characters";
let bad = 0; const ok = (x: boolean, m: string) => { if (!x) { bad++; console.log("FAIL", m); } };
ok(PIRATES.size === ROSTER.length, `a pirate is listed twice: ${ROSTER.map((r) => r[0]).filter((x, i, l) => l.indexOf(x) !== i)}`);
for (const [id] of ROSTER) if (id !== "luffy") ok(!!characterById(id) && (characterById(id).id as string) === id, `nobody is drawn for ${id}`);
for (const r of RARITIES) console.log(r.padEnd(10), JOBS.map((j) => `${j} ${[...PIRATES.values()].filter((p) => p.rarity === r && p.job === j).length}`).join("  "));
const seen = new Set<string>();
for (const mode of ["random", "stubborn"] as const) for (let n = 0; n < 40000; n++) {
  const own = new Set<string>(); STARTER_PACKS.forEach((r, i) => {
    const c = dealPack(r, own, STARTER_PACKS.length - i - 1); c.forEach((x) => seen.add(x)); ok(c.length === 3 && new Set(c).size === 3 && c.every((x) => PIRATES.get(x)!.rarity === r && !own.has(x)), `bad pack ${r} ${c}`);
    // The stubborn captain keeps taking jobs they already have.
    const jobs = [...own].map((x) => PIRATES.get(x)!.job), same = c.filter((x) => jobs.includes(PIRATES.get(x)!.job)); own.add(mode === "stubborn" && same.length ? same[0] : c[Math.floor(Math.random() * 3)]);
  });
  ok(own.size === 8 && isDeck(bestDeck(own)), "somebody finished without a full crew"); const d = bestDeck(own)!, lost = new Set(own); lost.delete(d[2]); const fixed = repairDeck(d, lost); ok(!fixed || (isDeck(fixed) && !fixed.includes(d[2])), "a mended deck still had somebody who left"); if (bad > 5) process.exit(1);
}
const packs = [...PIRATES.values()].filter((p) => RARITIES.indexOf(p.rarity) <= 4); ok(packs.every((p) => seen.has(p.id)), "somebody never comes out of a pack"); ok([...seen].every((x) => !["mythic", "celestial"].includes(PIRATES.get(x)!.rarity as Rarity)), "a mythic came out of a pack");
for (let n = 0; n < 2000; n++) ok(isDeck(loanDeck()), "a borrowed crew was short");
console.log(bad ? `${bad} problems` : `All good: ${seen.size} pirates come out of packs`); process.exit(bad ? 1 : 0);
