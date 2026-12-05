import assert from "node:assert/strict";
import { DAILY_SCHEDULE } from "../src/data/dailySchedule";
import { ORIGINAL_QUESTIONS } from "../src/data/questions";
import { TIER_ORDER } from "../src/data/tiers";
import { checkGuess, getDailyRun, getQuestionById, normalize, parseEntries } from "../src/lib/daily";
import { RANKED_QUESTIONS } from "../src/lib/ranked-questions";

const questions = getDailyRun("2026-12-04");
assert.deepEqual(questions.map((q) => q.id), [
  "daily-dec04-marineford", "daily-dec04-cover-filler", "daily-dec04-strawhat-vehicles",
  "daily-dec04-marines", "daily-dec04-mary-geoise-residents", "daily-dec04-nonhuman-fruit", "daily-dec04-weapons",
]);
for (const q of questions) {
  assert.equal(getQuestionById(q.id), q);
  assert.ok(!ORIGINAL_QUESTIONS.some((other) => other.id === q.id));
  assert.ok(!RANKED_QUESTIONS.some((other) => other.id === q.id));
  const entries = parseEntries(q);
  assert.equal(entries.length, Object.values(q.tiers).flat().length, `${q.id}: duplicate canonical answer`);
  assert.equal(q.tiers.luffillion.length, 1, `${q.id}: expected one top-rarity answer`);
  for (const tier of TIER_ORDER) assert.ok(q.tiers[tier].length > 0, `${q.id}: missing ${tier}`);
  const claimed = new Map<string, string>();
  for (const entry of entries) for (const alias of entry.rawParts) {
    const key = normalize(alias);
    const previous = claimed.get(key);
    assert.ok(!previous || previous === entry.name, `${q.id}: ambiguous alias ${alias}`);
    claimed.set(key, entry.name);
    const result = checkGuess(q, alias);
    assert.equal(result?.name, entry.name, `${q.id}: ${alias}`);
    assert.equal(result?.tier, entry.tier, `${q.id}: ${alias} tier`);
  }
}
assert.deepEqual(DAILY_SCHEDULE["2026-12-03"], ["q-arc-thriller-bark", "q-visited-islands", "q-supreme-blades", "q-ancient-zoan-fruit", "q-no-bounty", "q-fire", "q-germa-66"]);
assert.deepEqual(DAILY_SCHEDULE["2026-12-05"], ["daily-dec05-straw-hat-wearers", "daily-dec05-under-three-feet", "daily-dec05-fruit-succession", "daily-dec05-east-blue-victories", "daily-dec05-named-captain-crews", "daily-dec05-bonney-age", "daily-dec05-marine-pirate"]);
assert.equal(checkGuess(questions[0], "Roger")?.tier, "uncommon");
for (const name of ["Thatch", "Masked Deuce", "Jewelry Bonney", "Shachi"]) assert.ok(checkGuess(questions[0], name), name);
for (const name of ["Kadar", "Hototogisu", "Boo Kong", "Yarisugi", "Caesar Clown"]) assert.ok(checkGuess(questions[3], name), name);
assert.equal(checkGuess(questions[3], "Ronse")?.name, checkGuess(questions[3], "Lonz")?.name);
for (const name of ["Ivankov", "Kong", "Clapp"]) assert.ok(checkGuess(questions[4], name), name);
for (const name of ["Sasaki", "Scratchmen Apoo", "Charlotte Smoothie", "Lily Enstomach"]) assert.ok(checkGuess(questions[5], name), name);
for (const name of ["Senriku", "Walker", "Burn Bazooka", "Ragnir", "KX Launcher"]) assert.ok(checkGuess(questions[6], name), name);
assert.ok(!parseEntries(questions[6]).some((entry) => entry.rawParts.includes("Hasshoken Nail") || entry.rawParts.includes("Tone Dial")));
assert.equal(checkGuess(questions[3], "Garp")?.tier, "common");
assert.equal(checkGuess(questions[4], "Sabo"), null); // a visitor, not a resident
assert.equal(checkGuess(questions[6], "Shiryu's sword")?.name, "Raiu");
console.log(`December 4 voyage: ${questions.length} questions, ${questions.reduce((sum, q) => sum + parseEntries(q).length, 0)} canonical answers and all explicit aliases verified.`);
