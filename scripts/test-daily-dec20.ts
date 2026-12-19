import assert from "node:assert/strict";
import { checkGuess, getDailyRun, normalize } from "../src/lib/daily";
import { DAILY_SCHEDULE } from "../src/data/dailySchedule";
import { QUESTION_BANK, ORIGINAL_QUESTIONS } from "../src/data/questions";
import { TIER_CONFIG, type Tier } from "../src/data/tiers";

const day = "2026-12-20";
const run = getDailyRun(day);
assert.equal(run.length, 7);
assert.deepEqual(run.map((q) => q.id), DAILY_SCHEDULE[day]);
assert.equal(new Set(run.map((q) => q.id)).size, 7);
assert.equal(new Set(run.map((q) => q.prompt)).size, 7);

const auditedAnswers = [
  ["Cavendish", "Sai", "Leo", "Ideo", "Hajrudin", "Orlumbus", "Bartolomeo"],
  ["Franky", "Iceburg", "Paulie", "Den", "Kaku", "Lucci", "Blueno", "Kalifa", "Tilestone", "Peepley Lulu", "Stansen", "Minatomo", "Gina", "Tom"],
  ["Brook", "Uta", "Apoo", "Queen", "Big Mom", "Bonk Punch", "Monster"],
  ["Usopp", "Yasopp", "Beckman", "Van Augur", "Bege", "Krieg", "Roux", "Franky", "Kid", "Blackbeard", "Izo", "Baby 5", "Doflamingo", "Trebol", "Gladius", "Vito", "Gotti", "Daddy Masterson", "Mr. 5", "Miss Father's Day", "Mr. 7", "Pell", "Curiel", "Spandam", "Morgan", "Wapol", "Higuma", "Brannew", "Apoo", "Judge", "Tamago", "Pekoms", "Queen", "Babanuki", "Pacifista", "Caribou", "Wyper", "Genbo", "Braham", "York", "Lilith", "Atlas", "Bian", "Bellemere", "Fullbody", "Nezumi", "Bluejam"],
  ["Sanji", "Patty", "Carne", "Pudding", "Streusen", "Thatch", "Roux", "Hachi", "Chiffon", "Wanze", "Terracotta", "Cosette", "Goldberg", "Zeff"],
  ["Chimney", "Pudding", "Dellinger", "Smoothie", "Praline", "Charlotte Citron", "Charlotte Cinnamon", "Big Pan", "Wadatsumi", "Kuma"],
  ["Franky", "Usopp", "Chopper", "Vegapunk", "Caesar", "Judge", "Queen", "Lindbergh", "Hiriluk", "Lilith", "Edison", "Shaka", "Pythagoras", "Atlas", "York", "Hogback", "Bakkin", "Haredas", "Dr. Tsukimi", "Wapol"],
];
for (const [i, answers] of auditedAnswers.entries()) {
  for (const answer of answers) assert.ok(checkGuess(run[i], answer), `Q${i + 1}: missing ${answer}`);
}

for (const [i, q] of run.entries()) {
  assert.equal(QUESTION_BANK.filter((entry) => entry.id === q.id).length, 1);
  assert.ok(!ORIGINAL_QUESTIONS.some((entry) => entry.id === q.id), "Daily snapshots must not enter Ranked/random pools");
  assert.equal(q.tiers.luffillion.length, 1);
  const aliases = new Map<string, string>();
  for (const [tier, answers] of Object.entries(q.tiers)) {
    for (const raw of answers) {
      const [name, ...otherNames] = raw.split("|");
      for (const alias of [name, ...otherNames]) {
        const key = normalize(alias);
        assert.ok(!aliases.has(key) || aliases.get(key) === name, `${q.id}: alias collision ${key}`);
        aliases.set(key, name);
        const result = checkGuess(q, alias);
        assert.equal(result?.name, name, `${q.id}: ${alias} resolves to the wrong answer`);
        assert.equal(result?.tier, tier, `${q.id}: ${alias} resolves to the wrong tier`);
        assert.equal(result?.points, TIER_CONFIG[tier as Tier].points);
      }
    }
  }
  const top = q.tiers.luffillion[0].split("|")[0];
  assert.equal(checkGuess(q, top)?.points, 100, `Q${i + 1}`);
}

const previousPrompts = new Set<string>();
for (let date = new Date("2026-11-23T12:00:00Z"); date < new Date(`${day}T12:00:00Z`); date.setUTCDate(date.getUTCDate() + 1)) {
  for (const q of getDailyRun(date.toISOString().slice(0, 10))) previousPrompts.add(normalize(q.prompt));
}
for (const q of run) assert.ok(!previousPrompts.has(normalize(q.prompt)), `Repeated prompt: ${q.prompt}`);
for (const [otherDay, ids] of Object.entries(DAILY_SCHEDULE)) {
  if (otherDay !== day) for (const id of ids) assert.ok(!run.some((q) => q.id === id), `${otherDay}: unexpected reused question`);
}

console.log("December 20 daily questions, answers, and uniqueness checks passed.");
