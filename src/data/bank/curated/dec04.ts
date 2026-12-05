import type { Question } from "../../questions";
import { C, D } from "./names";

// A voyage-specific snapshot: edits here do not change past voyages or the ranked pool.
// Tiers estimate both how obvious an answer is for this prompt and its obscurity.
const characters = (keys: string[]) => keys.map((key) => D[key] ?? key);

export const DAILY_DEC_04: Question[] = [
  {
    id: "daily-dec04-marineford",
    prompt: "Name a character who appears in the Marineford Arc.",
    hint: "The Summit War and scenes shown during its arc, including flashbacks.",
    matchAs: C,
    tiers: {
      common: characters(["Luffy", "Ace", "Whitebeard", "Akainu", "Blackbeard", "Garp", "Shanks", "Sengoku", "Marco"]),
      uncommon: characters(["Aokiji", "Kizaru", "Jinbe", "Crocodile", "Mihawk", "Doflamingo", "Hancock", "Buggy", "Koby", "Jozu", "Vista", "Roger", "Ivankov", "Moria", "Kuma", "Law"]),
      rare: characters(["Smoker", "Tashigi", "Hina", "Helmeppo", "Thatch", "Bonney", "Kid", "Killer", "Bege", "Drake", "Hawkins", "Apoo", "Urouge", "Shachi", "Penguin", "JeanBart", "Mr3", "Daz", "Inazuma", "Izou", "Tsuru", "Squard", "LittleOarsJr", "Beckman", "Roux", "Yasopp", "Burgess", "Shiryu", "Augur", "Laffitte", "DocQ", "Devon", "Wolf", "Shot", "Pizarro", "Sentomaru", "Bepo", "Momonga", "Onigumo", "Doberman"]),
      epic: characters(["Strawberry", "Yamakaji", "Bastille", "Dalmatian", "JohnGiant", "Lacroix", "Lonz|Ronse|Ronze", "Mashikaku", "Kibin", "Royder", "Jango", "Salome", "Portgas D. Rouge|Rouge", "Dadan", "Fullbody", "Stronger", "Great Michael", "Masked Deuce|Deuce", "Skull", "Aggie 68|Aggie", "Finamore", "Palms", "Pandaman", "WhiteyBay", "Blamenco", "Rakuyo", "Namur", "Blenheim", "Curiel", "Kingdew", "Haruta", "Atmos", "SpeedJiru", "Fossa", "Doma", "McGuy", "Decalvan Brothers", "Elmy", "A.O", "Delacuaji", "Ramba", "Andre", "Karma", "Epoida", "Limejuice", "BonkPunch", "Monster", "BuildingSnake", "Hongo"]),
      luffillion: characters(["HowlingGab"]),
    },
  },
  {
    id: "daily-dec04-cover-filler",
    prompt: "Name a One Piece manga cover story or anime filler arc.",
    hint: "Serialized manga cover adventures and anime-only story arcs count.",
    matchAs: "arcs",
    tiers: {
      common: ["G-8 Arc|G-8|Navarone Arc", "Enel's Great Space Operations|Enel's cover story|Enel Space Operations"],
      uncommon: ["Buggy's Crew Adventure Chronicles|Buggy's cover story|Buggy's Crew: After the Battle|The Adventures of Buggy's Crew", "Diary of Koby-Meppo|Koby Meppo's cover story|Koby and Helmeppo's Chronicle of Toil", "Warship Island Arc|Warship Island", "Post-Alabasta Arc|Post Alabasta", "Ace's Great Blackbeard Search|Ace's cover story|Ace's Great Search for Blackbeard", "Straw Hat's Separation Serial|Straw Hat Separation Serial|The Friends' Whereabouts"],
      rare: ["CP9's Independent Report|CP9 cover story", "Hatchan's Sea-Floor Stroll|Hatchan's cover story", "Jango's Dance Paradise|Jango's cover story", "Caribou's Kehihihihi in the New World|Caribou's cover story", "Stories of the Self-Proclaimed Straw Hat Grand Fleet|Straw Hat Grand Fleet cover story|The Stories of the Self-Proclaimed Straw Hat Grand Fleet|The Saga of the Self-Proclaimed Straw Hat Fleet", "Germa 66's Ahh... An Emotionless Excursion|Germa 66 cover story", "Oni Child Yamato's Golden Harvest Surrogate Pilgrimage|Yamato cover story", "Ocean's Dream Arc|Ocean's Dream", "Foxy's Return Arc|Foxy's Return", "Little East Blue Arc|Little East Blue", "Z's Ambition Arc|Z's Ambition", "Silver Mine Arc|Silver Mine", "Marine Rookie Arc|Marine Rookie", "Uta's Past Arc|Uta's Past|One Piece Film Red Tie-in Arc"],
      epic: ["Wapol's Omnivorous Hurrah|Wapol's cover story|Wapol's Omnivorous Rampage", "Gedatsu's Accidental Blue-Sea Life|Gedatsu's cover story", "Miss Goldenweek's Operation: Meet Baroque Works|Miss Goldenweek's cover story", "Solo Journey of Jinbe|Jinbe cover story", "From the Decks of the World", "Where They Are Now", "From the Decks of the World: The 500,000,000 Man|500000000 Man", "Gang Bege's Oh My Family|Capone Bege's Oh My Family|Bege cover story", "Ice Hunter Arc|Ice Hunter", "Goat Island Arc|Goat Island", "Spa Island Arc|Spa Island", "Caesar Retrieval Arc|Caesar Retrieval", "Cidre Guild Arc|Cidre Guild"],
      luffillion: ["Ruluka Island Arc|Rainbow Mist Arc|Ruluka Island"],
    },
  },
  {
    id: "daily-dec04-strawhat-vehicles",
    prompt: "Name a ship or vehicle used by the Straw Hat Pirates.",
    hint: "Their ships, shipboard vehicles, and other transport they have ridden, including animals and anime-only rides.",
    matchAs: "ships",
    tiers: {
      common: ["Going Merry|Merry", "Thousand Sunny|Sunny"],
      uncommon: ["Mini Merry II|Mini Merry", "Shark Submerge III|Shark Submerge", "Waver|Nami's Waver", "General Franky|Iron Pirate|Franky Shogun"],
      rare: ["Rocketman|Rocket Man", "Puffing Tom|Sea Train", "Kurosai FR-U IV|Kurosai|Franky Bike", "Brachio Tank V|Brachio Tank", "Shiro Mokuba I|Shiro Mokuba|White Hobby Horse", "Yagara Bull|Yagara|Bull", "Karoo|Carue", "Going Luffy-senpai|Going Luffy Senpai", "Ryunosuke|Ryūnosuke|Kanjuro's dragon", "Hasami|Moving Crab"],
      epic: ["Tarai Boat|Tarai|Marine Battleship Tarai Boat", "Boaty Banana|Midori Boshi Boaty Banana"],
      luffillion: ["Sand Sled|Desert Sled"],
    },
  },
  {
    id: "daily-dec04-marines",
    prompt: "Name a character who has been a Marine.",
    hint: "Current and former personnel of any rank, including science staff and non-canon characters.",
    matchAs: C,
    tiers: {
      common: characters(["Garp", "Akainu", "Aokiji", "Kizaru", "Koby", "Smoker", "Sengoku", "Fujitora"]),
      uncommon: characters(["Ryokugyu", "Tashigi", "Helmeppo", "Tsuru", "Hina", "Morgan", "Bellmere", "Saul", "Drake", "Vergo", "Corazon", "Dragon", "Zephyr", "Kong", "Vegapunk|Dr. Vegapunk|Dr Vegapunk", "Caesar|Caesar Clown"]),
      rare: characters(["Bogard", "Momonga", "Onigumo", "Doberman", "Strawberry", "Yamakaji", "Bastille", "Dalmatian", "TBone", "Fullbody", "Jango", "Nezumi", "Brannew", "Grus", "Kujaku", "Hibari", "Doll", "Gion", "Tokikake", "Bluegrass", "JohnGiant", "Jonathan", "Sentomaru", "Maynard", "Tensei|Kurouma|Black Horse", "Lonz|Ronse|Ronze", "Diez Barrels|Barrels", "Daddy Masterson|Daddy the Father", "Shuzo"]),
      epic: characters(["Comil", "Lacroix", "Stainless", "Shu", "VeryGood", "Sharinguru", "Mozambia", "Cancer", "Kadar", "Rokkaku", "Ripper", "PuddingPudding", "RedKing", "Guillotine", "Pomsky", "Tosa", "Urban", "Hound", "Ain", "Binz", "Komei", "Grount", "Ukki", "Lines", "Attach", "Ensign Gal|Gal", "Isuka", "Yarisugi", "Kibin|Commodore Kibin", "Hototogisu", "Draw", "Nazu Ketagari", "Sicily", "Akehende", "Catacombo", "Daigin", "Gorilla", "Ratel", "Glove", "Zott", "Stalker", "Makko", "Candre", "Shine", "Mashikaku", "Asahija", "Ukkari", "Pike", "Bomba", "Bakezo", "Jero", "Judges", "Kyuji", "Koda", "Fishbonen|Dr. Fishbonen", "Komakkov", "Wilder", "Prodi", "Blago", "Graydle", "Balzac", "Yukimura", "Barricade", "Bilic|Bilić", "Gage", "Guard", "Nelson Royal|Nelson Royale", "Moore", "Trap", "Pontanitaire", "Tomac", "Benevolent King of the Waves", "Governor", "Shepherd", "Week", "Hardy", "Rapanui Pasqua", "Drake (Marine)|Marine Drake", "Agray", "Ant De Bonham", "Shimoi Zappa", "Arsel", "Isaac", "Straight", "Sargus", "Pokke", "Isoka", "Pukau", "Akibi", "Rongo", "Lego", "Saga", "Toma", "Bismarck", "Boo Kong", "Regis", "Edomae", "Chico", "Chip", "Loudness", "Amity", "Chusuke", "Nyanta", "Tajiko", "Hoisha", "Cerriot", "Tequila", "Two Base", "Eisha", "Pijama", "Slim", "Mucho", "Meganetti", "Moyashi", "Dojaku", "Kansho", "Curve", "Marine X", "Merlin", "Diomis", "Duncan", "Comb", "Glass", "Marron", "Horo", "Eliza", "Wombat", "Pink", "Koinu", "Mint", "Kotori", "Lemonade", "Kozaru", "Shirotsu", "Kuroba", "Jessica", "Shinpachi", "Billy", "Tom", "Marley Brothers", "Tajio", "Kobato|Dr. Kobato", "Mekao", "LeMay", "Randolph", "Sada", "Minchey", "Jim", "Gasparde", "Ryudo", "Smash", "Yehudi", "Shaka", "Lilith", "Edison", "Pythagoras", "Atlas", "York"]),
      luffillion: ["Tagosaku"],
    },
  },
  {
    id: "daily-dec04-mary-geoise-residents",
    prompt: "Name a character who lives or has lived in Mary Geoise.",
    hint: "Residents, former residents, and people held there as slaves count; brief visitors do not.",
    matchAs: C,
    tiers: {
      common: characters(["Imu", "Doflamingo", "Charlos", "Saturn", "Garling"]),
      uncommon: characters(["Mars", "Warcury", "Nusjuro", "JuPeter", "Rosward", "Shalria", "Hancock", "Kuma", "Shamrock"]),
      rare: characters(["Mjosgard", "Homing", "Corazon", "FisherTiger", "Sandersonia", "Marigold", "Ginny", "Bonney", "Shanks", "Gunko|Saint Manmayer Gunko|Manmayer Gunko|Princess Shuri|Shuri", "Sommers", "Killingham", "Ivankov", "Kong"]),
      epic: characters(["Koala", "Clapp", "Marie", "Devil Dias", "Saru", "Saint Pluming|Pluming", "Saint Donquixote Shivercalero|Donquixote Shivercalero|Shivercalero|Siwacalero", "Saint Camael|Camael", "Saint Satchels Maffey|Maffey", "Saint Manmayer Gurou|Gurou", "Vegapunk York|York", "Kuma's mother|Bartholomew Kuma's mother", "Tesoro", "JeanBart", "Aladdin|Aladine", "Stella|Tesoro's Stella", "Donquixote Doflamingo's mother|Doflamingo's mother|Rosinante's mother"]),
      luffillion: characters(["Jalmack"]),
    },
  },
  {
    id: "daily-dec04-nonhuman-fruit",
    prompt: "Name a non-human character or object with a Devil Fruit power.",
    hint: "Non-human and hybrid races, skeletons, animals, objects, and artificial beings with copied powers count, including non-canon.",
    matchAs: C,
    tiers: {
      common: characters(["Chopper", "Brook", "Enel"]),
      uncommon: characters(["Kuma", "King", "Jack", "Sasaki", "Apoo", "Pudding", "Smoothie", "Funkfreed", "Lassoo", "S-Snake|SSnake", "S-Bear|SBear"]),
      rare: characters(["S-Hawk|SHawk", "S-Shark|SShark", "Pekoms", "Decken", "Morley", "Sanjuan Wolf|Wolf", "Urouge", "Tamago", "Cerberus|Shamrock's sword", "Ragnir|Loki's hammer", "Mansherry", "Leo", "Smiley", "Pierre", "Stronger", "Onimaru"]),
      epic: characters(["Kabu", "Bian", "Bunbuku", "Alpacacino|Shuzo's bazooka", "Lily Enstomach|Lily the giant", "Blyue"]),
      luffillion: ["Pato|Patrick Redfield's pen|Pato the pen"],
    },
  },
  {
    id: "daily-dec04-weapons",
    prompt: "Name a weapon from One Piece.",
    hint: "Named weapons and general weapon types both count, including blades, artillery, and non-canon weapons.",
    tiers: {
      common: ["Sword|Katana|Saber|Sabre|Cutlass", "Gun|Pistol|Rifle|Musket|Revolver|Handgun|Firearm", "Slingshot", "Wado Ichimonji|Wado", "Enma", "Shusui", "Sandai Kitetsu|Kitetsu", "Yoru|Kokuto Yoru|Black Blade Yoru", "Clima-Tact|Clima Tact|Climate Baton|Nami's staff", "Kabuto|Usopp's Kabuto", "Axe|Battle Axe", "Spear", "Cannon", "Knife|Dagger", "Staff|Bo Staff", "Hammer", "Bow and Arrow|Bow", "Bazooka", "Bomb", "Claw|Claws", "Grenade"],
      uncommon: ["Mace", "Trident", "Whip", "Cane Sword|Sword Cane", "Flintlock", "Naginata", "Bisento", "Kunai", "Shuriken", "Club|Kanabo|Kanabō", "Scythe", "Crossbow", "Boomerang", "Nunchaku", "Cannonball", "Flamethrower", "Gatling Gun", "Poison", "Poison Gas", "Blowgun", "Brass Knuckles|Knuckle Duster", "Tonfa", "Polearm", "Halberd", "Chain", "Dynamite", "Net", "Land Mine", "Harpoon", "Rocket Launcher", "Murakumogiri|Whitebeard's bisento", "Gryphon|Griffin|Shanks' sword", "Ace|Roger's sword", "Kikoku|Law's sword", "Napoleon|Big Mom's sword", "Ame no Habakiri|Habakiri", "Soul Solid|Brook's sword", "Kuro Kabuto|Black Kabuto", "Pluton", "Poseidon|Shirahoshi", "Uranus", "Seastone|Sea Prism Stone|Kairoseki", "Yubashiri", "Nidai Kitetsu", "Shodai Kitetsu", "Hassaikai|Kaido's club", "Funkfreed|Elephant Sword"],
      rare: ["Jitte|Smoker's Jitte|Nanashaku Jitte", "Kiribachi|Arlong's sword", "Mogura|Katakuri's trident", "Shigure|Tashigi's sword", "Raiu|Shiryu's sword", "Kessui|Hannyabal's weapon", "Ginga Pachinko|Usopp's original slingshot", "Durandal|Cavendish's sword", "Soto Muso", "Sukesan", "Kogarashi", "Shirauo", "Oto", "Kashu", "Pretzel|Cracker's sword", "Yakuza Kasen", "Clima-Tact Sorcery|Sorcery Clima-Tact", "Perfect Clima-Tact", "Lassoo|Mr. 4's gun", "Kogatana|Mihawk's dagger", "Kairoseki Handcuffs|Seastone Handcuffs|Sea Prism Stone Handcuffs", "Flail", "Zeus|Nami's Zeus", "Gaon Cannon", "Buggy Ball|Buggy Balls", "Impact Dial", "Nonosama Bo|Enel's staff", "Ragnir|Loki's hammer", "Tsuji Shibai", "Burn Bazooka|Flame Bazooka|Wyper's bazooka", "KX Launcher", "Senriku|Van Augur's rifle", "Pacifista", "Seraphim", "General Franky|Franky Shogun", "Raid Suit", "Shinokuni|H2S", "Ice Oni", "MH5", "Mummy|Mummy virus", "Usopp Hammer|Usopp Pound", "Seastone Bullets|Kairoseki Bullets"],
      epic: ["Kakusan", "Nakiri Swords|Nakiri Blades", "Yamaoroshi", "Eisen Whip", "Bamboo|Vergo's bamboo|Vergo bamboo", "Franken", "Cerberus", "Eclipse", "Nemesis", "Gram", "Stigma", "Bohu", "Fragarach", "Tohu", "Muramasa", "Zangetsumaru", "Kyokuen", "Kosho", "Hyper Shibireru-kun", "Bruiser Axe", "Axe of Xingtian", "Daisenso", "Peacock Slashers", "Heat Javelin", "Burn Blade", "Ten-Fold Axe", "Punishers", "Surume Ika no Yari", "Longinus", "Alpacacino", "Josephine", "Elizabeth", "Omni-Cannon", "Germa Cannon", "Milky Arrow", "Igarappa", "Flintlock .44 Caliber 6 Shot Revolver|44 Caliber 6 Shot Revolver", "Yellow Gun", "Gero Gero Gun", "Flash Gun", "Walker|36 Caliber Percussion Walker", "Kuromaru", "Akamaru", "Shokuatari Meatball", "Royal Drum Crown 7-Shot Bliking Cannon|Bliking Cannon", "Brachio Tank V|Brachio Tank", "King Cannon", "Eagle Launcher", "Battle Smasher", "Carbonation Equipment", "Nailpaddle", "Kau Ra Kau", "Zau Ra Zau", "Koro", "Gorilla Puncher 13", "Roba-san Kick 18", "Gorilla Puncher 18", "Zogame-kun 5-go", "Tetsujin-kun 28-go", "Tetsujin-kun 32-go", "Super Zogame-kun", "Caramel Man 10", "Caramel Man 11", "Caramel Man J", "Kagero", "Divine Breath", "Cutie Baton|Porche's baton", "Beethoven|Kujaku's whip", "Wild Animal Violin", "Senpu King", "Axe Dial", "Eisen Dial", "Flame Dial", "Flash Dial", "Heat Dial", "Jet Dial", "Milky Dial", "Flavor Dial", "KYP Rounds", "Candy Jacket", "Excite Bullets", "Flower Bullets", "Same-kiri Bocho|Samekiri Bocho", "Konpira", "Kirisame", "Ama no Murakumo|Kizaru's sword", "Warabide Sword|Warabideto", "Hana Arashi", "Shichiseiken|Seven Star Sword", "Karakuri Sword", "Honebami Toshiro", "Cat Claws|Neko no Te", "Karakuri Rasento", "Maser Saber", "Wanyudo", "Tsuyushigure", "Takeru|Yamato's club", "Dyna Stones|Dyna Stone", "Reject Dial", "Breath Dial", "Pop Green", "Black Ball", "Seastone Nail|Sea Prism Stone Nail", "Blue Sword|Caesar's sword", "Sabo's pipe|Sabo pipe", "Rope|Paulie's rope", "Usopp Rubber Band|Rubber Band of Doom", "Crocodile's hook|Crocodile hook", "Zeff's peg leg|Zeff peg leg", "Boa Marigold's poleaxe", "Scopper Gaban's axes|Gaban's axes", "Kazemachi|Rayleigh's Saber|Rayleigh's sword|Silvers Rayleigh's sword", "Urouge's pillar|Urouge pillar", "Shock Gun", "Sea Beast Weapon|Sea Beast Weapons", "Seastone Net", "Gas Bomb", "Muggy Ball", "Poison Dart", "Poleaxe", "Morning Star", "Spade", "Trench Knife", "Caltrop", "Bola", "Axe-Hand Morgan's axe|Morgan's axe"],
      luffillion: ["Terry Sword"],
    },
  },
];
