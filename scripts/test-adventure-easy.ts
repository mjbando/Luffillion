import assert from 'node:assert/strict';
import { ADVENTURE_LEVELS, ADVENTURE_QUESTIONS, ARC_NAMES, type AdventureArc } from '../src/data/adventure/levels';
import { ADVENTURE_FACTS, adventureFact, answerAdventure, arcReserveQuestions, levelQuestions } from '../src/data/adventure/questions';
import { EASY_ARC_QUESTIONS } from '../src/data/adventure/easy-questions';
import { BOSS_QUESTIONS, bossQuestion, bossQuestionsForLevel } from '../src/data/adventure/boss-questions';
import { checkGuess } from '../src/lib/daily';
import type { Question } from '../src/data/questions';

assert.equal(new Set(ADVENTURE_FACTS.map(q=>q.id)).size,ADVENTURE_FACTS.length);
assert.equal(new Set(BOSS_QUESTIONS.map(q=>q.id)).size,BOSS_QUESTIONS.length);
for (const level of ADVENTURE_LEVELS) {
  if (!level.boss) {
    const questions = levelQuestions(level,'first');
    assert.equal(questions.length,ADVENTURE_QUESTIONS);
    assert.equal(new Set(questions.map(q=>q.id)).size,ADVENTURE_QUESTIONS);
    assert.deepEqual(questions,levelQuestions(level,'retry'));
    for (const q of questions) {
      assert.equal(q.arc,level.arc);
      assert.equal(adventureFact(q.id),q);
      for (const alias of q.answers.split('|')) assert.ok(answerAdventure(q,alias),`${q.id}: ${alias}`);
    }
  } else {
    const questions=bossQuestionsForLevel(level.number);
    assert.ok(questions.length>=2,`level ${level.number} needs a different retry`);
    assert.equal(new Set(questions.map(q=>q.id)).size,questions.length);
    for (const q of questions) {
      assert.equal(q.arc,level.arc);
      assert.equal(bossQuestion(q.id),q);
      assert.ok(q.entries.length>=3);
      const match:Question={id:q.id,prompt:q.prompt,hint:'',tiers:{common:q.entries,uncommon:[],rare:[],epic:[],luffillion:[]}};
      const names=new Set<string>();
      for(const entry of q.entries) for(const alias of entry.split('|')) {
        const answer=checkGuess(match,alias);
        assert.ok(answer,`${q.id}: ${alias}`);
        assert.equal(answer.name,entry.split('|')[0],`${q.id}: alias ${alias} matched the wrong answer`);
        names.add(answer.name);
      }
      assert.equal(names.size,q.entries.length);
    }
  }
}
for(const id of ['boss-east-blue-crew','boss-monster-trio','boss-sworn-brothers','boss-marineford-admirals']) assert.ok(bossQuestion(id),`legacy boss ${id}`);
assert.deepEqual(bossQuestionsForLevel(100).map(q=>q.id),['boss-laugh-tale-voyagers','boss-laugh-tale-road']);
assert.ok(adventureFact('adv-thriller-bark-deep-6'));
console.log('All 100 levels: arc-specific pools, unique questions, aliases, retry choices and legacy IDs verified.');

// Independent examples of formerly missing aliases and over-broad prompts.
const examples:Record<string,string[]> = {
  'adv-arlong-park-lore-0':['Cocoyashi','Coco Village','Coconut Village'],
  'adv-arlong-park-lore-3':['100,000,000','100 million beli','one hundred million berries','100m'],
  'adv-long-ring-lore-2':['Zolo & Sanji','Vinsmoke Sanji and Roronoa Zoro'],
  'adv-punk-hazard-lore-0':['Akainu and Kuzan','Kuzan & Sakazuki','Aokiji, Sakazuki'],
  'adv-alabasta-core-13':['Bon Kurei','Mr. 2 Bon Clay'],
  'adv-impel-down-core-2':['Bon Kurei'],
  'adv-thriller-bark-core-2':['Oz','Odz','Ohz'],
  'adv-orange-town-easy-2':['Bara Bara no Mi','Chop Chop Fruit'],
};
for (const [id, guesses] of Object.entries(examples)) for (const guess of guesses)
  assert.ok(answerAdventure(adventureFact(id),guess),`${id} must accept ${guess}`);
