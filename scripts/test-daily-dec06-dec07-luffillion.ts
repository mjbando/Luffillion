import assert from "node:assert/strict";
import { checkGuess, getDailyRun, parseEntries } from "../src/lib/daily";

// Chosen by familiarity, not measured player guess-frequency data.
const selections = {
  "2026-12-06": [
    ["Meverly"], ["Chiza Hotel"], ["Dokkoisho"], ["Howling Gab", "Gab", "Howling Gabu"],
    ["Ginger (Scientifique)", "Ginger (Scientist)"], ["Ahho Zurako", "Zurako"], ["Barbel", "Barbell"],
  ],
  "2026-12-07": [
    ["Alvero"], ["Forliewbs"], ["Noir"], ["Blyue"], ["Zombie 754"], ["Clione"], ["Disc J"],
  ],
} as const;
for (const [day, expected] of Object.entries(selections)) {
  const run = getDailyRun(day);
  assert.equal(run.length, 7);
  run.forEach((q, i) => {
    const top = parseEntries(q).filter(e => e.tier === "luffillion");
    assert.equal(q.tiers.luffillion.length, 1, `${q.id}: exactly one raw top-tier answer`);
    assert.equal(top.length, 1, `${q.id}: exactly one parsed top-tier answer`);
    assert.equal(top[0].name, expected[i][0]);
    for (const alias of expected[i]) {
      const answer = checkGuess(q, alias);
      assert.equal(answer?.name, expected[i][0], `${q.id}: ${alias}`);
      assert.equal(answer?.tier, "luffillion");
      assert.equal(answer?.points, 100);
    }
  });
}
for (const [day, index, guess] of [
  ["2026-12-06", 0, "Kasagon"], ["2026-12-06", 2, "Tsuno-Tokage"],
  ["2026-12-06", 3, "Hongo"], ["2026-12-06", 4, "Cornstarch"],
  ["2026-12-07", 2, "Neiro"], ["2026-12-07", 3, "DDT"],
  ["2026-12-07", 4, "Zombie 655"], ["2026-12-07", 5, "Hakugan"],
] as const) {
  const answer = checkGuess(getDailyRun(day)[index], guess);
  assert.equal(answer?.tier, "epic", `${day} ${guess} stays accepted at Epic`);
  assert.equal(answer?.points, 75);
}
console.log("December 6 and 7: one 100-point answer per question; alternatives remain playable.");
