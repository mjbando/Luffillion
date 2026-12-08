import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { checkGuess, getDailyRun, normalize, parseEntries } from "../src/lib/daily";
import { DAILY_SCHEDULE } from "../src/data/dailySchedule";
import { ORIGINAL_QUESTIONS } from "../src/data/questions";
import { RANKED_QUESTIONS } from "../src/lib/ranked-questions";
import { questionHintWithoutAnswers } from "../src/lib/question-hint";
import { TIER_ORDER } from "../src/data/tiers";

const run = getDailyRun("2026-12-08");
const expectedIds = Array.from({ length: 7 }, (_, i) => `daily-dec08-0${i + 1}`);
assert.deepEqual(run.map((q) => q.id), expectedIds);
assert.deepEqual(DAILY_SCHEDULE["2026-12-08"], expectedIds);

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
      assert.ok(!keys.has(key) || keys.get(key) === entry.name, `${q.id}: ${alias} collides`);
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
    "Nugire Yainu",
    "Bisley",
    "Donquixote Shivercalero",
    "Ganzack",
    "Ubau",
    "Tsumonsieur Kamaya",
    "Tomeo",
  ],
);

// Independent roster checks across all 7 December 8 questions.
const rosters = [
  "Donquixote Doflamingo;Usopp;Tashigi;Koby;Borsalino;Monkey D. Luffy;Roronoa Zoro;Nami;Sanji;Tony Tony Chopper;Nico Robin;Franky;Brook;Trafalgar Law;Kuzan;Silvers Rayleigh;Sengoku;Marco;Scopper Gaban;Shepherd Sommers;Figarland Garling;Ethanbaron V. Nusjuro;Kin'emon;Denjiro;Capone Bege;Aramaki;S-Flamingo;Dr. Kurotsuru;Ban Dedessinee;Kiba;Gill Bastar;Nugire Yainu",
  "Tony Tony Chopper;Kaido;Rob Lucci;Marco;X Drake;Kaku;Jabra;Yamato;Kozuki Momonosuke;King;Queen;Jack;Ulti;Page One;Who's-Who;Black Maria;Sasaki;Pell;Chaka;Dalton;Kurozumi Orochi;Catarina Devon;Onimaru;Loki;Ragnir;Cerberus;Warrior God;Rimoshifu Killingham;Jaygarcia Saturn;Topman Warcury;Ethanbaron V. Nusjuro;Marcus Mars;Shepherd Ju Peter;Lassoo;Funkfreed;Pierre;Stronger;Smiley;Bunbuku;Usunoro;Bisley",
  "Donquixote Doflamingo;Donquixote Rosinante;Trafalgar D. Water Law;Donquixote Homing;Donquixote Mjosgard;Donquixote Shivercalero;Vergo;Trebol;Diamante;Pica;Sugar;Giolla;Viola;Lao G;Senor Pink;Machvise;Dellinger;Gladius;Buffalo;Baby 5;Monet;Bellamy;Sarquiss;Caesar Clown;Disco;Kyuin;Lambor Bukini;Nerine",
  "Monkey D. Luffy;Roronoa Zoro;Sanji;Nami;Usopp;Tony Tony Chopper;Nico Robin;Franky;Brook;Jinbe;Portgas D. Ace;Sabo;Bartolomeo;Yamato;Kozuki Momonosuke;Pedro;Carrot;Silvers Rayleigh;Boa Hancock;Eustass Kid;Marshall D. Teach;Kaido;Charlotte Linlin;Buggy;Gecko Moria;Don Krieg;Demaro Black;Douglas Bullet;Byrnndi World;Ganzack",
  "Enel;Usopp;Monkey D. Luffy;Gan Fall;Nika;Joy Boy;Imu;Shimotsuki Ryuma;Jaygarcia Saturn;Topman Warcury;Ethanbaron V. Nusjuro;Marcus Mars;Shepherd Ju Peter;Figarland Garling;Figarland Shamrock;Charlos;Rosward;Shalria;Donquixote Mjosgard;Donquixote Homing;Donquixote Shivercalero;Manmayer Gunko;Shepherd Sommers;Rimoshifu Killingham;Loki;Road;Kashigami;Mountain God;Warrior God;Gild Tesoro;Ubau",
  "Nico Robin;Monkey D. Luffy;Kuzan;Spandam;Roronoa Zoro;Nami;Usopp;Sanji;Tony Tony Chopper;Franky;Brook;Jinbe;Sakazuki;Borsalino;Jaguar D. Saul;Clou D. Clover;Nico Olvia;Spandine;Laskey;Roji;Oran;Mizuira;Rint;Zadie;Roche;Busshiri;Hocha;Gram;Tsumonsieur Kamaya;Rob Lucci;Kaku;Momonga;Onigumo;Doberman;Strawberry;Yamakaji;Doll;Bluegrass;Red King;Guillotine;Pomsky;Tosa;Urban;Hound;Dr. Vegapunk;Emet;Jewelry Bonney;Bartholomew Kuma;Dorry;Brogy;Oimo;Kashii;Douglas Bullet;Adio Suerte",
  "Monkey D. Luffy;Roronoa Zoro;Nami;Koby;Alvida;Heppoko;Peppoko;Poppoko;Shiro;Tomeo;Gol D. Roger;Usopp;Sanji;Shanks;Benn Beckman;Lucky Roux;Yasopp;Buggy;Kuro;Don Krieg;Arlong;Smoker;Monkey D. Dragon;Going Merry;Lord of the Coast;Pandaman;Anjo;Birdy;Mottled",
];

