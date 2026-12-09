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
assert.equal(run[4].prompt, "Name a character who has the Will of D.");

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
    "Gedatsu's Accidental Blue-Sea Life",
    "Fuza",
    "Stefan",
    "Laskey",
    "Davy D. Eris",
    "Okome",
    "Meadows",
  ],
);

// Independent roster checks across all 7 December 9 questions.
const rosters = [
  "Romance Dawn Arc;Orange Town Arc;Syrup Village Arc;Baratie Arc;Arlong Park Arc;Loguetown Arc;Reverse Mountain Arc;Whisky Peak Arc;Little Garden Arc;Drum Island Arc;Alabasta Arc;Jaya Arc;Skypiea Arc;Long Ring Long Land Arc;Water 7 Arc;Enies Lobby Arc;Post-Enies Lobby Arc;Thriller Bark Arc;Sabaody Archipelago Arc;Amazon Lily Arc;Impel Down Arc;Marineford Arc;Post-War Arc;Return to Sabaody Arc;Fish-Man Island Arc;Punk Hazard Arc;Dressrosa Arc;Zou Arc;Whole Cake Island Arc;Levely Arc;Wano Country Arc;Egghead Arc;Elbaph Arc;G-8 Arc;Warship Island Arc;Post-Alabasta Arc;Goat Island Arc;Ruluka Island Arc;Ocean's Dream Arc;Foxy's Return Arc;Ice Hunter Arc;Spa Island Arc;Little East Blue Arc;Z's Ambition Arc;Caesar Retrieval Arc;Silver Mine Arc;Marine Rookie Arc;Cidre Guild Arc;Uta's Past Arc;Enel's Great Space Operations;CP9's Independent Report;Buggy's Crew Adventure Chronicles;Diary of Koby-Meppo;Jango's Dance Paradise;Hatchan's Sea-Floor Stroll;Wapol's Omnivorous Hurrah;Ace's Great Blackbeard Search;Miss Goldenweek's Operation: Meet Baroque Works;Straw Hat's Separation Serial;From the Decks of the World;Caribou's Kehihihihi in the New World;Solo Journey of Jinbe, Knight of the Sea;From the Decks of the World: The 500,000,000 Man Arc;Stories of the Self-Proclaimed Straw Hat Grand Fleet;\"Gang\" Bege's Oh My Family;Germa 66's Ahh... An Emotionless Excursion;Oni Child Yamato's Golden Harvest Surrogate Pilgrimage;Gedatsu's Accidental Blue-Sea Life",
  "Monkey D. Luffy;Roronoa Zoro;Nami;Usopp;Sanji;Tony Tony Chopper;Nico Robin;Franky;Nefertari Vivi;Karoo;Portgas D. Ace;Bentham;Johnny;Yosaku;Crocus;Kaku;Iceburg;Kokoro;Chimney;Gonbe;Enel;Gan Fall;Pierre;Conis;Wapol;Mr. 9;Igaram;Mont Blanc Cricket;Masira;Shoujou;South Bird;Shura;Hotori;Kotori;Su;Octopus Balloon;News Coo;Klabautermann;Fuza",
  "Tony Tony Chopper;Karoo;Laboon;Zunesha;Chouchou;Richie;Momoo;Hattori;Megalo;Pappag;Surume;Stronger;Pierre;Salome;Ucy;Gonbe;Lord of the Coast;Matsuge;Scissors;Banchi;Mr. 13;Miss Friday;Robson;Su;Nola;Kashigami;Holy;Fuza;Shelly;Monda;Yokozuna;Sodom;Gomorrah;Tyrannosaurus;Motobaro;Bacura;Sphinx;Basilisk;Hoe;Ankoro;Monster;Camel;Farul;Randolph;Noble Croc;Komachiyo;Hihimaru;Onimaru;Mountain God;Iscat;Stomp;Ivan X;Cowboy;Bourbon Jr.;Kentauros;Hikoichi;Chuchun;Agyo;Wany;Chuji;Buhihomaru;Nora Gitsune;Taroimo;Batchee;Kotatsu;Muginn;Piper;Biblo;Hilmgard;Sabagashira I;Birdy;Mottled;Stefan",
  "Sanji;Rob Lucci;Borsalino;Sakazuki;Crocodile;Monkey D. Luffy;Roronoa Zoro;Franky;Brook;Tony Tony Chopper;Kuzan;Monkey D. Garp;Kaku;Blueno;Jabra;Capone Bege;Sabo;Kuro;Gild Tesoro;Donquixote Doflamingo;Iceburg;Saint Jaygarcia Saturn;Saint Topman Warcury;Saint Marcus Mars;Saint Shepherd Ju Peter;Saint Figarland Garling;Spandam;Hattori;Guernica;Hina;Helmeppo;Jango;Fullbody;Bogard;Momonga;Onigumo;Vito;Caesar Clown;Pedro;Charlotte Mont-d'Or;Tamago;Pekoms;Morgans;Vergo;Senor Pink;Vinsmoke Judge;Vinsmoke Ichiji;Vinsmoke Niji;Vinsmoke Yonji;Absalom;Zephyr;Igaram;Leo;Wicca;Spandine;Nero;Corgi;Maha;Joseph;Doberman;Strawberry;Yamakaji;Dalmatian;Stainless;Tokikake;Brannew;Tensei;Du Feld;Giberson;Merry;Hippo Gentleman;Disco;Sterry;Outlook III;Ham Burger;Tanaka;Count Butler;Mihar;Laskey",
  "Monkey D. Luffy;Gol D. Roger;Portgas D. Ace;Marshall D. Teach;Trafalgar D. Water Law;Monkey D. Garp;Monkey D. Dragon;Rocks D. Xebec;Jaguar D. Saul;Nefertari D. Vivi;Portgas D. Rouge;Nefertari D. Lili;Nefertari D. Cobra;Clou D. Clover;Trafalgar D. Water Lami;Davy D. Jones;Davy D. Eris",
  "Roronoa Zoro;Silvers Rayleigh;Benn Beckman;Killer;King;Charlotte Katakuri;Marco;Shiryu;Bepo;Jinbe;Jango;Mohji;Gin;Aladine;Sarquiss;Shakuyaku;Boa Sandersonia;Boa Marigold;Boo;Gambia;Vito;Suleiman;Blue Gilly;Porche;Masked Deuce;Dr. Indigo;Columbus;Bomba;Rampo;Faust;Coribou;Gyogyo;Chess;Zepo;Porchemy;Manjaro;Byrnndi Pojio;Jiro;Vigor;Corto;Ian;Needless;Okome",
  "Monkey D. Luffy;Sabo;Bartolomeo;Rebecca;Cavendish;Jesus Burgess;Diamante;Bellamy;Don Chinjao;Sai;Hajrudin;Ideo;Orlumbus;Boo;Blue Gilly;Suleiman;Elizabello II;Dagama;Abdullah;Jeet;Hack;Riku Doldo III;Maynard;Gambia;Ucy;Tank Lepanto;Kelly Funk;Bobby Funk;Jean Ango;Spartan;Acilia;Rolling Logan;Damask;Mummy;Agyo;Meadows",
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
  [0, "Twin Capes", "Reverse Mountain Arc"],
  [0, "Shells Town", "Romance Dawn Arc"],
  [0, "Whole Cake", "Whole Cake Island Arc"],
  [0, "Long Ring", "Long Ring Long Land Arc"],
  [0, "Reverie", "Levely Arc"],
  [0, "Mariejois Arc", "Levely Arc"],
  [0, "Navarone", "G-8 Arc"],
  [0, "Elbaf", "Elbaph Arc"],
  [0, "Gedatsu's Cover Story", "Gedatsu's Accidental Blue-Sea Life"],
  [1, "Klabauterman", "Klabautermann"],
  [1, "Klauberbatterman", "Klabautermann"],
  [1, "Going Merry", "Klabautermann"],
  [1, "Bon Clay", "Bentham"],
  [1, "Cricket", "Mont Blanc Cricket"],
  [2, "Carue", "Karoo"],
  [2, "Kraken", "Surume"],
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
  [3, "Garling", "Saint Figarland Garling"],
  [3, "Butler Merry", "Merry"],
  [3, "Mr. Tanaka", "Tanaka"],
  [4, "Blackbeard", "Marshall D. Teach"],
  [4, "Davy D. Xebec", "Rocks D. Xebec"],
  [4, "Hagwar D. Saul", "Jaguar D. Saul"],
  [4, "Professor Clover", "Clou D. Clover"],
  [4, "Claiomh D. Clover", "Clou D. Clover"],
  [4, "Vivi", "Nefertari D. Vivi"],
  [4, "Queen Lily", "Nefertari D. Lili"],
  [4, "Marshall Eris", "Davy D. Eris"],
  [5, "Kamazo", "Killer"],
  [5, "Alber", "King"],
  [5, "Polo Marco", "Marco"],
  [5, "Shakky", "Shakuyaku"],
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

// Strict negative regression checks: previously polluted / out-of-scope entries must be rejected.
for (const [index, outOfScope] of [
  // Q1: standalone films, novels, gag spin-offs, sagas, and invented flashback labels
  [0, "Strong World"],
  [0, "Film: Red"],
  [0, "One Piece novel A"],
  [0, "One Piece novel Heroines"],
  [0, "One Piece in Love"],
  [0, "Cross Epoch"],
  [0, "One Piece x Kyoto"],
  [0, "East Blue Saga"],
  [0, "Sanji and Zeff Flashback"],
  // Q2: post-Enies Lobby Straw Hats, shore bystanders, and non-boarding villains
  [1, "Brook"],
  [1, "Jinbe"],
  [1, "Rob Lucci"],
  [1, "Paulie"],
  [1, "Mozu"],
  [1, "Kiwi"],
  [1, "Chess"],
  [1, "Kuromarimo"],
  [1, "Foxy"],
  [1, "Porche"],
  [1, "Hamburg"],
  [1, "Holy"],
  [1, "Tyrannosaurus"],
  [1, "Genzo"],
  [1, "Nojiko"],
  [1, "El Drago"],
  [1, "Baron Omatsuri"],
  // Q3: humans, Minks, Fish-Men, Zoan objects, homies, zombies, lab dragons, and generic species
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
  [2, "Unicorn"],
  [2, "Noko"],
  [2, "Kibagaeru"],
  [2, "Koshi Falcon"],
  [2, "Dragon Number Thirteen"],
  [2, "Small Dragon"],
  [2, "Triceratops"],
  [2, "Killer Whale"],
  // Q4: characters who have never worn a tailored suit
  [3, "Jinbe"],
  [3, "Nami"],
  [3, "Usopp"],
  [3, "Nico Robin"],
  [3, "Neptune"],
  [3, "Fukaboshi"],
  [3, "Arlong"],
  [3, "Hatchan"],
  [3, "Pappag"],
  [3, "Hannyabal"],
  [3, "Saldeath"],
  [3, "Zambai"],
  [3, "Dalton"],
  [3, "Koza"],
  [3, "Dracule Mihawk"],
  [3, "Silvers Rayleigh"],
  [3, "Monkey D. Dragon"],
  [3, "Marshall D. Teach"],
  [3, "Portgas D. Ace"],
  [3, "Charlotte Katakuri"],
  [3, "Queen"],
  [3, "Bartolomeo"],
  [3, "Cavendish"],
  [3, "Smoker"],
  [3, "Tashigi"],
  [3, "T-Bone"],
  [3, "Zeff"],
  [3, "Wanze"],
  [3, "Trebol"],
  [3, "Lao G"],
  // Q5: non-D characters & acronyms
  [4, "Sabo"],
  [4, "Buggy"],
  [4, "X Drake"],
  [4, "D. D. Tee"],
  [4, "Nefertari D. Titi"],
  // Q6: captains, lower officers, and crewmates who are NOT their ship's first mate
  [5, "Sanji"],
  [5, "Scopper Gaban"],
  [5, "Queen"],
  [5, "Nami"],
  [5, "Brook"],
  [5, "Edward Newgate"],
  [5, "Dracule Mihawk"],
  [5, "Crocodile"],
  [5, "Jesus Burgess"],
  [5, "Laffitte"],
  [5, "Charlotte Perospero"],
  [5, "Streusen"],
  [5, "Pekoms"],
  [5, "Cabaji"],
  [5, "Richie"],
  [5, "Galdino"],
  [5, "Daz Bonez"],
  [5, "Vergo"],
  [5, "Trebol"],
  [5, "Gotti"],
  [5, "Empress Tritoma"],
  [5, "Sai"],
  [5, "Stansen"],
  [5, "Kuroobi"],
  [5, "Hatchan"],
  [5, "Hamburg"],
  [5, "Alvida"],
  [5, "Masira"],
  [5, "Shoujou"],
  [5, "Heat"],
  [5, "Wire"],
  [5, "Pearl"],
  [5, "Ninjin"],
  // Q7: non-tournament observers, withdrawn Donquixote officers, and moat hazards
  [6, "Gatz"],
  [6, "Kyros"],
  [6, "Roronoa Zoro"],
  [6, "Donquixote Doflamingo"],
  [6, "Senor Pink"],
  [6, "Lao G"],
  [6, "Dellinger"],
  [6, "Machvise"],
  [6, "Fighting Fish"],
  [6, "Gardoa"],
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
