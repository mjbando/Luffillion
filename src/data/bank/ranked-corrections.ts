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
  "zoan": {
    "add": [
      "Ushi Ushi no Mi, Model: Gyuki|Gyuki|Ox-Ox Fruit, Model: Gyuki",
      "Tori Tori no Mi, Model: Itsumade|Itsumade|Bird-Bird Fruit, Model: Itsumade",
      "Buta Buta no Mi, Model: Fengxi|Fengxi|Pig-Pig Fruit, Model: Fengxi",
      "Uma Uma no Mi, Model: Bakotsu|Bakotsu|Horse-Horse Fruit, Model: Bakotsu",
      "Mushi Mushi no Mi, Model: Sandworm|Sandworm|Bug-Bug Fruit, Model: Sandworm"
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
      "Leo"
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
      "Morley"
    ]
  },
  "q-straw-hats": {
    "remove": [
      "Yamato",
      "Kozuki Momonosuke",
      "Kin'emon",
      "Pedro",
      "Laboon",
      "Zeus"
    ]
  },
  "q-has-bounty": {
    "remove": [
      "Elizabello II",
      "Oimo",
      "Kashii",
      "Uta",
      "Stussy",
      "Gaimon"
    ],
    "add": [
      "Kelly Funk",
      "Bobby Funk",
      "Bepo",
      "Demaro Black"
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
      "Kuroobi",
      "Pekoms",
      "Tamago",
      "Charlotte Oven",
      "Charlotte Daifuku",
      "Charlotte Galette",
      "Charlotte Amande",
      "Charlotte Mont-d'Or",
      "Jack"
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
      "Portgas D. Ace"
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
    ]
  },
  "q-uses-sword": {
    "remove": [
      "Mr. 7",
      "Nero",
      "Orlumbus",
      "Tamago"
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
      "SShark"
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
      "Ain",
      "Binz",
      "Baccarat",
      "Kurozumi Semimaru",
      "Kurozumi Higurashi",
      "Killer",
      "Boa Sandersonia",
      "Boa Marigold",
      "Dalmatian"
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
      "Uta"
    ],
    "add": [
      "Marguerite"
    ]
  },
  "q-east-blue": {
    "remove": [
      "Monkey D. Garp"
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
      "Koby",
      "Sengoku"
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
      "Kozuki Momonosuke"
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
      "Pacifista"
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
      "Kaido",
      "Yamato",
      "Charlotte Katakuri",
      "Charlotte Cracker",
      "Charlotte Amande",
      "Ryokugyu",
      "Big Mom"
    ],
    "add": [
      "Kozuki Hiyori"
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
      "Byrnndi World"
    ]
  },
  "q-bounty-500m": {
    "prompt": "Name a character with a bounty of 500 million berries or more.",
    "remove": [],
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
      "Loki"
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
      "Shiki"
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
      "Foosha Village"
    ],
    "add": [
      "Nanohana",
      "Rainbase",
      "Alubarna"
    ]
  },
  "q-poneglyph-loc": {
    "remove": [
      "Ohara"
    ]
  },
  "q-villain-ruled": {
    "remove": [
      "Egghead"
    ],
    "add": [
      "Totto Land",
      "Gran Tesoro",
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
      "Sabo"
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
      "Tenguyama Hitetsu"
    ]
  },
  "q-oro-jackson": {
    "add": [
      "Douglas Bullet",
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
      "Mont Blanc Cricket"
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
      "Kozuki Oden"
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
      "Gild Tesoro",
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
      "Franky"
    ],
    "add": [
      "Zephyr",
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
      "Jesus Burgess",
      "Pekoms",
      "Zeo",
      "Pearl",
      "Mohji",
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
      "Roronoa Zoro"
    ]
  },
  "q-parents": {
    "remove": [
      "Diez Barrels",
      "Buckingham Stussy"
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
      "Gordon",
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
      "Shibo Shibo no Mi"
    ],
    "add": [
      "Baku Baku no Mi",
      "Tama Tama no Mi",
      "Gabu Gabu no Mi",
      "Juku Juku no Mi",
      "Kibi Kibi no Mi",
      "Ame Ame no Mi",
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
      "Shibo Shibo no Mi"
    ],
    "add": [
      "Toro Toro no Mi",
      "Jara Jara no Mi",
      "Ami Ami no Mi",
      "Kachi Kachi no Mi",
      "Mosa Mosa no Mi",
      "Noko Noko no Mi",
      "Atsutsu no Mi",
      "Gutsu Gutsu no Mi",
      "Pasa Pasa no Mi",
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
      "Ame Ame no Mi",
      "Goru Goru no Mi",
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
    "remove": [],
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
      "Zephyr",
      "Kong",
      "Sengoku",
      "Ryokugyu",
      "Fujitora",
      "Kizaru",
      "Aokiji",
      "Akainu"
    ]
  },
  "q-alabasta-combatants": {
    "remove": [],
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
    "remove": [
      "Hack",
      "Bartholomew Kuma"
    ],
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
      "Silvers Rayleigh"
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
      "Mont Blanc Cricket"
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
      "Fullbody",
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
      "Daddy Masterson",
      "Shyarly",
      "Capone Bege",
      "Paulie",
      "Shakuyaku",
      "Hina",
      "Donquixote Rosinante",
      "Benn Beckman",
      "Crocodile",
      "Smoker",
      "Sanji"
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
      "Kozuki Momonosuke"
    ]
  },
  "rk-fought-sanji": {
    "add": [
      "Kalifa",
      "Donquixote Doflamingo",
      "Wanze",
      "Duval",
      "Satori",
      "Kizaru",
      "Black Maria",
      "Vinsmoke Niji",
      "Gin",
      "Vergo",
      "Bon Clay",
      "Kuroobi",
      "Absalom",
      "Jabra",
      "Queen",
      "Monkey D. Luffy"
    ]
  },
  "rk-fought-whitebeard": {
    "add": [
      "Kozuki Oden",
      "Doc Q",
      "Van Augur",
      "Laffitte",
      "Shiryu",
      "Jesus Burgess",
      "Kizaru",
      "Aokiji",
      "Squard",
      "Portgas D. Ace",
      "Marshall D. Teach",
      "Akainu",
      "Gol D. Roger"
    ]
  },
  "rk-fought-big-mom": {
    "remove": [
      "Killer"
    ],
    "add": [
      "Capone Bege",
      "Queen",
      "Brook",
      "Jinbe",
      "Nami",
      "Roronoa Zoro",
      "Monkey D. Luffy",
      "Marco",
      "Kaido",
      "Eustass Kid",
      "Trafalgar Law"
    ]
  },
  "rk-fought-doflamingo": {
    "add": [
      "Smoker",
      "Little Oars Jr.",
      "Sanji",
      "Fujitora",
      "Crocodile",
      "Roronoa Zoro",
      "Trafalgar Law",
      "Monkey D. Luffy"
    ]
  },
  "rk-fought-akainu": {
    "remove": [
      "Shanks"
    ],
    "add": [
      "Inazuma",
      "Emporio Ivankov",
      "Jinbe",
      "Monkey D. Luffy",
      "Marco",
      "Aokiji",
      "Whitebeard",
      "Portgas D. Ace"
    ]
  },
  "rk-fought-kizaru": {
    "add": [
      "Whitebeard",
      "Izou",
      "Urouge",
      "Basil Hawkins",
      "Marco",
      "Sanji",
      "Roronoa Zoro",
      "Silvers Rayleigh",
      "Monkey D. Luffy"
    ]
  },
  "rk-fought-blackbeard": {
    "add": [
      "Magellan",
      "Hannyabal",
      "Vista",
      "Sengoku",
      "Thatch",
      "Marco",
      "Shanks",
      "Trafalgar Law",
      "Monkey D. Luffy",
      "Whitebeard",
      "Portgas D. Ace"
    ]
  },
  "rk-fought-shanks": {
    "remove": [
      "Akainu"
    ],
    "add": [
      "Whitebeard",
      "Ryokugyu",
      "Buggy",
      "Eustass Kid",
      "Kaido",
      "Marshall D. Teach",
      "Dracule Mihawk"
    ]
  },
  "rk-fought-enel": {
    "add": [
      "Sanji",
      "Nico Robin",
      "Roronoa Zoro",
      "Gan Fall",
      "Wyper",
      "Monkey D. Luffy"
    ]
  },
  "rk-fought-law": {
    "add": [
      "Basil Hawkins",
      "Fujitora",
      "Caesar Clown",
      "Smoker",
      "Vergo",
      "Marshall D. Teach",
      "Big Mom",
      "Kaido",
      "Donquixote Doflamingo"
    ]
  },
  "rk-mary-geoise": {
    "add": [
      "Shanks",
      "Rob Lucci",
      "Belo Betty",
      "Karasu",
      "Lindbergh",
      "Morley",
      "Boa Marigold",
      "Boa Sandersonia",
      "Donquixote Homing",
      "Saint Figarland Garling",
      "Dalton",
      "Donquixote Mjosgard",
      "Saint Shalria",
      "Saint Rosward",
      "Ryokugyu",
      "Fujitora",
      "Akainu",
      "Riku Doldo III",
      "Wapol",
      "Neptune",
      "Saint Charlos",
      "Saint Jaygarcia Saturn",
      "Koala",
      "Donquixote Rosinante",
      "Shirahoshi",
      "Nefertari Cobra",
      "Fisher Tiger",
      "Bartholomew Kuma",
      "Boa Hancock",
      "Sabo",
      "Donquixote Doflamingo",
      "Nefertari Vivi",
      "Imu"
    ]
  },
  "rk-davy-back": {
    "add": [
      "Tony Tony Chopper",
      "Capote",
      "Big Pan",
      "Pickles",
      "Hamburg",
      "Porche",
      "Nico Robin",
      "Nami",
      "Usopp",
      "Sanji",
      "Roronoa Zoro",
      "Foxy",
      "Monkey D. Luffy"
    ]
  },
  "rk-hachinosu": {
    "add": [
      "Kujaku",
      "Prince Grus",
      "Hibari",
      "Van Augur",
      "Avalo Pizarro",
      "Shiryu",
      "Jesus Burgess",
      "Helmeppo",
      "Aokiji",
      "Monkey D. Garp",
      "Koby",
      "Marshall D. Teach"
    ]
  },
  "rk-oden-execution": {
    "add": [
      "Shinobu",
      "King",
      "Queen",
      "Fukurokuju",
      "Nekomamushi",
      "Inuarashi",
      "Ashura Doji",
      "Kawamatsu",
      "Denjiro",
      "Raizo",
      "Kikunojo",
      "Kurozumi Kanjuro",
      "Kin'emon",
      "Kurozumi Orochi",
      "Kaido",
      "Kozuki Oden"
    ]
  },
  "rk-been-sabaody": {
    "add": [
      "Roronoa Zoro",
      "Nami",
      "Usopp",
      "Sanji",
      "Tony Tony Chopper",
      "Nico Robin",
      "Franky",
      "Brook",
      "Perona",
      "Heracles",
      "Haredas",
      "Demaro Black",
      "Disco",
      "Coribou",
      "Caribou",
      "Shachi",
      "Penguin",
      "Wire",
      "Heat",
      "Jean Bart",
      "Bepo",
      "Duval",
      "Saint Shalria",
      "Saint Rosward",
      "Sentomaru",
      "Capone Bege",
      "Scratchmen Apoo",
      "Urouge",
      "X Drake",
      "Basil Hawkins",
      "Jewelry Bonney",
      "Killer",
      "Saint Charlos",
      "Pappag",
      "Hatchan",
      "Camie",
      "Shakuyaku",
      "Bartholomew Kuma",
      "Kizaru",
      "Silvers Rayleigh",
      "Eustass Kid",
      "Monkey D. Luffy",
      "Trafalgar Law"
    ]
  },
  "rk-been-alabasta": {
    "add": [
      "Roronoa Zoro",
      "Nami",
      "Usopp",
      "Sanji",
      "Tony Tony Chopper",
      "Terracotta",
      "Toto",
      "Koza",
      "Karoo",
      "Lassoo",
      "Miss Merry Christmas",
      "Miss Goldenweek",
      "Miss Doublefinger",
      "Mr. 4",
      "Galdino",
      "Bon Clay",
      "Daz Bonez",
      "Igaram",
      "Chaka",
      "Pell",
      "Nico Robin",
      "Tashigi",
      "Smoker",
      "Portgas D. Ace",
      "Nefertari Cobra",
      "Crocodile",
      "Nefertari Vivi",
      "Monkey D. Luffy"
    ]
  },
  "rk-been-water-7": {
    "add": [
      "Monkey D. Luffy",
      "Roronoa Zoro",
      "Nami",
      "Usopp",
      "Sanji",
      "Tony Tony Chopper",
      "Nico Robin",
      "Aokiji",
      "Hattori",
      "Yokozuna",
      "Tilestone",
      "Peepley Lulu",
      "Mozu",
      "Kiwi",
      "Zambai",
      "Spandam",
      "Helmeppo",
      "Koby",
      "Monkey D. Garp",
      "Gonbe",
      "Chimney",
      "Blueno",
      "Tom",
      "Kokoro",
      "Kalifa",
      "Paulie",
      "Kaku",
      "Rob Lucci",
      "Franky",
      "Iceburg"
    ]
  },
  "rk-been-dressrosa": {
    "add": [
      "Monkey D. Luffy",
      "Roronoa Zoro",
      "Nami",
      "Usopp",
      "Sanji",
      "Tony Tony Chopper",
      "Nico Robin",
      "Franky",
      "Brook",
      "Kin'emon",
      "Kurozumi Kanjuro",
      "Kozuki Momonosuke",
      "Sai",
      "Boo",
      "Blue Gilly",
      "Suleiman",
      "Hack",
      "Bastille",
      "Maynard",
      "Rob Lucci",
      "Kaku",
      "Stussy",
      "Spandam",
      "Sengoku",
      "Tsuru",
      "Gatz",
      "Scarlet",
      "Ucy",
      "Gancho",
      "Wicca",
      "Bian",
      "Kabu",
      "Dagama",
      "Elizabello II",
      "Jeet",
      "Abdullah",
      "Orlumbus",
      "Hajrudin",
      "Ideo",
      "Chinjao",
      "Jesus Burgess",
      "Jora",
      "Lao G",
      "Machvise",
      "Dellinger",
      "Buffalo",
      "Baby 5",
      "Senor Pink",
      "Bellamy",
      "Koala",
      "Leo",
      "Mansherry",
      "Diamante",
      "Pica",
      "Trebol",
      "Riku Doldo III",
      "Viola",
      "Sugar",
      "Cavendish",
      "Bartolomeo",
      "Sabo",
      "Kyros",
      "Rebecca",
      "Trafalgar Law",
      "Donquixote Doflamingo",
      "Fujitora"
    ]
  },
  "rk-been-whole-cake": {
    "add": [
      "Nami",
      "Tony Tony Chopper",
      "Carrot",
      "Charlotte Praline",
      "Charlotte Compote",
      "Charlotte Opera",
      "Charlotte Galette",
      "Charlotte Mont-d'Or",
      "Charlotte Amande",
      "Kingbaum",
      "Prometheus",
      "Zeus",
      "Streusen",
      "Tamago",
      "Stussy",
      "Morgans",
      "Gotti",
      "Vito",
      "Capone Pez",
      "Charlotte Chiffon",
      "Charlotte Daifuku",
      "Charlotte Oven",
      "Charlotte Brulee",
      "Charlotte Perospero",
      "Charlotte Smoothie",
      "Charlotte Cracker",
      "Pekoms",
      "Pedro",
      "Brook",
      "Vinsmoke Yonji",
      "Vinsmoke Niji",
      "Vinsmoke Ichiji",
      "Vinsmoke Reiju",
      "Vinsmoke Judge",
      "Capone Bege",
      "Jinbe",
      "Monkey D. Luffy",
      "Sanji",
      "Charlotte Pudding",
      "Charlotte Katakuri",
      "Big Mom"
    ]
  },
  "rk-been-zou": {
    "add": [
      "Monkey D. Luffy",
      "Roronoa Zoro",
      "Nami",
      "Usopp",
      "Sanji",
      "Tony Tony Chopper",
      "Nico Robin",
      "Franky",
      "Brook",
      "Capone Bege",
      "Vito",
      "Gotti",
      "Gol D. Roger",
      "Kozuki Oden",
      "Scopper Gaban",
      "Ginrummy",
      "Zunesha",
      "Zepo",
      "Milky",
      "Tristan",
      "Miyagi",
      "Bariete",
      "Black Back",
      "Roddy",
      "Shishilian",
      "Giovanni",
      "Concelot",
      "Pekoms",
      "Sheepshead",
      "Bepo",
      "Jack",
      "Trafalgar Law",
      "Kurozumi Kanjuro",
      "Kozuki Momonosuke",
      "Kin'emon",
      "Raizo",
      "Wanda",
      "Pedro",
      "Carrot",
      "Inuarashi",
      "Nekomamushi"
    ]
  },
  "rk-been-egghead": {
    "add": [
      "Monkey D. Luffy",
      "Roronoa Zoro",
      "Nami",
      "Usopp",
      "Sanji",
      "Tony Tony Chopper",
      "Nico Robin",
      "Franky",
      "Brook",
      "Jinbe",
      "Catarina Devon",
      "Van Augur",
      "Caribou",
      "Hattori",
      "Doll",
      "Bluegrass",
      "Emet",
      "S-Shark",
      "S-Bear",
      "S-Hawk",
      "S-Snake",
      "Brogy",
      "Dorry",
      "Saint Shepherd Ju Peter",
      "Saint Ethanbaron V. Nusjuro",
      "Saint Marcus Mars",
      "Saint Topman Warcury",
      "Sentomaru",
      "York",
      "Shaka",
      "Pythagoras",
      "Atlas",
      "Edison",
      "Lilith",
      "Stussy",
      "Bartholomew Kuma",
      "Kaku",
      "Jewelry Bonney",
      "Saint Jaygarcia Saturn",
      "Kizaru",
      "Dr. Vegapunk",
      "Rob Lucci"
    ]
  },
  "rk-been-thriller-bark": {
    "add": [
      "Monkey D. Luffy",
      "Roronoa Zoro",
      "Nami",
      "Usopp",
      "Sanji",
      "Tony Tony Chopper",
      "Nico Robin",
      "Franky",
      "Tararan",
      "Inuppe",
      "Jigoro",
      "Kumashi",
      "Shimotsuki Ryuma",
      "Victoria Cindry",
      "Charlotte Lola",
      "Oars",
      "Bartholomew Kuma",
      "Dr. Hogback",
      "Absalom",
      "Perona",
      "Brook",
      "Gecko Moria"
    ]
  },
  "rk-been-amazon-lily": {
    "add": [
      "Silvers Rayleigh",
      "Jinbe",
      "Trafalgar Law",
      "Bepo",
      "Emporio Ivankov",
      "Marshall D. Teach",
      "Koby",
      "Catarina Devon",
      "Vasco Shot",
      "S-Snake",
      "S-Hawk",
      "Rindo",
      "Ran",
      "Kikyo",
      "Momonga",
      "Aphelandra",
      "Sweet Pea",
      "Boa Marigold",
      "Boa Sandersonia",
      "Gloriosa",
      "Marguerite",
      "Monkey D. Luffy",
      "Boa Hancock"
    ]
  },
  "rk-been-drum": {
    "add": [
      "Nami",
      "Sanji",
      "Usopp",
      "Roronoa Zoro",
      "Portgas D. Ace",
      "Robson",
      "Isshi-20",
      "Marshall D. Teach",
      "Karoo",
      "Chessmarimo",
      "Kuromarimo",
      "Chess",
      "Nefertari Vivi",
      "Monkey D. Luffy",
      "Dr. Hiriluk",
      "Dalton",
      "Wapol",
      "Dr. Kureha",
      "Tony Tony Chopper"
    ]
  },
  "rk-been-punk-hazard": {
    "add": [
      "Monkey D. Luffy",
      "Roronoa Zoro",
      "Nami",
      "Usopp",
      "Sanji",
      "Tony Tony Chopper",
      "Nico Robin",
      "Franky",
      "Brook",
      "Kaido",
      "King",
      "Dr. Vegapunk",
      "Buffalo",
      "Baby 5",
      "Scotch",
      "Rock",
      "Smiley",
      "Mocha",
      "Brownbeard",
      "Donquixote Doflamingo",
      "Aokiji",
      "Akainu",
      "Kozuki Momonosuke",
      "Kin'emon",
      "Vergo",
      "Monet",
      "Tashigi",
      "Smoker",
      "Trafalgar Law",
      "Caesar Clown"
    ]
  },
  "rk-been-jaya": {
    "add": [
      "Sanji",
      "Tony Tony Chopper",
      "Nico Robin",
      "Donquixote Doflamingo",
      "Van Augur",
      "Stronger",
      "Kalgara",
      "Mont Blanc Noland",
      "Sarquiss",
      "Laffitte",
      "Doc Q",
      "Jesus Burgess",
      "Shoujou",
      "Masira",
      "Mont Blanc Cricket",
      "Bellamy",
      "Marshall D. Teach",
      "Roronoa Zoro",
      "Nami",
      "Usopp",
      "Monkey D. Luffy"
    ]
  },
  "rk-been-enies-lobby": {
    "add": [
      "Monkey D. Luffy",
      "Roronoa Zoro",
      "Nami",
      "Usopp",
      "Sanji",
      "Tony Tony Chopper",
      "Funkfreed",
      "Hattori",
      "Nero",
      "Wanze",
      "Oimo",
      "Kashii",
      "Gomorrah",
      "Sodom",
      "Mozu",
      "Kiwi",
      "Zambai",
      "Yokozuna",
      "Gonbe",
      "Chimney",
      "Kokoro",
      "Paulie",
      "Fukurou",
      "Kumadori",
      "Blueno",
      "Jabra",
      "Kalifa",
      "Kaku",
      "Franky",
      "Nico Robin",
      "Rob Lucci",
      "Spandam"
    ]
  },
  "rk-been-onigashima": {
    "add": [
      "Nami",
      "Usopp",
      "Sanji",
      "Tony Tony Chopper",
      "Nico Robin",
      "Franky",
      "Brook",
      "Jinbe",
      "Kikunojo",
      "Denjiro",
      "Raizo",
      "Kawamatsu",
      "Inuarashi",
      "Nekomamushi",
      "Carrot",
      "Izou",
      "Ashura Doji",
      "Shinobu",
      "Tama",
      "Hyogoro",
      "Charlotte Perospero",
      "Fukurokuju",
      "Zeus",
      "Prometheus",
      "Napoleon",
      "Bao Huang",
      "Ginrummy",
      "Sheepshead",
      "Daifugo",
      "Babanuki",
      "Scratchmen Apoo",
      "X Drake",
      "Basil Hawkins",
      "Speed",
      "Holdem",
      "Black Maria",
      "Who's-Who",
      "Page One",
      "Ulti",
      "Sasaki",
      "Marco",
      "Kozuki Hiyori",
      "Kurozumi Orochi",
      "Kurozumi Kanjuro",
      "Kin'emon",
      "Kozuki Momonosuke",
      "Jack",
      "Queen",
      "King",
      "Big Mom",
      "Yamato",
      "Killer",
      "Eustass Kid",
      "Trafalgar Law",
      "Roronoa Zoro",
      "Monkey D. Luffy",
      "Kaido"
    ]
  },
  "rk-been-foosha": {
    "add": [
      "Uta",
      "Magra",
      "Dogra",
      "Higuma",
      "Yasopp",
      "Lucky Roux",
      "Benn Beckman",
      "Curly Dadan",
      "Portgas D. Ace",
      "Monkey D. Garp",
      "Woop Slap",
      "Makino",
      "Shanks",
      "Monkey D. Luffy"
    ]
  },
  "rk-been-loguetown": {
    "add": [
      "Shanks",
      "Daddy Masterson",
      "Bartolomeo",
      "Dracule Mihawk",
      "Crocodile",
      "Donquixote Doflamingo",
      "Gecko Moria",
      "Ipponmatsu",
      "Usopp",
      "Nami",
      "Sanji",
      "Roronoa Zoro",
      "Cabaji",
      "Mohji",
      "Alvida",
      "Monkey D. Dragon",
      "Buggy",
      "Tashigi",
      "Smoker",
      "Monkey D. Luffy",
      "Gol D. Roger"
    ]
  },
  "rk-been-laugh-tale": {
    "remove": [
      "Kozuki Toki"
    ],
    "add": [
      "Sunbell",
      "Seagull Guns Nozdon",
      "Taro",
      "Doringo",
      "Millet Pine",
      "Spencer",
      "Petermoo",
      "Max Marks",
      "Joy Boy",
      "Scopper Gaban",
      "Crocus",
      "Kozuki Oden",
      "Silvers Rayleigh",
      "Gol D. Roger"
    ]
  },
  "rk-been-mt-colubo": {
    "add": [
      "Bluejam",
      "Porchemy",
      "Makino",
      "Dogra",
      "Magra",
      "Monkey D. Garp",
      "Curly Dadan",
      "Sabo",
      "Portgas D. Ace",
      "Monkey D. Luffy"
    ]
  },
  "rk-been-goa": {
    "add": [
      "Shanks",
      "Makino",
      "Woop Slap",
      "Higuma",
      "Dogra",
      "Magra",
      "Monkey D. Garp",
      "Curly Dadan",
      "Outlook III",
      "Sterry",
      "Porchemy",
      "Bluejam",
      "Monkey D. Dragon",
      "Portgas D. Ace",
      "Monkey D. Luffy",
      "Sabo"
    ]
  },
  "rk-been-baltigo": {
    "add": [
      "Jesus Burgess",
      "Marshall D. Teach",
      "Belo Betty",
      "Lindbergh",
      "Karasu",
      "Morley",
      "Bartholomew Kuma",
      "Hack",
      "Inazuma",
      "Nico Robin",
      "Emporio Ivankov",
      "Koala",
      "Sabo",
      "Monkey D. Dragon"
    ]
  },
  "rk-fruit-billion": {
    "add": [
      "Boa Hancock",
      "Loki",
      "Jack",
      "Queen",
      "King",
      "Marco",
      "Charlotte Katakuri",
      "Crocodile",
      "Buggy",
      "Eustass Kid",
      "Trafalgar Law",
      "Whitebeard",
      "Big Mom",
      "Kaido",
      "Marshall D. Teach",
      "Monkey D. Luffy"
    ]
  },
  "rk-level-6": {
    "add": [
      "Shiryu",
      "Shiki",
      "Douglas Bullet",
      "Byrnndi World",
      "Sanjuan Wolf",
      "Vasco Shot",
      "Catarina Devon",
      "Avalo Pizarro",
      "Jinbe",
      "Crocodile",
      "Portgas D. Ace"
    ]
  },
  "rk-fruit-worst-generation": {
    "add": [
      "Hito Hito no Mi, Model: Nika",
      "SMILE",
      "Toshi Toshi no Mi",
      "Shiro Shiro no Mi",
      "Oto Oto no Mi",
      "Ryu Ryu no Mi, Model: Allosaurus",
      "Wara Wara no Mi",
      "Gura Gura no Mi",
      "Yami Yami no Mi",
      "Jiki Jiki no Mi",
      "Ope Ope no Mi",
      "Gomu Gomu no Mi"
    ]
  },
  "rk-fruit-marines": {
    "add": [
      "Woshu Woshu no Mi",
      "Muchi Muchi no Mi",
      "Sabi Sabi no Mi",
      "Beri Beri no Mi",
      "Ryu Ryu no Mi, Model: Allosaurus",
      "Ori Ori no Mi",
      "Hito Hito no Mi, Model: Daibutsu",
      "Mori Mori no Mi",
      "Zushi Zushi no Mi",
      "Moku Moku no Mi",
      "Hie Hie no Mi",
      "Pika Pika no Mi",
      "Magu Magu no Mi"
    ]
  },
  "rk-fruit-wano": {
    "add": [
      "Kibi Kibi no Mi",
      "Inu Inu no Mi, Model: Okuchi no Makami",
      "Mane Mane no Mi",
      "Juku Juku no Mi",
      "Maki Maki no Mi",
      "Hebi Hebi no Mi, Model: Yamata no Orochi",
      "Fude Fude no Mi",
      "Fuku Fuku no Mi",
      "Toki Toki no Mi",
      "Uo Uo no Mi, Model: Seiryu"
    ]
  },
  "rk-fruit-donquixote": {
    "add": [
      "Ope Ope no Mi",
      "Bane Bane no Mi",
      "Ato Ato no Mi",
      "Ton Ton no Mi",
      "Pamu Pamu no Mi",
      "Sui Sui no Mi",
      "Yuki Yuki no Mi",
      "Hira Hira no Mi",
      "Guru Guru no Mi",
      "Buki Buki no Mi",
      "Beta Beta no Mi",
      "Ishi Ishi no Mi",
      "Hobi Hobi no Mi",
      "Nagi Nagi no Mi",
      "Ito Ito no Mi"
    ]
  },
  "rk-fruit-animals": {
    "add": [
      "Inu Inu no Mi, Model: Tanuki",
      "Uma Uma no Mi",
      "Sara Sara no Mi, Model: Axolotl",
      "Uma Uma no Mi, Model: Pegasus",
      "Zou Zou no Mi",
      "Inu Inu no Mi, Model: Dachshund",
      "Hito Hito no Mi"
    ]
  },
  "rk-blonde": {
    "add": [
      "Carrot",
      "Marguerite",
      "Paulie",
      "Kaya",
      "Helmeppo",
      "Kalifa",
      "Zeff",
      "Basil Hawkins",
      "Donquixote Rosinante",
      "Bellamy",
      "Cavendish",
      "Killer",
      "Marco",
      "Donquixote Doflamingo",
      "Sabo",
      "Sanji"
    ]
  },
  "rk-prosthetic": {
    "add": [
      "Zephyr",
      "Kyros",
      "Shiki",
      "Morgan",
      "Bartholomew Kuma",
      "Aokiji",
      "Zeff",
      "Eustass Kid",
      "Crocodile",
      "Franky"
    ]
  },
  "rk-from-north-blue": {
    "add": [
      "Bellamy",
      "Penguin",
      "Shachi",
      "Vinsmoke Yonji",
      "Vinsmoke Niji",
      "Vinsmoke Ichiji",
      "Mont Blanc Cricket",
      "Mont Blanc Noland",
      "Vinsmoke Reiju",
      "Vinsmoke Judge",
      "Donquixote Rosinante",
      "X Drake",
      "Basil Hawkins",
      "Donquixote Doflamingo",
      "Sanji",
      "Trafalgar Law"
    ]
  },
  "rk-from-west-blue": {
    "add": [
      "Brook",
      "Gotti",
      "Vito",
      "Laffitte",
      "Professor Clover",
      "Nico Olvia",
      "Capone Bege",
      "Nico Robin"
    ]
  },
  "rk-east-blue-captain": {
    "remove": [
      "Arlong"
    ],
    "add": [
      "Bluejam",
      "Bartolomeo",
      "Usopp",
      "Alvida",
      "Don Krieg",
      "Kuro",
      "Buggy",
      "Gol D. Roger",
      "Monkey D. Luffy"
    ]
  },
  "rk-lost-parent": {
    "add": [
      "Usopp",
      "Nefertari Vivi",
      "Jewelry Bonney",
      "Manboshi",
      "Ryuboshi",
      "Nojiko",
      "Fukaboshi",
      "Donquixote Rosinante",
      "Rebecca",
      "Donquixote Doflamingo",
      "Shirahoshi",
      "Sanji",
      "Kozuki Hiyori",
      "Kozuki Momonosuke",
      "Portgas D. Ace",
      "Trafalgar Law",
      "Nami",
      "Nico Robin"
    ]
  },
  "rk-twins": {
    "remove": [
      "Charlotte Brulee"
    ],
    "add": [
      "Charlotte Lola",
      "Charlotte Chiffon",
      "Charlotte Oven",
      "Charlotte Daifuku",
      "Vinsmoke Yonji",
      "Vinsmoke Niji",
      "Vinsmoke Ichiji",
      "Charlotte Katakuri",
      "Sanji"
    ]
  },
  "rk-animal-epithet": {
    "add": [
      "Akainu",
      "Aokiji",
      "Kizaru",
      "Ryokugyu",
      "Fujitora",
      "Squard",
      "Cavendish",
      "Bellamy",
      "Foxy",
      "Shiki",
      "Marco",
      "Dracule Mihawk",
      "Nami"
    ]
  },
  "rk-number-name": {
    "add": [
      "Bon Clay",
      "Igaram",
      "Vinsmoke Reiju",
      "Isshi-20",
      "Mr. 13",
      "Mr. 11",
      "Mr. 9",
      "Mr. 7",
      "Mr. 4",
      "Mr. 5",
      "Galdino",
      "Daz Bonez",
      "Page One",
      "Vinsmoke Yonji",
      "Vinsmoke Niji",
      "Vinsmoke Ichiji",
      "Hatchan",
      "Sanji"
    ]
  },
  "rk-food-name": {
    "add": [
      "Charlotte Chiffon",
      "Gin",
      "Charlotte Flampe",
      "Charlotte Snack",
      "Carne",
      "Patty",
      "Tamago",
      "Charlotte Mont-d'Or",
      "Charlotte Moscato",
      "Charlotte Opera",
      "Charlotte Praline",
      "Charlotte Compote",
      "Charlotte Amande",
      "Charlotte Galette",
      "Charlotte Brulee",
      "Kozuki Sukiyaki",
      "Charlotte Daifuku",
      "Charlotte Cracker",
      "Charlotte Smoothie",
      "Charlotte Pudding",
      "Kozuki Oden"
    ]
  },
  "rk-baroque-day-names": {
    "add": [
      "Miss Mother's Day",
      "Miss Tuesday",
      "Miss Thursday",
      "Miss Saturday",
      "Miss Friday",
      "Miss Father's Day",
      "Miss Monday",
      "Miss Merry Christmas",
      "Miss Goldenweek",
      "Miss Valentine",
      "Nefertari Vivi",
      "Nico Robin"
    ]
  },
  "rk-disguise": {
    "add": [
      "Bon Clay",
      "Shimotsuki Yasuie",
      "Stussy",
      "Vergo",
      "Igaram",
      "Blueno",
      "Kurozumi Kanjuro",
      "Roronoa Zoro",
      "Sanji",
      "Kalifa",
      "Kaku",
      "Rob Lucci",
      "Kozuki Hiyori",
      "Kuro",
      "Donquixote Doflamingo",
      "Nefertari Vivi",
      "Crocodile",
      "Nico Robin",
      "Monkey D. Luffy",
      "Usopp"
    ]
  },
  "rk-cooks": {
    "add": [
      "Charlotte Chiffon",
      "Terracotta",
      "Wanze",
      "Streusen",
      "Carne",
      "Patty",
      "Charlotte Pudding",
      "Zeff",
      "Sanji"
    ]
  },
  "rk-scientists": {
    "add": [
      "Franky",
      "Shaka",
      "York",
      "Atlas",
      "Pythagoras",
      "Edison",
      "Lilith",
      "Dr. Hogback",
      "Queen",
      "Vinsmoke Judge",
      "Caesar Clown",
      "Dr. Vegapunk"
    ]
  },
  "rk-samurai": {
    "add": [
      "Izou",
      "Shimotsuki Ushimaru",
      "Shimotsuki Yasuie",
      "Shimotsuki Ryuma",
      "Ashura Doji",
      "Kawamatsu",
      "Denjiro",
      "Kurozumi Kanjuro",
      "Kikunojo",
      "Kozuki Oden",
      "Kin'emon"
    ]
  },
  "rk-pirate-swordsmen": {
    "add": [
      "Hatchan",
      "Charlotte Cracker",
      "Shiki",
      "Cabaji",
      "Cavendish",
      "Shiryu",
      "Vista",
      "Kozuki Oden",
      "Silvers Rayleigh",
      "Brook",
      "Dracule Mihawk",
      "Shanks",
      "Roronoa Zoro"
    ]
  },
  "rk-rokushiki-users": {
    "add": [
      "Who's-Who",
      "Gismonda",
      "Joseph",
      "Maha",
      "Guernica",
      "Nero",
      "Stussy",
      "Koby",
      "Fukurou",
      "Kumadori",
      "Blueno",
      "Jabra",
      "Kalifa",
      "Kaku",
      "Rob Lucci"
    ]
  },
  "rk-former-marines": {
    "add": [
      "Donquixote Rosinante",
      "Binz",
      "Ain",
      "Jaguar D. Saul",
      "Morgan",
      "Bell-mere",
      "Zephyr",
      "X Drake",
      "Aokiji"
    ]
  },
  "rk-marine-below-vice-admiral": {
    "add": [
      "Ripper",
      "Hibari",
      "Prince Grus",
      "Brannew",
      "Jango",
      "Fullbody",
      "Nezumi",
      "Hina",
      "Morgan",
      "Tashigi",
      "Helmeppo",
      "Koby"
    ]
  },
  "rk-marine-fruit-users": {
    "add": [
      "Tsuru",
      "Kujaku",
      "Prince Grus",
      "X Drake",
      "Hina",
      "Sengoku",
      "Ryokugyu",
      "Fujitora",
      "Smoker",
      "Aokiji",
      "Kizaru",
      "Akainu"
    ]
  },
  "rk-captain-fruit-users": {
    "add": [
      "Boa Hancock",
      "Gild Tesoro",
      "Shiki",
      "Caribou",
      "Bartolomeo",
      "Bellamy",
      "Alvida",
      "Foxy",
      "Jewelry Bonney",
      "Capone Bege",
      "Scratchmen Apoo",
      "Basil Hawkins",
      "Donquixote Doflamingo",
      "Crocodile",
      "Gecko Moria",
      "Buggy",
      "Eustass Kid",
      "Trafalgar Law",
      "Big Mom",
      "Kaido",
      "Whitebeard",
      "Marshall D. Teach",
      "Monkey D. Luffy"
    ]
  },
  "rk-ally-fruit-users": {
    "add": [
      "Viola",
      "Jewelry Bonney",
      "Pekoms",
      "Shinobu",
      "Raizo",
      "Mansherry",
      "Leo",
      "Inazuma",
      "Galdino",
      "Kin'emon",
      "Kozuki Momonosuke",
      "Bartolomeo",
      "Emporio Ivankov",
      "Bon Clay",
      "Boa Hancock",
      "Yamato",
      "Marco",
      "Sabo",
      "Trafalgar Law"
    ]
  },
  "rk-bounty-3b": {
    "add": [
      "Dracule Mihawk",
      "Eustass Kid",
      "Trafalgar Law",
      "Buggy",
      "Monkey D. Luffy",
      "Marshall D. Teach",
      "Shanks",
      "Big Mom",
      "Kaido",
      "Whitebeard",
      "Gol D. Roger"
    ]
  },
  "rk-royal-children": {
    "add": [
      "Kozuki Momonosuke",
      "Kozuki Hiyori",
      "Manboshi",
      "Ryuboshi",
      "Fukaboshi",
      "Vinsmoke Yonji",
      "Vinsmoke Niji",
      "Vinsmoke Ichiji",
      "Vinsmoke Reiju",
      "Mansherry",
      "Viola",
      "Rebecca",
      "Sanji",
      "Shirahoshi",
      "Nefertari Vivi"
    ]
  },
  "rk-pet-owners": {
    "add": [
      "Gan Fall",
      "Shirahoshi",
      "Chimney",
      "Ohm",
      "Conis",
      "Mr. 4",
      "Mohji",
      "Spandam",
      "Boa Hancock",
      "Tama",
      "Rob Lucci",
      "Nefertari Vivi"
    ]
  },
  "rk-smoke-gas-poison": {
    "add": [
      "Gin",
      "Doc Q",
      "Queen",
      "Vinsmoke Reiju",
      "Magellan",
      "Caesar Clown",
      "Smoker"
    ]
  },
  "rk-rescued-by-luffy": {
    "add": [
      "Portgas D. Ace",
      "Buggy",
      "Galdino",
      "Bon Clay",
      "Dr. Vegapunk",
      "Jinbe",
      "Shirahoshi",
      "Tama",
      "Kozuki Momonosuke",
      "Koby",
      "Camie",
      "Sanji",
      "Roronoa Zoro",
      "Nami",
      "Nico Robin"
    ]
  },
  "rk-law-flashback": {
    "add": [
      "Trafalgar Law",
      "Lammy",
      "Gladius",
      "Senor Pink",
      "Lao G",
      "Machvise",
      "Jora",
      "Dellinger",
      "Sengoku",
      "Buffalo",
      "Baby 5",
      "Pica",
      "Diamante",
      "Trebol",
      "Vergo",
      "Donquixote Doflamingo",
      "Donquixote Rosinante"
    ]
  },
  "rk-kuma-flashback": {
    "add": [
      "Monkey D. Garp",
      "Gol D. Roger",
      "Saint Figarland Garling",
      "Clapp",
      "Bekori",
      "Saint Jaygarcia Saturn",
      "Dr. Vegapunk",
      "Ginny",
      "Monkey D. Dragon",
      "Emporio Ivankov",
      "Jewelry Bonney",
      "Bartholomew Kuma"
    ]
  },
  "rk-sanji-flashback": {
    "add": [
      "Patty",
      "Carne",
      "Cosette",
      "Vinsmoke Sora",
      "Vinsmoke Yonji",
      "Vinsmoke Niji",
      "Vinsmoke Ichiji",
      "Vinsmoke Reiju",
      "Vinsmoke Judge",
      "Zeff",
      "Sanji"
    ]
  },
  "rk-paradise-islands": {
    "add": [
      "Skypiea",
      "Banaro Island",
      "Mock Town",
      "Long Ring Long Land",
      "Twin Cape",
      "Marineford",
      "Sabaody Archipelago",
      "Enies Lobby",
      "Whisky Peak",
      "Jaya",
      "Little Garden",
      "Water 7",
      "Drum Island",
      "Alabasta"
    ]
  },
  "rk-roger-places": {
    "add": [
      "Fish-Man Island",
      "Zou",
      "Shandora",
      "God Valley",
      "Water 7",
      "Skypiea",
      "Wano Country",
      "Loguetown",
      "Laugh Tale"
    ]
  },
  "rk-warlord-crews": {
    "add": [
      "Buggy's Delivery",
      "Buggy Pirates",
      "Sun Pirates",
      "Thriller Bark Pirates",
      "Blackbeard Pirates",
      "Baroque Works",
      "Kuja Pirates",
      "Heart Pirates",
      "Donquixote Pirates"
    ]
  },
  "rk-paradise-arcs": {
    "add": [
      "Return to Sabaody Arc",
      "Post-Enies Lobby Arc",
      "Reverse Mountain Arc",
      "Long Ring Long Land Arc",
      "Whisky Peak Arc",
      "Jaya Arc",
      "Little Garden Arc",
      "Sabaody Archipelago Arc",
      "Marineford Arc",
      "Drum Island Arc",
      "Thriller Bark Arc",
      "Water 7 Arc",
      "Enies Lobby Arc",
      "Skypiea Arc",
      "Alabasta Arc"
    ]
  },
  "rk-warlord-supernova-ships": {
    "add": [
      "Saber of Xebec",
      "Big Top",
      "Nostra Castello",
      "Hitsugibune",
      "Numancia Flamingo",
      "Perfume Yuda",
      "Victoria Punk",
      "Thriller Bark",
      "Polar Tang",
      "Thousand Sunny"
    ]
  },
  "rk-flying-fruits": {
    "add": [
      "Tori Tori no Mi, Model: Albatross",
      "Itsumade",
      "Uma Uma no Mi, Model: Pegasus",
      "Gasu Gasu no Mi",
      "Ito Ito no Mi",
      "Tori Tori no Mi, Model: Falcon",
      "Fuwa Fuwa no Mi",
      "Ryu Ryu no Mi, Model: Pteranodon",
      "Uo Uo no Mi, Model: Seiryu",
      "Tori Tori no Mi, Model: Phoenix"
    ]
  },
  "rk-ally-fruits": {
    "add": [
      "Uo Uo no Mi, Model: Seiryu",
      "Giro Giro no Mi",
      "Toshi Toshi no Mi",
      "Nikyu Nikyu no Mi",
      "Kame Kame no Mi",
      "Juku Juku no Mi",
      "Maki Maki no Mi",
      "Chiyu Chiyu no Mi",
      "Nui Nui no Mi",
      "Choki Choki no Mi",
      "Fuku Fuku no Mi",
      "Doru Doru no Mi",
      "Bari Bari no Mi",
      "Horu Horu no Mi",
      "Mane Mane no Mi",
      "Inu Inu no Mi, Model: Okuchi no Makami",
      "Mero Mero no Mi",
      "Tori Tori no Mi, Model: Phoenix",
      "Mera Mera no Mi",
      "Ope Ope no Mi"
    ]
  },
  "rk-awakened-fruits": {
    "add": [
      "Hito Hito no Mi, Model: Nika",
      "Neko Neko no Mi, Model: Leopard",
      "Ito Ito no Mi",
      "Jiki Jiki no Mi",
      "Mochi Mochi no Mi",
      "Ope Ope no Mi",
      "Gomu Gomu no Mi"
    ]
  },
  "rk-dead-user-fruits": {
    "add": [
      "Yuki Yuki no Mi",
      "Suke Suke no Mi",
      "Mane Mane no Mi",
      "Bari Bari no Mi",
      "Soru Soru no Mi",
      "Nomi Nomi no Mi",
      "Yomi Yomi no Mi",
      "Gomu Gomu no Mi",
      "Gyuki",
      "Sara Sara no Mi, Model: Axolotl",
      "Fude Fude no Mi",
      "Hebi Hebi no Mi, Model: Yamata no Orochi",
      "Toki Toki no Mi",
      "Nagi Nagi no Mi",
      "Gura Gura no Mi",
      "Mera Mera no Mi"
    ]
  },
  "rk-movie-fruits": {
    "add": [
      "Modo Modo no Mi",
      "Mosa Mosa no Mi",
      "Moa Moa no Mi",
      "Ame Ame no Mi",
      "Gasha Gasha no Mi",
      "Uta Uta no Mi",
      "Goru Goru no Mi",
      "Fuwa Fuwa no Mi"
    ]
  },
  "rk-arc-whisky-peak": {
    "add": [
      "Sanji",
      "Usopp",
      "Miss Monday",
      "Mr. 9",
      "Miss Valentine",
      "Mr. 5",
      "Karoo",
      "Nico Robin",
      "Igaram",
      "Nefertari Vivi",
      "Roronoa Zoro",
      "Nami",
      "Monkey D. Luffy"
    ]
  },
  "rk-arc-long-ring": {
    "add": [
      "Capote",
      "Tonjit",
      "Big Pan",
      "Pickles",
      "Hamburg",
      "Porche",
      "Foxy",
      "Aokiji",
      "Nami",
      "Tony Tony Chopper",
      "Sanji",
      "Roronoa Zoro",
      "Usopp",
      "Nico Robin",
      "Monkey D. Luffy"
    ]
  },
  "rk-arc-post-enies": {
    "add": [
      "Monkey D. Luffy",
      "Roronoa Zoro",
      "Nami",
      "Usopp",
      "Sanji",
      "Tony Tony Chopper",
      "Nico Robin",
      "Aokiji",
      "Akainu",
      "Mozu",
      "Kiwi",
      "Chimney",
      "Gonbe",
      "Zambai",
      "Marshall D. Teach",
      "Portgas D. Ace",
      "Marco",
      "Shanks",
      "Whitebeard",
      "Kokoro",
      "Paulie",
      "Iceburg",
      "Franky",
      "Helmeppo",
      "Koby",
      "Monkey D. Garp"
    ]
  },
  "rk-arc-return-sabaody": {
    "add": [
      "Roronoa Zoro",
      "Nami",
      "Usopp",
      "Sanji",
      "Tony Tony Chopper",
      "Nico Robin",
      "Franky",
      "Brook",
      "Boa Hancock",
      "Demaro Black",
      "Duval",
      "Coribou",
      "Caribou",
      "Sentomaru",
      "Pappag",
      "Hatchan",
      "Camie",
      "Shakuyaku",
      "Monkey D. Luffy",
      "Silvers Rayleigh"
    ]
  },
  "rk-arc-levely": {
    "add": [
      "Viola",
      "Dagama",
      "Elizabello II",
      "Fukaboshi",
      "Belo Betty",
      "Lindbergh",
      "Karasu",
      "Morley",
      "Donquixote Mjosgard",
      "Saint Charlos",
      "Sterry",
      "Wapol",
      "Dalton",
      "Riku Doldo III",
      "Bartholomew Kuma",
      "Ryokugyu",
      "Fujitora",
      "Neptune",
      "Shirahoshi",
      "Sabo",
      "Imu",
      "Nefertari Cobra",
      "Nefertari Vivi"
    ]
  },
  "rk-going-merry-crew": {
    "add": [
      "Johnny",
      "Yosaku",
      "Paulie",
      "Bon Clay",
      "Franky",
      "Karoo",
      "Nefertari Vivi",
      "Nico Robin",
      "Tony Tony Chopper",
      "Sanji",
      "Usopp",
      "Nami",
      "Roronoa Zoro",
      "Monkey D. Luffy"
    ]
  },
  "rk-straw-hat-guests": {
    "add": [
      "Hatchan",
      "Yosaku",
      "Johnny",
      "Pappag",
      "Camie",
      "Jewelry Bonney",
      "Pekoms",
      "Pedro",
      "Caesar Clown",
      "Kin'emon",
      "Carrot",
      "Kozuki Momonosuke",
      "Karoo",
      "Trafalgar Law",
      "Nefertari Vivi"
    ]
  },
  "rk-sentenced-to-death": {
    "add": [
      "Mont Blanc Noland",
      "Tom",
      "Shimotsuki Yasuie",
      "Nico Robin",
      "Roronoa Zoro",
      "Kozuki Oden",
      "Monkey D. Luffy",
      "Portgas D. Ace",
      "Gol D. Roger"
    ]
  },
  "rk-self-sacrifice": {
    "add": [
      "Jaguar D. Saul",
      "Tom",
      "Pell",
      "Shimotsuki Yasuie",
      "Dr. Hiriluk",
      "Bartholomew Kuma",
      "Pedro",
      "Kozuki Oden",
      "Bell-mere",
      "Donquixote Rosinante",
      "Whitebeard",
      "Portgas D. Ace"
    ]
  },
  "rk-thought-dead": {
    "add": [
      "Kozuki Momonosuke",
      "Kyros",
      "Igaram",
      "Bon Clay",
      "Kozuki Hiyori",
      "Gecko Moria",
      "Pell",
      "Sabo"
    ]
  },
  "rk-fought-warlord": {
    "add": [
      "Fujitora",
      "Sanji",
      "Big Mom",
      "Chaka",
      "Vergo",
      "Kaido",
      "Vista",
      "Jozu",
      "Smoker",
      "Whitebeard",
      "Shanks",
      "Portgas D. Ace",
      "Trafalgar Law",
      "Roronoa Zoro",
      "Monkey D. Luffy"
    ]
  },
  "rk-fought-all-star": {
    "add": [
      "Big Mom",
      "Shishilian",
      "Wanda",
      "Pedro",
      "Fujitora",
      "Nekomamushi",
      "Inuarashi",
      "Marco",
      "Sanji",
      "Roronoa Zoro"
    ]
  },
  "rk-fought-donquixote": {
    "add": [
      "Sanji",
      "Cavendish",
      "Fujitora",
      "Leo",
      "Bartolomeo",
      "Sai",
      "Tashigi",
      "Smoker",
      "Rebecca",
      "Kyros",
      "Franky",
      "Usopp",
      "Roronoa Zoro",
      "Trafalgar Law",
      "Monkey D. Luffy"
    ]
  },
  "rk-fought-baroque": {
    "add": [
      "Nefertari Vivi",
      "Igaram",
      "Brogy",
      "Dorry",
      "Portgas D. Ace",
      "Tony Tony Chopper",
      "Usopp",
      "Nami",
      "Sanji",
      "Roronoa Zoro",
      "Monkey D. Luffy"
    ]
  },
  "rk-fought-big-mom-pirates": {
    "add": [
      "Nami",
      "Brook",
      "Jinbe",
      "Sanji",
      "Vinsmoke Reiju",
      "Vinsmoke Yonji",
      "Vinsmoke Niji",
      "Vinsmoke Ichiji",
      "Queen",
      "Kaido",
      "Roronoa Zoro",
      "Tony Tony Chopper",
      "Carrot",
      "Pedro",
      "Capone Bege",
      "Marco",
      "Eustass Kid",
      "Trafalgar Law",
      "Monkey D. Luffy"
    ]
  },
  "rk-fought-blackbeard-pirates": {
    "add": [
      "Koby",
      "Thatch",
      "Hannyabal",
      "Magellan",
      "Bepo",
      "Sengoku",
      "Monkey D. Garp",
      "Marco",
      "Shanks",
      "Trafalgar Law",
      "Sabo",
      "Monkey D. Luffy",
      "Whitebeard",
      "Portgas D. Ace"
    ]
  },
  "rk-fought-then-ally": {
    "add": [
      "Franky",
      "Cavendish",
      "Yamato",
      "Chinjao",
      "Wyper",
      "Bellamy",
      "Galdino",
      "Crocodile",
      "Buggy",
      "Usopp"
    ]
  },
  "rk-cp0-agents": {
    "add": [
      "Gismonda",
      "Joseph",
      "Maha",
      "Guernica",
      "Stussy",
      "Kaku",
      "Rob Lucci"
    ]
  },
  "rk-fishman-captains": {
    "add": [
      "Vander Decken IX",
      "Macro",
      "Fisher Tiger",
      "Hody Jones",
      "Jinbe",
      "Arlong"
    ]
  },
  "rk-female-captains": {
    "add": [
      "Shakuyaku",
      "Charlotte Lola",
      "Whitey Bay",
      "Jewelry Bonney",
      "Alvida",
      "Boa Hancock",
      "Big Mom"
    ]
  },
  "rk-female-emperor-crew": {
    "add": [
      "Charlotte Praline",
      "Charlotte Compote",
      "Charlotte Galette",
      "Charlotte Flampe",
      "Charlotte Amande",
      "Charlotte Brulee",
      "Alvida",
      "Catarina Devon",
      "Charlotte Pudding",
      "Ulti",
      "Black Maria",
      "Charlotte Smoothie",
      "Nico Robin",
      "Nami"
    ]
  },
  "rk-multiple-crews": {
    "add": [
      "Capone Bege",
      "Aladdin",
      "Scratchmen Apoo",
      "Basil Hawkins",
      "X Drake",
      "Chew",
      "Kuroobi",
      "Alvida",
      "Hatchan",
      "Arlong",
      "Kozuki Oden",
      "Big Mom",
      "Kaido",
      "Whitebeard",
      "Shanks",
      "Buggy",
      "Portgas D. Ace",
      "Marshall D. Teach",
      "Jinbe"
    ]
  },
  "rk-parental-figures": {
    "add": [
      "Silvers Rayleigh",
      "Fisher Tiger",
      "Nico Olvia",
      "Genzo",
      "Makino",
      "Jaguar D. Saul",
      "Curly Dadan",
      "Koushirou",
      "Tom",
      "Monkey D. Garp",
      "Dr. Kureha",
      "Dr. Hiriluk",
      "Bell-mere",
      "Zeff",
      "Shanks"
    ]
  },
  "rk-over-70": {
    "add": [
      "Chinjao",
      "Imu",
      "Whitebeard",
      "Crocus",
      "Tsuru",
      "Sengoku",
      "Brook",
      "Dr. Kureha",
      "Silvers Rayleigh",
      "Monkey D. Garp"
    ]
  },
  "rk-performers": {
    "add": [
      "Kikunojo",
      "Yorki",
      "Kumadori",
      "Viola",
      "Bon Clay",
      "Kozuki Hiyori",
      "Uta",
      "Scratchmen Apoo",
      "Brook"
    ]
  },
  "rk-black-names": {
    "add": [
      "Kurozumi Kanjuro",
      "Kuroobi",
      "Kuromarimo",
      "Kurozumi Higurashi",
      "Kurozumi Semimaru",
      "Black Back",
      "Demaro Black",
      "Kurozumi Orochi",
      "Kuro",
      "Hina",
      "Zephyr",
      "Black Maria",
      "Sanji",
      "Marshall D. Teach"
    ]
  },
  "rk-flower-names": {
    "add": [
      "Shakuyaku",
      "Belladonna",
      "Viola",
      "Rindo",
      "Ran",
      "Kikyo",
      "Gloriosa",
      "Aphelandra",
      "Sweet Pea",
      "Marguerite",
      "Boa Marigold",
      "Boa Sandersonia"
    ]
  },
  "rk-wings": {
    "add": [
      "Wyper",
      "Aisa",
      "Laki",
      "Saint Marcus Mars",
      "S-Snake",
      "S-Hawk",
      "S-Bear",
      "S-Shark",
      "Morgans",
      "Ohm",
      "Gedatsu",
      "Shura",
      "Satori",
      "Pagaya",
      "Gan Fall",
      "Laffitte",
      "Urouge",
      "Enel",
      "Conis",
      "Pell",
      "King",
      "Marco"
    ]
  },
  "rk-franky-flashback": {
    "add": [
      "Zambai",
      "Yokozuna",
      "Spandam",
      "Kokoro",
      "Iceburg",
      "Tom",
      "Franky"
    ]
  },
  "rk-sword-styles": {
    "add": [
      "Mutoryu",
      "Kitsunebi-ryu",
      "Oden Nitoryu",
      "Rokutoryu",
      "Kyutoryu",
      "Nitoryu",
      "Ittoryu",
      "Santoryu"
    ]
  },
  "rk-martial-arts": {
    "add": [
      "Tekkai Kenpo",
      "Life Return",
      "Electro",
      "Hasshoken",
      "Ryusoken",
      "Okama Kenpo",
      "Fish-Man Jujutsu",
      "Black Leg Style",
      "Rokushiki",
      "Fish-Man Karate"
    ]
  },
  "rk-animal-moves": {
    "add": [
      "Gomu Gomu no Red Hawk|Red Hawk",
      "Gomu Gomu no Red Roc|Red Roc",
      "Gomu Gomu no Hawk Gatling|Hawk Gatling",
      "Gomu Gomu no Elephant Gatling|Elephant Gatling",
      "Mouton Shot",
      "Ice Block: Pheasant Beak",
      "Black Mamba",
      "Taka Nami",
      "Rhino Schneider",
      "Tora Gari",
      "Gomu Gomu no Elephant Gatling",
      "Gomu Gomu no Hawk Gatling",
      "Gomu Gomu no Red Roc",
      "Gomu Gomu no Red Hawk",
      "Shishi Sonson",
      "King Cobra",
      "Grizzly Magnum",
      "King Kong Gun",
      "Leo Bazooka",
      "Elephant Gun"
    ]
  },
  "rk-warlord-arcs": {
    "add": [
      "Jaya Arc",
      "Post-War Arc",
      "Punk Hazard Arc",
      "Impel Down Arc",
      "Amazon Lily Arc",
      "Sabaody Archipelago Arc",
      "Baratie Arc",
      "Thriller Bark Arc",
      "Dressrosa Arc",
      "Marineford Arc",
      "Alabasta Arc"
    ]
  },
  "rk-admiral-arcs": {
    "add": [
      "Post-War Arc",
      "Water 7 Arc",
      "Levely Arc",
      "Long Ring Long Land Arc",
      "Egghead Arc",
      "Wano Country Arc",
      "Dressrosa Arc",
      "Sabaody Archipelago Arc",
      "Marineford Arc"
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
  "rk-fruit-five-elders": {
    "add": [
      "Gyuki|Spider|Spider Cow|Ushi Ushi no Mi, Model: Gyuki|Ox-Ox Fruit, Model: Gyuki",
      "Itsumade|Bird|Tori Tori no Mi, Model: Itsumade|Bird-Bird Fruit, Model: Itsumade",
      "Fengxi|Boar|Buta Buta no Mi, Model: Fengxi|Pig-Pig Fruit, Model: Fengxi",
      "Bakotsu|Horse|Uma Uma no Mi, Model: Bakotsu|Horse-Horse Fruit, Model: Bakotsu",
      "Sandworm|Worm|Mushi Mushi no Mi, Model: Sandworm|Bug-Bug Fruit, Model: Sandworm",
      "Gyuki",
      "Itsumade",
      "Bakotsu",
      "Fengxi",
      "Sandworm"
    ]
  },
  "devil-fruits": {
    "add": [
      "Hito Hito no Mi, Model: Nika",
      "Gyuki|Ushi Ushi no Mi, Model: Gyuki",
      "Itsumade|Tori Tori no Mi, Model: Itsumade",
      "Fengxi|Buta Buta no Mi, Model: Fengxi",
      "Bakotsu|Uma Uma no Mi, Model: Bakotsu",
      "Sandworm|Mushi Mushi no Mi, Model: Sandworm"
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
      "Isuka"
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
    ]
  },
  "q-transform-fruit": {
    "add": [
      "Kira Kira no Mi",
      "Mochi Mochi no Mi"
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
      "Eustass Kid",
      "Zephyr"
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
      "Ikaros Much"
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
    ]
  },
  "q-grand-line": {
    "add": [
      "Fish-Man Island",
      "Angel Island",
      "Erumalu",
      "Katorea"
    ]
  },
  "q-new-world": {
    "add": [
      "Totto Land",
      "Tontatta Kingdom",
      "Labophase",
      "Fabriophase"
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
      "Skypiea"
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
      "Clou D. Clover|Professor Clover"
    ]
  },
  "q-facial-hair": {
    "add": [
      "Brownbeard"
    ]
  },
  "q-arc-romance-dawn": {
    "add": [
      "Carrot|Ninjin",
      "Onion|Tamanegi"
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
      "Daddy Masterson",
      "Ipponmatsu"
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
      "Jonathan",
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
    "add": [
      "Eldoraggo",
      "Cidre",
      "Grount",
      "Komei",
      "Breed",
      "Mad Treasure",
      "Saga",
      "Eric",
      "Nelson Royale",
      "Apis",
      "Jessica",
      "Jonathan",
      "Gasparde",
      "Baron Omatsuri",
      "Byrnndi World",
      "Patrick Redfield",
      "Tot Musica",
      "Ann",
      "Buena Festa",
      "Tanaka",
      "Dice",
      "Baccarat",
      "Carina",
      "Binz",
      "Ain",
      "Gild Tesoro",
      "Douglas Bullet",
      "Zephyr",
      "Shiki",
      "Uta"
    ]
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
      "Douglas Bullet",
      "Zephyr",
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
      "Baron Omatsuri",
      "Bear King",
      "El Drago",
      "Ganzack",
      "Woonan",
      "Patrick Redfield",
      "Byrnndi World",
      "Gasparde",
      "Mad Treasure",
      "Douglas Bullet",
      "Gild Tesoro",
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
      "Tori Tori no Mi, Model: Nue",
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
      "Batto Batto no Mi, Model: Vampire",
      "Uo Uo no Mi, Model: Seiryu",
      "Tori Tori no Mi, Model: Phoenix",
      "Hito Hito no Mi, Model: Nika"
    ]
  },
  "q-mythical-zoan-user": {
    "add": [
      "Patrick Redfield",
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
      "Goru Goru no Mi",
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
    ]
  },
  "q-main-antagonists": {
    "add": [
      "Uta",
      "Douglas Bullet",
      "Gild Tesoro",
      "Zephyr",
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
      "Navarone",
      "Egghead",
      "Punk Hazard",
      "Loguetown",
      "Shells Town",
      "Mary Geoise",
      "Enies Lobby",
      "Impel Down",
      "New Marineford",
      "Marineford"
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
      "Gran Tesoro",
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
      "G-8 Marines",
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
      "Marines"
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
    "add": [
      "Marine Rookie Arc",
      "Silver Mine Arc",
      "Caesar Retrieval Arc",
      "Z's Ambition Arc",
      "Little East Blue Arc",
      "Spa Island Arc",
      "Foxy's Return Arc",
      "Post-Alabasta Arc",
      "Goat Island Arc",
      "Ruluka Island Arc",
      "Ice Hunter Arc",
      "Ocean's Dream Arc",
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
      "Warship Island Arc",
      "G-8 Arc"
    ]
  },
  "q-one-piece-movies": {
    "add": [
      "Episode of Chopper",
      "Take Aim! The Pirate Baseball King",
      "Dream Soccer King!",
      "Jango's Dance Carnival",
      "Episode of Alabasta",
      "One Piece: The Movie",
      "Chopper's Kingdom on the Island of Strange Animals",
      "Clockwork Island Adventure",
      "The Cursed Holy Sword",
      "One Piece 3D: Straw Hat Chase",
      "Giant Mecha Soldier of Karakuri Castle",
      "Dead End Adventure",
      "Baron Omatsuri and the Secret Island",
      "Stampede",
      "Strong World",
      "Film: Z",
      "Film: Gold",
      "Film: Red"
    ]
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
      "Boa Hancock"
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
      "Monkey D. Luffy"
    ]
  },
  "q-bounty-hunters": {
    "add": [
      "Daddy Masterson",
      "Igaram",
      "Miss Monday",
      "Mr. 9",
      "Nefertari Vivi",
      "Yosaku",
      "Johnny",
      "Roronoa Zoro"
    ]
  },
  "rk-fought-usopp": {
    "add": [
      "Lassoo",
      "Buchi",
      "Sham",
      "Satori",
      "Miss Merry Christmas",
      "Mr. 4",
      "Chew",
      "Sugar",
      "Perona",
      "Monkey D. Luffy"
    ]
  },
  "rk-fought-nami": {
    "add": [
      "Zeus",
      "Absalom",
      "Big Mom",
      "Ulti",
      "Kalifa",
      "Miss Doublefinger"
    ]
  },
  "rk-fought-chopper": {
    "add": [
      "Lassoo",
      "Victoria Cindry",
      "Chessmarimo",
      "Dr. Hogback",
      "Miss Merry Christmas",
      "Mr. 4",
      "Kumadori"
    ]
  },
  "rk-fought-robin": {
    "add": [
      "Victoria Cindry",
      "Aokiji",
      "Dr. Hogback",
      "Spandam",
      "Black Maria"
    ]
  },
  "rk-fought-franky": {
    "add": [
      "Nero",
      "Oars",
      "Fukurou",
      "Senor Pink",
      "Sasaki",
      "Monkey D. Luffy"
    ]
  },
  "rk-fought-kaido": {
    "add": [
      "Ashura Doji",
      "Kawamatsu",
      "Raizo",
      "Shanks",
      "Nekomamushi",
      "Inuarashi",
      "Denjiro",
      "Kikunojo",
      "Kin'emon",
      "Big Mom",
      "Killer",
      "Eustass Kid",
      "Trafalgar Law",
      "Roronoa Zoro",
      "Yamato",
      "Kozuki Oden",
      "Monkey D. Luffy"
    ]
  },
  "rk-fought-aokiji": {
    "add": [
      "Jaguar D. Saul",
      "Nico Robin",
      "Sanji",
      "Roronoa Zoro",
      "Jozu",
      "Whitebeard",
      "Portgas D. Ace",
      "Monkey D. Garp",
      "Akainu",
      "Monkey D. Luffy"
    ]
  },
  "rk-fought-garp": {
    "add": [
      "Monkey D. Luffy",
      "Marco",
      "Shiki",
      "Rocks D. Xebec",
      "Aokiji",
      "Gol D. Roger"
    ]
  },
  "rk-fought-ace": {
    "add": [
      "Porchemy",
      "Bluejam",
      "Aokiji",
      "Sabo",
      "Monkey D. Luffy",
      "Whitebeard",
      "Jinbe",
      "Smoker",
      "Akainu",
      "Marshall D. Teach"
    ]
  },
  "rk-fought-mihawk": {
    "add": [
      "Don Krieg",
      "Vista",
      "Monkey D. Luffy",
      "Shanks",
      "Roronoa Zoro"
    ]
  },
  "rk-ohara-buster-call": {
    "add": [
      "Spandine",
      "Akainu",
      "Aokiji",
      "Nico Olvia",
      "Clou D. Clover|Professor Clover",
      "Jaguar D. Saul",
      "Nico Robin"
    ]
  },
  "rk-impel-down-escape": {
    "add": [
      "Sanjuan Wolf",
      "Vasco Shot",
      "Catarina Devon",
      "Avalo Pizarro",
      "Inazuma",
      "Daz Bonez",
      "Galdino",
      "Shiki",
      "Emporio Ivankov",
      "Buggy",
      "Crocodile",
      "Jinbe",
      "Monkey D. Luffy"
    ]
  },
  "rk-shadow-stolen": {
    "add": [
      "Charlotte Lola",
      "Sanji",
      "Roronoa Zoro",
      "Brook",
      "Monkey D. Luffy"
    ]
  },
  "rk-tea-party": {
    "add": [
      "Stussy",
      "Morgans",
      "Gotti",
      "Vito",
      "Caesar Clown",
      "Charlotte Smoothie",
      "Charlotte Perospero",
      "Charlotte Katakuri",
      "Brook",
      "Jinbe",
      "Vinsmoke Yonji",
      "Vinsmoke Niji",
      "Vinsmoke Ichiji",
      "Capone Bege",
      "Vinsmoke Reiju",
      "Vinsmoke Judge",
      "Charlotte Pudding",
      "Big Mom",
      "Monkey D. Luffy",
      "Sanji"
    ]
  },
  "rk-time-travelers": {
    "add": [
      "Kozuki Toki",
      "Raizo",
      "Kikunojo",
      "Kurozumi Kanjuro",
      "Kin'emon",
      "Kozuki Momonosuke"
    ]
  },
  "rk-been-marineford": {
    "add": [
      "Strawberry",
      "Onigumo",
      "Lacroix",
      "Dalmatian",
      "McGuy",
      "Doma",
      "Izou",
      "Whitey Bay",
      "Squard",
      "Little Oars Jr.",
      "Oars",
      "Inazuma",
      "Momonga",
      "Sentomaru",
      "Tashigi",
      "Smoker",
      "Tsuru",
      "Vista",
      "Jozu",
      "Galdino",
      "Emporio Ivankov",
      "Helmeppo",
      "Koby",
      "Shanks",
      "Marshall D. Teach",
      "Buggy",
      "Bartholomew Kuma",
      "Gecko Moria",
      "Boa Hancock",
      "Donquixote Doflamingo",
      "Dracule Mihawk",
      "Crocodile",
      "Jinbe",
      "Marco",
      "Monkey D. Garp",
      "Sengoku",
      "Kizaru",
      "Aokiji",
      "Akainu",
      "Monkey D. Luffy",
      "Portgas D. Ace",
      "Whitebeard"
    ]
  },
  "rk-appeared-grand-line": {
    "add": [
      "Tonjit",
      "Yokozuna",
      "Kumashi",
      "Charlotte Lola",
      "Gonbe",
      "Chimney",
      "Kokoro",
      "Dalton",
      "Dr. Hiriluk",
      "Aisa",
      "Wyper",
      "Gan Fall",
      "Pagaya",
      "Conis",
      "Shoujou",
      "Masira",
      "Mont Blanc Cricket",
      "Bellamy",
      "Foxy",
      "Absalom",
      "Perona",
      "Gecko Moria",
      "Paulie",
      "Iceburg",
      "Kaku",
      "Chaka",
      "Pell",
      "Nefertari Cobra",
      "Igaram",
      "Brogy",
      "Dorry",
      "Wapol",
      "Dr. Kureha",
      "Crocus",
      "Laboon",
      "Brook",
      "Franky",
      "Donquixote Doflamingo",
      "Big Mom",
      "Kaido",
      "Nico Robin",
      "Tony Tony Chopper",
      "Enel",
      "Crocodile",
      "Nefertari Vivi",
      "Monkey D. Luffy"
    ]
  },
  "rk-appeared-new-world": {
    "add": [
      "Bariete",
      "Wanda",
      "Hyogoro",
      "Tama",
      "Pekoms",
      "Charlotte Brulee",
      "Charlotte Perospero",
      "Charlotte Smoothie",
      "Charlotte Cracker",
      "Riku Doldo III",
      "Viola",
      "Leo",
      "Mansherry",
      "Pica",
      "Diamante",
      "Trebol",
      "Sugar",
      "Vergo",
      "Monet",
      "Jack",
      "Queen",
      "King",
      "Kurozumi Orochi",
      "Kozuki Hiyori",
      "Dr. Vegapunk",
      "Nekomamushi",
      "Inuarashi",
      "Pedro",
      "Carrot",
      "Vinsmoke Reiju",
      "Vinsmoke Judge",
      "Charlotte Pudding",
      "Bartolomeo",
      "Cavendish",
      "Kyros",
      "Rebecca",
      "Kin'emon",
      "Caesar Clown",
      "Marco",
      "Whitebeard",
      "Kozuki Momonosuke",
      "Yamato",
      "Charlotte Katakuri",
      "Donquixote Doflamingo",
      "Shanks",
      "Big Mom",
      "Kaido"
    ]
  },
  "rk-emperor-crew": {
    "add": [
      "Richie",
      "Fossa",
      "Blenheim",
      "Curiel",
      "Atmos",
      "Kingdew",
      "Rakuyo",
      "Blamenco",
      "Namur",
      "Haruta",
      "Thatch",
      "Izou",
      "Monster",
      "Bonk Punch",
      "Limejuice",
      "Rockstar",
      "Pekoms",
      "Page One",
      "Ulti",
      "Sasaki",
      "Black Maria",
      "Who's-Who",
      "Mohji",
      "Cabaji",
      "Alvida",
      "Galdino",
      "Catarina Devon",
      "Avalo Pizarro",
      "Doc Q",
      "Laffitte",
      "Van Augur",
      "Charlotte Perospero",
      "Vista",
      "Jinbe",
      "Brook",
      "Franky",
      "Nico Robin",
      "Charlotte Cracker",
      "Charlotte Smoothie",
      "Tony Tony Chopper",
      "Lucky Roux",
      "Jack",
      "Jozu",
      "Usopp",
      "Yasopp",
      "Shiryu",
      "Nami",
      "Queen",
      "Jesus Burgess",
      "Sanji",
      "Portgas D. Ace",
      "Benn Beckman",
      "King",
      "Charlotte Katakuri",
      "Marco",
      "Roronoa Zoro"
    ]
  },
  "rk-pirate-crew": {
    "add": [
      "Barrels Pirates",
      "Macro Pirates",
      "Bluejam Pirates",
      "Giant Warrior Pirates",
      "New Giant Warrior Pirates",
      "Ideo Pirates",
      "Beautiful Pirates",
      "Caribou Pirates",
      "Flying Pirates",
      "New Fish-Man Pirates",
      "Bellamy Pirates",
      "Golden Lion Pirates",
      "Thriller Bark Pirates",
      "Rumbar Pirates",
      "Spade Pirates",
      "Fallen Monk Pirates",
      "Fire Tank Pirates",
      "Drake Pirates",
      "On Air Pirates",
      "Hawkins Pirates",
      "Bonney Pirates",
      "Alvida Pirates",
      "Krieg Pirates",
      "Black Cat Pirates",
      "Foxy Pirates",
      "Sun Pirates",
      "Kuja Pirates",
      "Rocks Pirates",
      "Donquixote Pirates",
      "Arlong Pirates",
      "Buggy Pirates",
      "Kid Pirates",
      "Heart Pirates",
      "Beast Pirates",
      "Big Mom Pirates",
      "Blackbeard Pirates",
      "Roger Pirates",
      "Red Hair Pirates",
      "Whitebeard Pirates",
      "Straw Hat Pirates"
    ]
  },
  "rk-been-arlong-park": {
    "add": [
      "Yosaku",
      "Johnny",
      "Nojiko",
      "Genzo",
      "Momoo",
      "Nezumi",
      "Kuroobi",
      "Chew",
      "Hatchan",
      "Usopp",
      "Sanji",
      "Roronoa Zoro",
      "Monkey D. Luffy",
      "Nami",
      "Arlong"
    ]
  },
  "rk-saga-alabasta": {
    "add": [
      "Miss Friday",
      "Mr. 13",
      "Lassoo",
      "Terracotta",
      "Toto",
      "Koza",
      "Kuromarimo",
      "Chess",
      "Mr. 4",
      "Miss Merry Christmas",
      "Miss Doublefinger",
      "Mr. 9",
      "Miss Monday",
      "Miss Valentine",
      "Mr. 5",
      "Dr. Hiriluk",
      "Karoo",
      "Chaka",
      "Pell",
      "Nefertari Cobra",
      "Igaram",
      "Brogy",
      "Dorry",
      "Dalton",
      "Wapol",
      "Dr. Kureha",
      "Galdino",
      "Bon Clay",
      "Daz Bonez",
      "Crocus",
      "Laboon",
      "Portgas D. Ace",
      "Tony Tony Chopper",
      "Crocodile",
      "Nefertari Vivi"
    ]
  },
  "rk-saga-sky-island": {
    "add": [
      "Sarquiss",
      "Su",
      "McKinley",
      "Nola",
      "Pierre",
      "Genbo",
      "Braham",
      "Kamakiri",
      "Laki",
      "Yama",
      "Ohm",
      "Gedatsu",
      "Shura",
      "Satori",
      "Pagaya",
      "Mont Blanc Noland",
      "Kalgara",
      "Aisa",
      "Shoujou",
      "Masira",
      "Wyper",
      "Gan Fall",
      "Conis",
      "Mont Blanc Cricket",
      "Bellamy",
      "Marshall D. Teach",
      "Enel"
    ]
  },
  "rk-saga-water-7": {
    "add": [
      "Big Pan",
      "Pickles",
      "Tonjit",
      "Yokozuna",
      "Gonbe",
      "Zambai",
      "Kashii",
      "Oimo",
      "Wanze",
      "Hamburg",
      "Porche",
      "Chimney",
      "Tom",
      "Fukurou",
      "Kumadori",
      "Blueno",
      "Jabra",
      "Foxy",
      "Kokoro",
      "Spandam",
      "Kalifa",
      "Paulie",
      "Kaku",
      "Aokiji",
      "Iceburg",
      "Rob Lucci",
      "Franky"
    ]
  },
  "rk-saga-thriller-bark": {
    "add": [
      "Yorki",
      "Tararan",
      "Inuppe",
      "Jigoro",
      "Kumashi",
      "Laboon",
      "Charlotte Lola",
      "Victoria Cindry",
      "Oars",
      "Shimotsuki Ryuma",
      "Bartholomew Kuma",
      "Dr. Hogback",
      "Absalom",
      "Perona",
      "Gecko Moria",
      "Brook"
    ]
  },
  "rk-saga-summit-war": {
    "add": [
      "Marguerite",
      "Saldeath",
      "Domino",
      "Sadie",
      "Pappag",
      "Duval",
      "Saint Charlos",
      "Sentomaru",
      "Vista",
      "Jozu",
      "Boa Marigold",
      "Boa Sandersonia",
      "Inazuma",
      "Hannyabal",
      "Capone Bege",
      "Scratchmen Apoo",
      "Urouge",
      "X Drake",
      "Basil Hawkins",
      "Jewelry Bonney",
      "Killer",
      "Camie",
      "Shakuyaku",
      "Marco",
      "Magellan",
      "Emporio Ivankov",
      "Akainu",
      "Kizaru",
      "Eustass Kid",
      "Trafalgar Law",
      "Silvers Rayleigh",
      "Boa Hancock",
      "Whitebeard"
    ]
  },
  "rk-saga-fishman": {
    "add": [
      "Aladdin",
      "Hammond",
      "Coribou",
      "Caribou",
      "Hyouzou",
      "Dosun",
      "Daruma",
      "Zeo",
      "Ikaros Much",
      "Wadatsumi",
      "Den",
      "Manboshi",
      "Ryuboshi",
      "Shyarly",
      "Vander Decken IX",
      "Fisher Tiger",
      "Otohime",
      "Fukaboshi",
      "Neptune",
      "Hody Jones",
      "Shirahoshi"
    ]
  },
  "rk-saga-dressrosa": {
    "add": [
      "Kabu",
      "Scarlet",
      "Jeet",
      "Abdullah",
      "Orlumbus",
      "Hajrudin",
      "Ideo",
      "Chinjao",
      "Smiley",
      "Mocha",
      "Brownbeard",
      "Jora",
      "Lao G",
      "Machvise",
      "Dellinger",
      "Gladius",
      "Buffalo",
      "Baby 5",
      "Senor Pink",
      "Leo",
      "Mansherry",
      "Pica",
      "Diamante",
      "Trebol",
      "Riku Doldo III",
      "Viola",
      "Sugar",
      "Vergo",
      "Monet",
      "Cavendish",
      "Bartolomeo",
      "Kyros",
      "Rebecca",
      "Fujitora",
      "Sabo",
      "Caesar Clown",
      "Donquixote Doflamingo"
    ]
  },
  "rk-saga-four-emperors": {
    "add": [
      "Kurozumi Semimaru",
      "Kurozumi Higurashi",
      "Shimotsuki Ushimaru",
      "Tsurujo",
      "Black Maria",
      "Who's-Who",
      "Page One",
      "Ulti",
      "Sasaki",
      "Ashura Doji",
      "Raizo",
      "Kawamatsu",
      "Denjiro",
      "Hyogoro",
      "Tama",
      "Vinsmoke Yonji",
      "Vinsmoke Niji",
      "Vinsmoke Ichiji",
      "Charlotte Brulee",
      "Charlotte Perospero",
      "Charlotte Smoothie",
      "Charlotte Cracker",
      "Nekomamushi",
      "Inuarashi",
      "Pedro",
      "Carrot",
      "Vinsmoke Reiju",
      "Vinsmoke Judge",
      "Jack",
      "Queen",
      "King",
      "Kurozumi Kanjuro",
      "Kurozumi Orochi",
      "Kozuki Hiyori",
      "Kikunojo",
      "Kin'emon",
      "Kozuki Momonosuke",
      "Charlotte Pudding",
      "Charlotte Katakuri",
      "Yamato",
      "Big Mom",
      "Kaido"
    ]
  },
  "rk-saga-final": {
    "add": [
      "Ida",
      "Colon",
      "Ripley",
      "Harald",
      "Jorl",
      "Jarul",
      "S-Shark",
      "S-Bear",
      "S-Hawk",
      "S-Snake",
      "Emet",
      "Gunko",
      "Saint Shepherd Sommers",
      "Saint Rimoshifu Killingham",
      "Figarland Shamrock",
      "Loki",
      "Saint Figarland Garling",
      "Saint Shepherd Ju Peter",
      "Saint Ethanbaron V. Nusjuro",
      "Saint Topman Warcury",
      "Saint Marcus Mars",
      "York",
      "Shaka",
      "Pythagoras",
      "Atlas",
      "Edison",
      "Lilith",
      "Imu",
      "Kizaru",
      "Rob Lucci",
      "Saint Jaygarcia Saturn",
      "Jewelry Bonney",
      "Dr. Vegapunk"
    ]
  },
  "rk-debuted-after-timeskip": {
    "add": [
      "Hyogoro",
      "Tama",
      "Monet",
      "Kikunojo",
      "Kurozumi Orochi",
      "Kozuki Hiyori",
      "Jack",
      "Queen",
      "King",
      "Hody Jones",
      "Kin'emon",
      "Carrot",
      "Cavendish",
      "Bartolomeo",
      "Caesar Clown",
      "Rebecca",
      "Charlotte Pudding",
      "Kozuki Momonosuke",
      "Fujitora",
      "Shirahoshi",
      "Charlotte Katakuri",
      "Yamato"
    ]
  },
  "rk-fruit-warlords": {
    "add": [
      "Gura Gura no Mi",
      "Yami Yami no Mi",
      "Bara Bara no Mi",
      "Nikyu Nikyu no Mi",
      "Kage Kage no Mi",
      "Mero Mero no Mi",
      "Ito Ito no Mi",
      "Ope Ope no Mi",
      "Suna Suna no Mi"
    ]
  },
  "rk-fruit-blackbeard-pirates": {
    "add": [
      "Uma Uma no Mi",
      "Deka Deka no Mi",
      "Shima Shima no Mi",
      "Inu Inu no Mi, Model: Kyubi no Kitsune",
      "Wapu Wapu no Mi",
      "Shiku Shiku no Mi",
      "Riki Riki no Mi",
      "Suke Suke no Mi",
      "Hie Hie no Mi",
      "Gura Gura no Mi",
      "Yami Yami no Mi"
    ]
  },
  "rk-fruit-charlotte": {
    "add": [
      "Kuri Kuri no Mi",
      "Bata Bata no Mi",
      "Buku Buku no Mi",
      "Hoya Hoya no Mi",
      "Netsu Netsu no Mi",
      "Shibo Shibo no Mi",
      "Mira Mira no Mi",
      "Memo Memo no Mi",
      "Pero Pero no Mi",
      "Bisu Bisu no Mi",
      "Mochi Mochi no Mi",
      "Soru Soru no Mi"
    ]
  },
  "rk-fruit-beast-pirates": {
    "add": [
      "Wara Wara no Mi",
      "SMILE",
      "Ryu Ryu no Mi, Model: Allosaurus",
      "Ryu Ryu no Mi, Model: Triceratops",
      "Ryu Ryu no Mi, Model: Pachycephalosaurus",
      "Ryu Ryu no Mi, Model: Spinosaurus",
      "Kumo Kumo no Mi, Model: Rosamygale Grauvogeli",
      "Neko Neko no Mi, Model: Saber Tiger",
      "Inu Inu no Mi, Model: Okuchi no Makami",
      "Zou Zou no Mi, Model: Mammoth",
      "Ryu Ryu no Mi, Model: Brachiosaurus",
      "Ryu Ryu no Mi, Model: Pteranodon",
      "Uo Uo no Mi, Model: Seiryu"
    ]
  },
  "rk-fruit-revolutionaries": {
    "add": [
      "Oshi Oshi no Mi",
      "Kobu Kobu no Mi",
      "Choki Choki no Mi",
      "Nikyu Nikyu no Mi",
      "Horu Horu no Mi",
      "Mera Mera no Mi"
    ]
  },
  "rk-fruit-baroque-works": {
    "add": [
      "Inu Inu no Mi, Model: Dachshund",
      "Mogu Mogu no Mi",
      "Toge Toge no Mi",
      "Kilo Kilo no Mi",
      "Bomu Bomu no Mi",
      "Supa Supa no Mi",
      "Doru Doru no Mi",
      "Mane Mane no Mi",
      "Hana Hana no Mi",
      "Suna Suna no Mi"
    ]
  },
  "rk-fruit-cipher-pol": {
    "add": [
      "Zou Zou no Mi",
      "Doa Doa no Mi",
      "Awa Awa no Mi",
      "Inu Inu no Mi, Model: Wolf",
      "Ushi Ushi no Mi, Model: Giraffe",
      "Neko Neko no Mi, Model: Leopard"
    ]
  },
  "rk-fruit-whitebeard-pirates": {
    "add": [
      "Yami Yami no Mi",
      "Kira Kira no Mi",
      "Tori Tori no Mi, Model: Phoenix",
      "Mera Mera no Mi",
      "Gura Gura no Mi"
    ]
  },
  "rk-fruit-inu-models": {
    "add": [
      "Inu Inu no Mi, Model: Chihuahua",
      "Inu Inu no Mi, Model: Tanuki",
      "Inu Inu no Mi, Model: Dachshund",
      "Inu Inu no Mi, Model: Jackal",
      "Inu Inu no Mi, Model: Kyubi no Kitsune",
      "Inu Inu no Mi, Model: Wolf",
      "Inu Inu no Mi, Model: Okuchi no Makami"
    ]
  },
  "rk-fruit-types": {
    "add": [
      "Artificial Devil Fruit",
      "Special Paramecia",
      "Ancient Zoan",
      "Mythical Zoan",
      "Zoan",
      "Paramecia",
      "Logia"
    ]
  },
  "rk-moves-ace": {
    "add": [
      "Shinka Shiranui",
      "Hidaruma",
      "Kagero",
      "Jujika",
      "Dai Enkai Entei",
      "Enkai",
      "Hotarubi",
      "Higan",
      "Hibashira",
      "Hiken"
    ]
  },
  "rk-moves-sabo": {
    "add": [
      "Ryu no Kagizume",
      "Ryu no Ibuki",
      "Kaen Ryuo",
      "Hiken",
      "Ryusoken"
    ]
  },
  "rk-moves-crocodile": {
    "add": [
      "Desert Encierro",
      "Desert Grande Espada",
      "Barchan",
      "Desert Girasole",
      "Sables Pesado",
      "Ground Death",
      "Desert Spada",
      "Sables"
    ]
  },
  "rk-moves-enel": {
    "add": [
      "Kari",
      "Gloam Paddling",
      "Amaru",
      "Hino",
      "Sango",
      "Vari",
      "Kiten",
      "Mamaragan",
      "Raigo",
      "El Thor"
    ]
  },
  "rk-moves-doflamingo": {
    "add": [
      "Kumo no Suji",
      "Itomimizu",
      "Sora no Michi",
      "Athlete",
      "Fulbright",
      "Tamaito",
      "God Thread",
      "Goshikito",
      "Overheat",
      "Parasite",
      "Birdcage"
    ]
  },
  "rk-moves-lucci": {
    "add": [
      "Tobu Shigan",
      "Rankyaku Amane",
      "Shigan Oren",
      "Kami-e",
      "Geppo",
      "Soru",
      "Tekkai",
      "Rankyaku",
      "Shigan",
      "Rokuogan"
    ]
  },
  "rk-moves-aokiji": {
    "add": [
      "Ice Time Capsule",
      "Ice Ball",
      "Ice Block: Pheasant Beak",
      "Ice Block: Partisan",
      "Ice Time",
      "Ice Saber",
      "Ice Age"
    ]
  },
  "rk-moves-kaido": {
    "add": [
      "Tatsumaki",
      "Kamuy",
      "Kaifu",
      "Ragnaraku",
      "Raimei Hakke",
      "Bolo Breath"
    ]
  },
  "rk-moves-kid": {
    "add": [
      "Punk Vise",
      "Punk Rotten",
      "Punk Corna Dio",
      "Assign",
      "Repel",
      "Punk Clash",
      "Punk Gibson",
      "Damned Punk"
    ]
  },
  "rk-moves-law": {
    "add": [
      "K-Room",
      "Scan",
      "Silent",
      "Puncture Wille",
      "Amputate",
      "Radio Knife",
      "Takt",
      "Mes",
      "Injection Shot",
      "Counter Shock",
      "Gamma Knife",
      "Shambles",
      "Room"
    ]
  },
  "rk-moves-brook": {
    "add": [
      "Arrow Notch Slash",
      "Aubade Coup Droit",
      "Kasuriuta Fubuki Giri",
      "Gavotte Bond en Avant",
      "Hanauta Sancho Yahazu Giri",
      "Soul Solid"
    ]
  },
  "rk-moves-franky": {
    "add": [
      "Franky Rocket Launcher",
      "Franky Fireball",
      "Strong Hammer",
      "Franky Boxing",
      "Weapons Left",
      "Fresh Fire",
      "Coup de Vent",
      "Strong Right",
      "Radical Beam"
    ]
  },
  "rk-moves-jinbe": {
    "add": [
      "Gosen Gawara Seiken",
      "Yarinami",
      "Kairyu Ipponzeoi",
      "Buraikan",
      "Uchimizu",
      "Samehada Shotei"
    ]
  },
  "rk-moves-robin": {
    "add": [
      "Veinte Fleur",
      "Treinta Fleur",
      "Gigantesco Mano",
      "Cuerpo Fleur",
      "Ocho Fleur",
      "Demonio Fleur",
      "Cien Fleur Wing",
      "Mil Fleur Gigantesco Mano",
      "Seis Fleur",
      "Clutch"
    ]
  },
  "rk-moves-nami": {
    "add": [
      "Weather Egg",
      "Black Ball",
      "Rain Tempo",
      "Fog Tempo",
      "Thunder Ball",
      "Cool Ball",
      "Heat Ball",
      "Swing Arm",
      "Thunder Lance Tempo",
      "Cyclone Tempo",
      "Mirage Tempo",
      "Thunderbolt Tempo"
    ]
  },
  "rk-moves-usopp": {
    "add": [
      "Midori Boshi: Rafflesia",
      "Tabasco Star",
      "Lead Star",
      "Usopp Golden Pound",
      "Impact",
      "Firebird Star",
      "Usopp Pound",
      "Hissatsu Midori Boshi: Devil",
      "Kayaku Boshi",
      "Usopp Hammer"
    ]
  },
  "rk-moves-chopper": {
    "add": [
      "Rumble Ball",
      "Kokutei Roseo Metel",
      "Brain Point",
      "Jumping Point",
      "Arm Point",
      "Guard Point",
      "Walk Point",
      "Horn Point",
      "Kung Fu Point",
      "Monster Point",
      "Heavy Point"
    ]
  },
  "rk-pink-hair": {
    "add": [
      "Hina",
      "Shirahoshi",
      "Big Mom",
      "Vinsmoke Reiju",
      "Rebecca",
      "Jewelry Bonney",
      "Perona",
      "Koby"
    ]
  },
  "rk-blue-hair": {
    "add": [
      "Ain",
      "Iceburg",
      "Vinsmoke Niji",
      "Nojiko",
      "Nefertari Vivi",
      "Franky"
    ]
  },
  "rk-over-5-meters": {
    "add": [
      "Charlotte Smoothie",
      "King",
      "Queen",
      "Charlotte Katakuri",
      "Jack",
      "Gecko Moria",
      "Bartholomew Kuma",
      "Whitebeard",
      "Big Mom",
      "Kaido"
    ]
  },
  "rk-modified": {
    "add": [
      "S-Shark",
      "S-Bear",
      "S-Hawk",
      "S-Snake",
      "Stussy",
      "Vinsmoke Reiju",
      "Vinsmoke Yonji",
      "Vinsmoke Niji",
      "Vinsmoke Ichiji",
      "Sanji",
      "Queen",
      "Bartholomew Kuma",
      "Franky"
    ]
  },
  "rk-from-south-blue": {
    "add": [
      "Heat",
      "Portgas D. Rouge",
      "Bartholomew Kuma",
      "Jewelry Bonney",
      "Franky",
      "Killer",
      "Eustass Kid",
      "Portgas D. Ace"
    ]
  },
  "rk-parent-known": {
    "add": [
      "Capone Pez",
      "Fukaboshi",
      "Helmeppo",
      "Viola",
      "Rebecca",
      "Vinsmoke Reiju",
      "Kozuki Hiyori",
      "Shirahoshi",
      "Charlotte Pudding",
      "Charlotte Katakuri",
      "Monkey D. Dragon",
      "Kozuki Momonosuke",
      "Nico Robin",
      "Nefertari Vivi",
      "Usopp",
      "Yamato",
      "Sanji",
      "Portgas D. Ace",
      "Monkey D. Luffy"
    ]
  },
  "rk-pirate-parent": {
    "add": [
      "Franky",
      "Capone Pez",
      "Charlotte Brulee",
      "Charlotte Perospero",
      "Charlotte Cracker",
      "Charlotte Smoothie",
      "Uta",
      "Kozuki Hiyori",
      "Kozuki Momonosuke",
      "Charlotte Pudding",
      "Charlotte Katakuri",
      "Yamato",
      "Usopp",
      "Portgas D. Ace"
    ]
  },
  "rk-luffy-childhood": {
    "add": [
      "Porchemy",
      "Bluejam",
      "Magra",
      "Dogra",
      "Uta",
      "Woop Slap",
      "Higuma",
      "Yasopp",
      "Lucky Roux",
      "Benn Beckman",
      "Curly Dadan",
      "Monkey D. Garp",
      "Makino",
      "Sabo",
      "Portgas D. Ace",
      "Shanks"
    ]
  },
  "rk-garp-trained": {
    "add": [
      "Aokiji",
      "Helmeppo",
      "Portgas D. Ace",
      "Koby",
      "Monkey D. Luffy"
    ]
  },
  "rk-zephyr-trained": {
    "add": [
      "Binz",
      "Ain",
      "Kizaru",
      "Aokiji",
      "Akainu"
    ]
  },
  "rk-color-epithet": {
    "add": [
      "Edward Weevil",
      "Hina",
      "Zephyr",
      "Foxy",
      "X Drake",
      "Shiki",
      "Zeff",
      "Smoker",
      "Fujitora",
      "Ryokugyu",
      "Kizaru",
      "Aokiji",
      "Akainu",
      "Sanji",
      "Whitebeard",
      "Marshall D. Teach",
      "Shanks"
    ]
  },
  "rk-god-title": {
    "add": [
      "Saint Shepherd Ju Peter",
      "Saint Ethanbaron V. Nusjuro",
      "Saint Topman Warcury",
      "Saint Marcus Mars",
      "Saint Jaygarcia Saturn",
      "Gan Fall",
      "Monkey D. Luffy",
      "Usopp",
      "Enel"
    ]
  },
  "rk-king-epithet": {
    "add": [
      "Avalo Pizarro",
      "King",
      "Kaido",
      "Brook",
      "Silvers Rayleigh",
      "Gol D. Roger"
    ]
  },
  "rk-historic-pirate-name": {
    "add": [
      "Urouge",
      "Scratchmen Apoo",
      "Jesus Burgess",
      "Jean Bart",
      "Alvida",
      "Laffitte",
      "Bellamy",
      "Morgan",
      "Bartholomew Kuma",
      "Basil Hawkins",
      "Jewelry Bonney",
      "X Drake",
      "Eustass Kid",
      "Marshall D. Teach"
    ]
  },
  "rk-card-game-name": {
    "add": [
      "Poker",
      "Fourtricks",
      "Briscola",
      "Mizerka",
      "Dobon",
      "Bao Huang",
      "Daifugo",
      "Babanuki",
      "Ginrummy",
      "Sheepshead",
      "Speed",
      "Holdem",
      "Who's-Who",
      "Page One",
      "Ulti",
      "Black Maria",
      "Jack",
      "Queen",
      "King"
    ]
  },
  "rk-card-suit-name": {
    "add": [
      "Pica",
      "Diamante",
      "Trebol",
      "Donquixote Rosinante",
      "Donquixote Doflamingo"
    ]
  },
  "rk-shipwrights": {
    "add": [
      "Tilestone",
      "Peepley Lulu",
      "Rob Lucci",
      "Kaku",
      "Paulie",
      "Tom",
      "Iceburg",
      "Franky"
    ]
  },
  "rk-villain-fruit-users": {
    "add": [
      "Magellan",
      "Saint Jaygarcia Saturn",
      "Foxy",
      "Wapol",
      "Kurozumi Orochi",
      "Charlotte Katakuri",
      "Akainu",
      "Caesar Clown",
      "Gecko Moria",
      "Marshall D. Teach",
      "Big Mom",
      "Kaido",
      "Rob Lucci",
      "Donquixote Doflamingo",
      "Enel",
      "Crocodile"
    ]
  },
  "rk-fruitless-billion": {
    "add": [
      "Gol D. Roger",
      "Dracule Mihawk",
      "Jinbe",
      "Sanji",
      "Roronoa Zoro",
      "Shanks"
    ]
  },
  "rk-straw-hat-500m": {
    "add": [
      "Usopp",
      "Nico Robin",
      "Jinbe",
      "Sanji",
      "Roronoa Zoro",
      "Monkey D. Luffy"
    ]
  },
  "rk-worst-gen-billion": {
    "add": [
      "Roronoa Zoro",
      "Eustass Kid",
      "Trafalgar Law",
      "Marshall D. Teach",
      "Monkey D. Luffy"
    ]
  },
  "rk-fishman-foes": {
    "add": [
      "Wadatsumi",
      "Hyouzou",
      "Ikaros Much",
      "Daruma",
      "Zeo",
      "Dosun",
      "Vander Decken IX",
      "Kuroobi",
      "Chew",
      "Hatchan",
      "Hody Jones",
      "Arlong"
    ]
  },
  "rk-oden-flashback": {
    "add": [
      "Kurozumi Semimaru",
      "Kurozumi Higurashi",
      "Crocus",
      "Kozuki Momonosuke",
      "Kozuki Hiyori",
      "Raizo",
      "Ashura Doji",
      "Kawamatsu",
      "Kozuki Sukiyaki",
      "Shimotsuki Yasuie",
      "Nekomamushi",
      "Inuarashi",
      "Denjiro",
      "Kikunojo",
      "Izou",
      "Buggy",
      "Shanks",
      "Silvers Rayleigh",
      "Marco",
      "Kin'emon",
      "Kozuki Toki",
      "Kurozumi Orochi",
      "Kaido",
      "Gol D. Roger",
      "Whitebeard",
      "Kozuki Oden"
    ]
  },
  "rk-tiger-flashback": {
    "add": [
      "Strawberry",
      "Chew",
      "Kuroobi",
      "Hatchan",
      "Aladdin",
      "Hody Jones",
      "Neptune",
      "Otohime",
      "Koala",
      "Jinbe",
      "Arlong",
      "Fisher Tiger"
    ]
  },
  "rk-post-timeskip-islands": {
    "add": [
      "Cacao Island",
      "Sea Forest",
      "Green Bit",
      "Onigashima",
      "Sabaody Archipelago",
      "Elbaph",
      "Zou",
      "Egghead",
      "Punk Hazard",
      "Fish-Man Island",
      "Whole Cake Island",
      "Dressrosa",
      "Wano Country"
    ]
  },
  "rk-north-blue-places": {
    "add": [
      "Spider Miles",
      "Minion Island",
      "Swallow Island",
      "Lvneel Kingdom",
      "Germa Kingdom",
      "Flevance"
    ]
  },
  "rk-red-line-places": {
    "add": [
      "Domain of the Gods",
      "Red Port",
      "Pangaea Castle",
      "Reverse Mountain",
      "Mary Geoise"
    ]
  },
  "rk-sky-places": {
    "add": [
      "Birka",
      "Shandora",
      "Milky Road",
      "Cloud End",
      "White Sea",
      "Heaven's Gate",
      "White-White Sea",
      "Weatheria",
      "Skypiea"
    ]
  },
  "rk-sabaody-places": {
    "add": [
      "Grove 13",
      "G-1",
      "Shakky's Rip-Off Bar",
      "Human Auctioning House",
      "Sabaody Park"
    ]
  },
  "rk-dawn-island-places": {
    "add": [
      "Dadan's Bandit Hut",
      "Partys Bar",
      "Gray Terminal",
      "Mt. Colubo",
      "Goa Kingdom",
      "Foosha Village"
    ]
  },
  "rk-supernova-crews": {
    "add": [
      "Fallen Monk Pirates",
      "Bonney Pirates",
      "Fire Tank Pirates",
      "On Air Pirates",
      "Drake Pirates",
      "Hawkins Pirates",
      "Blackbeard Pirates",
      "Kid Pirates",
      "Heart Pirates",
      "Straw Hat Pirates"
    ]
  },
  "rk-east-blue-crews": {
    "add": [
      "Barto Club",
      "Bluejam Pirates",
      "Usopp Pirates",
      "Alvida Pirates",
      "Krieg Pirates",
      "Black Cat Pirates",
      "Arlong Pirates",
      "Buggy Pirates",
      "Straw Hat Pirates"
    ]
  },
  "rk-disbanded-crews": {
    "add": [
      "New Fish-Man Pirates",
      "Rumbar Pirates",
      "Thriller Bark Pirates",
      "Spade Pirates",
      "Arlong Pirates",
      "Baroque Works",
      "Donquixote Pirates",
      "Beast Pirates",
      "Rocks Pirates",
      "Whitebeard Pirates",
      "Roger Pirates"
    ]
  },
  "rk-new-world-arcs": {
    "add": [
      "Elbaph Arc",
      "Zou Arc",
      "Egghead Arc",
      "Punk Hazard Arc",
      "Whole Cake Island Arc",
      "Dressrosa Arc",
      "Wano Country Arc"
    ]
  },
  "rk-east-blue-arcs": {
    "add": [
      "Loguetown Arc",
      "Orange Town Arc",
      "Syrup Village Arc",
      "Baratie Arc",
      "Arlong Park Arc",
      "Romance Dawn Arc"
    ]
  },
  "rk-alabasta-saga-arcs": {
    "add": [
      "Reverse Mountain Arc",
      "Whisky Peak Arc",
      "Little Garden Arc",
      "Drum Island Arc",
      "Alabasta Arc"
    ]
  },
  "rk-summit-war-arcs": {
    "add": [
      "Post-War Arc",
      "Amazon Lily Arc",
      "Sabaody Archipelago Arc",
      "Impel Down Arc",
      "Marineford Arc"
    ]
  },
  "rk-crewmate-arcs": {
    "add": [
      "Post-Enies Lobby Arc",
      "Wano Country Arc",
      "Alabasta Arc",
      "Thriller Bark Arc",
      "Romance Dawn Arc",
      "Drum Island Arc",
      "Syrup Village Arc",
      "Baratie Arc",
      "Arlong Park Arc"
    ]
  },
  "rk-luffy-loss-arcs": {
    "add": [
      "Marineford Arc",
      "Impel Down Arc",
      "Water 7 Arc",
      "Sabaody Archipelago Arc",
      "Long Ring Long Land Arc",
      "Wano Country Arc",
      "Alabasta Arc"
    ]
  },
  "rk-emperor-ships": {
    "add": [
      "Big Top",
      "Saber of Xebec",
      "Queen Mama Chanter",
      "Red Force",
      "Moby Dick",
      "Thousand Sunny"
    ]
  },
  "rk-straw-hat-swords": {
    "add": [
      "Soul Solid",
      "Yubashiri",
      "Shusui",
      "Sandai Kitetsu",
      "Enma",
      "Wado Ichimonji"
    ]
  },
  "rk-dials": {
    "add": [
      "Milky Dial",
      "Axe Dial",
      "Flavor Dial",
      "Heat Dial",
      "Eisen Dial",
      "Jet Dial",
      "Lamp Dial",
      "Tone Dial",
      "Breath Dial",
      "Flame Dial",
      "Reject Dial",
      "Impact Dial"
    ]
  },
  "rk-rokushiki-moves": {
    "add": [
      "Rokuogan",
      "Kami-e",
      "Rankyaku",
      "Shigan",
      "Tekkai",
      "Geppo",
      "Soru"
    ]
  },
  "rk-haki-forms": {
    "add": [
      "Advanced Conqueror's Haki",
      "Voice of All Things",
      "Internal Destruction",
      "Ryuo",
      "Future Sight",
      "Conqueror's Haki",
      "Observation Haki",
      "Armament Haki"
    ]
  },
  "rk-marine-ranks": {
    "add": [
      "Chore Boy",
      "Lieutenant Junior Grade",
      "Seaman Recruit",
      "Seaman Apprentice",
      "Seaman First Class",
      "Master Chief Petty Officer",
      "Chief Petty Officer",
      "Petty Officer",
      "Warrant Officer",
      "Ensign",
      "Lieutenant Commander",
      "Lieutenant",
      "Commander",
      "Commodore",
      "Rear Admiral",
      "Captain",
      "Vice Admiral",
      "Admiral",
      "Fleet Admiral"
    ]
  },
  "rk-beast-ranks": {
    "add": [
      "Numbers",
      "Waiters",
      "Pleasures",
      "Gifters",
      "Headliners",
      "Tobiroppo",
      "All-Stars"
    ]
  },
  "rk-species": {
    "add": [
      "Sea Cow",
      "Fighting Fish",
      "South Bird",
      "Sky Shark",
      "Sea Cat",
      "Humandrill",
      "Lapahn",
      "King Bull",
      "Yagara Bull",
      "Super Spot-Billed Duck",
      "Bananawani",
      "Kung-Fu Dugong",
      "Den Den Mushi",
      "Sea King"
    ]
  },
  "rk-raid-suits": {
    "add": [
      "Winch Green",
      "Poison Pink",
      "Dengeki Blue",
      "Sparking Red",
      "Stealth Black"
    ]
  },
  "rk-anime-openings": {
    "add": [
      "Us!",
      "Paint",
      "One Day",
      "Kaze wo Sagashite",
      "The Peak",
      "Dreamin' On",
      "Super Powers",
      "We Can!",
      "Hard Knock Days",
      "Wake Up!",
      "Hands Up!",
      "Fight Together",
      "Share the World",
      "Jungle P",
      "Crazy Rainbow",
      "Brand New World",
      "Kokoro no Chizu",
      "Bon Voyage!",
      "Hikari e",
      "Believe",
      "Over the Top",
      "Hope",
      "We Go!",
      "We Are!"
    ]
  },
  "rk-ryu-models": {
    "add": [
      "Ryu Ryu no Mi, Model: Pachycephalosaurus",
      "Ryu Ryu no Mi, Model: Triceratops",
      "Ryu Ryu no Mi, Model: Spinosaurus",
      "Ryu Ryu no Mi, Model: Allosaurus",
      "Ryu Ryu no Mi, Model: Brachiosaurus",
      "Ryu Ryu no Mi, Model: Pteranodon"
    ]
  },
  "rk-pirate-logias": {
    "add": [
      "Numa Numa no Mi",
      "Yuki Yuki no Mi",
      "Hie Hie no Mi",
      "Suna Suna no Mi",
      "Yami Yami no Mi",
      "Mera Mera no Mi"
    ]
  },
  "rk-gear-second-moves": {
    "add": [
      "Jet Stamp Gatling",
      "Jet Rifle",
      "Jet Ono",
      "Jet Spear",
      "Jet Stamp",
      "Jet Whip",
      "Jet Bazooka",
      "Jet Gatling",
      "Jet Pistol"
    ]
  },
  "rk-gear-third-moves": {
    "add": [
      "Gigant Rocket",
      "Gigant Stamp",
      "Gigant Whip",
      "Elephant Gatling",
      "Gigant Axe",
      "Grizzly Magnum",
      "Gigant Rifle",
      "Elephant Gun",
      "Gigant Pistol"
    ]
  },
  "rk-gear-fourth-moves": {
    "add": [
      "Rhino Schneider",
      "Black Mamba",
      "King Cobra",
      "Jet Culverin",
      "Kong Organ",
      "Leo Bazooka",
      "Kong Gun",
      "King Kong Gun"
    ]
  },
  "rk-santoryu-moves": {
    "add": [
      "Rokudo no Tsuji",
      "Gazami Dori",
      "Kokujo O Tatsumaki",
      "Tora Gari",
      "Rengoku Onigiri",
      "Hyakuhachi Pound Ho",
      "Kyutoryu Asura",
      "Ichidai Sanzen Daisen Sekai",
      "Tatsumaki",
      "Sanzen Sekai",
      "Oni Giri"
    ]
  },
  "rk-party-table-moves": {
    "add": [
      "Mouton Shot",
      "Gigot",
      "Poitrine",
      "Selle",
      "Cotelette",
      "Epaule",
      "Collier"
    ]
  },
  "rk-mr3-moves": {
    "add": [
      "Doru Doru Arts: Mori",
      "Doru Doru Arts: Ken",
      "Doru Doru Ball",
      "Candle Service",
      "Candle Champion",
      "Candle Wall",
      "Candle Lock"
    ]
  },
  "rk-ivankov-moves": {
    "add": [
      "Emporio Female Hormone",
      "Emporio Energy Hormone",
      "Emporio Tension Hormone",
      "Emporio Healing Hormone",
      "Emporio Face-Lift Fist",
      "Hell Wink",
      "Death Wink"
    ]
  },
  "rk-buggy-moves": {
    "add": [
      "Bara Bara Emergency Escape",
      "Bara Bara Car",
      "Buggy Ball",
      "Bara Bara Hou",
      "Bara Bara Festival"
    ]
  },
  "rk-arc-reverse-mountain": {
    "add": [
      "Mr. 9",
      "Nefertari Vivi",
      "Crocus",
      "Laboon",
      "Sanji",
      "Usopp",
      "Nami",
      "Roronoa Zoro",
      "Monkey D. Luffy"
    ]
  },
  "rk-arc-post-war": {
    "add": [
      "Magra",
      "Dogra",
      "Porchemy",
      "Sterry",
      "Outlook III",
      "Bluejam",
      "Shanks",
      "Marco",
      "Kizaru",
      "Aokiji",
      "Akainu",
      "Monkey D. Garp",
      "Sengoku",
      "Makino",
      "Curly Dadan",
      "Portgas D. Ace",
      "Sabo",
      "Boa Hancock",
      "Silvers Rayleigh",
      "Jinbe",
      "Monkey D. Luffy"
    ]
  },
  "rk-onigashima-rooftop": {
    "add": [
      "Kurozumi Kanjuro",
      "Ashura Doji",
      "Raizo",
      "Kawamatsu",
      "Denjiro",
      "Nekomamushi",
      "Inuarashi",
      "Kikunojo",
      "Kin'emon",
      "Kozuki Momonosuke",
      "Yamato",
      "Killer",
      "Eustass Kid",
      "Trafalgar Law",
      "Roronoa Zoro",
      "Big Mom",
      "Kaido",
      "Monkey D. Luffy"
    ]
  },
  "rk-enies-rescue": {
    "add": [
      "Gomorrah",
      "Sodom",
      "Tilestone",
      "Peepley Lulu",
      "Yokozuna",
      "Mozu",
      "Kiwi",
      "Gonbe",
      "Chimney",
      "Zambai",
      "Kokoro",
      "Paulie",
      "Franky",
      "Tony Tony Chopper",
      "Usopp",
      "Nami",
      "Sanji",
      "Roronoa Zoro",
      "Monkey D. Luffy"
    ]
  },
  "rk-luffy-invited": {
    "add": [
      "Yamato",
      "Nefertari Vivi",
      "Franky",
      "Usopp",
      "Jinbe",
      "Brook",
      "Tony Tony Chopper",
      "Nami",
      "Sanji",
      "Roronoa Zoro"
    ]
  },
  "rk-udon-prisoners": {
    "add": [
      "Caribou",
      "Kawamatsu",
      "Hyogoro",
      "Eustass Kid",
      "Monkey D. Luffy"
    ]
  },
  "rk-fought-crocodile": {
    "add": [
      "Chaka",
      "Donquixote Doflamingo",
      "Jozu",
      "Whitebeard",
      "Monkey D. Luffy"
    ]
  },
  "rk-fought-smoker": {
    "add": [
      "Caesar Clown",
      "Donquixote Doflamingo",
      "Vergo",
      "Portgas D. Ace",
      "Trafalgar Law",
      "Monkey D. Luffy"
    ]
  },
  "rk-fought-jinbe": {
    "add": [
      "Arlong",
      "Big Mom",
      "Who's-Who",
      "Akainu",
      "Hody Jones",
      "Portgas D. Ace"
    ]
  },
  "rk-fought-marco": {
    "add": [
      "Charlotte Perospero",
      "Kaido",
      "Marshall D. Teach",
      "Big Mom",
      "Queen",
      "King",
      "Monkey D. Garp",
      "Akainu",
      "Kizaru"
    ]
  },
  "rk-fought-pacifista": {
    "add": [
      "X Drake",
      "Scratchmen Apoo",
      "Urouge",
      "Basil Hawkins",
      "Bepo",
      "Trafalgar Law",
      "Killer",
      "Eustass Kid",
      "Nami",
      "Brook",
      "Nico Robin",
      "Tony Tony Chopper",
      "Franky",
      "Usopp",
      "Sanji",
      "Roronoa Zoro",
      "Monkey D. Luffy"
    ]
  },
  "rk-fought-cp9": {
    "add": [
      "Stussy",
      "Izou",
      "Paulie",
      "Nico Robin",
      "Usopp",
      "Franky",
      "Tony Tony Chopper",
      "Nami",
      "Sanji",
      "Roronoa Zoro",
      "Monkey D. Luffy"
    ]
  },
  "rk-thriller-bark-pirates": {
    "add": [
      "Hildon",
      "Tararan",
      "Inuppe",
      "Jigoro",
      "Kumashi",
      "Victoria Cindry",
      "Shimotsuki Ryuma",
      "Oars",
      "Dr. Hogback",
      "Absalom",
      "Perona",
      "Gecko Moria"
    ]
  },
  "rk-new-giant-warriors": {
    "add": [
      "Goldberg",
      "Gerd",
      "Road",
      "Stansen",
      "Hajrudin"
    ]
  },
  "rk-heart-pirates": {
    "add": [
      "Hakugan",
      "Clione",
      "Uni",
      "Ikkaku",
      "Jean Bart",
      "Penguin",
      "Shachi",
      "Bepo",
      "Trafalgar Law"
    ]
  },
  "rk-fire-tank-pirates": {
    "add": [
      "Gotti",
      "Vito",
      "Capone Pez",
      "Charlotte Chiffon",
      "Capone Bege"
    ]
  },
  "rk-roger-survivors": {
    "add": [
      "Scopper Gaban",
      "Nekomamushi",
      "Inuarashi",
      "Crocus",
      "Buggy",
      "Shanks",
      "Silvers Rayleigh"
    ]
  },
  "rk-female-marines": {
    "add": [
      "Ain",
      "Bell-mere",
      "Doll",
      "Hibari",
      "Kujaku",
      "Gion",
      "Tsuru",
      "Hina",
      "Tashigi"
    ]
  },
  "rk-children": {
    "add": [
      "Toko",
      "Mocha",
      "Tamanegi",
      "Piiman",
      "Ninjin",
      "Capone Pez",
      "Rika",
      "Aisa",
      "Chimney",
      "Tama",
      "Kozuki Momonosuke"
    ]
  },
  "rk-movie-villains": {
    "add": [
      "Saga",
      "Ratchet",
      "El Drago",
      "Baron Omatsuri",
      "Gasparde",
      "Uta",
      "Douglas Bullet",
      "Zephyr",
      "Gild Tesoro",
      "Shiki"
    ]
  },
  "rk-cannons": {
    "add": [
      "Capone Bege",
      "Don Krieg",
      "Monkey D. Garp",
      "Buggy",
      "Wyper",
      "Franky"
    ]
  },
  "rk-god-planet-names": {
    "add": [
      "Prometheus",
      "Saint Ethanbaron V. Nusjuro",
      "Saint Topman Warcury",
      "Saint Shepherd Ju Peter",
      "Zeus",
      "Neptune",
      "Saint Marcus Mars",
      "Saint Jaygarcia Saturn"
    ]
  },
  "rk-wano-aliases": {
    "add": [
      "Hone-kichi",
      "Chopa-emon",
      "Franosuke",
      "Orobi",
      "Usohachi",
      "Onami",
      "Sangoro",
      "Zorojuro",
      "Luffytaro"
    ]
  },
  "rk-ittoryu-moves": {
    "add": [
      "Shi Shishi Sonson",
      "Hiryu Kaen",
      "Yakkodori",
      "Sanjuroku Pound Ho",
      "Shishi Sonson"
    ]
  },
  "rk-kid-pirates": {
    "add": [
      "Great",
      "Boingo",
      "Jaguar",
      "House",
      "Quincy",
      "Papas",
      "Compo",
      "Mosh",
      "Boogie",
      "Pomp",
      "Reck",
      "Hop",
      "Hip",
      "Emma",
      "Ukki",
      "Bubblegum",
      "Dive",
      "Gig",
      "Wire",
      "Heat",
      "Killer",
      "Eustass Kid"
    ]
  },
  "rk-arlong-pirates": {
    "add": [
      "Shioyaki",
      "Take",
      "Kaneshiro",
      "Pisaro",
      "Momoo",
      "Chew",
      "Kuroobi",
      "Hatchan",
      "Nami",
      "Arlong"
    ]
  },
  "rk-sun-pirates": {
    "add": [
      "Kairen",
      "Tansui",
      "Gyaro",
      "Macro",
      "Charlotte Praline",
      "Wadatsumi",
      "Chew",
      "Kuroobi",
      "Hatchan",
      "Aladdin",
      "Arlong",
      "Jinbe",
      "Fisher Tiger"
    ]
  },
  "rk-buggy-pirates": {
    "add": [
      "Richie",
      "Cabaji",
      "Mohji",
      "Galdino",
      "Alvida",
      "Buggy"
    ]
  },
  "rk-foxy-pirates": {
    "add": [
      "Kansho",
      "Dojaku",
      "Komei",
      "Donovan",
      "Sonieh",
      "Gina",
      "Kibagaeru",
      "Chuchun",
      "Itomimizu",
      "Monda",
      "Capote",
      "Big Pan",
      "Pickles",
      "Hamburg",
      "Porche",
      "Foxy"
    ]
  },
  "rk-black-cat-pirates": {
    "add": [
      "Nugire Yainu",
      "Buchi",
      "Sham",
      "Jango",
      "Kuro"
    ]
  },
  "rk-krieg-pirates": {
    "add": [
      "Kagikko",
      "Hustle",
      "Ideaman",
      "Pearl",
      "Gin",
      "Don Krieg"
    ]
  },
  "rk-galley-la-workers": {
    "add": [
      "Tyrannosaurus",
      "Hattori",
      "Tilestone",
      "Peepley Lulu",
      "Kalifa",
      "Paulie",
      "Kaku",
      "Rob Lucci",
      "Iceburg"
    ]
  },
  "rk-franky-family-members": {
    "add": [
      "Torto",
      "Stevie",
      "Jorge",
      "Kop",
      "Schollzo",
      "Kiev",
      "Tamagon",
      "Gomorrah",
      "Sodom",
      "Kiwi",
      "Mozu",
      "Zambai",
      "Franky"
    ]
  },
  "rk-syrup-village-residents": {
    "add": [
      "Carrot|Ninjin",
      "Onion|Tamanegi",
      "Pepper|Piiman",
      "Mornin",
      "Banchina",
      "Yasopp",
      "Buchi",
      "Sham",
      "Merry",
      "Kaya",
      "Kuro",
      "Usopp"
    ]
  },
  "rk-conomi-islands-locals": {
    "add": [
      "Chabo",
      "Nako",
      "Genzo",
      "Bell-mere",
      "Nojiko",
      "Nami"
    ]
  },
  "rk-baratie-cooks": {
    "add": [
      "Carne",
      "Patty",
      "Monkey D. Luffy",
      "Zeff",
      "Sanji"
    ]
  },
  "rk-rumbar-pirates": {
    "add": [
      "Mizuta Madaisuki",
      "Mizuta Mawaritosuki",
      "Yorki",
      "Laboon",
      "Brook"
    ]
  },
  "rk-spade-pirates": {
    "add": [
      "Wallace",
      "Barry",
      "Leonero",
      "Cornelia",
      "Kimel",
      "Ducky Bree",
      "Dogya",
      "Kukai",
      "Pinnacle",
      "Aggie 68",
      "Banshee",
      "Ganryu",
      "Saber",
      "Kotatsu",
      "Mihar",
      "Skull",
      "Masked Deuce",
      "Portgas D. Ace"
    ]
  },
  "rk-totto-land-ministers": {
    "add": [
      "Charlotte Chiboust",
      "Charlotte Saint-Marc",
      "Charlotte High-Fat",
      "Charlotte Kato",
      "Charlotte Zuccotto",
      "Charlotte Dacquoise",
      "Charlotte Tablet",
      "Charlotte Marnier",
      "Charlotte Nusstorte",
      "Charlotte Noisette",
      "Charlotte Dosmarche",
      "Charlotte Laurin",
      "Charlotte Compo",
      "Charlotte Citron",
      "Charlotte Snack",
      "Charlotte Moscato",
      "Charlotte Chiffon",
      "Charlotte Amande",
      "Charlotte Compote",
      "Charlotte Galette",
      "Charlotte Opera",
      "Charlotte Mont-d'Or",
      "Charlotte Daifuku",
      "Charlotte Oven",
      "Charlotte Perospero",
      "Charlotte Cracker",
      "Charlotte Smoothie",
      "Charlotte Katakuri"
    ]
  },
  "rk-ten-titanic-captains": {
    "add": [
      "Avalo Pizarro",
      "Vasco Shot",
      "Sanjuan Wolf",
      "Catarina Devon",
      "Doc Q",
      "Laffitte",
      "Van Augur",
      "Aokiji",
      "Jesus Burgess",
      "Shiryu"
    ]
  },
  "rk-whitebeard-division-commanders": {
    "add": [
      "Fossa",
      "Speed Jiru",
      "Atmos",
      "Haruta",
      "Kingdew",
      "Curiel",
      "Blenheim",
      "Namur",
      "Rakuyo",
      "Blamenco",
      "Izou",
      "Thatch",
      "Vista",
      "Jozu",
      "Kozuki Oden",
      "Portgas D. Ace",
      "Marco"
    ]
  },
  "rk-beast-numbers": {
    "add": [
      "Juki",
      "Kunyun",
      "Nangi",
      "Rokki",
      "Gokki",
      "Jaki",
      "Zanki",
      "Inbi",
      "Fuga",
      "Hatcha"
    ]
  },
  "rk-whitebeard-allied-captains": {
    "add": [
      "Choi",
      "Nosgarl",
      "Arthur",
      "Agsilly",
      "Brew",
      "Pavlik",
      "Reforte",
      "Ninth",
      "Hangan",
      "Zodia",
      "Blondie",
      "Andre",
      "Amadob",
      "Islewan",
      "Epoida",
      "Karma",
      "Palms",
      "Bizarre",
      "Elmy",
      "Ramba",
      "Delacuaji",
      "A.O",
      "Decalvan Brothers",
      "McGuy",
      "Doma",
      "Whitey Bay",
      "Squard",
      "Little Oars Jr."
    ]
  },
  "rk-fake-straw-hat-crew": {
    "add": [
      "Nora Gitsune",
      "Mounblutain",
      "Cocoa",
      "Turco",
      "Drip",
      "Manjaro",
      "Chocolat",
      "Demaro Black"
    ]
  },
  "rk-grand-fleet-captains": {
    "add": [
      "Orlumbus",
      "Hajrudin",
      "Leo",
      "Ideo",
      "Sai",
      "Cavendish",
      "Bartolomeo"
    ]
  },
  "rk-grand-fleet-ships": {
    "add": [
      "Nita Maria",
      "Santa Maria",
      "Ipposai",
      "Naglfar",
      "Usoland",
      "Happosai",
      "Sleeping White Horse of the Forest",
      "Yonta Maria",
      "Going Luffy-senpai"
    ]
  },
  "rk-holy-knights": {
    "add": [
      "Saint Shepherd Sommers",
      "Saint Rimoshifu Killingham",
      "Gunko",
      "Figarland Shamrock",
      "Saint Figarland Garling"
    ]
  },
  "rk-cp9-agents": {
    "add": [
      "Laskey",
      "Spandine",
      "Nero",
      "Who's-Who",
      "Spandam",
      "Fukurou",
      "Kumadori",
      "Kalifa",
      "Blueno",
      "Jabra",
      "Kaku",
      "Rob Lucci"
    ]
  },
  "rk-mads-team": {
    "add": [
      "Du Feld",
      "Buckingham Stussy",
      "Queen",
      "Vinsmoke Judge",
      "Caesar Clown",
      "Dr. Vegapunk"
    ]
  },
  "rk-shandia-tribe": {
    "add": [
      "Warashi",
      "Mayushika",
      "Herb",
      "Seto",
      "Mousse",
      "Genbo",
      "Braham",
      "Kamakiri",
      "Laki",
      "Aisa",
      "Kalgara",
      "Wyper"
    ]
  },
  "rk-skypiea-priests": {
    "add": [
      "Kotori",
      "Hotori",
      "Yama",
      "Shura",
      "Satori",
      "Gedatsu",
      "Ohm"
    ]
  },
  "rk-impel-down-staff": {
    "add": [
      "Minochihuahua",
      "Minozebra",
      "Minokoala",
      "Minorhinoceros",
      "Minotaurus",
      "Saldeath",
      "Domino",
      "Sadie",
      "Hannyabal",
      "Shiryu",
      "Magellan"
    ]
  },
  "rk-jailer-beasts": {
    "add": [
      "Minochihuahua",
      "Minozebra",
      "Minokoala",
      "Minorhinoceros",
      "Minotaurus"
    ]
  },
  "rk-alabasta-court": {
    "add": [
      "Nefertari Lily",
      "Nefertari Titi",
      "Terracotta",
      "Karoo",
      "Igaram",
      "Chaka",
      "Pell",
      "Nefertari Cobra",
      "Nefertari Vivi"
    ]
  },
  "rk-baroque-officer-agents": {
    "add": [
      "Miss Valentine",
      "Mr. 5",
      "Lassoo",
      "Miss Merry Christmas",
      "Mr. 4",
      "Miss Goldenweek",
      "Galdino",
      "Bon Clay",
      "Miss Doublefinger",
      "Daz Bonez",
      "Nico Robin",
      "Crocodile"
    ]
  },
  "rk-baroque-frontier-agents": {
    "add": [
      "Mr. Beans",
      "Miss Catherina",
      "Miss Saturday",
      "Mr. 12",
      "Miss Tuesday",
      "Mr. 10",
      "Miss Mother's Day",
      "Mr. 6",
      "Miss Friday",
      "Mr. 13",
      "Miss Father's Day",
      "Mr. 7",
      "Miss Monday",
      "Mr. 9",
      "Karoo",
      "Igaram",
      "Nefertari Vivi"
    ]
  },
  "rk-baroque-mr-agents": {
    "add": [
      "Mr. Beans",
      "Mr. 12",
      "Mr. 10",
      "Mr. 6",
      "Mr. 13",
      "Mr. 11",
      "Mr. 7",
      "Mr. 9",
      "Igaram",
      "Mr. 5",
      "Mr. 4",
      "Galdino",
      "Bon Clay",
      "Daz Bonez",
      "Crocodile"
    ]
  },
  "rk-donquixote-elite-officers": {
    "add": [
      "Pica",
      "Diamante",
      "Trebol",
      "Vergo",
      "Donquixote Rosinante",
      "Trafalgar Law",
      "Donquixote Doflamingo"
    ]
  },
  "rk-donquixote-army-officers": {
    "add": [
      "Jora",
      "Buffalo",
      "Gladius",
      "Dellinger",
      "Machvise",
      "Lao G",
      "Monet",
      "Baby 5",
      "Senor Pink",
      "Viola",
      "Sugar"
    ]
  },
  "rk-kuja-empresses-sisters": {
    "add": [
      "Tritoma",
      "Boa Marigold",
      "Boa Sandersonia",
      "Gloriosa",
      "Shakuyaku",
      "Boa Hancock"
    ]
  },
  "rk-zou-musketeers-guardians": {
    "add": [
      "Keith",
      "Zepo",
      "Black Back",
      "Roddy",
      "Giovanni",
      "Concelot",
      "Shishilian",
      "Wanda",
      "Carrot",
      "Pedro",
      "Nekomamushi",
      "Inuarashi"
    ]
  },
  "rk-shimotsuki-clan": {
    "add": [
      "Shimotsuki Pinzoro",
      "Shimotsuki Furiko",
      "Shimotsuki Kozaburo",
      "Shimotsuki Ushimaru",
      "Shimotsuki Yasuie",
      "Koushirou",
      "Kuina",
      "Shimotsuki Ryuma",
      "Roronoa Zoro"
    ]
  },
  "rk-monkey-gol-families": {
    "add": [
      "Portgas D. Rouge",
      "Monkey D. Dragon",
      "Monkey D. Garp",
      "Gol D. Roger",
      "Portgas D. Ace",
      "Monkey D. Luffy"
    ]
  },
  "rk-charlotte-decuplets": {
    "add": [
      "Charlotte Fuyumeg",
      "Charlotte Harumeg",
      "Charlotte Allmeg",
      "Charlotte Akimeg",
      "Charlotte Nutmeg",
      "Charlotte Newgo",
      "Charlotte Newsan",
      "Charlotte Newji",
      "Charlotte Newichi",
      "Charlotte Newshi"
    ]
  },
  "rk-named-homies": {
    "add": [
      "Noble Croc",
      "Rabiyan",
      "Nitro",
      "Pandora",
      "Misery",
      "Hera",
      "Randolph",
      "Kingbaum",
      "Napoleon",
      "Prometheus",
      "Zeus"
    ]
  },
  "rk-egghead-vice-admirals": {
    "add": [
      "Hound",
      "Urban",
      "Tosa",
      "Pomsky",
      "Guillotine",
      "Red King",
      "Bluegrass",
      "Doll",
      "Doberman"
    ]
  },
  "rk-enies-buster-call-vas": {
    "add": [
      "Yamakaji",
      "Strawberry",
      "Doberman",
      "Onigumo",
      "Momonga"
    ]
  },
  "rk-wg-marine-giants": {
    "add": [
      "Ronse",
      "Lacroix",
      "John Giant",
      "Kashii",
      "Oimo",
      "Jaguar D. Saul"
    ]
  },
  "rk-elbaph-giants": {
    "add": [
      "Estrid",
      "Ange",
      "Colon",
      "Ida",
      "Ripley",
      "Jorl",
      "Jarul",
      "Stansen",
      "Road",
      "Goldberg",
      "Gerd",
      "Kashii",
      "Oimo",
      "Harald",
      "Hajrudin",
      "Loki",
      "Brogy",
      "Dorry"
    ]
  },
  "rk-wano-shoguns-daimyo": {
    "add": [
      "Uzuki Tempura",
      "Fugetsu Omusubi",
      "Shimotsuki Ushimaru",
      "Shimotsuki Yasuie",
      "Kozuki Sukiyaki",
      "Kurozumi Orochi",
      "Kozuki Momonosuke",
      "Kozuki Oden"
    ]
  },
  "rk-wano-yakuza-bosses": {
    "add": [
      "Yatappe",
      "Cho",
      "Tsunagoro",
      "Omasa",
      "Denjiro",
      "Hyogoro"
    ]
  },
  "rk-revolutionary-commanders": {
    "add": [
      "Ginny",
      "Lindbergh",
      "Belo Betty",
      "Morley",
      "Karasu",
      "Emporio Ivankov",
      "Bartholomew Kuma",
      "Sabo",
      "Monkey D. Dragon"
    ]
  },
  "rk-revolutionary-officers": {
    "add": [
      "Terry Gilteo",
      "Jiron",
      "Gyogyo",
      "Ushiano",
      "Bunny Joe",
      "Ahiru",
      "Hack",
      "Inazuma",
      "Koala",
      "Bartholomew Kuma"
    ]
  },
  "rk-impel-warship-leaders": {
    "add": [
      "Inazuma",
      "Daz Bonez",
      "Galdino",
      "Emporio Ivankov",
      "Buggy",
      "Crocodile",
      "Jinbe",
      "Monkey D. Luffy"
    ]
  },
  "rk-blackbeard-impel-recruits": {
    "add": [
      "Avalo Pizarro",
      "Vasco Shot",
      "Sanjuan Wolf",
      "Catarina Devon",
      "Shiryu"
    ]
  },
  "rk-original-warlords": {
    "add": [
      "Gecko Moria",
      "Crocodile",
      "Jinbe",
      "Boa Hancock",
      "Bartholomew Kuma",
      "Donquixote Doflamingo",
      "Dracule Mihawk"
    ]
  },
  "rk-post-timeskip-warlords": {
    "add": [
      "Edward Weevil",
      "Bartholomew Kuma",
      "Buggy",
      "Trafalgar Law",
      "Donquixote Doflamingo",
      "Boa Hancock",
      "Dracule Mihawk"
    ]
  },
  "rk-worst-gen-north-south": {
    "add": [
      "X Drake",
      "Basil Hawkins",
      "Jewelry Bonney",
      "Killer",
      "Eustass Kid",
      "Trafalgar Law"
    ]
  },
  "rk-mads-vegapunk-clones": {
    "add": [
      "S-Shark",
      "S-Bear",
      "S-Hawk",
      "S-Snake",
      "Gecko Moria",
      "Donquixote Doflamingo",
      "Crocodile",
      "Jinbe",
      "Boa Hancock",
      "Dracule Mihawk",
      "Bartholomew Kuma",
      "Buckingham Stussy",
      "Stussy"
    ]
  },
  "rk-timeskip-island-companions": {
    "add": [
      "Pekkori",
      "Taroimo",
      "Kitton",
      "Soran",
      "Shanba",
      "Tibany",
      "Caroline",
      "Haredas",
      "Heracles",
      "Marguerite",
      "Gloriosa",
      "Boa Marigold",
      "Boa Sandersonia",
      "Jinbe",
      "Emporio Ivankov",
      "Perona",
      "Dracule Mihawk",
      "Boa Hancock",
      "Silvers Rayleigh"
    ]
  },
  "rk-colosseum-finalists": {
    "add": [
      "Diamante",
      "Rebecca",
      "Jesus Burgess",
      "Bartolomeo",
      "Monkey D. Luffy",
      "Sabo"
    ]
  },
  "rk-ryugu-court": {
    "add": [
      "Minister of the Right",
      "Minister of the Left",
      "Manboshi",
      "Ryuboshi",
      "Fukaboshi",
      "Otohime",
      "Neptune",
      "Shirahoshi"
    ]
  },
  "rk-drum-officials": {
    "add": [
      "Isshi-20",
      "Chessmarimo",
      "Kuromarimo",
      "Chess",
      "Wapol",
      "Dalton"
    ]
  },
  "rk-thriller-bark-zombies": {
    "add": [
      "MocDonald",
      "Unigaro",
      "Buhichuck",
      "Bao",
      "Nin",
      "Gyoro",
      "Hildon",
      "Zombie Lola",
      "Risky Brothers",
      "Cerberus",
      "Captain John",
      "Tararan",
      "Inuppe",
      "Jigoro",
      "Kumashi",
      "Victoria Cindry",
      "Shimotsuki Ryuma",
      "Oars"
    ]
  },
  "rk-caesar-subordinates": {
    "add": [
      "Chappe",
      "Run",
      "Scotch",
      "Rock",
      "Smiley",
      "Brownbeard",
      "Monet",
      "Vergo",
      "Caesar Clown"
    ]
  },
  "rk-supernova-captains": {
    "add": [
      "Urouge",
      "X Drake",
      "Basil Hawkins",
      "Scratchmen Apoo",
      "Capone Bege",
      "Jewelry Bonney",
      "Eustass Kid",
      "Trafalgar Law",
      "Monkey D. Luffy"
    ]
  },
  "rk-birkan-natives": {
    "add": [
      "Kotori",
      "Hotori",
      "Yama",
      "Shura",
      "Satori",
      "Gedatsu",
      "Ohm",
      "Urouge",
      "Enel"
    ]
  },
  "rk-fought-brook": {
    "add": [
      "Kunyun",
      "Kin'emon",
      "Prometheus",
      "Zeus",
      "Tararan",
      "Jora",
      "Zeo",
      "Sheepshead",
      "Saint Jaygarcia Saturn",
      "Oars",
      "Bartholomew Kuma",
      "Black Maria",
      "Charlotte Perospero",
      "Shimotsuki Ryuma",
      "Big Mom"
    ]
  },
  "rk-fought-kid": {
    "add": [
      "Dobon",
      "Brogy",
      "Dorry",
      "Benn Beckman",
      "Basil Hawkins",
      "Scratchmen Apoo",
      "Shanks",
      "Big Mom",
      "Kaido"
    ]
  },
  "rk-fought-sabo": {
    "add": [
      "Porchemy",
      "Bastille",
      "Diamante",
      "Saint Shepherd Ju Peter",
      "Saint Ethanbaron V. Nusjuro",
      "Saint Topman Warcury",
      "Saint Marcus Mars",
      "Saint Jaygarcia Saturn",
      "Imu",
      "Ryokugyu",
      "Rob Lucci",
      "Monkey D. Luffy",
      "Portgas D. Ace",
      "Jesus Burgess",
      "Fujitora"
    ]
  },
  "rk-fought-yamato": {
    "add": [
      "Hatcha",
      "Sasaki",
      "Ulti",
      "Ryokugyu",
      "Monkey D. Luffy",
      "Portgas D. Ace",
      "Kaido"
    ]
  },
  "rk-fought-fujitora": {
    "add": [
      "Karasu",
      "Jack",
      "Ryokugyu",
      "Trafalgar Law",
      "Donquixote Doflamingo",
      "Sabo",
      "Roronoa Zoro",
      "Monkey D. Luffy"
    ]
  },
  "rk-fought-oden": {
    "add": [
      "Kurozumi Semimaru",
      "Kurozumi Orochi",
      "Ashura Doji",
      "Queen",
      "King",
      "Sengoku",
      "Big Mom",
      "Kaido",
      "Gol D. Roger",
      "Whitebeard"
    ]
  },
  "rk-fought-lucci": {
    "add": [
      "Leo",
      "Sai",
      "Atlas",
      "Paulie",
      "Sentomaru",
      "Stussy",
      "Sanji",
      "Franky",
      "Sabo",
      "Jinbe",
      "Roronoa Zoro",
      "Monkey D. Luffy"
    ]
  },
  "rk-fought-kuma": {
    "add": [
      "Little Oars Jr.",
      "Tony Tony Chopper",
      "Nami",
      "Brook",
      "Nico Robin",
      "Franky",
      "Usopp",
      "Perona",
      "Saint Jaygarcia Saturn",
      "Akainu",
      "Emporio Ivankov",
      "Sanji",
      "Roronoa Zoro",
      "Monkey D. Luffy"
    ]
  },
  "rk-fought-magellan": {
    "add": [
      "Laffitte",
      "Doc Q",
      "Van Augur",
      "Jesus Burgess",
      "Inazuma",
      "Galdino",
      "Buggy",
      "Crocodile",
      "Jinbe",
      "Emporio Ivankov",
      "Shiryu",
      "Marshall D. Teach",
      "Monkey D. Luffy"
    ]
  },
  "rk-fought-moria": {
    "add": [
      "Curiel",
      "Catarina Devon",
      "Shiryu",
      "Tony Tony Chopper",
      "Nami",
      "Usopp",
      "Brook",
      "Franky",
      "Nico Robin",
      "Sanji",
      "Roronoa Zoro",
      "Donquixote Doflamingo",
      "Jinbe",
      "Kaido",
      "Monkey D. Luffy"
    ]
  },
  "rk-fought-buggy": {
    "add": [
      "Minotaurus",
      "Hannyabal",
      "Smoker",
      "Crocodile",
      "Dracule Mihawk",
      "Nami",
      "Roronoa Zoro",
      "Monkey D. Luffy"
    ]
  },
  "rk-fought-killer": {
    "add": [
      "Scratchmen Apoo",
      "Urouge",
      "X Drake",
      "Shanks",
      "Basil Hawkins",
      "Big Mom",
      "Kaido",
      "Roronoa Zoro"
    ]
  },
  "rk-fought-hancock": {
    "add": [
      "Douglas Bullet",
      "Vasco Shot",
      "Catarina Devon",
      "Momonga",
      "Koby",
      "Smoker",
      "Marshall D. Teach"
    ]
  },
  "rk-fought-caesar": {
    "add": [
      "Brownbeard",
      "Charlotte Oven",
      "Charlotte Katakuri",
      "Franky",
      "Usopp",
      "Nami",
      "Tashigi",
      "Smoker",
      "Trafalgar Law",
      "Monkey D. Luffy"
    ]
  },
  "rk-fought-queen": {
    "add": [
      "X Drake",
      "Monkey D. Luffy",
      "Roronoa Zoro",
      "Tony Tony Chopper",
      "Marco",
      "Big Mom",
      "Sanji"
    ]
  },
  "rk-fought-king": {
    "add": [
      "Shinobu",
      "Izou",
      "Ryokugyu",
      "Sanji",
      "Marco",
      "Roronoa Zoro"
    ]
  },
  "rk-fought-jack": {
    "add": [
      "Black Back",
      "Roddy",
      "Giovanni",
      "Concelot",
      "Shishilian",
      "Wanda",
      "Carrot",
      "Zunesha",
      "Tsuru",
      "Sengoku",
      "Fujitora",
      "Ashura Doji",
      "Nekomamushi",
      "Inuarashi"
    ]
  },
  "rk-fought-arlong": {
    "add": [
      "Kizaru",
      "Jinbe",
      "Usopp",
      "Sanji",
      "Roronoa Zoro",
      "Monkey D. Luffy"
    ]
  },
  "rk-fought-katakuri": {
    "add": [
      "Caesar Clown",
      "Charlotte Oven",
      "Vinsmoke Judge",
      "Vinsmoke Reiju",
      "Vinsmoke Yonji",
      "Vinsmoke Niji",
      "Vinsmoke Ichiji",
      "Carrot",
      "Capone Bege",
      "Pedro",
      "Jinbe",
      "Sanji",
      "Monkey D. Luffy"
    ]
  },
  "rk-fought-perospero": {
    "add": [
      "Vinsmoke Ichiji",
      "Sanji",
      "Marco",
      "Wanda",
      "Carrot",
      "Tony Tony Chopper",
      "Brook",
      "Pedro",
      "Nekomamushi"
    ]
  },
  "rk-fought-cracker": {
    "add": [
      "Kingbaum",
      "Urouge",
      "Van Augur",
      "Aokiji",
      "Nami",
      "Monkey D. Luffy"
    ]
  },
  "rk-fought-saturn": {
    "add": [
      "Emet",
      "Brogy",
      "Dorry",
      "Brook",
      "Tony Tony Chopper",
      "Usopp",
      "Nami",
      "Nico Robin",
      "Franky",
      "Sanji",
      "Jewelry Bonney",
      "Bartholomew Kuma",
      "Monkey D. Luffy"
    ]
  },
  "rk-arc-syrup-village": {
    "add": [
      "Carrot|Ninjin",
      "Onion|Tamanegi",
      "Pepper|Piiman",
      "Yasopp",
      "Tamanegi",
      "Piiman",
      "Ninjin",
      "Buchi",
      "Sham",
      "Merry",
      "Kaya",
      "Jango",
      "Kuro",
      "Usopp",
      "Nami",
      "Roronoa Zoro",
      "Monkey D. Luffy"
    ]
  },
  "rk-robin-ohara-flashback": {
    "add": [
      "Roji",
      "Oran",
      "Spandine",
      "Akainu",
      "Aokiji",
      "Professor Clover",
      "Nico Olvia",
      "Jaguar D. Saul",
      "Nico Robin"
    ]
  },
  "rk-chopper-flashback": {
    "add": [
      "Isshi-20",
      "Kuromarimo",
      "Chess",
      "Wapol",
      "Dalton",
      "Dr. Kureha",
      "Dr. Hiriluk",
      "Tony Tony Chopper"
    ]
  },
  "rk-nami-flashback": {
    "add": [
      "Nako",
      "Chew",
      "Kuroobi",
      "Hatchan",
      "Genzo",
      "Arlong",
      "Nojiko",
      "Bell-mere",
      "Nami"
    ]
  },
  "rk-brook-flashback": {
    "add": [
      "Mizuta Mawaritosuki",
      "Yorki",
      "Crocus",
      "Laboon",
      "Brook"
    ]
  },
  "rk-noland-flashback": {
    "add": [
      "King of Lvneel",
      "Pantri",
      "Herb",
      "Seto",
      "Nola",
      "Mousse",
      "Kalgara",
      "Mont Blanc Noland"
    ]
  },
  "rk-big-mom-flashback": {
    "add": [
      "Gerd",
      "Hajrudin",
      "Jorl",
      "Jarul",
      "Streusen",
      "Mother Carmel",
      "Big Mom"
    ]
  },
  "rk-dressrosa-riku-flashback": {
    "add": [
      "Tank Lepanto",
      "Dellinger",
      "Machvise",
      "Buffalo",
      "Gladius",
      "Lao G",
      "Baby 5",
      "Senor Pink",
      "Monet",
      "Sugar",
      "Pica",
      "Diamante",
      "Trebol",
      "Riku Doldo III",
      "Viola",
      "Scarlet",
      "Rebecca",
      "Kyros",
      "Donquixote Doflamingo"
    ]
  },
  "rk-asl-childhood-flashback": {
    "add": [
      "Magra",
      "Dogra",
      "Didit",
      "Outlook III",
      "Sterry",
      "Porchemy",
      "Bluejam",
      "Woop Slap",
      "Makino",
      "Bartholomew Kuma",
      "Emporio Ivankov",
      "Monkey D. Dragon",
      "Curly Dadan",
      "Monkey D. Garp",
      "Sabo",
      "Portgas D. Ace",
      "Monkey D. Luffy"
    ]
  },
  "rk-auction-house-incident": {
    "add": [
      "Lacuba",
      "Disco",
      "Wire",
      "Heat",
      "Penguin",
      "Shachi",
      "Jean Bart",
      "Bepo",
      "Saint Shalria",
      "Saint Rosward",
      "Saint Charlos",
      "Pappag",
      "Hatchan",
      "Camie",
      "Silvers Rayleigh",
      "Killer",
      "Eustass Kid",
      "Trafalgar Law",
      "Brook",
      "Franky",
      "Nico Robin",
      "Tony Tony Chopper",
      "Usopp",
      "Sanji",
      "Nami",
      "Roronoa Zoro",
      "Monkey D. Luffy"
    ]
  },
  "rk-banaro-duel": {
    "add": [
      "Stronger",
      "Laffitte",
      "Doc Q",
      "Van Augur",
      "Jesus Burgess",
      "Marshall D. Teach",
      "Portgas D. Ace"
    ]
  },
  "rk-punk-hazard-heart-swap": {
    "add": [
      "Tashigi",
      "Smoker",
      "Franky",
      "Tony Tony Chopper",
      "Nami",
      "Sanji"
    ]
  },
  "rk-sugar-toys": {
    "add": [
      "Bobby Funk",
      "Kelly Funk",
      "Jeet",
      "Abdullah",
      "Hack",
      "Dagama",
      "Blue Gilly",
      "Suleiman",
      "Boo",
      "Orlumbus",
      "Ideo",
      "Hajrudin",
      "Sai",
      "Chinjao",
      "Cavendish",
      "Nico Robin",
      "Kyros"
    ]
  },
  "rk-mirro-world-visitors": {
    "add": [
      "Diesel",
      "Randolph",
      "Gotti",
      "Vito",
      "Pekoms",
      "Charlotte Flampe",
      "Caesar Clown",
      "Charlotte Chiffon",
      "Capone Bege",
      "Pedro",
      "Carrot",
      "Charlotte Pudding",
      "Sanji",
      "Jinbe",
      "Brook",
      "Tony Tony Chopper",
      "Nami",
      "Charlotte Brulee",
      "Charlotte Katakuri",
      "Monkey D. Luffy"
    ]
  },
  "rk-thriller-bark-oars-team": {
    "add": [
      "Brook",
      "Franky",
      "Nico Robin",
      "Tony Tony Chopper",
      "Usopp",
      "Nami",
      "Sanji",
      "Roronoa Zoro"
    ]
  },
  "rk-pirate-docking-six": {
    "add": [
      "Nico Robin",
      "Tony Tony Chopper",
      "Usopp",
      "Sanji",
      "Roronoa Zoro",
      "Franky"
    ]
  },
  "rk-alabasta-x-mark": {
    "add": [
      "Karoo",
      "Nefertari Vivi",
      "Tony Tony Chopper",
      "Sanji",
      "Usopp",
      "Nami",
      "Roronoa Zoro",
      "Monkey D. Luffy"
    ]
  },
  "rk-enies-lobby-cp9-duelists": {
    "add": [
      "Fukurou",
      "Kumadori",
      "Kalifa",
      "Blueno",
      "Jabra",
      "Kaku",
      "Rob Lucci"
    ]
  },
  "rk-alabasta-defeated-officers": {
    "add": [
      "Lassoo",
      "Miss Merry Christmas",
      "Mr. 4",
      "Bon Clay",
      "Miss Doublefinger",
      "Daz Bonez",
      "Crocodile"
    ]
  },
  "rk-onigashima-straw-hat-solo-victors": {
    "add": [
      "Nami",
      "Franky",
      "Nico Robin",
      "Jinbe",
      "Sanji",
      "Roronoa Zoro"
    ]
  },
  "rk-sanji-retrieval-team": {
    "add": [
      "Pekoms",
      "Pedro",
      "Carrot",
      "Brook",
      "Tony Tony Chopper",
      "Nami",
      "Monkey D. Luffy"
    ]
  },
  "rk-curly-hat-pirates": {
    "add": [
      "Caesar Clown",
      "Kozuki Momonosuke",
      "Brook",
      "Tony Tony Chopper",
      "Nami",
      "Sanji"
    ]
  },
  "rk-egghead-escapees": {
    "add": [
      "Kashii",
      "Oimo",
      "Brogy",
      "Dorry",
      "Lilith",
      "Bartholomew Kuma",
      "Jewelry Bonney",
      "Jinbe",
      "Brook",
      "Franky",
      "Nico Robin",
      "Tony Tony Chopper",
      "Sanji",
      "Usopp",
      "Nami",
      "Roronoa Zoro",
      "Monkey D. Luffy"
    ]
  },
  "rk-marineford-execution-scaffold": {
    "add": [
      "Galdino",
      "Monkey D. Garp",
      "Sengoku",
      "Monkey D. Luffy",
      "Portgas D. Ace"
    ]
  },
  "rk-roger-execution-witnesses": {
    "add": [
      "Smoker",
      "Gecko Moria",
      "Donquixote Doflamingo",
      "Crocodile",
      "Dracule Mihawk",
      "Monkey D. Dragon",
      "Buggy",
      "Shanks"
    ]
  },
  "rk-poneglyph-readers": {
    "add": [
      "Dr. Vegapunk",
      "Kozuki Sukiyaki",
      "Nico Olvia",
      "Professor Clover",
      "Kozuki Oden",
      "Nico Robin"
    ]
  },
  "rk-voice-of-all-things": {
    "add": [
      "Joy Boy",
      "Shirahoshi",
      "Kozuki Momonosuke",
      "Kozuki Oden",
      "Gol D. Roger",
      "Monkey D. Luffy"
    ]
  },
  "rk-conqueror-infusion": {
    "add": [
      "Silvers Rayleigh",
      "Kozuki Oden",
      "Yamato",
      "Monkey D. Garp",
      "Big Mom",
      "Shanks",
      "Kaido",
      "Whitebeard",
      "Gol D. Roger",
      "Roronoa Zoro",
      "Monkey D. Luffy"
    ]
  },
  "rk-future-sight-users": {
    "add": [
      "Scopper Gaban",
      "Yasopp",
      "Kaido",
      "Shanks",
      "Charlotte Katakuri",
      "Monkey D. Luffy"
    ]
  },
  "rk-struck-world-noble": {
    "add": [
      "Leo",
      "Sai",
      "Donquixote Mjosgard",
      "Brogy",
      "Dorry",
      "Tony Tony Chopper",
      "Usopp",
      "Nami",
      "Brook",
      "Nico Robin",
      "Franky",
      "Sanji",
      "Roronoa Zoro",
      "Sabo",
      "Jewelry Bonney",
      "Bartholomew Kuma",
      "Monkey D. Luffy"
    ]
  },
  "rk-multi-day-battles": {
    "add": [
      "Nekomamushi",
      "Inuarashi",
      "Jack",
      "Brogy",
      "Dorry",
      "Big Mom",
      "Kaido",
      "Whitebeard",
      "Gol D. Roger",
      "Aokiji",
      "Akainu",
      "Jinbe",
      "Portgas D. Ace"
    ]
  },
  "rk-sky-splitters": {
    "add": [
      "Joy Boy",
      "Gol D. Roger",
      "Big Mom",
      "Whitebeard",
      "Shanks",
      "Kaido",
      "Monkey D. Luffy"
    ]
  },
  "rk-davy-back-events": {
    "add": [
      "Run Roller Around",
      "Hit and Deadball",
      "Roller Race",
      "Combat",
      "Groggy Ring",
      "Donut Race"
    ]
  },
  "rk-winner-island-combatants": {
    "add": [
      "Jean Bart",
      "Penguin",
      "Shachi",
      "Stronger",
      "Doc Q",
      "Van Augur",
      "Jesus Burgess",
      "Bepo",
      "Marshall D. Teach",
      "Trafalgar Law"
    ]
  },
  "rk-elbaph-coast-shanks-kid": {
    "add": [
      "Howling Gab",
      "Hongo",
      "Building Snake",
      "Monster",
      "Bonk Punch",
      "Limejuice",
      "Kashii",
      "Oimo",
      "Wire",
      "Heat",
      "Rockstar",
      "Yasopp",
      "Lucky Roux",
      "Benn Beckman",
      "Brogy",
      "Dorry",
      "Killer",
      "Eustass Kid",
      "Shanks"
    ]
  },
  "rk-hachinosu-raid-fighters": {
    "add": [
      "Hibari",
      "Kujaku",
      "Prince Grus",
      "Helmeppo",
      "Sanjuan Wolf",
      "Vasco Shot",
      "Avalo Pizarro",
      "Shiryu",
      "Koby",
      "Aokiji",
      "Monkey D. Garp"
    ]
  },
  "rk-luffy-arc-villains-defeated": {
    "add": [
      "Holdem",
      "Alvida",
      "Morgan",
      "Blueno",
      "Foxy",
      "Bellamy",
      "Wapol",
      "Kuro",
      "Don Krieg",
      "Buggy",
      "Hody Jones",
      "Caesar Clown",
      "Arlong",
      "Gecko Moria",
      "Enel",
      "Rob Lucci",
      "Crocodile",
      "Charlotte Katakuri",
      "Donquixote Doflamingo",
      "Kaido"
    ]
  },
  "rk-zoro-duel-victories": {
    "add": [
      "Buchi",
      "Sham",
      "Morgan",
      "Braham",
      "T-Bone",
      "Cabaji",
      "Hyouzou",
      "Monet",
      "Hatchan",
      "Ohm",
      "Killer",
      "Shimotsuki Ryuma",
      "Pica",
      "Daz Bonez",
      "Kaku",
      "King"
    ]
  },
  "rk-sanji-duel-victories": {
    "add": [
      "Pickles",
      "Hamburg",
      "Satori",
      "Wadatsumi",
      "Sheepshead",
      "Vinsmoke Yonji",
      "Wanze",
      "Absalom",
      "Kuroobi",
      "Bon Clay",
      "Jabra",
      "Queen"
    ]
  },
  "rk-marineford-warlord-lineup": {
    "add": [
      "Gecko Moria",
      "Boa Hancock",
      "Bartholomew Kuma",
      "Donquixote Doflamingo",
      "Dracule Mihawk"
    ]
  },
  "rk-upper-yard-six-standing": {
    "add": [
      "Gan Fall",
      "Wyper",
      "Enel",
      "Nico Robin",
      "Nami",
      "Roronoa Zoro"
    ]
  },
  "rk-fruit-tori-models": {
    "add": [
      "Tori Tori no Mi, Model: Nue",
      "Tori Tori no Mi, Model: Eagle",
      "Itsumade",
      "Tori Tori no Mi, Model: Albatross",
      "Tori Tori no Mi, Model: Falcon",
      "Tori Tori no Mi, Model: Phoenix"
    ]
  },
  "rk-fruit-big-mom-pirates": {
    "add": [
      "Gocha Gocha no Mi",
      "Kuri Kuri no Mi",
      "Bata Bata no Mi",
      "Tama Tama no Mi",
      "Kame Kame no Mi",
      "Kuku Kuku no Mi",
      "Buku Buku no Mi",
      "Hoya Hoya no Mi",
      "Netsu Netsu no Mi",
      "Shiro Shiro no Mi",
      "Mira Mira no Mi",
      "Memo Memo no Mi",
      "Shibo Shibo no Mi",
      "Pero Pero no Mi",
      "Bisu Bisu no Mi",
      "Mochi Mochi no Mi",
      "Soru Soru no Mi"
    ]
  },
  "rk-fruit-impel-down-arc": {
    "add": [
      "Uma Uma no Mi, Model: Zebra",
      "Ushi Ushi no Mi, Model: Cow",
      "Choki Choki no Mi",
      "Horu Horu no Mi",
      "Supa Supa no Mi",
      "Doru Doru no Mi",
      "Mane Mane no Mi",
      "Suna Suna no Mi",
      "Bara Bara no Mi",
      "Yami Yami no Mi",
      "Doku Doku no Mi",
      "Gomu Gomu no Mi"
    ]
  },
  "rk-fruit-egghead-arc": {
    "add": [
      "Rako Rako no Mi",
      "Nori Nori no Mi",
      "Muchi Muchi no Mi",
      "Sandworm",
      "Bakotsu",
      "Fengxi",
      "Itsumade",
      "Gyuki",
      "Numa Numa no Mi",
      "Inu Inu no Mi, Model: Kyubi no Kitsune",
      "Wapu Wapu no Mi",
      "Sui Sui no Mi",
      "Supa Supa no Mi",
      "Mero Mero no Mi",
      "Ushi Ushi no Mi, Model: Giraffe",
      "Neko Neko no Mi, Model: Leopard",
      "Nomi Nomi no Mi",
      "Toshi Toshi no Mi",
      "Nikyu Nikyu no Mi",
      "Pika Pika no Mi",
      "Gomu Gomu no Mi"
    ]
  },
  "rk-fruit-marineford-logias": {
    "add": [
      "Moku Moku no Mi",
      "Suna Suna no Mi",
      "Yami Yami no Mi",
      "Pika Pika no Mi",
      "Hie Hie no Mi",
      "Magu Magu no Mi",
      "Mera Mera no Mi"
    ]
  },
  "rk-fruit-jaya-skypiea": {
    "add": [
      "Uma Uma no Mi",
      "Bane Bane no Mi",
      "Ito Ito no Mi",
      "Hito Hito no Mi",
      "Hana Hana no Mi",
      "Goro Goro no Mi",
      "Gomu Gomu no Mi"
    ]
  },
  "rk-fruit-water7-enies": {
    "add": [
      "Shari Shari no Mi",
      "Beri Beri no Mi",
      "Sabi Sabi no Mi",
      "Zou Zou no Mi",
      "Awa Awa no Mi",
      "Doa Doa no Mi",
      "Inu Inu no Mi, Model: Wolf",
      "Ushi Ushi no Mi, Model: Giraffe",
      "Neko Neko no Mi, Model: Leopard",
      "Hie Hie no Mi",
      "Hito Hito no Mi",
      "Hana Hana no Mi",
      "Gomu Gomu no Mi"
    ]
  },
  "rk-fruit-thriller-bark-arc": {
    "add": [
      "Suke Suke no Mi",
      "Horo Horo no Mi",
      "Hito Hito no Mi",
      "Hana Hana no Mi",
      "Nikyu Nikyu no Mi",
      "Kage Kage no Mi",
      "Yomi Yomi no Mi",
      "Gomu Gomu no Mi"
    ]
  },
  "rk-fruit-multiple-users": {
    "add": [
      "Suke Suke no Mi",
      "Mane Mane no Mi",
      "Bari Bari no Mi",
      "Soru Soru no Mi",
      "Ope Ope no Mi",
      "Gomu Gomu no Mi",
      "Gura Gura no Mi",
      "Mera Mera no Mi"
    ]
  },
  "rk-fruit-medical-disease": {
    "add": [
      "Shiku Shiku no Mi",
      "Chiyu Chiyu no Mi",
      "Horu Horu no Mi",
      "Tori Tori no Mi, Model: Phoenix",
      "Hito Hito no Mi",
      "Ope Ope no Mi"
    ]
  },
  "rk-fruit-weight-size-age": {
    "add": [
      "Moa Moa no Mi",
      "Mini Mini no Mi",
      "Modo Modo no Mi",
      "Juku Juku no Mi",
      "Deka Deka no Mi",
      "Ton Ton no Mi",
      "Kilo Kilo no Mi",
      "Toshi Toshi no Mi"
    ]
  },
  "rk-fruit-transmute-targets": {
    "add": [
      "Sabi Sabi no Mi",
      "Kuku Kuku no Mi",
      "Woshu Woshu no Mi",
      "Ato Ato no Mi",
      "Fuku Fuku no Mi",
      "Toshi Toshi no Mi",
      "Hobi Hobi no Mi",
      "Mero Mero no Mi"
    ]
  },
  "rk-fruit-body-weapons": {
    "add": [
      "Ute Ute no Mi",
      "Kama Kama no Mi",
      "Pamu Pamu no Mi",
      "Choki Choki no Mi",
      "Toge Toge no Mi",
      "Bomu Bomu no Mi",
      "Buki Buki no Mi",
      "Supa Supa no Mi"
    ]
  },
  "rk-fruit-tobi-roppo": {
    "add": [
      "Kumo Kumo no Mi, Model: Rosamygale Grauvogeli",
      "Neko Neko no Mi, Model: Saber Tiger",
      "Ryu Ryu no Mi, Model: Pachycephalosaurus",
      "Ryu Ryu no Mi, Model: Triceratops",
      "Ryu Ryu no Mi, Model: Spinosaurus",
      "Ryu Ryu no Mi, Model: Allosaurus"
    ]
  },
  "rk-fruit-colosseum-contestants": {
    "add": [
      "Jake Jake no Mi",
      "Bane Bane no Mi",
      "Bari Bari no Mi",
      "Mera Mera no Mi",
      "Gomu Gomu no Mi"
    ]
  },
  "rk-fruit-blackbeard-paramecias": {
    "add": [
      "Gabu Gabu no Mi",
      "Deka Deka no Mi",
      "Shima Shima no Mi",
      "Shiku Shiku no Mi",
      "Riki Riki no Mi",
      "Wapu Wapu no Mi",
      "Suke Suke no Mi",
      "Gura Gura no Mi"
    ]
  },
  "rk-fruit-straw-hat-and-fleet": {
    "add": [
      "Nui Nui no Mi",
      "Bari Bari no Mi",
      "Yomi Yomi no Mi",
      "Hana Hana no Mi",
      "Hito Hito no Mi",
      "Gomu Gomu no Mi"
    ]
  },
  "rk-fruit-royalty": {
    "add": [
      "Shima Shima no Mi",
      "Ushi Ushi no Mi, Model: Bison",
      "Chiyu Chiyu no Mi",
      "Giro Giro no Mi",
      "Baku Baku no Mi",
      "Toshi Toshi no Mi",
      "Nikyu Nikyu no Mi",
      "Soru Soru no Mi",
      "Mero Mero no Mi",
      "Ito Ito no Mi"
    ]
  },
  "rk-fruit-doctors-scientists-shipwrights": {
    "add": [
      "Shiku Shiku no Mi",
      "Ushi Ushi no Mi, Model: Giraffe",
      "Neko Neko no Mi, Model: Leopard",
      "Ryu Ryu no Mi, Model: Brachiosaurus",
      "Nomi Nomi no Mi",
      "Gasu Gasu no Mi",
      "Tori Tori no Mi, Model: Phoenix",
      "Hito Hito no Mi",
      "Ope Ope no Mi"
    ]
  },
  "rk-moves-gear-fifth": {
    "add": [
      "Gomu Gomu no Dawn Thor Rifle",
      "Gomu Gomu no Mogura Pistol",
      "Gomu Gomu no Dawn Stamp",
      "Gomu Gomu no Dawn Cymbal",
      "Gomu Gomu no Dawn Whip",
      "Gomu Gomu no Dawn Rocket",
      "Gomu Gomu no Dawn Gatling",
      "Gomu Gomu no Kaminari",
      "Gomu Gomu no Gigant",
      "Gomu Gomu no Star Gun",
      "Gomu Gomu no Bajrang Gun"
    ]
  },
  "rk-moves-nitoryu": {
    "add": [
      "Maguma",
      "Samon",
      "Hirameki",
      "Otoro",
      "Sai Kuru",
      "Nigiri",
      "Toro Nagashi",
      "Taka Nami",
      "Nanajuni Pound Ho",
      "Rashomon"
    ]
  },
  "rk-moves-diable-ifrit": {
    "add": [
      "Jenga Ho",
      "Extra Hachis",
      "Collier Strike",
      "Poele a Frire: Spectre",
      "Bien Cuit: Grill Shot",
      "Flambage Shot",
      "Concasse",
      "Hell Memories",
      "Boeuf Burst",
      "Ifrit Jambe",
      "Diable Jambe"
    ]
  },
  "rk-moves-big-mom": {
    "add": [
      "Tenman Daijizai Tenjin",
      "Fulgora",
      "Mama Raid",
      "Heavenly Fire",
      "Misery",
      "Cognac",
      "Maser Saber",
      "Maser Cannon",
      "Hakai",
      "Ikoku"
    ]
  },
  "rk-moves-katakuri": {
    "add": [
      "Yanagi Mochi",
      "Nagare Mochi",
      "Amadare Mochi",
      "Kuri Mochi",
      "Mochi Tsuki",
      "Kaku Mochi",
      "Yaki Mochi",
      "Muso Donuts",
      "Chikara Mochi",
      "Zangiri Mochi"
    ]
  },
  "rk-moves-akainu": {
    "add": [
      "Kazan Bakuhatsu",
      "Inugami Guren",
      "Ryusei Kazan",
      "Meigo",
      "Dai Funka"
    ]
  },
  "rk-moves-kizaru": {
    "add": [
      "Laser Beam",
      "Amaterasu",
      "Yata no Kagami",
      "Ama no Murakumo",
      "Yasakani no Magatama"
    ]
  },
  "rk-moves-blackbeard": {
    "add": [
      "Kaishin",
      "Shima Yurashi",
      "Liberation",
      "Kurouzu",
      "Black Hole"
    ]
  },
  "rk-moves-garp": {
    "add": [
      "Fist of Love",
      "Genkotsu Ryuseigun",
      "Genkotsu Meteor",
      "Blue Hole",
      "Galaxy Divide",
      "Galaxy Impact"
    ]
  },
  "rk-moves-hancock": {
    "add": [
      "Perfume Femur Magna",
      "Pistol Kiss",
      "Slave Arrow",
      "Perfume Femur",
      "Mero Mero Mellow"
    ]
  },
  "rk-moves-moria": {
    "add": [
      "Shadows Revolution",
      "Tsuno-Tokage",
      "Black Box",
      "Doppelman",
      "Brick Bat",
      "Shadow's Asgard"
    ]
  },
  "rk-moves-kaku": {
    "add": [
      "Kyokubigan: Kirimanjaro",
      "Tekkai: Mushikaku",
      "Kirishigure",
      "Rankyaku Shuriken",
      "Rankyaku Hakurai",
      "Bigan",
      "Rankyaku Amanedachi"
    ]
  },
  "rk-moves-yamato": {
    "add": [
      "Kagamiyama",
      "Himorogiri",
      "Shinsoku: Hakujaku",
      "Namuji Hyoga",
      "Narikabura Arrow",
      "Raimei Hakke"
    ]
  },
  "rk-moves-queen": {
    "add": [
      "Mummy Virus",
      "Ice Oni",
      "Winch Queen",
      "Henry Queen",
      "Sparking Queen",
      "Black Coffee",
      "Brachio Snakeus",
      "Brachio Bomber"
    ]
  },
  "rk-moves-fishman-karate": {
    "add": [
      "Murasame",
      "Hyakumaigawara Seiken",
      "Senmaigawara Seiken",
      "Kachiage Haisoku",
      "Soshark",
      "Yarinami",
      "Uchimizu",
      "Ipponzeoi",
      "Onigawara Seiken",
      "Samegawara Seiken",
      "Gosenmaigawara Seiken",
      "Buraikan",
      "Karakusa Gawara Seiken"
    ]
  },
  "rk-moves-oden-scabbards": {
    "add": [
      "Oden Nitoryu",
      "Zansetsu-Gama",
      "Kappa-ryu",
      "Homura Saki",
      "Kitsunebi-ryu",
      "Togen Shirataki",
      "Togen Totsuka"
    ]
  },
  "rk-moves-revolutionaries": {
    "add": [
      "Tsuppari Pad Ho",
      "Pad Ho",
      "Galaxy Wink",
      "Hell Wink",
      "Death Wink",
      "Ursus Shock",
      "Dragon Breath",
      "Hiken",
      "Ryusoken"
    ]
  },
  "rk-chopper-points": {
    "add": [
      "Baby Geezer",
      "Arm Point",
      "Jumping Point",
      "Walk Point",
      "Horn Point",
      "Guard Point",
      "Brain Point",
      "Heavy Point",
      "Kung Fu Point",
      "Monster Point"
    ]
  },
  "rk-luffy-east-blue-moves": {
    "add": [
      "Gomu Gomu no Scythe",
      "Gomu Gomu no Volcano",
      "Gomu Gomu no Shield",
      "Gomu Gomu no Net",
      "Gomu Gomu no Pinwheel",
      "Gomu Gomu no Bell",
      "Gomu Gomu no Spear",
      "Gomu Gomu no Axe",
      "Gomu Gomu no Balloon",
      "Gomu Gomu no Whip",
      "Gomu Gomu no Bullet",
      "Gomu Gomu no Rocket",
      "Gomu Gomu no Bazooka",
      "Gomu Gomu no Gatling",
      "Gomu Gomu no Pistol"
    ]
  },
  "rk-nami-tempos": {
    "add": [
      "Fog Tempo",
      "Fine Tempo",
      "Cloudy Tempo",
      "Egg Tempo",
      "Cyclone Tempo",
      "Rain Tempo",
      "Thunder Breed Tempo",
      "Thunder Lance Tempo",
      "Tornado Tempo",
      "Zeus Breeze Tempo",
      "Mirage Tempo",
      "Thunderbolt Tempo"
    ]
  },
  "rk-usopp-pop-greens": {
    "add": [
      "Boaty Banana",
      "Bagworm Star",
      "Green Star: Trampolia",
      "Green Star: Humandrake",
      "Green Star: Platanus Shuriken",
      "Green Star: Rafflesia",
      "Green Star: Sargasso",
      "Bamboo Javelin",
      "Green Star: Devil",
      "Skull Exploding Grass",
      "Impact Wolf"
    ]
  },
  "rk-robin-fleur-techniques": {
    "add": [
      "Pierna Fleur",
      "Oreja Fleur",
      "Ojos Fleur",
      "Cien Fleur: Wing",
      "Cuerpo Fleur",
      "Treinta Fleur",
      "Ocho Fleur",
      "Seis Fleur",
      "Dos Fleur",
      "Demonio Fleur",
      "Mil Fleur",
      "Cien Fleur"
    ]
  },
  "rk-great-grade-blades": {
    "add": [
      "Nidai Kitetsu",
      "Ame no Habakiri",
      "Shusui",
      "Enma",
      "Wado Ichimonji"
    ]
  },
  "rk-east-blue-swords": {
    "add": [
      "Kukri",
      "Cat Claws",
      "Kogatana",
      "Shigure",
      "Kiribachi",
      "Yubashiri",
      "Sandai Kitetsu",
      "Yoru",
      "Wado Ichimonji"
    ]
  },
  "rk-devil-fruit-objects": {
    "add": [
      "Alpacacino",
      "Cerberus",
      "Bunbuku",
      "Smiley",
      "Lassoo",
      "Funkfreed"
    ]
  },
  "rk-soldier-dock-channels": {
    "add": [
      "General Franky",
      "Shiro Mokuba I",
      "Kurosai FR-U IV",
      "Brachio Tank V",
      "Shark Submerge III",
      "Mini Merry II"
    ]
  },
  "rk-government-civilian-ships": {
    "add": [
      "Royal Ryugu Gondola",
      "St. Briss",
      "Escargot Ship",
      "Enies Lobby Judicial Ship",
      "Puffing Ice",
      "Ao Chari",
      "Vegaforce-01",
      "Buster Call Warship",
      "Garp's Dog Warship",
      "Rocketman",
      "Puffing Tom",
      "Ark Maxim",
      "Pluton",
      "Noah",
      "Baratie"
    ]
  },
  "rk-big-mom-fleet-ships": {
    "add": [
      "Smoothie's Ship",
      "Daifuku's Lamp Ship",
      "Perospero's Candy Ship",
      "Tartes",
      "Shark Superb",
      "Nostra Castello",
      "Queen Mama Chanter"
    ]
  },
  "rk-east-blue-ships": {
    "add": [
      "Cooking George",
      "Orbit",
      "Garp's Dog Warship",
      "Dreadnaught Sabre",
      "Bezan Black",
      "Big Top",
      "Miss Love Duck",
      "Hitsugibune",
      "Red Force",
      "Baratie",
      "Going Merry"
    ]
  },
  "rk-jaya-skypiea-vessels": {
    "add": [
      "Noland's Explorer Ship",
      "Karasumaru",
      "St. Briss",
      "Utan Sonar",
      "Victory Hunter",
      "Blackbeard's Log Raft",
      "Waver",
      "Ark Maxim",
      "Going Merry"
    ]
  },
  "rk-marine-logia-eaters": {
    "add": [
      "Gasparde",
      "Smoker",
      "Ryokugyu",
      "Kizaru",
      "Aokiji",
      "Akainu"
    ]
  },
  "rk-pirate-mythical-zoans": {
    "add": [
      "Patrick Redfield",
      "Stronger",
      "Catarina Devon",
      "Marco",
      "Kaido",
      "Monkey D. Luffy"
    ]
  },
  "rk-emperor-admiral-logias": {
    "add": [
      "Ryokugyu",
      "Kizaru",
      "Aokiji",
      "Akainu",
      "Marshall D. Teach"
    ]
  },
  "rk-sulong-users-shown": {
    "add": [
      "Giovanni",
      "Concelot",
      "Shishilian",
      "Wanda",
      "Pekoms",
      "Bepo",
      "Nekomamushi",
      "Inuarashi",
      "Carrot"
    ]
  },
  "rk-fishman-karate-practitioners": {
    "add": [
      "Kapoty",
      "Tansui",
      "S-Shark",
      "Nico Robin",
      "Kuroobi",
      "Hody Jones",
      "Hack",
      "Koala",
      "Jinbe"
    ]
  },
  "rk-multi-sword-wielders": {
    "add": [
      "Jigoro",
      "Thatch",
      "Onigumo",
      "Inuarashi",
      "Hyouzou",
      "Helmeppo",
      "Hatchan",
      "Shiki",
      "Killer",
      "Kin'emon",
      "Kaku",
      "Vista",
      "Kozuki Oden",
      "Roronoa Zoro"
    ]
  },
  "rk-blunt-heavy-weapon-users": {
    "add": [
      "Dosun",
      "Kashii",
      "Oimo",
      "Brogy",
      "Morgan",
      "Loki",
      "Sentomaru",
      "Scopper Gaban",
      "Usopp",
      "Alvida",
      "Yamato",
      "Kaido"
    ]
  },
  "rk-snipers-archers": {
    "add": [
      "Rindo",
      "Kikyo",
      "Aphelandra",
      "Braham",
      "Curiel",
      "Vito",
      "Daddy Masterson",
      "Marguerite",
      "Hibari",
      "Izou",
      "Benn Beckman",
      "Van Augur",
      "Yasopp",
      "Usopp"
    ]
  },
  "rk-kick-specialists": {
    "add": [
      "Tamago",
      "Blue Gilly",
      "Chinjao",
      "Sai",
      "Kaku",
      "Kizaru",
      "Bon Clay",
      "Boa Hancock",
      "Zeff",
      "Sanji"
    ]
  },
  "rk-music-combatants": {
    "add": [
      "Tot Musica",
      "Charlotte Praline",
      "Jango",
      "Queen",
      "Uta",
      "Scratchmen Apoo",
      "Brook"
    ]
  },
  "rk-poison-fighters": {
    "add": [
      "Boa Marigold",
      "Saint Jaygarcia Saturn",
      "Hyouzou",
      "Doc Q",
      "Don Krieg",
      "Queen",
      "Crocodile",
      "Vinsmoke Reiju",
      "Caesar Clown",
      "Magellan"
    ]
  },
  "rk-cyborgs-and-androids": {
    "add": [
      "Galaxy",
      "Cosmo",
      "Spacey",
      "Scotch",
      "S-Shark",
      "S-Bear",
      "S-Hawk",
      "S-Snake",
      "York",
      "Pythagoras",
      "Edison",
      "Atlas",
      "Shaka",
      "Lilith",
      "Emet",
      "Queen",
      "Bartholomew Kuma",
      "Franky"
    ]
  },
  "rk-awakened-zoan-users": {
    "add": [
      "Minochihuahua",
      "Minozebra",
      "Minokoala",
      "Minorhinoceros",
      "Minotaurus",
      "Saint Rimoshifu Killingham",
      "Saint Shepherd Ju Peter",
      "Saint Ethanbaron V. Nusjuro",
      "Saint Topman Warcury",
      "Saint Marcus Mars",
      "Saint Jaygarcia Saturn",
      "Kaku",
      "Rob Lucci",
      "Monkey D. Luffy"
    ]
  },
  "rk-wano-six-regions": {
    "add": [
      "Onigashima",
      "Kibi",
      "Hakumai",
      "Ringo",
      "Udon",
      "Kuri",
      "Flower Capital"
    ]
  },
  "rk-west-blue-places": {
    "add": [
      "Toroa",
      "Las Camp",
      "Ilusia Kingdom",
      "Kano Country",
      "Thriller Bark",
      "God Valley",
      "Ohara"
    ]
  },
  "rk-south-blue-places": {
    "add": [
      "Centaurea",
      "Karate Island",
      "Evil Black Drum Kingdom",
      "Briss Kingdom",
      "Torino Kingdom",
      "Baterilla",
      "Sorbet Kingdom"
    ]
  },
  "rk-straw-hat-first-met-places": {
    "add": [
      "Impel Down",
      "Florian Triangle",
      "Thriller Bark",
      "Water 7",
      "Whisky Peak",
      "Drum Island",
      "Baratie",
      "Syrup Village",
      "Orange Town",
      "Shells Town"
    ]
  },
  "rk-totto-land-food-islands": {
    "add": [
      "Noko Island",
      "Papanapple Island",
      "Potato Island",
      "Fudge Island",
      "Pie Island",
      "Liqueur Island",
      "Milk Island",
      "Wheat Island",
      "Jam Island",
      "Candy Island",
      "Cheese Island",
      "Nuts Island",
      "Biscuits Island",
      "Cacao Island"
    ]
  },
  "rk-wano-towns-ports-landmarks": {
    "add": [
      "Rasetsu Town",
      "Mt. Fuji",
      "Mt. Atama",
      "Itachi Port",
      "Habu Port",
      "Tokage Port",
      "Port Mogura",
      "Kuri Beach",
      "Northern Cemetery",
      "Enma Shrine",
      "Oden Castle",
      "Udon Prisoner Mine",
      "Amigasa Village",
      "Bakura Town",
      "Okobore Town",
      "Ebisu Town"
    ]
  },
  "rk-snow-ice-places": {
    "add": [
      "Yukiryu Island",
      "Jewel Ice Sheet",
      "Minion Island",
      "Freezing Hell",
      "Ringo",
      "Karakuri Island",
      "Punk Hazard",
      "Drum Island"
    ]
  },
  "rk-giant-tree-islands": {
    "add": [
      "Upper Yard",
      "Whole Cake Island",
      "Zou",
      "Fish-Man Island",
      "Elbaph",
      "Ohara",
      "Sabaody Archipelago"
    ]
  },
  "rk-famous-trees": {
    "add": [
      "Daft Green",
      "Giant Jack",
      "Yarukiman Mangrove",
      "Whale Tree",
      "Tree of Knowledge",
      "Sunlight Tree Eve",
      "Treasure Tree Adam"
    ]
  },
  "rk-bars-and-restaurants": {
    "add": [
      "Meshi",
      "Rain Dinners",
      "Spiders Cafe",
      "Shakky's Rip-Off Bar",
      "Partys Bar",
      "Baratie"
    ]
  },
  "rk-reverie-monarchs": {
    "add": [
      "Matryosaka",
      "Mororon",
      "Tacos",
      "Ham Burger",
      "Beer VI",
      "Elizabello II",
      "Sterry",
      "Wapol",
      "Dalton",
      "Riku Doldo III",
      "Neptune",
      "Nefertari Cobra"
    ]
  },
  "rk-red-haired-characters": {
    "add": [
      "Figarland Shamrock",
      "Rockstar",
      "Vinsmoke Ichiji",
      "Uta",
      "Kurozumi Kanjuro",
      "Kalgara",
      "Eustass Kid",
      "Shanks"
    ]
  },
  "rk-green-haired-characters": {
    "add": [
      "Gaimon",
      "Kozuki Toki",
      "Makino",
      "Vinsmoke Yonji",
      "Boa Sandersonia",
      "Sugar",
      "Camie",
      "Monet",
      "Bartolomeo",
      "Roronoa Zoro"
    ]
  },
  "rk-white-silver-haired": {
    "add": [
      "Saint Jaygarcia Saturn",
      "Hody Jones",
      "Dr. Vegapunk",
      "Tsuru",
      "Carrot",
      "Inuarashi",
      "Dr. Kureha",
      "Nico Olvia",
      "Sengoku",
      "King",
      "Yamato",
      "Smoker",
      "Monkey D. Garp",
      "Monkey D. Luffy",
      "Silvers Rayleigh"
    ]
  },
  "rk-rare-lineages": {
    "add": [
      "Clapp",
      "Big Pan",
      "S-Shark",
      "S-Bear",
      "S-Snake",
      "S-Hawk",
      "Charlotte Pudding",
      "Bartholomew Kuma",
      "King"
    ]
  },
  "rk-longarm-longleg-snakeneck": {
    "add": [
      "Sancrin",
      "Charlotte Joscarpone",
      "Charlotte Mascarpone",
      "Charlotte Cinnamon",
      "Charlotte Citron",
      "Charlotte Amande",
      "Blue Gilly",
      "Tamago",
      "Ideo",
      "Charlotte Smoothie",
      "Scratchmen Apoo"
    ]
  },
  "rk-merfolk-characters": {
    "add": [
      "Seira",
      "Mero",
      "Hiramera",
      "Ishilly",
      "Hyouzou",
      "Charlotte Praline",
      "Den",
      "Aladdin",
      "Manboshi",
      "Ryuboshi",
      "Fukaboshi",
      "Shyarly",
      "Kokoro",
      "Camie",
      "Otohime",
      "Neptune",
      "Shirahoshi"
    ]
  },
  "rk-shark-fishmen-merfolk": {
    "add": [
      "Daruma",
      "Dosun",
      "S-Shark",
      "Charlotte Praline",
      "Shyarly",
      "Hody Jones",
      "Arlong",
      "Jinbe"
    ]
  },
  "rk-octopus-squid-fishmen": {
    "add": [
      "Octopako",
      "Karma",
      "Ikaros Much",
      "Hyouzou",
      "Hatchan"
    ]
  },
  "rk-east-blue-five-straw-hats": {
    "add": [
      "Sanji",
      "Usopp",
      "Nami",
      "Roronoa Zoro",
      "Monkey D. Luffy"
    ]
  },
  "rk-grand-line-recruited-straw-hats": {
    "add": [
      "Jinbe",
      "Brook",
      "Franky",
      "Nico Robin",
      "Tony Tony Chopper"
    ]
  },
  "rk-fruitless-straw-hats": {
    "add": [
      "Jinbe",
      "Franky",
      "Sanji",
      "Usopp",
      "Nami",
      "Roronoa Zoro"
    ]
  },
  "rk-straw-hats-under-1b": {
    "add": [
      "Tony Tony Chopper",
      "Nami",
      "Brook",
      "Franky",
      "Usopp",
      "Nico Robin"
    ]
  },
  "rk-straw-hats-born-outside-east-blue": {
    "add": [
      "Jinbe",
      "Brook",
      "Franky",
      "Nico Robin",
      "Tony Tony Chopper",
      "Sanji"
    ]
  },
  "rk-bounty-500m-to-1b": {
    "add": [
      "Little Oars Jr.",
      "Charlotte Snack",
      "Izou",
      "Chinjao",
      "Who's-Who",
      "Charlotte Perospero",
      "Charlotte Smoothie",
      "Charlotte Cracker",
      "Portgas D. Ace",
      "Sabo",
      "Usopp",
      "Nico Robin"
    ]
  },
  "rk-bounty-1b-to-2b": {
    "add": [
      "Jack",
      "Sanji",
      "Charlotte Katakuri",
      "Jinbe",
      "Roronoa Zoro",
      "Queen",
      "King",
      "Marco",
      "Brogy",
      "Dorry",
      "Boa Hancock",
      "Crocodile"
    ]
  },
  "rk-warlords-over-1b": {
    "add": [
      "Jinbe",
      "Boa Hancock",
      "Crocodile",
      "Trafalgar Law",
      "Buggy",
      "Dracule Mihawk",
      "Marshall D. Teach"
    ]
  },
  "rk-cross-guild-bounty-marines": {
    "add": [
      "T-Bone",
      "Ryokugyu",
      "Fujitora",
      "Kizaru",
      "Koby",
      "Monkey D. Garp",
      "Akainu"
    ]
  },
  "rk-emperor-epithets": {
    "add": [
      "Star Clown",
      "Marshall D. Teach",
      "Big Mom",
      "King of the Beasts",
      "Whitebeard",
      "Red-Haired",
      "Straw Hat"
    ]
  },
  "rk-admiral-codenames": {
    "add": [
      "Chaton",
      "Momousagi",
      "Ryokugyu",
      "Fujitora",
      "Kizaru",
      "Aokiji",
      "Akainu"
    ]
  },
  "rk-supernova-epithets": {
    "add": [
      "Mad Monk",
      "Gang",
      "Roar of the Sea",
      "Red Flag",
      "Magician",
      "Big Eater",
      "Massacre Soldier",
      "Captain",
      "Surgeon of Death",
      "Pirate Hunter",
      "Straw Hat"
    ]
  },
  "rk-vegapunk-satellite-desires": {
    "add": [
      "Greed",
      "Wrath",
      "Wisdom",
      "Thinking",
      "Evil",
      "Good"
    ]
  },
  "rk-gorosei-warrior-god-titles": {
    "add": [
      "Agriculture",
      "Finance",
      "Justice",
      "Environment",
      "Science and Defense"
    ]
  },
  "rk-cover-serial-leads": {
    "add": [
      "Vinsmoke Yonji",
      "Vinsmoke Niji",
      "Vinsmoke Ichiji",
      "Vinsmoke Reiju",
      "Vinsmoke Judge",
      "Caesar Clown",
      "Capone Bege",
      "Orlumbus",
      "Hajrudin",
      "Leo",
      "Ideo",
      "Sai",
      "Cavendish",
      "Bartolomeo",
      "Yamato",
      "Jinbe",
      "Caribou",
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
  "rk-ohara-natives": {
    "add": [
      "Hocha",
      "Busshiri",
      "Zadie",
      "Rint",
      "Roji",
      "Oran",
      "Professor Clover",
      "Nico Olvia",
      "Nico Robin"
    ]
  },
  "rk-petrified-by-mero-mero": {
    "add": [
      "Yamakaji",
      "Aphelandra",
      "Sweet Pea",
      "Marguerite",
      "York",
      "Lilith",
      "Vasco Shot",
      "Catarina Devon",
      "Franky",
      "Usopp"
    ]
  },
  "rk-frozen-by-aokiji": {
    "add": [
      "Sanji",
      "Roronoa Zoro",
      "Hibari",
      "Buggy",
      "Whitebeard",
      "Charlotte Cracker",
      "Jozu",
      "Donquixote Doflamingo",
      "Jaguar D. Saul",
      "Monkey D. Garp",
      "Nico Robin",
      "Monkey D. Luffy"
    ]
  },
  "rk-poisoned-survivors": {
    "add": [
      "Stronger",
      "Laffitte",
      "Doc Q",
      "Van Augur",
      "Jesus Burgess",
      "Tama",
      "Gin",
      "Marshall D. Teach",
      "Trafalgar Law",
      "Monkey D. Luffy"
    ]
  },
  "rk-sent-flying-by-kuma": {
    "add": [
      "Bartholomew Kuma",
      "Perona",
      "Brook",
      "Franky",
      "Nico Robin",
      "Tony Tony Chopper",
      "Sanji",
      "Usopp",
      "Nami",
      "Roronoa Zoro",
      "Monkey D. Luffy"
    ]
  },
  "rk-operated-on-by-law": {
    "add": [
      "Brownbeard",
      "Trebol",
      "Basil Hawkins",
      "Monet",
      "Vergo",
      "Kin'emon",
      "Caesar Clown",
      "Franky",
      "Tony Tony Chopper",
      "Nami",
      "Sanji",
      "Tashigi",
      "Smoker",
      "Trafalgar Law",
      "Monkey D. Luffy"
    ]
  },
  "rk-shipbuilders-legendary-ships": {
    "add": [
      "Tilestone",
      "Peepley Lulu",
      "Paulie",
      "Merry",
      "Tom",
      "Iceburg",
      "Franky"
    ]
  },
  "rk-met-laboon": {
    "add": [
      "Yorki",
      "Mr. 9",
      "Nefertari Vivi",
      "Sanji",
      "Usopp",
      "Nami",
      "Roronoa Zoro",
      "Monkey D. Luffy",
      "Crocus",
      "Brook"
    ]
  },
  "rk-rode-sea-train-enies": {
    "add": [
      "Corgi",
      "Jerry",
      "Nero",
      "Wanze",
      "T-Bone",
      "Yokozuna",
      "Tilestone",
      "Peepley Lulu",
      "Kiwi",
      "Mozu",
      "Zambai",
      "Gonbe",
      "Chimney",
      "Kokoro",
      "Paulie",
      "Blueno",
      "Kalifa",
      "Kaku",
      "Rob Lucci",
      "Franky",
      "Nico Robin",
      "Tony Tony Chopper",
      "Sanji",
      "Usopp",
      "Nami",
      "Roronoa Zoro",
      "Monkey D. Luffy"
    ]
  },
  "rk-knows-luffy-secret-dream": {
    "add": [
      "Silvers Rayleigh",
      "Yamato",
      "Shanks",
      "Sabo",
      "Portgas D. Ace",
      "Jinbe",
      "Brook",
      "Franky",
      "Nico Robin",
      "Tony Tony Chopper",
      "Sanji",
      "Usopp",
      "Nami",
      "Roronoa Zoro"
    ]
  },
  "rk-worst-gen-at-onigashima": {
    "add": [
      "X Drake",
      "Basil Hawkins",
      "Scratchmen Apoo",
      "Killer",
      "Eustass Kid",
      "Trafalgar Law",
      "Roronoa Zoro",
      "Monkey D. Luffy"
    ]
  },
  "rk-arcs-law-appears": {
    "add": [
      "Post-War Arc",
      "Egghead Arc",
      "Zou Arc",
      "Marineford Arc",
      "Sabaody Archipelago Arc",
      "Punk Hazard Arc",
      "Wano Country Arc",
      "Dressrosa Arc"
    ]
  },
  "rk-charlotte-fruit-users": {
    "add": [
      "Charlotte Newshi",
      "Charlotte Opera",
      "Charlotte Galette",
      "Charlotte Mont-d'Or",
      "Charlotte Daifuku",
      "Charlotte Oven",
      "Charlotte Brulee",
      "Charlotte Pudding",
      "Charlotte Perospero",
      "Charlotte Cracker",
      "Charlotte Smoothie",
      "Charlotte Katakuri"
    ]
  },
  "rk-stampede-final-coalition": {
    "add": [
      "Usopp",
      "Crocodile",
      "Rob Lucci",
      "Buggy",
      "Smoker",
      "Boa Hancock",
      "Trafalgar Law",
      "Sabo",
      "Monkey D. Luffy"
    ]
  },
  "rk-film-gold-characters": {
    "add": [
      "Rikka",
      "Raise Max",
      "Tanaka",
      "Dice",
      "Baccarat",
      "Carina",
      "Akainu",
      "Spandam",
      "Koala",
      "Rob Lucci",
      "Sabo",
      "Gild Tesoro"
    ]
  },
  "rk-cipher-pol-fruit-users": {
    "add": [
      "Who's-Who",
      "Stussy",
      "Kalifa",
      "Blueno",
      "Jabra",
      "Kaku",
      "Rob Lucci"
    ]
  },
  "rk-revolutionary-fruit-users": {
    "add": [
      "Inazuma",
      "Belo Betty",
      "Morley",
      "Karasu",
      "Emporio Ivankov",
      "Bartholomew Kuma",
      "Sabo"
    ]
  },
  "rk-arcs-buggy-appears": {
    "add": [
      "Zou Arc",
      "Jaya Arc",
      "Post-War Arc",
      "Egghead Arc",
      "Wano Country Arc",
      "Loguetown Arc",
      "Impel Down Arc",
      "Marineford Arc",
      "Orange Town Arc"
    ]
  },
  "rk-scabbards-stayed-behind": {
    "add": [
      "Shinobu",
      "Izou",
      "Nekomamushi",
      "Inuarashi",
      "Ashura Doji",
      "Kawamatsu",
      "Denjiro"
    ]
  },
  "rk-moby-dick-and-oro-jackson": {
    "add": [
      "Kozuki Hiyori",
      "Kozuki Momonosuke",
      "Kozuki Toki",
      "Nekomamushi",
      "Inuarashi",
      "Kozuki Oden"
    ]
  },
  "rk-female-marine-high-officers": {
    "add": [
      "Kujaku",
      "Bluegrass",
      "Doll",
      "Gion",
      "Hina",
      "Tsuru"
    ]
  },
  "rk-died-by-execution": {
    "add": [
      "Donquixote Mjosgard",
      "Tom",
      "Shimotsuki Yasuie",
      "Kozuki Oden",
      "Portgas D. Ace",
      "Gol D. Roger"
    ]
  },
  "rk-wano-factions": {
    "add": [
      "Yakuza of Wano",
      "Kyoshiro Family",
      "Mimawarigumi",
      "Oniwabanshu",
      "Kurozumi Family",
      "Shimotsuki Family",
      "Kozuki Family",
      "Nine Red Scabbards"
    ]
  },
  "rk-alabasta-factions": {
    "add": [
      "Unluckies",
      "Billions",
      "Millions",
      "Frontier Agents",
      "Officer Agents",
      "Tsumegeri Guard",
      "Kung-Fu Dugongs",
      "Super Spot-Billed Duck Troops",
      "Rebel Army",
      "Alabasta Royal Guard",
      "Baroque Works"
    ]
  },
  "rk-sky-jaya-factions": {
    "add": [
      "Shoujou Pirates",
      "Masira Pirates",
      "Saruyama Alliance",
      "Bellamy Pirates",
      "White Berets",
      "God's Army",
      "Shandia"
    ]
  },
  "rk-cipher-pol-units": {
    "add": [
      "CP5",
      "CP6",
      "CP7",
      "CP8",
      "CP9",
      "CP0"
    ]
  },
  "rk-dressrosa-allied-crews": {
    "add": [
      "Chinjao Family",
      "Riku Royal Army",
      "Yonta Maria Grand Fleet",
      "Ideo Pirates",
      "New Giant Warrior Pirates",
      "Tontatta Pirates",
      "Happo Navy",
      "Beautiful Pirates",
      "Barto Club"
    ]
  },
  "rk-fishman-crews": {
    "add": [
      "Macro Pirates",
      "Ryugu Royal Army",
      "Flying Pirates",
      "New Fish-Man Pirates",
      "Arlong Pirates",
      "Sun Pirates"
    ]
  },
  "rk-onigashima-alliance-fighter": {
    "add": [
      "Ikkaku",
      "Komachiyo",
      "Tama",
      "Wire",
      "Heat",
      "Penguin",
      "Shachi",
      "Bepo",
      "Wanda",
      "Carrot",
      "Hyogoro",
      "Izou",
      "Shinobu",
      "Kozuki Momonosuke",
      "Nekomamushi",
      "Inuarashi",
      "Ashura Doji",
      "Denjiro",
      "Kawamatsu",
      "Raizo",
      "Kikunojo",
      "Kin'emon",
      "Marco",
      "Yamato",
      "Killer",
      "Eustass Kid",
      "Trafalgar Law",
      "Jinbe",
      "Brook",
      "Franky",
      "Nico Robin",
      "Tony Tony Chopper",
      "Sanji",
      "Usopp",
      "Nami",
      "Roronoa Zoro",
      "Monkey D. Luffy"
    ]
  },
  "rk-whitebeard-ace-burial": {
    "add": [
      "Vista",
      "Jozu",
      "Yasopp",
      "Lucky Roux",
      "Benn Beckman",
      "Marco",
      "Shanks"
    ]
  },
  "rk-fought-gol-d-roger": {
    "add": [
      "Sengoku",
      "Big Mom",
      "Kaido",
      "Rocks D. Xebec",
      "Shiki",
      "Kozuki Oden",
      "Monkey D. Garp",
      "Whitebeard"
    ]
  },
  "rk-born-raised-east-blue": {
    "add": [
      "Rika",
      "Koushirou",
      "Merry",
      "Tamanegi",
      "Piiman",
      "Ninjin",
      "Higuma",
      "Woop Slap",
      "Curly Dadan",
      "Gin",
      "Don Krieg",
      "Jango",
      "Kuro",
      "Morgan",
      "Alvida",
      "Yasopp",
      "Zeff",
      "Yosaku",
      "Johnny",
      "Kuina",
      "Genzo",
      "Bell-mere",
      "Nojiko",
      "Kaya",
      "Makino",
      "Helmeppo",
      "Koby",
      "Monkey D. Dragon",
      "Monkey D. Garp",
      "Sabo",
      "Portgas D. Ace",
      "Sanji",
      "Usopp",
      "Nami",
      "Roronoa Zoro",
      "Monkey D. Luffy"
    ]
  },
  "rk-canine-characters": {
    "add": [
      "Chaka",
      "Cerberus",
      "Yamato",
      "Jabra",
      "Lassoo",
      "Wanda",
      "Inuarashi",
      "Chouchou"
    ]
  },
  "rk-feline-characters": {
    "add": [
      "Buchi",
      "Sham",
      "Holdem",
      "Shishilian",
      "Who's-Who",
      "Pekoms",
      "Pedro",
      "Rob Lucci",
      "Nekomamushi"
    ]
  },
  "rk-bar-restaurant-owners": {
    "add": [
      "Gild Tesoro",
      "Ririka",
      "Miss Doublefinger",
      "Crocodile",
      "Zeff",
      "Shakuyaku",
      "Makino"
    ]
  },
  "rk-orochi-forces": {
    "add": [
      "Denjiro",
      "Fukurokuju",
      "Kurozumi Semimaru",
      "Kurozumi Higurashi",
      "Kurozumi Kanjuro",
      "Kurozumi Orochi"
    ]
  },
  "rk-sailed-with-luffy-east-blue": {
    "add": [
      "Yosaku",
      "Johnny",
      "Koby",
      "Sanji",
      "Usopp",
      "Nami",
      "Roronoa Zoro"
    ]
  },
  "rk-fought-hody-jones": {
    "add": [
      "Manboshi",
      "Ryuboshi",
      "Fukaboshi",
      "Jinbe",
      "Nico Robin",
      "Tony Tony Chopper",
      "Brook",
      "Franky",
      "Nami",
      "Usopp",
      "Sanji",
      "Roronoa Zoro",
      "Monkey D. Luffy"
    ]
  },
  "rk-scar-over-eye": {
    "add": [
      "Fujitora",
      "Monkey D. Garp",
      "Sabo",
      "Shanks",
      "Roronoa Zoro"
    ]
  },
  "rk-merry-viking-funeral": {
    "add": [
      "Franky",
      "Nico Robin",
      "Tony Tony Chopper",
      "Sanji",
      "Usopp",
      "Nami",
      "Roronoa Zoro",
      "Monkey D. Luffy"
    ]
  },
  "rk-met-shanks-in-foosha": {
    "add": [
      "Yasopp",
      "Lucky Roux",
      "Benn Beckman",
      "Uta",
      "Higuma",
      "Woop Slap",
      "Makino",
      "Monkey D. Luffy"
    ]
  },
  "rk-knows-imu": {
    "add": [
      "Figarland Shamrock",
      "Kong",
      "Sabo",
      "Nefertari Cobra",
      "Saint Figarland Garling",
      "Saint Shepherd Ju Peter",
      "Saint Ethanbaron V. Nusjuro",
      "Saint Topman Warcury",
      "Saint Marcus Mars",
      "Saint Jaygarcia Saturn"
    ]
  },
  "rk-spouse-or-partner": {
    "add": [
      "Ginny",
      "Bartholomew Kuma",
      "Pound",
      "Big Mom",
      "Estrid",
      "Harald",
      "Scarlet",
      "Kyros",
      "Banchina",
      "Yasopp",
      "Nefertari Titi",
      "Nefertari Cobra",
      "Vinsmoke Sora",
      "Vinsmoke Judge",
      "Otohime",
      "Neptune",
      "Portgas D. Rouge",
      "Gol D. Roger",
      "Kozuki Toki",
      "Kozuki Oden"
    ]
  },
  "rk-grandparent-or-grandchild": {
    "add": [
      "Kozuki Hiyori",
      "Kozuki Momonosuke",
      "Kozuki Sukiyaki",
      "Rebecca",
      "Riku Doldo III",
      "Chimney",
      "Kokoro",
      "Monkey D. Luffy",
      "Monkey D. Garp"
    ]
  },
  "rk-raised-by-non-parents": {
    "add": [
      "Dellinger",
      "Buffalo",
      "Baby 5",
      "Tama",
      "Uta",
      "Shanks",
      "Trafalgar Law",
      "Iceburg",
      "Franky",
      "Nico Robin",
      "Tony Tony Chopper",
      "Nojiko",
      "Nami",
      "Sabo",
      "Portgas D. Ace",
      "Monkey D. Luffy"
    ]
  },
  "rk-explosives-fighters": {
    "add": [
      "Zephyr",
      "Baby 5",
      "Don Krieg",
      "Buggy",
      "Mr. 5",
      "Franky",
      "Usopp"
    ]
  },
  "rk-beam-laser-fighters": {
    "add": [
      "S-Shark",
      "S-Snake",
      "S-Hawk",
      "S-Bear",
      "Queen",
      "Bartholomew Kuma",
      "Franky",
      "Kizaru"
    ]
  },
  "rk-conqueror-without-fruit": {
    "add": [
      "Figarland Shamrock",
      "Sanji",
      "Chinjao",
      "Kozuki Oden",
      "Gol D. Roger",
      "Silvers Rayleigh",
      "Monkey D. Garp",
      "Roronoa Zoro",
      "Shanks"
    ]
  },
  "rk-fruit-user-with-conqueror": {
    "add": [
      "Yamato",
      "Trafalgar Law",
      "Eustass Kid",
      "Charlotte Katakuri",
      "Boa Hancock",
      "Donquixote Doflamingo",
      "Big Mom",
      "Kaido",
      "Whitebeard",
      "Monkey D. Luffy"
    ]
  },
  "rk-defeated-luffy": {
    "add": [
      "Monkey D. Garp",
      "Smoker",
      "Bartholomew Kuma",
      "Akainu",
      "Magellan",
      "Aokiji",
      "Kaido",
      "Crocodile"
    ]
  },
  "rk-defeated-zoro": {
    "add": [
      "Kaido",
      "Kizaru",
      "Bartholomew Kuma",
      "Kuina",
      "Dracule Mihawk"
    ]
  },
  "rk-saved-luffys-life": {
    "add": [
      "Mansherry",
      "Koby",
      "Sabo",
      "Marco",
      "Crocodile",
      "Nico Robin",
      "Tony Tony Chopper",
      "Roronoa Zoro",
      "Boa Hancock",
      "Bon Clay",
      "Emporio Ivankov",
      "Trafalgar Law",
      "Jinbe",
      "Portgas D. Ace",
      "Shanks"
    ]
  },
  "rk-captured-a-straw-hat": {
    "add": [
      "Shiki",
      "Gild Tesoro",
      "Vinsmoke Judge",
      "Caesar Clown",
      "Foxy",
      "Arlong",
      "Kaido",
      "Crocodile",
      "Spandam",
      "Rob Lucci"
    ]
  },
  "rk-heavy-drinkers": {
    "add": [
      "Gol D. Roger",
      "Vasco Shot",
      "Dr. Kureha",
      "Nami",
      "Whitebeard",
      "Kaido",
      "Shanks",
      "Roronoa Zoro"
    ]
  },
  "rk-big-eaters": {
    "add": [
      "Monkey D. Garp",
      "Wapol",
      "Lucky Roux",
      "Big Mom",
      "Jewelry Bonney",
      "Monkey D. Luffy"
    ]
  },
  "rk-sunny-guests": {
    "add": [
      "Jewelry Bonney",
      "Pappag",
      "Camie",
      "Pedro",
      "Carrot",
      "Caesar Clown",
      "Kurozumi Kanjuro",
      "Kozuki Momonosuke",
      "Kin'emon",
      "Trafalgar Law"
    ]
  },
  "rk-been-to-elbaph": {
    "add": [
      "Colon",
      "Ripley",
      "Ida",
      "Estrid",
      "Yasopp",
      "Lucky Roux",
      "Benn Beckman",
      "Saint Rimoshifu Killingham",
      "Saint Shepherd Sommers",
      "Gunko",
      "Figarland Shamrock",
      "Mother Carmel",
      "Big Mom",
      "Scopper Gaban",
      "Jaguar D. Saul",
      "Road",
      "Stansen",
      "Goldberg",
      "Gerd",
      "Kashii",
      "Oimo",
      "Brogy",
      "Dorry",
      "Hajrudin",
      "Jorl",
      "Jarul",
      "Harald",
      "Loki",
      "Shanks",
      "Jinbe",
      "Brook",
      "Franky",
      "Nico Robin",
      "Tony Tony Chopper",
      "Sanji",
      "Usopp",
      "Nami",
      "Roronoa Zoro",
      "Monkey D. Luffy"
    ]
  },
  "rk-been-to-green-bit": {
    "add": [
      "Bian",
      "Kabu",
      "Wicca",
      "Gancho",
      "Mansherry",
      "Leo",
      "Usopp",
      "Nico Robin",
      "Fujitora",
      "Donquixote Doflamingo",
      "Trafalgar Law"
    ]
  },
  "rk-teachers-and-instructors": {
    "add": [
      "Hyogoro",
      "Mother Carmel",
      "Professor Clover",
      "Silvers Rayleigh",
      "Monkey D. Garp",
      "Zephyr",
      "Koushirou"
    ]
  },
  "rk-explorers-treasure-hunters": {
    "add": [
      "Gaimon",
      "Buggy",
      "Shoujou",
      "Masira",
      "Mont Blanc Cricket",
      "Mont Blanc Noland"
    ]
  },
  "rk-female-with-bounty": {
    "add": [
      "Nico Olvia",
      "Boa Marigold",
      "Boa Sandersonia",
      "Whitey Bay",
      "Catarina Devon",
      "Charlotte Smoothie",
      "Ulti",
      "Black Maria",
      "Alvida",
      "Jewelry Bonney",
      "Big Mom",
      "Boa Hancock",
      "Nico Robin",
      "Nami"
    ]
  },
  "rk-beast-pirate-transformers": {
    "add": [
      "Daifugo",
      "Babanuki",
      "Sheepshead",
      "Speed",
      "Holdem",
      "X Drake",
      "Page One",
      "Ulti",
      "Sasaki",
      "Black Maria",
      "Who's-Who",
      "Jack",
      "Queen",
      "King",
      "Kaido"
    ]
  },
  "rk-armored-fighters": {
    "add": [
      "Sanji",
      "Vinsmoke Reiju",
      "Vinsmoke Yonji",
      "Vinsmoke Niji",
      "Vinsmoke Ichiji",
      "Pica",
      "Kyros",
      "Charlotte Cracker",
      "Don Krieg"
    ]
  },
  "rk-fought-five-elders": {
    "add": [
      "Brogy",
      "Dorry",
      "Jewelry Bonney",
      "Bartholomew Kuma",
      "Sanji",
      "Roronoa Zoro",
      "Monkey D. Luffy"
    ]
  },
  "rk-defeated-emperor-or-admiral": {
    "add": [
      "Akainu",
      "Marshall D. Teach",
      "Eustass Kid",
      "Trafalgar Law",
      "Monkey D. Luffy"
    ]
  },
  "rk-marineford-government-side": {
    "add": [
      "Hina",
      "John Giant",
      "Tokikake",
      "Gion",
      "Lacroix",
      "Comil",
      "Dalmatian",
      "Bastille",
      "Yamakaji",
      "Strawberry",
      "Doberman",
      "Onigumo",
      "Momonga",
      "Sentomaru",
      "Bartholomew Kuma",
      "Gecko Moria",
      "Donquixote Doflamingo",
      "Boa Hancock",
      "Dracule Mihawk",
      "Helmeppo",
      "Koby",
      "Tashigi",
      "Smoker",
      "Tsuru",
      "Aokiji",
      "Kizaru",
      "Akainu",
      "Monkey D. Garp",
      "Sengoku"
    ]
  },
  "rk-marineford-whitebeard-side": {
    "add": [
      "Whitey Bay",
      "Fossa",
      "Speed Jiru",
      "Kingdew",
      "Curiel",
      "Blenheim",
      "Namur",
      "Rakuyo",
      "Blamenco",
      "Haruta",
      "Atmos",
      "Little Oars Jr.",
      "Squard",
      "Izou",
      "Galdino",
      "Daz Bonez",
      "Inazuma",
      "Buggy",
      "Crocodile",
      "Emporio Ivankov",
      "Vista",
      "Jozu",
      "Jinbe",
      "Monkey D. Luffy",
      "Marco",
      "Whitebeard"
    ]
  },
  "rk-energy-steroid-rumble-ball": {
    "add": [
      "Hyouzou",
      "Ikaros Much",
      "Daruma",
      "Zeo",
      "Dosun",
      "Hody Jones",
      "Tony Tony Chopper"
    ]
  },
  "rk-anime-filler-debuts": {
    "add": [
      "Henzo",
      "Mobambi",
      "Lina",
      "Hotori",
      "Kotori",
      "Jonathan",
      "Kamaitachi Eric",
      "Nelson Royale",
      "Bokuden",
      "Apis",
      "Bluejam"
    ]
  },
  "rk-film-red-characters": {
    "add": [
      "Bartolomeo",
      "Fujitora",
      "Kizaru",
      "Helmeppo",
      "Koby",
      "Bepo",
      "Trafalgar Law",
      "Howling Gab",
      "Hongo",
      "Building Snake",
      "Monster",
      "Bonk Punch",
      "Limejuice",
      "Yasopp",
      "Lucky Roux",
      "Benn Beckman",
      "Gordon",
      "Shanks",
      "Uta"
    ]
  },
  "rk-rode-zunesha": {
    "add": [
      "Pekoms",
      "Penguin",
      "Shachi",
      "Kozuki Momonosuke",
      "Raizo",
      "Kurozumi Kanjuro",
      "Kin'emon",
      "Franky",
      "Nico Robin",
      "Usopp",
      "Roronoa Zoro",
      "Brook",
      "Tony Tony Chopper",
      "Nami",
      "Sanji",
      "Monkey D. Luffy",
      "Bepo",
      "Pedro",
      "Wanda",
      "Carrot",
      "Nekomamushi",
      "Inuarashi"
    ]
  },
  "rk-whole-cake-escape": {
    "add": [
      "Wadatsumi",
      "Aladdin",
      "Vinsmoke Yonji",
      "Vinsmoke Niji",
      "Vinsmoke Ichiji",
      "Vinsmoke Judge",
      "Vinsmoke Reiju",
      "Gotti",
      "Vito",
      "Charlotte Chiffon",
      "Capone Bege",
      "Pedro",
      "Jinbe",
      "Carrot",
      "Brook",
      "Tony Tony Chopper",
      "Nami",
      "Sanji",
      "Monkey D. Luffy"
    ]
  },
  "rk-kidnapped-or-held-hostage": {
    "add": [
      "Mansherry",
      "Tama",
      "Sanji",
      "Neptune",
      "Nefertari Cobra",
      "Nefertari Vivi",
      "Kozuki Momonosuke",
      "Camie",
      "Nico Robin"
    ]
  },
  "rk-dressrosa-birdcage-fighters": {
    "add": [
      "Koala",
      "Bellamy",
      "Kin'emon",
      "Orlumbus",
      "Ideo",
      "Elizabello II",
      "Leo",
      "Sai",
      "Hajrudin",
      "Cavendish",
      "Bartolomeo",
      "Viola",
      "Rebecca",
      "Kyros",
      "Sabo",
      "Nico Robin",
      "Franky",
      "Usopp",
      "Roronoa Zoro",
      "Trafalgar Law",
      "Monkey D. Luffy"
    ]
  },
  "rk-sailed-solo": {
    "add": [
      "Gaimon",
      "Jinbe",
      "Portgas D. Ace",
      "Brook",
      "Dracule Mihawk",
      "Monkey D. Luffy"
    ]
  },
  "rk-water-manipulators": {
    "add": [
      "Nami",
      "Hack",
      "Koala",
      "Marshall D. Teach",
      "Whitebeard",
      "Jinbe"
    ]
  },
  "rk-weather-controllers": {
    "add": [
      "Enel",
      "Haredas",
      "Zeus",
      "Big Mom",
      "Nami"
    ]
  },
  "rk-teleporters-and-portals": {
    "add": [
      "Kozuki Toki",
      "Charlotte Brulee",
      "Blueno",
      "Bartholomew Kuma",
      "Trafalgar Law"
    ]
  },
  "rk-grows-giant": {
    "add": [
      "Kozuki Momonosuke",
      "Kaido",
      "Capone Bege",
      "Pica",
      "Sanjuan Wolf",
      "Gecko Moria",
      "Tony Tony Chopper",
      "Monkey D. Luffy"
    ]
  },
  "rk-bird-names": {
    "add": [
      "Kotori",
      "Kiwi",
      "Kozuki Toki",
      "Basil Hawkins",
      "Dracule Mihawk",
      "Karasu",
      "Fukurou",
      "Hibari",
      "Kujaku",
      "Tsuru",
      "Nico Robin"
    ]
  },
  "rk-japanese-animal-names": {
    "add": [
      "Hihimaru",
      "Kumashi",
      "Kumadori",
      "Nekomamushi",
      "Inuarashi",
      "Ryokugyu",
      "Fujitora",
      "Aokiji",
      "Kizaru",
      "Akainu",
      "Bartholomew Kuma"
    ]
  },
  "rk-gem-metal-names": {
    "add": [
      "Ginrummy",
      "Gild Tesoro",
      "Kin'emon",
      "Gin",
      "Silvers Rayleigh",
      "Pearl",
      "Diamante",
      "Jewelry Bonney"
    ]
  },
  "rk-defeated-by-usopp": {
    "add": [
      "Satori",
      "Miss Merry Christmas",
      "Mr. 4",
      "Chew",
      "Sugar",
      "Perona"
    ]
  },
  "rk-fishman-merfolk-allies": {
    "add": [
      "Hack",
      "Shyarly",
      "Aladdin",
      "Den",
      "Otohime",
      "Neptune",
      "Manboshi",
      "Ryuboshi",
      "Fukaboshi",
      "Shirahoshi",
      "Camie",
      "Hatchan",
      "Jinbe"
    ]
  },
  "rk-revolutionaries-with-luffy": {
    "add": [
      "Hack",
      "Inazuma",
      "Koala",
      "Emporio Ivankov",
      "Sabo"
    ]
  },
  "rk-supernova-allies": {
    "add": [
      "Capone Bege",
      "Jewelry Bonney",
      "Killer",
      "Roronoa Zoro",
      "Eustass Kid",
      "Trafalgar Law"
    ]
  },
  "rk-warlord-allies": {
    "add": [
      "Bartholomew Kuma",
      "Buggy",
      "Crocodile",
      "Trafalgar Law",
      "Boa Hancock",
      "Jinbe"
    ]
  },
  "rk-marines-who-helped": {
    "add": [
      "Jaguar D. Saul",
      "Sentomaru",
      "Aokiji",
      "Fujitora",
      "Monkey D. Garp",
      "Tashigi",
      "Smoker",
      "Helmeppo",
      "Koby"
    ]
  },
  "rk-spies-and-double-agents": {
    "add": [
      "Kuro",
      "Nico Robin",
      "Stussy",
      "Monet",
      "Vergo",
      "Donquixote Rosinante",
      "Kurozumi Kanjuro",
      "X Drake",
      "Igaram",
      "Nefertari Vivi",
      "Blueno",
      "Kalifa",
      "Kaku",
      "Rob Lucci"
    ]
  },
  "rk-over-one-hundred": {
    "add": [
      "Emet",
      "Kozuki Toki",
      "Zunesha",
      "Imu",
      "Dr. Kureha"
    ]
  },
  "rk-sabaody-residents": {
    "add": [
      "Disco",
      "Duval",
      "Pappag",
      "Camie",
      "Hatchan",
      "Silvers Rayleigh",
      "Shakuyaku"
    ]
  },
  "rk-famous-duos": {
    "add": [
      "Jorul",
      "Jarul",
      "Hotori",
      "Kotori",
      "Jeet",
      "Abdullah",
      "Scotch",
      "Rock",
      "Bobby Funk",
      "Kelly Funk",
      "Gomorrah",
      "Sodom",
      "Kiwi",
      "Mozu",
      "Nekomamushi",
      "Inuarashi",
      "Miss Valentine",
      "Mr. 5",
      "Buchi",
      "Sham",
      "Kuromarimo",
      "Chess",
      "Brogy",
      "Dorry",
      "Helmeppo",
      "Koby",
      "Yosaku",
      "Johnny"
    ]
  },
  "rk-famous-trios": {
    "add": [
      "Magra",
      "Dogra",
      "Curly Dadan",
      "Shoujou",
      "Masira",
      "Mont Blanc Cricket",
      "Tamanegi",
      "Piiman",
      "Ninjin",
      "Sabo",
      "Portgas D. Ace",
      "Sanji",
      "Roronoa Zoro",
      "Monkey D. Luffy"
    ]
  },
  "rk-sibling-groups": {
    "add": [
      "Monkey D. Luffy",
      "Sabo",
      "Portgas D. Ace",
      "Shirahoshi",
      "Manboshi",
      "Ryuboshi",
      "Fukaboshi",
      "Boa Marigold",
      "Boa Sandersonia",
      "Boa Hancock",
      "Vinsmoke Yonji",
      "Vinsmoke Niji",
      "Vinsmoke Ichiji",
      "Vinsmoke Reiju",
      "Sanji"
    ]
  },
  "rk-fruits-dressrosa-arc": {
    "add": [
      "Hana Hana no Mi",
      "Ato Ato no Mi",
      "Guru Guru no Mi",
      "Ton Ton no Mi",
      "Pamu Pamu no Mi",
      "Jake Jake no Mi",
      "Chiyu Chiyu no Mi",
      "Giro Giro no Mi",
      "Nagi Nagi no Mi",
      "Bane Bane no Mi",
      "Buki Buki no Mi",
      "Sui Sui no Mi",
      "Hira Hira no Mi",
      "Beta Beta no Mi",
      "Ishi Ishi no Mi",
      "Zushi Zushi no Mi",
      "Hobi Hobi no Mi",
      "Bari Bari no Mi",
      "Gomu Gomu no Mi",
      "Mera Mera no Mi",
      "Ope Ope no Mi",
      "Ito Ito no Mi"
    ]
  },
  "rk-fruits-wano-arc": {
    "add": [
      "Fuku Fuku no Mi",
      "Mane Mane no Mi",
      "Juku Juku no Mi",
      "Oto Oto no Mi",
      "Wara Wara no Mi",
      "Ryu Ryu no Mi, Model: Allosaurus",
      "Ryu Ryu no Mi, Model: Pachycephalosaurus",
      "Ryu Ryu no Mi, Model: Spinosaurus",
      "Ryu Ryu no Mi, Model: Triceratops",
      "Kumo Kumo no Mi, Model: Rosamygale Grauvogeli",
      "Neko Neko no Mi, Model: Saber Tiger",
      "Kibi Kibi no Mi",
      "Fude Fude no Mi",
      "Tori Tori no Mi, Model: Phoenix",
      "Toki Toki no Mi",
      "Hebi Hebi no Mi, Model: Yamata no Orochi",
      "Inu Inu no Mi, Model: Okuchi no Makami",
      "Zou Zou no Mi, Model: Mammoth",
      "Ryu Ryu no Mi, Model: Brachiosaurus",
      "Ryu Ryu no Mi, Model: Pteranodon",
      "Soru Soru no Mi",
      "Jiki Jiki no Mi",
      "Ope Ope no Mi",
      "Gomu Gomu no Mi",
      "Uo Uo no Mi, Model: Seiryu"
    ]
  },
  "rk-fruits-alabasta-saga": {
    "add": [
      "Inu Inu no Mi, Model: Dachshund",
      "Inu Inu no Mi, Model: Jackal",
      "Tori Tori no Mi, Model: Falcon",
      "Baku Baku no Mi",
      "Toge Toge no Mi",
      "Supa Supa no Mi",
      "Kilo Kilo no Mi",
      "Bomu Bomu no Mi",
      "Doru Doru no Mi",
      "Mane Mane no Mi",
      "Hito Hito no Mi",
      "Moku Moku no Mi",
      "Mera Mera no Mi",
      "Hana Hana no Mi",
      "Gomu Gomu no Mi",
      "Suna Suna no Mi"
    ]
  },
  "rk-fruits-punk-hazard-arc": {
    "add": [
      "Yomi Yomi no Mi",
      "Hito Hito no Mi",
      "Hana Hana no Mi",
      "Gomu Gomu no Mi",
      "Moku Moku no Mi",
      "Yuki Yuki no Mi",
      "Ope Ope no Mi",
      "Gasu Gasu no Mi"
    ]
  },
  "rk-fruits-fishman-island-arc": {
    "add": [
      "Mato Mato no Mi",
      "Yomi Yomi no Mi",
      "Hito Hito no Mi",
      "Hana Hana no Mi",
      "Gomu Gomu no Mi"
    ]
  },
  "rk-fruits-zou-arc": {
    "add": [
      "Kame Kame no Mi",
      "Yomi Yomi no Mi",
      "Hito Hito no Mi",
      "Hana Hana no Mi",
      "Ope Ope no Mi",
      "Gomu Gomu no Mi",
      "Zou Zou no Mi, Model: Mammoth"
    ]
  },
  "rk-fruits-sabaody-arc": {
    "add": [
      "Toshi Toshi no Mi",
      "Oto Oto no Mi",
      "Wara Wara no Mi",
      "Yomi Yomi no Mi",
      "Hito Hito no Mi",
      "Hana Hana no Mi",
      "Jiki Jiki no Mi",
      "Ope Ope no Mi",
      "Gomu Gomu no Mi",
      "Nikyu Nikyu no Mi",
      "Pika Pika no Mi"
    ]
  },
  "rk-fruits-marineford-battle": {
    "add": [
      "Ope Ope no Mi",
      "Woshu Woshu no Mi",
      "Moku Moku no Mi",
      "Doru Doru no Mi",
      "Supa Supa no Mi",
      "Choki Choki no Mi",
      "Horu Horu no Mi",
      "Kira Kira no Mi",
      "Bara Bara no Mi",
      "Nikyu Nikyu no Mi",
      "Kage Kage no Mi",
      "Mero Mero no Mi",
      "Ito Ito no Mi",
      "Suna Suna no Mi",
      "Hito Hito no Mi, Model: Daibutsu",
      "Tori Tori no Mi, Model: Phoenix",
      "Gomu Gomu no Mi",
      "Yami Yami no Mi",
      "Hie Hie no Mi",
      "Pika Pika no Mi",
      "Magu Magu no Mi",
      "Mera Mera no Mi",
      "Gura Gura no Mi"
    ]
  },
  "rk-fruits-long-ring-arc": {
    "add": [
      "Hito Hito no Mi",
      "Hana Hana no Mi",
      "Gomu Gomu no Mi",
      "Hie Hie no Mi",
      "Noro Noro no Mi"
    ]
  },
  "rk-fruits-female-users": {
    "add": [
      "Inu Inu no Mi, Model: Kyubi no Kitsune",
      "Kumo Kumo no Mi, Model: Rosamygale Grauvogeli",
      "Shibo Shibo no Mi",
      "Sube Sube no Mi",
      "Giro Giro no Mi",
      "Woshu Woshu no Mi",
      "Chiyu Chiyu no Mi",
      "Buki Buki no Mi",
      "Awa Awa no Mi",
      "Ori Ori no Mi",
      "Toge Toge no Mi",
      "Kilo Kilo no Mi",
      "Hebi Hebi no Mi, Model: King Cobra",
      "Hebi Hebi no Mi, Model: Anaconda",
      "Memo Memo no Mi",
      "Mira Mira no Mi",
      "Kibi Kibi no Mi",
      "Toki Toki no Mi",
      "Yuki Yuki no Mi",
      "Hobi Hobi no Mi",
      "Inu Inu no Mi, Model: Okuchi no Makami",
      "Horo Horo no Mi",
      "Toshi Toshi no Mi",
      "Uta Uta no Mi",
      "Soru Soru no Mi",
      "Mero Mero no Mi",
      "Hana Hana no Mi"
    ]
  },
  "rk-fruits-sticky-liquid": {
    "add": [
      "Toro Toro no Mi",
      "Ame Ame no Mi",
      "Bata Bata no Mi",
      "Kuri Kuri no Mi",
      "Pero Pero no Mi",
      "Numa Numa no Mi",
      "Beta Beta no Mi",
      "Doru Doru no Mi",
      "Mochi Mochi no Mi"
    ]
  },
  "rk-fruits-sound-voice": {
    "add": [
      "Goe Goe no Mi",
      "Hiso Hiso no Mi",
      "Oto Oto no Mi",
      "Nagi Nagi no Mi",
      "Uta Uta no Mi"
    ]
  },
  "rk-fruits-defensive": {
    "add": [
      "Toge Toge no Mi",
      "Kachi Kachi no Mi",
      "Ishi Ishi no Mi",
      "Nikyu Nikyu no Mi",
      "Sube Sube no Mi",
      "Doru Doru no Mi",
      "Supa Supa no Mi",
      "Bisu Bisu no Mi",
      "Bari Bari no Mi"
    ]
  },
  "rk-fruits-cross-guild": {
    "add": [
      "Sube Sube no Mi",
      "Doru Doru no Mi",
      "Supa Supa no Mi",
      "Suna Suna no Mi",
      "Bara Bara no Mi"
    ]
  },
  "rk-fruits-noble-born": {
    "add": [
      "Sandworm",
      "Bakotsu",
      "Fengxi",
      "Itsumade",
      "Gyuki",
      "Nagi Nagi no Mi",
      "Ito Ito no Mi"
    ]
  },
  "rk-fruits-luffy-defeated": {
    "add": [
      "Sube Sube no Mi",
      "Bane Bane no Mi",
      "Doru Doru no Mi",
      "Baku Baku no Mi",
      "Noro Noro no Mi",
      "Bisu Bisu no Mi",
      "Gasu Gasu no Mi",
      "Bara Bara no Mi",
      "Neko Neko no Mi, Model: Leopard",
      "Mochi Mochi no Mi",
      "Uo Uo no Mi, Model: Seiryu",
      "Ito Ito no Mi",
      "Kage Kage no Mi",
      "Goro Goro no Mi",
      "Suna Suna no Mi"
    ]
  },
  "rk-fruits-zoro-sanji-defeated": {
    "add": [
      "Inu Inu no Mi, Model: Wolf",
      "Mane Mane no Mi",
      "Suke Suke no Mi",
      "Yuki Yuki no Mi",
      "Ishi Ishi no Mi",
      "Ushi Ushi no Mi, Model: Giraffe",
      "Supa Supa no Mi",
      "Ryu Ryu no Mi, Model: Brachiosaurus",
      "Ryu Ryu no Mi, Model: Pteranodon"
    ]
  },
  "rk-drum-island-places": {
    "add": [
      "Robelle",
      "Gyasta",
      "Cocoa Weed",
      "Bighorn",
      "Drum Rockies",
      "Drum Castle"
    ]
  },
  "rk-food-named-places": {
    "add": [
      "Tajine Kingdom",
      "Applenine Island",
      "Broc Coli Island",
      "Vodka Kingdom",
      "Tequila Wolf",
      "Sorbet Kingdom",
      "Cocoyasi Village",
      "Orange Town",
      "Syrup Village",
      "Kibi",
      "Hakumai",
      "Ringo",
      "Kuri",
      "Udon"
    ]
  },
  "rk-animal-named-places": {
    "add": [
      "Yukiryu Island",
      "Habu Port",
      "Tokage Port",
      "Itachi Port",
      "Island of Rare Animals",
      "Whale Forest",
      "Gecko Islands",
      "Goat Island",
      "Tequila Wolf",
      "Zou"
    ]
  },
  "rk-body-part-places": {
    "add": [
      "Kumate Island",
      "Organ Islands",
      "Right Belly Fortress",
      "Hand Island",
      "Mt. Atama"
    ]
  },
  "rk-luffy-imprisoned-places": {
    "add": [
      "Whole Cake Chateau",
      "Punk Hazard",
      "Rainbase",
      "Udon Prisoner Mine",
      "Impel Down"
    ]
  },
  "rk-castles-and-palaces": {
    "add": [
      "Flower Capital Castle",
      "Alubarna Palace",
      "Kuraigana Castle",
      "Ryugu Palace",
      "Oden Castle",
      "Royal Palace of Dressrosa",
      "Whole Cake Chateau",
      "Drum Castle",
      "Pangaea Castle"
    ]
  },
  "rk-warlord-territories": {
    "add": [
      "Karai Bari Island",
      "Fish-Man Island",
      "Rainbase",
      "Kuraigana Island",
      "Thriller Bark",
      "Amazon Lily",
      "Dressrosa"
    ]
  },
  "rk-shaped-islands": {
    "add": [
      "Thriller Bark",
      "Hand Island",
      "Egghead",
      "Zou",
      "Onigashima"
    ]
  },
  "rk-arcs-fruit-user-villain": {
    "add": [
      "Zou Arc",
      "Egghead Arc",
      "Jaya Arc",
      "Whisky Peak Arc",
      "Little Garden Arc",
      "Impel Down Arc",
      "Long Ring Long Land Arc",
      "Drum Island Arc",
      "Orange Town Arc",
      "Water 7 Arc",
      "Enies Lobby Arc",
      "Punk Hazard Arc",
      "Wano Country Arc",
      "Whole Cake Island Arc",
      "Dressrosa Arc",
      "Thriller Bark Arc",
      "Skypiea Arc",
      "Alabasta Arc"
    ]
  },
  "rk-arcs-luffy-vs-top-tier": {
    "add": [
      "Dressrosa Arc",
      "Long Ring Long Land Arc",
      "Egghead Arc",
      "Marineford Arc",
      "Whole Cake Island Arc",
      "Wano Country Arc"
    ]
  },
  "rk-arcs-crewmate-left": {
    "add": [
      "Zou Arc",
      "Long Ring Long Land Arc",
      "Sabaody Archipelago Arc",
      "Enies Lobby Arc",
      "Arlong Park Arc",
      "Whole Cake Island Arc",
      "Water 7 Arc"
    ]
  },
  "rk-ships-destroyed": {
    "add": [
      "Dreadnaught Sabre",
      "Ark Maxim",
      "Victoria Punk",
      "Moby Dick",
      "Going Merry"
    ]
  },
  "rk-ships-summit-war-saga": {
    "add": [
      "Buster Call Warship",
      "Whitey Bay's Icebreaker",
      "Perfume Yuda",
      "Red Force",
      "Polar Tang",
      "Thousand Sunny",
      "Moby Dick"
    ]
  },
  "rk-ships-water-7-saga": {
    "add": [
      "Battle Franky",
      "Enies Lobby Judicial Ship",
      "Buster Call Warship",
      "Garp's Dog Warship",
      "Rocketman",
      "Puffing Tom",
      "Thousand Sunny",
      "Going Merry"
    ]
  },
  "rk-vehicles-not-ships": {
    "add": [
      "Sand Sled",
      "Puffing Ice",
      "Billower Bike",
      "Brachio Tank V",
      "Shiro Mokuba I",
      "Bon Chari",
      "Ao Chari",
      "Kurosai FR-U IV",
      "Waver",
      "Rocketman",
      "Puffing Tom"
    ]
  },
  "rk-moves-smoker": {
    "add": [
      "White Vine Gun",
      "White Snake",
      "White Launcher",
      "White Out",
      "White Blow"
    ]
  },
  "rk-epithets-warlords": {
    "add": [
      "Star Clown",
      "Marshall D. Teach",
      "Tyrant",
      "Knight of the Sea",
      "Surgeon of Death",
      "Heavenly Yaksha",
      "Pirate Empress",
      "Hawk-Eyes"
    ]
  },
  "rk-epithets-blackbeard-pirates": {
    "add": [
      "Colossal Battleship",
      "Heavy Drinker",
      "Corrupt King",
      "Crescent Moon Hunter",
      "of the Rain",
      "Demon Sheriff",
      "Death God",
      "The Supersonic",
      "Champion",
      "Marshall D. Teach"
    ]
  },
  "rk-epithets-marines": {
    "add": [
      "Ironfist",
      "Axe-Hand",
      "Black Cage",
      "Black Arm",
      "Great Staff Officer",
      "White Hunter",
      "The Buddha",
      "Hero of the Marines"
    ]
  },
  "rk-epithets-whitebeard-pirates": {
    "add": [
      "Flower Sword",
      "Diamond",
      "Fire Fist",
      "Phoenix",
      "Strongest Man in the World"
    ]
  },
  "rk-anime-ending-themes": {
    "add": [
      "Before Dawn",
      "Shouchi no Suke",
      "Glory",
      "Fish",
      "Shining Ray",
      "Watashi ga Iru Yo",
      "RUN! RUN! RUN!",
      "Memories"
    ]
  },
  "rk-video-games": {
    "add": [
      "Fighting Path",
      "Thousand Storm",
      "Gigant Battle",
      "Unlimited Adventure",
      "Grand Adventure",
      "Grand Battle",
      "Unlimited World Red",
      "Treasure Cruise",
      "Bounty Rush",
      "Burning Blood",
      "World Seeker",
      "Pirate Warriors 4",
      "Pirate Warriors 3",
      "Pirate Warriors 2",
      "Pirate Warriors",
      "One Piece Odyssey"
    ]
  },
  "rk-japanese-voice-actors": {
    "add": [
      "Katsuhisa Hoki",
      "Cho",
      "Kazuki Yao",
      "Yuriko Yamaguchi",
      "Ikue Otani",
      "Hiroaki Hirata",
      "Kappei Yamaguchi",
      "Akemi Okamura",
      "Kazuya Nakai",
      "Mayumi Tanaka"
    ]
  },
  "rk-english-voice-actors": {
    "add": [
      "Daniel Baugh",
      "Ian Sinclair",
      "Patrick Seitz",
      "Stephanie Young",
      "Brina Palencia",
      "Eric Vale",
      "Sonny Strait",
      "Luci Christian",
      "Christopher Sabat",
      "Colleen Clinkenbeard"
    ]
  },
  "rk-netflix-season-one-cast": {
    "add": [
      "Chioma Umeala",
      "Alexander Maniatis",
      "Celeste Loots",
      "Steven Ward",
      "Craig Fairbrass",
      "Langley Kirkwood",
      "Aidan Scott",
      "Ilia Isorelys Paulino",
      "McKinley Belcher III",
      "Peter Gadiot",
      "Jeff Ward",
      "Morgan Davies",
      "Vincent Regan",
      "Taz Skylar",
      "Jacob Romero Gibson",
      "Emily Rudd",
      "Mackenyu",
      "Inaki Godoy"
    ]
  },
  "rk-tv-specials": {
    "add": [
      "The Detective Memoirs of Chief Straw Hat Luffy",
      "Protect! The Last Great Performance",
      "Open Upon the Great Sea",
      "Romance Dawn Story",
      "Glorious Island",
      "3D2Y",
      "Adventure of Nebulandia",
      "Heart of Gold",
      "Episode of Luffy",
      "Episode of Skypiea",
      "Episode of East Blue",
      "Episode of Sabo",
      "Episode of Merry",
      "Episode of Nami"
    ]
  },
  "rk-oda-other-works": {
    "add": [
      "Cross Epoch",
      "Kami Kara Mirai no Present",
      "Ikki Yako",
      "Monsters",
      "Wanted!",
      "Romance Dawn"
    ]
  },
  "rk-crossover-games-specials": {
    "add": [
      "Dream 9 Toriko & One Piece & Dragon Ball Z Super Collaboration Special",
      "Cross Epoch",
      "Battle Stadium D.O.N",
      "Jump Ultimate Stars",
      "Jump Super Stars",
      "J-Stars Victory VS",
      "Jump Force"
    ]
  },
  "rk-anime-staff": {
    "add": [
      "Hiroaki Miyamoto",
      "Tatsuya Nagamine",
      "Munehisa Sakai",
      "Konosuke Uda",
      "Shiro Hamaguchi",
      "Kohei Tanaka",
      "Eiichiro Oda",
      "Toei Animation"
    ]
  },
  "rk-diseases": {
    "add": [
      "Mummy",
      "Ice Oni",
      "Scurvy",
      "Sapphire Scales",
      "Kestia",
      "Amber Lead Syndrome"
    ]
  },
  "rk-drugs-and-chemical-weapons": {
    "add": [
      "MH5",
      "Ice Oni",
      "Mummy",
      "Shinokuni",
      "SAD",
      "SMILE",
      "Energy Steroid",
      "Rumble Ball"
    ]
  },
  "rk-competitions-and-games": {
    "add": [
      "Groggy Ring",
      "Donut Race",
      "Sumo Inferno",
      "Survival Game",
      "Pirate Festival",
      "Corrida Colosseum",
      "Davy Back Fight"
    ]
  },
  "rk-film-stampede-characters": {
    "add": [
      "Kizaru",
      "Fujitora",
      "Smoker",
      "Rob Lucci",
      "Sabo",
      "Boa Hancock",
      "Crocodile",
      "Buggy",
      "Eustass Kid",
      "Trafalgar Law",
      "Buena Festa",
      "Douglas Bullet"
    ]
  },
  "rk-film-z-characters": {
    "add": [
      "Kizaru",
      "Aokiji",
      "Binz",
      "Ain",
      "Zephyr"
    ]
  },
  "rk-fought-black-cat-pirates": {
    "add": [
      "Tamanegi",
      "Piiman",
      "Ninjin",
      "Nami",
      "Usopp",
      "Roronoa Zoro",
      "Monkey D. Luffy"
    ]
  },
  "rk-fought-krieg-pirates": {
    "add": [
      "Dracule Mihawk",
      "Fullbody",
      "Carne",
      "Patty",
      "Zeff",
      "Sanji",
      "Monkey D. Luffy"
    ]
  },
  "rk-fought-sengoku": {
    "add": [
      "Gol D. Roger",
      "Shiki",
      "Monkey D. Luffy",
      "Marshall D. Teach",
      "Whitebeard"
    ]
  },
  "rk-gear-fifth-opponents": {
    "add": [
      "Saint Jaygarcia Saturn",
      "Kizaru",
      "Rob Lucci",
      "Kaido",
      "Charlotte Katakuri",
      "Charlotte Cracker",
      "Donquixote Doflamingo"
    ]
  },
  "rk-survived-enies-buster-call": {
    "add": [
      "Yokozuna",
      "Kashii",
      "Oimo",
      "Mozu",
      "Kiwi",
      "Zambai",
      "Spandam",
      "Fukurou",
      "Kumadori",
      "Blueno",
      "Jabra",
      "Kalifa",
      "Kaku",
      "Rob Lucci",
      "Franky",
      "Nico Robin",
      "Tony Tony Chopper",
      "Sanji",
      "Usopp",
      "Nami",
      "Roronoa Zoro",
      "Monkey D. Luffy"
    ]
  },
  "rk-cabin-and-chore-boys": {
    "add": [
      "Sanji",
      "Helmeppo",
      "Koby",
      "Buggy",
      "Shanks"
    ]
  },
  "rk-horned-characters": {
    "add": [
      "Kozuki Momonosuke",
      "Black Maria",
      "Ulti",
      "Tony Tony Chopper",
      "Yamato",
      "Kaido"
    ]
  },
  "rk-animal-riders": {
    "add": [
      "Shirahoshi",
      "Big Mom",
      "Tama",
      "Mohji",
      "Gan Fall",
      "Nefertari Vivi"
    ]
  },
  "rk-film-strong-world-characters": {
    "add": [
      "Monkey D. Garp",
      "Sengoku",
      "Billy",
      "Scarlet",
      "Xiao",
      "Dr. Indigo",
      "Shiki"
    ]
  },
  "rk-fought-mr-3": {
    "add": [
      "Magellan",
      "Brogy",
      "Tony Tony Chopper",
      "Nefertari Vivi",
      "Nami",
      "Roronoa Zoro",
      "Usopp",
      "Monkey D. Luffy"
    ]
  },
  "rk-fought-thriller-bark-officers": {
    "add": [
      "Roronoa Zoro",
      "Nico Robin",
      "Tony Tony Chopper",
      "Nami",
      "Usopp",
      "Sanji",
      "Monkey D. Luffy"
    ]
  },
  "rk-fought-enel-priests": {
    "add": [
      "Wyper",
      "Gan Fall",
      "Tony Tony Chopper",
      "Roronoa Zoro",
      "Sanji",
      "Usopp",
      "Monkey D. Luffy"
    ]
  },
  "rk-claw-and-hook-fighters": {
    "add": [
      "Who's-Who",
      "Pekoms",
      "Nekomamushi",
      "Jabra",
      "Rob Lucci",
      "Crocodile",
      "Kuro"
    ]
  },
  "rk-been-to-shells-town": {
    "add": [
      "Ripper",
      "Ririka",
      "Rika",
      "Morgan",
      "Helmeppo",
      "Koby",
      "Roronoa Zoro",
      "Monkey D. Luffy"
    ]
  },
  "rk-met-gol-d-roger": {
    "add": [
      "Portgas D. Rouge",
      "Franky",
      "Iceburg",
      "Tom",
      "Nekomamushi",
      "Inuarashi",
      "Rocks D. Xebec",
      "Big Mom",
      "Shiki",
      "Kozuki Toki",
      "Kozuki Oden",
      "Sengoku",
      "Monkey D. Garp",
      "Marco",
      "Whitebeard",
      "Scopper Gaban",
      "Crocus",
      "Buggy",
      "Shanks",
      "Silvers Rayleigh"
    ]
  },
  "rk-rainbase-seastone-cage": {
    "add": [
      "Smoker",
      "Usopp",
      "Nami",
      "Roronoa Zoro",
      "Monkey D. Luffy"
    ]
  },
  "rk-been-to-cacao-island": {
    "add": [
      "Charlotte Smoothie",
      "Charlotte Flampe",
      "Charlotte Brulee",
      "Charlotte Katakuri",
      "Charlotte Pudding",
      "Carrot",
      "Jinbe",
      "Brook",
      "Tony Tony Chopper",
      "Nami",
      "Monkey D. Luffy"
    ]
  },
  "rk-betrayed-big-mom": {
    "add": [
      "Charlotte Lola",
      "Charlotte Pudding",
      "Jinbe",
      "Charlotte Chiffon",
      "Capone Bege"
    ]
  },
  "rk-gravity-magnetism-telekinesis": {
    "add": [
      "Trafalgar Law",
      "Marshall D. Teach",
      "Shiki",
      "Eustass Kid",
      "Fujitora"
    ]
  },
  "rk-clones-and-copies": {
    "add": [
      "Kurozumi Kanjuro",
      "Charlotte Brulee",
      "Bon Clay",
      "Gecko Moria",
      "Donquixote Doflamingo"
    ]
  },
  "rk-mirror-world-visitors": {
    "add": [
      "Carrot",
      "Tony Tony Chopper",
      "Charlotte Brulee",
      "Charlotte Katakuri",
      "Monkey D. Luffy"
    ]
  },
  "rk-raised-by-pirates": {
    "add": [
      "Uta",
      "Buffalo",
      "Baby 5",
      "Trafalgar Law",
      "Sanji",
      "Buggy",
      "Shanks"
    ]
  },
  "rk-film-dead-end-characters": {
    "add": [
      "Anne",
      "Bigalo",
      "Shuzo",
      "Needles",
      "Gasparde"
    ]
  },
  "rk-film-clockwork-characters": {
    "add": [
      "Borodo",
      "Skunk One",
      "Honey Queen",
      "Pin Joker",
      "Bear King"
    ]
  },
  "rk-seastone-cuffed": {
    "add": [
      "Marco",
      "Donquixote Doflamingo",
      "Monkey D. Luffy",
      "Trafalgar Law",
      "Nico Robin",
      "Portgas D. Ace"
    ]
  },
  "rk-big-mom-prisoners": {
    "add": [
      "Caesar Clown",
      "Vinsmoke Reiju",
      "Vinsmoke Yonji",
      "Vinsmoke Niji",
      "Vinsmoke Ichiji",
      "Vinsmoke Judge",
      "Brook",
      "Nami",
      "Monkey D. Luffy"
    ]
  },
  "rk-beasts-pirates-captives": {
    "add": [
      "Hyogoro",
      "Tama",
      "Yamato",
      "Kozuki Momonosuke",
      "Kawamatsu",
      "Killer",
      "Eustass Kid",
      "Monkey D. Luffy",
      "Kozuki Oden"
    ]
  },
  "rk-impel-down-after-straw-hats": {
    "add": [
      "Pica",
      "Diamante",
      "Trebol",
      "Donquixote Doflamingo",
      "Galdino",
      "Daz Bonez",
      "Crocodile"
    ]
  },
  "rk-geppo-sky-walk-users": {
    "add": [
      "Who's-Who",
      "Fukurou",
      "Kumadori",
      "Kalifa",
      "Blueno",
      "Jabra",
      "Kaku",
      "Rob Lucci",
      "Koby",
      "Sanji"
    ]
  },
  "rk-straw-hat-dreams": {
    "add": [
      "See Laboon Again",
      "Dream Ship",
      "True History",
      "Cure Any Disease",
      "All Blue",
      "Brave Warrior of the Sea",
      "Map of the World",
      "World's Greatest Swordsman",
      "Pirate King"
    ]
  },
  "rk-straw-hat-loved-foods": {
    "add": [
      "Spicy Seafood Pasta",
      "Sandwiches",
      "Sea King Meat",
      "Milk",
      "Cola",
      "Cotton Candy",
      "Sake",
      "Tangerines",
      "Meat"
    ]
  },
  "rk-japanese-terms": {
    "add": [
      "Ryuo",
      "Shinsekai",
      "Tenryubito",
      "Gorosei",
      "Kairoseki",
      "Rokushiki",
      "Busoshoku",
      "Kenbunshoku",
      "Haoshoku",
      "Akuma no Mi",
      "Shichibukai",
      "Yonko",
      "Haki"
    ]
  },
  "rk-unique-materials": {
    "add": [
      "Dial",
      "Vivre Card",
      "Pop Green",
      "Island Cloud",
      "Sea Cloud",
      "Wapometal",
      "Adam Wood",
      "Seastone"
    ]
  },
  "rk-wars-and-incidents": {
    "add": [
      "Great Kingdom War",
      "Lulusia Destruction",
      "Fish-Man Island Battle",
      "Levely Incident",
      "Dressrosa Incident",
      "Banaro Island Incident",
      "Egghead Incident",
      "Enies Lobby Incident",
      "Alabasta Civil War",
      "Raid on Onigashima",
      "Edd War",
      "Ohara Incident",
      "God Valley Incident",
      "Battle of Marineford"
    ]
  },
  "rk-uta-songs": {
    "add": [
      "The World's Continuation",
      "Where the Wind Blows",
      "Fleeting Lullaby",
      "Tot Musica",
      "Backlight",
      "I'm Invincible",
      "New Genesis",
      "Binks' Sake"
    ]
  },
  "rk-theme-song-artists": {
    "add": [
      "Kishidan",
      "Kota Shinzato",
      "Da-ice",
      "Generations",
      "AAA",
      "D-51",
      "Bon-Bon Blanco",
      "BoyStyle",
      "Folder5",
      "TVXQ",
      "Namie Amuro",
      "Ado",
      "Hiroshi Kitadani"
    ]
  },
  "rk-databooks-artbooks": {
    "add": [
      "Color Walk",
      "Vivre Card",
      "One Piece Blue Deep",
      "One Piece Green",
      "One Piece Yellow",
      "One Piece Red",
      "One Piece Blue"
    ]
  },
  "rk-netflix-season-two-cast": {
    "add": [
      "Ty Keogh",
      "Yonda Thomas",
      "Werner Coetser",
      "Brendan Murray",
      "Sophia Anne Caruso",
      "Daniel Lasker",
      "Jazzara Jaslyn",
      "Camrus Johnson",
      "Clive Russell",
      "Rob Colletti",
      "Mark Harelik",
      "David Dastmalchian",
      "Sendhil Ramamurthy",
      "Julia Rehwald",
      "Callum Kerr",
      "Katey Sagal",
      "Mikaela Hoover",
      "Charithra Chandran",
      "Lera Abova",
      "Joe Manganiello"
    ]
  },
  "rk-fruits-whisky-peak-little-garden": {
    "add": [
      "Hana Hana no Mi",
      "Doru Doru no Mi",
      "Kilo Kilo no Mi",
      "Bomu Bomu no Mi",
      "Gomu Gomu no Mi"
    ]
  },
  "rk-egghead-places": {
    "add": [
      "Fault",
      "Punk Records",
      "Frontier Dome",
      "Fabriophase",
      "Labophase"
    ]
  },
  "rk-zou-places": {
    "add": [
      "Whale Forest",
      "Whale Tree",
      "Right Belly Fortress",
      "Kurau City",
      "Mokomo Dukedom"
    ]
  },
  "rk-arcs-celestial-dragons": {
    "add": [
      "Fisher Tiger Flashback",
      "Elbaph Arc",
      "God Valley Incident",
      "Egghead Arc",
      "Fish-Man Island Arc",
      "Dressrosa Arc",
      "Levely Arc",
      "Sabaody Archipelago Arc"
    ]
  },
  "rk-wano-foods": {
    "add": [
      "Soba",
      "Tempura",
      "Sake",
      "Onigiri",
      "Shiruko",
      "Kibi Dango",
      "Kozuki Oden"
    ]
  },
  "rk-big-mom-cravings": {
    "add": [
      "Chiffon Cake",
      "Fish-Man Island Candy",
      "Semla",
      "Shiruko",
      "Croquembouche",
      "Wedding Cake"
    ]
  },
  "rk-arcs-straw-hat-backstories": {
    "add": [
      "Romance Dawn Arc",
      "Post-War Arc",
      "Wano Country Arc",
      "Whole Cake Island Arc",
      "Fish-Man Island Arc",
      "Thriller Bark Arc",
      "Water 7 Arc",
      "Enies Lobby Arc",
      "Drum Island Arc",
      "Syrup Village Arc",
      "Baratie Arc",
      "Arlong Park Arc"
    ]
  },
  "rk-arcs-revolutionaries": {
    "add": [
      "Post-War Arc",
      "Egghead Arc",
      "Levely Arc",
      "Dressrosa Arc",
      "Marineford Arc",
      "Impel Down Arc",
      "Loguetown Arc"
    ]
  },
  "rk-arcs-zoro-big-wins": {
    "add": [
      "Egghead Arc",
      "Wano Country Arc",
      "Dressrosa Arc",
      "Punk Hazard Arc",
      "Fish-Man Island Arc",
      "Thriller Bark Arc",
      "Enies Lobby Arc",
      "Skypiea Arc",
      "Alabasta Arc",
      "Arlong Park Arc",
      "Syrup Village Arc"
    ]
  },
  "rk-fruits-space-travel": {
    "add": [
      "Ope Ope no Mi",
      "Nikyu Nikyu no Mi",
      "Wapu Wapu no Mi",
      "Mira Mira no Mi",
      "Doa Doa no Mi",
      "Toki Toki no Mi"
    ]
  },
  "rk-fruits-mind-soul": {
    "add": [
      "Yomi Yomi no Mi",
      "Soru Soru no Mi",
      "Horo Horo no Mi",
      "Uta Uta no Mi",
      "Hobi Hobi no Mi",
      "Memo Memo no Mi"
    ]
  },
  "rk-fruits-serpent-dragon": {
    "add": [
      "Sandworm",
      "Uo Uo no Mi, Model: Seiryu",
      "Hebi Hebi no Mi, Model: Yamata no Orochi",
      "Hebi Hebi no Mi, Model: King Cobra",
      "Hebi Hebi no Mi, Model: Anaconda"
    ]
  },
  "rk-fruits-hoofed": {
    "add": [
      "Gyuki",
      "Uma Uma no Mi, Model: Zebra",
      "Uma Uma no Mi, Model: Pegasus",
      "Ushi Ushi no Mi, Model: Cow",
      "Ushi Ushi no Mi, Model: Giraffe",
      "Ushi Ushi no Mi, Model: Bison"
    ]
  },
  "rk-fruits-fire-heat": {
    "add": [
      "Tori Tori no Mi, Model: Phoenix",
      "Atsu Atsu no Mi",
      "Netsu Netsu no Mi",
      "Magu Magu no Mi",
      "Mera Mera no Mi"
    ]
  },
  "rk-fruits-eaten-as-children": {
    "add": [
      "Soru Soru no Mi",
      "Bara Bara no Mi",
      "Ope Ope no Mi",
      "Kibi Kibi no Mi",
      "Hobi Hobi no Mi",
      "Hito Hito no Mi",
      "Hana Hana no Mi",
      "Gomu Gomu no Mi"
    ]
  },
  "rk-arcs-shanks": {
    "add": [
      "Elbaph Arc",
      "Egghead Arc",
      "Wano Country Arc",
      "Levely Arc",
      "Marineford Arc",
      "Post-Enies Lobby Arc",
      "Romance Dawn Arc"
    ]
  },
  "rk-arcs-giants": {
    "add": [
      "Elbaph Arc",
      "Egghead Arc",
      "Whole Cake Island Arc",
      "Dressrosa Arc",
      "Marineford Arc",
      "Thriller Bark Arc",
      "Enies Lobby Arc",
      "Little Garden Arc"
    ]
  },
  "rk-netflix-season-one-arcs": {
    "add": [
      "Arlong Park Arc",
      "Baratie Arc",
      "Syrup Village Arc",
      "Orange Town Arc",
      "Shells Town Arc",
      "Romance Dawn Arc"
    ]
  },
  "rk-netflix-season-two-arcs": {
    "add": [
      "Drum Island Arc",
      "Little Garden Arc",
      "Whisky Peak Arc",
      "Reverse Mountain Arc",
      "Loguetown Arc"
    ]
  },
  "rk-netflix-producers": {
    "add": [
      "Tomorrow Studios",
      "Becky Clements",
      "Marty Adelstein",
      "Eiichiro Oda",
      "Joe Tracz",
      "Steven Maeda",
      "Matt Owens"
    ]
  },
  "rk-film-red-songwriters": {
    "add": [
      "Hiroyuki Sawano",
      "Fake Type.",
      "Yuta Orisaka",
      "Vaundy",
      "Mrs. Green Apple",
      "Yasutaka Nakata"
    ]
  },
  "rk-film-directors": {
    "add": [
      "Takahiro Imamura",
      "Kazuhisa Takenouchi",
      "Junji Shimizu",
      "Mamoru Hosoda",
      "Takashi Otsuka",
      "Hiroaki Miyamoto",
      "Tatsuya Nagamine",
      "Munehisa Sakai",
      "Goro Taniguchi"
    ]
  },
  "rk-game-developers": {
    "add": [
      "ILCA",
      "Spike Chunsoft",
      "Ganbarion",
      "Omega Force",
      "Bandai Namco"
    ]
  },
  "rk-spin-offs-novels": {
    "add": [
      "One Piece Magazine",
      "One Piece Party",
      "One Piece Episode A",
      "Novel A",
      "Novel Law",
      "Novel Heroines"
    ]
  },
  "rk-been-amazon-lily-and-marineford": {
    "add": [
      "Marshall D. Teach",
      "Momonga",
      "Koby",
      "Jean Bart",
      "Penguin",
      "Shachi",
      "Bepo",
      "Trafalgar Law",
      "Inazuma",
      "Emporio Ivankov",
      "Jinbe",
      "Monkey D. Luffy",
      "Boa Marigold",
      "Boa Sandersonia",
      "Boa Hancock"
    ]
  },
  "rk-been-skypiea-and-wano": {
    "add": [
      "Nekomamushi",
      "Inuarashi",
      "Kozuki Toki",
      "Kozuki Oden",
      "Nico Robin",
      "Tony Tony Chopper",
      "Sanji",
      "Usopp",
      "Nami",
      "Roronoa Zoro",
      "Monkey D. Luffy"
    ]
  },
  "rk-been-zou-and-whole-cake": {
    "add": [
      "Gotti",
      "Vito",
      "Capone Bege",
      "Pekoms",
      "Pedro",
      "Carrot",
      "Brook",
      "Sanji",
      "Tony Tony Chopper",
      "Nami",
      "Monkey D. Luffy"
    ]
  },
  "rk-been-alabasta-and-marineford": {
    "add": [
      "Tashigi",
      "Smoker",
      "Galdino",
      "Daz Bonez",
      "Crocodile",
      "Portgas D. Ace",
      "Monkey D. Luffy"
    ]
  },
  "rk-been-sabaody-and-egghead": {
    "add": [
      "Caribou",
      "Sentomaru",
      "Jewelry Bonney",
      "Bartholomew Kuma",
      "Kizaru",
      "Brook",
      "Franky",
      "Nico Robin",
      "Tony Tony Chopper",
      "Sanji",
      "Usopp",
      "Nami",
      "Roronoa Zoro",
      "Monkey D. Luffy"
    ]
  },
  "rk-been-whole-cake-and-wano": {
    "add": [
      "Charlotte Perospero",
      "Big Mom",
      "Carrot",
      "Jinbe",
      "Brook",
      "Tony Tony Chopper",
      "Nami",
      "Sanji",
      "Monkey D. Luffy"
    ]
  },
  "rk-been-sabaody-and-fishman-island": {
    "add": [
      "Gol D. Roger",
      "Silvers Rayleigh",
      "Coribou",
      "Caribou",
      "Hatchan",
      "Pappag",
      "Camie",
      "Brook",
      "Franky",
      "Nico Robin",
      "Tony Tony Chopper",
      "Sanji",
      "Usopp",
      "Nami",
      "Roronoa Zoro",
      "Monkey D. Luffy"
    ]
  },
  "rk-been-dressrosa-and-punk-hazard": {
    "add": [
      "Buffalo",
      "Baby 5",
      "Kozuki Momonosuke",
      "Kin'emon",
      "Brook",
      "Franky",
      "Nico Robin",
      "Tony Tony Chopper",
      "Sanji",
      "Usopp",
      "Nami",
      "Roronoa Zoro",
      "Monkey D. Luffy",
      "Trafalgar Law"
    ]
  },
  "rk-been-marineford-and-wano": {
    "add": [
      "Shachi",
      "Penguin",
      "Jean Bart",
      "Bepo",
      "Trafalgar Law",
      "Izou",
      "Gecko Moria",
      "Jinbe",
      "Marco",
      "Monkey D. Luffy",
      "Portgas D. Ace",
      "Whitebeard"
    ]
  },
  "rk-been-thriller-bark-and-wano": {
    "add": [
      "Shimotsuki Ryuma",
      "Gecko Moria",
      "Brook",
      "Franky",
      "Nico Robin",
      "Tony Tony Chopper",
      "Sanji",
      "Usopp",
      "Nami",
      "Roronoa Zoro",
      "Monkey D. Luffy"
    ]
  },
  "rk-been-arlong-park-and-fishman-island": {
    "add": [
      "Chew",
      "Kuroobi",
      "Arlong",
      "Hatchan",
      "Sanji",
      "Usopp",
      "Nami",
      "Roronoa Zoro",
      "Monkey D. Luffy"
    ]
  },
  "rk-been-amazon-lily-and-impel-down": {
    "add": [
      "Marshall D. Teach",
      "Momonga",
      "Jinbe",
      "Inazuma",
      "Emporio Ivankov",
      "Boa Hancock",
      "Monkey D. Luffy"
    ]
  },
  "rk-fought-luffy-and-zoro": {
    "add": [
      "S-Hawk",
      "Saint Ethanbaron V. Nusjuro",
      "Saint Marcus Mars",
      "Morgan",
      "Galdino",
      "Oars",
      "Hody Jones",
      "Fujitora",
      "Kizaru",
      "Enel",
      "Rob Lucci",
      "Donquixote Doflamingo",
      "Big Mom",
      "Kaido"
    ]
  },
  "rk-fought-emperor-and-admiral": {
    "add": [
      "Silvers Rayleigh",
      "Marshall D. Teach",
      "Kizaru",
      "Aokiji",
      "Akainu",
      "Shanks",
      "Marco",
      "Trafalgar Law",
      "Jinbe",
      "Sanji",
      "Roronoa Zoro",
      "Portgas D. Ace",
      "Monkey D. Garp",
      "Whitebeard",
      "Monkey D. Luffy"
    ]
  },
  "rk-fruit-user-swordsmen": {
    "add": [
      "X Drake",
      "Shiki",
      "Saint Ethanbaron V. Nusjuro",
      "Shiryu",
      "Pica",
      "Diamante",
      "Basil Hawkins",
      "Kurozumi Kanjuro",
      "Kin'emon",
      "Charlotte Smoothie",
      "Charlotte Cracker",
      "Kaku",
      "Fujitora",
      "Kizaru",
      "Big Mom",
      "Trafalgar Law",
      "Brook"
    ]
  },
  "rk-logia-users-fought-luffy": {
    "add": [
      "Caesar Clown",
      "Kizaru",
      "Akainu",
      "Aokiji",
      "Enel",
      "Crocodile",
      "Smoker"
    ]
  },
  "rk-fought-luffy-and-sanji": {
    "add": [
      "Saint Jaygarcia Saturn",
      "Kizaru",
      "Donquixote Doflamingo",
      "Satori",
      "Gin"
    ]
  },
  "rk-been-water-7-and-marineford": {
    "add": [
      "Bogard",
      "Helmeppo",
      "Koby",
      "Monkey D. Garp",
      "Monkey D. Luffy"
    ]
  },
  "rk-been-dressrosa-and-elbaph": {
    "add": [
      "Goldberg",
      "Road",
      "Stansen",
      "Hajrudin",
      "Brook",
      "Franky",
      "Nico Robin",
      "Tony Tony Chopper",
      "Sanji",
      "Usopp",
      "Nami",
      "Roronoa Zoro",
      "Monkey D. Luffy"
    ]
  },
  "rk-been-amazon-lily-and-sabaody": {
    "add": [
      "Penguin",
      "Shachi",
      "Jean Bart",
      "Bepo",
      "Trafalgar Law",
      "Silvers Rayleigh",
      "Monkey D. Luffy"
    ]
  },
  "rk-been-punk-hazard-and-whole-cake": {
    "add": [
      "Caesar Clown",
      "Sanji",
      "Brook",
      "Tony Tony Chopper",
      "Nami",
      "Monkey D. Luffy"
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
  return { ...q, prompt: fix.prompt ?? q.prompt, tiers };
}
