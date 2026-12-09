import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { checkGuess, getDailyRun, normalize, parseEntries } from "../src/lib/daily";
import { DAILY_SCHEDULE } from "../src/data/dailySchedule";
import { ORIGINAL_QUESTIONS } from "../src/data/questions";
import { RANKED_QUESTIONS } from "../src/lib/ranked-questions";
import { questionHintWithoutAnswers } from "../src/lib/question-hint";
import { TIER_ORDER } from "../src/data/tiers";

const run = getDailyRun("2026-12-09");
const expectedIds = Array.from({ length: 7 }, (_, i) => `daily-dec09-0${i + 1}`);
assert.deepEqual(run.map((q) => q.id), expectedIds);
assert.deepEqual(DAILY_SCHEDULE["2026-12-09"], expectedIds);
assert.equal(run[0].matchAs, "arcs");
for (const q of run.slice(1)) {
  assert.equal(q.matchAs, "characters", `${q.id}: matchAs should be characters`);
}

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
    "Where They Are Now",
    "Fuza",
    "Stefan",
    "Laskey",
    "D. D. Tee",
    "Okome",
    "Gardoa",
  ],
);

// Independent roster checks across all 7 December 9 questions.
const rosters = [
  "Romance Dawn Arc;Orange Town Arc;Syrup Village Arc;Baratie Arc;Arlong Park Arc;Loguetown Arc;Reverse Mountain Arc;Whisky Peak Arc;Little Garden Arc;Drum Island Arc;Alabasta Arc;Jaya Arc;Skypiea Arc;Long Ring Long Land Arc;Water 7 Arc;Enies Lobby Arc;Post-Enies Lobby Arc;Thriller Bark Arc;Sabaody Archipelago Arc;Amazon Lily Arc;Impel Down Arc;Marineford Arc;Post-War Arc;Return to Sabaody Arc;Fish-Man Island Arc;Punk Hazard Arc;Dressrosa Arc;Zou Arc;Whole Cake Island Arc;Levely Arc;Wano Country Arc;Egghead Arc;Elbaph Arc;Pirate Alliance Saga;Four Emperors Saga;ASL Flashback;Flying Fish Riders Arc;Udon Prison Arc;Senor Pink Flashback;One Piece: Romance Dawn Story;One Piece novel Heroines;Bellamy's Arc;Cross Epoch;One Piece in Love;G-8 Arc;Warship Island Arc;Ruluka Island Arc;Ice Hunter Arc;Silver Mine Arc;Marine Rookie Arc;Cidre Guild Arc;Uta's Past Arc;Enel's Great Space Operations;CP9's Independent Report;Gang Bege's Oh My Family;Strong World: Episode 0;Glorious Island;Straw Hat Theater;Barto's Secret Room;One Piece novel A;Where They Are Now",
  "Monkey D. Luffy;Roronoa Zoro;Nami;Usopp;Sanji;Tony Tony Chopper;Nico Robin;Franky;Nefertari Vivi;Karoo;Portgas D. Ace;Bentham;Klabautermann;Johnny;Yosaku;Crocus;Kaku;Iceburg;Mozu;Kiwi;Kokoro;Chimney;Gonbe;Enel;Gan Fall;Pierre;Wyper;Conis;Su;Pagaya;Aisa;Wapol;Chess;Kuromarimo;Mohji;Cabaji;Richie;Mr. 9;Igaram;Masira;Shoujou;Mont Blanc Cricket;South Bird;Shura;Hotori;Kotori;Hattori;Tyrannosaurus;Kung-Fu Dugong;Fuza;Apis;Eric;Tajio;Henzo;Ian;Jonathan;Mekao;Noko;Foxy;Porche;Hamburg;Roba;Ganzo;Gonzo;Holy",
  "Tony Tony Chopper;Karoo;Laboon;Zunesha;Chouchou;Richie;Momoo;Hattori;Megalo;Pappag;Surume;Stronger;Pierre;Salome;Ucy;Gonbe;Lord of the Coast;Matsuge;Scissors;Banchi;Mr. 13;Miss Friday;Robson;Su;Nola;Kashigami;Holy;Fuza;Shelly;Monda;Yokozuna;Sodom;Gomorrah;Tyrannosaurus;Motobaro;Bacura;Sphinx;Basilisk;Hoe;Ankoro;Monster;Camel;Farul;Randolph;Noble Croc;Komachiyo;Hihimaru;Onimaru;Mountain God;Iscat;Muginn;Piper;Biblo;Hilmgard;Krebs;Needle God;Glutbunny;Chuji;Buhihomaru;Nora Gitsune;Taroimo;Batchee;Kotatsu;Agyo;Wany;Aobire;Rabukabura;Tamachibi;Elizabeth;Sabagashira I;Kibagaeru;Koshi Falcon;Buzz;Plessy;Killer Whale;Uhho;Pansy;Hoisassa;Birdy;Mottled;Dirt Boss;Forest Boss;Sea Kitten;Bonbori;Giant Squid;Territorial Sea Slug;Panda Shark;Giant Koi;Wanizame;Small Dragon;Kabuki Octopus;Dragon Number Thirteen;Kestia;Warusagi;Erimaki Runner;Goldfish Princess;Blion;Girash;Carpennya;Slim;Dacson;Stefan",
  "Sanji;Rob Lucci;Borsalino;Sakazuki;Crocodile;Monkey D. Luffy;Roronoa Zoro;Nami;Usopp;Tony Tony Chopper;Nico Robin;Franky;Brook;Jinbe;Kuzan;Monkey D. Garp;Sengoku;Kaku;Kalifa;Blueno;Jabra;Stussy;Capone Bege;Vito;Gotti;Sabo;Donquixote Doflamingo;Trafalgar Law;Kuro;Iceburg;Paulie;Gild Tesoro;Jaygarcia Saturn;Topman Warcury;Marcus Mars;Shepherd Ju Peter;Figarland Garling;Hattori;Guernica;Hina;Fullbody;Jango;Bogard;Momonga;Onigumo;Gangster Gastino;Charlotte Perospero;Charlotte Mont-d'Or;Charlotte Noisette;Charlotte Gala;Charlotte Chiboust;Charlotte Newshi;Pound;Tamago;Pekoms;Streusen;Morgans;Vinsmoke Judge;Vinsmoke Ichiji;Vinsmoke Niji;Vinsmoke Yonji;Donquixote Homing;Vergo;Senor Pink;Who's-Who;Page One;Vista;Magellan;Dr. Hiriluk;Arlong;Leo;Wicca;Inhel;Mihar;Lambor Bukini;Tsumonsieur Kamaya;Neptune;Fukaboshi;Ryuboshi;Manboshi;Minister of the Left;Vander Decken IX;Hatchan;Bentham;Emporio Ivankov;Hannyabal;Saldeath;Zambai;Kiev;Schollzo;Kop;Koza;Erik;Dalton;Elizabello II;Uta;Yasopp;Lucky Roux;Sancrin;Ham Burger;Thalassa Lucas;Ban Dedessinee;Seki;Bekori;Jigra;Wanze;Silver Axe;Don Marlon;Rockstar;Footbianco;Ottoland;Dago;Count Butler;Laffitte;Absalom;Attach;Giberson;Laskey",
  "Monkey D. Luffy;Gol D. Roger;Portgas D. Ace;Marshall D. Teach;Trafalgar D. Water Law;Monkey D. Garp;Monkey D. Dragon;Rocks D. Xebec;Jaguar D. Saul;Nefertari D. Vivi;Portgas D. Rouge;Nefertari D. Lili;Nefertari D. Cobra;Clou D. Clover;Trafalgar D. Water Lami;Davy D. Eris;Davy D. Jones;Nefertari D. Titi;D. D. Tee",
  "Roronoa Zoro;Silvers Rayleigh;Benn Beckman;Killer;King;Charlotte Katakuri;Marco;Shiryu;Jesus Burgess;Laffitte;Bepo;Dracule Mihawk;Crocodile;Edward Newgate;Jinbe;Brook;Jango;Gin;Charlotte Perospero;Mohji;Cabaji;Richie;Galdino;Daz Bonez;Vergo;Trebol;Vito;Aladine;Boa Sandersonia;Boa Marigold;Shakuyaku;Empress Tritoma;Gambia;Boo;Sai;Suleiman;Blue Gilly;Columbus;Bomba;Rampo;Stansen;Sarquiss;Kuroobi;Hatchan;Porche;Coribou;Masked Deuce;Dr. Indigo;Faust;Gyogyo;Heat;Wire;Pekoms;Pearl;Manjaro;Zepo;Needless;Gairam;Byrnndi Pojio;Flip;Packy;Ninjin;Piiman;Tamanegi;Psycho P;Naomi Drunk;Okome",
  "Monkey D. Luffy;Sabo;Bartolomeo;Rebecca;Cavendish;Jesus Burgess;Diamante;Bellamy;Don Chinjao;Sai;Boo;Hajrudin;Ideo;Blue Gilly;Orlumbus;Suleiman;Elizabello II;Dagama;Abdullah;Jeet;Hack;Riku Doldo III;Maynard;Gambia;Ucy;Tank Lepanto;Kelly Funk;Bobby Funk;Jean Ango;Spartan;Acilia;Rolling Logan;Meadows;Damask;Mummy;Agyo;Fighting Fish;Senor Pink;Lao G;Dellinger;Machvise;Gardoa",
];

