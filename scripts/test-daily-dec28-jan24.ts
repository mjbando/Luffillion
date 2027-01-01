import assert from "node:assert/strict";
import fs from "node:fs";
import { questionHintWithoutAnswers } from "../src/lib/question-hint";
import { checkGuess, getDailyRun, getQuestionById, isUpcomingQuestion, normalize } from "../src/lib/daily";
import { DAILY_SCHEDULE } from "../src/data/dailySchedule";
import { QUESTION_BANK, ORIGINAL_QUESTIONS } from "../src/data/questions";
import { TIER_CONFIG, type Tier } from "../src/data/tiers";

// Every voyage from December 28 to January 24: complete, original and answerable.
const FIRST = "2026-12-28", LAST = "2027-01-24";
const days: string[] = [];
for (let d = new Date(`${FIRST}T12:00:00Z`); d <= new Date(`${LAST}T12:00:00Z`); d.setUTCDate(d.getUTCDate() + 1)) days.push(d.toISOString().slice(0, 10));
assert.equal(days.length, 28);

const problems: string[] = [];
const check = (ok: unknown, message: string) => { if (!ok) problems.push(message); };

const used = new Map<string, string>();
for (let d = new Date("2026-11-23T12:00:00Z"); d < new Date(`${FIRST}T12:00:00Z`); d.setUTCDate(d.getUTCDate() + 1)) {
  const day = d.toISOString().slice(0, 10);
  for (const q of getDailyRun(day)) used.set(normalize(q.prompt), day);
}
// Asked for by name on December 28, although a longer version ran on December 19.
used.delete(normalize("Name a Marine with a bounty."));

let answers = 0;
for (const day of days) {
  const run = getDailyRun(day);
  assert.equal(run.length, 7, day);
  assert.deepEqual(run.map((q) => q.id), DAILY_SCHEDULE[day]);
  for (const q of run) {
    const at = `${q.id} "${q.prompt}"`;
    check(QUESTION_BANK.filter((entry) => entry.id === q.id).length === 1, `${at}: not in the bank once`);
    check(getQuestionById(q.id, day) === q, `${at}: resolves to another question`);
    check(!ORIGINAL_QUESTIONS.some((entry) => entry.id === q.id), `${at}: leaked into the random pool`);
    check(!used.has(normalize(q.prompt)), `${at}: repeats ${used.get(normalize(q.prompt))}`);
    used.set(normalize(q.prompt), day);
    check(q.tiers.luffillion.length === 1, `${at}: needs exactly one Luffillion answer`);
    check(q.tiers.common.length >= 1 && q.tiers.common.length <= 3, `${at}: ${q.tiers.common.length} commons`);
    check(q.hint && q.hint.length < 120, `${at}: hint`);
    check(questionHintWithoutAnswers(q) === q.hint, `${at}: the hint "${q.hint}" gives an answer away, players would see "${questionHintWithoutAnswers(q)}"`);
    check(isUpcomingQuestion(q.id, "2026-12-27") && !isUpcomingQuestion(q.id, day), `${at}: can be looked up at the wrong time`);
    const keys = new Map<string, string>();
    for (const [tier, entries] of Object.entries(q.tiers)) {
      check(entries.length > 0, `${at}: no ${tier} answers`);
      for (const raw of entries) {
        answers++;
        const [name, ...aliases] = raw.split("|");
        for (const key of [name, ...aliases].map(normalize)) {
          check(!keys.has(key) || keys.get(key) === name, `${at}: "${key}" belongs to ${keys.get(key)} and ${name}`);
          keys.set(key, name);
          const result = checkGuess(q, key);
          check(result?.name === name && result?.tier === tier && result?.points === TIER_CONFIG[tier as Tier].points, `${at}: "${key}" gives ${result?.name} (${result?.tier}), expected ${name} (${tier})`);
        }
      }
    }
  }
}
assert.ok(!isUpcomingQuestion("daily-dec26-01", "2026-12-27") && !isUpcomingQuestion("characters", "2026-12-27"));
for (const file of fs.readdirSync("public/arena").filter((f) => f.endsWith(".js"))) check(!fs.readFileSync(`public/arena/${file}`, "utf8").includes("Goatsbeard Brotula"), `${file} carries answers of coming voyages`);
assert.deepEqual(problems, [], problems.join("\n"));
console.log(`${days.length} voyages, ${days.length * 7} questions, ${answers} answers: all good.`);
