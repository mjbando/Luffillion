import { TREASURE_POOLS } from "@/data/roster";
import { BOUNTIES_MORE, SHADOWS_MORE } from "@/data/arena/who";
import { PAST_BOUNTIES, SIGNATURES } from "@/data/arena/more-events";
import { EATERS } from "../roulette/data";
/** The festival's people, events and question banks. Every balance number lives here. */
export type Role = "racer" | "shooter" | "brawler" | "gunner" | "trickster";
export type EventId = "race" | "ball" | "box" | "cannon" | "dive" | "climb" | "cards" | "serpent";
/** The order they sit on the wheel. */
export const ALL_EVENTS: readonly EventId[] = ["race", "ball", "dive", "box", "climb", "cannon", "cards", "serpent"];
export type Trick = "beam" | "ink" | "double";
export const ROLES: Record<Role, { name: string; color: string; perk: string }> = {
  racer: { name: "Racer", color: "#5ad8ff", perk: "Best in the Donut Race and Mast Climb" },
  shooter: { name: "Shooter", color: "#8ae65a", perk: "Best in the Groggy Ring and Treasure Dive" },
  brawler: { name: "Brawler", color: "#ff7a5a", perk: "Best in the Combat Ring" },
  gunner: { name: "Gunner", color: "#ffc83c", perk: "Best in Cannon Call and Serpent Spell" },
  trickster: { name: "Trickster", color: "#d08cff", perk: "Best in Memory Deck. Starts other events with a trick ready" },
};
export const EVENTS: Record<EventId, { name: string; line: string; how: string[]; role: Role; perk: string; day: number }> = {
  race: { name: "DONUT RACE", line: "First raft home wins", how: ["Type as many answers as you can.", "Every right answer rows your raft. Rare ones row further."], role: "racer", perk: "rows 25% further", day: 0.9 },
  ball: { name: "GROGGY RING", line: "First to two goals wins", how: ["Pick the right answer before your rival to win the ball.", "Two in a row gets you a shot. Stop the needle in the gold. You can only block one goal."], role: "shooter", perk: "gets a wider gold zone", day: 1.35 },
  box: { name: "COMBAT RING", line: "Name the shadow, land the punch", how: ["A pirate hides on the board and slowly appears.", "Name them first. The sooner you do, the harder you hit."], role: "brawler", perk: "hits 30% harder", day: 1.95 },
  cannon: { name: "CANNON CALL", line: "Sink their ship first", how: ["Is the next bounty higher or lower? Check when each poster is from.", "Every right call fires. A streak fires more cannons."], role: "gunner", perk: "fires one extra hit per volley", day: 2.1 },
  dive: { name: "TREASURE DIVE", line: "Bring up the most gold", how: ["Treasure sinks between three chests. Tap the chest it belongs in.", "Four in a row brings up double. A wrong chest wakes the crab."], role: "shooter", perk: "starts with 2 gold", day: 1.1 },
  climb: { name: "MAST CLIMB", line: "First to the crow's nest wins", how: ["Which one happened first in the story? Every right answer climbs.", "When the storm hits, tap fast to hold on."], role: "racer", perk: "starts 2 rungs up", day: 1.5 },
  cards: { name: "MEMORY DECK", line: "First to four pairs wins", how: ["Take turns. Flip two cards and match a pirate to their Devil Fruit, or what they are known for.", "A pair gets another go. Watch out for the kraken card."], role: "trickster", perk: "peeks at four cards first", day: 2.4 },
  serpent: { name: "SERPENT SPELL", line: "Spell it first, sink their raft", how: ["Mixed-up letters ride on the sea serpent. Type the name they spell.", "Whoever is first sends the serpent at the other raft."], role: "gunner", perk: "bites 30% harder", day: 1.8 },
};
export const TRICKS: Record<Trick, { name: string; does: string }> = { beam: { name: "SLOW BEAM", does: "Freezes your rival" }, ink: { name: "INK BLAST", does: "Blinds your rival" }, double: { name: "DOUBLE UP", does: "Your next 2 hits count double" } };
export interface Rival { id: string; name: string; tag: string; color: string; skill: number; hello: string; win: string[]; lose: string[]; steal: string[]; end: [string, string] }
export const RIVALS: readonly Rival[] = [
  { id: "foxy", name: "Foxy", tag: "Rookie", color: "#8ae65a", skill: 0.3, hello: "Your crew looks lovely. I'll take them!", win: ["Too slow! Far too slow!", "Did you even start?"], lose: ["That was a practice round!", "The sun was in my eyes!"], steal: ["You! Come along!", "This one's mine now!"], end: ["A whole new crew, just for me!", "Fine. Take them. I packed them a lunch."] },
  { id: "buggy", name: "Buggy", tag: "Veteran", color: "#5ad8ff", skill: 0.58, hello: "Step right up and lose everything!", win: ["Flashy! Absolutely flashy!", "Bow, you fool!"], lose: ["Who gave you those answers?!", "I let you have that one!"], steal: ["Join the show!", "You'll look great in face paint!"], end: ["The show belongs to me!", "Not my crew! Anything but my crew!"] },
  { id: "davy-jones", name: "Davy Jones", tag: "Warlord", color: "#2dd4bf", skill: 0.82, hello: "This game carries my name. Mind it.", win: ["The sea already knew.", "Another one sinks."], lose: ["Hm. The tide turns.", "Enjoy it. It won't last."], steal: ["You sail with me now.", "Come below."], end: ["Your crew, your flag, your name. Mine.", "The locker... opens for you."] },
];
export const ROSTER: readonly (readonly [string, string, Role])[] = [
  ["law", "Law", "trickster"], ["carrot", "Carrot", "racer"], ["yasopp", "Yasopp", "shooter"], ["jozu", "Jozu", "brawler"], ["franky", "Franky", "gunner"], ["katakuri", "Katakuri", "brawler"], ["yamato", "Yamato", "brawler"], ["enel", "Enel", "trickster"], ["queen", "Queen", "gunner"], ["king", "King", "racer"], ["boa-hancock", "Hancock", "shooter"], ["doflamingo", "Doflamingo", "trickster"], ["marco", "Marco", "racer"], ["vista", "Vista", "brawler"], ["brook", "Brook", "racer"], ["crocodile", "Crocodile", "trickster"], ["smoker", "Smoker", "racer"], ["bartolomeo", "Bartolomeo", "gunner"], ["cavendish", "Cavendish", "racer"], ["sabo", "Sabo", "brawler"], ["kaku", "Kaku", "shooter"], ["magellan", "Magellan", "gunner"], ["ivankov", "Ivankov", "trickster"], ["x-drake", "X Drake", "brawler"], ["basil-hawkins", "Hawkins", "trickster"], ["scratchmen-apoo", "Apoo", "gunner"], ["capone-bege", "Bege", "gunner"], ["jewelry-bonney", "Bonney", "trickster"], ["urouge", "Urouge", "brawler"], ["kinemon", "Kin'emon", "shooter"], ["benn-beckman", "Beckman", "shooter"], ["lucky-roux", "Lucky Roux", "racer"], ["charlotte-smoothie", "Smoothie", "shooter"], ["pedro", "Pedro", "racer"], ["wanda", "Wanda", "shooter"], ["kizaru", "Kizaru", "shooter"], ["akainu", "Akainu", "gunner"], ["jack", "Jack", "gunner"],
  // Every rarity needs someone for every job. Nobody celestial sails here.
  ["chopper", "Chopper", "trickster"], ["nami", "Nami", "trickster"], ["alvida", "Alvida", "brawler"], ["koby", "Koby", "racer"], ["helmeppo", "Helmeppo", "gunner"], ["jango", "Jango", "trickster"], ["johnny", "Johnny", "shooter"], ["gin", "Gin", "brawler"], ["kuro", "Kuro", "racer"], ["wapol", "Wapol", "gunner"], ["chew", "Chew", "shooter"], ["pearl", "Pearl", "gunner"], ["usopp", "Usopp", "shooter"], ["vivi", "Vivi", "racer"], ["karoo", "Karoo", "racer"], ["arlong", "Arlong", "brawler"], ["don-krieg", "Krieg", "gunner"], ["bellamy", "Bellamy", "brawler"], ["mr-3", "Mr. 3", "trickster"], ["mr-5", "Mr. 5", "gunner"], ["perona", "Perona", "trickster"], ["porche", "Porche", "shooter"], ["vander-decken", "Vander Decken", "shooter"], ["duval", "Duval", "racer"], ["caesar-clown", "Caesar", "gunner"], ["zoro", "Zoro", "brawler"], ["sanji", "Sanji", "racer"], ["jinbe-warlord", "Jinbe", "brawler"], ["tashigi", "Tashigi", "shooter"], ["bon-clay", "Bon Clay", "trickster"], ["rebecca", "Rebecca", "shooter"], ["kyros", "Kyros", "brawler"], ["senor-pink", "Senor Pink", "shooter"], ["ace", "Ace", "gunner"], ["fujitora", "Fujitora", "trickster"], ["aokiji", "Aokiji", "shooter"], ["ryokugyu", "Ryokugyu", "trickster"], ["shanks-divine", "Shanks", "brawler"], ["mihawk-strongest", "Mihawk", "shooter"], ["whitebeard-quake", "Whitebeard", "gunner"], ["prime-rayleigh", "Rayleigh", "racer"], ["blackbeard-full", "Blackbeard", "trickster"], ["big-mom-full", "Big Mom", "trickster"], ["kaido-hybrid", "Kaido", "gunner"], ["prime-garp", "Garp", "brawler"], ["dragon-full", "Dragon", "racer"], ["roger-prime", "Roger", "shooter"], ["sengoku", "Sengoku", "gunner"], ["zoro-conqueror", "Hell King Zoro", "brawler"],
];
/** Rarer pirates are a little better at everything they are sent to do. Never enough to win a match alone. */
export const RARITIES = ["common", "uncommon", "rare", "epic", "legendary", "mythic"] as const;
export type Rarity = (typeof RARITIES)[number];
export const EDGE: Record<Rarity, number> = { common: 0, uncommon: 0.02, rare: 0.04, epic: 0.06, legendary: 0.09, mythic: 0.12 };
export const RARITY_COLOR: Record<Rarity, string> = { common: "#cbd5e1", uncommon: "#4ade80", rare: "#60a5fa", epic: "#c084fc", legendary: "#fbbf24", mythic: "#fb7185" };
/** Cards a rare pirate sees before Memory Deck starts, on top of a Trickster's four. */
export const PEEK: Record<Rarity, number> = { common: 0, uncommon: 0, rare: 0, epic: 1, legendary: 1, mythic: 2 };
/** The same rarity the pirate has in the shop. */
export const rarityOf = (id: string): Rarity => RARITIES.find((r) => (TREASURE_POOLS[r] as readonly string[]).includes(id)) ?? "epic";
/** Dealt into every draft, so both captains choose between a few stars and plenty of deckhands. */
export const DEAL: readonly Rarity[] = ["common", "common", "uncommon", "uncommon", "uncommon", "rare", "rare", "rare", "epic", "epic", "legendary", "mythic"];
const FAMILIAR = ROSTER.slice(0, 38);
/** Pirates who can hide on the board. All of them are answers the game already accepts by name. */
export const SHADOWS: readonly (readonly [string, string])[] = [...FAMILIAR.map((r) => [r[0], r[1]] as const), ["luffy", "Luffy"], ["zoro", "Zoro"], ["sanji", "Sanji"], ["nami", "Nami"], ["usopp", "Usopp"], ["chopper", "Chopper"], ["robin", "Robin"], ["jinbe", "Jinbe"], ["ace", "Ace"], ["shanks", "Shanks"], ["whitebeard", "Whitebeard"], ["rayleigh", "Rayleigh"], ["kozuki-oden", "Oden"], ["aokiji", "Aokiji"], ["fujitora", "Fujitora"], ["charlotte-cracker", "Cracker"], ["charlotte-perospero", "Perospero"], ["charlotte-oven", "Oven"], ["denjiro", "Denjiro"], ["sengoku", "Sengoku"], ["loki", "Loki"], ...SHADOWS_MORE];
/** Millions of berries, for the higher or lower game. */
const POSTERS: readonly (readonly [string, string, number, string?])[] = [
  ...PAST_BOUNTIES.split("\n").map((l) => { const [id, name, n, when] = l.split("|"); return [id, name, Number(n), when] as const; }),
  ["roger", "Gol D. Roger", 5564.8], ["whitebeard", "Whitebeard", 5046], ["shanks", "Shanks", 4048.9], ["mihawk-strongest", "Mihawk", 3590], ["buggy", "Buggy", 3189], ["luffy", "Luffy", 3000], ["crocodile", "Crocodile", 1965], ["king", "King", 1390], ["marco", "Marco", 1374], ["queen", "Queen", 1320], ["zoro", "Zoro", 1111], ["jinbe", "Jinbe", 1100], ["katakuri", "Katakuri", 1057], ["sanji", "Sanji", 1032], ["jack", "Jack", 1000], ["charlotte-smoothie", "Smoothie", 932], ["robin", "Robin", 930], ["charlotte-cracker", "Cracker", 860], ["charlotte-perospero", "Perospero", 700], ["sabo", "Sabo", 602], ["ace", "Ace", 550], ["usopp", "Usopp", 500], ["franky", "Franky", 394], ["brook", "Brook", 383], ["pedro", "Pedro", 382], ["nami", "Nami", 366], ["scratchmen-apoo", "Apoo", 350], ["doflamingo", "Doflamingo", 340], ["cavendish", "Cavendish", 330], ["basil-hawkins", "Hawkins", 320], ["charlotte-oven", "Oven", 300], ["x-drake", "X Drake", 222], ["bartolomeo", "Bartolomeo", 200], ["urouge", "Urouge", 108], ...BOUNTIES_MORE,
];
/** A pirate with more than one poster in the pile has the newest marked, so it is always clear which one is meant. */
export const BOUNTIES: typeof POSTERS = POSTERS.map((b) => (b[3] || !POSTERS.some((o) => o[3] && o[0] === b[0]) ? b : [b[0], b[1], b[2], "latest"] as const));
export const berries = (m: number) => Math.round(m * 1e6).toLocaleString("en-US");
export const ROW: Record<string, number> = { common: 0.07, uncommon: 0.09, rare: 0.12, epic: 0.16, luffillion: 0.24 };
export const PULL: Record<string, number> = { common: 0.1, uncommon: 0.13, rare: 0.18, epic: 0.25, luffillion: 0.4 };
export const TIER_NAME: Record<string, string> = { common: "", uncommon: "NICE!", rare: "RARE!", epic: "EPIC!", luffillion: "LUFFILLION!" };
export const TIER_COLOR: Record<string, string> = { common: "#ffffff", uncommon: "#8aff9a", rare: "#6ac8ff", epic: "#d890ff", luffillion: "#ffd84a" };
export const METER: Record<string, number> = { common: 0.26, uncommon: 0.34, rare: 0.5, epic: 0.7, luffillion: 1 };
/** Right answer first; the game shuffles them. */
export const QUICK: readonly (readonly string[])[] = `Which village did Luffy grow up in?|Foosha|Syrup|Cocoyasi|Shimotsuki
Who built the Thousand Sunny with Iceburg's help?|Franky|Usopp|Tom|Kaku
Who carries Wado Ichimonji?|Zoro|Law|Mihawk|Brook
Who gave Luffy his straw hat?|Shanks|Ace|Garp|Rayleigh
Which kingdom is Vivi from?|Alabasta|Dressrosa|Drum|Goa
Who ate the Chop-Chop Fruit?|Buggy|Bepo|Jozu|Daz Bonez
Which sea was Sanji born in?|North Blue|East Blue|West Blue|South Blue
Which island were Robin's scholars from?|Ohara|Zou|Jaya|Birka
Which crew was Brook in before the Straw Hats?|Rumbar Pirates|Heart Pirates|Kid Pirates|Sun Pirates
Who trained Luffy during the time skip?|Rayleigh|Garp|Mihawk|Sengoku
Who trained Zoro during the time skip?|Mihawk|Rayleigh|Garp|Smoker
Who captains the Heart Pirates?|Law|Kid|Killer|Bepo
Which whale is waiting for Brook?|Laboon|Surume|Megalo|Momoo
Who was first to join Luffy's crew?|Zoro|Nami|Sanji|Usopp
Which ship came before the Sunny?|Going Merry|Oro Jackson|Red Force|Polar Tang
Which city is famous for its shipwrights?|Water 7|Loguetown|Mock Town|Shells Town
Who was Mr. 0?|Crocodile|Galdino|Enel|Kuro
Where did Luffy meet Chopper?|Drum Island|Little Garden|Zou|Whisky Peak
Which fruit did Ace eat?|Flame-Flame|Magma-Magma|Smoke-Smoke|Glint-Glint
What is Usopp's favorite weapon?|Slingshot|Katana|Clima-Tact|Trident
Who founded the Sun Pirates?|Fisher Tiger|Arlong|Hody Jones|Jinbe
Which giant dueled Brogy for a century?|Dorry|Hajrudin|Saul|Oimo
What was Tom's sea train called?|Puffing Tom|Rocketman|Sea King|Maxim
Which sea was Robin born in?|West Blue|North Blue|South Blue|East Blue
Who ate the Door-Door Fruit?|Blueno|Kaku|Kalifa|Kumadori
What is Law's submarine called?|Polar Tang|Shark Submerge|Victoria Punk|Moby Dick
Who guarded Impel Down with the Venom-Venom Fruit?|Magellan|Hannyabal|Shiryu|Domino
Who destroyed Ohara's evacuation ship?|Akainu|Aokiji|Kizaru|Fujitora
Who was Noland's friend in Shandora?|Kalgara|Wyper|Gan Fall|Braham
Where did the Straw Hats play Foxy's Davy Back Fight?|Long Ring Long Land|Jaya|Banaro|Sabaody
What is the elephant carrying Zou called?|Zunesha|Jack|Funkfreed|Momonosuke
Where did Ace and Blackbeard duel?|Banaro Island|Baterilla|Jaya|Hachinosu
Which wood is the Sunny built from?|Treasure Tree Adam|Sunlight Tree Eve|Oak|Bamboo
What is Whitebeard's ship called?|Moby Dick|Red Force|Oro Jackson|Going Merry
What is Shanks's ship called?|Red Force|Moby Dick|Queen Mama Chanter|Big Top
What was Roger's ship called?|Oro Jackson|Red Force|Moby Dick|Thriller Bark
Who is the Red Hair Pirates' sniper?|Yasopp|Lucky Roux|Benn Beckman|Rockstar
Who is Usopp's father?|Yasopp|Benn Beckman|Shanks|Lucky Roux
Who raised Nami and Nojiko?|Bell-mere|Makino|Dadan|Kureha
Who taught Sanji to cook?|Zeff|Patty|Carne|Judge
What is Zeff's restaurant called?|Baratie|All Blue|Partys Bar|Spider's Cafe
Which bar does Makino run?|Partys Bar|Baratie|Gyoro Gyoro|Spider's Cafe
Who raised Luffy in the mountains?|Dadan|Kureha|Bell-mere|Tsuru
Who is Luffy's grandfather?|Garp|Dragon|Sengoku|Rayleigh
Who leads the Revolutionary Army?|Dragon|Sabo|Ivankov|Kuma
What did Chopper eat?|Human-Human Fruit|Ox-Ox Fruit|Dog-Dog Fruit|Horse-Horse Fruit
Who runs Amazon Lily?|Boa Hancock|Marguerite|Shakky|Sandersonia
What race is Arlong?|Fish-Man|Mink|Giant|Lunarian
Which island did Doflamingo rule?|Dressrosa|Alabasta|Wano|Totto Land
Which country closed its borders to the world?|Wano|Dressrosa|Drum|Goa
Who ruled Wano as shogun under Kaido?|Orochi|Sukiyaki|Oden|Denjiro
Who can turn into a phoenix?|Marco|King|Vista|Izo
Which fruit does Aokiji have?|Ice-Ice|Snow-Snow|Smoke-Smoke|Sand-Sand
Which fruit does Kizaru have?|Glint-Glint|Rumble-Rumble|Flame-Flame|Clear-Clear
Which fruit does Fujitora have?|Press-Press|Quake-Quake|Barrier-Barrier|String-String
Which fruit does Enel have?|Rumble-Rumble|Glint-Glint|Flame-Flame|Gas-Gas
Which fruit does Crocodile have?|Sand-Sand|Smoke-Smoke|Mud-Mud|Dry-Dry
Who is Katakuri's mother?|Big Mom|Smoothie|Pudding|Stussy
Who is the world's greatest swordsman?|Mihawk|Zoro|Shanks|Vista
What color is Sanji's hair?|Blond|Black|Green|Blue
Which Straw Hat is a cyborg?|Franky|Brook|Jinbe|Usopp
Which Straw Hat is a skeleton?|Brook|Franky|Jinbe|Chopper
Who steers the Sunny?|Jinbe|Nami|Franky|Zoro
Who is the Straw Hats' navigator?|Nami|Robin|Jinbe|Usopp
Where was Gol D. Roger executed?|Loguetown|Marineford|Water 7|Sabaody
Which town did Buggy terrorize first?|Orange Town|Shells Town|Loguetown|Syrup Village
Who was Captain of the Black Cat Pirates?|Kuro|Krieg|Arlong|Alvida
Which pirate swung an iron mace?|Alvida|Nami|Vivi|Kalifa
Where is the Fish-Man Island palace?|Ryugu Palace|Flower Capital|Whole Cake Chateau|Alubarna
Which island floats above Jaya?|Skypiea|Zou|Punk Hazard|Thriller Bark
Who made Thriller Bark his home?|Moria|Hogback|Oars|Absalom
Which town is Alabasta's capital?|Alubarna|Nanohana|Rainbase|Erumalu
Which duck does Vivi ride?|Karoo|Pierre|Billy|Laboon`.split("\n").map((s) => s.split("|"));

/** Memory Deck pairs: [on the card, sprite, pirate, "sign" when it is not a Devil Fruit]. */
export const PAIRS: readonly (readonly [string, string, string, "fruit" | "sign"])[] = [...EATERS.map((e) => [e[0], e[1], e[2], "fruit"] as const), ...SIGNATURES.split("\n").map((l) => { const [id, name, sign] = l.split("|"); return [sign, id, name, "sign"] as const; })];
