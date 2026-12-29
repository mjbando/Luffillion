/** npx tsx scripts/test-davy-decks.ts — the packs always give a full crew, and every pirate in them can be drawn. */
import { JOBS, PIRATES, RARITIES, ROSTER, type Rarity } from "../src/data/davy-roster";
import { bestDeck, dealLocker, dealPack, FORGE, forged, forgeProblem, isCrew, LOCKER_FIRST, lockerRarity, isDeck, loanDeck, repairDeck, STARTER_PACKS } from "../src/lib/davy-deck";
import { lockerAnswers, lockerJudge, lockerPool, lockerQuestion } from "../src/lib/davy-locker";
import { parseEntries } from "../src/lib/daily";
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
// One Mythic and one Celestial to a deck, however many a captain owns.
const ALL = [...PIRATES.values()]; for (let n = 0; n < 4000; n++) { const own = new Set(ALL.filter(() => Math.random() < 0.3).map((p) => p.id)), d = bestDeck(own), full = JOBS.every((j) => ALL.some((p) => own.has(p.id) && p.job === j && !["mythic", "celestial"].includes(p.rarity))); ok(!full || isDeck(d), "a full crew had no deck"); if (d) { ok(isDeck(d) && d.every((x) => own.has(x)), "a best deck broke the rules"); const lost = new Set(own); d.slice(0, 2).forEach((x) => lost.delete(x)); const r = repairDeck(d, lost); ok(!r || (isDeck(r) && r.every((x) => lost.has(x))), "a mended deck broke the rules"); } }
ok(!isDeck(["loki", "rocks-d-xebec", "imu", "saint-mars", "saint-nusjuro"]) && isCrew(["loki", "rocks-d-xebec", "imu", "saint-mars", "saint-nusjuro"]), "five Mythics are a crew, not a deck");
const day = (n: number) => new Date(Date.parse(`${LOCKER_FIRST}T12:00:00Z`) + n * 864e5).toISOString().slice(0, 10); ok([0, 1, 2, 3, 4, 5].map((n) => lockerRarity(day(n))).join() === "rare,epic,legendary,rare,epic,legendary" && lockerRarity(day(-1)) === "legendary", "the Locker's days are out of order");
for (let n = 0; n < 6000; n++) { const own = new Set(ALL.filter(() => Math.random() < 0.3).map((p) => p.id)), r = lockerRarity(day(n)), c = dealLocker(r, own); ok(c.length === 3 && new Set(c).size === 3 && c.every((x) => PIRATES.get(x)!.rarity === r), `a bad Locker ${c}`); } ok(lockerPool() > 300, "too few Locker questions"); console.log(`The Locker asks ${lockerPool()} questions.`);
// The Forge: the right number of one rarity, never the last of a job, and always the next rarity up.
for (const r of RARITIES) { const w = FORGE[r]; if (!w) { ok(r === "celestial", `${r} can't be forged`); continue; } ok(RARITIES.indexOf(w.to) === RARITIES.indexOf(r) + 1, "the Forge skipped a rarity"); const L = ALL.filter((p) => p.rarity === r).slice(0, w.n), crew = new Map(loanDeck().map((x) => [x, 1])); for (const p of L) crew.set(p.id, (crew.get(p.id) ?? 0) + 1); const ids = L.map((p) => p.id); while (ids.length < w.n) { ids.push(ids[0]); crew.set(ids[0], crew.get(ids[0])! + 1); }
  ok(forgeProblem(ids, crew) === null, `${r} wouldn't melt: ${forgeProblem(ids, crew)}`); ok(!!forgeProblem(ids.slice(1), crew) && !!forgeProblem([...ids.slice(1), "zz"], crew) && !!forgeProblem([...ids.slice(1), ALL.find((p) => p.rarity !== r)!.id], crew), "the Forge took the wrong pirates"); const got = forged(w.to, new Set(crew.keys())); ok(PIRATES.get(got)!.rarity === w.to && !crew.has(got), "the Forge gave the wrong pirate"); }
{ const five = JOBS.map((j) => ALL.find((p) => p.rarity === "common" && p.job === j)!.id); ok(!!forgeProblem(five.slice(0, 3), new Map(five.map((x) => [x, 1]))), "the Forge emptied a role"); ok(!!forgeProblem([five[0], five[0], five[0]], new Map([[five[0], 2]])), "the Forge melted somebody twice"); }
for (let n = 0; n < 300; n++) { const q = lockerQuestion()!, E = parseEntries(q), hard = E.find((e) => e.tier === "epic")!, easy = E.find((e) => e.tier === "common")!; ok(lockerJudge(q.id, hard.name) === "opens", `${q.prompt}: ${hard.name} should open it`); ok(lockerJudge(q.id, easy.name) === "easy", `${q.prompt}: ${easy.name} is too easy`); ok(lockerJudge(q.id, "zzzz qqq") === "wrong", "nonsense got in"); ok(lockerAnswers(q.id).length >= 2, "nothing to show"); }
console.log(bad ? `${bad} problems` : `All good: ${seen.size} pirates come out of packs`); process.exit(bad ? 1 : 0);
