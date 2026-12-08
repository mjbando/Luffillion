import type { Question } from "../../questions";
import { ARC, C, DF, LOC, SHIP, TECH, rq } from "./build";

// Ranked pool expansion (December 2026), part B: fruits by arc, places, arcs, ships, epithets, and franchise trivia.
export const POOL_EXPANSION_DEC_B: Question[] = [
  // Devil Fruits
  rq("fruits-dressrosa-arc", "Name a Devil Fruit seen during the Dressrosa Arc.", "Doflamingo's family, the Colosseum, the Tontatta, and the Corazon flashback.",
    "Ito Ito no Mi, Ope Ope no Mi, Mera Mera no Mi, Gomu Gomu no Mi, Bari Bari no Mi, Hobi Hobi no Mi, Zushi Zushi no Mi, Ishi Ishi no Mi, Beta Beta no Mi, Hira Hira no Mi, Sui Sui no Mi, Buki Buki no Mi, Bane Bane no Mi, Nagi Nagi no Mi, Giro Giro no Mi, Nui Nui no Mi, Chiyu Chiyu no Mi, Jake Jake no Mi, Pamu Pamu no Mi, Ton Ton no Mi, Guru Guru no Mi, Ato Ato no Mi, Hana Hana no Mi, Yomi Yomi no Mi, Hito Hito no Mi, Gasu Gasu no Mi, Mushi Mushi no Mi, Model: Kabutomushi, Mushi Mushi no Mi, Model: Suzumebachi", DF),
  rq("fruits-wano-arc", "Name a Devil Fruit seen during the Wano Country Arc.", "The Beast Pirates' Zoans, Orochi's court, the Supernovas, and Oden's era.",
    "Uo Uo no Mi, Model: Seiryu, Gomu Gomu no Mi, Ope Ope no Mi, Jiki Jiki no Mi, Soru Soru no Mi, Tori Tori no Mi, Model: Phoenix, Mori Mori no Mi, Hana Hana no Mi, Yomi Yomi no Mi, Hito Hito no Mi, Mera Mera no Mi, Gura Gura no Mi, Pero Pero no Mi, Ryu Ryu no Mi, Model: Pteranodon, Ryu Ryu no Mi, Model: Brachiosaurus, Zou Zou no Mi, Model: Mammoth, Inu Inu no Mi, Model: Okuchi no Makami, Hebi Hebi no Mi, Model: Yamata no Orochi, Toki Toki no Mi, Fude Fude no Mi, Kibi Kibi no Mi, Maki Maki no Mi, Juku Juku no Mi, Fuku Fuku no Mi, Mane Mane no Mi, Bari Bari no Mi, Neko Neko no Mi, Model: Saber Tiger, Kumo Kumo no Mi, Model: Rosamygale Grauvogeli, Ryu Ryu no Mi, Model: Triceratops, Ryu Ryu no Mi, Model: Spinosaurus, Ryu Ryu no Mi, Model: Pachycephalosaurus, Ryu Ryu no Mi, Model: Allosaurus, Wara Wara no Mi, Oto Oto no Mi, Hito Hito no Mi, Model: Onyudo, Inu Inu no Mi, Model: Tanuki, SMILE, Vegapunk's Artificial Dragon Fruit", DF),
  rq("fruits-alabasta-saga", "Name a Devil Fruit seen during the Alabasta Saga (Reverse Mountain to Alabasta).", "Baroque Works agents, Drum's tyrant, Alabasta's guards, and Ace.",
    "Suna Suna no Mi, Gomu Gomu no Mi, Hana Hana no Mi, Mera Mera no Mi, Moku Moku no Mi, Hito Hito no Mi, Mane Mane no Mi, Doru Doru no Mi, Bomu Bomu no Mi, Kilo Kilo no Mi, Supa Supa no Mi, Toge Toge no Mi, Mogu Mogu no Mi, Baku Baku no Mi, Ushi Ushi no Mi, Model: Bison, Ori Ori no Mi, Tori Tori no Mi, Model: Falcon, Inu Inu no Mi, Model: Jackal, Inu Inu no Mi, Model: Dachshund", DF),
  rq("fruits-punk-hazard-arc", "Name a Devil Fruit seen during the Punk Hazard Arc.", "Caesar, Monet, Law, Smoker, and the Straw Hats.",
    "Gasu Gasu no Mi, Ope Ope no Mi, Yuki Yuki no Mi, Moku Moku no Mi, Hie Hie no Mi, Ito Ito no Mi, Gomu Gomu no Mi, Hana Hana no Mi, Hito Hito no Mi, Yomi Yomi no Mi, Fuku Fuku no Mi, Buki Buki no Mi, Guru Guru no Mi, Sara Sara no Mi, Model: Axolotl, Vegapunk's Artificial Dragon Fruit", DF),
  rq("fruits-fishman-island-arc", "Name a Devil Fruit seen during the Fish-Man Island Arc.", "The Straw Hats and the Flying Pirates' captain.",
    "Gomu Gomu no Mi, Hana Hana no Mi, Hito Hito no Mi, Yomi Yomi no Mi, Mato Mato no Mi, Numa Numa no Mi, Kame Kame no Mi, Tama Tama no Mi", DF),
  rq("fruits-zou-arc", "Name a Devil Fruit seen during the Zou Arc.", "Jack's assault, Big Mom's envoy, and the visiting pirates.",
    "Zou Zou no Mi, Model: Mammoth, Gomu Gomu no Mi, Ope Ope no Mi, Hana Hana no Mi, Hito Hito no Mi, Yomi Yomi no Mi, Shiro Shiro no Mi, Gasu Gasu no Mi, Fuku Fuku no Mi, Fude Fude no Mi, Maki Maki no Mi, Kame Kame no Mi, SMILE", DF),
  rq("fruits-sabaody-arc", "Name a Devil Fruit seen during the Sabaody Archipelago Arc.", "Supernovas, an Admiral, and a Warlord's paws.",
    "Pika Pika no Mi, Nikyu Nikyu no Mi, Gomu Gomu no Mi, Ope Ope no Mi, Jiki Jiki no Mi, Hana Hana no Mi, Hito Hito no Mi, Yomi Yomi no Mi, Wara Wara no Mi, Oto Oto no Mi, Toshi Toshi no Mi, Shiro Shiro no Mi, Ryu Ryu no Mi, Model: Allosaurus", DF),
  rq("fruits-marineford-battle", "Name a Devil Fruit used during the Battle of Marineford.", "Emperors, Admirals, Warlords, commanders, and Impel Down escapees.",
    "Gura Gura no Mi, Mera Mera no Mi, Magu Magu no Mi, Pika Pika no Mi, Hie Hie no Mi, Yami Yami no Mi, Gomu Gomu no Mi, Tori Tori no Mi, Model: Phoenix, Hito Hito no Mi, Model: Daibutsu, Suna Suna no Mi, Ito Ito no Mi, Mero Mero no Mi, Kage Kage no Mi, Nikyu Nikyu no Mi, Bara Bara no Mi, Kira Kira no Mi, Horu Horu no Mi, Choki Choki no Mi, Supa Supa no Mi, Doru Doru no Mi, Moku Moku no Mi, Ori Ori no Mi, Woshu Woshu no Mi, Pocke Pocke no Mi, Ope Ope no Mi", DF),
  rq("fruits-long-ring-arc", "Name a Devil Fruit seen during the Long Ring Long Land Arc.", "The Davy Back Fight and Aokiji's arrival.",
    "Noro Noro no Mi, Hie Hie no Mi, Gomu Gomu no Mi, Hana Hana no Mi, Hito Hito no Mi", DF),
  rq("fruits-female-users", "Name a Devil Fruit eaten by a female character.", "Empresses, Emperors, agents, and a time traveler.",
    "Hana Hana no Mi, Mero Mero no Mi, Soru Soru no Mi, Uta Uta no Mi, Toshi Toshi no Mi, Inu Inu no Mi, Model: Okuchi no Makami, Horo Horo no Mi, Hobi Hobi no Mi, Yuki Yuki no Mi, Toki Toki no Mi, Kibi Kibi no Mi, Juku Juku no Mi, Mira Mira no Mi, Memo Memo no Mi, Shibo Shibo no Mi, Bata Bata no Mi, Giro Giro no Mi, Buki Buki no Mi, Chiyu Chiyu no Mi, Ato Ato no Mi, Kobu Kobu no Mi, Awa Awa no Mi, Ori Ori no Mi, Woshu Woshu no Mi, Muchi Muchi no Mi, Nori Nori no Mi, Aro Aro no Mi, Sube Sube no Mi, Kilo Kilo no Mi, Toge Toge no Mi, Mogu Mogu no Mi, Kumo Kumo no Mi, Model: Rosamygale Grauvogeli, Inu Inu no Mi, Model: Kyubi no Kitsune, Hebi Hebi no Mi, Model: Anaconda, Hebi Hebi no Mi, Model: King Cobra, Mushi Mushi no Mi, Model: Suzumebachi", DF),
  rq("fruits-sticky-liquid", "Name a Devil Fruit tied to a sticky, gooey, or liquid substance.", "Wax, mucus, swamp, candy, cream, butter, venom, and mochi.",
    "Mochi Mochi no Mi, Magu Magu no Mi, Doku Doku no Mi, Doru Doru no Mi, Pero Pero no Mi, Beta Beta no Mi, Numa Numa no Mi, Awa Awa no Mi, Kuri Kuri no Mi, Bata Bata no Mi, Gabu Gabu no Mi, Gunyo Gunyo no Mi", DF),
  rq("fruits-defensive", "Name a Devil Fruit with a defensive power (barriers, armor, or deflection).", "Walls, biscuit armor, steel skin, smooth skin, and paw-repels.",
    "Bari Bari no Mi, Kira Kira no Mi, Bisu Bisu no Mi, Nikyu Nikyu no Mi, Shiro Shiro no Mi, Supa Supa no Mi, Doru Doru no Mi, Sube Sube no Mi, Ishi Ishi no Mi, Kame Kame no Mi, Toge Toge no Mi", DF),
  rq("fruits-cross-guild", "Name a Devil Fruit eaten by a member of Cross Guild.", "Buggy's company and its partners and staff.",
    "Bara Bara no Mi, Suna Suna no Mi, Supa Supa no Mi, Doru Doru no Mi, Sube Sube no Mi", DF),
  rq("fruits-noble-born", "Name a Devil Fruit (or Elder form) used by someone born a World Noble.", "Donquixote brothers, the Gorosei, and the Holy Knights.",
    "Ito Ito no Mi, Nagi Nagi no Mi, Ryu Ryu no Mi, Model: Kirin, Iba Iba no Mi, Gyuki, Itsumade, Fengxi, Bakotsu, Sandworm", DF),
  rq("fruits-luffy-defeated", "Name a Devil Fruit eaten by someone Luffy has defeated.", "Arc villains and rivals he punched out.",
    "Uo Uo no Mi, Model: Seiryu, Ito Ito no Mi, Mochi Mochi no Mi, Suna Suna no Mi, Goro Goro no Mi, Pika Pika no Mi, Neko Neko no Mi, Model: Leopard, Kage Kage no Mi, Gasu Gasu no Mi, Bisu Bisu no Mi, Bara Bara no Mi, Doa Doa no Mi, Baku Baku no Mi, Noro Noro no Mi, Bane Bane no Mi, Doru Doru no Mi, Sube Sube no Mi, Hebi Hebi no Mi, Model: Anaconda, Hebi Hebi no Mi, Model: King Cobra", DF),
  rq("fruits-zoro-sanji-defeated", "Name a Devil Fruit eaten by someone Zoro or Sanji has defeated.", "Steel bodies, giraffes, dinosaurs, invisible men, and a wolf.",
    "Ryu Ryu no Mi, Model: Pteranodon, Ryu Ryu no Mi, Model: Brachiosaurus, Neko Neko no Mi, Model: Leopard, Ushi Ushi no Mi, Model: Giraffe, Inu Inu no Mi, Model: Wolf, Supa Supa no Mi, Ishi Ishi no Mi, Yuki Yuki no Mi, Suke Suke no Mi, Mane Mane no Mi, Bomu Bomu no Mi, Oto Oto no Mi", DF),

  // Places
  rq("drum-island-places", "Name a town or landmark on Drum Island (the Sakura Kingdom).", "Snowy towns, the castle on the peak, and the rabbit-infested slopes.",
    "Drum Castle, Drum Rockies, Bighorn, Cocoa Weed, Gyasta, Robelle", LOC),
  rq("food-named-places", "Name an island, kingdom, or region named after a food or drink (outside Totto Land).", "Noodles, chestnuts, apples, rice, sorbet, tequila, and broccoli.",
    "Udon, Kuri, Ringo, Hakumai, Kibi, Syrup Village, Orange Town, Cocoyasi Village, Sorbet Kingdom, Tequila Wolf, Vodka Kingdom, Broc Coli Island, Applenine Island, Tajine Kingdom", LOC),
  rq("animal-named-places", "Name a place named after an animal.", "Goats, geckos, elephants, wolves, whales, weasels, lizards, and snakes.",
    "Zou, Tequila Wolf, Goat Island, Gecko Islands, Whale Forest, Island of Rare Animals, Spider Miles, Swallow Island, Itachi Port, Tokage Port, Habu Port, Mogura Port|Port Mogura, Yukiryu Island", LOC),
  rq("luffy-imprisoned-places", "Name a place where Luffy was imprisoned or caged.", "Seastone cages, the Great Prison, and a prisoner mine.",
    "Impel Down, Udon Prisoner Mine, Rainbase, Rain Dinners, Orange Town, Loguetown, Punk Hazard, Whole Cake Chateau, Road's Diorama|Sun World", LOC),
  rq("castles-and-palaces", "Name a castle, palace, or chateau in One Piece.", "Royal seats from Drum's peak to the Holy Land.",
    "Pangaea Castle, Whole Cake Chateau, Ryugu Palace, Royal Palace of Dressrosa, Oden Castle, Alubarna Palace|Alubarna, Drum Castle, Kuraigana Castle, Aurust Castle, Flower Capital Castle|Shogun's Castle", LOC),
  rq("warlord-territories", "Name an island or base that served as a Warlord of the Sea's territory.", "Kingdoms, ghost ships, castles and hideouts of the Shichibukai.",
    "Dressrosa, Amazon Lily, Thriller Bark, Hachinosu, Kuraigana Island, Rainbase, Alabasta, Fish-Man Island, Karai Bari Island", LOC),

  // Arcs
  rq("arcs-fruit-user-villain", "Name a story arc whose main villain has eaten a Devil Fruit.", "Sand, lightning, shadows, strings, gas, souls, and a dragon.",
    "Orange Town Arc, Loguetown Arc, Whisky Peak Arc, Little Garden Arc, Drum Island Arc, Alabasta Arc, Jaya Arc, Skypiea Arc, Long Ring Long Land Arc, Water 7 Arc, Enies Lobby Arc, Thriller Bark Arc, Sabaody Archipelago Arc, Amazon Lily Arc, Impel Down Arc, Marineford Arc, Punk Hazard Arc, Dressrosa Arc, Zou Arc, Whole Cake Island Arc, Wano Country Arc, Egghead Arc, Elbaph Arc", ARC),
  rq("arcs-luffy-vs-top-tier", "Name a story arc in which Luffy fought an Emperor or an Admiral.", "Ice, magma, gravity, light, souls, and a dragon.",
    "Long Ring Long Land Arc, Sabaody Archipelago Arc, Impel Down Arc, Marineford Arc, Dressrosa Arc, Whole Cake Island Arc, Wano Country Arc, Egghead Arc", ARC),
  rq("arcs-crewmate-left", "Name a story arc in which a Straw Hat left or was taken from the crew.", "Nami's betrayal, Usopp's duel, Robin's surrender, Chopper's Davy Back loss, the scattering, and Sanji's wedding.",
    "Baratie Arc, Arlong Park Arc, Alabasta Arc, Long Ring Long Land Arc, Water 7 Arc, Enies Lobby Arc, Sabaody Archipelago Arc, Zou Arc, Whole Cake Island Arc", ARC),

  // Ships and vehicles
  rq("ships-destroyed", "Name a ship that was destroyed or sunk in the story.", "Viking funerals, burning flagships, and an ark sent crashing down.",
    "Going Merry, Moby Dick, Victoria Punk, Polar Tang, Blackbeard's Log Raft, Ark Maxim, Dreadnaught Sabre, Going Luffy-senpai, Orbit, St. Briss", SHIP),
  rq("ships-summit-war-saga", "Name a ship or vessel that appeared during the Summit War Saga.", "Whitebeard's flagship, Law's submarine, the Kuja ship, and Shanks's arrival.",
    "Moby Dick, Thousand Sunny, Red Force, Polar Tang, Perfume Yuda, Oro Jackson, Striker, Buster Call Warship, Garp's Dog Warship, Whitey Bay's Icebreaker", SHIP),
  rq("ships-water-7-saga", "Name a ship, train, or vessel that appeared during the Water 7 Saga.", "Sea trains, the Merry's last voyage, and the Navy's fleet.",
    "Going Merry, Thousand Sunny, Puffing Tom, Rocketman, Moby Dick, Red Force, Sexy Foxy, Striker, Hitsugibune, Garp's Dog Warship, Buster Call Warship, Enies Lobby Judicial Ship, Battle Franky", SHIP),
  rq("vehicles-not-ships", "Name a vehicle in One Piece that isn't a ship.", "Sea trains, bikes, tanks, sleds, and General Franky's channels.",
    "Puffing Tom, Rocketman, General Franky, Waver, Kurosai FR-U IV, Brachio Tank V, Shiro Mokuba I, Ao Chari, Bon Chari, Billower Bike, Puffing Ice, Sand Sled, Vegaforce-01", SHIP),

  // Techniques
  rq("moves-smoker", "Name one of Smoker's smoke techniques.", "White Hunter's attacks almost all start with \"White\".",
    "White Blow, White Out, White Launcher, White Snake, White Spark, White Vine, White Vine Gun", TECH),

  // Epithets
  rq("epithets-warlords", "Name the epithet of a former or current Warlord of the Sea.", "The titles the World Government's privateers sailed under.",
    "Hawk-Eyes, Pirate Empress|Snake Princess, Heavenly Yaksha|Heavenly Demon, Surgeon of Death, Knight of the Sea, Tyrant, Desert King|King of the Desert, Blackbeard, Star Clown|Genius Jester, Whitebeard Jr., King of Lizards"),
  rq("epithets-blackbeard-pirates", "Name the epithet of a member of the Blackbeard Pirates.", "Blackbeard's Titanic Captains and their monikers.",
    "Blackbeard, Champion, The Supersonic|Supersonic, Death God, Demon Sheriff, of the Rain|Shiryu of the Rain, Crescent Moon Hunter, Corrupt King, Heavy Drinker, Colossal Battleship, Blue Pheasant|Aokiji"),
  rq("epithets-marines", "Name the epithet of a Marine officer (excluding Admiral codenames).", "Heroes, Buddhas, hunters, and cages of the Navy.",
    "Hero of the Marines|The Fist|Garp the Fist, The Buddha|Buddha, White Hunter, Hero|Hero Koby, Great Staff Officer, Black Cage, Axe-Hand, Ironfist|Iron Fist, Ship Cutter, Demon Bamboo, Shark Cutter"),
  rq("epithets-whitebeard-pirates", "Name the epithet of a member of the Whitebeard Pirates.", "The World's Strongest Man and his commanders.",
    "Strongest Man in the World|World's Strongest Man, Phoenix|Marco the Phoenix, Fire Fist, Diamond|Diamond Jozu, Flower Sword, Water Buffalo, Heavy Gong|Pocket"),

  // World lore
  rq("diseases", "Name a disease, plague, or illness from One Piece.", "Five-day fevers, white towns, poisoned scales, and plague weapons.",
    "Amber Lead Syndrome, Kestia|Five-Day Disease, Sapphire Scales, Scurvy, Love Sickness|Love Hurricane, Tree Fever, Ice Oni, Mummy|Mummy Virus"),
  rq("drugs-and-chemical-weapons", "Name a drug, power-up pill, poison gas, or chemical weapon from One Piece.", "Steroids, artificial fruit, Caesar's gas, and Queen's plagues.",
    "Rumble Ball, Energy Steroid, SMILE, SAD, NHC10, Shinokuni, Koro, Sulong Drug|Mink Drug, Ice Oni, Mummy|Mummy Virus, MH5, Dance Powder, Hero Water"),
  rq("competitions-and-games", "Name a competition, tournament, or game held in One Piece.", "Pirate games, gladiator tournaments, and a god's survival game.",
    "Davy Back Fight, Corrida Colosseum, Survival Game|Enel's Survival Game, Sumo Inferno, Donut Race, Groggy Ring, Native Hunting Competition|God Valley Tournament"),
];
