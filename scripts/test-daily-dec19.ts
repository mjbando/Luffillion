import assert from "node:assert/strict";
import { checkGuess, getDailyRun, getQuestionById, normalize } from "../src/lib/daily";
import { DAILY_SCHEDULE } from "../src/data/dailySchedule";
import { QUESTION_BANK, ORIGINAL_QUESTIONS } from "../src/data/questions";
import { TIER_CONFIG, type Tier } from "../src/data/tiers";

const day = "2026-12-19";
const run = getDailyRun(day);
assert.equal(run.length, 7);
assert.deepEqual(run.map((q) => q.id), DAILY_SCHEDULE[day]);
assert.equal(new Set(run.map((q) => q.id)).size, 7);
assert.equal(new Set(run.map((q) => q.prompt)).size, 7);
assert.equal(run[4].id, "daily-dec19-06");
assert.equal(run[4].prompt, "Name a Marine with a bounty.");
assert.equal(run[5].id, "daily-dec19-05");
assert.equal(run[5].prompt, "Name someone whose shadow Gecko Moria stole.");
assert.equal(checkGuess(run[4], "T Bone")?.points, 100);
assert.equal(checkGuess(run[5], "Lola")?.points, 100);
// Protect the intended top answer for every scheduled question, not just its score.
for (const [i, answer] of ["Helmsman", "Red Force", "Alvida", "Nikyu Nikyu no Mi", "T-Bone", "Charlotte Lola", "Bentham"].entries()) {
  assert.equal(run[i].tiers.luffillion[0].split("|")[0], answer);
  assert.equal(checkGuess(run[i], answer)?.points, 100);
}
for (const [i, q] of run.entries()) {
  assert.equal(QUESTION_BANK.filter((entry) => entry.id === q.id).length, 1);
  assert.equal(getQuestionById(q.id, day), q);
  assert.ok(!ORIGINAL_QUESTIONS.some((entry) => entry.id === q.id), "Daily snapshots must not enter Ranked/random pools");
  assert.equal(q.tiers.luffillion.length, 1);
  const keys = new Map<string, string>();
  for (const [tier, entries] of Object.entries(q.tiers)) {
    for (const raw of entries) {
      const [name, ...aliases] = raw.split("|");
      for (const key of [name, ...aliases].map(normalize)) {
        assert.ok(!keys.has(key) || keys.get(key) === name, `${q.id}: collision ${key}`);
        keys.set(key, name);
        const result = checkGuess(q, key);
        assert.equal(result?.name, name, `${q.id}: ${key} resolves to wrong answer`);
        assert.equal(result?.tier, tier, `${q.id}: ${key} resolves to wrong tier`);
        assert.equal(result?.points, TIER_CONFIG[tier as Tier].points);
      }
    }
  }
  assert.equal(checkGuess(q, q.tiers.luffillion[0].split("|")[0])?.points, 100, `Q${i + 1}`);
}
const prior = new Set<string>();
for (let d = new Date("2026-11-23T12:00:00Z"); d < new Date(`${day}T12:00:00Z`); d.setUTCDate(d.getUTCDate() + 1)) {
  for (const q of getDailyRun(d.toISOString().slice(0, 10))) {
    prior.add(normalize(q.prompt));
    assert.ok(!run.some((fresh) => fresh.id === q.id));
  }
}
for (const q of run) assert.ok(!prior.has(normalize(q.prompt)), `repeated prompt: ${q.prompt}`);
for (const [otherDay, ids] of Object.entries(DAILY_SCHEDULE)) {
  if (otherDay !== day) for (const id of ids) assert.ok(!run.some((q) => q.id === id), `${otherDay}: unexpected reuse`);
}
// Each question has several recognizable, lower-tier answers, plus an attainable 100-point answer.
for (const [i, answers] of [
  [0, ["captain", "chef", "navigator", "doctor", "sniper", "musician", "shipwright", "archaeologist", "swordsman", "helmsman"]],
  [1, ["Sunny", "Merry", "Moby Dick", "Red Force", "Queen Mama Chanter", "Saber of Xebec", "Big Top", "Big Top Blaster"]],
  [2, ["Buggy", "Arlong", "Krieg", "Kuro", "Alvida"]],
  [3, ["Op Op Fruit", "Dark Dark Fruit", "String String Fruit", "Sand Sand Fruit", "Love Love Fruit", "Tremor Tremor Fruit", "Chop Chop Fruit", "Shadow Shadow Fruit", "Paw Paw Fruit"]],
  [4, ["Garp", "Koby", "Sakazuki", "Kizaru", "Smoker", "Tashigi", "Fujitora", "Green Bull", "Sengoku", "Tsuru", "Helmeppo", "Hina", "X Drake", "Prince Grus", "Kujaku", "Hibari", "Sentomaru", "T Bone"]],
  [5, ["Luffy", "Zoro", "Sanji", "Brook", "Lola", "Risky Brothers", "Spoil"]],
  [6, ["Buggy", "Franky", "Usopp", "Crocodile", "Smoker", "Robin", "Vivi", "Hancock", "Sanji", "Zoro", "Jinbe", "Hachi", "Mr 3", "Perona", "Caesar", "Duval", "Carrot", "Wyper", "Caribou", "Bon Clay"]],
] as const) for (const answer of answers) assert.ok(checkGuess(run[i], answer), `Q${i + 1}: missing ${answer}`);
// Independent audit checklist. Chapters 477 and 483 identify Robin, Goo, Asahija and Margarita as
// shadow victims; Egana is Margarita's employer, not shown losing his shadow.
// Cross Guild's rank-based Marine bounties include the named active officers below;
// a missing personal wanted poster does not make an otherwise serving Marine invalid.
// Enies Lobby / Egghead / Punk Hazard provide direct fight-then-help examples.
for (const [i, answers] of [
  [0, ["combatant", "fighter", "swordfighter", "sharpshooter", "medic", "surgeon", "carpenter", "steersperson", "pilot"]],
  [1, ["Big Top Bluster", "Sabre of Xebec"]],
  [2, ["Klahadore", "Kuro of a Hundred Plans"]],
  [4, ["Ronse", "Hototogisu", "Nazu Ketagari", "Nay Mingheim", "Sicily", "Akehende", "Catacombo", "Daigin", "Yarisugi", "Kibin", "Gorilla", "Nezumi", "Ratel", "Glove", "Zotto", "Zott", "Burr", "Stalker", "Makko", "Candre", "Tensei", "Kurouma", "Mashikaku", "Shine", "Asahija", "Ukkari", "Pike", "Bomba", "Bakezo", "Jero", "Gal"]],
  [5, ["Robin", "Nico Robin", "Asahija", "Goo", "Captain Goo", "Margarita"]],
  [6, ["Luffy", "Chopper", "Kuma", "Bartholomew Kuma", "Law", "Torao", "Tashigi", "Fujitora", "Sentomaru", "Dorry", "Kinemon", "Igaram", "Mr 8", "Paulie", "Kaku", "Rob Lucci", "Aokiji", "Boa Sandersonia", "Boa Marigold", "Karoo", "Carue", "Tilestone", "Peepley Lulu", "Zambai", "Tamagon", "Kiev", "Schollzo", "Kop", "Dago", "Footbianco", "Brownbeard", "Neptune", "S Snake", "Marguerite"]],
] as const) for (const answer of answers) assert.ok(checkGuess(run[i], answer), `Q${i + 1}: missing audited answer ${answer}`);
// Follow-up audit: check names and common aliases independently of the data lists.
// Shared watch: SBS vol. 74. Nami maps; Usopp designed the flag, Clima-Tact and fires cannon.
// Dressrosa: chapters 703, 716, 720, 773, 787; Whole Cake: chapters 864, 880, 892.
// Zou: Wanda attacks Nami before helping; Wano: chapters 990, 998, 1004, 1017.
// Elbaph: Gaban, Loki and Gunko clash before aiding Straw Hats; Marineford: Koby buys escape time.
// Involuntary/coerced help still counts under the prompt (e.g. Brulee and tamed Gifters).
for (const [i, answers] of [
  [0, ["gunner", "cannoneer", "cartographer", "mapmaker", "lookout", "night watch", "inventor", "gadget maker", "artist", "painter"]],
  [4, ["Uweshall Notpass"]],
  [6, ["Nami", "Mihawk", "Dracule Mihawk", "Yamato", "Gin", "Cavendish", "Hakuba", "Hajrudin", "Judge", "Ichiji", "Niji", "Yonji", "Zeus", "X Drake", "Diez Drake", "Pudding", "Violet", "Momonosuke", "Rebecca", "Chinjao", "Don Sai", "Leo", "Wanda", "Brulee", "Brûlée", "Koby", "Big Mom", "Gaban", "Ya san", "Loki", "Gunko", "Shuri", "Spartan", "Nola", "Nora", "Master of the Sky", "Babanuki", "Daifugo", "Hamlet", "Scorpionlady"]],
] as const) for (const answer of answers) assert.ok(checkGuess(run[i], answer), `Q${i + 1}: missing follow-up answer ${answer}`);
for (const [a, b] of [["sniper", "gunner"], ["navigator", "cartographer"], ["inventor", "artist"], ["lookout", "navigator"], ["right hand", "swordsman"]]) {
  const first = checkGuess(run[0], a);
  const second = checkGuess(run[0], b);
  assert.ok(first && second, `${a} and ${b} must both be accepted`);
  assert.notEqual(first.name, second.name, `${a} and ${b} are distinct roles`);
}
assert.equal(checkGuess(run[6], "Hakuba")?.name, checkGuess(run[6], "Cavendish")?.name);
assert.notEqual(checkGuess(run[1], "Big Top")?.name, checkGuess(run[1], "Big Top Blaster")?.name, "These are distinct ships");
assert.equal(checkGuess(run[6], "Kin'emon")?.name, checkGuess(run[6], "Kinemon")?.name);

