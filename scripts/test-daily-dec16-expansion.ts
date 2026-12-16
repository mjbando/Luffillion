import assert from 'node:assert/strict';
import { ORIGINAL_QUESTIONS, QUESTION_BANK } from '../src/data/questions';
import { DAILY_SCHEDULE } from '../src/data/dailySchedule';
import { TIER_CONFIG } from '../src/data/tiers';
import extras from '../src/data/bank/curated/dec16-extra.json';
import { checkGuess, getDailyRun, getQuestionById, normalize, parseEntries, warmQuestion } from '../src/lib/daily';

const day = '2026-12-16';
const run = getDailyRun(day);
// Stored voyage checkpoints identify the run by this exact ordered ID list.
assert.deepEqual(run.map(q => q.id), DAILY_SCHEDULE[day]);
assert.equal(getDailyRun(day), run, 'cached run should stay stable');
for (const q of run) {
  assert.equal(getQuestionById(q.id, day), q, 'guess API and daily API must use the same question');
  warmQuestion(q);
  const seen = new Map<string, string>();
  for (const entry of parseEntries(q)) for (const alias of entry.rawParts) {
    const key = normalize(alias);
    assert.ok(!seen.has(key) || seen.get(key) === entry.name, `${q.id}: duplicate alias ${alias}`);
    seen.set(key, entry.name);
    const result = checkGuess(q, alias);
    assert.equal(result?.name, entry.name, `${q.id}: ${alias}`);
    assert.equal(result?.tier, entry.tier, `${q.id}: tier for ${alias}`);
    assert.equal(result?.points, TIER_CONFIG[entry.tier].points);
  }
}
for (const [id, additions] of Object.entries(extras)) {
  const original = QUESTION_BANK.find(q => q.id === id)!;
  const expanded = getQuestionById(id, day)!;
  assert.notEqual(expanded, original);
  assert.equal(getQuestionById(id), original, 'non-daily lookup is unchanged');
  assert.equal(getQuestionById(id, '2026-12-15'), original, 'other days are unchanged');
  for (const entry of parseEntries(original)) for (const alias of entry.rawParts) {
    assert.deepEqual(checkGuess(expanded, alias), checkGuess(original, alias), `existing ${id}: ${alias}`);
  }
  for (const item of additions) for (const alias of item.split('|')) {
    assert.equal(checkGuess(expanded, alias)?.name, item.split('|')[0], `${id}: new ${alias}`);
  }
  for (const oldQuestion of ORIGINAL_QUESTIONS.filter(q => q.id === id)) assert.notEqual(expanded, oldQuestion);
}
for (const item of extras['q-luffy-moves']) {
  const name = item.split('|')[0];
  if (name.startsWith('Gomu Gomu no ')) {
    const english = `Gum Gum ${name.slice('Gomu Gomu no '.length)}`;
    assert.equal(checkGuess(run[2], english)?.name, name, english);
  }
}
for (const guess of ['Omasa','Tsunagoro','Hatsume','Hamlet','Mizerka']) assert.ok(checkGuess(run[0], guess), guess);
for (const guess of ['Jet Bullet','Hawk Rifle','Roc Gatling','Kong Rifle','Mole Pistol','Dawn Stamp']) assert.ok(checkGuess(run[2], guess), guess);
for (const guess of ['Hotei','Himuro','Hatsume','Garudan','Gangaru']) assert.ok(checkGuess(run[4], guess), guess);
for (const guess of ['Blueno','Jabra','Momonga','Charlotte Yuen','Stronger','Loki']) assert.ok(checkGuess(run[5], guess), guess);
assert.equal(parseEntries(run[6]).length, 7, 'Yonko count');
console.log('December 16 additive expansions: matching, tiers, collision safety, cache, IDs, daily/API lookup and isolation passed:', run.map(q => `${q.id}=${parseEntries(q).length}`).join(', '));
