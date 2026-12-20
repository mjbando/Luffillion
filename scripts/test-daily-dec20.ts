import assert from "node:assert/strict";
import { checkGuess, getDailyRun, getQuestionById, normalize } from "../src/lib/daily";
import { DAILY_SCHEDULE } from "../src/data/dailySchedule";
import { QUESTION_BANK, ORIGINAL_QUESTIONS } from "../src/data/questions";
import { TIER_CONFIG, type Tier } from "../src/data/tiers";

const day = "2026-12-20";
const run = getDailyRun(day);
assert.equal(run.length, 7);
assert.deepEqual(run.map((q) => q.id), DAILY_SCHEDULE[day]);
assert.equal(new Set(run.map((q) => q.id)).size, 7);
assert.equal(new Set(run.map((q) => q.prompt)).size, 7);
// Exact prompts and IDs as supplied for the December 20 replacement.
assert.deepEqual(run.map((q) => q.prompt), [
  "Name one of the seven captains who received a piece of Luffy's Vivre Card.",
  "Name a character who works or has worked as a shipwright.",
  "Name a character known as a musician or singer.",
  "Name a character known for gunfighting or long-range shooting.",
  "Name a character who is a cook, chef, or confectioner.",
  "Name a character who is a hybrid of two One Piece races.",
  "Name a character who is a scientist or inventor.",
]);
assert.deepEqual(run.map((q) => q.id), [
  "daily-dec20-01",
  "daily-dec20-02",
  "daily-dec20-03",
  "daily-dec20-04",
  "daily-dec20-05",
  "daily-dec20-06",
  "daily-dec20-07",
]);
// Protect the intended One in a Luffillion answer for every question.
for (const [i, answer] of [
  "Orlumbus",
  "Gina",
  "Bonk Punch",
  "Daddy Masterson",
  "Goldberg",
  "Charlotte Cinnamon",
  "Dr. Tsukimi",
].entries()) {
  assert.equal(run[i].tiers.luffillion[0].split("|")[0], answer);
  assert.equal(checkGuess(run[i], answer)?.points, 100);
}
for (const [i, q] of run.entries()) {
  assert.equal(QUESTION_BANK.filter((entry) => entry.id === q.id).length, 1);
  assert.equal(getQuestionById(q.id, day), q);
  assert.ok(!ORIGINAL_QUESTIONS.some((entry) => entry.id === q.id), "Daily snapshots must not enter Ranked/random pools");
  assert.equal(q.tiers.luffillion.length, 1);
  const keys = new Map<string, string>();
  for (const [tier, entries] of Object.entries(q.tiers)) {
    for (const raw of entries) {
      const [name, ...aliases] = raw.split("|");
      for (const key of [name, ...aliases].map(normalize)) {
        assert.ok(!keys.has(key) || keys.get(key) === name, `${q.id}: collision ${key}`);
        keys.set(key, name);
        const result = checkGuess(q, key);
        assert.equal(result?.name, name, `${q.id}: ${key} resolves to wrong answer`);
        assert.equal(result?.tier, tier, `${q.id}: ${key} resolves to wrong tier`);
        assert.equal(result?.points, TIER_CONFIG[tier as Tier].points);
      }
    }
  }
  assert.equal(checkGuess(q, q.tiers.luffillion[0].split("|")[0])?.points, 100, `Q${i + 1}`);
}
// The rare tier is intentionally empty on Q3; every other question fills it.
assert.equal(Object.keys(run[2].tiers.rare).length, 0);
for (const [i, q] of run.entries()) {
  if (i !== 2) assert.ok(q.tiers.rare.length > 0, `Q${i + 1}: rare tier must not be empty`);
}
// User-supplied aliases must resolve to the intended answers.
assert.equal(checkGuess(run[3], "Lucky Roo")?.name, "Lucky Roux");
assert.equal(checkGuess(run[3], "Roux")?.name, "Lucky Roux");
assert.equal(checkGuess(run[4], "Lucky Roo")?.name, "Lucky Roux");
assert.equal(checkGuess(run[4], "Roux")?.name, "Lucky Roux");
assert.equal(checkGuess(run[5], "Citron")?.name, "Charlotte Citron");
assert.equal(checkGuess(run[5], "Cinnamon")?.name, "Charlotte Cinnamon");
assert.equal(checkGuess(run[6], "Tsukimi")?.name, "Dr. Tsukimi");
// Every scheduled question stays unique against earlier voyages and other days.
const prior = new Set<string>();
for (let d = new Date("2026-11-23T12:00:00Z"); d < new Date(`${day}T12:00:00Z`); d.setUTCDate(d.getUTCDate() + 1)) {
  for (const q of getDailyRun(d.toISOString().slice(0, 10))) {
    prior.add(normalize(q.prompt));
    assert.ok(!run.some((fresh) => fresh.id === q.id));
  }
}
for (const q of run) assert.ok(!prior.has(normalize(q.prompt)), `repeated prompt: ${q.prompt}`);
for (const [otherDay, ids] of Object.entries(DAILY_SCHEDULE)) {
  if (otherDay !== day) for (const id of ids) assert.ok(!run.some((q) => q.id === id), `${otherDay}: unexpected reuse`);
}
// Tier spot checks across all seven questions.
assert.equal(checkGuess(run[0], "Bartolomeo")?.tier, "common");
assert.equal(checkGuess(run[0], "Cavendish")?.tier, "uncommon");
assert.equal(checkGuess(run[0], "Sai")?.tier, "uncommon");
assert.equal(checkGuess(run[0], "Leo")?.tier, "rare");
assert.equal(checkGuess(run[0], "Ideo")?.tier, "rare");
assert.equal(checkGuess(run[0], "Hajrudin")?.tier, "epic");
assert.equal(checkGuess(run[1], "Franky")?.tier, "common");
assert.equal(checkGuess(run[1], "Lucci")?.tier, "uncommon");
assert.equal(checkGuess(run[1], "Tilestone")?.tier, "rare");
assert.equal(checkGuess(run[1], "Minatomo")?.tier, "epic");
assert.equal(checkGuess(run[2], "Brook")?.tier, "common");
assert.equal(checkGuess(run[2], "Queen")?.tier, "uncommon");
assert.equal(checkGuess(run[2], "Monster")?.tier, "epic");
assert.equal(checkGuess(run[3], "Usopp")?.tier, "common");
assert.equal(checkGuess(run[3], "Beckman")?.tier, "common");
assert.equal(checkGuess(run[3], "Van Augur")?.tier, "common");
assert.equal(checkGuess(run[3], "Tamago")?.tier, "uncommon");
assert.equal(checkGuess(run[3], "Baby 5")?.tier, "rare");
assert.equal(checkGuess(run[3], "Bluejam")?.tier, "epic");
assert.equal(checkGuess(run[4], "Zeff")?.tier, "common");
assert.equal(checkGuess(run[4], "Streusen")?.tier, "uncommon");
assert.equal(checkGuess(run[4], "Wanze")?.tier, "rare");
assert.equal(checkGuess(run[4], "Cosette")?.tier, "epic");
assert.equal(checkGuess(run[5], "Kuma")?.tier, "common");
assert.equal(checkGuess(run[5], "Dellinger")?.tier, "uncommon");
assert.equal(checkGuess(run[5], "Wadatsumi")?.tier, "rare");
assert.equal(checkGuess(run[5], "Big Pan")?.tier, "epic");
assert.equal(checkGuess(run[6], "Vegapunk")?.tier, "common");
assert.equal(checkGuess(run[6], "Caesar")?.tier, "uncommon");
assert.equal(checkGuess(run[6], "Shaka")?.tier, "rare");
assert.equal(checkGuess(run[6], "Haredas")?.tier, "epic");
// Each question has several recognizable, lower-tier answers, plus an attainable 100-point answer.
for (const [i, answers] of [
  [0, ["Bartolomeo", "Cavendish", "Sai", "Don Sai", "Leo", "Ideo", "Hajrudin", "Orlumbus"]],
  [1, ["Franky", "Iceburg", "Tom", "Paulie", "Kaku", "Lucci", "Rob Lucci", "Blueno", "Kalifa", "Den", "Tilestone", "Peepley Lulu", "Stansen", "Minatomo", "Gina"]],
  [2, ["Brook", "Uta", "Apoo", "Queen", "Big Mom", "Charlotte Linlin", "Monster", "Bonk Punch"]],
  [3, ["Usopp", "Yasopp", "Beckman", "Benn Beckman", "Van Augur", "Bege", "Krieg", "Lucky Roux", "Lucky Roo", "Franky", "Kid", "Eustass Kid", "Blackbeard", "Marshall D. Teach", "Izo", "Doflamingo", "Apoo", "Queen", "Judge", "Vinsmoke Judge", "Tamago", "Pekoms", "Baby 5", "Trebol", "Gladius", "Vito", "Gotti", "Pell", "Curiel", "Wapol", "Babanuki", "Pacifista", "Caribou", "Wyper", "Genbo", "Braham", "York", "Lilith", "Atlas", "Bian", "Bellemere", "Fullbody", "Mr. 5", "Mr 5", "Gem", "Miss Father's Day", "Mr. 7", "Spandam", "Morgan", "Higuma", "Brannew", "Nezumi", "Bluejam", "Daddy Masterson"]],
  [4, ["Sanji", "Zeff", "Patty", "Carne", "Pudding", "Streusen", "Thatch", "Lucky Roux", "Lucky Roo", "Hachi", "Chiffon", "Wanze", "Terracotta", "Cosette", "Goldberg"]],
  [5, ["Kuma", "Bartholomew Kuma", "Pudding", "Chimney", "Dellinger", "Smoothie", "Praline", "Wadatsumi", "Big Pan", "Charlotte Citron", "Citron", "Charlotte Cinnamon", "Cinnamon"]],
  [6, ["Franky", "Usopp", "Chopper", "Vegapunk", "Caesar", "Judge", "Queen", "Hiriluk", "Lilith", "Edison", "Shaka", "Pythagoras", "Atlas", "York", "Wapol", "Lindbergh", "Hogback", "Bakkin", "Haredas", "Dr. Tsukimi", "Tsukimi"]],
] as const) for (const answer of answers) assert.ok(checkGuess(run[i], answer), `Q${i + 1}: missing ${answer}`);
// Accepted names are not implied for roles a character does not hold, nor for
// people who never held the listed job, received a Vivre Card piece, or were
// born a cross-race hybrid. Doctors count as scientists/inventors (Chopper,
// Hiriluk are on the list), so other doctors are not excluded on Q7.
for (const [i, answers] of [
  [0, ["Zoro", "Nami", "Luffy", "Jinbe", "Law", "Hancock", "Buggy", "Mihawk", "Shanks"]],
  [1, ["Zoro", "Nami", "Luffy", "Robin", "Usopp", "Sanji", "Chopper", "Brook", "Jinbe"]],
  [2, ["Zoro", "Nami", "Sanji", "Usopp", "Robin", "Chopper", "Franky", "Jinbe", "Law"]],
  [3, ["Nami", "Robin", "Chopper", "Brook", "Zoro", "Sanji", "Jinbe", "Vivi"]],
  [4, ["Zoro", "Nami", "Luffy", "Robin", "Usopp", "Brook", "Chopper", "Franky", "Jinbe"]],
  [5, ["Zoro", "Nami", "Luffy", "Usopp", "Sanji", "Robin", "Brook", "Jinbe", "Carrot", "Neptune"]],
  [6, ["Zoro", "Nami", "Sanji", "Luffy", "Brook", "Jinbe", "Vivi"]],
] as const) for (const answer of answers) assert.equal(checkGuess(run[i], answer), null, `Q${i + 1}: unexpected ${answer}`);
// Hints must not leak the top answer.
for (const [i, q] of run.entries()) {
  const top = q.tiers.luffillion[0].split("|")[0];
  assert.ok(!normalize(q.hint).includes(normalize(top)), `Q${i + 1}: hint leaks ${top}`);
}
console.log("December 20: schedule, prompts, isolation, aliases, tiers, and exclusions passed.");
