import assert from "node:assert/strict";
import { QUESTION_BANK, type Question } from "../src/data/questions";
import { ADVENTURE_FACTS, answerAdventure } from "../src/data/adventure/questions";
import { RANKED_QUESTIONS } from "../src/lib/ranked-questions";
import { checkGuess, getDailyRun, parseEntries } from "../src/lib/daily";

function same(q: Question, original: string, alternate: string) {
  const expected = checkGuess(q, original);
  assert.ok(expected, `${q.id}: missing ${original}`);
  const result = checkGuess(q, alternate);
  assert.equal(result?.name, expected.name, `${q.id}: ${alternate}`);
  assert.equal(result?.tier, expected.tier, `${q.id}: ${alternate} tier`);
  assert.equal(result?.points, expected.points, `${q.id}: ${alternate} points`);
}
function question(id: string) {
  const q = QUESTION_BANK.find((item) => item.id === id);
  assert.ok(q, id);
  return q;
}

// Audit every applicable non-letter-restricted bank, not just the reported question.
for (const q of [...QUESTION_BANK, ...RANKED_QUESTIONS, ...getDailyRun("2026-11-23"), ...getDailyRun("2026-11-24"), ...getDailyRun("2026-11-25")]) {
  if (!q.id.includes("--starts-") && checkGuess(q, "Kizaru")) same(q, "Kizaru", "Admiral Kizaru");
}
for (const fact of ADVENTURE_FACTS.filter((f) => f.answers.split("|").includes("Kizaru"))) {
  assert.equal(answerAdventure(fact, "Admiral Kizaru")?.name, answerAdventure(fact, "Kizaru")?.name, fact.id);
}
assert.ok(ADVENTURE_FACTS.filter((f) => f.answers.split("|").includes("Kizaru")).length >= 2);

for (const q of [question("swords"), question("characters--or--swords"), getDailyRun("2026-12-04")[6]]) {
  same(q, "Kazemachi", "Rayleighs sword");
  same(q, "Kazemachi", "Silvers Rayleigh's sword");
  assert.equal(checkGuess(q, "Rayleighs sword")?.tier, "epic");
  assert.equal(checkGuess(q, "Rayleighs sword")?.name, "Kazemachi");
  same(q, "Gryphon", "Shanks sword");
  assert.equal(parseEntries(q).filter((e) => e.name === "Kazemachi").length, 1);
}
const rankedSwords = RANKED_QUESTIONS.find((q) => q.id === "swords");
assert.ok(rankedSwords);
same(rankedSwords, "Kazemachi", "Rayleighs sword");
same(rankedSwords, "Gryphon", "Shanks sword");
const marines = question("marines");
for (const [name, title] of [["Kizaru", "Admiral Borsalino"], ["Akainu", "Fleet Admiral Sakazuki"], ["Aokiji", "Admiral Kuzan"]]) same(marines, name, title);
assert.equal(checkGuess(marines, "Admiral Luffy"), null);
assert.equal(checkGuess(marines, "Fleet Admiral Kizaru"), null);
assert.equal(checkGuess(question("q-wano-swords"), "Rayleighs sword"), null);
assert.equal(checkGuess(question("swords"), "Luffys sword"), null);
assert.equal(checkGuess(question("characters"), "Shanks sword"), null);
const k = question("characters--starts-k");
assert.ok(checkGuess(k, "Kizaru"));
assert.equal(checkGuess(k, "Admiral Kizaru"), null);
const r: Question = { id: "swords--starts-r", prompt: "Name a sword that starts with R.", hint: "", tiers: { common: [], uncommon: [], rare: [], epic: ["Rayleigh's Saber"], luffillion: [] } };
assert.ok(checkGuess(r, "Rayleighs sword"));
assert.equal(checkGuess(r, "Silvers Rayleighs sword"), null);
assert.equal(checkGuess(r, "Kazemachi"), null); // old letter-filtered question stays frozen
const kSword = question("swords--starts-k");
assert.equal(checkGuess(kSword, "Kazemachi")?.name, "Kazemachi");
assert.equal(checkGuess(kSword, "Rayleighs sword"), null);
// These contextual aliases must not turn a character named Ace into Roger's weapon.
const fake: Question = { id: "ambiguous", prompt: "Name a character.", hint: "", tiers: { common: ["Ace", "Shanks"], uncommon: [], rare: [], epic: [], luffillion: [] } };
assert.equal(checkGuess(fake, "Roger's sword"), null);
assert.equal(checkGuess(fake, "Shanks sword"), null);
const rareAdmiral: Question = { id: "test-rare", prompt: "Name a character.", hint: "", tiers: { common: [], uncommon: [], rare: [], epic: [], luffillion: ["Borsalino"] } };
same(rareAdmiral, "Borsalino", "Admiral Kizaru");
const collision: Question = { id: "test-collision", prompt: "Name a character.", hint: "", tiers: { common: ["Kizaru"], uncommon: ["Admiral Kizaru"], rare: [], epic: [], luffillion: [] } };
assert.equal(checkGuess(collision, "Admiral Kizaru")?.tier, "uncommon"); // explicit canonical wins
const absent: Question = { id: "test-absent", prompt: "Name a Marine.", hint: "", tiers: { common: ["Akainu"], uncommon: [], rare: [], epic: [], luffillion: [] } };
assert.equal(checkGuess(absent, "Admiral Kizaru"), null);
console.log("Answer equivalence: daily, archive, ranked, adventure, tiers, category and letter restrictions verified.");
