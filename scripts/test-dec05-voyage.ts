import assert from "node:assert/strict";
import { DAILY_SCHEDULE } from "../src/data/dailySchedule";
import { ORIGINAL_QUESTIONS, QUESTION_BANK } from "../src/data/questions";
import { TIER_ORDER } from "../src/data/tiers";
import { checkGuess, getDailyRun, getQuestionById, normalize, parseEntries } from "../src/lib/daily";
import { RANKED_QUESTIONS } from "../src/lib/ranked-questions";

const ids = ["daily-dec05-straw-hat-wearers", "daily-dec05-under-three-feet", "daily-dec05-fruit-succession", "daily-dec05-east-blue-victories", "daily-dec05-named-captain-crews", "daily-dec05-bonney-age", "daily-dec05-marine-pirate"];
const run = getDailyRun("2026-12-05");
assert.deepEqual(run.map(q => q.id), ids);
assert.deepEqual(DAILY_SCHEDULE["2026-12-05"], ids);
assert.equal(new Set(run.map(q => normalize(q.prompt))).size, 7);
const otherPrompts = new Set([...QUESTION_BANK, ...RANKED_QUESTIONS].filter(q => !ids.includes(q.id)).map(q => normalize(q.prompt)));
for (const q of run) {
  assert.equal(getQuestionById(q.id, "2026-12-05"), q);
  assert.ok(!otherPrompts.has(normalize(q.prompt)), `${q.id}: existing prompt`);
  assert.ok(!ORIGINAL_QUESTIONS.some(other => other.id === q.id));
  assert.ok(!RANKED_QUESTIONS.some(other => other.id === q.id));
  assert.equal(q.tiers.luffillion.length, 1, `${q.id}: top rarity`);
  for (const tier of TIER_ORDER) assert.ok(q.tiers[tier].length, `${q.id}: empty ${tier}`);
  const entries = parseEntries(q);
  assert.equal(entries.length, Object.values(q.tiers).flat().length, `${q.id}: duplicate canonical name`);
  const aliases = new Map<string, string>();
  for (const entry of entries) for (const part of entry.rawParts) {
    const key = normalize(part);
    assert.ok(!aliases.has(key) || aliases.get(key) === entry.name, `${q.id}: ambiguous ${part}`);
    aliases.set(key, entry.name);
    const result = checkGuess(q, part);
    assert.equal(result?.name, entry.name, `${q.id}: ${part}`);
    assert.equal(result?.tier, entry.tier, `${q.id}: ${part} tier`);
    assert.equal(result?.points, entry.points, `${q.id}: ${part} points`);
  }
}
for (const name of ["Luffy", "Roger", "Nami", "Robin", "Usopp", "O-Tama", "Sweet Pea"]) assert.ok(checkGuess(run[0], name), name);
for (const name of ["Koby", "Kuzan", "X Drake", "Rosinante", "Vergo", "Jango", "Diez Barrels"]) assert.ok(checkGuess(run[6], name), name);
assert.equal(checkGuess(run[6], "Axe Hand Morgan"), null); // escaped custody, not a known pirate crew member
for (const name of ["Luffy", "Joy Boy", "Prince Loki", "Warrior God", "Kid", "Captain John", "Ganzui", "Mr. 5", "Perona", "Gill Bastar", "Big Mom", "Carmel", "Kaido", "Kaidou", "Momonosuke", "Momo", "Bonney", "Brulee", "Caesar", "Oars"]) assert.ok(checkGuess(run[2], name), name);
for (const name of ["Hatchan", "Jango", "Morgan", "Cabaji", "Sham", "Buchi", "Kuroobi", "Chew", "Tashigi", "Fullbody", "Momoo", "Nezumi"]) assert.ok(checkGuess(run[3], name), name);
for (const name of ["Law", "Masked Deuce", "S-Snake"]) assert.equal(checkGuess(run[2], name), null, name);
assert.equal(checkGuess(run[2], "Luffy")?.tier, "common");
assert.equal(checkGuess(run[2], "Gill Bastar")?.name, "Gil Bastar");
assert.equal(checkGuess(run[2], "Gil Bastar")?.tier, "luffillion");
assert.equal(checkGuess(run[2], "Kaido")?.tier, "uncommon");
assert.equal(checkGuess(run[2], "Momo")?.tier, "rare");
assert.equal(checkGuess(run[2], "Bonney")?.tier, "rare");
assert.equal(checkGuess(run[2], "Charlotte Brulee")?.tier, "epic");
assert.equal(checkGuess(run[2], "Gangster Gastino")?.name, "Caesar Clown");
assert.equal(checkGuess(run[2], "Oars Jr."), null); // not the Thriller Bark zombie
assert.equal(checkGuess(run[3], "Mohji"), null); // slipped and knocked himself out; indirect defeat is debatable
assert.equal(checkGuess(run[3], "Pearl"), null); // Gin, not Sanji, defeats Pearl
assert.equal(checkGuess(run[3], "Richie"), null); // distracted, not defeated in the manga
assert.ok(checkGuess(run[4], "Straw Hats"));
assert.equal(checkGuess(run[4], "Bartolomeo Pirates")?.name, "Barto Club");
assert.equal(checkGuess(run[4], "Bartolomeo Pirates")?.tier, "rare"); // alternate crew name, manga ch. 1126
for (const name of ["A.O. Pirates", "Whirl Spider Pirates", "Spider Whirlwind Pirates", "Little Pirates", "Colon Pirates", "Collun Pirates", "Polo Pirates"]) assert.ok(checkGuess(run[4], name), name);
assert.equal(checkGuess(run[4], "Polo Pirates")?.tier, "luffillion");
assert.equal(checkGuess(run[4], "Polo Gram"), null); // answer is the crew, not its captain
assert.equal(checkGuess(run[4], "Pirate Armada"), null); // too vague to identify Krieg
assert.equal(checkGuess(run[4], "Heart Pirates"), null); // Law is not named Heart
for (const name of ["Luffy", "Chopper", "Jinbe", "Bonney", "Vegapunk", "Doll", "Bluegrass", "Pomsky"]) assert.ok(checkGuess(run[5], name), name);
assert.equal(checkGuess(run[5], "Kizaru"), null);
for (const name of ["Chopper", "Leo", "Mansherry", "Chouchou", "Pappag", "Pappagu", "Monsieur Pappag", "O-Toko", "Miss Bakkin", "Miss Buckin", "Manshelly", "Charlotte Normande", "Hattori", "Wicca", "Gancho", "Bian", "Kabu", "Pellini", "Grabar", "Tarara"]) assert.ok(checkGuess(run[1], name), name);
for (const name of ["Luffy", "Sugar", "Tama", "Hyogoro", "Zoro", "Stussy"]) assert.equal(checkGuess(run[1], name), null, name); // usual listed heights >= 3 feet
assert.equal(checkGuess(run[1], "Chopper")?.tier, "common");
assert.equal(checkGuess(run[1], "Hattori")?.tier, "rare");
assert.equal(checkGuess(run[1], "Pellini")?.tier, "luffillion");
console.log(`December 5: ${run.length} voyage-only questions, ${run.reduce((sum, q) => sum + parseEntries(q).length, 0)} answers and all listed aliases verified.`);
