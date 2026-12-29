import type { Hue } from "../raid/fx";
import { EATERS_MORE } from "@/data/arena/who";
/** Everything the table is dealt from: the fruits, the rivals and the questions about who ate what. Balance numbers live here. */
export type FruitId = "flame" | "ice" | "thunder" | "quake" | "dark" | "light" | "magma" | "string" | "gravity" | "room" | "phoenix" | "barrier" | "sand" | "joy" | "rubber" | "smoke" | "bloom" | "giant" | "mini" | "fury" | "slime" | "venom" | "shadow" | "love" | "tide" | "dice" | "flip" | "beast" | "bomb" | "dragon" | "blood" | "mirror" | "trade" | "nova" | "time" | "soul" | "akuma" | "band";
export type Pocket = FruitId | "stone" | "jackpot";
export type Rank = "common" | "uncommon" | "rare" | "epic" | "legendary" | "mythic" | "creator" | "celestial";
export type Style = "name" | "who" | "quick";
export interface Fruit { name: string; move: string; does: string; rank: Rank; hue: Hue; dom: number }
const h = (lo: string, mid: string, hi: string): Hue => ({ lo, mid, hi });
export const FRUITS: Record<FruitId, Fruit> = {
  flame: { name: "Flame", move: "INFERNO SERPENT", does: "Big hit, then they burn", rank: "common", hue: h("#c42a04", "#ff8a24", "#fff0b0"), dom: 0 },
  sand: { name: "Sand", move: "THIRSTING STORM", does: "Hits and drinks their health", rank: "common", hue: h("#8a5a1c", "#e8b45a", "#fff2c4"), dom: 12 },
  barrier: { name: "Barrier", move: "PERFECT WALL", does: "Blocks 220 and throws half back", rank: "uncommon", hue: h("#0a7a8a", "#3cf0e0", "#e4fffa"), dom: 10 },
  light: { name: "Light", move: "EIGHTFOLD RAY", does: "8 beams. Stronger on a streak", rank: "rare", hue: h("#c89a00", "#ffe84a", "#fffef0"), dom: 5 },
  ice: { name: "Ice", move: "ABSOLUTE ZERO", does: "Hits and freezes them solid", rank: "uncommon", hue: h("#1a5cc8", "#6ad8ff", "#f0fdff"), dom: 1 },
  phoenix: { name: "Phoenix", move: "FLAMES OF REBIRTH", does: "Heals 200 of your health", rank: "rare", hue: h("#0a52d0", "#38c8ff", "#fff4a8"), dom: 9 },
  string: { name: "String", move: "PUPPET MASTER", does: "Their answers hurt themselves", rank: "rare", hue: h("#a81c6a", "#ff7ac0", "#ffffff"), dom: 7 },
  thunder: { name: "Thunder", move: "HEAVEN'S VERDICT", does: "One huge hit from the sky", rank: "legendary", hue: h("#1a3ce8", "#5ac8ff", "#ffffff"), dom: 2 },
  magma: { name: "Magma", move: "CRIMSON RAIN", does: "Burns through any shield", rank: "legendary", hue: h("#8a0c04", "#ff4a14", "#ffd84a"), dom: 6 },
  gravity: { name: "Gravity", move: "FALLING STAR", does: "Drops a meteor. They race to stop it", rank: "epic", hue: h("#4a14a8", "#a868ff", "#f0deff"), dom: 8 },
  room: { name: "Operation", move: "SWAP ROOM", does: "Swaps health if you are behind", rank: "legendary", hue: h("#0a5aa8", "#4ab8ff", "#eafaff"), dom: 11 },
  dark: { name: "Darkness", move: "DEVOURING VOID", does: "Eats their power and hides their question", rank: "mythic", hue: h("#1c0634", "#7a2cc4", "#e4b8ff"), dom: 4 },
  quake: { name: "Quake", move: "WORLD BREAKER", does: "Cracks the sky and their screen", rank: "mythic", hue: h("#4a7ab0", "#dcf0ff", "#ffffff"), dom: 3 },
  rubber: { name: "Rubber", move: "BOUNCE BACK", does: "Their next 4 hits bounce back at them", rank: "uncommon", hue: h("#b8301c", "#ff9a6a", "#fff0d8"), dom: 21 },
  smoke: { name: "Smoke", move: "VANISHING ACT", does: "Their next 4 hits miss you", rank: "common", hue: h("#4a5468", "#b8c4d8", "#ffffff"), dom: 23 },
  bloom: { name: "Bloom", move: "GARDEN OF LIFE", does: "Heals you every second for 10 seconds", rank: "common", hue: h("#1c7a34", "#6ae85a", "#f4ffc0"), dom: 16 },
  giant: { name: "Giant", move: "TITAN STOMP", does: "You grow. Your hits do double for 10 seconds", rank: "common", hue: h("#8a4a1c", "#ffb45a", "#fff0c8"), dom: 21 },
  mini: { name: "Mini", move: "POCKET SIZE", does: "Shrinks them. Their hits do half for 12 seconds", rank: "common", hue: h("#2a7a5a", "#6affc0", "#f0fff8"), dom: 21 },
  fury: { name: "Fury", move: "HUNDRED FISTS", does: "Tap as fast as you can. Every tap is a punch", rank: "common", hue: h("#b81c1c", "#ff5a3c", "#fff0b0"), dom: 21 },
  slime: { name: "Slime", move: "GOO FLOOD", does: "Covers their questions in goo", rank: "common", hue: h("#3c7a0c", "#a4f03c", "#f4ffb0"), dom: 15 },
  venom: { name: "Venom", move: "ROYAL POISON", does: "Poison that grows until they get 3 right in a row", rank: "rare", hue: h("#5a0c7a", "#c84af0", "#f8c8ff"), dom: 15 },
  shadow: { name: "Shadow", move: "SECOND SELF", does: "Your shadow fights beside you for 11 seconds", rank: "uncommon", hue: h("#181830", "#5a5aa8", "#c8c8ff"), dom: 20 },
  love: { name: "Love", move: "HEARTBREAKER", does: "Their hits heal you for 7 seconds", rank: "rare", hue: h("#c81c5a", "#ff6aa8", "#ffe8f4"), dom: 16 },
  tide: { name: "Tide", move: "GREAT WAVE", does: "Big hit. Washes away everything bad on you", rank: "uncommon", hue: h("#0c3c9c", "#2c9cf0", "#e0fbff"), dom: 15 },
  dice: { name: "Dice", move: "ROLL OF FATE", does: "Rolls a die. 50 damage for every dot", rank: "uncommon", hue: h("#8a1c3c", "#ffe0b0", "#ffffff"), dom: 18 },
  flip: { name: "Topsy", move: "UPSIDE DOWN", does: "Turns their screen upside down", rank: "uncommon", hue: h("#0c6a7a", "#5af0f0", "#fff0a0"), dom: 18 },
  beast: { name: "Beast", move: "PRIMAL RAGE", does: "3 claws. Your hits can crit for 10 seconds", rank: "uncommon", hue: h("#7a3a0c", "#ffa03c", "#fff4d0"), dom: 17 },
  bomb: { name: "Bomb", move: "HOT POTATO", does: "Lights a bomb. Answer right to pass it on", rank: "epic", hue: h("#8a2a04", "#ffb02c", "#fff8c8"), dom: 21 },
  dragon: { name: "Dragon", move: "SKY TYRANT", does: "Giant breath. Your hits burn for 9 seconds", rank: "legendary", hue: h("#0c5a4a", "#3ce8a0", "#f0ffd8"), dom: 17 },
  blood: { name: "Blood", move: "LAST STAND", does: "The lower your health, the harder it hits", rank: "epic", hue: h("#5a0010", "#f01c3c", "#ffc8c8"), dom: 20 },
  mirror: { name: "Mirror", move: "STOLEN MOVE", does: "Uses your rival's own special attack", rank: "epic", hue: h("#4a6aa8", "#c8e4ff", "#ffffff"), dom: 19 },
  trade: { name: "Trade", move: "FAIR EXCHANGE", does: "Hits them, then swaps fruits", rank: "rare", hue: h("#9a5a04", "#ffcc3c", "#fffbe0"), dom: 18 },
  nova: { name: "Nova", move: "BORN OF THE SUN", does: "Grows a sun. Answers feed it, then it explodes", rank: "epic", hue: h("#c83c04", "#ffa81c", "#fffbe0"), dom: 22 },
  time: { name: "Time", move: "REWIND", does: "Turns your health back 12 seconds", rank: "mythic", hue: h("#1c4a8a", "#6ae0e8", "#fff0b0"), dom: 14 },
  soul: { name: "Soul", move: "SECOND LIFE", does: "If you fall, you stand back up once", rank: "mythic", hue: h("#1c5a7a", "#8af0e0", "#f0fffc"), dom: 20 },
  joy: { name: "Nika", move: "GIANT'S LAUGH", does: "The biggest hit of all, and it heals you", rank: "celestial", hue: h("#e8902a", "#ffe98c", "#ffffff"), dom: 13 },
  akuma: { name: "Akuma", move: "DOMI REVERSI", does: "Crushes them, steals half their power and flips their screen", rank: "celestial", hue: h("#4a0010", "#ff2450", "#ffc0a0"), dom: 4 },
  band: { name: "Headband", move: "LOCKED IN", does: "Ties them up and spins them out. You keep a third of your power", rank: "creator", hue: h("#1c2c74", "#ffc832", "#fffbe6"), dom: 7 },
};
export const IDS = Object.keys(FRUITS) as FruitId[];
export const RANKS: Record<Rank, { name: string; color: string; n: number }> = { common: { name: "Common", color: "#cbd8ea", n: 0 }, uncommon: { name: "Uncommon", color: "#7ae89a", n: 1 }, rare: { name: "Rare", color: "#6ac8ff", n: 2 }, epic: { name: "Epic", color: "#d08cff", n: 3 }, legendary: { name: "Legendary", color: "#ffc83c", n: 4 }, mythic: { name: "Mythic", color: "#ff7a8c", n: 5 }, creator: { name: "Creator 1/1", color: "#ffe27a", n: 5 }, celestial: { name: "Celestial", color: "#8af6ff", n: 6 } };
export const HEALTH = 1400, ROUND = 26, ROUNDS = 9, STAKES = [1, 1.15, 1.35, 1.6, 1.9, 2.3, 2.8, 3.4, 4], AWAKE = 1.5;
/** Damage when a finisher lands; the special effect is on top. */
export const POWER: Record<FruitId, number> = { flame: 110, sand: 105, barrier: 45, light: 125, ice: 100, phoenix: 40, string: 70, thunder: 195, magma: 160, gravity: 240, room: 130, dark: 120, quake: 215, joy: 278, rubber: 70, smoke: 65, bloom: 45, giant: 80, mini: 75, fury: 50, slime: 85, venom: 60, shadow: 60, love: 75, tide: 140, dice: 50, flip: 95, beast: 135, bomb: 250, dragon: 150, blood: 100, mirror: 130, trade: 110, nova: 100, time: 60, soul: 55, akuma: 225, band: 150 };
/** How full the Headband Fruit leaves its owner's power bar. With its damage, that puts it level with the Mythics. */
export const LOCKED_IN = 0.35;
/**
 * How a captain's wheel of twelve is filled, from their own fruits only. One pocket is always sea stone and three are
 * uncommon; the lines below say how often anything better gets one, and everything still open is common. The odds belong
 * to the rarity, not to the fruit: owning more fruits means more variety, never a luckier wheel.
 */