for (const [i, roster] of rosters.entries()) {
  for (const name of roster.split(";")) {
    assert.ok(checkGuess(run[i], name), `${run[i].id}: missing ${name}`);
  }
}

assert.equal(checkGuess(run[1], "Klabautermann")?.tier, "epic", "Klabautermann should be epic tier");
assert.equal(checkGuess(run[1], "Klauberbatterman")?.name, "Klabautermann", "Klauberbatterman typo alias");

// Alias & disambiguation checks.
for (const [index, alias, expected] of [
  [0, "Alabasta", "Alabasta Arc"],
  [0, "Alabasta Saga", "Alabasta Saga"],
  [0, "Pirate Alliance", "Pirate Alliance Saga"],
  [0, "Yonko Saga", "Four Emperors Saga"],
  [0, "Grey Terminal Arc", "ASL Flashback"],
  [0, "Duval Arc", "Flying Fish Riders Arc"],
  [0, "Whole Cake", "Whole Cake Island Arc"],
  [0, "Long Ring", "Long Ring Long Land Arc"],
  [0, "Reverie", "Levely Arc"],
  [0, "Mariejois Arc", "Levely Arc"],
  [0, "3D2Y", "3D2Y: Overcome Ace's Death!"],
  [0, "Navarone", "G-8 Arc"],
  [0, "Elbaf", "Elbaph Arc"],
  [0, "Chapter 0", "Strong World: Episode 0"],
  [1, "Klabauterman", "Klabautermann"],
  [1, "Klauberbatterman", "Klabautermann"],
  [1, "Going Merry", "Klabautermann"],
  [1, "Merry", "Merry"],
  [1, "Bon Clay", "Bentham"],
  [1, "Condoriano", "Shepherd"],
  [1, "Wiper", "Wyper"],
  [2, "Carue", "Karoo"],
  [2, "Kraken", "Surume"],
  [2, "Neptunian", "Sea King"],
  [2, "Master of the Waters", "Lord of the Coast"],
  [2, "Brutal Bull", "Ucy"],
  [2, "Nora", "Nola"],
  [2, "Warney", "Wany"],
  [2, "Sherry", "Shelly"],
  [2, "Eyelashes", "Matsuge"],
  [2, "Hasami", "Scissors"],
  [2, "Gyukimaru", "Onimaru"],
  [2, "Sandora Catfish", "Sabagashira I"],
  [2, "Stephen", "Stefan"],
  [3, "Admiral Kizaru", "Borsalino"],
  [3, "Klahadore", "Kuro"],
  [3, "Gangster Gastino", "Caesar Clown"],
  [3, "Perospero", "Charlotte Perospero"],
  [3, "Garling", "Saint Figarland Garling"],
  [3, "Polo Marco", "Marco"],
  [3, "Figarland Shanks", "Shanks"],
  [3, "Hiriluk", "Dr. Hiriluk"],
  [3, "King Neptune", "Neptune"],
  [3, "Ivankov", "Emporio Ivankov"],
  [3, "Kyo", "Silver Axe"],
  [4, "Blackbeard", "Marshall D. Teach"],
  [4, "Davy D. Xebec", "Rocks D. Xebec"],
  [4, "Hagwar D. Saul", "Jaguar D. Saul"],
  [4, "Professor Clover", "Clou D. Clover"],
  [4, "Claiomh D. Clover", "Clou D. Clover"],
  [4, "Vivi", "Nefertari D. Vivi"],
  [4, "Queen Lily", "Nefertari D. Lili"],
  [4, "DDT", "D. D. Tee"],
  [5, "Kamazo", "Killer"],
  [5, "Alber", "King"],
  [5, "Polo Marco", "Marco"],
  [5, "Shakky", "Shakuyaku"],
  [5, "Tritoma", "Empress Tritoma"],
  [5, "Sarkies", "Sarquiss"],
  [5, "Fake Zoro", "Manjaro"],
  [6, "Lucy", "Monkey D. Luffy"],
  [6, "Mr. Store", "Jesus Burgess"],
  [6, "Ricky", "Riku Doldo III"],
  [6, "King Riku", "Riku Doldo III"],
  [6, "Capman", "Maynard"],
  [6, "Hakuba", "Cavendish"],
  [6, "Fighting Bull", "Ucy"],
  [6, "Brutal Bull", "Ucy"],
  [6, "Jeet & Abdullah", "Abdullah"],
  [6, "Fighting Lion", "Agyo"],
] as const) {
  assert.equal(checkGuess(run[index], alias)?.name, expected, `Q${index + 1} ${alias} -> ${expected}`);
}

