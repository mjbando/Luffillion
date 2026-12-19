import assert from "node:assert/strict";
import { checkGuess, getDailyRun, getQuestionById, normalize } from "../src/lib/daily";
import { DAILY_SCHEDULE } from "../src/data/dailySchedule";
import { QUESTION_BANK, ORIGINAL_QUESTIONS } from "../src/data/questions";
import { TIER_CONFIG, type Tier } from "../src/data/tiers";

const day = "2026-12-19";
const run = getDailyRun(day);
assert.equal(run.length, 7);
assert.deepEqual(run.map((q) => q.id), DAILY_SCHEDULE[day]);
assert.equal(new Set(run.map((q) => q.id)).size, 7);
assert.equal(new Set(run.map((q) => q.prompt)).size, 7);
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
for (const [i, answers] of [
  [0, ["Karoo", "Eyelashes", "Stomp", "Cowboy", "Ivan X", "Bourbon Jr", "Centaur", "Hikoichi"]],
  [1, ["Balls", "Swamp", "Iron", "String", "Challenge of the Ball"]],
  [2, ["Wado Ichimonji", "Sandai Kitetsu", "Yubashiri", "Shusui", "Enma"]],
  [3, ["Rocket Man", "Puffing Tom", "Puffing Ice"]],
  [4, ["Nami", "Usopp", "Robin", "Porche", "Capote", "Monda"]],
  [5, ["Kaku", "Jabra", "Kalifa", "Kumadori", "Fukuro"]],
  [6, ["Zeus", "Prometheus", "Napoleon", "Hera"]],
] as const) for (const answer of answers) assert.ok(checkGuess(run[i], answer), `Q${i + 1}: missing ${answer}`);
for (const [i, answers] of [
  [0, ["Vivi", "Pell", "Igaram Jr"]],
  [1, ["Enel", "Satori", "Gedatsu", "Ohm", "Shura"]],
  [2, ["Nidai Kitetsu", "Yoru", "Ace"]],
  [3, ["Blue Station", "Water 7", "Thousand Sunny"]],
  [4, ["Luffy", "Foxy", "Chopper", "Zoro"]],
  [5, ["Lucci", "Blueno", "Spandam", "Nero"]],
  [6, ["King Baum", "Pandora", "Misery"]],
] as const) for (const answer of answers) assert.equal(checkGuess(run[i], answer), null, `Q${i + 1}: unexpected ${answer}`);
console.log("December 19: schedule, isolation, earlier prompts, aliases, tiers, and exclusions passed.");
