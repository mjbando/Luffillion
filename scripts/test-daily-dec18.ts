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
for (const [index, name] of [[0, "Saturn"], [1, "Dragon"], [4, "Tom"], [4, "Blueno"], [5, "Tesoro"], [5, "Bullet"], [5, "Saturn"]] as const) {
  assert.equal(checkGuess(questions[index], name), null, `${name} should not match Q${index + 1}`);
}
assert.equal(getQuestionById("q-oro-jackson", "2026-12-17")?.prompt, getQuestionById("q-oro-jackson")?.prompt);
assert.equal(getDailyRun("2026-12-17")[0].id, "daily-dec17-01");
console.log("December 18: schedule, day isolation, aliases, exclusions and tiers passed.");
