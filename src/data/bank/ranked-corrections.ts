import type { Question } from "@/data/questions";

/**
 * Answer-key corrections for Ranked, from a full audit of every Ranked question.
 * - remove: answers (by display name) that are wrong for the prompt.
 * - add: correct answers that were missing ("Display|alias" or a display name that already
 *   exists somewhere in the bank, so its aliases come along).
 * - prompt: a clearer prompt (e.g. bounty thresholds are inclusive).
 * - hint: a Ranked-specific hint override.
 * - drop: the question cannot be answered with 5+ verified answers, so Ranked skips it.
 * Only Ranked reads this; normal rounds are untouched.
 */
export type RankedCorrection = { remove?: string[]; add?: string[]; prompt?: string; hint?: string; drop?: boolean };

export const RANKED_CORRECTIONS: Record<string, RankedCorrection> = {
  "zoan": {
    "add": [
      "Ushi Ushi no Mi, Model: Gyuki|Gyuki|Ox-Ox Fruit, Model: Gyuki",
      "Tori Tori no Mi, Model: Itsumade|Itsumade|Bird-Bird Fruit, Model: Itsumade",
      "Buta Buta no Mi, Model: Fengxi|Fengxi|Pig-Pig Fruit, Model: Fengxi",
      "Uma Uma no Mi, Model: Bakotsu|Bakotsu|Horse-Horse Fruit, Model: Bakotsu",
      "Mushi Mushi no Mi, Model: Sandworm|Sandworm|Bug-Bug Fruit, Model: Sandworm"
    ],
    "remove": [
      "Batto Batto no Mi, Model: Vampire",
      "Tori Tori no Mi, Model: Nue"
    ]
  },
  "charlotte-family": {
    "add": [
      "Charlotte Newichi|Newichi",
      "Charlotte Newji|Newji",
      "Charlotte Newsan|Newsan",
      "Charlotte Newshi|Newshi",
      "Charlotte Newgo|Newgo",
      "Charlotte Broye|Broye|Charlotte Broyé",
      "Charlotte Prim|Prim",
      "Charlotte Wafers|Wafers"
    ]
  },
  "donquixote-family": {
    "remove": [
      "Diez Barrels"
    ],
    "add": [
      "Giolla"
    ]
  },
  "wano-characters": {
    "remove": [
      "Roronoa Zoro",
      "Kuina",
      "Koushirou",
      "Kunyun"
    ],
    "add": [
      "Tenguyama Hitetsu",
      "Kozuki Momonosuke",
      "Uzuki Tempura",
      "Fugetsu Omusubi",
      "Otsuru|Tsuru (Wano)"
    ]
  },
  "fishmen": {
    "remove": [
      "Sasaki",
      "Chimney",
      "Jack",
      "Big Pan"
    ]
  },
  "doctors": {
    "remove": [
      "Leo",
      "Dr. Indigo"
    ],
    "add": [
      "Kaya"
    ]
  },
  "celestial-dragons": {
    "remove": [
      "Nefertari Lily"
    ]
  },
  "q-impel-down": {
    "remove": [
      "Arlong",
      "Bluejam",
      "Morley",
      "Douglas Bullet"
    ]
  },
  "q-straw-hats": {
    "remove": [
      "Yamato",
      "Kozuki Momonosuke",
      "Kin'emon",
      "Pedro",
      "Laboon",
      "Zeus",
      "Going Merry",
      "Thousand Sunny"
    ]
  },
  "q-has-bounty": {
    "remove": [
      "Elizabello II",
      "Oimo",
      "Kashii",
      "Uta",
      "Stussy",
      "Gaimon",
      "Douglas Bullet",
      "Gild Tesoro"
    ],
    "add": [
      "Kelly Funk",
      "Bobby Funk",
      "Bepo",
      "Demaro Black",
      "Akainu",
      "Monkey D. Garp",
      "Koby",
      "Kizaru",
      "Fujitora",
      "Ryokugyu",
      "Little Oars Jr.",
      "Izou",
      "Porchemy",
      "Lip Doughty",
      "Bobbin",
      "Charlotte Mont-d'Or",
      "Trebol",
      "Diamante",
      "Pica",
      "Senor Pink",
      "Lao G",
      "Machvise",
      "Dellinger",
      "Gladius",
      "Rockstar",
      "Mikazuki",
      "Buchi",
      "Sham",
      "Jean Goen",
      "Boa Sandersonia",
      "Boa Marigold",
      "Nico Olvia",
      "Miss Monday",
      "Charlotte Lola"
    ]
  },
  "q-fought-luffy": {
    "remove": [
      "Diamante",
      "Ohm",
      "Shura",
      "Gan Fall",
      "Sugar",
      "Chew",
      "Pekoms",
      "Tamago",
      "Charlotte Galette",
      "Charlotte Amande",
      "Charlotte Mont-d'Or",
      "Jack",
      "Gild Tesoro",
      "Douglas Bullet",
      "Zephyr",
      "Shiki",
      "Eustass Kid",
      "Ryokugyu",
      "Vergo"
    ],
    "add": [
      "Pearl",
      "Chess",
      "Kuromarimo",
      "Chessmarimo",
      "Bartholomew Kuma",
      "Sentomaru",
      "Basilisk",
      "Dracule Mihawk",
      "Portgas D. Ace",
      "Sengoku",
      "Boa Hancock",
      "Kaku",
      "Gin",
      "Duval",
      "Monet"
    ]
  },
  "q-fought-zoro": {
    "remove": [
      "Kuro",
      "Jango",
      "Shura",
      "Smoker",
      "Absalom",
      "Kumadori",
      "Chew",
      "Gin",
      "Kalifa",
      "Yamato",
      "Who's-Who",
      "Jack",
      "Hyogoro",
      "Shimotsuki Ushimaru",
      "Daifugo",
      "Babanuki",
      "Satori",
      "Carrot",
      "Wanda",
      "Denjiro",
      "Kurozumi Kanjuro",
      "Kikunojo",
      "Picca",
      "Gladius",
      "Diamante",
      "Bellamy",
      "Nezumi",
      "Boodle"
    ],
    "add": [
      "Aokiji",
      "Donquixote Doflamingo",
      "Gecko Moria",
      "Arlong",
      "Buggy",
      "Queen"
    ]
  },
  "q-uses-sword": {
    "remove": [
      "Mr. 7",
      "Nero",
      "Orlumbus",
      "Tamago",
      "Douglas Bullet"
    ],
    "add": [
      "Arlong",
      "Ohm",
      "Squard",
      "King",
      "X Drake"
    ]
  },
  "q-royalty": {
    "remove": [
      "Sai",
      "Chinjao",
      "Nefertari Vivi"
    ],
    "add": [
      "Nefertari Lili",
      "Vinsmoke Sora",
      "Gloriosa",
      "Empress Tritoma"
    ]
  },
  "q-ate-fruit": {
    "remove": [
      "SSnake",
      "SHawk",
      "SBear",
      "SShark",
      "Gild Tesoro",
      "Douglas Bullet",
      "Figarland Shamrock"
    ],
    "add": [
      "Jozu",
      "Inazuma",
      "Blamenco",
      "Charlotte Opera",
      "Stussy",
      "S-Snake|S Snake",
      "S-Hawk|S Hawk",
      "S-Bear|S Bear",
      "S-Shark|S Shark",
      "Bellamy",
      "Kurozumi Semimaru",
      "Kurozumi Higurashi",
      "Killer",
      "Boa Sandersonia",
      "Boa Marigold",
      "Dalmatian",
      "Kabu",
      "Bian",
      "Minotaurus",
      "Minorhinoceros",
      "Minokoala",
      "Minozebra",
      "Minochihuahua",
      "Urban",
      "Biblo"
    ]
  },
  "q-haki": {
    "remove": [
      "Mont Blanc Noland",
      "Conis",
      "Charlotte Pudding",
      "Charlotte Brulee",
      "Carrot",
      "Wanda",
      "Shinobu",
      "Uta",
      "Zephyr",
      "Douglas Bullet"
    ],
    "add": [
      "Marguerite",
      "Joy Boy",
      "Benn Beckman",
      "Yasopp",
      "Lucky Roux"
    ]
  },
  "q-east-blue": {
    "remove": [
      "Monkey D. Garp",
      "Daddy Masterson"
    ],
    "add": [
      "Chabo"
    ]
  },
  "q-zoan-user": {
    "add": [
      "Boa Sandersonia",
      "Boa Marigold",
      "Drophy",
      "Dalmatian",
      "Tamago",
      "Pekoms",
      "Kabu",
      "Bian",
      "Minotaurus",
      "Minorhinoceros",
      "Minokoala",
      "Minozebra",
      "Minochihuahua",
      "Stussy"
    ]
  },
  "q-fire": {
    "remove": [
      "Roronoa Zoro"
    ]
  },
  "q-ice": {
    "remove": [
      "Usopp",
      "Franky"
    ],
    "add": [
      "Saint Ethanbaron V. Nusjuro"
    ]
  },
  "q-fly": {
    "remove": [
      "Sabo"
    ],
    "add": [
      "Jabra",
      "Blueno",
      "Fukurou",
      "Kumadori",
      "Kalifa",
      "Saint Ethanbaron V. Nusjuro"
    ]
  },
  "q-conqueror": {
    "remove": [
      "Koby"
    ],
    "add": [
      "Rocks D. Xebec",
      "Joy Boy"
    ]
  },
  "q-observation": {
    "remove": [
      "Helmeppo",
      "Conis",
      "Charlotte Pudding",
      "Charlotte Brulee"
    ],
    "add": [
      "Donquixote Doflamingo",
      "Dracule Mihawk"
    ]
  },
  "q-armament": {
    "remove": [
      "Carrot",
      "Kozuki Momonosuke",
      "Zephyr"
    ],
    "add": [
      "Marguerite",
      "Marco",
      "Jozu"
    ]
  },
  "q-animal-fruit": {
    "remove": [
      "Doc Q"
    ],
    "add": [
      "Stussy",
      "Pekoms"
    ]
  },
  "q-gun": {
    "remove": [
      "Gladius",
      "Trebol",
      "Pell",
      "Vinsmoke Judge",
      "Tamago",
      "Pacifista",
      "Daddy Masterson"
    ],
    "add": [
      "Saint Charlos",
      "Lassoo"
    ]
  },
  "q-staff": {
    "remove": [
      "Monet"
    ],
    "add": [
      "Mr. 4",
      "Mr. 9"
    ]
  },
  "q-martial-arts": {
    "remove": [
      "Tashigi"
    ],
    "add": [
      "Fisher Tiger"
    ]
  },
  "q-legendary-weapon": {
    "remove": [
      "Nami",
      "Usopp",
      "Yamato",
      "Charlotte Katakuri",
      "Charlotte Cracker",
      "Ryokugyu"
    ],
    "add": [
      "Kozuki Hiyori",
      "Loki",
      "Shiki"
    ]
  },
  "q-bounty-100m": {
    "prompt": "Name a character with a bounty of 100 million berries or more.",
    "remove": [
      "Elizabello II",
      "Leo",
      "Hajrudin",
      "Emporio Ivankov",
      "Yamato",
      "Charlotte Brulee"
    ],
    "add": [
      "Loki",
      "Little Oars Jr.",
      "Izou",
      "Akainu",
      "Monkey D. Garp",
      "Koby",
      "Kizaru",
      "Fujitora",
      "Ryokugyu"
    ]
  },
  "q-bounty-500m": {
    "prompt": "Name a character with a bounty of 500 million berries or more.",
    "remove": [
      "Byrnndi World"
    ],
    "add": [
      "Loki",
      "Charlotte Snack",
      "Who's-Who"
    ]
  },
  "q-bounty-1b": {
    "prompt": "Name a character with a bounty of 1 billion berries or more.",
    "add": [
      "Jack",
      "Loki",
      "Akainu",
      "Monkey D. Garp",
      "Kizaru",
      "Fujitora",
      "Ryokugyu"
    ]
  },
  "q-fought-admiral": {
    "remove": [
      "Kozuki Momonosuke",
      "Kin'emon",
      "Raizo",
      "Kawamatsu",
      "Denjiro",
      "Kikunojo",
      "Charlotte Cracker",
      "Donquixote Doflamingo",
      "Gol D. Roger",
      "Rocks D. Xebec",
      "Shiki",
      "Zephyr"
    ],
    "add": [
      "Yamato",
      "Belo Betty"
    ]
  },
  "q-fought-alongside": {
    "remove": [
      "Monkey D. Garp",
      "Shanks",
      "Pound"
    ],
    "add": [
      "Vinsmoke Reiju",
      "Vinsmoke Ichiji",
      "Vinsmoke Niji",
      "Vinsmoke Yonji",
      "Vinsmoke Judge",
      "Shinobu",
      "Duval"
    ]
  },
  "q-marine-encounter-loc": {
    "remove": [
      "Foosha Village",
      "Navarone"
    ],
    "add": [
      "Nanohana",
      "Rainbase",
      "Alubarna"
    ]
  },
  "q-poneglyph-loc": {
    "add": [
      "Tree of Knowledge",
      "Jaya",
      "Flower Capital"
    ]
  },
  "q-villain-ruled": {
    "remove": [
      "Egghead"
    ],
    "add": [
      "Totto Land",
      "Upper Yard",
      "Rainbase",
      "Flower Capital"
    ]
  },
  "q-bounty-increased": {
    "remove": [
      "Bartholomew Kuma",
      "Fisher Tiger",
      "Urouge",
      "Caribou",
      "Coribou",
      "Marco",
      "X Drake",
      "Sabo",
      "Portgas D. Ace",
      "Whitebeard",
      "Gol D. Roger"
    ],
    "add": [
      "Shanks"
    ]
  },
  "q-post-timeskip-bounty": {
    "remove": [
      "Leo",
      "Elizabello II",
      "Chinjao",
      "Blue Gilly"
    ],
    "add": [
      "Marshall D. Teach",
      "Loki",
      "Bellamy",
      "Izou",
      "Kaido",
      "Big Mom",
      "Shanks"
    ]
  },
  "q-commanders": {
    "remove": [
      "Dracule Mihawk",
      "Crocodile",
      "Charlotte Perospero"
    ],
    "add": [
      "Limejuice",
      "Bonk Punch",
      "Monster",
      "Building Snake",
      "Hongo",
      "Howling Gab"
    ]
  },
  "q-met-celestial": {
    "remove": [
      "Belo Betty"
    ],
    "add": [
      "Shanks",
      "Fujitora",
      "Ryokugyu",
      "Sentomaru",
      "Dorry",
      "Brogy",
      "York",
      "Atlas",
      "Lilith"
    ]
  },
  "q-marine-family": {
    "remove": [
      "Sabo",
      "Daddy Masterson",
      "Carol",
      "Jonathan",
      "Jessica"
    ]
  },
  "q-been-skypiea": {
    "remove": [
      "Bellamy"
    ]
  },
  "q-been-wano": {
    "add": [
      "Shanks",
      "Tenguyama Hitetsu",
      "Charlotte Smoothie",
      "Charlotte Daifuku",
      "Charlotte Mont-d'Or",
      "Charlotte Galette",
      "Charlotte Compote",
      "Charlotte Amande",
      "Charlotte Flampe",
      "Zeus",
      "Prometheus",
      "Napoleon",
      "Benn Beckman",
      "Lucky Roux",
      "Yasopp"
    ]
  },
  "q-oro-jackson": {
    "add": [
      "Kozuki Momonosuke",
      "Kozuki Hiyori"
    ]
  },
  "q-arc-arlong-park": {
    "remove": [
      "Jinbe",
      "Fisher Tiger"
    ]
  },
  "q-arc-jaya": {
    "remove": [
      "Lafitte"
    ],
    "add": [
      "MontBlancNoland",
      "Kalgara",
      "Mont Blanc Cricket",
      "Saint Jaygarcia Saturn",
      "Saint Marcus Mars",
      "Saint Topman Warcury",
      "Saint Ethanbaron V. Nusjuro",
      "Saint Shepherd Ju Peter"
    ]
  },
  "q-arc-skypiea": {
    "remove": [
      "Gol D. Roger",
      "Silvers Rayleigh",
      "Scopper Gaban"
    ],
    "add": [
      "Mont Blanc Noland",
      "Kalgara"
    ]
  },
  "q-arc-marineford": {
    "remove": [
      "Kong"
    ],
    "add": [
      "Gol D. Roger",
      "Squard",
      "Little Oars Jr."
    ]
  },
  "q-arc-punk-hazard": {
    "remove": [
      "Chadros Higelyges"
    ],
    "add": [
      "Brownbeard",
      "Dragon Number Thirteen"
    ]
  },
  "q-rocks-pirates": {
    "add": [
      "Streusen",
      "Gill Bastar",
      "Ganzui",
      "Silver Axe",
      "Ochoku"
    ]
  },
  "q-corrida-colosseum": {
    "remove": [
      "Dellinger",
      "Lao G",
      "Machvise",
      "Senor Pink"
    ],
    "add": [
      "Ucy",
      "Spartan",
      "Mummy",
      "Damask",
      "Acilia",
      "Tank Lepanto",
      "Meadows",
      "Rolling Logan",
      "Jean Ango"
    ]
  },
  "q-non-human": {
    "remove": [
      "Yamato",
      "Kaido",
      "Franky",
      "Jewelry Bonney",
      "Chimney",
      "Tamago"
    ],
    "add": [
      "Smiley",
      "Morgans",
      "Kokoro",
      "Pappag",
      "Camie",
      "Shyarly",
      "Den",
      "Onimaru",
      "Hihimaru",
      "Komachiyo",
      "Stronger",
      "Hattori",
      "Pierre",
      "Funkfreed",
      "Lassoo",
      "Momoo",
      "Chouchou",
      "Richie",
      "Zunesha",
      "Pekoms",
      "Wadatsumi",
      "Little Oars Jr.",
      "Oars",
      "Emet",
      "Napoleon",
      "Prometheus",
      "Zeus",
      "Kabu",
      "Bian",
      "Mansherry",
      "Leo",
      "Wanda",
      "Shishilian",
      "Nekomamushi",
      "Inuarashi",
      "Jarul",
      "Jorl",
      "Loki",
      "Kashii",
      "Oimo",
      "Hajrudin",
      "Brogy",
      "Dorry",
      "King",
      "Bartholomew Kuma",
      "Fisher Tiger",
      "Hody Jones",
      "Otohime",
      "Neptune",
      "Shirahoshi",
      "Arlong",
      "Karoo",
      "Laboon",
      "Bepo",
      "Pedro",
      "Carrot",
      "Brook",
      "Jinbe",
      "Tony Tony Chopper"
    ]
  },
  "q-tattoos": {
    "remove": [
      "Monkey D. Luffy",
      "Kozuki Oden",
      "Gild Tesoro"
    ],
    "add": [
      "Paulie",
      "Shioyaki",
      "Take",
      "Pisaro",
      "Kaneshiro",
      "Hammond",
      "Tansui",
      "Gyaro",
      "Macro",
      "Ripley",
      "Seto",
      "Kamakiri",
      "Yatappe",
      "Cho",
      "Tsunagoro",
      "Omasa",
      "Capone Bege",
      "Vito",
      "Gotti",
      "Ideo",
      "Boo",
      "Chinjao",
      "Sai",
      "Black Maria",
      "Who's-Who",
      "Akainu",
      "Nojiko",
      "Kalgara",
      "Wyper",
      "Urouge",
      "X Drake",
      "Bellamy",
      "Koala",
      "Boa Marigold",
      "Bluejam",
      "Kingdew",
      "Fossa",
      "Atmos",
      "Namur",
      "Curiel",
      "Babanuki",
      "Sarquiss",
      "Building Snake",
      "Tilestone",
      "Gambia",
      "Elizabello II",
      "Blue Gilly",
      "Gladius",
      "Wadatsumi",
      "Charlotte Praline",
      "Ginny",
      "Jean Bart",
      "Shimotsuki Yasuie",
      "Mont Blanc Cricket",
      "Neptune",
      "Boa Sandersonia",
      "Boa Hancock",
      "Vander Decken IX",
      "Ikaros Much",
      "Daruma",
      "Zeo",
      "Dosun",
      "Hody Jones",
      "Aladdin",
      "Fisher Tiger",
      "Chew",
      "Kuroobi",
      "Hatchan",
      "Arlong",
      "Ashura Doji",
      "Izou",
      "Denjiro",
      "Kin'emon",
      "Perona",
      "Loki",
      "Basil Hawkins",
      "Pica",
      "Sasaki",
      "Hyogoro",
      "Bartholomew Kuma",
      "Vinsmoke Reiju",
      "Emporio Ivankov",
      "Daz Bonez",
      "Jinbe",
      "Franky",
      "Marco",
      "Whitebeard",
      "Charlotte Katakuri",
      "Kaido",
      "Shanks",
      "Queen",
      "King",
      "Bartolomeo",
      "Big Mom",
      "Monkey D. Dragon",
      "Trafalgar Law",
      "Portgas D. Ace",
      "Nami"
    ]
  },
  "q-missing-limb": {
    "remove": [
      "Franky",
      "Zephyr"
    ],
    "add": [
      "Morgan",
      "Shiki",
      "Aokiji",
      "Nekomamushi",
      "Inuarashi",
      "Kikunojo",
      "Charlotte Perospero",
      "Kyros",
      "Eustass Kid",
      "Zeff",
      "Crocodile",
      "Shanks"
    ]
  },
  "q-first-mates": {
    "remove": [
      "Pekoms",
      "Zeo",
      "Pearl",
      "Richie"
    ],
    "add": [
      "Wire",
      "Heat",
      "Vito",
      "Daz Bonez",
      "Vergo",
      "Trebol",
      "Gambia",
      "Aladdin",
      "Sarquiss",
      "Gin",
      "Cabaji",
      "Shiryu",
      "Bepo",
      "Charlotte Katakuri",
      "King",
      "Marco",
      "Killer",
      "Benn Beckman",
      "Silvers Rayleigh",
      "Roronoa Zoro",
      "Jango",
      "Pedro",
      "Boo",
      "Charlotte Perospero"
    ]
  },
  "q-parents": {
    "remove": [
      "Diez Barrels",
      "Buckingham Stussy",
      "Gordon"
    ],
    "add": [
      "Tom",
      "Mother Carmel",
      "Kalgara",
      "Mont Blanc Noland",
      "Pagaya",
      "Makino",
      "Morgan",
      "Shanks",
      "Shimotsuki Kozaburo",
      "Koushirou",
      "Shimotsuki Yasuie",
      "Toto",
      "Didit",
      "Outlook III",
      "Saint Figarland Garling",
      "Scopper Gaban",
      "Ripley",
      "Harald",
      "Ida",
      "Charlotte Lola",
      "Charlotte Chiffon",
      "Capone Bege",
      "Saint Rosward",
      "Donquixote Homing",
      "Nico Olvia",
      "Whitebeard",
      "Sengoku",
      "Dr. Kureha",
      "Dr. Hiriluk",
      "Zeff",
      "Curly Dadan",
      "Bell-mere",
      "Clapp",
      "Ginny",
      "Bartholomew Kuma",
      "Riku Doldo III",
      "Scarlet",
      "Kyros",
      "Kozuki Sukiyaki",
      "Kozuki Toki",
      "Kozuki Oden",
      "Kaido",
      "Pound",
      "Big Mom",
      "Otohime",
      "Neptune",
      "Nefertari Titi",
      "Nefertari Cobra",
      "Vinsmoke Sora",
      "Vinsmoke Judge",
      "Banchina",
      "Yasopp",
      "Portgas D. Rouge",
      "Gol D. Roger",
      "Monkey D. Garp",
      "Monkey D. Dragon"
    ]
  },
  "q-food-fruits": {
    "remove": [
      "Ame Ame no Mi"
    ],
    "add": [
      "Baku Baku no Mi",
      "Tama Tama no Mi",
      "Gabu Gabu no Mi",
      "Juku Juku no Mi",
      "Kibi Kibi no Mi",
      "Bata Bata no Mi",
      "Kuri Kuri no Mi",
      "Kuku Kuku no Mi",
      "Pero Pero no Mi",
      "Bisu Bisu no Mi",
      "Mochi Mochi no Mi"
    ]
  },
  "q-substance-fruits": {
    "remove": [
      "Shibo Shibo no Mi",
      "Goru Goru no Mi",
      "Ame Ame no Mi",
      "Pasa Pasa no Mi",
      "Gutsu Gutsu no Mi",
      "Atsutsu no Mi",
      "Noko Noko no Mi",
      "Mosa Mosa no Mi",
      "Kachi Kachi no Mi",
      "Ami Ami no Mi",
      "Jara Jara no Mi",
      "Toro Toro no Mi"
    ],
    "add": [
      "Buki Buki no Mi",
      "Nui Nui no Mi",
      "Chiyu Chiyu no Mi",
      "Tama Tama no Mi",
      "Mira Mira no Mi",
      "Iba Iba no Mi",
      "Shima Shima no Mi",
      "Gabu Gabu no Mi",
      "Kuku Kuku no Mi",
      "Ori Ori no Mi",
      "Sabi Sabi no Mi",
      "Bata Bata no Mi",
      "Kuri Kuri no Mi",
      "Gunyo Gunyo no Mi",
      "Ishi Ishi no Mi",
      "Awa Awa no Mi",
      "Susu Susu no Mi",
      "Kira Kira no Mi",
      "Pero Pero no Mi",
      "Bisu Bisu no Mi",
      "Beta Beta no Mi",
      "Kibi Kibi no Mi",
      "Horu Horu no Mi",
      "Fude Fude no Mi",
      "Wara Wara no Mi",
      "Netsu Netsu no Mi",
      "Ito Ito no Mi",
      "Doru Doru no Mi",
      "Doku Doku no Mi",
      "Mochi Mochi no Mi",
      "Mori Mori no Mi",
      "Numa Numa no Mi",
      "Yuki Yuki no Mi",
      "Gasu Gasu no Mi",
      "Yami Yami no Mi",
      "Moku Moku no Mi",
      "Supa Supa no Mi",
      "Suna Suna no Mi",
      "Goro Goro no Mi",
      "Magu Magu no Mi",
      "Pika Pika no Mi",
      "Gomu Gomu no Mi",
      "Hie Hie no Mi",
      "Mera Mera no Mi"
    ]
  },
  "q-non-human-fruit-users": {
    "remove": [
      "Kaido",
      "Yamato",
      "Jack",
      "King",
      "Queen",
      "Black Maria",
      "Sasaki",
      "Bartholomew Kuma",
      "Morgans"
    ],
    "add": [
      "Minochihuahua",
      "Minozebra",
      "Minokoala",
      "Minorhinoceros",
      "Minotaurus",
      "Alpacaman",
      "Epoida",
      "Kabu",
      "Bian",
      "Mansherry",
      "Leo",
      "S-Shark",
      "S-Bear",
      "S-Hawk",
      "S-Snake",
      "Saint Shepherd Ju Peter",
      "Saint Ethanbaron V. Nusjuro",
      "Saint Topman Warcury",
      "Saint Marcus Mars",
      "Saint Jaygarcia Saturn",
      "Vander Decken IX",
      "Onimaru",
      "Tamago",
      "Pekoms",
      "Bunbuku",
      "Smiley",
      "Lassoo",
      "Funkfreed",
      "Pierre",
      "Stronger",
      "Sanjuan Wolf",
      "Morley",
      "Brook",
      "Tony Tony Chopper"
    ]
  },
  "q-marine-wg-swordsmen": {
    "remove": [
      "Ryokugyu"
    ],
    "add": [
      "S-Hawk",
      "Nero",
      "Maynard",
      "Stainless",
      "Ripper",
      "Tokikake",
      "Gion",
      "Shiryu",
      "Figarland Shamrock",
      "Saint Figarland Garling",
      "Saint Ethanbaron V. Nusjuro",
      "Spandam",
      "Kaku",
      "Bogard",
      "Helmeppo",
      "T-Bone",
      "Bastille",
      "Onigumo",
      "Momonga",
      "Aokiji",
      "Kizaru",
      "Tashigi",
      "Fujitora"
    ]
  },
  "q-straw-hat-homelands": {
    "remove": [
      "Florian Triangle"
    ],
    "add": [
      "Ryugu Kingdom",
      "Fish-Man Island",
      "South Blue",
      "Water 7",
      "West Blue",
      "Ohara",
      "Baratie",
      "North Blue",
      "Germa Kingdom",
      "Gecko Islands",
      "Syrup Village",
      "Oykot Kingdom",
      "Conomi Islands",
      "Cocoyasi Village",
      "Shimotsuki Village",
      "East Blue",
      "Dawn Island",
      "Foosha Village"
    ]
  },
  "q-graded-swords": {
    "remove": [
      "Portgas D. Ace",
      "Yakuza Kasen"
    ],
    "add": [
      "Durandal",
      "Konpira",
      "Same-kiri Bocho",
      "Sukesan",
      "Soto Muso",
      "Shirauo",
      "Kogarashi",
      "Oto",
      "Kashu",
      "Shigure",
      "Yubashiri",
      "Ame no Habakiri",
      "Nidai Kitetsu",
      "Shodai Kitetsu",
      "Murakumogiri",
      "Yoru",
      "Shusui",
      "Sandai Kitetsu",
      "Enma",
      "Wado Ichimonji"
    ]
  },
  "q-haki-rokushiki-list": {
    "add": [
      "Jugon Ogi: Fukuro Dataki",
      "Kami-e: Zanshin",
      "Kami-e: Slime",
      "Kami-e: Bushin",
      "Shishi Shigan",
      "Shinaru Shigan: Whip",
      "Kyoku Bigan: Kirimanjaro",
      "Gekko Jusshigan",
      "Rankyaku: Lupus Fall",
      "Rankyaku: Renge",
      "Rankyaku: Kiri Shigure",
      "Rankyaku: Ran",
      "Rankyaku: Shuriken",
      "Rankyaku: Sen",
      "Tekkai: Mushikaku",
      "Tekkai: Dama",
      "Tekkai: Rin",
      "Tekkai: Sai",
      "Tekkai: Go",
      "Tekkai: Utsugi",
      "Tekkai Kenpo",
      "Gagan",
      "Jugon",
      "Bigan",
      "Shigan: Oren",
      "Shigan: Madara",
      "Rankyaku: Hakurai",
      "Rankyaku: Gaicho",
      "Rankyaku: Amane Dachi",
      "Sai Dai Rin: Rokuogan",
      "Shugan",
      "Jusshigan",
      "Tobu Shigan",
      "Kamisori",
      "Seimei Kikan",
      "Observation Killing",
      "Hardening",
      "Emission",
      "Internal Destruction",
      "Rokuogan",
      "Shigan",
      "Rankyaku",
      "Tekkai",
      "Geppo",
      "Soru",
      "Conqueror's Coating",
      "Future Sight",
      "Ryuo",
      "Conqueror's Haki",
      "Armament Haki",
      "Observation Haki"
    ]
  },
  "q-kingdoms-nations": {
    "remove": [
      "Mary Geoise"
    ],
    "add": [
      "Flevance",
      "Elbaph",
      "Totto Land",
      "Amazon Lily",
      "Mokomo Dukedom",
      "Oykot Kingdom",
      "Evil Black Drum Kingdom",
      "Mogaro Kingdom",
      "Tajine Kingdom",
      "Shishano Kingdom",
      "Roshwan Kingdom",
      "Rommel Kingdom",
      "Vodka Kingdom",
      "Ballywood Kingdom",
      "Briss Kingdom",
      "Lvneel Kingdom",
      "Tehna Gehna Kingdom",
      "Torino Kingdom",
      "Kamabakka Kingdom",
      "Lulusia Kingdom",
      "Sorbet Kingdom",
      "Kano Country",
      "Prodence Kingdom",
      "Germa Kingdom",
      "Tontatta Kingdom",
      "Ryugu Kingdom",
      "Goa Kingdom",
      "Sakura Kingdom",
      "Drum Kingdom",
      "Wano Country",
      "Dressrosa",
      "Alabasta"
    ]
  },
  "q-water7-enies-locations": {
    "remove": [
      "St. Poplar",
      "Pucci",
      "San Faldo"
    ],
    "add": [
      "Bridge of Hesitation",
      "Gates of Justice",
      "Tower of Law",
      "Enies Lobby Main Island",
      "Judicial Island",
      "Scrap Island",
      "Blue Station",
      "Shift Station",
      "Franky House",
      "Galley-La Headquarters",
      "Enies Lobby",
      "Water 7"
    ]
  },
  "q-baratie-arlong-characters": {
    "remove": [
      "Jinbe",
      "Fisher Tiger"
    ],
    "add": [
      "Pudding Pudding",
      "Nako",
      "Nezumi",
      "Genzo",
      "Nojiko",
      "Bell-mere",
      "Momoo",
      "Chew",
      "Kuroobi",
      "Hatchan",
      "Arlong",
      "Yosaku",
      "Johnny",
      "Carne",
      "Patty",
      "Fullbody",
      "Pearl",
      "Gin",
      "Don Krieg",
      "Dracule Mihawk",
      "Zeff",
      "Sanji",
      "Usopp",
      "Nami",
      "Roronoa Zoro",
      "Monkey D. Luffy"
    ]
  },
  "q-emperor-crews": {
    "remove": [
      "Oniwabanshu",
      "Mimawarigumi"
    ],
    "add": [
      "Spade Pirates",
      "Straw Hat Grand Fleet's Seventh Ship",
      "Straw Hat Grand Fleet's Sixth Ship",
      "Straw Hat Grand Fleet's Fifth Ship",
      "Straw Hat Grand Fleet's Fourth Ship",
      "Straw Hat Grand Fleet's Third Ship",
      "Straw Hat Grand Fleet's Second Ship",
      "Straw Hat Grand Fleet's First Ship",
      "Red Hair Pirates' Senior Officers",
      "Whitebeard Pirates' Division Commanders",
      "Straw Hat Grand Fleet",
      "Waiters",
      "Pleasures",
      "Gifters",
      "Shinuchi",
      "Numbers",
      "Charlotte Family",
      "Whitebeard's 16th Division",
      "Whitebeard's 15th Division",
      "Whitebeard's 14th Division",
      "Whitebeard's 13th Division",
      "Whitebeard's 12th Division",
      "Whitebeard's 11th Division",
      "Whitebeard's 10th Division",
      "Whitebeard's 9th Division",
      "Whitebeard's 8th Division",
      "Whitebeard's 7th Division",
      "Whitebeard's 6th Division",
      "Whitebeard's 5th Division",
      "Whitebeard's 4th Division",
      "Whitebeard's 3rd Division",
      "Whitebeard's 2nd Division",
      "Whitebeard's 1st Division",
      "Yonta Maria Grand Fleet",
      "New Giant Warrior Pirates",
      "Tontatta Pirates",
      "Ideo Pirates",
      "Happo Navy",
      "Barto Club",
      "Beautiful Pirates",
      "Ten Titanic Captains",
      "Tobiroppo",
      "All-Stars",
      "Buggy's Delivery",
      "Cross Guild",
      "Blackbeard Pirates",
      "Beast Pirates",
      "Big Mom Pirates",
      "Red Hair Pirates",
      "Whitebeard Pirates",
      "Straw Hat Pirates"
    ]
  },
  "q-marine-admirals-fleet": {
    "add": [
      "Monkey D. Garp",
      "Tokikake",
      "Gion",
      "Kong",
      "Sengoku",
      "Ryokugyu",
      "Fujitora",
      "Kizaru",
      "Aokiji",
      "Akainu"
    ],
    "remove": [
      "Zephyr"
    ]
  },
  "q-alabasta-combatants": {
    "add": [
      "Miss Saturday",
      "Mr. 12",
      "Miss Thursday",
      "Miss Tuesday",
      "Mr. 10",
      "Mr. 6",
      "Miss Mother's Day",
      "Hikoichi",
      "Kentauros",
      "Bourbon Jr.",
      "Cowboy",
      "Ivan X",
      "Stomp",
      "Barrel",
      "Arrow",
      "Brahm",
      "Hyota",
      "Mr. Beans",
      "Miss Catherina",
      "Terracotta",
      "Banchi",
      "Mr. 11",
      "Miss Father's Day",
      "Mr. 7",
      "Miss Friday",
      "Mr. 13",
      "Lassoo",
      "Miss Monday",
      "Mr. 9",
      "Miss Valentine",
      "Mr. 5",
      "Miss Merry Christmas",
      "Mr. 4",
      "Miss Goldenweek",
      "Miss Doublefinger",
      "Karoo",
      "Igaram",
      "Chaka",
      "Pell",
      "Daz Bonez",
      "Vivi",
      "Bon Clay",
      "Nico Robin",
      "Crocodile"
    ]
  },
  "q-straw-hat-mentor": {
    "hint": "Mentors and island helpers during the two-year separation.",
    "add": [
      "Shanba",
      "Elizabeth",
      "Caroline",
      "Koala",
      "Sabo",
      "Monkey D. Dragon",
      "Perona",
      "Haredas",
      "Heracles",
      "Emporio Ivankov",
      "Dracule Mihawk",
      "Silvers Rayleigh",
      "Dr. Vegapunk"
    ]
  },
  "q-straw-hat-epithets": {
    "add": [
      "Iron Man",
      "Humming",
      "Fifth Emperor",
      "Light of the Revolution",
      "Cyborg",
      "Cotton Candy Lover",
      "Knight of the Sea",
      "Soul King",
      "Devil Child",
      "God",
      "Black Leg",
      "Cat Burglar",
      "Pirate Hunter",
      "Straw Hat"
    ]
  },
  "q28-bounty-under-250m": {
    "remove": [
      "Hibari",
      "Mont Blanc Cricket",
      "Fullbody"
    ],
    "add": [
      "Jean Goen",
      "Demaro Black",
      "Sham",
      "Buchi",
      "Roshio",
      "Mikazuki",
      "Gyro",
      "Bepo",
      "Rockstar",
      "Hajrudin",
      "Orlumbus",
      "Ideo",
      "Sarquiss",
      "Marianne",
      "Daz Bonez",
      "Drophy",
      "Babe",
      "Zala",
      "Mikita",
      "Gem",
      "Bentham",
      "Galdino",
      "Gladius",
      "Dellinger",
      "Machvise",
      "Lao G",
      "Senor Pink",
      "Suleiman",
      "Pica",
      "Diamante",
      "Trebol",
      "Charlotte Mont-d'Or",
      "Bobbin",
      "Gotti",
      "Vito",
      "Lip Doughty",
      "Albion",
      "Brownbeard",
      "Foxy",
      "Gin",
      "Fisher Tiger",
      "Squard",
      "Sai",
      "X Drake",
      "Coribou",
      "Caribou",
      "Killer",
      "Bartolomeo",
      "Bellamy",
      "Bluejam",
      "Porchemy",
      "Jango",
      "Mohji",
      "Cabaji",
      "Arlong",
      "Don Krieg",
      "Kuro",
      "Alvida",
      "Higuma",
      "Tony Tony Chopper"
    ]
  },
  "q-smokers": {
    "add": [
      "Black Maria",
      "Curly Dadan",
      "Hyogoro",
      "Shyarly",
      "Capone Bege",
      "Paulie",
      "Shakuyaku",
      "Hina",
      "Donquixote Rosinante",
      "Benn Beckman",
      "Crocodile",
      "Smoker",
      "Sanji",
      "Shiryu",
      "Queen",
      "Pedro",
      "Bell-mere",
      "Shiki",
      "Wyper",
      "Yamakaji",
      "Onigumo",
      "Vito",
      "Gotti"
    ],
    "remove": [
      "Daddy Masterson"
    ]
  },
  "q-smile-users": {
    "add": [
      "Ginrummy",
      "Madilloman",
      "Alpacaman",
      "Mouseman",
      "Batman",
      "Gazalleman",
      "Dobon",
      "Sheepshead",
      "Speed",
      "Holdem",
      "Killer",
      "Kozuki Momonosuke",
      "Bao Huang",
      "Sarahebi",
      "Fourtricks",
      "Hamlet",
      "Briscola",
      "Mizerka",
      "Poker",
      "Solitaire",
      "Toko",
      "Shimotsuki Yasuie"
    ]
  },
  "q-supreme-blades": {
    "drop": true
  },
  "q-roger-objects": {
    "remove": [
      "Ace",
      "Giant Egg"
    ],
    "add": [
      "Ace|Roger's Sword|Roger's sword Ace",
      "Roger's Bounty Poster|Roger's Wanted Poster|Roger's Bounty"
    ]
  },
  "devil-fruits": {
    "hint": "Paramecia, Zoan, Logia, Ancient Zoan, or Mythical Zoan. Japanese or English names count.",
    "add": [
      "Hito Hito no Mi, Model: Nika",
      "Gyuki|Ushi Ushi no Mi, Model: Gyuki",
      "Itsumade|Tori Tori no Mi, Model: Itsumade",
      "Fengxi|Buta Buta no Mi, Model: Fengxi",
      "Bakotsu|Uma Uma no Mi, Model: Bakotsu",
      "Sandworm|Mushi Mushi no Mi, Model: Sandworm"
    ],
    "remove": [
      "Goru Goru no Mi",
      "Hiso Hiso no Mi",
      "Kachi Kachi no Mi",
      "Mini Mini no Mi",
      "Atsu Atsu no Mi",
      "Noko Noko no Mi",
      "Ami Ami no Mi",
      "Modo Modo no Mi",
      "Mosa Mosa no Mi",
      "Pasa Pasa no Mi",
      "Toro Toro no Mi",
      "Ame Ame no Mi",
      "Kone Kone no Mi",
      "Moa Moa no Mi",
      "Peto Peto no Mi",
      "Gutsu Gutsu no Mi",
      "Jara Jara no Mi",
      "Raki Raki no Mi",
      "Bijo Bijo no Mi",
      "Batto Batto no Mi, Model: Vampire",
      "Tori Tori no Mi, Model: Nue"
    ]
  },
  "beast-pirates": {
    "add": [
      "Jaki",
      "Gokki",
      "Nangi"
    ]
  },
  "q-marines": {
    "add": [
      "Isuka",
      "Diez Barrels"
    ],
    "remove": [
      "Zephyr",
      "Ain",
      "Binz",
      "Jonathan"
    ]
  },
  "q-female": {
    "add": [
      "Isuka",
      "Curly Dadan",
      "Whitey Bay",
      "Catarina Devon",
      "Nefertari Lili",
      "Sadie",
      "Domino",
      "Jora",
      "Giolla"
    ],
    "remove": [
      "Carina",
      "Baccarat",
      "Ann",
      "Apis",
      "Jessica",
      "Ain"
    ]
  },
  "q-wears-hat": {
    "add": [
      "Van Augur",
      "Kaku"
    ]
  },
  "q-imprisoned": {
    "add": [
      "Jewelry Bonney",
      "Mansherry"
    ],
    "remove": [
      "Douglas Bullet"
    ]
  },
  "q-transform-fruit": {
    "add": [
      "Kira Kira no Mi",
      "Mochi Mochi no Mi"
    ],
    "remove": [
      "Batto Batto no Mi, Model: Vampire",
      "Tori Tori no Mi, Model: Nue"
    ]
  },
  "q-body": {
    "add": [
      "Bellamy",
      "Jewelry Bonney"
    ]
  },
  "q-fists": {
    "add": [
      "Eustass Kid"
    ]
  },
  "q-non-sword-weapon": {
    "add": [
      "Sabo",
      "Kalifa",
      "Kujaku",
      "Saint Shepherd Sommers",
      "Pearl",
      "Sentomaru",
      "Sasaki",
      "Gecko Moria",
      "Baby 5",
      "Vito",
      "Gotti",
      "Pekoms",
      "Babanuki",
      "Caribou",
      "Hody Jones",
      "Gan Fall",
      "Shura",
      "Braham"
    ]
  },
  "q-spear": {
    "add": [
      "Edward Weevil",
      "Sasaki",
      "Saldeath",
      "Wire",
      "Ikaros Much",
      "Kalgara",
      "Kamakiri",
      "Boa Marigold",
      "Saint Rimoshifu Killingham"
    ]
  },
  "q-named-attack": {
    "add": [
      "Scratchmen Apoo",
      "Basil Hawkins",
      "X Drake",
      "Capone Bege",
      "Urouge",
      "Bellamy",
      "Koala",
      "Hack",
      "Zeff",
      "Shiki",
      "Pearl"
    ]
  },
  "q-fought-yonko": {
    "add": [
      "Big Mom",
      "Kaido"
    ]
  },
  "q-visited-islands": {
    "add": [
      "Sakura Kingdom",
      "Angel Island"
    ],
    "remove": [
      "Omatsuri Island",
      "Mecha Island",
      "Asuka Island",
      "Gran Tesoro",
      "Silver Mine",
      "Navarone",
      "Elegia"
    ]
  },
  "q-grand-line": {
    "add": [
      "Fish-Man Island",
      "Angel Island",
      "Erumalu",
      "Katorea"
    ],
    "remove": [
      "Navarone"
    ]
  },
  "q-new-world": {
    "add": [
      "Totto Land",
      "Tontatta Kingdom",
      "Labophase",
      "Fabriophase"
    ],
    "remove": [
      "Gran Tesoro"
    ]
  },
  "q-water7-saga-loc": {
    "add": [
      "Banaro Island",
      "Marineford",
      "Mary Geoise",
      "Ohara"
    ]
  },
  "q-summit-saga-loc": {
    "add": [
      "Tequila Wolf",
      "Mary Geoise",
      "Calm Belt",
      "Foosha Village"
    ]
  },
  "q-emperors-saga-loc": {
    "add": [
      "Totto Land",
      "Germa Kingdom",
      "Goa Kingdom",
      "Skull Dome"
    ]
  },
  "q-villain-fight-loc": {
    "add": [
      "Water 7",
      "Sabaody Archipelago",
      "Wano Country",
      "Kuri",
      "Biscuits Island",
      "Whole Cake Chateau"
    ]
  },
  "q-prison-loc": {
    "add": [
      "Level 5.5|Newkama Land"
    ]
  },
  "q-destroyed-loc": {
    "add": [
      "Yuba",
      "Mokomo Dukedom",
      "Kuraigana Island"
    ]
  },
  "q-reunion-loc": {
    "add": [
      "Skypiea",
      "Egghead",
      "Elbaph",
      "Upper Yard",
      "Alubarna",
      "Rainbase"
    ]
  },
  "q-pirate-ship": {
    "add": [
      "Mini Merry II",
      "Shark Submerge III",
      "Rumbar Pirates Ghost Ship",
      "Blackbeard's Log Raft"
    ]
  },
  "q-den-den": {
    "add": [
      "Baby Den Den Mushi|Mini Den Den Mushi|Small Den Den Mushi",
      "Black Den Den Mushi|Wiretap Den Den Mushi",
      "Projector Den Den Mushi|Projection Den Den Mushi|Screen Den Den Mushi",
      "Golden Den Den Mushi|Buster Call Den Den Mushi"
    ]
  },
  "q-grand-line-travel": {
    "add": [
      "Rocketman",
      "Thousand Sunny",
      "Going Merry",
      "Polar Tang",
      "New World Log Pose|Three-Needle Log Pose|3 Needle Log Pose",
      "Marine Warship|Warship|Battleship"
    ]
  },
  "q-seastone-item": {
    "add": [
      "Seastone chains|Seastone chain|Kairoseki chains"
    ],
    "remove": [
      "Battle Smasher"
    ]
  },
  "q-straw-hat-items": {
    "add": [
      "Black Kabuto",
      "Impact Dial",
      "Flame Dial",
      "Mini Merry II",
      "Shark Submerge III",
      "General Franky"
    ]
  },
  "q-vegapunk-tech": {
    "add": [
      "Satellites|Vegapunk's Satellites|Vegapunk Satellites"
    ]
  },
  "q-sibling": {
    "add": [
      "Sham",
      "Buchi"
    ],
    "remove": [
      "Musshuru"
    ]
  },
  "q-arc-orange-town": {
    "add": [
      "Carrot|Ninjin",
      "Onion|Tamanegi",
      "Pepper|Piiman"
    ]
  },
  "q-east-blue-characters": {
    "add": [
      "Carrot|Ninjin",
      "Onion|Tamanegi",
      "Pepper|Piiman"
    ]
  },
  "q-d-clan": {
    "add": [
      "Clou D. Clover|Professor Clover",
      "Trafalgar Lami|Trafalgar D. Water Lami"
    ]
  },
  "q-facial-hair": {
    "add": [
      "Brownbeard"
    ],
    "remove": [
      "Zephyr"
    ]
  },
  "q-arc-romance-dawn": {
    "add": [
      "Carrot|Ninjin",
      "Onion|Tamanegi",
      "Limejuice",
      "Bonk Punch",
      "Monster",
      "Building Snake",
      "Hongo",
      "Howling Gab"
    ]
  },
  "q-baroque": {
    "add": [
      "Mr. 6",
      "Miss Mother's Day"
    ]
  },
  "q-cp": {
    "add": [
      "CP0",
      "Cipher Pol Aigis-0"
    ],
    "remove": [
      "Funkfreed"
    ]
  },
  "q-pre-post-skip": {
    "add": [
      "Marshall D. Teach",
      "Donquixote Doflamingo"
    ]
  },
  "q-fought-wg": {
    "add": [
      "Shimotsuki Ryuma",
      "Rocks D. Xebec"
    ]
  },
  "q-arc-baratie": {
    "add": [
      "Moodie"
    ]
  },
  "q-arc-loguetown": {
    "add": [
      "Ipponmatsu"
    ],
    "remove": [
      "Daddy Masterson"
    ]
  },
  "q-arc-drum-island": {
    "add": [
      "Marshall D. Teach",
      "Thalassa Lucas"
    ]
  },
  "q-arc-water7": {
    "add": [
      "T-Bone",
      "Aokiji"
    ]
  },
  "q-arc-enies-lobby": {
    "add": [
      "Going Merry",
      "Aokiji"
    ]
  },
  "q-arc-thriller-bark": {
    "add": [
      "Risky Brothers",
      "Captain John",
      "Spider Mice"
    ]
  },
  "q-arc-sabaody": {
    "add": [
      "Devil Dias",
      "Faust",
      "Disco"
    ]
  },
  "q-arc-amazon-lily": {
    "add": [
      "Fisher Tiger",
      "Portgas D. Ace"
    ]
  },
  "q-arc-fishman": {
    "add": [
      "Gol D. Roger",
      "Whitebeard",
      "Silvers Rayleigh"
    ]
  },
  "q-arc-dressrosa": {
    "add": [
      "Kyuin",
      "Kelly Funk",
      "Bobby Funk"
    ]
  },
  "q-arc-zou": {
    "add": [
      "Caesar Clown",
      "Zunesha"
    ]
  },
  "q-arc-wci": {
    "add": [
      "Noble Croc",
      "Charlotte Wafers",
      "Charlotte Broye"
    ]
  },
  "q-arc-egghead": {
    "add": [
      "Connie",
      "Clapp",
      "Bekori",
      "Alpha"
    ]
  },
  "q-arc-elbaph": {
    "add": [
      "Krebs",
      "Hilmgard",
      "Muginn",
      "Iscat",
      "Cerberus"
    ]
  },
  "q-straw-hat-fleet": {
    "add": [
      "Farul",
      "Columbus"
    ]
  },
  "q-roger-pirates": {
    "add": [
      "Momonora",
      "Moon Isaac Jr."
    ],
    "remove": [
      "Douglas Bullet"
    ]
  },
  "q-cross-guild": {
    "add": [
      "Sarquiss",
      "Funan Bros"
    ]
  },
  "q-heart-kid-pirates": {
    "add": [
      "Faust",
      "Bubblegum",
      "Dive",
      "Gig",
      "Hakugan",
      "Clione",
      "Uni",
      "Ikkaku"
    ]
  },
  "q-big-mom-pirates": {
    "add": [
      "Caesar Clown",
      "Charlotte Chiffon",
      "Charlotte Lola"
    ]
  },
  "q-sun-arlong-pirates": {
    "add": [
      "Den",
      "Kaneshiro",
      "Shioyaki",
      "Take",
      "Pisaro"
    ]
  },
  "q-foxy-buggy-pirates": {
    "add": [
      "Sonie",
      "Gina",
      "Chiqicheetah"
    ]
  },
  "q-galley-franky": {
    "add": [
      "Schollzo",
      "Kop",
      "Kiev",
      "Tamagon"
    ]
  },
  "q-akazaya": {
    "add": [
      "Shinobu"
    ]
  },
  "q-vegapunk-mads": {
    "add": [
      "Buckingham Stussy"
    ]
  },
  "q-seraphim-pacifista": {
    "add": [
      "Pacifista Mark III",
      "PX-7",
      "PX-5",
      "PX-4",
      "PX-1",
      "PX-0"
    ]
  },
  "q-sword-members": {
    "add": [
      "Doll"
    ]
  },
  "q-kuja-pirates": {
    "add": [
      "Empress Tritoma",
      "Shakuyaku"
    ]
  },
  "q-skypiea-shandia": {
    "add": [
      "Isa",
      "Warashi",
      "Mayushika"
    ]
  },
  "q-tontatta": {
    "add": [
      "Nubon",
      "Maujii",
      "Chao",
      "Inhel",
      "Cotton",
      "Bobomba",
      "Bomba"
    ]
  },
  "q-vice-admirals": {
    "add": [
      "Borsalino",
      "Sakazuki",
      "Kuzan",
      "T-Bone",
      "Kadar",
      "Cancer",
      "Mozambia",
      "Hound",
      "Urban",
      "Tosa",
      "Pomsky",
      "Guillotine",
      "Red King",
      "Bluegrass",
      "Doll",
      "Tokikake",
      "Gion",
      "Maynard",
      "Stainless",
      "Comil",
      "Ronse",
      "Lacroix",
      "John Giant",
      "Dalmatian",
      "Bastille",
      "Yamakaji",
      "Strawberry",
      "Doberman",
      "Onigumo",
      "Vergo",
      "Saul"
    ],
    "remove": [
      "Jonathan"
    ]
  },
  "q-elders-holy-knights": {
    "add": [
      "Imu"
    ]
  },
  "q-black-cat-krieg": {
    "add": [
      "Hustle",
      "Ideaman",
      "Nugire Yainu"
    ]
  },
  "q-supernova-crews-allies": {
    "add": [
      "Capone Pez",
      "Charlotte Chiffon",
      "Vito",
      "Gotti",
      "Faust",
      "Bubblegum",
      "Dive",
      "Gig",
      "Hakugan",
      "Clione",
      "Uni",
      "Ikkaku"
    ]
  },
  "q-god-valley": {
    "add": [
      "Monkey D. Dragon",
      "Gill Bastar",
      "Ganzui",
      "Silver Axe",
      "Ochoku",
      "Buckingham Stussy",
      "Gloriosa",
      "Bogard",
      "Scopper Gaban",
      "Silvers Rayleigh",
      "Shanks"
    ]
  },
  "q-film-special-chars": {
    "drop": true
  },
  "q-signature-laugh": {
    "add": [
      "Satori",
      "Fukurou",
      "Kumadori",
      "Jabra",
      "Spandam",
      "Charlotte Perospero",
      "Charlotte Brulee",
      "Scratchmen Apoo",
      "Kawamatsu",
      "Queen",
      "Kurozumi Orochi",
      "Caribou",
      "Hody Jones",
      "Vander Decken IX",
      "Hajrudin",
      "Brogy",
      "Dorry",
      "Killer",
      "Diamante",
      "Trebol",
      "Pica",
      "Kokoro",
      "Wapol",
      "Foxy",
      "Catarina Devon",
      "Vasco Shot",
      "Avalo Pizarro",
      "Jesus Burgess",
      "Emporio Ivankov",
      "Buggy",
      "Arlong",
      "Dr. Hogback",
      "Jinbe",
      "Jaguar D. Saul",
      "Caesar Clown",
      "Perona",
      "Gecko Moria",
      "Enel",
      "Crocodile",
      "Monkey D. Luffy",
      "Donquixote Doflamingo",
      "Kaido",
      "Big Mom",
      "Marshall D. Teach",
      "Whitebeard",
      "Brook"
    ]
  },
  "q-glasses-goggles": {
    "add": [
      "Ginrummy",
      "Hyougorou",
      "York",
      "Porche",
      "Mozu",
      "Mashira",
      "Lulis",
      "Leo",
      "Kiev",
      "Girarin",
      "Chao",
      "Capote",
      "Sarquiss",
      "Domino",
      "Shura",
      "Ohm",
      "Dr. Kureha",
      "Saint Figarland Garling",
      "Saint Ethanbaron V. Nusjuro",
      "Tamago",
      "Pekoms",
      "Queen",
      "Inazuma",
      "Shaka",
      "Atlas",
      "Lilith",
      "Belo Betty",
      "Lindbergh",
      "Koala",
      "Sabo",
      "Helmeppo",
      "Brannew",
      "Hina",
      "Van Augur",
      "Vergo",
      "Killer Whale",
      "Lily",
      "Kotori",
      "Hotori",
      "Creele",
      "Kobato",
      "Caroline",
      "Belladonna",
      "Asuwa",
      "Miss Friday",
      "Mr. 13",
      "Wanze",
      "Bakkin",
      "Bobby Funk",
      "Trebol",
      "Gladius",
      "Senor Pink",
      "Lao G",
      "Sugar",
      "Monet",
      "Scratchmen Apoo",
      "Killer",
      "Dr. Hogback",
      "Iceburg",
      "Paulie",
      "Kalifa",
      "Mr. 5",
      "Galdino",
      "Jango",
      "Kuro",
      "Smoker",
      "Giolla",
      "Jabra",
      "Koza",
      "Baby 5",
      "Lucky Roux",
      "Eustass Kid",
      "Franky",
      "Aokiji",
      "Kizaru",
      "Sengoku",
      "Silvers Rayleigh",
      "Crocus",
      "Brook",
      "Nico Robin",
      "Bartholomew Kuma",
      "Koby",
      "Tashigi",
      "Usopp",
      "Donquixote Doflamingo"
    ]
  },
  "q-scarred": {
    "add": [
      "Jean Bart",
      "Shiki",
      "Zeff",
      "Yorki",
      "Squard",
      "Hongo",
      "Shishilian",
      "Jarul",
      "Harald",
      "Tamago",
      "Oars",
      "Shimotsuki Ryuma",
      "Dr. Hogback",
      "Hody Jones",
      "Fisher Tiger",
      "Pell",
      "Koza",
      "Genzo",
      "Morgan",
      "Doberman",
      "Magellan",
      "Inazuma",
      "Spandam",
      "Jabra",
      "Ashura Doji",
      "Raizo",
      "Who's-Who",
      "X Drake",
      "Chinjao",
      "Riku Doldo III",
      "Kyros",
      "Bellamy",
      "Jaguar D. Saul",
      "Pedro",
      "Nekomamushi",
      "Inuarashi",
      "Charlotte Perospero",
      "Charlotte Cracker",
      "Loki",
      "Sentomaru",
      "Saint Jaygarcia Saturn",
      "Jesus Burgess",
      "Benn Beckman",
      "Scopper Gaban",
      "Killer",
      "Brook",
      "Franky",
      "Bartholomew Kuma",
      "Rob Lucci",
      "Smoker",
      "Kozuki Oden",
      "Eustass Kid",
      "Charlotte Katakuri",
      "Koby",
      "Monkey D. Dragon",
      "Silvers Rayleigh",
      "Monkey D. Garp",
      "Fujitora",
      "Aokiji",
      "Akainu",
      "Jinbe",
      "Crocodile",
      "Kaido",
      "Whitebeard",
      "Sabo",
      "Shanks",
      "Roronoa Zoro",
      "Monkey D. Luffy"
    ],
    "remove": [
      "Zephyr",
      "Douglas Bullet"
    ]
  },
  "q-masked": {
    "add": [
      "Saint Rimoshifu Killingham",
      "Gunko",
      "Bobbin",
      "Pandaman",
      "Wapol",
      "Gan Fall",
      "Ohm",
      "Satori",
      "Bastille",
      "Morgan",
      "Helmeppo",
      "Atlas",
      "Shaka",
      "Kozuki Sukiyaki",
      "Bao Huang",
      "Who's-Who",
      "Page One",
      "Ulti",
      "Pica",
      "Gladius",
      "Charlotte Katakuri",
      "Karasu",
      "Duval",
      "Monkey D. Luffy",
      "Sanji",
      "Spandine",
      "Spandam",
      "Joseph",
      "Maha",
      "Guernica",
      "Stussy",
      "Fukurou",
      "Kumadori",
      "Kalifa",
      "Blueno",
      "Jabra",
      "Kaku",
      "Rob Lucci",
      "King",
      "Killer",
      "Sogeking"
    ]
  },
  "q-pirate-captains": {
    "add": [
      "Roshio",
      "Mikazuki",
      "Ganzack",
      "Vander Decken I",
      "Lip Doughty",
      "Devil Dias",
      "Lacuba",
      "Albion",
      "Gyro",
      "Peachbeard",
      "Amadob",
      "Blondie",
      "Andre",
      "Islewan",
      "Epoida",
      "A.O",
      "Elmy",
      "Karma",
      "Ramba",
      "Decalvan Brothers",
      "McGuy",
      "Doma",
      "Demaro Black",
      "Bluejam",
      "Diez Barrels",
      "Brownbeard",
      "Macro",
      "Shoujou",
      "Masira",
      "Mont Blanc Cricket",
      "Empress Tritoma",
      "Silver Axe",
      "Wang Zhi",
      "Whitey Bay",
      "Squard",
      "Captain John",
      "Little Oars Jr.",
      "Sasaki",
      "Who's-Who",
      "Shakuyaku",
      "Gloriosa",
      "Caribou",
      "Coribou",
      "Yorki",
      "Pedro",
      "Vander Decken IX",
      "Hody Jones",
      "Orlumbus",
      "Leo",
      "Ideo",
      "Chinjao",
      "Sai",
      "Hajrudin",
      "Jarul",
      "Jorl",
      "Brogy",
      "Dorry",
      "Shiki",
      "Kozuki Oden",
      "Bellamy",
      "Foxy",
      "Wapol",
      "Zeff",
      "Alvida",
      "Don Krieg",
      "Jango",
      "Kuro",
      "Fisher Tiger",
      "Urouge",
      "Scratchmen Apoo",
      "X Drake",
      "Basil Hawkins",
      "Jewelry Bonney",
      "Capone Bege",
      "Cavendish",
      "Bartolomeo",
      "Joy Boy",
      "Rocks D. Xebec",
      "Arlong",
      "Brook",
      "Usopp",
      "Jinbe",
      "Gecko Moria",
      "Boa Hancock",
      "Donquixote Doflamingo",
      "Crocodile",
      "Portgas D. Ace",
      "Buggy",
      "Eustass Kid",
      "Trafalgar Law",
      "Big Mom",
      "Kaido",
      "Marshall D. Teach",
      "Gol D. Roger",
      "Whitebeard",
      "Shanks",
      "Monkey D. Luffy"
    ],
    "remove": [
      "Gild Tesoro",
      "Douglas Bullet",
      "Mad Treasure",
      "Gasparde",
      "Byrnndi World",
      "Patrick Redfield",
      "Woonan",
      "El Drago",
      "Baron Omatsuri",
      "Bear King"
    ]
  },
  "q-cover-story": {
    "add": [
      "Gaburu",
      "Coribou",
      "Perona",
      "Dr. Kureha",
      "Dalton",
      "Curly Dadan",
      "Makino",
      "Nefertari Cobra",
      "Nefertari Vivi",
      "Shakuyaku",
      "Silvers Rayleigh",
      "Magellan",
      "Sadie",
      "Domino",
      "Hannyabal",
      "Wadatsumi",
      "Pappag",
      "Camie",
      "Monkey D. Garp",
      "Fullbody",
      "Morgan",
      "Van Augur",
      "Aokiji",
      "Charlotte Pudding",
      "Charlotte Brulee",
      "Charlotte Katakuri",
      "Charlotte Oven",
      "Caesar Clown",
      "Kozuki Momonosuke",
      "Kin'emon",
      "Tama",
      "Page One",
      "Ulti",
      "Who's-Who",
      "Yamato",
      "Vinsmoke Yonji",
      "Vinsmoke Niji",
      "Vinsmoke Ichiji",
      "Vinsmoke Reiju",
      "Vinsmoke Judge",
      "Orlumbus",
      "Hajrudin",
      "Leo",
      "Ideo",
      "Sai",
      "Bartolomeo",
      "Cavendish",
      "Jinbe",
      "Caribou",
      "Fukurou",
      "Kumadori",
      "Kalifa",
      "Blueno",
      "Jabra",
      "Kaku",
      "Rob Lucci",
      "Enel",
      "Miss Goldenweek",
      "Gedatsu",
      "Portgas D. Ace",
      "Wapol",
      "Hatchan",
      "Jango",
      "Helmeppo",
      "Koby",
      "Buggy"
    ]
  },
  "q-flashback-only": {
    "add": [
      "Mousse",
      "Kashigami",
      "Kurozumi Semimaru",
      "Kurozumi Higurashi",
      "Ida",
      "Harald",
      "Lami",
      "Tom",
      "Hocker",
      "Banchina",
      "Clapp",
      "Ginny",
      "Vinsmoke Sora",
      "Mother Carmel",
      "Scarlet",
      "Shimotsuki Kozaburo",
      "Shimotsuki Ushimaru",
      "Shimotsuki Ryuma",
      "Yorki",
      "Kalgara",
      "Mont Blanc Noland",
      "Donquixote Homing",
      "Donquixote Rosinante",
      "Otohime",
      "Fisher Tiger",
      "Professor Clover",
      "Nico Olvia",
      "Dr. Hiriluk",
      "Bell-mere",
      "Kuina",
      "Kozuki Toki",
      "Kozuki Oden",
      "Portgas D. Rouge",
      "Gol D. Roger",
      "Rocks D. Xebec"
    ]
  },
  "q-mythical-zoan-fruit": {
    "add": [
      "Sandworm",
      "Bakotsu",
      "Fengxi",
      "Itsumade",
      "Gyuki",
      "Ryu Ryu no Mi, Model: Kirin",
      "Uma Uma no Mi, Model: Pegasus",
      "Hito Hito no Mi, Model: Onyudo",
      "Inu Inu no Mi, Model: Kyubi no Kitsune",
      "Hebi Hebi no Mi, Model: Yamata no Orochi",
      "Hito Hito no Mi, Model: Daibutsu",
      "Inu Inu no Mi, Model: Tanuki",
      "Inu Inu no Mi, Model: Okuchi no Makami",
      "Uo Uo no Mi, Model: Seiryu",
      "Tori Tori no Mi, Model: Phoenix",
      "Hito Hito no Mi, Model: Nika"
    ],
    "remove": [
      "Batto Batto no Mi, Model: Vampire",
      "Tori Tori no Mi, Model: Nue"
    ]
  },
  "q-mythical-zoan-user": {
    "add": [
      "Saint Shepherd Ju Peter",
      "Saint Ethanbaron V. Nusjuro",
      "Saint Topman Warcury",
      "Saint Marcus Mars",
      "Saint Jaygarcia Saturn",
      "Kozuki Momonosuke",
      "Saint Rimoshifu Killingham",
      "Stronger",
      "Onimaru",
      "Catarina Devon",
      "Kurozumi Orochi",
      "Sengoku",
      "Yamato",
      "Kaido",
      "Marco",
      "Monkey D. Luffy"
    ],
    "remove": [
      "Patrick Redfield"
    ]
  },
  "q-ancient-zoan-fruit": {
    "add": [
      "Kumo Kumo no Mi, Model: Rosamygale Grauvogeli",
      "Neko Neko no Mi, Model: Saber Tiger",
      "Ryu Ryu no Mi, Model: Pachycephalosaurus",
      "Ryu Ryu no Mi, Model: Triceratops",
      "Ryu Ryu no Mi, Model: Spinosaurus",
      "Ryu Ryu no Mi, Model: Allosaurus",
      "Ryu Ryu no Mi, Model: Brachiosaurus",
      "Ryu Ryu no Mi, Model: Pteranodon",
      "Zou Zou no Mi, Model: Mammoth"
    ]
  },
  "q-ancient-zoan-user": {
    "add": [
      "Sasaki",
      "Black Maria",
      "Who's-Who",
      "X Drake",
      "Page One",
      "Ulti",
      "Queen",
      "King",
      "Jack"
    ]
  },
  "q-paramecia-fruits": {
    "add": [
      "Gocha Gocha no Mi",
      "Iba Iba no Mi",
      "Aro Aro no Mi",
      "Nui Nui no Mi",
      "Gunyo Gunyo no Mi",
      "Nori Nori no Mi",
      "Muchi Muchi no Mi",
      "Deka Deka no Mi",
      "Gabu Gabu no Mi",
      "Shima Shima no Mi",
      "Shiku Shiku no Mi",
      "Wapu Wapu no Mi",
      "Riki Riki no Mi",
      "Fude Fude no Mi",
      "Maki Maki no Mi",
      "Juku Juku no Mi",
      "Susu Susu no Mi",
      "Oshi Oshi no Mi",
      "Kobu Kobu no Mi",
      "Kuku Kuku no Mi",
      "Netsu Netsu no Mi",
      "Hoya Hoya no Mi",
      "Shibo Shibo no Mi",
      "Buku Buku no Mi",
      "Chiyu Chiyu no Mi",
      "Guru Guru no Mi",
      "Jake Jake no Mi",
      "Ato Ato no Mi",
      "Ton Ton no Mi",
      "Hira Hira no Mi",
      "Ishi Ishi no Mi",
      "Pamu Pamu no Mi",
      "Woshu Woshu no Mi",
      "Sabi Sabi no Mi",
      "Beri Beri no Mi",
      "Shari Shari no Mi",
      "Uta Uta no Mi",
      "Fuwa Fuwa no Mi",
      "Oto Oto no Mi",
      "Shiro Shiro no Mi",
      "Wara Wara no Mi",
      "Toshi Toshi no Mi",
      "Nomi Nomi no Mi",
      "Fuku Fuku no Mi",
      "Kibi Kibi no Mi",
      "Toki Toki no Mi",
      "Mira Mira no Mi",
      "Memo Memo no Mi",
      "Pero Pero no Mi",
      "Bisu Bisu no Mi",
      "Nagi Nagi no Mi",
      "Giro Giro no Mi",
      "Sui Sui no Mi",
      "Beta Beta no Mi",
      "Buki Buki no Mi",
      "Hobi Hobi no Mi",
      "Mato Mato no Mi",
      "Kira Kira no Mi",
      "Choki Choki no Mi",
      "Horu Horu no Mi",
      "Horo Horo no Mi",
      "Suke Suke no Mi",
      "Awa Awa no Mi",
      "Doa Doa no Mi",
      "Noro Noro no Mi",
      "Bane Bane no Mi",
      "Ori Ori no Mi",
      "Toge Toge no Mi",
      "Supa Supa no Mi",
      "Baku Baku no Mi",
      "Doru Doru no Mi",
      "Kilo Kilo no Mi",
      "Bomu Bomu no Mi",
      "Sube Sube no Mi",
      "Mane Mane no Mi",
      "Kage Kage no Mi",
      "Jiki Jiki no Mi",
      "Zushi Zushi no Mi",
      "Nikyu Nikyu no Mi",
      "Doku Doku no Mi",
      "Mero Mero no Mi",
      "Bara Bara no Mi",
      "Bari Bari no Mi",
      "Soru Soru no Mi",
      "Mochi Mochi no Mi",
      "Yomi Yomi no Mi",
      "Hana Hana no Mi",
      "Ito Ito no Mi",
      "Gura Gura no Mi",
      "Ope Ope no Mi"
    ],
    "remove": [
      "Goru Goru no Mi"
    ]
  },
  "q-main-antagonists": {
    "add": [
      "Uta",
      "Shiki",
      "Saint Rimoshifu Killingham",
      "Saint Shepherd Sommers",
      "Gunko",
      "Figarland Shamrock",
      "Loki",
      "Imu",
      "York",
      "Saint Shepherd Ju Peter",
      "Saint Ethanbaron V. Nusjuro",
      "Saint Topman Warcury",
      "Saint Marcus Mars",
      "Saint Jaygarcia Saturn",
      "King",
      "Queen",
      "Kurozumi Kanjuro",
      "Kurozumi Orochi",
      "Charlotte Cracker",
      "Jack",
      "Monet",
      "Vergo",
      "Caesar Clown",
      "Vander Decken IX",
      "Hody Jones",
      "Hannyabal",
      "Magellan",
      "Saint Charlos",
      "Kizaru",
      "Bartholomew Kuma",
      "Gecko Moria",
      "Spandam",
      "Aokiji",
      "Foxy",
      "Bellamy",
      "Wapol",
      "Alvida",
      "Morgan",
      "Don Krieg",
      "Kuro",
      "Buggy",
      "Arlong",
      "Marshall D. Teach",
      "Akainu",
      "Big Mom",
      "Charlotte Katakuri",
      "Rob Lucci",
      "Enel",
      "Crocodile",
      "Donquixote Doflamingo",
      "Kaido"
    ],
    "remove": [
      "Zephyr",
      "Gild Tesoro",
      "Douglas Bullet"
    ]
  },
  "q-straw-hat-allies": {
    "add": [
      "Gambia",
      "Jaguar D. Saul",
      "Emet",
      "Scopper Gaban",
      "Shakuyaku",
      "Duval",
      "Capone Bege",
      "Stussy",
      "Shaka",
      "Atlas",
      "Lilith",
      "Dr. Vegapunk",
      "Bartholomew Kuma",
      "Jewelry Bonney",
      "Bell-mere",
      "Genzo",
      "Nojiko",
      "Kaya",
      "Zeff",
      "Curly Dadan",
      "Makino",
      "Laboon",
      "Crocus",
      "Koza",
      "Igaram",
      "Chaka",
      "Pell",
      "Dalton",
      "Dr. Kureha",
      "Chimney",
      "Kokoro",
      "Paulie",
      "Iceburg",
      "Pappag",
      "Camie",
      "Hatchan",
      "Fukaboshi",
      "Neptune",
      "Shirahoshi",
      "Aisa",
      "Wyper",
      "Conis",
      "Gan Fall",
      "Kashii",
      "Oimo",
      "Brogy",
      "Dorry",
      "Elizabello II",
      "Hajrudin",
      "Orlumbus",
      "Ideo",
      "Mansherry",
      "Leo",
      "Chinjao",
      "Sai",
      "Riku Doldo III",
      "Viola",
      "Kyros",
      "Rebecca",
      "Cavendish",
      "Bartolomeo",
      "Smoker",
      "Tashigi",
      "Helmeppo",
      "Koby",
      "Marguerite",
      "Boa Hancock",
      "Inazuma",
      "Emporio Ivankov",
      "Bon Clay",
      "Whitebeard",
      "Marco",
      "Nekomamushi",
      "Inuarashi",
      "Wanda",
      "Pedro",
      "Carrot",
      "Kozuki Hiyori",
      "Tama",
      "Hyogoro",
      "Izou",
      "Ashura Doji",
      "Denjiro",
      "Kawamatsu",
      "Raizo",
      "Kikunojo",
      "Kin'emon",
      "Kozuki Momonosuke",
      "Yamato",
      "Silvers Rayleigh",
      "Shanks",
      "Portgas D. Ace",
      "Sabo",
      "Eustass Kid",
      "Trafalgar Law",
      "Karoo",
      "Nefertari Vivi"
    ]
  },
  "q-animals-creatures": {
    "add": [
      "Island Eater",
      "Lord of the Coast",
      "Basilisk",
      "Manticore",
      "Sphinx",
      "Billy",
      "Gonbe",
      "Farul",
      "Shelly",
      "Monda",
      "Kentauros",
      "Hikoichi",
      "Bourbon Jr.",
      "Cowboy",
      "Ivan X",
      "Stomp",
      "Banchi",
      "Scissors",
      "Motobaro",
      "Onimaru",
      "Hihimaru",
      "Komachiyo",
      "Zunesha",
      "Rabiyan",
      "Nitro",
      "Noble Croc",
      "Kingbaum",
      "Randolph",
      "Ucy",
      "Smiley",
      "Pappag",
      "Megalo",
      "Surume",
      "Minochihuahua",
      "Minozebra",
      "Minokoala",
      "Minorhinoceros",
      "Minotaurus",
      "Salome",
      "Stronger",
      "Bepo",
      "Inuppe",
      "Kumashi",
      "Tararan",
      "Cerberus",
      "Tyrannosaurus",
      "Gomorrah",
      "Sodom",
      "Yokozuna",
      "Funkfreed",
      "Hattori",
      "Holy",
      "Nola",
      "Su",
      "Pierre",
      "Lassoo",
      "Matsuge",
      "Momoo",
      "Chouchou",
      "Richie",
      "Karoo",
      "Laboon",
      "Tony Tony Chopper"
    ]
  },
  "q-east-blue-bounties": {
    "add": [
      "Gol D. Roger",
      "Mohji",
      "Cabaji",
      "Gin",
      "Hatchan",
      "Kuroobi",
      "Chew",
      "Jango",
      "Higuma",
      "Alvida",
      "Kuro",
      "Buggy",
      "Don Krieg",
      "Arlong",
      "Monkey D. Luffy"
    ]
  },
  "q-spatial-mind-fruits": {
    "add": [
      "Nuke Nuke no Mi",
      "Pocke Pocke no Mi",
      "Shima Shima no Mi",
      "Giro Giro no Mi",
      "Nagi Nagi no Mi",
      "Wapu Wapu no Mi",
      "Numa Numa no Mi",
      "Shiro Shiro no Mi",
      "Hobi Hobi no Mi",
      "Mero Mero no Mi",
      "Mane Mane no Mi",
      "Nikyu Nikyu no Mi",
      "Horo Horo no Mi",
      "Memo Memo no Mi",
      "Buku Buku no Mi",
      "Mira Mira no Mi",
      "Doa Doa no Mi",
      "Kage Kage no Mi",
      "Soru Soru no Mi",
      "Ope Ope no Mi"
    ]
  },
  "q-straw-hat-vehicles": {
    "add": [
      "Sand Sled",
      "Bananawani Boat",
      "Tarai Boat",
      "Going Luffy-senpai",
      "Coated Thousand Sunny",
      "Yagara Bull",
      "Karoo",
      "Rocketman",
      "Puffing Tom",
      "Waver",
      "General Franky",
      "Kurosai FR-U IV",
      "Brachio Tank V",
      "Shiro Mokuba I",
      "Shark Submerge III",
      "Mini Merry II",
      "Thousand Sunny",
      "Going Merry"
    ]
  },
  "q-marine-bases": {
    "add": [
      "Bridge of Hesitation",
      "Tequila Wolf",
      "Pangaea Castle",
      "Tower of Law",
      "Judicial Island",
      "Gates of Justice",
      "G-14",
      "G-5",
      "G-3",
      "G-2",
      "G-1",
      "Egghead",
      "Punk Hazard",
      "Loguetown",
      "Shells Town",
      "Mary Geoise",
      "Enies Lobby",
      "Impel Down",
      "New Marineford",
      "Marineford"
    ],
    "remove": [
      "Navarone"
    ]
  },
  "q-luffy-forms": {
    "add": [
      "Gomu Gomu no UFO",
      "Gomu Gomu no Boh",
      "Gomu Gomu no Pinwheel",
      "Gomu Gomu no Kaminari",
      "Gomu Gomu no Gigant",
      "Gomu Gomu no Dawn Cymbal",
      "Gomu Gomu no Python",
      "Gomu Gomu no Kong Organ",
      "Gomu Gomu no Rhino Schneider",
      "Gomu Gomu no Over Kong Gun",
      "Gomu Gomu no Roc Gun",
      "Gomu Gomu no Star Gun",
      "Gomu Gomu no Dawn Gatling",
      "Gomu Gomu no Dawn Whip",
      "Gomu Gomu no Dawn Rocket",
      "Gomu Gomu no King Cobra",
      "Gomu Gomu no Black Mamba",
      "Gomu Gomu no Culverin",
      "Gomu Gomu no Leo Bazooka",
      "Gomu Gomu no Hawk Gatling",
      "Gomu Gomu no Elephant Gatling",
      "Gomu Gomu no Grizzly Magnum",
      "Gomu Gomu no Jet Bazooka",
      "Gomu Gomu no Fireworks",
      "Gomu Gomu no Storm",
      "Gomu Gomu no Bell",
      "Gomu Gomu no Axe",
      "Gomu Gomu no Spear",
      "Gomu Gomu no Stamp",
      "Gomu Gomu no Bullet",
      "Gomu Gomu no Bajrang Gun",
      "Gomu Gomu no King Kong Gun",
      "Gomu Gomu no Kong Gun",
      "Gomu Gomu no Red Roc",
      "Gomu Gomu no Red Hawk",
      "Gomu Gomu no Elephant Gun",
      "Gomu Gomu no Gigant Pistol",
      "Gomu Gomu no Jet Gatling",
      "Gomu Gomu no Jet Pistol",
      "Gomu Gomu no Rocket",
      "Gomu Gomu no Balloon",
      "Gomu Gomu no Whip",
      "Gomu Gomu no Rifle",
      "Tankman",
      "Snakeman",
      "Boundman",
      "Gear Fifth",
      "Gear Fourth",
      "Gear Third",
      "Gear Second",
      "Gomu Gomu no Gatling",
      "Gomu Gomu no Bazooka",
      "Gomu Gomu no Pistol",
      "Mini Luffy (Post-Gear 3)",
      "Balloon Luffy",
      "Water Luffy",
      "Afro Luffy",
      "Nightmare Luffy",
      "Gear 5: Giant Luffy",
      "Gear 5 (Nika)",
      "Gear 4: Tankman",
      "Gear 4: Snakeman",
      "Gear 4: Boundman",
      "Gear 3",
      "Gear 2",
      "Base Luffy",
      "Gear 2 + Gear 3"
    ]
  },
  "q-luffy-moves": {
    "add": [
      "Gomu Gomu no UFO",
      "Gomu Gomu no Boh",
      "Gomu Gomu no Pinwheel",
      "Gomu Gomu no Kaminari",
      "Gomu Gomu no Gigant",
      "Gomu Gomu no Dawn Cymbal",
      "Gomu Gomu no Python",
      "Gomu Gomu no Kong Organ",
      "Gomu Gomu no Rhino Schneider",
      "Gomu Gomu no Over Kong Gun",
      "Gomu Gomu no Roc Gun",
      "Gomu Gomu no Star Gun",
      "Gomu Gomu no Dawn Gatling",
      "Gomu Gomu no Dawn Whip",
      "Gomu Gomu no Dawn Rocket",
      "Gomu Gomu no King Cobra",
      "Gomu Gomu no Black Mamba",
      "Gomu Gomu no Culverin",
      "Gomu Gomu no Leo Bazooka",
      "Gomu Gomu no Hawk Gatling",
      "Gomu Gomu no Elephant Gatling",
      "Gomu Gomu no Grizzly Magnum",
      "Gomu Gomu no Jet Bazooka",
      "Gomu Gomu no Fireworks",
      "Gomu Gomu no Storm",
      "Gomu Gomu no Bell",
      "Gomu Gomu no Axe",
      "Gomu Gomu no Spear",
      "Gomu Gomu no Stamp",
      "Gomu Gomu no Bullet",
      "Gomu Gomu no Bajrang Gun",
      "Gomu Gomu no King Kong Gun",
      "Gomu Gomu no Kong Gun",
      "Gomu Gomu no Red Roc",
      "Gomu Gomu no Red Hawk",
      "Gomu Gomu no Elephant Gun",
      "Gomu Gomu no Gigant Pistol",
      "Gomu Gomu no Jet Gatling",
      "Gomu Gomu no Jet Pistol",
      "Gomu Gomu no Rocket",
      "Gomu Gomu no Balloon",
      "Gomu Gomu no Whip",
      "Gomu Gomu no Rifle",
      "Tankman",
      "Snakeman",
      "Boundman",
      "Gear Fifth",
      "Gear Fourth",
      "Gear Third",
      "Gear Second",
      "Gomu Gomu no Gatling",
      "Gomu Gomu no Bazooka",
      "Gomu Gomu no Pistol",
      "Mizu Luffy",
      "Nightmare Luffy"
    ]
  },
  "q-zoro-moves": {
    "add": [
      "Foxfire Style",
      "Bird Dance",
      "Shi Shishi Sonson",
      "Baki",
      "Rokudou no Tsuji",
      "Ul-Tora Gari",
      "Yakkodori",
      "Hiryu: Kaen",
      "Karasuma Gari",
      "Gyuki: Yuzume",
      "Shichijuuni Pound Ho",
      "Sanjuuroku Pound Ho",
      "Asura Bakkei: Moja no Tawamure",
      "Asura Makyusen",
      "Asura Ichibugin",
      "Enbima Yonezu Oni Giri",
      "Kokujo O Tatsumaki",
      "Daishinkan",
      "Nigiri",
      "Toro Nagashi",
      "Mutoryu",
      "Nitoryu",
      "Ittoryu",
      "En-Oh Santoryu: Ippyaku Sanjo Hiryu Jigoku",
      "Ichidai Sanzen Daisen Sekai",
      "Tora Gari",
      "Rashomon",
      "Sen Hachi Ju Pound Ho",
      "Hyaku Hachi Pound Ho",
      "Rengoku Oni Giri",
      "Tatsu Maki",
      "Kyutoryu: Asura",
      "Ittoryu Iai: Shishi Sonson",
      "Sanzen Sekai",
      "Oni Giri",
      "Santoryu"
    ]
  },
  "q-sanji-moves": {
    "add": [
      "600 Million Beli Jackpot",
      "Mouton Jet 600 Pound Cannon",
      "Jenga Ho",
      "Armee de l'Air: Nose Shoot",
      "Armee de l'Air: Robo Shoot",
      "Armee de l'Air: Hana Shoot",
      "Armee de l'Air: Gomu Shoot",
      "Armee de l'Air: Power Shoot",
      "Armee de l'Air",
      "Epluchage",
      "Santen Decoupage",
      "Shishinabe Shoot",
      "Slice Shoot",
      "Menton",
      "Dents",
      "Bouche",
      "Nez",
      "Oeil",
      "Escalope",
      "Palais",
      "Joue Shoot",
      "Joue",
      "Jarret",
      "Cuisse Shoot",
      "Cuisse",
      "Queue",
      "Quasi",
      "Tendron",
      "Longe",
      "Basse Cote",
      "Crosse Strike",
      "Venaison Shoot",
      "Rotisserie Strike",
      "Reception",
      "Brochette",
      "Bouquetiere Shot",
      "Troisieme Hachis",
      "Deuxieme Hachis",
      "Premier Hachis",
      "Extra Hachis",
      "Frit Assorti",
      "Flanchet Shoot",
      "Flanchet",
      "Gigot",
      "Poitrine Shoot",
      "Poitrine",
      "Selle",
      "Cotelette",
      "Epaule Shoot",
      "Epaule",
      "Collier Strike",
      "Collier",
      "Spectre",
      "Poele a Frire: Spectre",
      "Bien Cuit: Grill Shot",
      "Parage Shot",
      "Flambage Shot",
      "Stealth Black",
      "Blue Walk",
      "Party Table Kick Course",
      "Boeuf Burst",
      "Hell Memories",
      "Mouton Shot",
      "Anti-Manner Kick Course",
      "Concasse",
      "Sky Walk",
      "Black Leg Style",
      "Ifrit Jambe",
      "Diable Jambe"
    ]
  },
  "q-nami-usopp-chopper-moves": {
    "add": [
      "Scope",
      "Kokutei Roseo",
      "Jumping Point",
      "Arm Point",
      "Horn Point",
      "Walk Point",
      "Brain Point",
      "Guard Point",
      "Heavy Point",
      "Kung Fu Point",
      "Monster Point",
      "Midori Boshi: Rafflesia",
      "Midori Boshi: Skull Exploding Grass",
      "Midori Boshi: Trampolia",
      "Midori Boshi: Sargasso",
      "Midori Boshi: Devil",
      "Bagworm",
      "Shuriken Ryuseigun",
      "Kaen Boshi",
      "Kemuri Boshi",
      "Kayaku Boshi",
      "Impact Wolf",
      "Fire Bird Star",
      "Tornado Tempo",
      "Cyclone Tempo",
      "Thunder Lance Tempo",
      "Black Ball: Raiun Rod",
      "Milky Road",
      "Gust Sword",
      "Thunderbolt",
      "Happiness Punch",
      "Zeus Breeze Tempo",
      "Mirage Tempo",
      "Thunderbolt Tempo"
    ]
  },
  "q-robin-franky-brook-jinbe-moves": {
    "add": [
      "Arrow Notch Slash",
      "Gyojin Karate Ogi: Onigawara Seiken",
      "Kairyu Ipponzeoi",
      "Uchimizu",
      "Samegawara Seiken",
      "Buraikan",
      "Karakusa Gawara Seiken",
      "Quinte Tierce Fantasia",
      "Soul Parade",
      "Kasuriuta: Fubuki Giri",
      "Gavotte Bond en Avant",
      "Aubade Coup Droit",
      "Nemuriuta Flanc",
      "Yahazu Giri",
      "Franky Iron Boxing",
      "Franky Fireball",
      "Franky Centaur",
      "Franky Boxing",
      "Weapons Left",
      "Strong Right",
      "Fresh Fire",
      "Coup de Boo",
      "Franky Radical Beam",
      "Coup de Vent",
      "Spank",
      "Ochenta Fleur",
      "Treinta Fleur",
      "Seis Fleur",
      "Tres Fleur",
      "Dos Fleur",
      "Mil Fleur",
      "Clutch",
      "Demonio Fleur",
      "Gigantesco Mano",
      "Cien Fleur"
    ]
  },
  "q-villain-moves": {
    "add": [
      "Maser Cannon",
      "Misery",
      "Ikoku Sovereignty",
      "Death Destroyer Thunder Bagua",
      "Kundali Dragon Swarm",
      "Kosanze Ragnaraku",
      "Gravito",
      "Dai Funka",
      "Ama no Murakumo",
      "Yasakani no Magatama",
      "Ice Age",
      "Tsuno-Tokage",
      "Shadows Asgard",
      "Brick Bat",
      "Venom Road",
      "Chloro Ball",
      "Venom Demon",
      "Peerless Donuts",
      "Block Mochi",
      "Power Mochi",
      "Buzz Cut Mochi",
      "Bullet String",
      "Sixteen Holy Bullets: God Thread",
      "God Thread",
      "Black Knight",
      "Parasite",
      "Overheat",
      "Sango",
      "Kari",
      "Mamaragan",
      "Sables Pesado",
      "Ground Death",
      "Ground Seco",
      "Barjan",
      "Bolo Breath",
      "Rokuogan",
      "Negative Hollow",
      "Hydra",
      "Kurouzu",
      "Black Hole",
      "Raigo",
      "El Thor",
      "Sables",
      "Desert Spada",
      "Torikago",
      "Raimei Hakke"
    ]
  },
  "q-emperor-moves": {
    "add": [
      "Bara Bara Cannon",
      "Bara Bara Festival",
      "Flame Dragon Torch",
      "Kundali Dragon Swarm",
      "Death Destroyer Thunder Bagua",
      "Kosanze Ragnaraku",
      "Gekishin",
      "Kaishin",
      "Kabutowari",
      "Fulfilling Soul",
      "Misery",
      "Elbaf Spear",
      "Cognac",
      "Mama-Raid",
      "Heavenly Bonbons",
      "Ikoku Sovereignty",
      "Gomu Gomu no Red Roc",
      "Gomu Gomu no Bajrang Gun",
      "Gomu Gomu no Pistol",
      "Kurouzu",
      "Black Hole",
      "Bolo Breath",
      "Raimei Hakke",
      "Hakai",
      "Kamusari"
    ]
  },
  "q-wano-swords": {
    "add": [
      "Oto",
      "Kakusan",
      "Sukesan",
      "Kogarashi",
      "Shodai Kitetsu",
      "Nidai Kitetsu",
      "Sandai Kitetsu",
      "Ame no Habakiri",
      "Shusui",
      "Wado Ichimonji",
      "Enma"
    ]
  },
  "q-cursed-black-blades": {
    "add": [
      "Kikoku",
      "Shodai Kitetsu",
      "Nidai Kitetsu",
      "Sandai Kitetsu",
      "Shusui",
      "Yoru"
    ]
  },
  "q-seas-waterways": {
    "add": [
      "Reverse Mountain",
      "Totto Land Waters",
      "Maubeugemour Sea",
      "Sea Forest",
      "Sandora River",
      "Tarai Current",
      "Aqua Laguna",
      "Knock Up Stream",
      "Florian Triangle",
      "White-White Sea",
      "White Sea",
      "All Blue",
      "New World",
      "South Blue",
      "North Blue",
      "West Blue",
      "East Blue",
      "Calm Belt"
    ]
  },
  "q-landmarks": {
    "add": [
      "Kuraigana Castle",
      "Dadan's Bandit Hut",
      "Partys Bar",
      "Labophase",
      "Fabiriophase",
      "Punk Records",
      "Northern Cemetery",
      "Enma Shrine",
      "Udon Prisoner Mine",
      "Oden Castle",
      "Right Belly Fortress",
      "Whale Forest",
      "Seducing Woods",
      "Mirro-World",
      "Whole Cake Chateau",
      "Flower Hill",
      "Royal Palace of Dressrosa",
      "SMILE Factory",
      "Toy House",
      "Corrida Colosseum",
      "Sea Forest",
      "Ryugu Palace",
      "Gyoncorde Plaza",
      "Domain of the Gods",
      "Pangaea Castle",
      "Newkama Land",
      "Shakky's Rip-Off Bar",
      "Human Auctioning House",
      "Blue Station",
      "Shift Station",
      "Galley-La Headquarters",
      "Franky House",
      "Bridge of Hesitation",
      "Gates of Justice",
      "Tower of Law",
      "Shandora",
      "Giant Jack",
      "Tomb of the Kings",
      "Spiders Cafe",
      "Rain Dinners",
      "Drum Castle",
      "Arlong Park",
      "Baratie"
    ],
    "remove": [
      "Gran Tesoro"
    ]
  },
  "q-wano-locations": {
    "add": [
      "Kibi Wasteland",
      "Rasetsu Town",
      "Oden Castle",
      "Mt. Fuji",
      "Mt. Atama",
      "Enma Shrine",
      "Northern Cemetery",
      "Itachi Port",
      "Habu Port",
      "Tokage Port",
      "Port Mogura",
      "Kuri Beach",
      "Amigasa Village",
      "Bakura Town",
      "Okobore Town",
      "Ebisu Town",
      "Kibi",
      "Hakumai",
      "Ringo",
      "Udon",
      "Kuri",
      "Onigashima",
      "Flower Capital"
    ]
  },
  "q-totto-land-locations": {
    "add": [
      "Totto Land Waters",
      "Mirro-World",
      "Seducing Woods",
      "Noko Island",
      "Papanapple Island",
      "Fudge Island",
      "Pie Island",
      "Potato Island",
      "Liqueur Island",
      "Milk Island",
      "Wheat Island",
      "Jam Island",
      "Candy Island",
      "Cheese Island",
      "Biscuits Island",
      "Nuts Island",
      "Cacao Island",
      "Sweet City",
      "Whole Cake Chateau",
      "Whole Cake Island"
    ]
  },
  "q-alabasta-locations": {
    "add": [
      "Tamarisk",
      "Tomb of the Kings",
      "Sandora River",
      "Sandora Desert",
      "Rain Dinners",
      "Spiders Cafe",
      "Katorea",
      "Erumalu",
      "Yuba",
      "Nanohana",
      "Rainbase",
      "Alubarna"
    ]
  },
  "q-skypiea-locations": {
    "add": [
      "Birka",
      "Giant Jack",
      "Milky Road",
      "Cloud End",
      "Heaven's Gate",
      "White-White Sea",
      "White Sea",
      "Mock Town",
      "Jaya",
      "Shandora",
      "Skypiea"
    ]
  },
  "q-straw-hat-pirates-ships-crews": {
    "add": [
      "Sakura Kingdom Royal Guard",
      "Riku Royal Army",
      "Ryugu Royal Army",
      "Nefertari Family",
      "Inuarashi Musketeer Squad",
      "Guardians",
      "Shandia",
      "Saruyama Alliance",
      "Giant Warrior Pirates",
      "Red Hair Pirates",
      "Whitebeard Pirates",
      "Franky Family",
      "Galley-La Company",
      "Revolutionary Army",
      "Sun Pirates",
      "Kuja Pirates",
      "Kozuki Family",
      "Nine Red Scabbards",
      "Kid Pirates",
      "Heart Pirates",
      "Ideo Pirates",
      "Yonta Maria Grand Fleet",
      "New Giant Warrior Pirates",
      "Tontatta Pirates",
      "Happo Navy",
      "Beautiful Pirates",
      "Barto Club",
      "Straw Hat Grand Fleet"
    ]
  },
  "q-wg-branches": {
    "add": [
      "Demon Guards",
      "Jailer Beasts",
      "Blugori",
      "CP5",
      "CP6",
      "CP7",
      "CP8",
      "Giant Squad",
      "G-5 Marines",
      "Impel Down",
      "Pacifista",
      "Seraphim",
      "SSG",
      "Holy Knights",
      "SWORD",
      "Seven Warlords of the Sea",
      "Celestial Dragons",
      "Five Elders",
      "CP0",
      "CP9",
      "Cipher Pol",
      "World Government",
      "Marines",
      "CP1",
      "CP2",
      "CP3",
      "CP4"
    ],
    "remove": [
      "G-8 Marines"
    ]
  },
  "q-canon-arcs": {
    "add": [
      "Elbaph Arc",
      "Egghead Arc",
      "Wano Country Arc",
      "Levely Arc",
      "Whole Cake Island Arc",
      "Zou Arc",
      "Dressrosa Arc",
      "Punk Hazard Arc",
      "Fish-Man Island Arc",
      "Return to Sabaody Arc",
      "Post-War Arc",
      "Marineford Arc",
      "Impel Down Arc",
      "Amazon Lily Arc",
      "Sabaody Archipelago Arc",
      "Thriller Bark Arc",
      "Post-Enies Lobby Arc",
      "Enies Lobby Arc",
      "Water 7 Arc",
      "Long Ring Long Land Arc",
      "Skypiea Arc",
      "Jaya Arc",
      "Alabasta Arc",
      "Drum Island Arc",
      "Little Garden Arc",
      "Whisky Peak Arc",
      "Reverse Mountain Arc",
      "Loguetown Arc",
      "Arlong Park Arc",
      "Baratie Arc",
      "Syrup Village Arc",
      "Orange Town Arc",
      "Romance Dawn Arc"
    ]
  },
  "q-sagas-of-op": {
    "add": [
      "Final Saga",
      "Wano Country Saga",
      "Whole Cake Island Saga",
      "Dressrosa Saga",
      "Fish-Man Island Saga",
      "Summit War Saga",
      "Thriller Bark Saga",
      "Water 7 Saga",
      "Sky Island Saga",
      "Alabasta Saga",
      "East Blue Saga"
    ]
  },
  "q-cover-story-arcs": {
    "prompt": "Name a manga cover story arc.",
    "hint": "Side stories told on chapter title pages across the manga.",
    "add": [
      "From the Decks of the World",
      "Oni Child Yamato's Golden Harvest Surrogate Pilgrimage",
      "Germa 66's Ahh... An Emotionless Excursion",
      "Stories of the Self-Proclaimed Straw Hat Grand Fleet",
      "Solo Journey of Jinbe",
      "Caribou's Kehihihihi in the New World",
      "Miss Goldenweek's Operation: Meet Baroque Works",
      "Gedatsu's Accidental Blue-Sea Life",
      "Wapol's Omnivorous Hurrah",
      "Hatchan's Sea-Floor Stroll",
      "Jango's Dance Paradise",
      "Straw Hat's Separation Serial",
      "Ace's Great Blackbeard Search",
      "CP9's Independent Report",
      "Enel's Great Space Operations",
      "Buggy's Crew Adventure Chronicles",
      "Diary of Koby-Meppo",
      "From the Decks of the World: The 500,000,000 Man Arc",
      "\"Gang\" Bege's Oh My Family|Gang Bege's Oh My Family"
    ],
    "remove": [
      "G-8 Arc",
      "Warship Island Arc",
      "Ocean's Dream Arc",
      "Ice Hunter Arc",
      "Ruluka Island Arc",
      "Goat Island Arc",
      "Post-Alabasta Arc",
      "Foxy's Return Arc",
      "Spa Island Arc",
      "Little East Blue Arc",
      "Z's Ambition Arc",
      "Caesar Retrieval Arc",
      "Silver Mine Arc",
      "Marine Rookie Arc"
    ]
  },
  "q-one-piece-movies": {
    "drop": true
  },
  "q-sky-island-warriors": {
    "add": [
      "Nola",
      "Holy",
      "Fuza",
      "Kotori",
      "Hotori",
      "Laki",
      "Genbo",
      "Kamakiri",
      "Braham",
      "Yama",
      "Shura",
      "Gedatsu",
      "Satori",
      "Ohm",
      "Pierre",
      "Gan Fall",
      "Wyper",
      "Enel",
      "Nico Robin",
      "Tony Tony Chopper",
      "Sanji",
      "Usopp",
      "Nami",
      "Roronoa Zoro",
      "Monkey D. Luffy"
    ]
  },
  "q-kozuki-family": {
    "add": [
      "Kozuki Sukiyaki",
      "Kozuki Toki",
      "Kozuki Hiyori",
      "Kozuki Momonosuke",
      "Kozuki Oden"
    ]
  },
  "q-new-fishman-pirates": {
    "add": [
      "Wadatsumi",
      "Hammond",
      "Ikaros Much",
      "Daruma",
      "Zeo",
      "Dosun",
      "Hyouzou",
      "Vander Decken IX",
      "Hody Jones"
    ]
  },
  "q-flying-six": {
    "add": [
      "Who's-Who",
      "Sasaki",
      "Black Maria",
      "Ulti",
      "Page One",
      "X Drake"
    ]
  },
  "q-neptune-family": {
    "add": [
      "Manboshi",
      "Ryuboshi",
      "Otohime",
      "Fukaboshi",
      "Neptune",
      "Shirahoshi"
    ]
  },
  "q-riku-family": {
    "add": [
      "Scarlett",
      "Kyros",
      "Riku Doldo III",
      "Viola",
      "Rebecca"
    ]
  },
  "q-straw-hat-roles": {
    "add": [
      "Helmsman",
      "First Mate",
      "Musician",
      "Shipwright",
      "Archaeologist",
      "Doctor",
      "Sniper",
      "Cook",
      "Navigator",
      "Swordsman",
      "Captain"
    ]
  },
  "q-admiral-fruits": {
    "add": [
      "Hito Hito no Mi, Model: Daibutsu",
      "Mori Mori no Mi",
      "Zushi Zushi no Mi",
      "Pika Pika no Mi",
      "Hie Hie no Mi",
      "Magu Magu no Mi"
    ]
  },
  "q-yonko-fruits": {
    "add": [
      "Bara Bara no Mi",
      "Uo Uo no Mi, Model: Seiryu",
      "Soru Soru no Mi",
      "Yami Yami no Mi",
      "Gura Gura no Mi",
      "Hito Hito no Mi, Model: Nika"
    ]
  },
  "q-impel-down-levels": {
    "add": [
      "Newkama Land",
      "Level 3",
      "Level 2",
      "Level 4",
      "Level 1",
      "Level 5",
      "Level 6"
    ]
  },
  "q-dressrosa-locations": {
    "add": [
      "Carta",
      "Tontatta Airport",
      "Suit Chamber",
      "Green Bit Beach",
      "Centro",
      "Primula",
      "Kyros's House",
      "Eastern Port",
      "Executive Tower",
      "Green Bit Forest",
      "Sebio",
      "Old King's Plateau",
      "King's Plateau",
      "Flower Field",
      "Scrap Heap",
      "Iron Bridge",
      "SMILE Factory",
      "Tontatta Kingdom",
      "Royal Palace",
      "Acacia",
      "Toy House",
      "Green Bit",
      "Corrida Colosseum",
      "Dressrosa"
    ]
  },
  "q-fishman-island-locations": {
    "add": [
      "Hard-Shell Tower",
      "Mermaid Cove",
      "Noah",
      "Coral Hill",
      "Gyoncorde Plaza",
      "Sea Forest",
      "Mermaid Cafe",
      "Fish-Man District",
      "Ryugu Palace",
      "Fish-Man Island"
    ]
  },
  "q-thousand-sunny-parts": {
    "add": [
      "Channel 0",
      "Figurehead",
      "Usopp Factory",
      "Brachio Tank V",
      "Black Rhino FR-U IV",
      "Shark Submerge",
      "Women's Quarters",
      "Men's Quarters",
      "Bath",
      "Library",
      "Infirmary",
      "Mini Merry",
      "Soldier Dock System",
      "Gaon Cannon",
      "Coup de Burst",
      "Lawn Deck",
      "Aquarium Bar",
      "Kitchen",
      "Crow's Nest"
    ]
  },
  "q28-gorosei": {
    "add": [
      "Saint Shepherd Ju Peter",
      "Saint Figarland Garling",
      "Saint Ethanbaron V. Nusjuro",
      "Saint Marcus Mars",
      "Saint Topman Warcury",
      "Saint Jaygarcia Saturn"
    ]
  },
  "q28-vegapunk-satellites": {
    "add": [
      "Pythagoras",
      "Atlas",
      "Edison",
      "Shaka",
      "York",
      "Lilith"
    ]
  },
  "q28-kuma-destinations": {
    "add": [
      "Namakura Island",
      "Karakuri Island",
      "Tequila Wolf",
      "Torino Kingdom",
      "Kamabakka Kingdom",
      "Boin Archipelago",
      "Weatheria",
      "Kuraigana Island",
      "Amazon Lily"
    ]
  },
  "q-enslaved": {
    "add": [
      "Clapp",
      "Ginny",
      "Jean Bart",
      "Boa Marigold",
      "Boa Sandersonia",
      "Fisher Tiger",
      "Koala",
      "Bartholomew Kuma",
      "Boa Hancock",
      "Aladdin",
      "Stansen",
      "Silvers Rayleigh",
      "Camie"
    ]
  },
  "q-arc-little-garden": {
    "add": [
      "Miss Friday",
      "Mr. 13",
      "Crocodile",
      "Miss Goldenweek",
      "Miss Valentine",
      "Mr. 5",
      "Karoo",
      "Galdino",
      "Brogy",
      "Dorry",
      "Nefertari Vivi",
      "Sanji",
      "Usopp",
      "Nami",
      "Roronoa Zoro",
      "Monkey D. Luffy",
      "Smoker",
      "Tashigi",
      "Banchi"
    ]
  },
  "q-bounty-hunters": {
    "add": [
      "Igaram",
      "Miss Monday",
      "Mr. 9",
      "Nefertari Vivi",
      "Yosaku",
      "Johnny",
      "Roronoa Zoro",
      "Franky",
      "Zambai",
      "Mozu",
      "Kiwi",
      "Daz Bonez",
      "Bon Clay",
      "Galdino",
      "Miss Doublefinger",
      "Miss Goldenweek",
      "Mr. 4",
      "Miss Merry Christmas",
      "Mr. 5",
      "Miss Valentine",
      "Abdullah",
      "Jeet",
      "Jean Ango"
    ],
    "remove": [
      "Daddy Masterson"
    ]
  },
  "characters": {
    "hint": "Any named character across the manga, SBS, cover stories, or anime.",
    "remove": [
      "Zephyr",
      "Gild Tesoro",
      "Douglas Bullet",
      "Daddy Masterson",
      "Musshuru",
      "Saga",
      "Gasparde",
      "Baron Omatsuri",
      "Byrnndi World",
      "Patrick Redfield",
      "Carina",
      "Baccarat",
      "Dice",
      "Tanaka",
      "Buena Festa",
      "Ann",
      "Gordon",
      "Tot Musica",
      "Jonathan",
      "Jessica",
      "Apis",
      "Nelson Royale",
      "Eric",
      "Breed",
      "Bill",
      "Mad Treasure",
      "Cidre",
      "Don Accino"
    ]
  },
  "swords": {
    "hint": "Any named blade, katana, saber, or graded Meito from the manga, SBS, or Vivre Cards."
  },
  "arcs": {
    "hint": "Canon and filler arcs, sagas, and manga cover stories — with or without 'Arc'.",
    "remove": [
      "G-8 Arc",
      "Post-Alabasta Arc",
      "Warship Island Arc",
      "Goat Island Arc",
      "Ocean's Dream Arc",
      "Foxy's Return Arc",
      "Ice Hunter Arc",
      "Spa Island Arc",
      "Little East Blue Arc",
      "Z's Ambition Arc",
      "Caesar Retrieval Arc",
      "Silver Mine Arc",
      "Marine Rookie Arc",
      "Cidre Guild Arc",
      "Baron Omatsuri and the Secret Island",
      "Ruluka Island Arc"
    ]
  },
  "locations": {
    "remove": [
      "Navarone",
      "Gran Tesoro",
      "Crown Island",
      "Asuka Island",
      "Mecha Island",
      "Omatsuri Island",
      "Silver Mine"
    ]
  },
  "ships": {
    "remove": [
      "Gran Tesoro"
    ]
  },
  "crews": {
    "remove": [
      "Neo Marines",
      "G-8 Marines",
      "Gasparde Pirates",
      "Trump Pirates",
      "Silver Mine Alliance",
      "Cidre Guild",
      "Crown Island Animals",
      "Treasure Pirates",
      "Gran Tesoro Security"
    ]
  },
  "logia": {
    "remove": [
      "Toro Toro no Mi",
      "Ame Ame no Mi"
    ]
  },
  "q-no-bounty": {
    "remove": [
      "Daddy Masterson",
      "Jonathan",
      "Gordon",
      "Apis",
      "Jessica",
      "Akainu",
      "Monkey D. Garp",
      "Koby",
      "Kizaru",
      "Fujitora",
      "Ryokugyu"
    ]
  },
  "q-died": {
    "remove": [
      "Zephyr"
    ]
  },
  "q-logia-user": {
    "remove": [
      "Gasparde"
    ]
  },
  "q-paramecia-user": {
    "remove": [
      "Ain",
      "Binz",
      "Baccarat",
      "Tanaka",
      "Byrnndi World",
      "Mad Treasure",
      "Gild Tesoro",
      "Douglas Bullet",
      "Bill",
      "El Drago",
      "Musshuru",
      "Eric",
      "Apis",
      "Lily Enstomach",
      "Breed",
      "Ann",
      "Aveyron",
      "Bear King",
      "Blyue",
      "Don Accino",
      "Largo",
      "Psycho P",
      "Chameleone",
      "Noko",
      "Gairam",
      "Bildy",
      "Charlotte Moscato"
    ]
  },
  "q-awakened": {
    "remove": [
      "Gild Tesoro",
      "Douglas Bullet"
    ]
  },
  "q-admirals": {
    "remove": [
      "Nelson Royale",
      "Zephyr"
    ]
  },
  "q28-armament": {
    "remove": [
      "Zephyr"
    ]
  },
  "q-lightning": {
    "add": [
      "Hera",
      "Bepo",
      "Pekoms",
      "Roddy",
      "Giovanni",
      "Concelot"
    ]
  },
  "q-been-fishman": {
    "add": [
      "Scopper Gaban",
      "Koala",
      "Momoo",
      "Pisaro",
      "Kaneshiro",
      "Take",
      "Shioyaki"
    ]
  }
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
  return { ...q, prompt: fix.prompt ?? q.prompt, hint: fix.hint ?? q.hint, tiers };
}
