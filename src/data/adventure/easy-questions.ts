import type { AdventureArc } from './levels';

// Pick recognizable events and characters over obscure names and trivia.
// IDs refer to the existing bank so saved attempts and recaps remain readable.
// Some questions repeat between levels in the same arc rather than forcing deep lore.
export const EASY_ARC_QUESTIONS: Partial<Record<AdventureArc, readonly string[]>> = {
  'romance-dawn': ['core-0','core-1','core-2','core-3','lore-0','lore-1','lore-2','easy-0','easy-1','easy-2','easy-3'],
  'orange-town': ['core-0','core-1','core-2','lore-3','deep-1','deep-4','easy-2'],
  'syrup-village': ['core-0','core-1','core-2','core-3','lore-2','easy-0','lore-1'],
  baratie: ['core-0','core-1','core-2','core-3','lore-1','easy-0','easy-2','lore-0','easy-1','lore-2','easy-3'],
  'arlong-park': ['core-0','core-1','core-2','lore-0','lore-1','easy-1','easy-2','core-3','lore-2','lore-3','deep-0','deep-1','easy-0'],
  loguetown: ['core-0','core-1','core-2','core-3','lore-0','lore-1','lore-2'],
  'reverse-mountain': ['core-0','core-1','core-2','core-3','lore-0','easy-1','easy-2'],
  'whisky-peak': ['core-0','core-1','core-2','core-3','lore-3','deep-2','easy-3'],
  'little-garden': ['core-0','core-1','core-2','core-3','lore-1','lore-2','easy-2'],
  'drum-island': ['core-0','core-1','core-2','core-3','lore-0','easy-0','easy-1'],
  alabasta: ['core-0','core-1','core-2','core-3','core-4','core-10','core-12','core-13','lore-0','lore-1','lore-4','lore-5','easy-0','easy-1','easy-2','easy-3'],
  jaya: ['core-0','core-1','core-2','core-3','lore-0','lore-1','lore-2','lore-3'],
  skypiea: ['core-0','core-1','core-2','core-3','core-11','lore-0','lore-1','lore-2','lore-3','lore-4','lore-5'],
  'long-ring': ['core-0','core-1','core-2','core-3','lore-0','lore-1','lore-2','deep-6'],
  'water-7': ['core-0','core-1','core-2','core-3','lore-0','lore-1','lore-2','lore-3','deep-0'],
  'enies-lobby': ['core-0','core-1','core-2','core-3','core-4','lore-0','lore-1','lore-2','lore-3','lore-6','lore-7'],
  'post-enies': ['core-0','core-1','core-2','core-3','lore-0','lore-1','lore-2','lore-3'],
  'thriller-bark': ['core-0','core-1','core-2','core-3','lore-0','lore-1','lore-2','lore-3','lore-4','lore-5','lore-6','lore-7','lore-9'],
  sabaody: ['core-0','core-1','core-2','core-3','lore-0','lore-1','lore-2','lore-3'],
  'amazon-lily': ['core-0','core-1','core-2','core-3','lore-0','lore-1','deep-0','deep-1'],
  'impel-down': ['core-0','core-1','core-2','core-3','lore-0','lore-1','lore-2','lore-3','deep-0','deep-1'],
  marineford: ['core-0','core-1','core-2','core-3','lore-0','lore-1','lore-2','lore-3'],
  'post-war': ['core-0','core-1','core-2','core-3','lore-0','lore-1','lore-2','lore-3'],
  'return-sabaody': ['core-0','core-1','core-2','core-3','lore-0','lore-1','deep-6'],
  'fishman-island': ['core-0','core-1','core-2','core-3','lore-0','lore-1','lore-2','lore-3','lore-6','lore-8','lore-13','lore-15'],
  'punk-hazard': ['core-0','core-1','core-2','core-3','lore-0','lore-1','lore-2','lore-3'],
  dressrosa: ['core-0','core-1','core-2','core-3','lore-0','lore-1','lore-2','lore-4','lore-5','lore-12'],
  zou: ['core-0','core-1','core-2','core-3','lore-0','lore-1','lore-2','lore-3'],
  'whole-cake': ['core-0','core-1','core-2','core-3','lore-0','lore-1','lore-2','lore-4','lore-5','lore-6'],
  reverie: ['core-0','core-1','core-2','core-3','lore-0','lore-1','lore-3'],
  wano: ['core-0','core-1','core-2','core-3','lore-0','lore-1','lore-2','lore-3','lore-7'],
  egghead: ['core-0','core-1','core-2','core-3','lore-0','lore-1','lore-2','lore-3','lore-5'],
  elbaph: ['core-0','core-1','core-2','core-3','lore-0','lore-1','lore-3'],
};

