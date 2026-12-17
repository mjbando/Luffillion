import assert from "node:assert/strict";
import { checkGuess, getDailyRun, getQuestionById, normalize } from "../src/lib/daily";
import { DAILY_SCHEDULE } from "../src/data/dailySchedule";

const day = "2026-12-18";
const questions = getDailyRun(day);
assert.deepEqual(questions.map((q) => q.id), DAILY_SCHEDULE[day]);
assert.equal(questions.length, 7);
for (const q of questions) {
  const taken = new Map<string, string>();
  for (const [tier, entries] of Object.entries(q.tiers)) {
    for (const raw of entries) {
      const [name, ...aliases] = raw.split("|");
      for (const key of [name, ...aliases].map(normalize)) {
        assert.ok(!taken.has(key) || taken.get(key) === name, `${q.id}: alias collision ${key}: ${name} / ${taken.get(key)}`);
        taken.set(key, name);
        const result = checkGuess(q, key);
        assert.equal(result?.name, name, `${q.id}: ${key} resolves incorrectly`);
        assert.equal(result?.tier, tier, `${q.id}: ${key} has incorrect tier`);
      }
    }
  }
  assert.notEqual(getQuestionById(q.id), q, `${q.id} is not day-scoped`);
}
assert.match(questions[0].prompt, /Mythical Zoan/);
assert.match(questions[1].prompt, /at least 1 billion/);
assert.match(questions[3].prompt, /pervert/);
for (const name of ["Akainu", "Kizaru", "Garp", "Greenbull", "Jack", "Fujitora"]) assert.equal(checkGuess(questions[1], name)?.tier, "epic", name);
for (const name of ["Dorry", "Brogy", "Loki", "Hancock", "Queen", "Katakuri", "Jinbe", "Sanji"]) assert.equal(checkGuess(questions[1], name)?.tier, "rare", name);
assert.equal(checkGuess(questions[1], "Sspaden")?.tier, "luffillion");
assert.equal(checkGuess(questions[0], "Warrior God")?.tier, "luffillion");
assert.equal(checkGuess(questions[0], "Momonosuke")?.tier, "uncommon");
assert.equal(checkGuess(questions[3], "Cobra")?.tier, "epic");
assert.equal(checkGuess(questions[3], "Eyelashes")?.tier, "luffillion");
assert.equal(checkGuess(questions[5], "Joy Boy")?.tier, "luffillion");
for (const [index, q] of questions.entries()) assert.ok(q.tiers.luffillion.length, `Q${index + 1} must have a Luffillion answer`);
for (const [index, name] of [[0, "Saturn"], [1, "Dragon"], [4, "Tom"], [4, "Blueno"], [5, "Tesoro"], [5, "Bullet"], [5, "Saturn"]] as const) {
  assert.equal(checkGuess(questions[index], name), null, `${name} should not match Q${index + 1}`);
}
// Re-audit: cover major omissions and both canonical and alternate spellings.
for (const [index, names] of [
  [0, ["Polo Marco", "God of War", "Momonosuke", "Momo", "Joy Boy"]],
  [1, ["Polo Marco", "Sspaden"]],
  [2, ["Gaban", "Sentomaru", "Dadan", "Chessmarimo", "Hajrudin", "Aokiji", "Law", "Mr 5", "Mihawk", "Charlotte Brûlée", "Zombie Lola", "Yeti Scotch", "Warrior God", "Pound", "Kalifa", "Foxy", "Pedro", "Kujaku", "Pearl", "Mohji", "Daifugo", "Babanuki", "Dorry", "Machvise", "Satori", "Gedatsu", "Hotori", "Kotori", "Beegirl", "Miss Bakkin"]],
  [3, ["Rayleigh", "Oden", "Aokiji", "Gaban", "Señor Pink"]],
  [4, ["Sodom", "Gomorrah", "Alice"]],
  [5, ["Minokoala", "Minotaurus", "Kaku", "Joy Boy", "Joyboy"]],
  [6, ["Big Mom", "Trafalgar Law", "Queen", "Saul", "Captain John", "Mother Carmel", "Enel"]],
] as const) {
  for (const name of names) assert.ok(checkGuess(questions[index], name), `${name} should match Q${index + 1}`);
}
// Rejected when the evidence does not establish the specific claim in the prompt.
for (const [index, names] of [
  [0, ["Cerberus"]],
  [2, ["Nusjuro", "Fujin", "Gurutaro", "Yamon", "Minochihuahua", "Hongo", "Limejuice", "Kagero", "Drug Peclo", "Pekkori", "Leonero"]],
  [3, ["Luffy", "Chopper", "King"]],
  [4, ["Hattori", "Tyrannosaurus"]],
  [5, ["Killingham", "Cerberus"]],
  [6, ["Hajrudin", "Pound", "Semimaru", "Akainu"]],
] as const) {
  for (const name of names) assert.equal(checkGuess(questions[index], name), null, `${name} lacks evidence for Q${index + 1}`);
}
// The ordinary Scotch and the Yeti Cool Brother must not collapse into one answer.
assert.notEqual(checkGuess(questions[2], "Scotch")?.name, checkGuess(questions[2], "Yeti Scotch")?.name);
for (const name of ["Mihar", "Binz", "Omatsuri", "Daddy Masterson"]) {
  assert.equal(checkGuess(questions[2], name), null, `${name} has no in-scope weapon use`);
}
assert.equal(getQuestionById("q-oro-jackson", "2026-12-17")?.prompt, getQuestionById("q-oro-jackson")?.prompt);
assert.equal(getDailyRun("2026-12-17")[0].id, "daily-dec17-01");
console.log("December 18: schedule, day isolation, aliases, exclusions and tiers passed.");
