import assert from "node:assert/strict";
import { checkGuess, getDailyRun, normalize, parseEntries } from "../src/lib/daily";
import { DAILY_SCHEDULE } from "../src/data/dailySchedule";
import { ORIGINAL_QUESTIONS } from "../src/data/questions";
import { RANKED_QUESTIONS } from "../src/lib/ranked-questions";
import { questionHintWithoutAnswers } from "../src/lib/question-hint";
import { TIER_ORDER } from "../src/data/tiers";

const run = getDailyRun("2026-12-10");
const expectedIds = Array.from({ length: 7 }, (_, i) => `daily-dec10-0${i + 1}`);
assert.deepEqual(run.map((q) => q.id), expectedIds);
assert.deepEqual(DAILY_SCHEDULE["2026-12-10"], expectedIds);

assert.equal(run[0].prompt, "Name a character who appears in the Loguetown Arc.");
assert.equal(run[1].prompt, "Name a kingdom in One Piece.");
assert.equal(run[2].prompt, "Name a character who fights with a gun.");
assert.equal(run[3].prompt, "Name a character who has a grandparent alive in the story.");
assert.equal(run[4].prompt, "Name a character missing an arm, hand, or leg.");
assert.equal(run[5].prompt, "Name any food shown in Whole Cake Island.");
assert.equal(run[6].prompt, "Name a character who has been enslaved.");

assert.equal(run[0].matchAs, "characters");
assert.equal(run[1].matchAs, "locations");
assert.equal(run[2].matchAs, "characters");
assert.equal(run[3].matchAs, "characters");
assert.equal(run[4].matchAs, "characters");
assert.equal(run[5].matchAs, undefined);
assert.equal(run[6].matchAs, "characters");

for (const pool of [ORIGINAL_QUESTIONS, RANKED_QUESTIONS]) {
  for (const id of expectedIds) {
    assert.ok(!pool.some((q) => q.id === id), `${id} should remain Daily Voyage-only`);
  }
}

for (const q of run) {
  assert.ok(q.tiers.common.length >= 1 && q.tiers.common.length <= 5, `${q.id}: common must be <= 5`);
  for (const tier of TIER_ORDER) {
    assert.ok(q.tiers[tier].length > 0, `${q.id}: empty ${tier}`);
  }
  assert.equal(q.tiers.luffillion.length, 1, `${q.id}: luffillion must have strictly 1 entry`);
  assert.equal(questionHintWithoutAnswers(q), q.hint, `${q.id}: hint must not contain literal answers`);

  const parsed = parseEntries(q);
  assert.equal(parsed.length, Object.values(q.tiers).flat().length, `${q.id}: duplicate entry detected`);

  const keys = new Map<string, string>();
  for (const entry of parsed) {
    for (const alias of entry.rawParts) {
      const key = normalize(alias);
      assert.ok(!keys.has(key) || keys.get(key) === entry.name, `${q.id}: ${alias} collides with ${keys.get(key)}`);
      keys.set(key, entry.name);
      const result = checkGuess(q, alias);
      assert.equal(result?.name, entry.name, `${q.id}: ${alias} name`);
      assert.equal(result?.tier, entry.tier, `${q.id}: ${alias} tier`);
    }
  }
}

assert.deepEqual(
  run.map((q) => q.tiers.luffillion[0].split("|")[0]),
  [
    "Hanger",
    "Shikkearu Kingdom",
    "Gill Bastar",
    "Capone Pez",
    "Gyro",
    "Soybean Flour",
    "Clapp",
  ],
);