// Do not infer official first-mate status, present-day service from a flashback, or
// an individual fight merely from being near or associated with a fighting group.
// SBS 110 strongly implies Kizaru fed Luffy but does not identify him outright.
for (const [i, answers] of [
  [0, ["Luffy", "Marine", "pirate king", "first mate", "vice captain"]],
  [1, ["Oro Jackson", "Polar Tang", "Baratie", "Whitebeards Ship"]],
  [2, ["Morgan", "Mihawk", "Smoker", "Enel"]],
  [3, ["Gomu Gomu no Mi", "Mera Mera no Mi", "Hana Hana no Mi"]],
  [4, ["Luffy", "Zoro", "Buggy", "Kuzan", "Bell-mere", "Vergo", "Mihawk", "Kadar"]],
  [5, ["Nami", "Chopper", "Oars", "Egana", "Victoria Cindry"]],
  [6, ["Arlong", "Doflamingo", "Akainu", "Enel", "Whitebeard", "Ottoland", "Kabu", "Bomba", "Bobomba", "Kizaru", "Borsalino"]],
] as const) for (const answer of answers) assert.equal(checkGuess(run[i], answer), null, `Q${i + 1}: unexpected ${answer}`);
console.log("December 19: schedule, isolation, earlier prompts, aliases, tiers, and exclusions passed.");