for (const [i, roster] of rosters.entries()) {
  for (const name of roster.split(";")) {
    assert.ok(checkGuess(run[i], name), `${run[i].id}: missing ${name}`);
  }
}

// Alias equivalence checks.
for (const [index, alias, expected] of [
  [0, "Admiral Kizaru", "Borsalino"],
  [0, "Snott Mee", "Nugire Yainu"],
  [0, "Mr. Prince", "Sanji"],
  [0, "Paula", "Zala"],
  [1, "Gyukimaru", "Onimaru"],
  [1, "Momo", "Kozuki Momonosuke"],
  [2, "Corazon", "Donquixote Rosinante"],
  [2, "Saint Shivercalero", "Donquixote Shivercalero"],
  [3, "Blackbeard", "Marshall D. Teach"],
  [3, "Fake Luffy", "Demaro Black"],
  [4, "Eneru", "Enel"],
  [4, "Nerona Imu", "Imu"],
  [4, "Saint Rosward Charlos", "Saint Charlos"],
  [5, "Professor Clover", "Clou D. Clover"],
  [5, "Kamaya", "Tsumonsieur Kamaya"],
  [5, "Emeth", "Emet"],
  [6, "Gold Roger", "Gol D. Roger"],
  [6, "Coby", "Koby"],
  [6, "Zolo", "Roronoa Zoro"],
] as const) {
  assert.equal(checkGuess(run[index], alias)?.name, expected, `${alias} -> ${expected}`);
}

// Scope boundary checks.
for (const [index, outOfScope] of [
  [0, "Jinbe"],
  [1, "Kokoro"],
  [1, "Roronoa Zoro"],
  [2, "Ibusu"],
  [4, "Roronoa Zoro"],
  [6, "Helmeppo"],
  [6, "Morgan"],
  [6, "Dracule Mihawk"],
] as const) {
  assert.equal(checkGuess(run[index], outOfScope), null, `${outOfScope} should be outside scope on ${run[index].id}`);
}

// Historical lock checks for Dec 6 and Dec 7.
const dec06 = createHash("sha256").update(JSON.stringify(getDailyRun("2026-12-06"))).digest("hex");
assert.equal(dec06, "900dda2bb98a072e2db62abc5871055399c429f505c9b471b2019dc63edbf724");
const dec07 = createHash("sha256").update(JSON.stringify(getDailyRun("2026-12-07"))).digest("hex");
assert.equal(dec07, "0fe8ac0c46e2f38f6852475349ca63bc36c6926d2fc1a0cef56095049ff21aec");

console.log("December 8 Daily Voyage roster, tier scaling, Luffillion, and historical isolation checks passed.");
