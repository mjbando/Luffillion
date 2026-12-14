import assert from 'node:assert/strict';
import { getDailyRun, checkGuess, parseEntries, normalize } from '../src/lib/daily';
import { ORIGINAL_QUESTIONS } from '../src/data/questions';
import { RANKED_QUESTIONS } from '../src/lib/ranked-questions';
import { DAILY_SCHEDULE } from '../src/data/dailySchedule';

const ids = Array.from({ length: 7 }, (_, i) => `daily-dec14-0${i + 1}`);
const run = getDailyRun('2026-12-14');
assert.deepEqual(DAILY_SCHEDULE['2026-12-14'], ids);
assert.deepEqual(run.map(q => q.id), ids);
assert.equal(run[6].prompt, 'Name a character who has ringed eyes.');
for (const q of run) {
  assert.equal(q.tiers.luffillion.length, 1, q.id);
  assert.ok(!ORIGINAL_QUESTIONS.some(x => x.id === q.id));
  assert.ok(!RANKED_QUESTIONS.some(x => x.id === q.id));
  const seen = new Map<string, string>();
  for (const [tier, entries] of Object.entries(q.tiers)) for (const raw of entries) {
    const name = raw.split('|')[0];
    for (const alias of raw.split('|')) {
      const key = normalize(alias), prev = seen.get(key);
      assert.ok(!prev || prev === `${tier}:${name}`, `${q.id}: collision ${alias}: ${prev} / ${tier}:${name}`);
      seen.set(key, `${tier}:${name}`);
      const match = checkGuess(q, alias);
      assert.equal(match?.name, name, `${q.id}: ${alias}`);
      assert.equal(match?.tier, tier, `${q.id}: ${alias}`);
    }
  }
  assert.equal(parseEntries(q).length, Object.values(q.tiers).flat().length, `${q.id}: duplicated canonical answer`);
}
for (const [i, guess] of [[0,'Garp'],[0,'Sengoku'],[0,'Motobaro'],[0,'Faust'],[1,'Grand Line'],[1,'Goa Kingdom'],[1,'Fishman District'],[1,'Drum Kingdom'],[2,'Capote'],[2,'Tansui'],[2,'Joseph'],[2,'Tashigi'],[3,'Charlotte Mondée'],[3,'Newgo'],[3,'Hera'],[3,'Anana'],[4,'Bepo'],[4,'Jean Bart'],[4,'Chiffon'],[5,'Law'],[5,'Pekoms'],[5,'Zepo'],[5,'Faust'],[6,'Mihawk'],[6,'Im'],[6,'Luffy'],[6,'Big Mom'],[6,'Hakuba'],[6,'Zunisha'],[6,'S-Hawk'],[6,'Gunko'],[6,'X Drake'],[6,'Caribou']] as const) assert.ok(checkGuess(run[i], guess), `${run[i].id}: missing ${guess}`);
for (const [i, guess] of [[0,'Caribou'],[1,'Baratie'],[1,'Florian Triangle'],[2,'Nami'],[3,'Caesar Clown'],[3,'Pound'],[5,'Momonosuke'],[6,'Nami'],[6,'Shanks']] as const) assert.equal(checkGuess(run[i], guess), null, `${run[i].id}: unexpected ${guess}`);
assert.equal(checkGuess(run[6], 'Hakuba')?.name, 'Cavendish');
assert.equal(checkGuess(run[6], 'Gear Five Luffy')?.name, 'Monkey D. Luffy');
console.log('December 14 answer matching and isolation passed:', run.map(q => `${q.id}=${parseEntries(q).length}`).join(', '));
