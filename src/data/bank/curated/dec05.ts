import type { Question } from "../../questions";
import { C, D } from "./names";

// An isolated voyage snapshot. Sources used for the event-specific questions:
// Straw hat wearers: https://onepiece.fandom.com/wiki/Straw_Hat (manga ch. 1, 81, 114, 314, 515, 603, 912).
// Inherited fruit powers: https://onepiece.fandom.com/wiki/SBS_Volume_114, https://onepiece.fandom.com/wiki/Gomu_Gomu_no_Mi,
// https://onepiece.fandom.com/wiki/Ryu_Ryu_no_Mi,_Model:_Nidh%C3%B6ggr, manga ch. 1067 (replica),
// ch. 1118 (Bonney), ch. 831, 871 (Brulee), and ch. 476 (Oars).
// East Blue fights: https://onepiece.fandom.com/wiki/Syrup_Village_Arc, https://onepiece.fandom.com/wiki/Chapter_94,
// https://onepiece.fandom.com/wiki/Chapter_100 and https://onepiece.fandom.com/wiki/Momoo.
// Crew names: https://onepiece.fandom.com/wiki/Category:Pirate_Crews and the individual crew pages.
// Bonney's Egghead powers: https://onepiece.fandom.com/wiki/Toshi_Toshi_no_Mi and Egghead arc.
// Heights: https://listfist.com/list-of-one-piece-characters-by-height; Tontatta: https://onepiece.fandom.com/wiki/Tontatta_Tribe.
// Named Tontatta and Charlotte Normande without individual measurements are included based on depicted stature, not invented measurements.
const characters = (keys: string[]) => keys.map((key) => D[key] ?? key);