// New, plainly worded facts have their own IDs; existing IDs are never shifted.
export const EASY_NEW_FACTS: Partial<Record<AdventureArc, readonly string[]>> = {
  'romance-dawn': [
    "What does Luffy want to become? :: Pirate King|King of the Pirates",
    "What animal bites off Shanks's arm while he saves Luffy? :: Sea King|A Sea King|Lord of the Coast",
    "What weapon does Zoro use in battle? :: Swords|Sword|Katana",
    "What hat does Luffy receive from Shanks? :: Straw hat|A straw hat",
  ],
  'orange-town': [
    "Which clown pirate has a big red nose? :: Buggy|Buggy the Clown",
    "Who leads the pirates attacking Orange Town? :: Buggy|Buggy the Clown",
    "Which Devil Fruit lets Buggy split his body apart? :: Bara Bara no Mi|Chop-Chop Fruit|Bara Bara|Chop Chop",
    "Who is the thief and navigator Luffy meets in Orange Town? :: Nami",
  ],
  'syrup-village': [
    "What weapon does Usopp use to fire projectiles? :: Slingshot|A slingshot",
    "What pirate pretends to be Kaya's butler Klahadore? :: Captain Kuro|Kuro",
    "Who gives the Going Merry to Luffy's crew? :: Kaya",
    "Who repeatedly warns Syrup Village that pirates are coming? :: Usopp",
  ],
  baratie: [
    "Is the Baratie restaurant on a ship or on land? :: Ship|A ship|On a ship|On a boat|Boat",
    "What is Sanji's job at the Baratie? :: Cook|Chef",
    "Which Straw Hat challenges Mihawk to a sword fight at the Baratie? :: Zoro|Roronoa Zoro",
    "Who raised and trained Sanji at the Baratie? :: Zeff|Red Leg Zeff",
  ],
  'arlong-park': [
    "Who defeats Arlong at Arlong Park? :: Luffy|Monkey D. Luffy",
    "What does Luffy give Nami to wear before fighting Arlong? :: Straw hat|His straw hat|Hat",
    "What does Nami draw for Arlong's crew? :: Maps|Map|Sea charts|Charts",
    "Who is Nami's adoptive mother killed by Arlong? :: Bell-mere|Bellemere",
  ],
  loguetown: [
    "What town was Gol D. Roger executed in? :: Loguetown|Logue Town",
    "Who tries to execute Luffy on the platform in Loguetown? :: Buggy",
    "Which Marine in Loguetown can turn into smoke? :: Smoker",
    "Who is the swordswoman serving under Smoker in Loguetown? :: Tashigi",
  ],
  'reverse-mountain': [
    "What animal is Laboon? :: Whale|A whale",
    "Who draws a pirate flag on Laboon's head? :: Luffy|Monkey D. Luffy",
    "What sea do the Straw Hats enter after crossing Reverse Mountain? :: Grand Line|The Grand Line",
    "Who is the doctor living at Twin Cape with Laboon? :: Crocus",
  ],
  'whisky-peak': [
    "What pirate hunter fights the bounty hunters at Whisky Peak? :: Zoro|Roronoa Zoro",
    "Which princess travels undercover as Miss Wednesday? :: Vivi|Nefertari Vivi",
    "What organization are the Whisky Peak bounty hunters part of? :: Baroque Works",
    "Who fights Zoro after believing he attacked the people of Whisky Peak for no reason? :: Luffy|Monkey D. Luffy",
  ],
  'little-garden': [
    "What kind of people are Dorry and Brogy? :: Giants|Giant",
    "Which Straw Hat admires the giants' warrior spirit on Little Garden? :: Usopp",
    "What substance does Mr. 3 use to trap his enemies? :: Wax|Candle wax",
    "What prehistoric animals roam Little Garden? :: Dinosaurs|Dinosaur",
  ],
  'drum-island': [
    "What kind of animal is Chopper before he eats his Devil Fruit? :: Reindeer|A reindeer",
    "Which Straw Hat needs medical treatment when the crew arrives at Drum Island? :: Nami",
    "Who becomes the Straw Hats' doctor after Drum Island? :: Chopper|Tony Tony Chopper",
    "What falls on Drum Island and covers it in white? :: Snow",
  ],
  alabasta: [
    "Which princess asks the Straw Hats to help save Alabasta? :: Vivi|Nefertari Vivi",
    "Who defeats Crocodile in Alabasta? :: Luffy|Monkey D. Luffy",
    "What type of power does Crocodile use against Luffy? :: Sand|Sand powers|Sand fruit",
    "What animal is Vivi's companion Karoo? :: Duck|A duck",
  ],
};

// Narrow ambiguous wording and add documented names without changing old IDs.
export const EASY_FACT_CORRECTIONS: Record<string, {prompt?:string; aliases?:string[]}> = {
  'adv-syrup-village-core-2': {prompt:"What name does Captain Kuro use while posing as Kaya's butler?"},
  'adv-arlong-park-lore-0': {aliases:['Cocoyashi','Coco Village','Coco','Coconut Village']},
  'adv-arlong-park-lore-3': {aliases:['100,000,000','100,000,000 berries','100000000 berries','100 million beli','one hundred million','one hundred million berries','100m','100m berries']},
  'adv-little-garden-core-3': {prompt:'What group of animals includes the T. rex and Triceratops seen on Little Garden?'},
  'adv-amazon-lily-core-3': {prompt:'Which Kuja woman makes Luffy replacement clothes and later saves him when his raft sinks?'},
  'adv-amazon-lily-core-2': {prompt:'Which Warlord hides Luffy aboard her ship to sneak him into Impel Down?'},
  'adv-fishman-island-lore-8': {prompt:'Which mermaid the Straw Hats first met near Sabaody later works at the Mermaid Cafe?'},
  'adv-impel-down-core-1': {prompt:'Who is Luffy trying to rescue from Impel Down?'},
  'adv-impel-down-lore-2': {prompt:"Which former Warlord who led Baroque Works joins Luffy's breakout from Impel Down?"},
  'adv-return-sabaody-core-3': {prompt:'Which former Warlord was programmed to protect the Thousand Sunny until a Straw Hat returned?'},
  'adv-egghead-lore-3': {prompt:'Which Elder Star travels to Egghead aboard a Marine ship with Kizaru?'},
  'adv-alabasta-core-13': {aliases:['Bon Kurei','Mr. 2 Bon Clay','Mr. 2 Bon Kurei']},
  'adv-impel-down-core-2': {aliases:['Bon Kurei','Mr. 2 Bon Clay','Mr. 2 Bon Kurei']},
  'adv-thriller-bark-core-2': {aliases:['Oz','Odz','Ohz']},
};
