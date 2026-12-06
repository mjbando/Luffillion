import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { checkGuess, getDailyRun, normalize, parseEntries } from "../src/lib/daily";
import { TIER_ORDER } from "../src/data/tiers";

const run = getDailyRun("2026-12-06");
assert.equal(run.length, 7);
assert.deepEqual(run.map((q) => q.id), Array.from({ length: 7 }, (_, i) => `daily-dec06-0${i + 1}`));
for (const question of run) {
  for (const tier of TIER_ORDER) assert.ok(question.tiers[tier].length, `${question.id}: empty ${tier}`);
  const keys = new Map<string, string>();
  for (const entry of parseEntries(question)) {
    for (const alias of entry.rawParts) {
      const key = normalize(alias);
      const previous = keys.get(key);
      assert.ok(!previous || previous === entry.name, `${question.id}: ${alias} collides with ${previous}`);
      keys.set(key, entry.name);
      assert.equal(checkGuess(question, alias)?.name, entry.name, `${question.id}: ${alias} resolves incorrectly`);
      assert.equal(checkGuess(question, alias)?.tier, entry.tier);
    }
  }
}
for (const [index, guess, expected, tier] of [
  [0, "Kasagon", "Kasagoba", "epic"],
  [0, "Harisenbon", "Jean Noueilles", "epic"],
  [0, "Kraken", "Surume", "rare"],
  [0, "Sea Lion", "Sea Lion", "epic"],
  [1, "Dock One", "Dock 1", "uncommon"],
  [2, "Meteor Volcano", "Ryusei Kazan", "epic"],
  [2, "Sixteen Holy Bullets: God Thread", "God Thread", "rare"],
  [2, "Maser Ho", "Maser Cannon", "epic"],
  [3, "Gab", "Howling Gab", "luffillion"],
  [3, "Howling Gabu", "Howling Gab", "luffillion"],
  [0, "Koala", "Koala", "epic"],
  [2, "Mosa Mosa Dance", "Mosa Mosa Dance", "epic"],
  [2, "Rapid Growing Demolish", "Mosa Mosa Kuzushi", "epic"],
  [2, "Spiky Shadow Lizard", "Tsuno-Tokage", "epic"],
  [4, "Game Azuki", "Azuki (Non-Canon)", "epic"],
  [4, "Aunt Mari", "Mari (Non-Canon)", "epic"],
  [4, "Auntie Monday", "Monday (Non-Canon)", "epic"],
  [4, "Film Z Marin", "Marin (Film Z)", "epic"],
  [4, "Great Ground Maya", "Maya (Video Game)", "epic"],
  [5, "Ahho Desunen IX", "Ahho Desunen IX", "epic"],
  [5, "Polo Gram", "Polo Gram", "epic"],
  [4, "S-Snake", "SSnake", "epic"],
  [4, "Cornstarch", "Charlotte Cornstarch", "epic"],
  [4, "Vinsmoke Sora", "Vinsmoke Sora", "epic"],
  [4, "Mermaid Sora", "Sora", "epic"],
  [5, "Corazon", "Donquixote Rosinante", "common"],
  [5, "Zurako", "Ahho Zurako", "luffillion"],
  [6, "Barbel", "Barbel", "luffillion"],
  [6, "Zeus", "Zeus", "epic"],
] as const) {
  const answer = checkGuess(run[index], guess);
  assert.equal(answer?.name, expected);
  assert.equal(answer?.tier, tier);
}
// Every item in the user's Ryugu / New Fish-Man Pirates list is playable.
const ryuguChecklist = readFileSync(new URL("./fixtures/dec06-ryugu-user-list.txt", import.meta.url), "utf8")
  .trim().split(/\r?\n/);
for (const guess of ryuguChecklist) {
  assert.ok(checkGuess(run[0], guess), `Ryugu checklist guess not accepted: ${guess}`);
}
for (const [guess, expected] of [
  ["Poseidon", "Shirahoshi"], ["Mermaid Princess", "Shirahoshi"],
  ["Ancient Poseidon", "Ancient Poseidon"], ["Mermaid Princess (Ancient Poseidon)", "Ancient Poseidon"],
  ["Jimbei", "Jinbe"], ["Madam Shyarly", "Shyarly"], ["Royal Guards", "Neptune Army"],
  ["Vander Decken", "Vander Decken IX"], ["Hachi", "Hatchan"],
  ["Charlotte Praline", "Charlotte Praline"], ["Praline", "Charlotte Praline"],
] as const) {
  assert.equal(checkGuess(run[0], guess)?.name, expected, `Ryugu identity for ${guess}`);
}
assert.notEqual(checkGuess(run[0], "Poseidon")?.name, checkGuess(run[0], "Ancient Poseidon")?.name);
assert.notEqual(checkGuess(run[0], "Ammo Knights")?.name, checkGuess(run[0], "Royal Guards")?.name);
assert.notEqual(checkGuess(run[0], "Gyro")?.name, checkGuess(run[0], "Gyaro")?.name);

