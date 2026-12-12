import assert from 'node:assert/strict';
import { getDailyRun, checkGuess, parseEntries, normalize } from '../src/lib/daily';
import { ORIGINAL_QUESTIONS } from '../src/data/questions';
import { RANKED_QUESTIONS } from '../src/lib/ranked-questions';
import { DAILY_SCHEDULE } from '../src/data/dailySchedule';

const ids = Array.from({ length: 7 }, (_, i) => `daily-dec12-0${i + 1}`);
const run = getDailyRun('2026-12-12');
assert.deepEqual(DAILY_SCHEDULE['2026-12-12'], ids);
assert.deepEqual(run.map(q => q.id), ids);
for (const q of run) {
  assert.equal(q.tiers.luffillion.length, 1, q.id);
  assert.ok(!ORIGINAL_QUESTIONS.some(x => x.id === q.id));
  assert.ok(!RANKED_QUESTIONS.some(x => x.id === q.id));
  const seen = new Map<string, string>();
  const rawSeen = new Map<string, string>();
  for (const [tier, values] of Object.entries(q.tiers)) for (const raw of values) {
    const name = raw.split("|")[0];
    for (const part of raw.split("|")) {
      const key = normalize(part), existing = rawSeen.get(key);
      assert.ok(!existing || existing === `${tier}:${name}`, `${q.id}: duplicate alias ${part} (${existing} / ${tier}:${name})`);
      rawSeen.set(key, `${tier}:${name}`);
    }
  }
  for (const entry of parseEntries(q)) for (const alias of entry.rawParts) {
    const key = normalize(alias), previous = seen.get(key);
    assert.ok(!previous || previous === entry.name, `${q.id}: ${alias} maps to ${previous} and ${entry.name}`);
    seen.set(key, entry.name);
    const match = checkGuess(q, alias);
    assert.equal(match?.name, entry.name, `${q.id}: ${alias}`);
    assert.equal(match?.tier, entry.tier, `${q.id}: ${alias}`);
  }
}
for (const [i, guess] of [[0,'Zoro'],[0,'Haredas'],[0,'Fisher Tiger'],[0,'Lucci'],[0,'Perona'],[0,'Sentomaru'],[0,'Soran'],[0,'Elizabeth'],[1,'G-F'],[1,'Ohara'],[1,'Goat Island'],[1,'Ruluka'],[1,'Puffing Tom'],[2,'Kaji King 1'],[2,'Kaji King 2'],[2,'Umibozu'],[2,'Rocky Port'],[2,'Saint Germain'],[2,'Maying Gorry'],[2,'Great Eirik'],[3,'Scien'],[3,'Miss Bakkin'],[4,'El Drago'],[4,'Jonathan'],[4,'Butler'],[4,'Adio'],[5,'Gum Gum Fruit'],[5,'Chop Chop Fruit'],[6,'Hotori'],[6,'Kotori'],[6,'Mikita'],[6,'Rocks'],[6,'Byrnndi World'],[6,'Hiriluk'],[6,'Helmeppo'],[6,'Hyouzou']] as const) assert.ok(checkGuess(run[i], guess), `${run[i].id}: missing ${guess}`);
for (const [i, guess] of [[2,'General Franky'],[2,'Great Michael'],[2,'Vegaforce-01'],[0,'Rayleigh'],[1,'Wano'],[3,'Stussy'],[3,'Haredas'],[6,'Kumadori']] as const) assert.equal(checkGuess(run[i], guess), null, `${run[i].id}: unexpected ${guess}`);
assert.equal(checkGuess(run[2], 'Ark Proverbs')?.name, 'Ark Maxim');
console.log('Dec 12:', run.map(q => `${q.id}=${parseEntries(q).length}`).join(', '));
