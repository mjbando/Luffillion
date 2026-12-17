import assert from 'node:assert/strict';
import { checkGuess, getDailyRun, getQuestionById, todayKey } from '../src/lib/daily';
import { QUESTION_BANK } from '../src/data/questions';
import { savedDec17ImuRarity } from '../src/lib/voyage-rarity';
import { TIER_CONFIG } from '../src/data/tiers';

const day='2026-12-17';
const run=getDailyRun(day);
assert.deepEqual(run.map(q=>q.id),Array.from({length:7},(_,i)=>`daily-dec17-0${i+1}`));
assert.equal(new Set(run.map(q=>q.id)).size,7);
for (const q of run) assert.match(q.hint ?? '', /Canon manga and its anime adaptation only\./, `${q.id}: scope should be visible`);
assert.equal(todayKey(new Date('2026-12-17T04:59:59Z')),'2026-12-16');
assert.equal(todayKey(new Date('2026-12-17T05:00:00Z')),day);
for(const q of run){assert.equal(getQuestionById(q.id,day),q);for(const tier of ['common','uncommon','rare','epic','luffillion'] as const){
 if(q.id !== 'daily-dec17-04' || tier !== 'common') assert(q.tiers[tier].length>0,`${q.id} ${tier}`);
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
 [0,['Ace','Whitebeard','Pedro','Yasuie','Saturn','Jigra']],
 [1,['Usopp','Ace','Edward Newgate','Ivankov','Imu','Ulti','Oden','Arlong','Ichiji','Eris','Olvia','Nico Olvia','Uta','Underbite','Aggie 68','Emma','Alvar','Axel','Emil','Erik (Giant)']],
 [2,['Zoro','Shanks','Buggy','Vivi','Franky','Aramaki','Camie','Nojiko','Yamato','Hyougoro','Hyogoro','Grandpa Hyo','Jigra']],
 [3,['Cobra','Saturn','Xebec']],
 [4,['King','Marco','Laffitte','Robin','Conis','S Snake','Wyper']],
 [5,['Laugh Tale','Raftel','Water Seven','Wano','Zou','God Valley','Skypiea','Hachinosu']],
 [6,['Luffy','Bonney','Vegapunk','Shaka','Saturn','Lilith','Dorry','Oimo','Augur','Devon','Joshu']],
] as const)for(const a of answers)assert(checkGuess(run[n],a),`${run[n].id} should accept ${a}`);
for(const [n,answers] of [
 [0,['Roger','Oden','Corazon','Bellmere','Higuma','Cobra','Pell','Roshio','Bobbin','Kingbaum','Mr 11','Mr. 11','Soro','Mr 7','Mr. 7']],
 [1,['Page One','Pējiwan','Riku Doldo III','Ricky','Vander Decken IX','Eunkov','Ochinko Poro','Pocochin Das Ehss','Adachi Core','Iguchi Kameko','Hazuki Akira','Akira','Matsuyuki Ibuki','Ibuki','Anna',"An'na",'Artur Bacca','Aruturu Bakka','Atori','Atli','Don Axe','Cape Don Axe','Don Akkusu','Umeno Nazawa','Oliva','Oriba','Captain','Duke','Devil']],
 [2,['Inazuma','Duval','Bian','Charlotte Oven','Oven','Charlotte Opera','Opera','Flampe','Masira','Charlotte Anana','Anana']],
 [3,['Sabo']],
 [4,['Enel','Gan Fall','Kanjuro','Kurozumi Kanjuro','Hiyori','Komurasaki','Hamlet','Bao Huang','Su','Sue']],
 [5,['Tequila Wolf']],
 [6,['Shanks','Garp','Sabo','Achao']],
] as const) for(const a of answers)assert.equal(checkGuess(run[n],a),null,`${run[n].id} must reject ${a}`);
// Strict onscreen-death and identity-scope negatives above; positive boundaries below.
for (const [n, answer] of [[0, 'Island Eater'], [1, 'Eustass Kid'], [1, 'Inuarashi'], [1, 'Oars'], [3, 'Harald'], [3, 'Xebec'], [5, 'Edd War'], [6, 'Oimo'], [6, 'Kashii']] as const) {
 assert(checkGuess(run[n], answer), `${run[n].id} should retain ${answer}`);
}
// Independently researched omissions: keep every new name and meaningful alias playable.
for(const [n,answers] of [
 [0,['Arrow','Barrel','Brahm','Hyota','Island Eater','Smiley','Dragon Number Thirteen','Dragon Number 13']],
 [1,['Ichika','Agotogi','An Zengaiina','Ratherby Seifer','Anjo','Elbow','Erik','Erik (Arabasta)','Erik (Giant)','Ishigo Shitemanna','Verree Finework',"Iyan'eno Chinode",'Island Eater','Underbite','Moon Isaac Jr.','Isaac','Tsugaru Umi','Umi','Roronoa Arashi','Arashi']],
 [2,['Kokoro','Smoker','Shachi','Ichika','Ulti','Sasaki','Sugar','Makino','Shamrock','Gunko','Shuri','Road','Miss Merry Christmas','Drophy','Goki','Jaki','Maha','Kurouma','Tristan','Mero','Anjo','Anba','Chao','Disc J','Gal','Gina','Poker','Roji','Skull','Sind','Takao','O-Taka','Tenjo-Sagari','Turco','Yui','Shivercalero','Shikon Kettai','Mezasuzowan Pisuo','Sukare Karehosui','Topakka',"Makino's Child",'Aremo Ganmi','Unigaro','Erio','Skaldi','Clover','Professor Clover','Masked Deuce','Deuce','Ban Dedessinee']],
 [3,['Nefertari Cobra','King Cobra','Jaygarcia Saturn','King Harald','Rocks D. Xebec','Douzan','Dozan','Reuven','King Reuven','Candelle','Queen Candelle','Seki','King Seki','Komane','Princess Komane','Nefertari D. Lili','Nefetari D Lili','Lili','Lily']],
 [4,['Tamago','Baron Tamago','Viscount Hiyoko','Count Niwatori','Muginn','Piper','Tama','Tama the Sphinx','Inuppe','Dog Penguin','Normande','Charlotte Normande','Dacquoise','Charlotte Dacquoise','Loki','Marcus Mars','Dragon Number 13','Dragon Number 21','Chuchun','Stomp','Cowboy','Ivan X','Bourbon Jr.','Kentauros','Hikoichi']],
 [5,['Little Garden']],
] as const) for(const a of answers)assert(checkGuess(run[n],a),`${run[n].id} should accept researched answer ${a}`);
for(const [n,answers] of [
 [1,['Oden','Anana','Oven','Opera']],
 [2,['Kanjuro','Hiyori','Hamlet','Monjiro','Moscato','Perospero','Solitaire']],
 [4,['Bian','Batman','Hawkman','Koshi Falcon','Ageha Woman','Beegirl','Jumper','Fuza','Imu','Gunko','Dorry','Brogy','Xebec','Thormann','Hildon','Pinky','Monstrous Bird Pinky']],
 [6,['Hound','Guillotine','Tosa','Thormann']],
] as const) for(const a of answers)assert(checkGuess(run[n],a),`${run[n].id} should accept ${a}`);
assert.deepEqual(getDailyRun('2026-12-16').map(q=>q.id),['q-been-wano','daily-dec16-02','q-luffy-moves','daily-dec16-04','daily-dec16-05','q-fly','q-emperors']);
assert.equal(getDailyRun('2026-12-18')[0].id,'q-oro-jackson');
for(const id of ['q-arc-romance-dawn','q-poneglyph-loc','q-vegapunk-tech','q-akazaya','q-straw-hat-epithets','q-zoan-user','q-grand-line-travel'])assert(QUESTION_BANK.some(q=>q.id===id),'old IDs stay resolvable');
console.log('December 17 schedule, boundary, answers, tiers, and adjacent days passed.');

