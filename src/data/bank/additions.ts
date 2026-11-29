import type { Tier } from "../tiers";

// Hand-reviewed answer additions, applied on top of the generated/curated banks.
// Names go straight into the tier listed (they do not reshuffle existing answers), and any
// name the question already accepts, under its display name or an alias, is skipped.
// Use "Name|alias|alias" for alternate spellings, as everywhere else in the bank.
type Additions = Partial<Record<Exclude<Tier, "luffillion">, string[]>>;

export const ANSWER_ADDITIONS: Record<string, Additions> = {
  // Mythical Zoan forms whose fruit names were never given (the Five Elders), plus Bunbuku's Bake-danuki.
  "q-mythical-zoan-fruit": {
    epic: [
      "Inu Inu no Mi, Model: Tanuki|Inu Inu no Mi, Model: Bake-danuki|Tanuki|Bake-danuki",
      "Gyuki|Ushi-Oni|Saturn's fruit", "Itsumade|Mars's fruit|Mars' fruit", "Fengxi|Hoki|Warcury's fruit",
      "Bakotsu|Nusjuro's fruit", "Sandworm|Ju Peter's fruit",
    ],
  },
  "q-transform-fruit": {
    epic: ["Gyuki|Ushi-Oni|Saturn's fruit", "Itsumade|Mars's fruit|Mars' fruit", "Fengxi|Hoki|Warcury's fruit", "Bakotsu|Nusjuro's fruit", "Sandworm|Ju Peter's fruit"],
  },
  "q-arc-alabasta": {
    uncommon: ["Mr. 9|Mr 9", "Miss Monday|Ms. Monday", "Mr. 13|Mr 13", "Miss Friday|Ms. Friday", "Miss Catherina|Ms. Catherina"],
    rare: [
      "Mr. 7|Mr 7", "Miss Father's Day|Ms. Father's Day", "Mr. Mellow", "Mr. Love", "Mr. Beans", "Mr. Shimizu",
      "Miss Mother's Day|Ms. Mother's Day", "Miss Tuesday|Ms. Tuesday", "Miss Thursday|Ms. Thursday",
      "Miss Saturday|Ms. Saturday", "Mr. 10|Mr 10", "Mr. 11|Mr 11", "Mr. 12|Mr 12", "Akumai",
    ],
  },
  minks: {
    rare: ["Hitsugisukan", "Keith", "Nyornyo Nyarmani"],
    epic: ["Kingsbird", "Wany"],
  },
  "q-glasses-goggles": {
    common: ["Bartholomew Kuma|Kuma", "Nico Robin|Robin", "Brook|Soul King", "Crocus"],
    uncommon: ["Lucky Roux|Lucky Roo|Roux|Roo", "Baby 5|Baby Five", "Koza|Kohza", "Jabra", "Giolla"],
    rare: [
      "Bobby Funk", "Bakkin", "Wanze", "Mr. 13|Mr 13", "Miss Friday|Ms. Friday", "Asuwa", "Belladonna",
      "Caroline", "Kobato", "Creele", "Hotori", "Kotori", "Lily", "Killer Whale",
    ],
    epic: ["Capote", "Chao", "Girarin", "Kiev", "Leo", "Lulis", "Mashira", "Mozu", "Porche", "York", "Hyougorou|Hyogoro"],
  },
  locations: {
    rare: [
      "Frauce Kingdom", "Nagagutsu Kingdom", "Satsuruzo Kingdom", "Downs", "Rakesh", "Kuen Village", "Deul Kingdom",
      "Whiteland Kingdom", "Soja Island", "Las Camp", "Renaisse", "Nanimonai Island", "Suiren", "Midway Forest",
      "Red Port", "Ballon Terminal", "Goldfish Empire", "Headband Catfish Village", "Underworld of the Sea",
      "Warland Kingdom", "Kaju Town", "Cookie Town", "Chocolat Town", "Perori Town", "Sherbet Town", "Table Town",
      "Punch Town", "Love Town", "Butter Town", "White Town", "Peanuts Town", "Chips Town",
    ],
    epic: [
      "North Pole", "Emerald City", "Great Kingdom", "Land of Ice", "Nakrowa", "Dias", "Micqueot", "Mt. Mauri|Mount Mauri",
      "Rum Wolf", "Bourbon Wolf", "Vodka Wolf", "Sankan Kingdom", "Yano Country", "Euro Peninsula", "Kamigata",
      "Shade Port", "Eigis Kingdom", "Bourgeois Kingdom", "Standing Kingdom", "Aoi Kingdom", "Porco Kingdom",
      "Mt. Kintoki|Mount Kintoki", "Gartel Island", "Bunt Kingdom", "Enishi", "Foot Colony", "Port Chibaralta Island",
      "Jewel Ice Sheet", "Doerena Kingdom", "Majiatsuka Kingdom", "Bestland Kingdom", "South Fire Kingdom",
      "Chaco Kingdom", "Jambalaya Kingdom", "Gingapore Kingdom", "Cameron Kingdom", "Beef Kingdom", "Pepe Kingdom",
    ],
  },
  techniques: {
    rare: [
      "Gomu Gomu no Mat", "Tobu Zangeki", "Yakkodori", "Ashura: Makyusen|Makyusen|Asura Makyusen", "Kamisori",
      "Rankyaku: Sen", "Rankyaku: Renge", "Soru: Tekkai", "Tekkai: Go", "Shigan: Bachi",
    ],
    epic: [
      "Gomu Gomu no Giant Rifle", "Gomu Gomu no Kong Rifle", "Gomu Gomu no Kong Gatling", "Gomu Gomu no Kong Stamp",
      "Gomu Gomu no Gigant Rifle", "Gomu Gomu no Dawn Thor Rifle",
    ],
  },
  "q-emperor-crews": {
    rare: [
      "Beautiful Pirates", "Barto Club", "Happo Navy", "Ideo Pirates", "Tontatta Pirates", "New Giant Warrior Pirates",
      "Yonta Maria Grand Fleet",
      ...Array.from({ length: 16 }, (_, i) => {
        const n = i + 1, ord = `${n}${n === 1 ? "st" : n === 2 ? "nd" : n === 3 ? "rd" : "th"}`;
        return `Whitebeard's ${ord} Division|Whitebeard Pirates ${ord} Division`;
      }),
    ],
    epic: [
      "Whitebeard Pirates' Division Commanders|Whitebeard Division Commanders", "Red Hair Pirates' Senior Officers|Red Hair Senior Officers",
      "Charlotte Three Sweet Generals|Three Sweet Generals",
      ...["First", "Second", "Third", "Fourth", "Fifth", "Sixth", "Seventh"].map((n) => `Straw Hat Grand Fleet's ${n} Ship|Grand Fleet ${n} Ship`),
    ],
  },
  // 2026-11-29 Daily Voyage comprehensive canon additions
  "q-arc-drum-island": {
    uncommon: [
      "Gol D. Roger|Roger|Gold Roger|Pirate King",
      "Bentham|Mr. 2 Bon Clay|Bon Clay|Mr. 2|Mr 2|Bon Kurei",
    ],
    rare: [
      "Monkey D. Dragon|Dragon",
      "Nefertari Cobra|Cobra|King Cobra",
      "Igaram|Mr. 8|Mr 8|Igarappoi",
      "Pell|Pell the Falcon",
      "Chaka|Chaka the Jackal",
      "Lapahn|Lapins|Lapin",
      "Hiking Bear",
    ],
    epic: [
      "Thalassa Lucas|King Thalassa Lucas",
      "Tamachibi",
      "Puppu",
      "White Walkie",
    ],
  },
  "q-one-piece-movies": {
    rare: [
      "One Piece 3D: Straw Hat Chase|Straw Hat Chase|Mugiwara Chase|One Piece: Straw Hat Chase|3D Straw Hat Chase|Movie 11|One Piece Movie 11",
    ],
    epic: [
      "Jango's Dance Carnival|Jangos Dance Carnival",
      "Dream Soccer King!|Dream Soccer King",
      "Take Aim! The Pirate Baseball King|Pirate Baseball King|Baseball King",
    ],
  },
  "q-cross-guild": {
    epic: [
      "Domingos|Superhuman Domingos",
      "Funan Bros|Funan Brothers|Tightrope Walking Funan Bros",
      "Acrobatic Fuwas|Fuwas",
    ],
  },
  "q-marine-family": {
    rare: [
      "Donquixote Mjosgard|Saint Mjosgard|Mjosgard",
      "Moda",
    ],
    epic: [
      "Kyuji",
      "Daddy Masterson|Daddy the Father",
      "Carol",
      "Jonathan|Vice Admiral Jonathan",
      "Jessica",
    ],
  },
  "q-substance-fruits": {
    common: [
      "Gomu Gomu no Mi|Gum-Gum Fruit|Rubber-Rubber Fruit|Rubber Fruit|Hito Hito no Mi, Model: Nika|Nika Fruit",
    ],
    uncommon: [
      "Supa Supa no Mi|Dice-Dice Fruit|Steel-Steel Fruit|Steel Fruit",
    ],
    rare: [
      "Netsu Netsu no Mi|Heat-Heat Fruit|Heat Fruit",
      "Wara Wara no Mi|Straw-Straw Fruit|Straw Fruit",
      "Fude Fude no Mi|Brush-Brush Fruit|Ink-Ink Fruit|Ink Fruit",
      "Horu Horu no Mi|Horm-Horm Fruit|Hormone-Hormone Fruit|Hormone Fruit",
      "Kibi Kibi no Mi|Millet-Millet Fruit|Dango-Dango Fruit|Dango Fruit",
    ],
    epic: [
      "Sabi Sabi no Mi|Rust-Rust Fruit|Rust Fruit",
      "Ori Ori no Mi|Cage-Cage Fruit|Bind-Bind Fruit",
      "Kuku Kuku no Mi|Cook-Cook Fruit|Food Fruit",
      "Gabu Gabu no Mi|Glug-Glug Fruit|Liquor-Liquor Fruit|Liquor Fruit|Alcohol Fruit",
      "Shima Shima no Mi|Isle-Isle Fruit|Island-Island Fruit|Island Fruit",
      "Iba Iba no Mi|Thorn-Thorn Fruit|Thorn Fruit",
      "Mira Mira no Mi|Mirror-Mirror Fruit|Mirror Fruit",
      "Tama Tama no Mi|Egg-Egg Fruit|Egg Fruit",
      "Chiyu Chiyu no Mi|Heal-Heal Fruit",
      "Nui Nui no Mi|Stitch-Stitch Fruit",
      "Buki Buki no Mi|Arms-Arms Fruit|Weapon-Weapon Fruit",
      "Pasa Pasa no Mi|Paper-Paper Fruit|Paper Fruit",
      "Gutsu Gutsu no Mi|Smelt-Smelt Fruit|Molten Ore Fruit",
      "Atsutsu no Mi|Hot-Hot Fruit",
      "Noko Noko no Mi|Spore-Spore Fruit|Mushroom-Mushroom Fruit",
      "Mosa Mosa no Mi|Grow-Grow Fruit|Plant-Plant Fruit|Plant Fruit",
      "Kachi Kachi no Mi|Hard-Hard Fruit",
      "Ami Ami no Mi|Net-Net Fruit|Net Fruit",
      "Jara Jara no Mi|Chain-Chain Fruit|Chain Fruit",
    ],
  },
  "donquixote-family": {
    epic: [
      "Disco",
      "Tank Lepanto|Lepanto",
    ],
  },
};

