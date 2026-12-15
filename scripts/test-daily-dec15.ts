import assert from 'node:assert/strict';
import { getDailyRun, checkGuess, parseEntries, normalize } from '../src/lib/daily';
import { ORIGINAL_QUESTIONS } from '../src/data/questions';
import { DAILY_SCHEDULE } from '../src/data/dailySchedule';
import { RANKED_QUESTIONS } from '../src/lib/ranked-questions';

const ids = Array.from({ length: 7 }, (_, i) => `daily-dec15-0${i + 1}`);
const run = getDailyRun('2026-12-15');
assert.deepEqual(DAILY_SCHEDULE['2026-12-15'], ids);
assert.deepEqual(run.map(q => q.id), ids);
for (const q of run) {
  assert.equal(q.tiers.luffillion.length, 1, q.id);
  assert.ok(!ORIGINAL_QUESTIONS.some(x => x.id === q.id));
  assert.ok(!RANKED_QUESTIONS.some(x => x.id === q.id));
  const seen = new Map<string, string>();
  for (const [tier, entries] of Object.entries(q.tiers)) for (const raw of entries) {
    const [name, ...aliases] = raw.split('|');
    for (const alias of [name, ...aliases]) {
      const key = normalize(alias), previous = seen.get(key);
      assert.ok(!previous || previous === `${tier}:${name}`, `${q.id}: collision ${alias}`);
      seen.set(key, `${tier}:${name}`);
      const result = checkGuess(q, alias);
      assert.equal(result?.name, name, `${q.id}: ${alias}`);
      assert.equal(result?.tier, tier, `${q.id}: ${alias}`);
    }
  }
  assert.equal(parseEntries(q).length, Object.values(q.tiers).flat().length, `${q.id}: duplicated canonical answer`);
}
for (const [i, guess] of [
  [0,'Doflamingo'],[0,'Corazon'],[0,'Foxy'],[0,'Vander Decken'],[0,'Hody Jones'],[0,'Liar Noland'],
  [1,'Marine Headquarters'],[1,'Marine HQ'],[1,'153rd Branch'],[1,'Shells Town Marine Base'],[1,'G-8'],[1,'Judicial Island'],
  [2,'Heavy Gong'],[2,'Ketchup Star'],[2,'Phoenix Star'],[2,'Exploding Star'],[2,'Bagworm Star'],[2,'Green Star: Skull Bombgrass'],[2,'Usopp Wagomu'],[2,'Thunderbolt Tempo'],[2,'Gust Sword'],[2,'Heat Egg'],[2,'Cool Charge'],[2,'Monster Point'],[2,'Fire Bird Star'],[2,'Green Star: Devil'],
  [3,'Bobbin'],[3,'Crocodile'],[3,'Enel'],[3,'Katakuri'],[3,'Ace'],[3,'Counter'],
  [4,'Ochoku'],[4,'Wang Zhi'],[4,'King Taco'],[4,'Imu'],[4,'Gan Fall'],[4,'Enel'],[4,'Blackbeard'],[4,'Rocks'],[4,'Momonosuke'],[4,'Carrot'],[4,'Tritoma'],[4,'Shandia Chief'],[4,'Oars'],
  [5,'Mochi Mochi no Mi'],[5,'Kibi Kibi no Mi'],[5,'Cook-Cook Fruit'],
  [6,'Koshi Falcon'],[6,'Trio the Grip'],[6,'Momonosuke'],[6,'Killer'],[6,'Toko'],[6,'Doubt Brothers'],[6,'S-Bear'],[6,'S-Hawk'],[6,'S-Snake'],[6,'S-Shark'],[6,'S-Wani'],[6,'S-Flamingo'],
] as const) assert.ok(checkGuess(run[i], guess), `${run[i].id}: missing ${guess}`);
for (const [i, guess] of [
  [1,'Jail Island Marine Bases'],[1,'Trap Tower'],[2,'Super Frapper Gong'],[2,'Heat Ball'],[2,'Gomu Gomu no Heavy Stamp'],[2,'Usopp-Chopper Attack Hammer Comet'],
  [3,'Largo'],[3,'Cabaji'],[4,'Nami'],[5,'Juku Juku no Mi'],[5,'Gomu Gomu no Mi'],[6,'Luffy'],
] as const) assert.equal(checkGuess(run[i], guess), null, `${run[i].id}: unexpected ${guess}`);
assert.equal(checkGuess(run[6], 'Koshi Falcon')?.name, 'Koshi Falcon');
assert.equal(checkGuess(run[6], 'Koshi')?.name, 'Koshi Falcon');
assert.equal(checkGuess(run[6], 'Falcon')?.name, 'Koshi Falcon');
assert.equal(checkGuess(run[1], '153rd Branch')?.name, '153rd Branch');
assert.equal(checkGuess(run[1], 'Shells Town')?.name, '153rd Branch');
assert.ok(getDailyRun('2026-12-14').every(q => !ids.includes(q.id)));
assert.ok(getDailyRun('2026-12-16').every(q => !ids.includes(q.id)));
for (const [day, schedule] of Object.entries(DAILY_SCHEDULE)) if (day !== '2026-12-15')
  assert.ok(schedule.every(id => !ids.includes(id)), `December 15 ID leaked to ${day}`);
console.log('December 15 live schedule, matching, tier and isolation tests passed:', run.map(q => `${q.id}=${parseEntries(q).length}`).join(', '));

