import assert from 'node:assert/strict';
import { getDailyRun, checkGuess, parseEntries, normalize } from '../src/lib/daily';
import { ORIGINAL_QUESTIONS } from '../src/data/questions';
import { RANKED_QUESTIONS } from '../src/lib/ranked-questions';
import { DAILY_SCHEDULE } from '../src/data/dailySchedule';

const ids = Array.from({ length: 7 }, (_, i) => `daily-dec13-0${i + 1}`);
const run = getDailyRun('2026-12-13');
assert.deepEqual(DAILY_SCHEDULE['2026-12-13'], ids);
assert.deepEqual(run.map(q => q.id), ids);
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
}
for (const [i, guess] of [[0,'Cocox'],[0,'Arlong'],[0,'Kagiko'],[0,'Kuina'],[0,'Buggy'],[1,'Blue Ocean'],[1,'Downwelling Current Plume'],[1,'Sky Ocean'],[1,'Mixed Juice Current'],[1,'Thrust Up Stream'],[2,'Sadi'],[2,'Enel'],[2,'Aokiji'],[2,'Whitebeard'],[2,'Hannyabal'],[2,'Imu'],[3,'Pellini'],[3,'Daikon'],[3,'Chicory'],[3,'Tarara'],[4,'X Drake'],[4,'Gion'],[4,'Shiryu'],[4,'Kerville'],[4,'Sharinguru'],[4,'Saga'],[5,'Joy Boy'],[5,'Rocks'],[5,'Harald'],[5,'Sanji'],[5,'Bullet'],[6,'Jango'],[6,'Nugire Yainu'],[6,'Kagikko']] as const) assert.ok(checkGuess(run[i], guess), `${run[i].id}: missing ${guess}`);
for (const [i, guess] of [[0,'Red-Eyes'],[0,'Chopper'],[1,'Reverse Mountain'],[1,'Sea Forest'],[1,'Aqua Laguna'],[2,'Usopp'],[2,'Black Maria'],[3,'Charlotte Normande'],[4,'Hina'],[4,'Ju Peter'],[4,'Tokikake'],[5,'Koby'],[5,'Garling'],[5,'Shamrock'],[5,'Ju Peter'],[6,'Luffy']] as const) assert.equal(checkGuess(run[i], guess), null, `${run[i].id}: unexpected ${guess}`);
assert.equal(checkGuess(run[1], 'Sky Ocean')?.name, 'White Sea');
console.log('Dec 13:', run.map(q => `${q.id}=${parseEntries(q).length}`).join(', '));
