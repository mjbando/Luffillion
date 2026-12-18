import { CHEST_CHARACTERS, chestCharacterById, type ChestCharacter, type ChestCharacterId } from "./chest-characters";
import { colosseumGladiatorById, isColosseumGladiatorId, type ColosseumGladiatorId } from "./colosseum-gladiators";

// One unique, permanent cosmetic recruit per achievement. Luffy is always free.
export const PLAYABLE_CHARACTERS = [
  { id: "luffy", name: "Monkey D. Luffy", shortName: "Luffy", epithet: "Straw Hat Captain", achievementId: null, grade: "Starter", color: "#f49c81", detail: "Your original captain. Always ready to set sail." },
  { id: "chopper", name: "Tony Tony Chopper", shortName: "Chopper", epithet: "Cotton Candy Lover", achievementId: "first-voyage", grade: "Crew", color: "#f59fca", detail: "A little reindeer with a big dream. Blue hat, antlers, and tiny hooves." },
  { id: "zoro", name: "Roronoa Zoro", shortName: "Zoro", epithet: "Pirate Hunter", achievementId: "perfect-run", grade: "Crew", color: "#8bda83", detail: "Green hair, a haramaki sash, and three swords. Don't let him navigate." },
  { id: "sanji", name: "Vinsmoke Sanji", shortName: "Sanji", epithet: "Black Leg", achievementId: "no-mistakes", grade: "Elite", color: "#e9c876", detail: "A sharp black suit and a golden fringe, for a perfectly executed voyage." },
  { id: "nami", name: "Nami", shortName: "Nami", epithet: "Cat Burglar", achievementId: "daily-dedication", grade: "Crew", color: "#fbac64", detail: "Orange hair and her blue Clima-Tact. Your course is in good hands." },
  { id: "usopp", name: "Usopp", shortName: "Usopp", epithet: "Brave Warrior of the Sea", achievementId: "rookie-pirate", grade: "Crew", color: "#cfb78b", detail: "Goggles, a long nose, and a trusty slingshot. Ten voyages worth of stories." },
  { id: "robin", name: "Nico Robin", shortName: "Robin", epithet: "Devil Child", achievementId: "encyclopedia", grade: "Elite", color: "#b69eea", detail: "An archaeologist in a blue jacket, with a book full of secrets." },
  { id: "jinbe", name: "Jinbe", shortName: "Jinbe", epithet: "Knight of the Sea", achievementId: "grand-line-explorer", grade: "Elite", color: "#77c8e9", detail: "Blue skin, tusks, and an orange kimono. A veteran of the Grand Line." },
  { id: "ace", name: "Portgas D. Ace", shortName: "Ace", epithet: "Fire Fist", achievementId: "one-in-a-luffillion", grade: "Elite", color: "#ff9562", detail: "An orange hat, red beads, and a little fire in his hand. A reward for a truly rare pull." },
  { id: "law", name: "Trafalgar Law", shortName: "Law", epithet: "Surgeon of Death", achievementId: "rising-supernova", grade: "Legendary", color: "#e0c254", detail: "Spotted hat, yellow coat, and Kikoku. An exceptional recruit for an exceptional score." },
  { id: "rayleigh", name: "Silvers Rayleigh", shortName: "Rayleigh", epithet: "Dark King", achievementId: "deep-lore", grade: "Legendary", color: "#9ce3ce", detail: "Silver hair, round glasses, and a green cloak. The reward for a scholar of pirate lore." },
  { id: "whitebeard", name: "Edward Newgate", shortName: "Whitebeard", epithet: "The Strongest Man", achievementId: "yonko-status", grade: "Legendary", color: "#e9dcba", detail: "An enormous white coat, a crescent moustache, and Murakumogiri." },
  { id: "shanks", name: "Shanks", shortName: "Shanks", epithet: "Red-Haired Emperor", achievementId: "laugh-tale", grade: "Legendary", color: "#ef8491", detail: "Red hair, a black cape, and Gryphon. A fitting welcome to the final island." },
  { id: "kaido", name: "Kaido", shortName: "Kaido", epithet: "The Strongest Creature", achievementId: "unstoppable", grade: "Mythic", color: "#b694f6", detail: "Great horns, a purple sash, and a spiked kanabo. Thirty days of unstoppable resolve." },
  { id: "roger", name: "Gol D. Roger", shortName: "Roger", epithet: "King of the Pirates", achievementId: "pirate-king", grade: "Mythic", color: "#f6c45a", detail: "A red captain's coat, gold epaulettes, and the Pirate King's unmistakable moustache." },
  { id: "gear-5", name: "Luffy · Gear 5", shortName: "Gear 5 Luffy", epithet: "Warrior of Liberation", achievementId: "the-will-of-d", grade: "Mythic", color: "#e5c3ff", detail: "Cloud-white hair, a flowing smoke scarf, and a fearless grin. The ultimate 100-voyage reward." },
  { id: "koleniko", name: "Koleniko", shortName: "Koleniko", epithet: "The Barnacle Horror", achievementId: null, grade: "Epic", color: "#a3a380", detail: "A cursed barnacle horror from the deep: spiked barnacle crown, barnacle-covered face, and a snarl of teeth. Season 1 Battle Pass Exclusive." },
  { id: "maccus", name: "Maccus", shortName: "Maccus", epithet: "First Mate of the Dutchman", achievementId: null, grade: "Legendary", color: "#38bdf8", detail: "Hammerhead first mate of the Flying Dutchman: barnacle-armored shoulders, sea-logged officer's coat, and notched boarding cutlass. Season 1 Battle Pass Exclusive." },
  { id: "davy-jones", name: "Davy Jones", shortName: "Davy Jones", epithet: "Lord of the Locker", achievementId: null, grade: "Mythic", color: "#2dd4bf", detail: "Cursed sovereign of the abyss: writhing tentacle beard, barnacle coat, giant crab claw, and sea-forged cutlass. 1-of-1 Season 1 Battle Pass Exclusive." },
  { id: "zunesha", name: "Zunesha", shortName: "Zunesha", epithet: "Millennial Wanderer", achievementId: null, grade: "Epic", color: "#38bdf8", detail: "The ancient towering elephant carrying Mokomo Dukedom across the New World mists for a thousand years. Season 2 Battle Pass Exclusive." },
  { id: "emet", name: "Emet", shortName: "Emet", epithet: "Iron Giant of the Void Century", achievementId: null, grade: "Legendary", color: "#e09f3e", detail: "Colossal ancient horned iron giant bearing Joy Boy's sealed Conqueror's Haki Knot within his boiler chest. Season 2 Battle Pass Exclusive." },
  { id: "beast-luffy", name: "Luffy · Beast Form", shortName: "Beast Luffy", epithet: "Warrior of the Storm", achievementId: null, grade: "Mythic", color: "#fbbf24", detail: "Fierce primal simian awakening wielding jagged storm-lightning lances and a flaming cloud shield. Season 2 Battle Pass Exclusive." },
  { id: "nika", name: "Sun God Nika", shortName: "Nika", epithet: "Warrior of Liberation", achievementId: null, grade: "Mythic", color: "#fde047", detail: "The joyful Sun God of ancient legend, leaping across the dawn with spear, blade, and the Drums of Liberation. Season 2 Battle Pass Exclusive." },
  { id: "gear-6", name: "Monkey D. Luffy · Gear 6", shortName: "Gear 6 Luffy", epithet: "Dawn Emperor", achievementId: null, grade: "Creator", color: "#f2c56b", detail: "A one-of-a-kind form with flame-white hair, a crimson coat, and golden Haki lightning. Exclusive to the creator." },
] as const;