for (const [id, guess] of [
  ['adv-long-ring-lore-2','Zoro and Luffy'],
  ['adv-punk-hazard-lore-0','Akainu and Kizaru'],
  ['adv-impel-down-lore-2','Mr. 3'],
  ['adv-return-sabaody-core-3','Duval'],
] as const) assert.equal(answerAdventure(adventureFact(id),guess),null,`${id} must reject ${guess}`);
assert.match(adventureFact('adv-impel-down-lore-2').prompt,/Warlord/);
assert.match(adventureFact('adv-return-sabaody-core-3').prompt,/programmed/);
assert.match(adventureFact('adv-amazon-lily-core-3').prompt,/clothes/);
assert.match(adventureFact('adv-fishman-island-lore-8').prompt,/Sabaody/);
console.log('Reviewed aliases, pair-name combinations and narrowed prompt regressions verified.');

const bossAnswers:Record<string,string[]> = {
  'boss-east-blue-crew':['Monkey D. Luffy','Roronoa Zoro','Nami','Usopp','Sanji'],
  'boss-loguetown-opponents':['Buggy','Alvida','Smoker'],
  'boss-alabasta-agents':['Crocodile','Nico Robin','Bentham'],
  'boss-alabasta-allies':['Nefertari Vivi','Nefertari Cobra','Karoo'],
  'boss-skypiea-crew':['Monkey D. Luffy','Roronoa Zoro','Nami','Usopp','Sanji','Tony Tony Chopper','Nico Robin'],
  'boss-skypiea-people':['Enel','Wyper','Gan Fall'],
  'boss-enies-cp9':['Rob Lucci','Kaku','Kalifa'],
  'boss-enies-rescue':['Nico Robin','Spandam','Going Merry'],
  'boss-thriller-villains':['Gecko Moria','Perona','Absalom','Dr. Hogback'],
  'boss-thriller-shadows':['Brook','Ryuma','Oars'],
  'boss-marineford-admirals':['Akainu','Aokiji','Kizaru'],
  'boss-marineford-pirates':['Monkey D. Luffy','Portgas D. Ace','Whitebeard'],
  'boss-fishman-royals':['Neptune','Shirahoshi','Otohime'],
  'boss-fishman-antagonists':['Hody Jones','Vander Decken IX','Monkey D. Luffy'],
  'boss-dressrosa-family':['Donquixote Doflamingo','Sugar','Pica'],
  'boss-dressrosa-arena':['Lucy','Rebecca','Sabo'],
  'boss-whole-cake-family':['Big Mom','Charlotte Katakuri','Charlotte Pudding'],
  'boss-whole-cake-rescue':['Sanji','Monkey D. Luffy','Carrot'],
  'boss-laugh-tale-voyagers':['Gol D. Roger','Silvers Rayleigh','Kozuki Oden'],
  'boss-laugh-tale-road':['Zou','Kaido','Big Mom'],
};
for (const level of ADVENTURE_LEVELS.filter(level=>level.boss)) for (const boss of bossQuestionsForLevel(level.number)) {
  assert.deepEqual(boss.entries.map(entry=>entry.split('|')[0]),bossAnswers[boss.id],`${boss.id} answer set changed`);
}
for (const [id, guess, expected] of [
  ['boss-alabasta-agents','Bon Kurei','Bentham'],
  ['boss-thriller-shadows','Odz','Oars'],
  ['boss-laugh-tale-road','Kaidou','Kaido'],
  ['boss-laugh-tale-voyagers','Gold Roger','Gol D. Roger'],
] as const) {
  const boss=bossQuestion(id)!;
  const match:Question={id:boss.id,prompt:boss.prompt,hint:'',tiers:{common:boss.entries,uncommon:[],rare:[],epic:[],luffillion:[]}};
  assert.equal(checkGuess(match,guess)?.name,expected);
}
console.log('Boss answer-set and alternate-name regression checks passed.');

