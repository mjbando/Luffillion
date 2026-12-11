import assert from 'node:assert/strict';
import { getDailyRun, checkGuess, parseEntries, normalize, todayKey } from '../src/lib/daily';
import { DAILY_SCHEDULE } from '../src/data/dailySchedule';
import { ORIGINAL_QUESTIONS } from '../src/data/questions';
import { RANKED_QUESTIONS } from '../src/lib/ranked-questions';
import { TIER_ORDER } from '../src/data/tiers';

const ids = Array.from({ length: 7 }, (_, i) => `daily-dec11-0${i + 1}`);
const run = getDailyRun('2026-12-11');
const dec12Ids = ['q-arc-amazon-lily','q-marine-encounter-loc','ships','q-vegapunk-mads','q-main-antagonists','q-yonko-fruits','q-signature-laugh'];
assert.deepEqual(DAILY_SCHEDULE['2026-12-12'], dec12Ids);
assert.deepEqual(getDailyRun('2026-12-12').map(q => q.id), dec12Ids);
assert.deepEqual(DAILY_SCHEDULE['2026-12-11'], ids);
assert.deepEqual(run.map(q => q.id), ids);
assert.equal(run[6].prompt, 'Name a character who has used a two-sword fighting style or technique.');
assert.equal(run[5].prompt, 'Name a place where a Poneglyph has been found or reported.');
assert.equal(run[0].prompt, 'Name a character who can teleport or instantaneously travel between locations.');
for (const pool of [ORIGINAL_QUESTIONS, RANKED_QUESTIONS]) {
  for (const id of ids) assert.ok(!pool.some(q => q.id === id), `${id} leaked`);
}
for (const q of run) {
  const seen = new Map<string, string>();
  assert.equal(q.tiers.luffillion.length, 1, `${q.id}: must have exactly one Luffillion answer`);
  for (const entry of parseEntries(q)) {
    for (const alias of entry.rawParts) {
      const key = normalize(alias);
      const previous = seen.get(key);
      assert.ok(!previous || previous === entry.name, `${q.id}: ${alias} collides with ${previous}`);
      seen.set(key, entry.name);
      const result = checkGuess(q, alias);
      assert.equal(result?.name, entry.name, `${q.id}: ${alias}`);
      assert.equal(result?.tier, entry.tier, `${q.id}: ${alias} tier`);
    }
  }
  assert.equal(TIER_ORDER.flatMap(t => q.tiers[t]).length, parseEntries(q).length);
}
for (const [i, guess] of [[0,'Kizaru'],[0,'Luffy'],[0,'Sanji'],[0,'Zoro'],[0,'Shanks'],[0,'Kaido'],[0,'Sentomaru'],[0,'Enel'],[0,'Lucci'],[0,'Rayleigh'],[0,'Marco'],[0,'King'],[0,'Zephyr'],[0,'Niji'],[0,'Nami'],[0,'Usopp'],[0,'Chopper'],[0,'Robin'],[0,'Franky'],[0,'Brook'],[0,'Kid'],[0,'Katakuri'],[0,'Ivankov'],[0,'S Shark'],[0,'Caesar'],[0,'Jean Bart'],[0,'Bepo'],[0,'Ichiji'],[2,'Pudding'],[2,'Shirahoshi'],[2,'Rocks'],[4,'Nefertari Lili'],[4,'Shanks'],[5,'Laugh Tale'],[5,'Elbaph'],[6,'Kaku'],[6,'Orochi'],[6,'Nekomamushi'],[6,'Kiku'],[6,'Kawamatsu'],[6,'Raizo'],[6,'Izo']] as const) {
 assert.equal(checkGuess(run[i], guess), null, `${run[i].id}: unexpected ${guess}`);
}
assert.equal(todayKey(new Date('2026-12-11T04:59:59Z')), '2026-12-10');
assert.equal(todayKey(new Date('2026-12-11T05:00:00Z')), '2026-12-11');