// Unscheduled dates use a 30-day exclusion window. Verify the new schedule IDs
// do not change those rolls compared with the original Dec 15 schedule.
import { execFileSync } from 'node:child_process';
const code = `
const { DAILY_SCHEDULE } = require('./src/data/dailySchedule');
if (process.env.OLD_SCHEDULE) DAILY_SCHEDULE['2026-12-15'] = [
  'q-sky-island-warriors','q-marine-bases','q-nami-usopp-chopper-moves',
  'q-smile-users','q-royalty','q-food-fruits','q-corrida-colosseum'];
const { getDailyRun } = require('./src/lib/daily');
console.log(JSON.stringify(['2026-12-27','2027-01-01','2027-01-14'].map(d => getDailyRun(d).map(q => q.id))));`;
const sample = (old: boolean) => execFileSync(process.execPath, ['--import','tsx','-e',code], {
  cwd: process.cwd(), env: {...process.env, OLD_SCHEDULE: old ? '1' : ''}, encoding: 'utf8',
});
assert.equal(sample(false), sample(true), 'future unscheduled voyage changed');
console.log('Future unscheduled voyage exclusion history preserved.');
const requestedMoves = [
  'Thunderbolt Tempo','Thunder Lance Tempo','Mirage Tempo','Mirage Tempo: Fata Morgana','Cyclone Tempo','Tornado Tempo',
  'Gust Sword','Milky Road','Zeus Breeze Tempo','Thunder Breed Tempo','Thunder Shark Tempo','Thunderstorm Tempo',
  'Rain Spark','Rain Tempo','Shower Tempo','Fine Tempo','Cloudy Tempo','Thunder Tempo','Heat Egg','Cool Charge','Thunder Charge',
  'Brain Point','Walk Point','Heavy Point','Guard Point','Horn Point','Arm Point','Jumping Point','Monster Point','Kung Fu Point',
  'Usopp Rubber Band','Usopp Golden Pound','Usopp Hammer','Usopp Pound','Usopp Spell','Fire Bird Star','Atlas Suisei','Ageha Ryusei',
  'Kamakiri Ryusei','Torimochi Boshi','Gokiburi Boshi','Midori Boshi: Humandrake','Midori Boshi: Take Jave-rin',
  'Midori Boshi: Platanus Shuriken','Midori Boshi: Baku Bokkuri','Midori Boshi: Sprinkler','Midori Boshi: Devil',
];
for (const move of requestedMoves) assert.ok(checkGuess(run[2], move), `missing requested move: ${move}`);
assert.equal(checkGuess(run[2], 'Thunderbolt')?.name, checkGuess(run[2], 'Ninpo: Raitei')?.name);

// Noland is a question-specific joke, not the actual 100-point rarity.
import { TIER_CONFIG, TIER_ORDER } from '../src/data/tiers';
import { tierCounts } from '../src/lib/daily';
import { isNiche } from '../src/lib/achievements';
import { fromQuestions, fromRecap } from '../src/lib/voyage';
import { buildViralShareText } from '../src/components/WantedPoster';
// Rarity is based on how readily players associate each character with the clue.
assert.deepEqual(run[0].tiers.common.map(raw => raw.split('|')[0]), ['Usopp']);
for (const [tier, answers] of Object.entries({
  common: ['Usopp', 'Sogeking'],
  uncommon: ['Buggy', 'Doflamingo', 'Nami', 'Pudding', 'Foxy'],
  rare: ['Caesar', 'Kuro', 'Kanjuro'],
  epic: ['Hody', 'Corazon', 'Mother Carmel', 'Vander Decken'],
  luffillion: ['Demalo Black'],
  'fake-luffillion': ['Noland'],
}) as [keyof typeof TIER_CONFIG, string[]][]) {
  for (const answer of answers) {
    const match = checkGuess(run[0], answer);
    assert.equal(match?.tier, tier, `${answer}: tier`);
    assert.equal(match?.points, TIER_CONFIG[tier].points, `${answer}: points`);
  }
}
for (const alias of ['Mont Blanc Noland', 'Montblanc Noland', 'Noland', 'Liar Noland']) {
  const match = checkGuess(run[0], alias);
  assert.deepEqual(match && [match.name, match.tier, match.points], ['Mont Blanc Noland', 'fake-luffillion', 20]);
}
const real = checkGuess(run[0], 'Demalo Black');
assert.deepEqual(real && [real.tier, real.points], ['luffillion', 100]);
assert.equal(TIER_CONFIG.luffillion.points, 100);
assert.equal(TIER_CONFIG['fake-luffillion'].points, 20);
assert.ok(!TIER_ORDER.some(t => (t as string) === 'fake-luffillion'));
assert.equal(isNiche('fake-luffillion'), false);
assert.equal(isNiche('luffillion'), true);
assert.equal(tierCounts(run[0])['fake-luffillion'], 1);
for (const q of [...run.slice(1), ...getDailyRun('2026-12-14'), ...getDailyRun('2026-12-16')]) {
  assert.equal(q.tiers['fake-luffillion'], undefined, q.id);
  assert.ok(!Object.hasOwn(tierCounts(q), 'fake-luffillion'), q.id);
}
const progress = fromQuestions('2026-12-15', ids, {0: {status:'solved', answer:'Mont Blanc Noland', tier:'fake-luffillion', points:20, attempts:1, wrong:[]}});
assert.equal(progress.runs[0].points, 20);
const legs = run.map((q, i) => ({questionId:q.id, prompt:q.prompt, answer:i === 0 ? 'Mont Blanc Noland' : null, tier:i === 0 ? 'fake-luffillion' as const : null, points:i === 0 ? 20 : 0}));
assert.equal(fromRecap({day:'2026-12-15', score:20, solved:1, legs})?.q[0].tier, 'fake-luffillion');
assert.ok(buildViralShareText({day:'2026-12-15',score:20,tiers:['fake-luffillion'],beatPercent:null,rank:null}).includes('🎭'));
console.log('Fake and genuine Luffillion scoring, aliases, recap, share, niche and isolation passed.');
