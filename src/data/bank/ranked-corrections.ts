import type { Question } from "@/data/questions";

/**
 * Answer-key corrections for Ranked, from a full audit of every Ranked question.
 * - remove: answers (by display name) that are wrong for the prompt.
 * - add: correct answers that were missing ("Display|alias" or a display name that already
 *   exists somewhere in the bank, so its aliases come along).
 * - prompt: a clearer prompt (e.g. bounty thresholds are inclusive).
 * - drop: the question cannot be answered with 5+ verified answers, so Ranked skips it.
 * Only Ranked reads this; normal rounds are untouched.
 */
export type RankedCorrection = { remove?: string[]; add?: string[]; prompt?: string; drop?: boolean };

export const RANKED_CORRECTIONS: Record<string, RankedCorrection> = {
  "zoan": {"add": ["Ushi Ushi no Mi, Model: Gyuki|Gyuki|Ox-Ox Fruit, Model: Gyuki", "Tori Tori no Mi, Model: Itsumade|Itsumade|Bird-Bird Fruit, Model: Itsumade", "Buta Buta no Mi, Model: Fengxi|Fengxi|Pig-Pig Fruit, Model: Fengxi", "Uma Uma no Mi, Model: Bakotsu|Bakotsu|Horse-Horse Fruit, Model: Bakotsu", "Mushi Mushi no Mi, Model: Sandworm|Sandworm|Bug-Bug Fruit, Model: Sandworm"]},
  "charlotte-family": {"add": ["Charlotte Newichi|Newichi", "Charlotte Newji|Newji", "Charlotte Newsan|Newsan", "Charlotte Newshi|Newshi", "Charlotte Newgo|Newgo"]},
  "donquixote-family": {"remove": ["Caesar Clown", "Diez Barrels", "Kyuin"]},
  "wano-characters": {"remove": ["Roronoa Zoro", "Kuina", "Koushirou", "Kunyun"], "add": ["Tenguyama Hitetsu", "Kozuki Momonosuke"]},
  "fishmen": {"remove": ["Sasaki", "Chimney", "Jack", "Big Pan"]},
  "doctors": {"remove": ["Leo"]},
  "celestial-dragons": {"remove": ["Nefertari Lily"]},
  "q-impel-down": {"remove": ["Arlong", "Bluejam", "Morley"]},
  "q-straw-hats": {"remove": ["Yamato", "Kozuki Momonosuke", "Kin'emon", "Pedro", "Laboon", "Zeus"]},
  "q-has-bounty": {"remove": ["Elizabello II", "Oimo", "Kashii", "Uta", "Stussy", "Gaimon"]},
  "q-fought-luffy": {"remove": ["Diamante", "Ohm", "Shura", "Gan Fall", "Sugar", "Chew", "Kuroobi", "Pekoms", "Tamago", "Charlotte Oven", "Charlotte Daifuku", "Charlotte Galette", "Charlotte Amande", "Charlotte Mont-d'Or", "Jack"]},
  "q-fought-zoro": {"remove": ["Kuro", "Jango", "Shura", "Smoker", "Absalom", "Kumadori", "Chew", "Gin", "Kalifa", "Yamato", "Who's-Who", "Jack", "Hyogoro", "Shimotsuki Ushimaru", "Daifugo", "Babanuki", "Satori", "Carrot", "Wanda", "Denjiro", "Kurozumi Kanjuro", "Kikunojo", "Picca", "Gladius", "Diamante", "Bellamy", "Nezumi", "Boodle"]},
  "q-uses-sword": {"remove": ["Mr. 7", "Nero", "Orlumbus", "Tamago"]},
  "q-died": {"remove": ["Vergo", "Higuma", "Porchemy", "Atlas"]},
  "q-royalty": {"remove": ["Sai", "Chinjao", "Nefertari Vivi"]},
  "q-ate-fruit": {"remove": ["SSnake", "SHawk", "SBear", "SShark"], "add": ["Jozu", "Inazuma", "Blamenco", "Charlotte Opera", "Stussy", "S-Snake|S Snake", "S-Hawk|S Hawk", "S-Bear|S Bear", "S-Shark|S Shark"]},
  "q-haki": {"remove": ["Mont Blanc Noland", "Conis", "Charlotte Pudding", "Charlotte Brulee", "Carrot", "Wanda", "Shinobu", "Uta"]},
  "q-east-blue": {"remove": ["Monkey D. Garp"]},
  "q-zoan-user": {"add": ["Boa Sandersonia", "Boa Marigold", "Drophy", "Dalmatian"]},
  "q-fire": {"remove": ["Roronoa Zoro", "Charlotte Katakuri", "Hannyabal", "Babanuki"]},
  "q-ice": {"remove": ["Usopp", "Franky"]},
  "q-fly": {"remove": ["Sabo"]},
  "q-conqueror": {"remove": ["Koby", "Sengoku"]},
  "q-observation": {"remove": ["Helmeppo", "Conis", "Charlotte Pudding", "Charlotte Brulee"]},
  "q-armament": {"remove": ["Carrot", "Kozuki Momonosuke"]},
  "q-animal-fruit": {"remove": ["Doc Q"]},
  "q-gun": {"remove": ["Gladius", "Trebol", "Pell", "Vinsmoke Judge", "Tamago", "Pacifista"]},
  "q-staff": {"remove": ["Monet"]},
  "q-martial-arts": {"remove": ["Tashigi"]},
  "q-legendary-weapon": {"remove": ["Nami", "Usopp", "Kaido", "Yamato", "Charlotte Katakuri", "Charlotte Cracker", "Charlotte Amande", "Ryokugyu", "Big Mom"]},
  "q-bounty-100m": {"prompt": "Name a character with a bounty of 100 million berries or more.", "remove": ["Elizabello II", "Leo", "Hajrudin", "Emporio Ivankov", "Yamato", "Charlotte Brulee"], "add": ["Loki"]},
  "q-bounty-500m": {"prompt": "Name a character with a bounty of 500 million berries or more.", "remove": ["Edward Weevil", "Killer", "Franky", "Brook", "Donquixote Doflamingo"], "add": ["Loki", "Charlotte Snack", "Who's-Who"]},
  "q-bounty-1b": {"prompt": "Name a character with a bounty of 1 billion berries or more.", "add": ["Jack", "Loki"]},
  "q-fought-admiral": {"remove": ["Kozuki Momonosuke", "Kin'emon", "Raizo", "Kawamatsu", "Denjiro", "Kikunojo", "Charlotte Cracker", "Yamato", "Donquixote Doflamingo", "Gol D. Roger", "Rocks D. Xebec", "Shiki"]},
  "q-fought-alongside": {"remove": ["Monkey D. Garp", "Shanks", "Pound"]},
  "q-marine-encounter-loc": {"remove": ["Foosha Village"]},
  "q-poneglyph-loc": {"remove": ["Ohara"]},
  "q-villain-ruled": {"remove": ["Egghead"]},
  "q-bounty-increased": {"remove": ["Bartholomew Kuma", "Fisher Tiger", "Urouge", "Caribou", "Coribou", "Marco", "X Drake", "Sabo", "Portgas D. Ace", "Whitebeard", "Gol D. Roger"], "add": ["Shanks"]},
  "q-post-timeskip-bounty": {"remove": ["Leo", "Elizabello II", "Chinjao", "Blue Gilly"], "add": ["Marshall D. Teach", "Loki"]},
  "q-commanders": {"remove": ["Dracule Mihawk", "Crocodile", "Charlotte Perospero"], "add": ["Limejuice", "Bonk Punch", "Monster", "Building Snake", "Hongo", "Howling Gab"]},
  "q-met-celestial": {"remove": ["Belo Betty"], "add": ["Shanks", "Fujitora", "Ryokugyu", "Sentomaru", "Dorry", "Brogy", "York", "Atlas", "Lilith"]},
  "q-marine-family": {"remove": ["Sabo", "Monkey D. Garp", "Donquixote Rosinante", "Bell-mere"]},
  "q-been-skypiea": {"remove": ["Bellamy"]},
  "q-been-wano": {"add": ["Shanks", "Tenguyama Hitetsu"]},
  "q-oro-jackson": {"add": ["Douglas Bullet"]},
  "q-arc-arlong-park": {"remove": ["Jinbe", "Fisher Tiger"]},
  "q-arc-drum-island": {"remove": ["Portgas D. Ace"]},
  "q-arc-jaya": {"remove": ["Lafitte"]},
  "q-arc-skypiea": {"remove": ["Gol D. Roger", "Silvers Rayleigh", "Scopper Gaban"]},
  "q-arc-marineford": {"remove": ["Kong"]},
  "q-arc-punk-hazard": {"remove": ["Chadros Higelyges"]},
  "q-rocks-pirates": {"add": ["Streusen"]},
  "q-corrida-colosseum": {"remove": ["Dellinger", "Lao G", "Machvise", "Senor Pink"]},
  "q-non-human": {"remove": ["Yamato", "Kaido", "Franky", "Jewelry Bonney", "Chimney", "Tamago"]},
  "q-tattoos": {"remove": ["Monkey D. Luffy", "Kozuki Oden"]},
  "q-missing-limb": {"remove": ["Franky"]},
  "q-first-mates": {"remove": ["Jesus Burgess", "Pekoms", "Zeo", "Pearl", "Mohji", "Richie"]},
  "q-parents": {"remove": ["Diez Barrels", "Buckingham Stussy"]},
  "q-food-fruits": {"remove": ["Shibo Shibo no Mi"]},
  "q-substance-fruits": {"remove": ["Shibo Shibo no Mi"]},
  "q-non-human-fruit-users": {"remove": ["Kaido", "Yamato", "Jack", "King", "Queen", "Black Maria", "Sasaki", "Bartholomew Kuma", "Morgans"]},
  "q-marine-wg-swordsmen": {"remove": ["Ryokugyu"]},
  "q-straw-hat-homelands": {"remove": ["Florian Triangle"]},
  "q-graded-swords": {"remove": ["Portgas D. Ace", "Yakuza Kasen"]},
  "q-haki-rokushiki-list": {"remove": ["Sky Walk", "Blue Walk"]},
  "q-kingdoms-nations": {"remove": ["Mary Geoise"]},
  "q-water7-enies-locations": {"remove": ["St. Poplar", "Pucci", "San Faldo"]},
  "q-baratie-arlong-characters": {"remove": ["Jinbe", "Fisher Tiger"]},
  "q-emperor-crews": {"remove": ["Oniwabanshu", "Mimawarigumi"]},
  "q-marine-admirals-fleet": {"add": ["Monkey D. Garp"]},
  "q-alabasta-combatants": {"remove": ["Koza"]},
  "q-straw-hat-mentor": {"remove": ["Hack", "Bartholomew Kuma"]},
  "q-straw-hat-epithets": {"add": ["Iron Man"]},
  "q28-bounty-under-250m": {"remove": ["Hibari", "Mont Blanc Cricket"]},
  "q-smokers": {"add": ["Black Maria", "Curly Dadan"]},
  "q-smile-users": {"add": ["Ginrummy"]},
  "rk-fought-sanji": {"add": ["Kalifa", "Donquixote Doflamingo"]},
  "rk-fought-whitebeard": {"add": ["Kozuki Oden"]},
  "rk-fought-big-mom": {"remove": ["Killer"]},
  "rk-fought-doflamingo": {"add": ["Smoker"]},
  "rk-fought-akainu": {"remove": ["Shanks"], "add": ["Inazuma"]},
  "rk-fought-kizaru": {"add": ["Whitebeard", "Izou"]},
  "rk-fought-blackbeard": {"add": ["Magellan"]},
  "rk-fought-shanks": {"remove": ["Akainu"]},
  "rk-fought-enel": {"add": ["Sanji"]},
  "rk-fought-law": {"add": ["Basil Hawkins"]},
  "rk-mary-geoise": {"add": ["Shanks", "Rob Lucci"]},
  "rk-davy-back": {"add": ["Tony Tony Chopper"]},
  "rk-hachinosu": {"add": ["Kujaku", "Prince Grus", "Hibari"]},
  "rk-oden-execution": {"add": ["Shinobu", "King", "Queen", "Fukurokuju"]},
  "rk-been-sabaody": {"add": ["Roronoa Zoro", "Nami", "Usopp", "Sanji", "Tony Tony Chopper", "Nico Robin", "Franky", "Brook", "Perona", "Heracles", "Haredas", "Demaro Black"]},
  "rk-been-alabasta": {"add": ["Roronoa Zoro", "Nami", "Usopp", "Sanji", "Tony Tony Chopper"]},
  "rk-been-water-7": {"add": ["Monkey D. Luffy", "Roronoa Zoro", "Nami", "Usopp", "Sanji", "Tony Tony Chopper", "Nico Robin", "Aokiji"]},
  "rk-been-dressrosa": {"add": ["Monkey D. Luffy", "Roronoa Zoro", "Nami", "Usopp", "Sanji", "Tony Tony Chopper", "Nico Robin", "Franky", "Brook", "Kin'emon", "Kurozumi Kanjuro", "Kozuki Momonosuke", "Sai", "Boo", "Blue Gilly", "Suleiman", "Hack", "Bastille", "Maynard", "Rob Lucci", "Kaku", "Stussy", "Spandam", "Sengoku", "Tsuru"]},
  "rk-been-whole-cake": {"add": ["Nami", "Tony Tony Chopper", "Carrot"]},
  "rk-been-zou": {"add": ["Monkey D. Luffy", "Roronoa Zoro", "Nami", "Usopp", "Sanji", "Tony Tony Chopper", "Nico Robin", "Franky", "Brook", "Capone Bege", "Vito", "Gotti", "Gol D. Roger", "Kozuki Oden", "Scopper Gaban", "Ginrummy", "Zunesha"]},
  "rk-been-egghead": {"add": ["Monkey D. Luffy", "Roronoa Zoro", "Nami", "Usopp", "Sanji", "Tony Tony Chopper", "Nico Robin", "Franky", "Brook", "Jinbe", "Catarina Devon", "Van Augur", "Caribou", "Hattori", "Doll", "Bluegrass"]},
  "rk-been-thriller-bark": {"add": ["Monkey D. Luffy", "Roronoa Zoro", "Nami", "Usopp", "Sanji", "Tony Tony Chopper", "Nico Robin", "Franky"]},
  "rk-been-amazon-lily": {"add": ["Silvers Rayleigh", "Jinbe", "Trafalgar Law", "Bepo", "Emporio Ivankov", "Marshall D. Teach", "Koby", "Catarina Devon", "Vasco Shot", "S-Snake", "S-Hawk"]},
  "rk-been-drum": {"add": ["Nami", "Sanji", "Usopp", "Roronoa Zoro", "Portgas D. Ace", "Robson"]},
  "rk-been-punk-hazard": {"add": ["Monkey D. Luffy", "Roronoa Zoro", "Nami", "Usopp", "Sanji", "Tony Tony Chopper", "Nico Robin", "Franky", "Brook", "Kaido", "King"]},
  "rk-been-jaya": {"add": ["Sanji", "Tony Tony Chopper", "Nico Robin", "Donquixote Doflamingo", "Van Augur", "Stronger"]},
  "rk-been-enies-lobby": {"add": ["Monkey D. Luffy", "Roronoa Zoro", "Nami", "Usopp", "Sanji", "Tony Tony Chopper"]},
  "rk-been-onigashima": {"add": ["Nami", "Usopp", "Sanji", "Tony Tony Chopper", "Nico Robin", "Franky", "Brook", "Jinbe", "Kikunojo", "Denjiro", "Raizo", "Kawamatsu", "Inuarashi", "Nekomamushi", "Carrot", "Izou", "Ashura Doji", "Shinobu", "Tama", "Hyogoro", "Charlotte Perospero", "Fukurokuju", "Zeus", "Prometheus", "Napoleon"]},
  "rk-been-foosha": {"add": ["Uta"]},
  "rk-been-loguetown": {"add": ["Shanks", "Daddy Masterson", "Bartolomeo", "Dracule Mihawk", "Crocodile", "Donquixote Doflamingo", "Gecko Moria"]},
  "rk-been-laugh-tale": {"remove": ["Kozuki Toki"], "add": ["Sunbell", "Seagull Guns Nozdon", "Taro", "Doringo", "Millet Pine", "Spencer", "Petermoo", "Max Marks"]},
  "rk-been-mt-colubo": {"add": ["Bluejam", "Porchemy"]},
  "rk-been-goa": {"add": ["Shanks", "Makino", "Woop Slap", "Higuma", "Dogra", "Magra"]},
  "rk-been-baltigo": {"add": ["Jesus Burgess", "Marshall D. Teach"]},
  "rk-fruit-billion": {"add": ["Boa Hancock", "Loki"]},
  "rk-level-6": {"add": ["Shiryu", "Shiki", "Douglas Bullet", "Byrnndi World"]},
  "rk-fruit-worst-generation": {"add": ["Hito Hito no Mi, Model: Nika"]},
  "rk-fruit-marines": {"add": ["Woshu Woshu no Mi", "Muchi Muchi no Mi", "Sabi Sabi no Mi", "Beri Beri no Mi"]},
  "rk-fruit-wano": {"add": ["Kibi Kibi no Mi", "Inu Inu no Mi, Model: Okuchi no Makami"]},
  "rk-fruit-donquixote": {"add": ["Ope Ope no Mi", "Bane Bane no Mi"]},
  "rk-fruit-animals": {"add": ["Inu Inu no Mi, Model: Tanuki"]},
  "rk-blonde": {"add": ["Carrot", "Marguerite"]},
  "rk-prosthetic": {"add": ["Zephyr"]},
  "rk-from-north-blue": {"add": ["Bellamy"]},
  "rk-from-west-blue": {"add": ["Brook"]},
  "rk-east-blue-captain": {"remove": ["Arlong"]},
  "rk-lost-parent": {"add": ["Usopp", "Nefertari Vivi", "Jewelry Bonney"]},
  "rk-twins": {"remove": ["Charlotte Brulee"]},
  "rk-animal-epithet": {"add": ["Akainu", "Aokiji", "Kizaru", "Ryokugyu", "Fujitora"]},
  "rk-number-name": {"add": ["Bon Clay", "Igaram", "Vinsmoke Reiju"]},
  "rk-food-name": {"add": ["Charlotte Chiffon"]},
  "rk-baroque-day-names": {"add": ["Miss Mother's Day", "Miss Tuesday", "Miss Thursday", "Miss Saturday"]},
  "rk-disguise": {"add": ["Bon Clay"]},
  "rk-cooks": {"add": ["Charlotte Chiffon"]},
  "rk-scientists": {"add": ["Franky"]},
  "rk-samurai": {"add": ["Izou"]},
  "rk-pirate-swordsmen": {"add": ["Hatchan", "Charlotte Cracker", "Shiki"]},
  "rk-rokushiki-users": {"add": ["Who's-Who"]},
  "rk-former-marines": {"add": ["Donquixote Rosinante"]},
  "rk-marine-below-vice-admiral": {"add": ["Ripper", "Hibari", "Prince Grus"]},
  "rk-marine-fruit-users": {"add": ["Tsuru", "Kujaku"]},
  "rk-captain-fruit-users": {"add": ["Boa Hancock", "Gild Tesoro"]},
  "rk-ally-fruit-users": {"add": ["Viola", "Jewelry Bonney"]},
  "rk-bounty-3b": {"add": ["Dracule Mihawk"]},
  "rk-royal-children": {"add": ["Kozuki Momonosuke"]},
  "rk-pet-owners": {"add": ["Gan Fall", "Shirahoshi"]},
  "rk-smoke-gas-poison": {"add": ["Gin"]},
  "rk-rescued-by-luffy": {"add": ["Portgas D. Ace", "Buggy", "Galdino", "Bon Clay"]},
  "rk-law-flashback": {"add": ["Trafalgar Law"]},
  "rk-kuma-flashback": {"add": ["Monkey D. Garp", "Gol D. Roger", "Saint Figarland Garling"]},
  "rk-sanji-flashback": {"add": ["Patty", "Carne"]},
  "rk-paradise-islands": {"add": ["Skypiea"]},
  "rk-roger-places": {"add": ["Fish-Man Island", "Zou"]},
  "rk-warlord-crews": {"add": ["Buggy's Delivery"]},
  "rk-paradise-arcs": {"add": ["Return to Sabaody Arc"]},
  "rk-warlord-supernova-ships": {"add": ["Saber of Xebec"]},
  "rk-flying-fruits": {"add": ["Tori Tori no Mi, Model: Albatross", "Itsumade"]},
  "rk-ally-fruits": {"add": ["Uo Uo no Mi, Model: Seiryu", "Giro Giro no Mi", "Toshi Toshi no Mi", "Nikyu Nikyu no Mi"]},
  "rk-awakened-fruits": {"add": ["Hito Hito no Mi, Model: Nika"]},
  "rk-dead-user-fruits": {"add": ["Yuki Yuki no Mi", "Suke Suke no Mi", "Mane Mane no Mi", "Bari Bari no Mi", "Soru Soru no Mi", "Nomi Nomi no Mi", "Yomi Yomi no Mi", "Gomu Gomu no Mi", "Gyuki"]},
  "rk-movie-fruits": {"add": ["Modo Modo no Mi", "Mosa Mosa no Mi", "Moa Moa no Mi"]},
  "rk-arc-whisky-peak": {"add": ["Sanji", "Usopp"]},
  "rk-arc-long-ring": {"add": ["Capote"]},
  "rk-arc-post-enies": {"add": ["Monkey D. Luffy", "Roronoa Zoro", "Nami", "Usopp", "Sanji", "Tony Tony Chopper", "Nico Robin"]},
  "rk-arc-return-sabaody": {"add": ["Roronoa Zoro", "Nami", "Usopp", "Sanji", "Tony Tony Chopper", "Nico Robin", "Franky", "Brook"]},
  "rk-arc-levely": {"add": ["Viola"]},
  "rk-going-merry-crew": {"add": ["Johnny", "Yosaku"]},
  "rk-straw-hat-guests": {"add": ["Hatchan"]},
  "rk-sentenced-to-death": {"add": ["Mont Blanc Noland"]},
  "rk-self-sacrifice": {"add": ["Jaguar D. Saul"]},
  "rk-thought-dead": {"add": ["Kozuki Momonosuke"]},
  "rk-fought-warlord": {"add": ["Fujitora", "Sanji", "Big Mom"]},
  "rk-fought-all-star": {"add": ["Big Mom"]},
  "rk-fought-donquixote": {"add": ["Sanji", "Cavendish", "Fujitora", "Leo"]},
  "rk-fought-baroque": {"add": ["Nefertari Vivi", "Igaram"]},
  "rk-fought-big-mom-pirates": {"add": ["Nami", "Brook", "Jinbe", "Sanji"]},
  "rk-fought-blackbeard-pirates": {"add": ["Koby"]},
  "rk-fought-then-ally": {"add": ["Franky"]},
  "rk-cp0-agents": {"add": ["Gismonda"]},
  "rk-fishman-captains": {"add": ["Vander Decken IX"]},
  "rk-female-captains": {"add": ["Shakuyaku"]},
  "rk-female-emperor-crew": {"add": ["Charlotte Praline", "Charlotte Compote"]},
  "rk-multiple-crews": {"add": ["Capone Bege", "Aladdin"]},
  "rk-parental-figures": {"add": ["Silvers Rayleigh", "Fisher Tiger"]},
  "rk-over-70": {"add": ["Chinjao"]},
  "rk-performers": {"add": ["Kikunojo"]},
  "rk-black-names": {"add": ["Kurozumi Kanjuro", "Kuroobi", "Kuromarimo", "Kurozumi Higurashi", "Kurozumi Semimaru"]},
  "rk-flower-names": {"add": ["Shakuyaku", "Belladonna"]},
  "rk-wings": {"add": ["Wyper", "Aisa", "Laki", "Saint Marcus Mars", "S-Snake", "S-Hawk", "S-Bear", "S-Shark"]},
  "rk-franky-flashback": {"add": ["Zambai"]},
  "rk-sword-styles": {"add": ["Mutoryu"]},
  "rk-martial-arts": {"add": ["Tekkai Kenpo"]},
  "rk-animal-moves": {"add": ["Gomu Gomu no Red Hawk|Red Hawk", "Gomu Gomu no Red Roc|Red Roc", "Gomu Gomu no Hawk Gatling|Hawk Gatling", "Gomu Gomu no Elephant Gatling|Elephant Gatling", "Mouton Shot"]},
  "rk-warlord-arcs": {"add": ["Jaya Arc", "Post-War Arc"]},
  "rk-admiral-arcs": {"add": ["Post-War Arc"]},
  "q-supreme-blades": {"drop": true},
  "q-roger-objects": {"remove": ["Ace", "Giant Egg"]},
};