// A working candidate checklist, not a verbatim transcript or independent fact check.
const techniqueChecklist = readFileSync(new URL("./fixtures/dec06-villain-technique-candidates.txt", import.meta.url), "utf8")
  .split(/\r?\n/).filter((line) => line && !line.startsWith("#"));
for (const line of techniqueChecklist) {
  for (const guess of line.split("|")) {
    assert.ok(checkGuess(run[2], guess), `technique candidate not accepted: ${guess}`);
  }
}
for (const aliases of [
  ["Bara Bara Ho", "Chop-Chop Cannon", "Chop-Chop Harpoon"],
  ["Chi o Hau Bara Bara Ho", "Ground Hugging Chop-Chop Cannon"],
  ["Nose Fancy Cannon", "Nez-Palm Cannon"],
  ["Noro Noro Beam", "Slow-Slow Beam"],
  ["Rokushiki", "Six Powers"], ["Rokuogan", "Six King Gun"],
  ["Shishi: Senjindani", "Lion: Scattering Valley"], ["Zanpa", "Zampa", "Slicing Wave"],
  ["Sables", "Sabres"], ["Raitei", "Thunderbolt"], ["Yata no Kagami", "Sacred Mirror"],
  ["Yasakani no Magatama", "Sacred Jewel"], ["Kage Kakumei", "Shadow Revolution"],
  ["Tohu wa-Bohu", "Shield of Emptiness: Tohu va-Vohu"],
  ["Boro Breath", "Bolo Breath"], ["Flame Bagua", "Shoryu Kaen Hakke"],
  ["Daiitoku Raimei Hakke", "Death Destroyer Thunder Bagua"],
  ["Chikara Mochi", "Power Mochi"], ["Muso Donuts", "Peerless Donuts"],
  ["Mimitabu Cracker", "Earlobe Crackers"], ["Kaku Mochi", "Edged Mochi"],
] as const) {
  const first = checkGuess(run[2], aliases[0]);
  assert.ok(first, aliases[0]);
  for (const alias of aliases) {
    const result = checkGuess(run[2], alias);
    assert.equal(result?.name, first.name, `${alias} must resolve to the same scoring answer`);
    assert.equal(result?.tier, first.tier);
  }
}
for (const [first, second] of [
  ["Buggy Ball", "Special Muggy Ball"], ["Bara Bara Ho", "Chi o Hau Bara Bara Ho"],
  ["Kaen Daiko", "Flame Bagua"], ["Kaku Mochi", "Muso Donuts"],
] as const) {
  assert.ok(checkGuess(run[2], first));
  assert.ok(checkGuess(run[2], second));
  assert.notEqual(checkGuess(run[2], first)?.name, checkGuess(run[2], second)?.name);
}
assert.equal(checkGuess(run[2], "Dragon Damnation"), null, "Zoro's move is not Kaido's");

// Reconstructed working checklist from the submitted names, including spellings.
// Collective descriptions and items with an unverified or contradictory identity
// are recorded separately below rather than being scored as female individuals.
const excludedChecklistItems = new Set([
  "Medaka Mermaid Quintuplets", "Infirmières de Barbe Blanche", // groups
  "Cornelia", "Han", "Hocha", // sources describe these characters as male
  "Mom", // too ambiguous to identify confidently
]);
const checklist = readFileSync(new URL("./fixtures/dec06-female-user-list.txt", import.meta.url), "utf8")
  .trim().split(/\r?\n/);