for (const [i, guess] of [[0, 'Kuma'], [0, 'Bartholomew Kuma'], [0, 'PX-0'], [0, 'S Bear'], [0, 'S-Bear'], [0, 'Blueno'], [0, 'Charlotte Brûlée'], [0, 'Brulee'], [0, 'Law'], [0, 'Trafalgar Law'], [0, 'Gecko Moria'], [0, 'Moria'], [0, 'Van Augur'], [0, 'Van Auger'], [0, 'Imu'], [0, 'Saturn'], [0, 'Mars'], [0, 'Warcury'], [0, 'Nusjuro'], [0, 'Ju Peter'], [0, 'Garling'], [0, 'Shamrock'], [0, 'Gunko'], [0, 'Sommers'], [0, 'Killingham'], [0, 'Harald'], [0, 'Maffey'], [0, 'Gurou'], [0, 'Patrick Redfield'], [0, 'Redfield'], [1, 'Captain'], [1, 'Senchou-san'], [1, 'Mugiwara no'], [1, 'Mugi'], [1, 'Straw-chan'], [1, 'Luffy no Aniki'], [1, 'Big Bro'], [1, 'Luffy Lando'], [1, 'Gomu Yaro'], [1, 'Pirate King'], [1, 'King of the Pirates'], [1, 'Monkey Boy'], [1, 'Straw Hat Boy'], [1, 'Luffy dono'], [1, 'Nika'], [1, 'Garps Grandson'], [1, 'Aces Brother'], [1, 'Straw Hat Man'], [1, 'Afro Luffy'], [3, 'Egghead hairstyle'], [3, 'Mugiwara 56 hair'], [3, 'Film Gold hair'], [3, 'Heart of Gold hair'], [3, 'Film Red hair'], [3, 'long flat top'], [3, 'flat top'], [3, 'cherry blossom hair'], [3, 'topknot'], [3, 'gentleman hairstyle'], [4, 'Luffy'], [4, 'King'], [4, 'Joy Boy'], [4, 'Joyboy'], [5, 'Mokomo Dukedom'], [5, 'Whale Forest'], [5, 'Ryugu Kingdom'], [5, 'Alabasta Desert'], [5, 'Skull Dome'], [5, 'New World'], [6, 'Zoro'], [6, 'Oden'], [6, 'Kinemon'], [6, 'Denjiro'], [6, 'Inuarashi'], [6, 'Ashura Doji'], [6, 'Vista'], [6, 'Shiki'], [6, 'Doma'], [6, 'Thatch'], [6, 'Twin Blade Thatch'], [6, 'Mugon'], [6, 'Building Snake']] as const) assert.ok(checkGuess(run[i], guess), `${run[i].id}: missing ${guess}`);


for (const [guess, expected] of [['Mugi', 'Mugi-chan'], ['Straw-chan', 'Mugi-chan'], ['Luffy no Aniki', 'Big Bro Luffy'], ['Big Bro', 'Big Bro Luffy'], ['Senchou-san', 'Captain'], ['Luffy Lando', 'Luffyland'], ['Gomu Yaro', 'Rubber Man'], ['Mugiwara no', 'Straw Hat']] as const) {
  assert.equal(checkGuess(run[1], guess)?.name, expected, `${guess} should resolve to ${expected}`);
}

for (const [i, guess, tier] of [[0, 'Kuma', 'common'], [0, 'S Bear', 'rare'], [0, 'Blueno', 'common'], [0, 'Brulee', 'uncommon'], [0, 'Law', 'common'], [0, 'Moria', 'common'], [0, 'Van Augur', 'uncommon'], [0, 'Redfield', 'epic'], [0, 'Harald', 'luffillion'], [3, 'Drooping hair', 'epic'], [3, 'Vegetable juice hair', 'epic'], [3, 'Green tea hair', 'epic'], [3, 'Tokyo Tower hair', 'luffillion'], [5, 'Coastal Ruins', 'epic'], [5, 'West Blue', 'epic'], [5, 'Hachinosu', 'luffillion']] as const) assert.equal(checkGuess(run[i], guess)?.tier, tier, `${run[i].id}: wrong tier for ${guess}`);

console.log('Dec 11 voyage:', run.map(q => `${q.id}=${parseEntries(q).length}`).join(', '));