// Global zero-repeat & retry-reserve invariants across all 90 regular levels (630 slots).
const regularLevels = ADVENTURE_LEVELS.filter(l => !l.boss);
assert.equal(regularLevels.length, 90);
const primaryIds = new Set<string>();
const primaryPrompts = new Set<string>();
for (const level of regularLevels) {
  for (const q of levelQuestions(level, 'first')) {
    assert.ok(!primaryIds.has(q.id), `Repeated primary question ID ${q.id} on level ${level.number}`);
    primaryIds.add(q.id);
    const normPrompt = q.prompt.toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
    assert.ok(!primaryPrompts.has(normPrompt), `Repeated primary prompt on level ${level.number}: ${q.prompt}`);
    primaryPrompts.add(normPrompt);
  }
}
assert.equal(primaryIds.size, 630);
assert.equal(primaryPrompts.size, 630);

for (const arc of Object.keys(ARC_NAMES) as AdventureArc[]) {
  const arcLevels = regularLevels.filter(l => l.arc === arc);
  if (!arcLevels.length) continue;
  const reserve = arcReserveQuestions(arc);
  assert.ok(reserve.length >= ADVENTURE_QUESTIONS, `${arc} reserve needs >= ${ADVENTURE_QUESTIONS} questions, got ${reserve.length}`);
  for (const r of reserve) {
    assert.ok(!primaryIds.has(r.id), `Reserve question ${r.id} overlaps primary campaign`);
  }
  const curated = (EASY_ARC_QUESTIONS[arc] ?? []).map(s => adventureFact(`adv-${arc}-${s}`));
  const seenPrimaryAnswers = new Set<string>();
  for (const fact of curated) {
    const normAns = fact.answers.split('|')[0].trim().toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
    assert.ok(!seenPrimaryAnswers.has(normAns), `Duplicate primary answer "${normAns}" in ${arc} (${fact.id})`);
    seenPrimaryAnswers.add(normAns);
  }
}

for (const level of regularLevels) {
  const firstRun = levelQuestions(level, 'run-1');
  const seen = firstRun.map(q => q.id);
  const retryRun = levelQuestions(level, 'run-2', new Set(seen), seen);
  assert.equal(retryRun.length, ADVENTURE_QUESTIONS);
  for (const q of retryRun) {
    assert.ok(!seen.includes(q.id), `Retry on level ${level.number} repeated ${q.id}`);
    assert.ok(!primaryIds.has(q.id), `Retry on level ${level.number} collided with campaign question ${q.id}`);
  }
}

for (const fact of ADVENTURE_FACTS) {
  for (const alias of fact.answers.split('|').map(a => a.trim()).filter(Boolean)) {
    assert.ok(answerAdventure(fact, alias), `${fact.id} failed own alias "${alias}"`);
  }
}

for (const [id, guess] of [
  ['adv-skypiea-core-13', 'Vearth'],
  ['adv-water-7-core-7', 'Tom'],
  ['adv-thriller-bark-lore-8', 'Lola'],
  ['adv-thriller-bark-lore-19', 'Nothing happened'],
  ['adv-thriller-bark-deep-33', 'Franky & Nico Robin'],
  ['adv-fishman-island-deep-25', 'Type F'],
  ['adv-dressrosa-deep-14', 'Diamante'],
  ['adv-whole-cake-deep-17', 'Napoleon, Zeus, and Prometheus'],
  ['adv-whole-cake-deep-29', 'Reiju'],
  ['adv-wano-deep-21', 'Queen, Jack, and King'],
  ['adv-wano-easy-0', 'Gear 5'],
  ['adv-wano-easy-4', 'Kid & Law'],
] as const) {
  assert.ok(answerAdventure(adventureFact(id), guess), `${id} must accept ${guess}`);
}
console.log('Zero-repeat 630-question campaign, disjoint retry reserves, and canon-accuracy checks passed.');