for (const guess of checklist) {
  if (!excludedChecklistItems.has(guess)) {
    assert.ok(checkGuess(run[4], guess), `female checklist guess not accepted: ${guess}`);
  }
}
for (const [guess, expected] of [
  ["Kiku", "Kikunojo"], ["Kiku (Kuja)", "Kiku (Kuja)"],
  ["Tsuru", "Tsuru"], ["O-Tsuru", "Tsurujo"],
  ["Lola", "Charlotte Lola"], ["Lola (Zombie)", "Lola (Zombie)"],
  ["Cindry", "Victoria Cindry"], ["Victoria Cindry (Zombie)", "Victoria Cindry (Zombie)"],
  ["Ann", "Ann"], ["Anne", "Anne"],
  ["Eliza", "Eliza"], ["Eliza (Marine)", "Eliza (Marine)"],
  ["Homey", "Homey"], ["Houmy", "Houmy"],
  ["Daisy (Film)", "Daisy (Film)"], ["Dahlia (Non-Canon)", "Dahlia (Non-Canon)"],
  ["Charlotte Mucre", "Myukuru"], ["Charlotte Gaufrette", "Charlotte Wafers"],
  ["Charlotte Corn Starch", "Charlotte Cornstarch"], ["Saint Manmeyer Gunko", "Gunko"],
  ["Auntie", "Aunt"], ["Baccarat", "Baccarat"],
] as const) {
  assert.equal(checkGuess(run[4], guess)?.name, expected, `female identity for ${guess}`);
}
for (const guess of excludedChecklistItems) assert.equal(checkGuess(run[4], guess), null, guess);
// Historical fixtures retain the original requests; excluded items are tested below.
for (const [index, fixture] of [
  [1, "dec06-places-user-list.txt"],
  [3, "dec06-red-hair-user-list.txt"],
  [6, "dec06-rocks-user-list.txt"],
] as const) {
  const guesses = readFileSync(new URL(`./fixtures/${fixture}`, import.meta.url), "utf8").trim().split(/\r?\n/);
  for (const guess of guesses) {
    // Big Eater is Captain John's attack, not a Rocks crew member or companion.
    if (index === 6 && guess === "Big Eater") continue;
    if (index === 1 && ["Galley-La Company", "Aqua Laguna", "Tarai Current", "Waterfall Ring"].includes(guess)) continue;
    assert.ok(checkGuess(run[index], guess), `${fixture}: ${guess} not accepted`);
  }
}
for (const [index, aliases] of [
  [1, ["Water 7", "Water Seven", "Capital of Water"]],
  [1, ["Blue Station", "Water 7 Station"]],
  [1, ["Day Station", "Enies Lobby Station"]],
  [1, ["Belly Cashing", "Cashing"]],
  [1, ["Tower of Law", "Tower of Justice"]],
  [3, ["Howling Gab", "Gab"]],
  [6, ["Ochoku", "Wang Zhi"]], [6, ["Silver Axe", "Kyo"]],
  [6, ["Barbel", "Barbell"]], [6, ["Whitebeard", "Edward Newgate"]],
  [6, ["Big Mom", "Charlotte Linlin"]], [6, ["Kaido", "Kaidou"]],
  [6, ["Buckingham Stussy", "Miss Buckin"]], [6, ["Gloriosa", "Grandma Nyon"]],
] as const) {
  const first = checkGuess(run[index], aliases[0]);
  assert.ok(first, aliases[0]);
  for (const alias of aliases) assert.equal(checkGuess(run[index], alias)?.name, first.name, alias);
}
assert.ok(!run[0].prompt.toLowerCase().includes("group"));
assert.ok(!/group|natural phenomenon/i.test(run[1].prompt));
for (const guess of ["Galley-La Company", "Aqua Laguna", "Tarai Current", "Waterfall Ring"]) {
  assert.equal(checkGuess(run[1], guess), null, `Q2 excludes ${guess}`);
}
for (const guess of ["Oli", "Gerotini", "Fugar", "Pururu", "Linaria", "Memorial Blade Fugar"]) {
  assert.equal(checkGuess(run[3], guess), null, `Q4 excludes subordinate ${guess}`);
}
assert.equal(checkGuess(run[1], "Galley-La Headquarters")?.name, "Galley-La Headquarters");
assert.notEqual(checkGuess(run[1], "Water 7 Underground")?.name, checkGuess(run[1], "Underground Passage")?.name);
assert.equal(checkGuess(run[6], "Big Eater"), null);
assert.equal(checkGuess(run[2], "Big Eater")?.name, "Big Eater");
assert.equal(checkGuess(run[0], "Kung Fu Dugong Kraken"), null);
assert.equal(checkGuess(run[5], "Ryuma"), null, "Ryuma's zombie appears in the present");
assert.equal(getDailyRun("2026-12-07")[0].id, "daily-dec07-01");
assert.equal(getDailyRun("2026-12-25")[5].id, "q-flashback-only");
console.log("December 6 questions, tiers, aliases and neighboring schedule checks pass.");