export const UNCOMMON = 3, RARE_SECOND = 0.25, CHANCE: Partial<Record<Rank, number>> = { epic: 0.4, legendary: 0.2, mythic: 0.1 }, JACKPOT_CHANCE = 0.06;
/** How often one spin puts each rarity among the three pockets a captain picks from. Checked by scripts/test-fruit-tree.ts. */
export const OFFERED: readonly (readonly [Rank | "jackpot", string])[] = [["common", "Nearly every spin"], ["uncommon", "2 in 3 spins"], ["rare", "1 in 3 spins"], ["epic", "1 in 10 spins"], ["legendary", "1 in 20 spins"], ["mythic", "1 in 40 spins"], ["jackpot", "1 in 67 spins"]];
/** Celestial fruits have to be won. Once a captain has one, it takes a common pocket on their own wheel this often. */
export const CELESTIAL_CHANCE = 0.07;
export const CELESTIALS: readonly FruitId[] = ["joy", "akuma"];
/** A creator's own fruit is on their wheel a little more often than a Mythic is on anyone's: they only have the one. */
export const CREATORS: readonly FruitId[] = ["band"], CREATOR_CHANCE = 0.2;
/** Never dealt, copied or traded to a captain who does not own it. */
export const WON: readonly FruitId[] = [...CELESTIALS, ...CREATORS];
const mixed = <T,>(L: readonly T[], R: () => number) => L.map((x) => [R(), x] as const).sort((a, b) => a[0] - b[0]).map((x) => x[1]);
export function dealWheel(bag: readonly FruitId[], won: readonly FruitId[] = [], R: () => number = Math.random): Pocket[] {
  const L: Pocket[] = ["stone"], of = (r: Rank) => mixed(bag.filter((i) => FRUITS[i].rank === r), R);
  /* Everybody that rare gets one pocket before anybody gets two; if there is nobody that rare, the next rarity down stands in. */
  const take = (r: Rank, n: number) => { const all = of(r); for (let i = 0; i < n && all.length; i++) L.push(all[i % all.length]); };
  if (R() < JACKPOT_CHANCE) L.push("jackpot"); for (const r of ["mythic", "legendary", "epic"] as const) if (R() < CHANCE[r]!) take(r, 1); take("rare", R() < RARE_SECOND ? 2 : 1); take("uncommon", UNCOMMON);
  for (const id of won) if (WON.includes(id) && R() < (CREATORS.includes(id) ? CREATOR_CHANCE : CELESTIAL_CHANCE)) L.push(id); take(of("common").length ? "common" : "uncommon", 12 - L.length);
  // The three pockets a captain picks from should be three different fruits, so doubles are kept apart.
  let best = L, clash = 99; for (let i = 0; i < 40 && clash; i++) { const w = mixed(L, R), c = w.reduce((n, p, j) => n + (p === w[(j + 1) % 12] ? 2 : 0) + (p === w[(j + 2) % 12] ? 1 : 0), 0); if (c < clash) { clash = c; best = w; } } return best;
}
/** What the jackpot offers: the three best fruits this captain owns. One they won counts only while it is on their wheel. */
export function jackpotPrizes(wheel: readonly Pocket[], bag: readonly FruitId[], won: readonly FruitId[] = [], R: () => number = Math.random): FruitId[] { return mixed([...WON.filter((i) => wheel.includes(i) && won.includes(i)), ...bag.filter((i) => !WON.includes(i))], R).sort((a, b) => RANKS[FRUITS[b].rank].n - RANKS[FRUITS[a].rank].n).slice(0, 3); }
export const HIT: Record<string, number> = { common: 24, uncommon: 31, rare: 42, epic: 58, luffillion: 90 };
export const FILL: Record<string, number> = { common: 0.2, uncommon: 0.25, rare: 0.34, epic: 0.5, luffillion: 0.8 }, /** One right pick. */ PICK_FILL = 0.17, /** What can be carried into the next round. */ CARRY = 0.25;
export const TIER_NAME: Record<string, string> = { common: "", uncommon: "NICE!", rare: "RARE!", epic: "EPIC!", luffillion: "LUFFILLION!" };
export const TIER_COLOR: Record<string, string> = { common: "#ffffff", uncommon: "#8aff9a", rare: "#6ac8ff", epic: "#d890ff", luffillion: "#ffd84a" };
export const STYLES: Record<Style, { name: string; how: string }> = { name: { name: "NAME THEM", how: "Type as many answers as you can" }, who: { name: "WHO ATE IT?", how: "Match the fruit and the pirate" }, quick: { name: "QUICK DRAW", how: "Pick fast. A miss costs you a second" } };
export interface Rival { id: string; name: string; tag: string; color: string; skill: number; hello: string; win: string[]; hurt: string[]; end: [string, string] }
export const RIVALS: readonly Rival[] = [
  { id: "bartolomeo", name: "Bartolomeo", tag: "Rookie", color: "#8ae65a", skill: 0.26, hello: "I can't believe I'm at the same table as you!", win: ["Did you see that?!", "Beginner's luck, baby!"], hurt: ["Ow! That was amazing!", "Hit me again! No, wait!"], end: ["I won?! Somebody frame this!", "An honor to lose to you!"] },
  { id: "fujitora", name: "Fujitora", tag: "Gambler", color: "#b48cff", skill: 0.6, hello: "I can't see the wheel. I can hear it, though.", win: ["The ball told me so.", "Fortune is heavy tonight."], hurt: ["Heh. A fine hand.", "I felt that one."], end: ["Luck was only ever listening.", "I never mind losing a good bet."] },
  { id: "doflamingo", name: "Doflamingo", tag: "House boss", color: "#ff7ac0", skill: 0.86, hello: "The house always wins. I am the house.", win: ["Smile! It's only everything you had.", "Dance for me."], hurt: ["You little...", "Enjoy it. I'll collect."], end: ["Clear the table. Next!", "You broke MY wheel?!"] },
];
export const PLAYERS: readonly (readonly [string, string, string])[] = [["beast-luffy", "Beast Luffy", "#d9a8ff"], ["emet", "Emet", "#ff9a5c"], ["shanks", "Shanks", "#ef8491"], ["law", "Law", "#e0c254"], ["roger", "Roger", "#f6c45a"], ["davy-jones", "Davy Jones", "#2dd4bf"]];
/** Fruit, the sprite of who ate it, and their name. */
const FIRST: readonly (readonly [string, string, string])[] = `Flame-Flame|ace|Ace
Chop-Chop|buggy|Buggy
Smoke-Smoke|smoker|Smoker
Sand-Sand|crocodile|Crocodile
Ice-Ice|aokiji|Aokiji
Rumble-Rumble|enel|Enel
Op-Op|law|Law
String-String|doflamingo|Doflamingo
Barrier-Barrier|bartolomeo|Bartolomeo
Press-Press|fujitora|Fujitora
Magma-Magma|akainu|Akainu
Glint-Glint|kizaru|Kizaru
Venom-Venom|magellan|Magellan
Flower-Flower|robin|Robin
Revive-Revive|brook|Brook
Hormone-Hormone|ivankov|Ivankov
Twinkle-Twinkle|jozu|Jozu
Tremor-Tremor|whitebeard|Whitebeard
Love-Love|boa-hancock|Hancock
Mochi-Mochi|katakuri|Katakuri
Slow-Slow|foxy|Foxy
Straw-Straw|basil-hawkins|Hawkins
Tone-Tone|scratchmen-apoo|Apoo
Castle-Castle|capone-bege|Bege
Age-Age|jewelry-bonney|Bonney
Biscuit-Biscuit|charlotte-cracker|Cracker
Lick-Lick|charlotte-perospero|Perospero
Heat-Heat|charlotte-oven|Oven
Puff-Puff|charlotte-daifuku|Daifuku
Wring-Wring|charlotte-smoothie|Smoothie
Garb-Garb|kinemon|Kin'emon
Hollow-Hollow|perona|Perona
Phoenix|marco|Marco
Giraffe|kaku|Kaku
Mammoth|jack|Jack
Pteranodon|king|King
Brachiosaurus|queen|Queen
Allosaurus|x-drake|X Drake
Wolf Guardian|yamato|Yamato
Great Buddha|sengoku|Sengoku`.split("\n").map((s) => s.split("|") as [string, string, string]);
/** Everyone who can sit at the table, and the two ways to ask about each: who ate it, and what they ate. */
export const EATERS: readonly (readonly [string, string, string])[] = [...FIRST, ...EATERS_MORE];
export interface Meal { meal: (typeof EATERS)[number]; flip: boolean; key: string }
export const MEALS: readonly Meal[] = EATERS.flatMap((meal) => [false, true].map((flip) => ({ meal, flip, key: `${meal[0]} ${flip}` })));
