import type { Question } from "@/data/questions";
import type { Tier } from "@/data/tiers";
import { parseEntries } from "@/lib/daily";
import { getRankedQuestion, RANKED_QUESTIONS } from "@/lib/ranked-questions";
import { QUICK_MORE } from "@/data/arena/quick";

/**
 * Everything the big battles (Davy Back Fight, Devil Fruit Roulette, Execution Grounds) can ask.
 * Typed questions reuse the checked Ranked lists, and the extra ones below are cut straight out of those same
 * lists, so an answer can only be missing here if it is missing there.
 */
type Key = Exclude<Tier, "fake-luffillion">;
const TIERS: readonly Key[] = ["common", "uncommon", "rare", "epic", "luffillion"];
const plain = (s: string) => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, "");

/** Shorter lists that are still fair at a table: everyone who follows the story knows a handful. */
const SHORT = `logia doctors q-straw-hats q-worst-generation q-warlords-former-current q-blackbeard-pirates q-red-hair-pirates q-logia-user q-awakened q-water7-saga-loc q-villain-ruled q-reunion-loc q-grand-line-travel q-vegapunk-tech q-marine-family q-revolutionary q-cp q-rocks-pirates q-cross-guild q-sun-arlong-pirates q-vegapunk-mads q-d-clan q-all-stars-sweet-titanic q-mythical-zoan-fruit q-mythical-zoan-user q-food-fruits q-east-blue-bounties q-spatial-mind-fruits q-straw-hat-vehicles q-graded-swords q-alabasta-locations q-skypiea-locations q-water7-enies-locations q-straw-hat-epithets q-straw-hat-roles rk-fought-doflamingo rk-fought-kizaru rk-fought-aokiji rk-fought-blackbeard rk-fought-garp rk-fought-shanks rk-fought-enel rk-fought-ace rk-fought-law rk-impel-down-escape rk-been-arlong-park rk-fruit-blackbeard-pirates rk-fruit-charlotte rk-fruit-beast-pirates rk-fruit-donquixote rk-moves-doflamingo rk-moves-lucci rk-moves-law rk-moves-franky rk-moves-robin rk-moves-chopper rk-pink-hair rk-blue-hair rk-prosthetic rk-animal-epithet rk-king-epithet rk-cooks rk-shipwrights rk-scientists rk-samurai rk-rokushiki-users rk-former-marines rk-fruit-billion rk-bounty-3b rk-smoke-gas-poison rk-fishman-foes rk-post-timeskip-islands rk-sky-places rk-paradise-arcs rk-luffy-loss-arcs rk-warlord-supernova-ships rk-dials rk-marine-ranks rk-awakened-fruits rk-dead-user-fruits rk-gear-second-moves rk-gear-third-moves rk-gear-fourth-moves rk-santoryu-moves rk-luffy-invited rk-fought-crocodile rk-fought-jinbe rk-fought-marco rk-female-marines rk-performers rk-black-names rk-franky-flashback rk-animal-moves rk-warlord-arcs rk-admiral-arcs rk-foxy-pirates rk-cp9-agents rk-baroque-mr-agents rk-fought-kid rk-fought-sabo rk-fought-oden rk-fought-lucci rk-fought-kuma rk-fought-magellan rk-fought-moria rk-fought-buggy rk-fought-queen rk-fought-jack rk-fought-katakuri rk-asl-childhood-flashback rk-sanji-duel-victories rk-luffy-east-blue-moves rk-snipers-archers rk-red-haired-characters rk-green-haired-characters rk-canine-characters rk-scar-over-eye rk-explosives-fighters rk-beam-laser-fighters rk-fruit-user-with-conqueror rk-heavy-drinkers rk-big-eaters rk-explorers-treasure-hunters rk-armored-fighters rk-fought-five-elders rk-grows-giant rk-fishman-merfolk-allies rk-marines-who-helped rk-spies-and-double-agents rk-fruits-luffy-defeated rk-fruits-zoro-sanji-defeated rk-animal-named-places rk-luffy-imprisoned-places rk-vehicles-not-ships rk-fought-sengoku rk-gear-fifth-opponents rk-claw-and-hook-fighters rk-clones-and-copies rk-mirror-world-visitors rk-big-mom-prisoners rk-unique-materials rk-wars-and-incidents rk-arcs-zoro-big-wins rk-arcs-giants rk-arcs-shanks`.split(" ");

const from = (id: string, q: Question, prompt: string, keep: (parts: string[], raw: string) => string | null, as?: string): Question => {
  const tiers = Object.fromEntries(TIERS.map((t) => [t, (q.tiers[t] ?? []).map((raw) => keep(raw.split("|"), raw)).filter((x): x is string => !!x)])) as Question["tiers"];
  // The easy answers have to be easy: rivals and hints draw from there first.
  for (const t of TIERS.slice(1)) while (tiers.common.length < 6 && tiers[t].length) tiers.common.push(tiers[t].shift()!);
  return { id, prompt, hint: q.hint, tiers, matchAs: as ?? q.matchAs ?? q.id };
};