const TIERS = ["common", "uncommon", "rare", "epic", "luffillion"] as const;
type Tier = (typeof TIERS)[number];

const norm = (s: string) => s.split("|")[0].toLowerCase().replace(/[^a-z0-9]+/g, "");

/** Straw Hats are the best-known answers to any question they fit, so added ones go to Common. */
const STRAW_HATS = new Set(
  ["Monkey D. Luffy", "Roronoa Zoro", "Nami", "Usopp", "Sanji", "Tony Tony Chopper", "Nico Robin", "Franky", "Brook", "Jinbe"].map(norm),
);

/** Removals that matched no answer (typos) — checked by scripts/validate-ranked-pool.ts. */
export const UNMATCHED_CORRECTIONS: string[] = [];

/**
 * Applies RANKED_CORRECTIONS to a question. `known` maps a normalized display name to the full
 * "Display|alias|..." string used elsewhere in the bank so added answers keep their aliases.
 * Returns null when the question is dropped from Ranked.
 */
export function applyRankedCorrection(q: Question, known: Map<string, string>): Question | null {
  const fix = RANKED_CORRECTIONS[q.id];
  if (!fix) return q;
  if (fix.drop) return null;
  const remove = new Set((fix.remove ?? []).map(norm));
  const hit = new Set<string>();
  const tiers = {} as Record<Tier, string[]>;
  for (const t of TIERS) {
    tiers[t] = (q.tiers[t] ?? []).filter((a) => {
      const k = norm(a);
      if (remove.has(k)) {
        hit.add(k);
        return false;
      }
      return true;
    });
  }
  for (const r of fix.remove ?? []) if (!hit.has(norm(r))) UNMATCHED_CORRECTIONS.push(`${q.id}: -${r}`);
  const presentByAlias = new Map<string, { tier: Tier; idx: number }>();
  for (const t of TIERS) {
    tiers[t].forEach((entry, idx) => {
      for (const part of entry.split("|")) {
        const k = norm(part);
        if (k && !presentByAlias.has(k)) presentByAlias.set(k, { tier: t, idx });
      }
    });
  }
  for (const a of fix.add ?? []) {
    const k = norm(a);
    const full = a.includes("|") ? a : known.get(k) ?? a;
    const parts = full.split("|");
    const hitLoc = parts.map((p) => presentByAlias.get(norm(p))).find(Boolean);
    if (hitLoc) {
      const prev = tiers[hitLoc.tier][hitLoc.idx];
      const have = new Set(prev.split("|").map(norm));
      const extra = parts.filter((p) => norm(p) && !have.has(norm(p)));
      if (extra.length) {
        const merged = [prev, ...extra].join("|");
        tiers[hitLoc.tier][hitLoc.idx] = merged;
        for (const p of extra) presentByAlias.set(norm(p), hitLoc);
      }
      continue;
    }
    const target: Tier = STRAW_HATS.has(k) ? "common" : "rare";
    const idx = tiers[target].push(full) - 1;
    for (const p of parts) if (norm(p)) presentByAlias.set(norm(p), { tier: target, idx });
  }
  // Removals can empty a tier: borrow the nearest answer from a neighbouring tier.
  for (let guard = 0; guard < 10; guard++) {
    const empty = TIERS.findIndex((t) => tiers[t].length === 0);
    if (empty < 0) break;
    let moved = false;
    for (let d = 1; d < TIERS.length && !moved; d++) {
      const above = empty - d;
      const below = empty + d;
      if (above >= 0 && tiers[TIERS[above]].length > 1) {
        tiers[TIERS[empty]].push(tiers[TIERS[above]].pop()!);
        moved = true;
      } else if (below < TIERS.length && tiers[TIERS[below]].length > 1) {
        tiers[TIERS[empty]].push(tiers[TIERS[below]].shift()!);
        moved = true;
      }
    }
    if (!moved) break;
  }
  return { ...q, prompt: fix.prompt ?? q.prompt, tiers };
}
