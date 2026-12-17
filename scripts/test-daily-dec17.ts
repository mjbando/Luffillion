import assert from 'node:assert/strict';
import { checkGuess, getDailyRun, getQuestionById, todayKey } from '../src/lib/daily';
import { QUESTION_BANK } from '../src/data/questions';

const day='2026-12-17';
const run=getDailyRun(day);
assert.deepEqual(run.map(q=>q.id),Array.from({length:7},(_,i)=>`daily-dec17-0${i+1}`));
assert.equal(new Set(run.map(q=>q.id)).size,7);
assert.equal(todayKey(new Date('2026-12-17T04:59:59Z')),'2026-12-16');
assert.equal(todayKey(new Date('2026-12-17T05:00:00Z')),day);
for(const q of run){assert.equal(getQuestionById(q.id,day),q);for(const tier of ['common','uncommon','rare','epic','luffillion'] as const){
 // The Imu question has few confirmed victims, so two intermediate tiers are empty.
 if(q.id!=='daily-dec17-04')assert(q.tiers[tier].length>0,`${q.id} ${tier}`);
 for(const answer of q.tiers[tier]) for (const alias of answer.split('|')) {
  assert.equal(checkGuess(q,alias)?.name,answer.split('|')[0],`${q.id}: alias ${alias} should resolve to ${answer}`);
 }
}}
// A character should not appear twice at different rarity levels.
for (const q of run) {
 const names=Object.values(q.tiers).flat().map(answer=>checkGuess(q,answer.split('|')[0])?.name);
 assert.equal(new Set(names).size,names.length,`${q.id}: duplicate answer identity`);
}
for(const [n,answers] of [
 [0,['Ace','Whitebeard','Pedro','Yasuie','Saturn','Mr 11']],
 [1,['Usopp','Ace','Edward Newgate','Ivankov','Imu','Ulti','Oden','Arlong','Ichiji','Eris']],
 [2,['Zoro','Shanks','Buggy','Vivi','Franky','Aramaki','Camie','Nojiko']],
 [3,['Cobra','Saturn','Xebec']],
 [4,['King','Marco','Laffitte','Robin','Conis','S Snake','Wyper']],
 [5,['Laugh Tale','Raftel','Water Seven','Wano','Zou','God Valley','Skypiea','Hachinosu']],
 [6,['Luffy','Bonney','Vegapunk','Shaka','Saturn','Lilith','Dorry','Oimo','Augur','Devon','Joshu']],
] as const)for(const a of answers)assert(checkGuess(run[n],a),`${run[n].id} should accept ${a}`);
for(const [n,answers] of [
 [0,['Roger','Oden','Corazon','Bellmere','Higuma','Cobra','Pell','Roshio']],
 [1,['Page One','Pējiwan','Riku Doldo III','Ricky','Vander Decken IX','Eunkov','Ochinko Poro','Pocochin Das Ehss']],
 [2,['Inazuma','Duval','Bian','Charlotte Oven','Oven','Charlotte Opera','Opera','Flampe','Masira','Charlotte Anana','Anana']],
 [3,['Lili','Sabo','Komane','Seki','Reuven']],
 [4,['Enel','Gan Fall','Kanjuro','Kurozumi Kanjuro','Hiyori','Komurasaki','Hamlet','Bao Huang']],
 [5,['Tequila Wolf']],
 [6,['Shanks','Garp','Sabo','Achao']],
] as const) for(const a of answers)assert.equal(checkGuess(run[n],a),null,`${run[n].id} must reject ${a}`);
for(const [n,answers] of [
 [1,['Oden','Anana','Oven','Opera']],
 [2,['Kanjuro','Hiyori','Hamlet','Monjiro','Moscato','Perospero','Solitaire']],
 [4,['Bian','Batman','Hawkman','Koshi Falcon','Ageha Woman','Beegirl','Jumper','Fuza']],
 [6,['Hound','Guillotine','Tosa']],
] as const) for(const a of answers)assert(checkGuess(run[n],a),`${run[n].id} should accept ${a}`);
assert.deepEqual(getDailyRun('2026-12-16').map(q=>q.id),['q-been-wano','daily-dec16-02','q-luffy-moves','daily-dec16-04','daily-dec16-05','q-fly','q-emperors']);
assert.equal(getDailyRun('2026-12-18')[0].id,'q-oro-jackson');
for(const id of ['q-arc-romance-dawn','q-poneglyph-loc','q-vegapunk-tech','q-akazaya','q-straw-hat-epithets','q-zoan-user','q-grand-line-travel'])assert(QUESTION_BANK.some(q=>q.id===id),'old IDs stay resolvable');
console.log('December 17 schedule, boundary, answers, tiers, and adjacent days passed.');