export const DAILY_DEC_05: Question[] = [
  {
    id: "daily-dec05-straw-hat-wearers",
    prompt: "Name a character who has worn Luffy's actual straw hat in the manga.",
    hint: "The same hat Roger wore and Shanks gave Luffy; previous owners count too.",
    matchAs: C,
    tiers: {
      common: characters(["Luffy", "Nami", "Shanks"]),
      uncommon: characters(["Roger"]),
      rare: characters(["Usopp", "Robin"]),
      epic: characters(["Tama"]),
      luffillion: characters(["SweetPea"]),
    },
  },
  {
    id: "daily-dec05-marine-pirate",
    prompt: "Name a character who has belonged to both the Marines and a pirate crew.",
    hint: "Past members, undercover agents, and involuntary crew members count; manga canon only.",
    matchAs: C,
    tiers: {
      common: characters(["Koby", "Aokiji"]),
      uncommon: characters(["Drake", "Corazon"]),
      rare: characters(["Jango"]),
      epic: characters(["Vergo"]),
      luffillion: ["Diez Barrels|Barrels"],
    },
  },
  {
    id: "daily-dec05-fruit-succession",
    prompt: "Name a character whose Devil Fruit ability was also used by another identified character.",
    hint: "Successive users, the artificial dragon fruit and fruit-power imitations count. Named characters or distinctive titles only; no Green Blood copies.",
    matchAs: C,
    tiers: {
      common: characters(["Luffy", "Ace", "Sabo", "Whitebeard", "Blackbeard"]),
      uncommon: characters(["JoyBoy", "Loki", "BigMom", "Shiryu", "Perona", "Kid", "Kaido"]),
      rare: characters(["BonClay", "Bartolomeo", "Absalom", "Mr5", "Momonosuke", "Bonney"]),
      epic: [...characters(["Higurashi", "Semimaru", "Brulee", "Caesar", "Oars"]), "Mother Carmel|Carmel|Caramel", "Captain John|John", "Ganzui", "Warrior God|The Warrior God|God of War"],
      luffillion: ["Gil Bastar|Gill Bastar"],
    },
  },
  {
    id: "daily-dec05-east-blue-victories",
    prompt: "Name an East Blue Saga opponent defeated by Zoro, Sanji, or Usopp.",
    hint: "Named manga opponents defeated by any of those three, alone or with help.",
    matchAs: C,
    tiers: {
      common: characters(["Hatchan", "Jango"]),
      uncommon: characters(["Tashigi", "Kuroobi", "Chew"]),
      rare: characters(["Cabaji", "Morgan", "Fullbody", "Momoo"]),
      epic: characters(["Buchi", "Nezumi"]),
      luffillion: characters(["Sham"]),
    },
  },
  {
    id: "daily-dec05-named-captain-crews",
    prompt: "Name a pirate crew whose name includes a past or present captain's name or epithet.",
    hint: "Name the crew, not the captain. The Straw Hat Pirates and named pretend crews count; manga and Vivre Cards only.",
    matchAs: "crews",
    tiers: {
      common: ["Straw Hat Pirates|Straw Hats|Mugiwara Pirates", "Roger Pirates", "Whitebeard Pirates", "Blackbeard Pirates", "Red Hair Pirates|Red-Haired Pirates", "Big Mom Pirates", "Beast Pirates|Beasts Pirates|Animal Kingdom Pirates", "Buggy Pirates"],
      uncommon: ["Kid Pirates|Kidd Pirates", "Arlong Pirates", "Donquixote Pirates", "Bonney Pirates", "Foxy Pirates", "Alvida Pirates", "Krieg Pirates|Krieg Pirate Armada|Don Krieg Pirates|Don Krieg Pirate Armada"],
      rare: ["Rocks Pirates", "Hawkins Pirates", "Drake Pirates", "Caribou Pirates", "Bellamy Pirates", "Brownbeard Pirates", "Bluejam Pirates", "Barto Club|Bartolomeo Club|Barto Pirates|Bartolomeo Pirates", "Ideo Pirates", "Usopp Pirates"],
      epic: ["Masira Pirates", "Shoujou Pirates|Shojo Pirates", "Macro Pirates", "Roshio Pirates", "Peachbeard Pirates", "Gyro Pirates", "Golden Lion Pirates|Shiki Pirates", "Gecko Pirates", "Barrels Pirates", "Sasaki Pirates", "Who's-Who Pirates|Whos Who Pirates", "Candy Pirates", "Gally Pirates", "A O Pirates|A.O. Pirates", "Maelstrom Spider Pirates|Whirl Spider Pirates|Spider Whirlwind Pirates|Squard Pirates", "Little Pirates", "Colon Pirates|Collun Pirates"],
      luffillion: ["Polo Pirates"],
    },
  },
  {
    id: "daily-dec05-bonney-age",
    prompt: "Name a character whose apparent age Bonney changed on Egghead.",
    hint: "During the Egghead incident, including the departing ship. Her own transformations and people made younger or older count.",
    matchAs: C,
    tiers: {
      common: characters(["Luffy", "Bonney"]),
      uncommon: characters(["Chopper", "Jinbe"]),
      rare: characters(["Vegapunk", "Doll"]),
      epic: characters(["Bluegrass"]),
      luffillion: characters(["Pomsky"]),
    },
  },
  {
    id: "daily-dec05-under-three-feet",
    prompt: "Name a One Piece character under 3 feet tall.",
    hint: "Use their usual stature: 3 feet is 91.44 cm. Named animals and Tontatta count; temporary transformations and childhood versions of taller characters don't.",
    matchAs: C,
    tiers: {
      common: characters(["Chopper"]), // 90 cm
      uncommon: [D.Leo, "Mansherry|Manshelly|Princess Mansherry|Princess Manshelly", D.Chouchou], // 23, 20 and 40 cm
      rare: ["Pappag|Pappagu|Monsieur Pappag|Monsieur Pappagu", ...characters(["Toko", "Wicca", "Gancho", "Hattori"]), "Buckingham Stussy|Miss Buckingham Stussy|Miss Buckin|Buckin|Miss Bakkin|Bakkin"], // Pappag 50 cm, Toko 89 cm, Hattori 25 cm, Buckin 68 cm
      epic: [...characters(["Kabu", "Bian"]), "Bomba", "Rampo", "Flapper", "Bobomba", "Maujii", "Nubon", "Inhel", "Cotton", "Baxcon", "Daikon", "Chao", "Eikon", "Chicory", "Grabar", "Tarara", "Charlotte Normande|Normande"],
      luffillion: ["Pellini"],
    },
  },
];