// Rarity changes apply to new guesses. Only trusted, matching saved historical scores survive finishing.
const imu = run[3];
assert.equal(imu.tiers.common.length, 0);
for (const name of ['Cobra', 'Saturn']) assert.equal(checkGuess(imu, name)?.tier, 'uncommon');
for (const name of ['Harald', 'Xebec', 'Lili']) assert.equal(checkGuess(imu, name)?.tier, 'rare');
for (const name of ['Seki', 'Komane', 'Reuven', 'Candelle']) assert.equal(checkGuess(imu, name)?.tier, 'epic');
assert.equal(checkGuess(imu, 'Douzan')?.tier, 'luffillion');
for (const [name, previous] of [['Harald', 'rare'], ['Reuven', 'rare'], ['Candelle', 'rare'], ['Douzan', 'epic'], ['Xebec', 'luffillion']] as const) {
 const match = checkGuess(imu, name)!;
 const saved = {status:'solved' as const, answer:match.name, tier:previous, points:TIER_CONFIG[previous].points, attempts:1, wrong:[]};
 assert.deepEqual(savedDec17ImuRarity(day, imu.id, match, saved), {tier:previous, points:TIER_CONFIG[previous].points});
 assert.equal(savedDec17ImuRarity(day, imu.id, match, {...saved, points:1000}), null);
 assert.equal(savedDec17ImuRarity(day, imu.id, match, {...saved, answer:'Other'}), null);
 assert.equal(savedDec17ImuRarity('2026-12-18', imu.id, match, saved), null);
 assert.equal(savedDec17ImuRarity(day, 'another-question', match, saved), null);
}