// Extra spellings for answers that already exist (keyed by the existing display name).
// These widen matching without creating a second, double-scoring entry.
export const ANSWER_ALIASES: Record<string, Record<string, string[]>> = {
  techniques: {
    "Gomu Gomu no Balloon": ["Gomu Gomu no Fusen"],
    "Gomu Gomu no Net": ["Gomu Gomu no Ami"],
    "Ittoryu Iai: Shishi Sonson": ["Shishi: Sonson", "Shishi Sonson"],
    "Yahazu Giri": ["Hanauta Sancho: Yahazu Giri"],
    "Hyaku Hachi Pound Ho": ["Hyakuhachi Pound Ho"],
    "Hiryu: Kaen": ["Hiryuu Kaen", "Hiryuu: Kaen", "Flying Dragon Blaze"],
    "Kyutoryu: Asura": ["Kiki Kyutoryu", "Kiki Kyutoryu: Asura"],
  },
  "q-arc-drum-island": {
    "Dr. Kureha": ["Kureha", "Doctorine", "Doctor Kureha", "Witch Kureha"],
    "Dr. Hiriluk": ["Hiriluk", "Hiluluk", "Hiruluk", "Doctor Hiriluk", "Doctor Hiluluk", "Dr. Hiluluk", "Dr. Hiruluk"],
    "Isshi-20": ["Isshi 20", "Twenty MDs", "20 MDs", "Isshi-100", "Isshi 100"],
    "Wapol": ["King Wapol", "Tin-Plate Wapol", "Tin Plate Wapol"],
    "Dalton": ["Bison Dalton", "King Dalton"],
    "Negikuma Maria": ["Maria"],
    "Marshall D. Teach": ["Blackbeard", "Teach"],
  },
  "q-one-piece-movies": {
    "Film: Red": ["One Piece Film: Red", "One Piece Film Red", "Film Red", "One Piece: Red", "One Piece Red", "Red", "Movie 15", "One Piece Movie 15"],
    "Stampede": ["One Piece: Stampede", "One Piece Stampede", "One Piece Film: Stampede", "One Piece Film Stampede", "Film: Stampede", "Film Stampede", "Movie 14", "One Piece Movie 14"],
    "Film: Gold": ["One Piece Film: Gold", "One Piece Film Gold", "Film Gold", "One Piece: Gold", "One Piece Gold", "Gold", "Movie 13", "One Piece Movie 13"],
    "Film: Z": ["One Piece Film: Z", "One Piece Film Z", "Film Z", "One Piece: Z", "One Piece Z", "Z", "Movie 12", "One Piece Movie 12"],
    "Strong World": ["One Piece Film: Strong World", "One Piece Film Strong World", "One Piece: Strong World", "One Piece Strong World", "Film: Strong World", "Film Strong World", "Movie 10", "One Piece Movie 10"],
    "Episode of Chopper": ["Episode of Chopper Plus", "Episode of Chopper Plus: Bloom in Winter, Miracle Sakura", "Bloom in Winter, Miracle Sakura", "Bloom in Winter Miracle Sakura", "Bloom in Winter", "Miracle Sakura", "Chopper Plus", "Movie 9", "One Piece Movie 9"],
    "Episode of Alabasta": ["Episode of Alabasta: The Desert Princess and the Pirates", "The Desert Princess and the Pirates", "Desert Princess and the Pirates", "Desert Princess", "Episode of Arabasta", "Episode of Arabasta: The Desert Princess and the Pirates", "Alabasta Movie", "Movie 8", "One Piece Movie 8"],
    "Giant Mecha Soldier of Karakuri Castle": ["The Giant Mechanical Soldier of Karakuri Castle", "Giant Mechanical Soldier of Karakuri Castle", "Mecha Soldier of Karakuri Castle", "Mechanical Soldier of Karakuri Castle", "Karakuri Castle", "Karakuri", "Karakuri-jo no Mecha Kyohei", "Movie 7", "One Piece Movie 7"],
    "Baron Omatsuri and the Secret Island": ["One Piece: Baron Omatsuri and the Secret Island", "Baron Omatsuri", "Omatsuri", "Secret Island", "Movie 6", "One Piece Movie 6"],
    "The Cursed Holy Sword": ["One Piece: The Cursed Holy Sword", "Cursed Holy Sword", "The Curse of the Sacred Sword", "Curse of the Sacred Sword", "Sacred Sword", "Holy Sword", "Norowareta Seiken", "Movie 5", "One Piece Movie 5"],
    "Dead End Adventure": ["One Piece: Dead End Adventure", "Dead End", "Dead End no Boken", "Movie 4", "One Piece Movie 4"],
    "Chopper's Kingdom on the Island of Strange Animals": ["One Piece: Chopper's Kingdom on the Island of Strange Animals", "Chopper's Kingdom", "Choppers Kingdom", "Island of Strange Animals", "Strange Animals", "Chopper Kingdom", "Movie 3", "One Piece Movie 3"],
    "Clockwork Island Adventure": ["One Piece: Clockwork Island Adventure", "Clockwork Island", "Nejimaki-jima no Boken", "Movie 2", "One Piece Movie 2"],
    "One Piece: The Movie": ["The Movie", "One Piece Movie", "One Piece Movie 1", "Movie 1", "The Great Gold Pirate"],
  },
  "q-ancient-weapons": {
    "Pluton": ["Ancient Weapon Pluton", "Battleship Pluton"],
    "Poseidon": ["Ancient Weapon Poseidon", "Shirahoshi", "Princess Shirahoshi", "Mermaid Princess"],
    "Uranus": ["Ancient Weapon Uranus"],
  },
  "q-cross-guild": {
    "Buggy": ["Buggy the Clown", "Buggy the Star Clown", "Emperor Buggy", "Genius Jester", "Buggy D. Clown"],
    "Crocodile": ["Sir Crocodile", "Mr. 0", "Mr 0", "Desert King"],
    "Dracule Mihawk": ["Mihawk", "Hawk-Eyes", "Hawk Eyes", "Hawk-Eye", "Hawk Eye", "Hawk-Eye Mihawk", "Hawkeye", "Marine Hunter"],
    "Daz Bonez": ["Daz Bones", "Das Bones", "Daz", "Mr. 1", "Mr 1", "Mister 1", "The Killer"],
    "Galdino": ["Mr. 3", "Mr 3", "Mister 3", "Loan Shark Galdino"],
    "Alvida": ["Iron Mace Alvida", "Lady Alvida", "Slip-Slip Alvida"],
    "Richie": ["Ritchie", "Captain Richie"],
    "Mohji": ["Mohji the Beast Tamer"],
    "Cabaji": ["Cabaji the Acrobat"],
    "Sarquiss": ["Sarkies", "Big Knife Sarquiss"],
  },
  "q-marine-family": {
    "Diez Barrels": ["Barrels"],
    "X Drake": ["Drake", "Diez Drake", "Red Flag X Drake"],
    "Bell-mere": ["Bellemere", "Bellmere", "Belle-Mere", "Belle Mere"],
    "Morgan": ["Axe-Hand Morgan", "Axe Hand Morgan", "Captain Morgan"],
    "Monkey D. Garp": ["Garp", "Garp the Fist", "Vice Admiral Garp"],
    "Donquixote Rosinante": ["Rosinante", "Corazon", "Commander Rosinante"],
    "Donquixote Homing": ["Homing", "Saint Homing", "Saint Donquixote Homing"],
    "Sengoku": ["Sengoku the Buddha", "Fleet Admiral Sengoku"],
    "Tsuru": ["Great Staff Officer Tsuru", "Vice Admiral Tsuru"],
    "Kujaku": ["Rear Admiral Kujaku"],
  },
  "q-substance-fruits": {
    "Mera Mera no Mi": ["Fire Fruit", "Flame Fruit", "Flare Fruit"],
    "Hie Hie no Mi": ["Ice Fruit", "Frost Fruit", "Freeze-Freeze Fruit", "Cold-Cold Fruit"],
    "Pika Pika no Mi": ["Light Fruit", "Glint Fruit", "Laser Fruit"],
    "Magu Magu no Mi": ["Magma Fruit", "Lava-Lava Fruit", "Lava Fruit"],
    "Goro Goro no Mi": ["Rumble Fruit", "Lightning-Lightning Fruit", "Electricity Fruit", "Electric Fruit", "Thunder-Thunder Fruit"],
    "Suna Suna no Mi": ["Sand Fruit"],
    "Moku Moku no Mi": ["Smoke Fruit", "Plume Fruit"],
    "Yami Yami no Mi": ["Dark Fruit", "Darkness-Darkness Fruit", "Black Hole Fruit"],
    "Gasu Gasu no Mi": ["Gas Fruit"],
    "Yuki Yuki no Mi": ["Snow Fruit"],
    "Numa Numa no Mi": ["Swamp Fruit", "Mud-Mud Fruit", "Mud Fruit", "Bog-Bog Fruit"],
    "Mori Mori no Mi": ["Woods Fruit", "Forest Fruit", "Tree-Tree Fruit", "Nature Fruit"],
    "Mochi Mochi no Mi": ["Mochi Fruit"],
    "Doku Doku no Mi": ["Venom Fruit", "Poison Fruit"],
    "Doru Doru no Mi": ["Wax Fruit", "Candle-Candle Fruit", "Candle Fruit"],
    "Ito Ito no Mi": ["String Fruit", "Thread-Thread Fruit", "Thread Fruit"],
    "Beta Beta no Mi": ["Stick Fruit", "Mucus-Mucus Fruit", "Slime-Slime Fruit", "Slime Fruit"],
    "Bisu Bisu no Mi": ["Biscuit Fruit", "Cracker-Cracker Fruit", "Cracker Fruit"],
    "Pero Pero no Mi": ["Lick Fruit", "Candy-Candy Fruit"],
    "Kira Kira no Mi": ["Twinkle Fruit", "Diamond-Diamond Fruit"],
    "Susu Susu no Mi": ["Soot Fruit", "Ash-Ash Fruit", "Ash Fruit"],
    "Awa Awa no Mi": ["Bubble Fruit", "Soap-Soap Fruit", "Soap Fruit"],
    "Ishi Ishi no Mi": ["Stone Fruit", "Rock-Rock Fruit", "Rock Fruit"],
    "Gunyo Gunyo no Mi": ["Clay-Clay Fruit"],
    "Kuri Kuri no Mi": ["Cream Fruit"],
    "Bata Bata no Mi": ["Butter Fruit"],
    "Shibo Shibo no Mi": ["Wring Fruit", "Juice-Juice Fruit", "Juice Fruit"],
    "Goru Goru no Mi": ["Gold Fruit"],
    "Ame Ame no Mi": ["Candy Syrup Fruit", "Syrup-Syrup Fruit", "Syrup Fruit"],
    "Toro Toro no Mi": ["Liquid Fruit", "Liquid"],
  },
  "donquixote-family": {
    "Donquixote Doflamingo": ["Heavenly Yaksha", "Heavenly Demon", "Young Master"],
    "Pica": ["Picca"],
    "Senor Pink": ["Señor Pink", "Pink", "Sr. Pink", "Sr Pink"],
    "Machvise": ["Mach Vise"],
    "Lao G": ["Lao-G", "LaoG"],
    "Baby 5": ["Baby5"],
    "Donquixote Rosinante": ["Commander Rosinante", "Second Corazon", "2nd Corazon"],
    "Vergo": ["Demon Bamboo Vergo", "Vice Admiral Vergo"],
    "Trafalgar Law": ["Trafalgar D. Water Law", "Surgeon of Death"],
    "Monet": ["Harpy Monet"],
    "Caesar Clown": ["Master Caesar", "Gangster Gastino"],
    "Viola": ["Princess Viola"],
    "Jora": ["Jolla"],
    "Bellamy": ["Bellamy the Hyena"],
    "Diez Barrels": ["Barrels"],
  },
};
