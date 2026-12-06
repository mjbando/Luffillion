import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createHash } from "node:crypto";
import { checkGuess, getDailyRun, normalize, parseEntries } from "../src/lib/daily";
import { DAILY_SCHEDULE } from "../src/data/dailySchedule";
import { TIER_ORDER } from "../src/data/tiers";

const run = getDailyRun("2026-12-07");
assert.deepEqual(run.map(q => q.id), Array.from({length: 7}, (_, i) => `daily-dec07-0${i + 1}`));
assert.deepEqual(DAILY_SCHEDULE["2026-12-07"], run.map(q => q.id));
for (const q of run) {
  const keys = new Map<string, string>();
  for (const tier of TIER_ORDER) assert.ok(q.tiers[tier].length, `${q.id}: empty ${tier}`);
  for (const entry of parseEntries(q)) for (const alias of entry.rawParts) {
    const key = normalize(alias);
    assert.ok(!keys.has(key) || keys.get(key) === entry.name, `${q.id}: ${alias} collides`);
    keys.set(key, entry.name);
    const result = checkGuess(q, alias);
    assert.equal(result?.name, entry.name, `${q.id}: ${alias}`);
    assert.equal(result?.tier, entry.tier, `${q.id}: ${alias}`);
  }
}
const checklist = readFileSync(new URL('./fixtures/dec07-grand-fleet-user-list.txt', import.meta.url), 'utf8').trim().split(/\r?\n/);
for (const guess of checklist) assert.ok(checkGuess(run[0], guess), `Grand Fleet user entry ${guess}`);
// Independent roster checks, based on the sources in the audit, rather than the JSON itself.
const rosters = [
  'Farul;Alvero;Baby 5;Chao;Eikon;Chicory;Piper;Nash',
  'Edward Newgate;Marco;Portgas D. Ace;Jozu;Thatch;Vista;Blamenco;Rakuyo;Namur;Blenheim;Curiel;Kingdew;Haruta;Atmos;Speed Jiru;Fossa;Izou;Kozuki Oden;Tate;Masked Deuce;Skull;Mihar;Kotatsu;Saber;Aggie 68;Finamore;Ganryu;Ducky Bree;Ossamondo;Barry;Wallace;Banshee;Kukai;Dogya;Kimel;Cornelia;Leonero;Hublot;Stefan;Hakuto;Chameleone;Marshall D. Teach;Epoida;Whitey Bay;Andre;Kinga;Islewan;Inuarashi;Nekomamushi;Kozuki Toki;Doma;McGuy;Decalvan Brothers;Squard;Little Oars Jr.;Elmy;Ramba;A O;Delacuaji;Palms;Bizarre;Karma;Pavlik;Choi;Arthur;Blondie;Hangan;Zodia;Amadob;Brew;Agsilly;Julius;Wallem;Brocca;Kechatch;Baggaley;Zucca;Rush;Ninth;Nosgarl;Cands;Vitan;Colscon;Reforte;Great Michael;Happygun;Forliewbs;Sleepy',
  'Marshall D. Teach;Jesus Burgess;Shiryu;Van Augur;Avalo Pizarro;Laffitte;Catarina Devon;Sanjuan Wolf;Vasco Shot;Doc Q;Kuzan;Stronger;Camel;Kikipatsu;Maki;Tori;Peachbeard;Bad One Gracie;Neiro;Noir',
  'Dorry;Brogy;Jarul;Jorul;Oimo;Kashii;Bjorn;Sig;Thormann;Gantonio;D. D. Tee;Rhodes;Jericho;Hogan;Killkhan;Achao;Raideen;Kiba;Blyue;Hajrudin;Stansen;Road;Gerd;Goldberg;Piper;Nash',
  'Gecko Moria;Hogback;Absalom;Perona;Hildon;Cindry;Buhichuck;Kumashi;Ryuma;Captain John;Gill Bastar;Ganzui;Lola;Gyoro;Nin;Bao;Risky Brothers;Jigoro;Inuppe;Tararan;Oars;Cerberus;Unigaro;MocDonald;Hippo Gentleman;Pre;Tea;Rug Bear;Wall Zombie;Jack-in-the-Box;Penguin Zombie Duo;Zombie 824;Zombie 831;Zombie 847;Zombie 860;Zombie 876',
  'Trafalgar Law;Bepo;Penguin;Shachi;Jean Bart;Ikkaku;Uni;Clione;Hakugan',
  'Eustass Kid;Killer;Heat;Wire;Gig;Dive;UK;Pomp;Bubblegum;Reck;House;Boogie;Mosh;Hip;Hop;Papas;Jaguar;Quincy;Moai;Compo;Disc J;Emma',
];
for (const [i, roster] of rosters.entries()) for (const name of roster.split(';')) assert.ok(checkGuess(run[i], name), `${run[i].id}: missing ${name}`);
// Source-gallery checklist for numbered zombies, including named entries with numbers.
// These are individually pictured or explicitly identified, not an invented 0–900 range.
const numberedZombies = `21 27 28 36 37 38 42 43 50 52 55 60 61 63 69 82 83 115 154 159 193 204 217 256 260 298 329 353 400 401 405 408 409 413 415 417 420 422 426 437 466 468 476 483 501 518 521 522 529 563 578 584 597 606 616 620 629 638 655 660 681 687 696 730 741 754 767 824 831 847 850 860 876 889 900`.split(' ');
for (const number of numberedZombies) assert.ok(checkGuess(run[4], `Zombie ${number}`), `zombie gallery ${number}`);
for (const [index, name] of [
  [0, 'Nefertari Vivi'], [0, 'Karoo'], [0, 'Zeus'],
  [1, 'Kozuki Momonosuke'], [1, 'Kozuki Hiyori'], [3, "Bent's father"],
  [4, 'Tailor Zombie'], [4, 'Pastor Zombie'], [4, 'Zombie 29'],
  [4, 'Spider Mouse S24'], [4, 'Spider Mouse S196'],
] as const) assert.ok(checkGuess(run[index], name), `${run[index].id}: ${name}`);
for (const [a,b] of [
  ['Zombie 29', 'Zombie 128'], ['Zombie 36', 'Zombie 31'], ['Zombie 36', 'Zombie 96'],
  ['Zombie 159', 'Zombie 151'], ['Zombie 159', 'Zombie 153'], ['Zombie 217', 'Zombie 207'],
  ['Zombie 501', 'Zombie 105'], ['Zombie 521', 'Zombie 524'],
  ['Zombie 824', 'Zombie 829'], ['Zombie 876', 'Zombie 818'],
  ['Spider Mouse S24', 'Zombie S24'], ['Spider Mouse S196', 'Zombie S196'],
] as const) {
  assert.equal(checkGuess(run[4], a)?.name, checkGuess(run[4], b)?.name, `${a} / ${b}`);
}
assert.notEqual(checkGuess(run[4], 'Spider Mouse S24')?.name, checkGuess(run[4], 'Spider Mouse S196')?.name);
assert.notEqual(checkGuess(run[4], 'Zombie 28')?.name, checkGuess(run[4], 'Zombie 29')?.name);
assert.equal(checkGuess(run[4], 'Zombie S1'), null, 'do not infer unseen spider-mouse numbers');
for (const [index, name, expected] of [
  [0, 'Zolo', 'Roronoa Zoro'], [0, 'Hakuba', 'Cavendish'], [0, 'Qing Jiao', 'Don Chinjao'],
  [0, 'Miss Wednesday', 'Nefertari Vivi'], [1, 'Komurasaki', 'Kozuki Hiyori'], [1, 'Polo Marco', 'Marco'], [1, 'Blackbeard', 'Marshall D. Teach'], [1, 'Stephen', 'Stefan'],
  [2, 'Aokiji', 'Kuzan'], [2, 'Shiliew', 'Shiryu'], [3, 'DDT', 'D. D. Tee'],
  [4, 'Zombie 900', 'Oars'], [4, 'Zombie 850', 'Jigoro'], [4, 'Zombie 889', 'Ganzui'],
  [4, 'Zebra Kangaroo', 'Zombie 36'], [6, 'Kidd', 'Eustass Kid'], [6, 'Kamazo', 'Killer'],
] as const) assert.equal(checkGuess(run[index], name)?.name, expected, `${name} identity`);
for (const [index, a, b] of [[4, 'Oars', 'Little Oars Jr.'], [3, 'Jarul', 'Jorul'], [6, 'Hip', 'Hop'], [2, 'Maki', 'Tori']] as const) {
  assert.notEqual(checkGuess(run[index], a)?.name, checkGuess(run[index], b)?.name);
}
for (const [index, name] of [[0, 'Rebecca'], [1, 'Polo Gram'], [2, 'Gecko Moria'], [3, 'Shanks'], [4, 'Zombie 999'], [5, 'Kid'], [6, 'Law']] as const)
  assert.equal(checkGuess(run[index], name), null, `${name} should be outside scope`);
const dec06 = createHash('sha256').update(JSON.stringify(getDailyRun('2026-12-06'))).digest('hex');
assert.equal(dec06, '900dda2bb98a072e2db62abc5871055399c429f505c9b471b2019dc63edbf724');
const dec07 = createHash('sha256').update(JSON.stringify(run)).digest('hex');
assert.equal(dec07, '15791ca4ee1a4f655e6f5b9bc907a043768492bebc53ad74a063e50af86c59f0');
console.log('December 7 crew roster and isolation checks passed');