// Scope boundary checks:
// - Q2 excludes Straw Hats who joined after Enies Lobby (Brook, Jinbe)
// - Q3 strictly excludes Zoan humans (Kaido, Lucci, Pell, Marco, Morgans), Minks (Bepo, Carrot, Pedro, Pekoms),
//   Fish-Men/Merfolk (Jinbe, Arlong, Camie, Wadatsumi), Zoan-infused objects (Lassoo, Funkfreed, Smiley, Bunbuku),
//   non-animal homies (Zeus, Kingbaum), and stitched zombies (Cerberus, Kumashi)
// - Q5 excludes non-D characters & fan-memes (Sabo, Buggy, X Drake)
// - Q6 excludes non-No.2 crewmates (Sanji, Scopper Gaban, Queen, Nami)
// - Q7 excludes non-tournament observers/announcers/past gladiators (Gatz, Kyros, Roronoa Zoro, Doflamingo)
for (const [index, outOfScope] of [
  [1, "Brook"],
  [1, "Jinbe"],
  [2, "Kaido"],
  [2, "Rob Lucci"],
  [2, "Marco"],
  [2, "Pell"],
  [2, "Morgans"],
  [2, "Bepo"],
  [2, "Carrot"],
  [2, "Pedro"],
  [2, "Pekoms"],
  [2, "Jinbe"],
  [2, "Arlong"],
  [2, "Camie"],
  [2, "Wadatsumi"],
  [2, "Lassoo"],
  [2, "Funkfreed"],
  [2, "Smiley"],
  [2, "Bunbuku"],
  [2, "Zeus"],
  [2, "Kingbaum"],
  [2, "Cerberus"],
  [2, "Kumashi"],
  [4, "Sabo"],
  [4, "Buggy"],
  [4, "X Drake"],
  [5, "Sanji"],
  [5, "Scopper Gaban"],
  [5, "Queen"],
  [5, "Nami"],
  [6, "Gatz"],
  [6, "Kyros"],
  [6, "Roronoa Zoro"],
  [6, "Donquixote Doflamingo"],
] as const) {
  assert.equal(checkGuess(run[index], outOfScope), null, `${outOfScope} should be outside scope on ${run[index].id}`);
}

// Historical lock checks for Dec 6, Dec 7, and Dec 8.
const dec06 = createHash("sha256").update(JSON.stringify(getDailyRun("2026-12-06"))).digest("hex");
assert.equal(dec06, "900dda2bb98a072e2db62abc5871055399c429f505c9b471b2019dc63edbf724");
const dec07 = createHash("sha256").update(JSON.stringify(getDailyRun("2026-12-07"))).digest("hex");
assert.equal(dec07, "0fe8ac0c46e2f38f6852475349ca63bc36c6926d2fc1a0cef56095049ff21aec");
const dec08 = createHash("sha256").update(JSON.stringify(getDailyRun("2026-12-08"))).digest("hex");
assert.equal(dec08, "8baa7d832fedbe70632f715084989102ce0fd8c1faf6696c956e835c6c95fe23");

console.log("December 9 Daily Voyage roster, tier scaling, Luffillion, scope boundaries, and historical isolation checks passed.");