/** Titles and nicknames put in front of a name. "Captain Kid" starts with K. */
const TITLES = /^(king|vice admiral|captain|doctor|admiral|dr|o|queen|princess|god|emperor|fleet|fleet admiral|rear admiral|sun god|zombie|zombie no|straw hat|pirate hunter|cat burglar|black leg|cotton candy lover|iron man|dead bones|fire fist|flame emperor|red haired|red hair|revolutionary|dark king|hawk eyes?|sir|buddha|tyrant|commander|second|2nd|gangster|capone gang|red flag|mad monk|overflowing|foxfire|passion|boss|rain|champion|helmsman|supersonic|demon sheriff|death god|heavy drinker|corrupt king|diamond|flower sword|granny|black cage|great staff officer|commander in chief|prince|demon bamboo|harpy|ghost princess|sea god|red leg|chef|pirate|iron mace|lady|slip slip|axe hand|witch|tin plate|bison|loan shark|silver fox|golden lion|gold lion|mountain beard|waterfall beard|sister|big news|deep current|duke|master|massacre ruler|missionary|madame?|water buffalo|big knife|fiery|black arm|former|sensei|lord|chief)$/;
function titled(p: string, i: number, all: readonly string[]) { if (!i) return false; const w = p.toLowerCase().replace(/[.’']/g, "").split(/[ -]+/), L = new Set(all.map(plain)); for (let k = 1; k < w.length; k++) if (TITLES.test(w.slice(0, k).join(" ")) && L.has(plain(w.slice(k).join("")))) return true; return false; }
/** "Starts with B": only the spellings that really start with B count, whichever name that is. */
function letters(src: string, tag: string, what: string, least: number): Question[] {
  const q = getRankedQuestion(src); if (!q) return [];
  return "ABCDEFGHIJKLMNOPQRSTUVWYZ".split("").map((L) => from(`ar-${tag}-${L.toLowerCase()}`, q, `Name ${what} starting with ${L}.`, (parts) => { const P = parts.filter((p, i) => !titled(p, i, parts) && plain(p).startsWith(L.toLowerCase())); return P.length ? P.join("|") : null; }, `letter-${tag}`)).filter((x) => parseEntries(x).length >= least);
}

/** People on two checked lists at once. */
const BOTH: readonly (readonly [string, string, string])[] = [
  ["q-ate-fruit", "q-female", "a woman who has eaten a Devil Fruit"], ["q-haki", "q-female", "a woman who has used Haki"], ["q-uses-sword", "q-female", "a woman who uses a sword"], ["q-royalty", "q-female", "a woman who has been a queen or empress"], ["wano-characters", "q-female", "a woman from Wano"], ["q-tattoos", "q-female", "a woman with a tattoo"], ["q-gun", "q-female", "a woman who fights with a gun"], ["q-sibling", "q-female", "a woman who has a brother or sister"], ["q-died", "q-female", "a woman who has died"], ["q-signature-laugh", "q-female", "a woman with a signature laugh"], ["q-main-antagonists", "q-female", "a female villain"], ["q-straw-hat-allies", "q-female", "a female ally of the Straw Hats"],
  ["q-uses-sword", "q-pirate-captains", "a pirate captain who uses a sword"], ["q-haki", "q-pirate-captains", "a pirate captain who has used Haki"], ["q-died", "q-pirate-captains", "a pirate captain who has died"], ["q-imprisoned", "q-pirate-captains", "a pirate captain who has been imprisoned"], ["q-facial-hair", "q-pirate-captains", "a pirate captain with a mustache or beard"], ["q-wears-hat", "q-pirate-captains", "a pirate captain who wears a hat"], ["q-signature-laugh", "q-pirate-captains", "a pirate captain with a signature laugh"], ["q-glasses-goggles", "q-pirate-captains", "a pirate captain who wears glasses or goggles"], ["q-scarred", "q-pirate-captains", "a pirate captain with a prominent scar"],
  ["q-died", "q-ate-fruit", "a Devil Fruit user who has died"], ["q-imprisoned", "q-ate-fruit", "a Devil Fruit user who has been imprisoned"], ["q-no-bounty", "q-ate-fruit", "a Devil Fruit user with no bounty"], ["q-royalty", "q-ate-fruit", "a king or queen who ate a Devil Fruit"], ["q-gun", "q-ate-fruit", "a Devil Fruit user who also uses a gun"], ["q-haki", "q-ate-fruit", "a Devil Fruit user who has used Haki"], ["q-smokers", "q-ate-fruit", "a Devil Fruit user who smokes"], ["q-east-blue", "q-ate-fruit", "a Devil Fruit user from the East Blue Saga"], ["q-tattoos", "q-ate-fruit", "a Devil Fruit user with a tattoo"], ["q-glasses-goggles", "q-ate-fruit", "a Devil Fruit user with glasses or goggles"],
  ["q-haki", "q-marines", "a Marine who has used Haki"], ["q-facial-hair", "q-marines", "a Marine with a mustache or beard"], ["q-smokers", "q-marines", "a Marine who smokes"], ["q-glasses-goggles", "q-marines", "a Marine who wears glasses or goggles"], ["q-wears-hat", "q-marines", "a Marine who wears a hat"], ["q-scarred", "q-marines", "a Marine with a prominent scar"], ["q-marines", "q-arc-marineford", "a Marine who was at the war in Marineford"],
  ["q-haki", "q-main-antagonists", "a villain who has used Haki"], ["q-uses-sword", "q-main-antagonists", "a villain who uses a sword"], ["q-died", "q-main-antagonists", "a villain who has died"], ["q-gun", "q-main-antagonists", "a villain who uses a gun"], ["q-facial-hair", "q-main-antagonists", "a villain with a mustache or beard"],
  ["q-facial-hair", "q-wears-hat", "someone with facial hair who wears a hat"], ["q-tattoos", "q-scarred", "someone with both a scar and a tattoo"], ["q-uses-sword", "q-armament", "a swordsman who uses Armament Haki"], ["q-smokers", "q-wears-hat", "someone who smokes and wears a hat"], ["q-uses-sword", "q-gun", "someone who has used a sword and a gun"], ["q-haki", "q-no-bounty", "a Haki user with no bounty"],
  ["q-fought-luffy", "q-main-antagonists", "a villain who has fought Luffy"], ["q-fought-luffy", "q-ate-fruit", "a Devil Fruit user who fought Luffy"], ["q-fought-zoro", "q-uses-sword", "a sword user who has fought Zoro"], ["q-fought-luffy", "q-died", "someone who fought Luffy and has died"],
  ["wano-characters", "q-uses-sword", "someone from Wano who uses a sword"], ["wano-characters", "q-haki", "someone from Wano who has used Haki"], ["wano-characters", "q-died", "someone from Wano who has died"],
];
/** Every place list crossed with every other. */
const PLACES: readonly (readonly [string, string])[] = [["rk-been-alabasta", "Alabasta"], ["q-been-skypiea", "Skypiea"], ["rk-been-water-7", "Water 7"], ["rk-been-enies-lobby", "Enies Lobby"], ["rk-been-thriller-bark", "Thriller Bark"], ["rk-been-sabaody", "Sabaody"], ["rk-been-marineford", "Marineford"], ["q-been-fishman", "Fish-Man Island"], ["rk-been-punk-hazard", "Punk Hazard"], ["rk-been-dressrosa", "Dressrosa"], ["rk-been-zou", "Zou"], ["rk-been-whole-cake", "Whole Cake Island"], ["q-been-wano", "Wano"], ["rk-been-egghead", "Egghead"], ["rk-been-to-elbaph", "Elbaph"], ["rk-mary-geoise", "Mary Geoise"], ["rk-been-loguetown", "Loguetown"], ["rk-hachinosu", "Hachinosu"], ["rk-been-goa", "the Goa Kingdom"], ["rk-been-jaya", "Jaya"]];

/** One key per person, so a nickname on one list still meets the full name on the other. */
let people: Map<string, string> | null = null;
function who(parts: readonly string[]): string {
  if (!people) { people = new Map(); const q = getRankedQuestion("characters"); if (q) for (const t of TIERS) for (const raw of q.tiers[t]) { const P = raw.split("|"), id = plain(P[0]); for (const p of P) if (!people.has(plain(p))) people.set(plain(p), id); } }
  return people.get(plain(parts[0])) ?? plain(parts[0]);
}
const roll = (q: Question) => new Set(TIERS.flatMap((t) => q.tiers[t].map((raw) => who(raw.split("|")))));

function cross(a: string, b: string, id: string, prompt: string): Question | null {
  const A = getRankedQuestion(a), B = getRankedQuestion(b); if (!A || !B) return null; const L = roll(B); return from(id, A, prompt, (parts, raw) => (L.has(who(parts)) ? raw : null), "characters");
}
function extra(): Question[] {
  const out: (Question | null)[] = [...letters("characters", "name", "a character", 14), ...letters("devil-fruits", "fruit", "a Devil Fruit", 12), ...letters("locations", "place", "a place", 14)];
  BOTH.forEach(([a, b, t], i) => out.push(cross(a, b, `ar-both-${i}`, `Name ${t}.`)));
  PLACES.forEach(([a, A], i) => PLACES.slice(i + 1).forEach(([b, B], j) => { out.push(cross(a, b, `ar-trip-${i}-${i + 1 + j}`, `Name someone who has been to both ${A} and ${B}.`)); }));
  return out.filter((q): q is Question => !!q && parseEntries(q).length >= (q.id.startsWith("ar-trip") ? 16 : 12));
}
let all: Question[] | null = null;
/** Every typed question with at least `least` answers and a prompt that fits the panel. */
export function arenaQuestions(least: number, fits: number): Question[] {
  all ??= (() => { const short = new Set(SHORT), L = RANKED_QUESTIONS.filter((q) => { if (/^rk-been-.+-and-/.test(q.id)) return false; const n = parseEntries(q).length; return n >= 22 || (n >= 12 && short.has(q.id)); }); return [...L, ...extra()]; })();
  return all.filter((q) => q.prompt.length < fits && parseEntries(q).length >= least);
}
export { QUICK_MORE };
