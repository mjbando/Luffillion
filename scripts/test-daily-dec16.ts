import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { checkGuess, getDailyRun, normalize, parseEntries } from '../src/lib/daily';
import { DAILY_SCHEDULE } from '../src/data/dailySchedule';
import { QUESTION_BANK, ORIGINAL_QUESTIONS } from '../src/data/questions';
import { TIER_CONFIG } from '../src/data/tiers';

const ids = ['q-been-wano', 'daily-dec16-02', 'q-luffy-moves', 'daily-dec16-04', 'daily-dec16-05', 'q-fly', 'q-emperors'];
assert.deepEqual(DAILY_SCHEDULE['2026-12-16'], ids);
const run = getDailyRun('2026-12-16');
assert.deepEqual(run.map(q => q.id), ids);
assert.match(run[1].prompt, /disguise/);
assert.match(run[3].prompt, /involved/);
assert.match(run[4].prompt, /wielding a sword/);
for (const q of [run[1], run[3], run[4]]) {
  assert.equal(QUESTION_BANK.filter(candidate => candidate.id === q.id).length, 1, `${q.id}: unique bank ID`);
  assert.ok(!ORIGINAL_QUESTIONS.some(candidate => candidate.id === q.id), `${q.id}: must not enter random or ranked pool`);
  assert.equal(q.tiers.luffillion.length, 1, `${q.id}: one Luffillion`);
  assert.equal(parseEntries(q).length, Object.values(q.tiers).flat().length, `${q.id}: unique display names`);
  const seen = new Map<string, string>();
  for (const entry of parseEntries(q)) for (const alias of entry.rawParts) {
    const key = normalize(alias), existing = seen.get(key);
    assert.ok(!existing || existing === entry.name, `${q.id}: alias collision ${alias}`);
    seen.set(key, entry.name);
    const match = checkGuess(q, alias);
    assert.equal(match?.name, entry.name, `${q.id}: ${alias}`);
    assert.equal(match?.tier, entry.tier, `${q.id}: ${alias} tier`);
    assert.equal(match?.points, TIER_CONFIG[entry.tier].points, `${q.id}: ${alias} points`);
  }
}
for (const guess of ['Usopp','Sogeking','Banchina','Kaku','Arlong','Kiwi','Mozu','Catarina Devon','Vasco Shot','Foxy','Mont d Or','Perospero','Porche','Tenguyama Hitetsu','Moon Isaac Jr']) assert.ok(checkGuess(run[1], guess), `nose: ${guess}`);
for (const guess of ['Roger','Garp','Xebec','Whitebeard','Big Mom','Kaido','Shanks','Kuma','Ginny','Ivankov','Dragon','Garling','Saturn','Shamrock','Shakky','Blackbeard','Eris','Magnolia','Maffey','Gunko','Sommers','Gloriosa','Silver Axe','Polo Gram','Napoleon','Rowing','Doringo','Sunbell','Gaban','Bogard','Mr Momora']) assert.ok(checkGuess(run[3], guess), `God Valley: ${guess}`);
for (const guess of ['Zoro','Zolo','Mihawk','Brook','Oden','Kuina','Ryuma','Shamrock','Shiryu','Momousagi','Rowing','T Bone','Nusjuro','S Hawk','Gattenshochinosukeo','Mugon','Ain','Doringo']) assert.ok(checkGuess(run[4], guess), `swordsman: ${guess}`);
for (const guess of ['Ochoku','Wang Zhi','Kozuki Oden','Buggy','Gloriosa Snake']) assert.equal(checkGuess(run[3], guess), null, `not shown at God Valley: ${guess}`);
for (const guess of ['Killer','Brogy','Oimo','Kashii','Scratchmen Apoo','Maynard','Moon Isaac Jr','Hajrudin','Humandrills']) assert.equal(checkGuess(run[4], guess), null, `not a sword user: ${guess}`);
for (const q of [run[1],run[3],run[4]]) for (const [day, schedule] of Object.entries(DAILY_SCHEDULE)) if (day !== '2026-12-16') assert.ok(!schedule.includes(q.id), `${q.id} leaked to ${day}`);
// Revised IDs must not alter the 30-day exclusion history for unscheduled voyages.
const code = `
const { DAILY_SCHEDULE } = require('./src/data/dailySchedule');
if (process.env.OLD_SCHEDULE) DAILY_SCHEDULE['2026-12-16'] = ['q-been-wano','q-canon-arcs','q-luffy-moves','q-wg-branches','q-marine-admirals-fleet','q-fly','q-emperors'];
const { getDailyRun } = require('./src/lib/daily');
console.log(JSON.stringify(['2026-12-27','2027-01-01','2027-01-14'].map(d => getDailyRun(d).map(q => q.id))));`;
const sample = (old: boolean) => execFileSync(process.execPath, ['--import','tsx','-e',code], { cwd: process.cwd(), env: {...process.env, OLD_SCHEDULE: old ? '1' : ''}, encoding:'utf8' });
assert.equal(sample(false), sample(true), 'future unscheduled voyages changed');
console.log('December 16 schedule, answer aliases, tiers, exclusions, other-date isolation and future rolls passed:', [run[1],run[3],run[4]].map(q => `${q.id}=${parseEntries(q).length}`).join(', '));