export const SEASON1_PASS_EXCLUSIVE_IDS: ReadonlySet<string> = new Set(["koleniko", "maccus", "davy-jones"]);
export const SEASON2_PASS_EXCLUSIVE_IDS: ReadonlySet<string> = new Set(["zunesha", "emet", "beast-luffy", "nika"]);
export const ALL_PASS_EXCLUSIVE_IDS: ReadonlySet<string> = new Set([
  ...SEASON1_PASS_EXCLUSIVE_IDS,
  ...SEASON2_PASS_EXCLUSIVE_IDS,
]);

export type AchievementCharacterId = (typeof PLAYABLE_CHARACTERS)[number]["id"];
/** Every player-equippable character: achievement recruits plus the chest-only roster. */
export type CharacterId = AchievementCharacterId | ChestCharacterId;
/** Every battle/portrait character, including NPC Corrida Colosseum gladiators. */
export type BattleCharacterId = CharacterId | ColosseumGladiatorId;
export type AchievementCharacter = (typeof PLAYABLE_CHARACTERS)[number];
export type PlayableCharacter = AchievementCharacter | ChestCharacter;
export const DEFAULT_CHARACTER: CharacterId = "luffy";
const ALL_CHARACTERS: readonly PlayableCharacter[] = [...PLAYABLE_CHARACTERS, ...CHEST_CHARACTERS];
export function isAchievementCharacterId(id: unknown): id is AchievementCharacterId {
  return typeof id === "string" && PLAYABLE_CHARACTERS.some(character => character.id === id);
}
export function isCharacterId(id: unknown): id is CharacterId {
  return isAchievementCharacterId(id) || Boolean(chestCharacterById(id));
}
export function isBattleCharacterId(id: unknown): id is BattleCharacterId {
  return isCharacterId(id) || isColosseumGladiatorId(id);
}
export function isChestCharacter(character: PlayableCharacter): character is ChestCharacter {
  return "chestOnly" in character;
}
export function characterById(id: string | null | undefined): PlayableCharacter {
  const found = ALL_CHARACTERS.find(character => character.id === id);
  if (found) return found;
  const gladiator = colosseumGladiatorById(id);
  if (gladiator) {
    return {
      id: gladiator.id as unknown as AchievementCharacterId,
      name: gladiator.name,
      shortName: gladiator.shortName,
      epithet: gladiator.epithet,
      achievementId: null,
      grade: gladiator.rarity === "mythic" ? "Mythic" : "Elite",
      color: gladiator.color,
      detail: gladiator.detail,
    } as unknown as PlayableCharacter;
  }
  return PLAYABLE_CHARACTERS[0];
}
export function characterReward(achievementId: string): AchievementCharacter | undefined {
  return PLAYABLE_CHARACTERS.find(character => character.achievementId === achievementId);
}