// Independent full-roster checks across all 7 December 10 questions.
const rosters = [
  "Monkey D. Luffy;Roronoa Zoro;Nami;Usopp;Sanji;Smoker;Tashigi;Buggy;Monkey D. Dragon;Gol D. Roger;Alvida;Shanks;Dracule Mihawk;Mohji;Cabaji;Richie;Ipponmatsu;Daddy Masterson;Benn Beckman;Lucky Roux;Yasopp;Zeff;Kaya;Makino;Nojiko;Genzo;Woop Slap;Brannew;John Giant;Nezumi;Mashikaku;Ipponume;Yu;Sapi;Patty;Carne;Merry;Ninjin;Piiman;Tamanegi;Nako;News Coo;Carmen;Carol;Raoul;Hanger",
  "Alabasta Kingdom;Dressrosa;Drum Kingdom;Goa Kingdom;Ryugu Kingdom;Sakura Kingdom;Germa Kingdom;Tontatta Kingdom;Sorbet Kingdom;Lulusia Kingdom;Kamabakka Kingdom;Prodence Kingdom;Warland Kingdom;Great Kingdom;Evil Black Drum Kingdom;Lvneel Kingdom;Briss Kingdom;Ilusia Kingdom;Vodka Kingdom;Ballywood Kingdom;Rommel Kingdom;Oykot Kingdom;Torino Kingdom;Tehna Gehna Kingdom;Bourgeois Kingdom;Elegia;Roshwan Kingdom;Shishano Kingdom;Tajine Kingdom;Mogaro Kingdom;Standing Kingdom;Doerena Kingdom;Majiatsuka Kingdom;Eigis Kingdom;Sankan Kingdom;Frauce Kingdom;Nagagutsu Kingdom;Satsuruzo Kingdom;Deul Kingdom;Whiteland Kingdom;Aoi Kingdom;Porco Kingdom;Bunt Kingdom;Bestland Kingdom;South Fire Kingdom;Chaco Kingdom;Jambalaya Kingdom;Gingapore Kingdom;Cameron Kingdom;Beef Kingdom;Pepe Kingdom;Shikkearu Kingdom",
  "Yasopp;Benn Beckman;Van Augur;Lucky Roux;Marshall D. Teach;Donquixote Doflamingo;Capone Bege;Franky;Eustass Kid;Izou;Baby 5;Don Krieg;Queen;Vito;Gotti;Gin;Absalom;Gladius;Donquixote Rosinante;Charlotte Pudding;Nekomamushi;Caribou;Curiel;Wyper;Braham;Bell-mere;Igaram;Mr. 5;Lilith;Hibari;Lindbergh;Gol D. Roger;Viola;Laffitte;Tamago;Charlotte Mont-d'Or;Babanuki;Daifugo;Scotch;Rock;York;Ginny;Daddy Masterson;Wapol;Lassoo;Mr. 4;Mr. 7;Miss Father's Day;Genbo;Raki;Nero;Tilestone;Peepley Lulu;Spandam;Spandine;Saint Charlos;Saint Rosward;Saint Shalria;Demaro Black;Duval;Bluejam;Mont Blanc Cricket;Zambai;Rindo;Koza;Byrnndi World;Patty;Nezumi;Shiki;Zephyr;Gill Bastar",
  "Monkey D. Luffy;Portgas D. Ace;Kozuki Momonosuke;Rebecca;Kozuki Hiyori;Sai;Chimney;Kujaku;Boo;Uta;Xiao;Tobio;Maya;Kodama;Capone Pez",
  "Shanks;Crocodile;Eustass Kid;Zeff;Kuzan;Kyros;Charlotte Perospero;Kikunojo;Inuarashi;Nekomamushi;Jozu;Basil Hawkins;Shiki;Jaguar D. Saul;Morgan;Queen;Gotti;Scotch;Little Oars Jr.;Zephyr;Gyro",
  "Wedding Cake;Mochi;Donuts;Biscuits;Candy;Chocolate;Croquembouche;Semla;Cotton Candy;Whipped Cream;Milk;Meat;Pudding;Butter;Cheese;Ice Cream;Juice;Strawberries;Bananas;Sanji's Bento;Onigiri;Sandwiches;Pasta;Bread;Pancakes;Waffles;Pie;Simsim Cream;Meringue;Macarons;Crepes;Gingerbread;Marshmallows;Jelly;Jam;Fudge;Sherbet;Potato Chips;Peanuts;Coconut;Cinnamon;Mushrooms;Broccoli;Eggs;Wheat;Sugar;Yogurt;Black Sesame;Red Bean Paste;Honey;Tea;Coffee;Cola;Wine;Soup;Salad;Curry;Takoyaki;Tangerines;Apples;Carrots;Armored Stonefish;Soybean Flour",
  "Boa Hancock;Bartholomew Kuma;Fisher Tiger;Koala;Emporio Ivankov;Ginny;Boa Sandersonia;Boa Marigold;Silvers Rayleigh;Camie;Jean Bart;Nico Robin;Aladine;Stansen;Mansherry;Gild Tesoro;Stella;Devil Dias;Lacuba;Marie;Maujii;Baxcon;Daikon;Soran;Clapp",
];

for (const [i, roster] of rosters.entries()) {
  for (const name of roster.split(";")) {
    assert.ok(checkGuess(run[i], name), `${run[i].id}: missing ${name}`);
  }
}

