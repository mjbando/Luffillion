import type { Question } from "../../questions";
import { ARC, DF, LOC, rq } from "./build";

// Ranked pool expansion (December 2026), part D: Straw Hat trivia, lore terms, arc fruits, places, and arcs.
export const POOL_EXPANSION_DEC_D: Question[] = [
  // Straw Hat trivia
  rq("straw-hat-dreams", "Name the dream of one of the Straw Hat Pirates.", "What each crewmate promised to achieve.",
    "Pirate King|Become King of the Pirates|King of the Pirates, World's Greatest Swordsman|Greatest Swordsman in the World|Greatest Swordsman, Map of the World|Draw a map of the world|World Map, Brave Warrior of the Sea|Become a brave warrior of the sea, All Blue|Find the All Blue, Cure Any Disease|Doctor who can cure any disease|Cure all diseases, True History|Learn the true history|Rio Poneglyph|Void Century, Dream Ship|Build a ship that can sail to the end of the world|Ship to the end of the world, See Laboon Again|Reunite with Laboon|Laboon, Equality Between Fish-Men and Humans|Coexistence of Fish-Men and Humans|Fish-Man Equality"),
  rq("straw-hat-loved-foods", "Name a food or drink a Straw Hat Pirate is known to love.", "Each crewmate's favorite meal or snack.",
    "Meat, Tangerines|Mikan, Sake|White Rice, Cotton Candy, Cola|Hamburgers, Milk|Tea|Takoyaki, Sea King Meat, Sandwiches, Spicy Seafood Pasta, Chocolates|Cake, Vinegar Mozuku|Fruits"),

  // Lore terms and items
  rq("japanese-terms", "Name a Japanese term used in One Piece for a title or power (like Yonko or Haki).", "Words fans use straight from the original Japanese.",
    "Haki, Yonko, Shichibukai, Akuma no Mi, Haoshoku, Kenbunshoku, Busoshoku, Rokushiki, Kairoseki, Gorosei, Tenryubito, Shinsekai, Ryuo, Meito, Tobiroppo, Akazaya, Daimyo, Shogun, Nakama"),
  rq("unique-materials", "Name a special material, substance, or plant unique to One Piece.", "Things that don't exist in our world: special stones, woods, clouds, and metals.",
    "Seastone|Sea Prism Stone|Kairoseki, Adam Wood|Treasure Tree Adam, Sunlight Tree Eve, Wapometal, Sea Cloud, Island Cloud, Pop Green, Vivre Card, Dial, Yarukiman Resin, Pyrobloin, Liquor Iron Ore, Amber Lead, Green Blood, Mother Flame, Dance Powder"),
  rq("wars-and-incidents", "Name a major war, battle, or incident in One Piece history.", "From the Void Century to the Final Saga.",
    "Battle of Marineford|Summit War|Marineford War, God Valley Incident, Ohara Incident|Buster Call on Ohara, Raid on Onigashima|Battle of Onigashima, Egghead Incident, Enies Lobby Incident|Raid on Enies Lobby, Payback War, Rocky Port Incident, Edd War, Alabasta Civil War|Alabasta Rebellion, Banaro Island Incident, Dressrosa Incident|Birdcage, Levely Incident|Reverie Incident, Sabaody Human Auction Incident, Fish-Man Island Battle, Lulusia Destruction|Destruction of Lulusia, Great Kingdom War|Void Century War"),

  // Devil Fruits by arc
  rq("fruits-whisky-peak-little-garden", "Name a Devil Fruit seen during the Whisky Peak or Little Garden Arcs.", "Baroque Works' bomber, weight-shifter, and wax artist.",
    "Gomu Gomu no Mi, Suna Suna no Mi, Hana Hana no Mi, Bomu Bomu no Mi, Kilo Kilo no Mi, Doru Doru no Mi", DF),

  // Places and arcs
  rq("egghead-places", "Name a place on Egghead Island.", "Vegapunk's future island, from the labs up top to the old town below.",
    "Labophase, Fabriophase, Punk Records, Frontier Dome, Scrap Heap|Lab Stratum, Fault", LOC),
  rq("zou-places", "Name a place on Zou.", "The Mink Tribe's home on the back of an elephant.",
    "Mokomo Dukedom, Kurau City, Whale Forest, Whale Tree, Right Belly Fortress", LOC),
  rq("arcs-celestial-dragons", "Name a story arc in which a Celestial Dragon appears.", "World Nobles at auctions, at the Reverie, and in backstory.",
    "Jaya Arc, Enies Lobby Arc, Sabaody Archipelago Arc, Marineford Arc, Post-War Arc, Fish-Man Island Arc, Dressrosa Arc, Whole Cake Island Arc, Levely Arc, Wano Country Arc, Egghead Arc, Elbaph Arc", ARC),
  rq("wano-foods", "Name a food or drink featured in Wano Country.", "Oden's namesake, millet dumplings, red-bean soup, and plenty of sake.",
    "Oden, Kibi Dango|Kibi Dumplings, Shiruko|Oshiruko|Red Bean Soup, Onigiri|Rice Ball, Sake|Binks' Sake, Soba|O-Soba, Tempura, Sukiyaki, Dango"),
  rq("big-mom-cravings", "Name a food Big Mom had an uncontrollable craving for.", "Her eating fits from childhood to Wano.",
    "Wedding Cake, Croquembouche, Shiruko|Oshiruko|Red Bean Soup, Semla, Fish-Man Island Candy|Candy, Chiffon Cake"),
  rq("arcs-straw-hat-backstories", "Name a story arc in which a Straw Hat's backstory is revealed.", "Flashbacks that explain who each crewmate is.",
    "Romance Dawn Arc, Syrup Village Arc, Baratie Arc, Arlong Park Arc, Drum Island Arc, Water 7 Arc, Enies Lobby Arc, Thriller Bark Arc, Post-War Arc, Fish-Man Island Arc, Zou Arc, Whole Cake Island Arc, Wano Country Arc", ARC),
  rq("arcs-revolutionaries", "Name a story arc in which members of the Revolutionary Army appear.", "Dragon, Ivankov, Sabo, Koala, and the army commanders.",
    "Loguetown Arc, Post-Enies Lobby Arc, Impel Down Arc, Marineford Arc, Post-War Arc, Fish-Man Island Arc, Dressrosa Arc, Zou Arc, Levely Arc, Wano Country Arc, Egghead Arc, Elbaph Arc", ARC),
  rq("arcs-zoro-big-wins", "Name a story arc in which Zoro won a major one-on-one fight.", "Sharks, spikes, steel, a giraffe, a samurai zombie, a snow woman, and a flame dragon.",
    "Romance Dawn Arc, Orange Town Arc, Syrup Village Arc, Arlong Park Arc, Whisky Peak Arc, Alabasta Arc, Skypiea Arc, Enies Lobby Arc, Thriller Bark Arc, Fish-Man Island Arc, Punk Hazard Arc, Dressrosa Arc, Wano Country Arc, Egghead Arc", ARC),
  rq("fruits-space-travel", "Name a Devil Fruit that moves people through space or time.", "Doors, mirrors, warps, paws, rooms, and a trip to the future.",
    "Ope Ope no Mi, Nikyu Nikyu no Mi, Wapu Wapu no Mi, Doa Doa no Mi, Mira Mira no Mi, Toki Toki no Mi", DF),
  rq("fruits-mind-soul", "Name a Devil Fruit that affects the mind, memories, or soul.", "Erased memories, living toys, ghostly gloom, and souls pulled out.",
    "Soru Soru no Mi, Yomi Yomi no Mi, Kage Kage no Mi, Hobi Hobi no Mi, Memo Memo no Mi, Horo Horo no Mi, Buku Buku no Mi, Kobu Kobu no Mi, Ryu Ryu no Mi, Model: Kirin, Uta Uta no Mi", DF),
  rq("fruits-serpent-dragon", "Name a Zoan Devil Fruit that turns its user into a snake, an Eastern dragon, or a giant sandworm.", "Gorgon sisters, an eight-headed shogun, an azure dragon, and an Elder's worm form.",
    "Uo Uo no Mi, Model: Seiryu, Hebi Hebi no Mi, Model: Yamata no Orochi, Hebi Hebi no Mi, Model: Anaconda, Hebi Hebi no Mi, Model: King Cobra, Sandworm, Vegapunk's Artificial Dragon Fruit", DF),
  rq("fruits-hoofed", "Name a Zoan Devil Fruit that turns its user into a hoofed animal.", "Bison, giraffes, cows, horses, zebras, and an ox-demon.",
    "Ushi Ushi no Mi, Model: Giraffe, Ushi Ushi no Mi, Model: Bison, Uma Uma no Mi, Uma Uma no Mi, Model: Pegasus, Ryu Ryu no Mi, Model: Kirin, Gyuki, Fengxi, Bakotsu, Ushi Ushi no Mi, Model: Cow, Uma Uma no Mi, Model: Zebra", DF),
  rq("fruits-fire-heat", "Name a Devil Fruit that creates fire, magma, or intense heat.", "Flames, lava, heat, and a phoenix's blue fire.",
    "Mera Mera no Mi, Magu Magu no Mi, Tori Tori no Mi, Model: Phoenix, Uo Uo no Mi, Model: Seiryu, Soru Soru no Mi, Netsu Netsu no Mi, Goro Goro no Mi", DF),
  rq("fruits-eaten-as-children", "Name a Devil Fruit that its user ate as a child.", "Luffy at seven, Robin at Ohara, a little reindeer, and a girl who never ages.",
    "Gomu Gomu no Mi, Hana Hana no Mi, Hito Hito no Mi, Ope Ope no Mi, Soru Soru no Mi, Nikyu Nikyu no Mi, Ito Ito no Mi, Mero Mero no Mi, Bara Bara no Mi, Toshi Toshi no Mi, Hobi Hobi no Mi, Kibi Kibi no Mi, Uta Uta no Mi, Giro Giro no Mi, Buki Buki no Mi, Hebi Hebi no Mi, Model: Anaconda, Hebi Hebi no Mi, Model: King Cobra, Vegapunk's Artificial Dragon Fruit", DF),
  rq("arcs-shanks", "Name a story arc in which Shanks appears.", "From Foosha Village to the coast of Elbaph.",
    "Romance Dawn Arc, Loguetown Arc, Jaya Arc, Post-Enies Lobby Arc, Marineford Arc, Post-War Arc, Levely Arc, Wano Country Arc, Egghead Arc, Elbaph Arc", ARC),
  rq("arcs-giants", "Name a story arc in which a giant appears.", "Little Garden's duelists, Enies Lobby's gatekeepers, zombies, Marineford, and Elbaph itself.",
    "Little Garden Arc, Enies Lobby Arc, Post-Enies Lobby Arc, Thriller Bark Arc, Sabaody Archipelago Arc, Marineford Arc, Post-War Arc, Punk Hazard Arc, Dressrosa Arc, Whole Cake Island Arc, Wano Country Arc, Egghead Arc, Elbaph Arc", ARC),
];