// Alias, short-name, singular/plural & transliteration checks.
for (const [index, alias, expected] of [
  [0, "Daddy the Father", "Daddy Masterson"],
  [0, "Ume", "Ipponume"],
  [0, "Fiery Carmen", "Carmen"],
  [1, "Alabasta", "Alabasta Kingdom"],
  [1, "Arabasta", "Alabasta Kingdom"],
  [1, "Elbaph", "Warland Kingdom"],
  [1, "Elbaf", "Warland Kingdom"],
  [1, "Ancient Kingdom", "Great Kingdom"],
  [1, "Sakura", "Sakura Kingdom"],
  [1, "Goa", "Goa Kingdom"],
  [1, "Muggy Kingdom", "Shikkearu Kingdom"],
  [2, "Blackbeard", "Marshall D. Teach"],
  [2, "Corazon", "Donquixote Rosinante"],
  [2, "Bellemere", "Bell-mere"],
  [2, "Mr. 8", "Igaram"],
  [2, "Cat Viper", "Nekomamushi"],
  [2, "Graveyard Absalom", "Absalom"],
  [2, "Vegapunk Lilith", "Lilith"],
  [3, "Momonosuke", "Kozuki Momonosuke"],
  [3, "Komurasaki", "Kozuki Hiyori"],
  [3, "Don Sai", "Sai"],
  [3, "Pez", "Capone Pez"],
  [4, "Aokiji", "Kuzan"],
  [4, "O-Kiku", "Kikunojo"],
  [4, "Diamond Jozu", "Jozu"],
  [4, "Saul", "Jaguar D. Saul"],
  [4, "Axe-Hand Morgan", "Morgan"],
  [4, "Crab-Hand Gyro", "Gyro"],
  [5, "Cake", "Wedding Cake"],
  [5, "Doughnut", "Donuts"],
  [5, "Cookie", "Biscuits"],
  [5, "Sweets", "Candy"],
  [5, "Chocolates", "Chocolate"],
  [5, "Cream Puff", "Croquembouche"],
  [5, "Strawberry", "Strawberries"],
  [5, "Banana", "Bananas"],
  [5, "Rice Ball", "Onigiri"],
  [5, "Bento", "Sanji's Bento"],
  [5, "Simsim Whip", "Simsim Cream"],
  [5, "Kinako", "Soybean Flour"],
  [6, "Kuma", "Bartholomew Kuma"],
  [6, "Iva", "Emporio Ivankov"],
  [6, "Keimi", "Camie"],
  [6, "Robin", "Nico Robin"],
  [6, "Tesoro", "Gild Tesoro"],
] as const) {
  assert.equal(checkGuess(run[index], alias)?.name, expected, `Q${index + 1} ${alias} -> ${expected}`);
}

// Strict negative regression checks: out-of-scope / false-positive entries must be rejected.
for (const [index, outOfScope] of [
  // Q1: characters who were only retconned spectators or never appeared in the Loguetown Arc
  [0, "Bartolomeo"],
  [0, "Boodle"],
  [0, "Crocodile"],
  [0, "Donquixote Doflamingo"],
  [0, "Gecko Moria"],
  // Q2: shogunates, dukedoms, cities, non-monarchies, and WG capital
  [1, "Wano Country"],
  [1, "Kano Country"],
  [1, "Mokomo Dukedom"],
  [1, "Mary Geoise"],
  [1, "Water 7"],
  [1, "Skypiea"],
  [1, "Flevance"],
  [1, "Hachinosu"],
  // Q3: non-gun fighters previously polluted into q-gun
  [2, "Atlas"],
  [2, "Scratchmen Apoo"],
  [2, "Vinsmoke Judge"],
  [2, "Brannew"],
  [2, "Morgan"],
  [2, "Higuma"],
  [2, "Pekoms"],
  [2, "Pell"],
  [2, "Trebol"],
  [2, "Usopp"],
  // Q4: grandparents themselves (not grandchildren) and characters whose grandparents died pre-story
  [3, "Monkey D. Garp"],
  [3, "Kozuki Sukiyaki"],
  [3, "Riku Doldo III"],
  [3, "Chinjao"],
  [3, "Kokoro"],
  [3, "Tsuru"],
  [3, "Charlotte Linlin"],
  [3, "Pound"],
  [3, "Roronoa Zoro"],
  [3, "Mont Blanc Cricket"],
  [3, "Nefertari Vivi"],
  // Q5: reattached limbs, Bara Bara splits, full-limbed cyborgs, or eye/wing-only injuries
  [4, "Trafalgar Law"],
  [4, "Buggy"],
  [4, "Franky"],
  [4, "King"],
  [4, "Roronoa Zoro"],
  [4, "Pedro"],
  // Q6: non-Whole-Cake regional foods & people
  [5, "Shiruko"],
  [5, "Oden"],
  [5, "Kibi Dango"],
  [5, "Cherry Pie"],
  [5, "Charlotte Katakuri"],
  // Q7: non-enslaved Sun Pirates, slavers, and prison inmates
  [6, "Jinbe"],
  [6, "Arlong"],
  [6, "Hatchan"],
  [6, "Saint Charlos"],
  [6, "Disco"],
  [6, "Crocodile"],
] as const) {
  assert.equal(checkGuess(run[index], outOfScope), null, `Q${index + 1} should reject ${outOfScope}`);
}

console.log("✅ All December 10, 2026 Daily Voyage assertions passed!");
