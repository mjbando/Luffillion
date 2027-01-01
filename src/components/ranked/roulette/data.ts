import type { Hue } from "../raid/fx";
import { EATERS_MORE } from "@/data/arena/who";
/** Everything the table is dealt from: the fruits, the rivals and the questions about who ate what. Balance numbers live here. */
export type FruitId = "flame" | "ice" | "thunder" | "quake" | "dark" | "light" | "magma" | "string" | "gravity" | "room" | "phoenix" | "barrier" | "sand" | "joy" | "rubber" | "smoke" | "bloom" | "giant" | "mini" | "fury" | "slime" | "venom" | "shadow" | "love" | "tide" | "dice" | "flip" | "beast" | "bomb" | "dragon" | "blood" | "mirror" | "trade" | "nova" | "time" | "soul" | "akuma" | "band"
  | "chop" | "spring" | "kilo" | "spike" | "wax" | "snow" | "bubble" | "swamp" | "munch" | "slow" | "biscuit" | "door" | "gas" | "magnet" | "diamond" | "mochi" | "paw" | "forest" | "leopard" | "float" | "hobby" | "thorn" | "mammoth" | "buddha" | "homie" | "orochi" | "wolf" | "azure" | "qilin" | "age" | "nidhogg";
export type Pocket = FruitId | "stone" | "jackpot";
export type Rank = "common" | "uncommon" | "rare" | "epic" | "legendary" | "mythic" | "creator" | "celestial";
export type Style = "name" | "who" | "quick";
export interface Fruit { name: string; move: string; does: string; rank: Rank; hue: Hue; dom: number }
const h = (lo: string, mid: string, hi: string): Hue => ({ lo, mid, hi });
export const FRUITS: Record<FruitId, Fruit> = {
  flame: { name: "Flame", move: "FIRE FIST", does: "A fist of fire. They keep burning, and your hits burn them too", rank: "mythic", hue: h("#c42a04", "#ff8a24", "#fff0b0"), dom: 0 },
  sand: { name: "Sand", move: "THIRSTING STORM", does: "Hits and drinks their health", rank: "common", hue: h("#8a5a1c", "#e8b45a", "#fff2c4"), dom: 12 },
  barrier: { name: "Barrier", move: "PERFECT WALL", does: "A wall that blocks 130 and throws half back", rank: "rare", hue: h("#0a7a8a", "#3cf0e0", "#e4fffa"), dom: 10 },
  light: { name: "Light", move: "EIGHTFOLD RAY", does: "8 beams. Stronger on a streak", rank: "rare", hue: h("#c89a00", "#ffe84a", "#fffef0"), dom: 5 },
  ice: { name: "Ice", move: "ABSOLUTE ZERO", does: "Hits and freezes them solid", rank: "common", hue: h("#1a5cc8", "#6ad8ff", "#f0fdff"), dom: 1 },
  phoenix: { name: "Phoenix", move: "FLAMES OF REBIRTH", does: "Heals 190 of your health", rank: "epic", hue: h("#0a52d0", "#38c8ff", "#fff4a8"), dom: 9 },
  string: { name: "String", move: "PUPPET MASTER", does: "Their answers hurt themselves", rank: "uncommon", hue: h("#a81c6a", "#ff7ac0", "#ffffff"), dom: 7 },
  thunder: { name: "Thunder", move: "HEAVEN'S VERDICT", does: "One huge hit from the sky, and it shorts out their power", rank: "legendary", hue: h("#1a3ce8", "#5ac8ff", "#ffffff"), dom: 2 },
  magma: { name: "Magma", move: "CRIMSON RAIN", does: "Burns through any shield and keeps burning", rank: "legendary", hue: h("#8a0c04", "#ff4a14", "#ffd84a"), dom: 6 },
  gravity: { name: "Gravity", move: "FALLING STAR", does: "Drops a meteor. They race to stop it", rank: "epic", hue: h("#4a14a8", "#a868ff", "#f0deff"), dom: 8 },
  room: { name: "Operation", move: "SWAP ROOM", does: "Cuts any shield. Swaps health if behind, heals you if ahead", rank: "legendary", hue: h("#0a5aa8", "#4ab8ff", "#eafaff"), dom: 11 },
  dark: { name: "Darkness", move: "DEVOURING VOID", does: "Eats all their power, feeds it to you and hides their question", rank: "mythic", hue: h("#1c0634", "#7a2cc4", "#e4b8ff"), dom: 4 },
  quake: { name: "Quake", move: "WORLD BREAKER", does: "Shatters any shield, cracks the sky and their screen", rank: "mythic", hue: h("#4a7ab0", "#dcf0ff", "#ffffff"), dom: 3 },
  rubber: { name: "Rubber", move: "BOUNCE BACK", does: "Their next 3 hits bounce back at them", rank: "uncommon", hue: h("#b8301c", "#ff9a6a", "#fff0d8"), dom: 21 },
  smoke: { name: "Smoke", move: "VANISHING ACT", does: "Hits, then their next 2 hits miss you", rank: "common", hue: h("#4a5468", "#b8c4d8", "#ffffff"), dom: 23 },
  bloom: { name: "Bloom", move: "GARDEN OF LIFE", does: "Heals you every second for 8 seconds", rank: "common", hue: h("#1c7a34", "#6ae85a", "#f4ffc0"), dom: 16 },
  giant: { name: "Giant", move: "TITAN STOMP", does: "You grow. Your hits do double for 10 seconds", rank: "common", hue: h("#8a4a1c", "#ffb45a", "#fff0c8"), dom: 21 },
  mini: { name: "Mini", move: "POCKET SIZE", does: "Shrinks them. Their hits do half for 10 seconds", rank: "common", hue: h("#2a7a5a", "#6affc0", "#f0fff8"), dom: 21 },
  fury: { name: "Fury", move: "HUNDRED FISTS", does: "Tap as fast as you can. Every tap is a punch", rank: "common", hue: h("#b81c1c", "#ff5a3c", "#fff0b0"), dom: 21 },
  slime: { name: "Slime", move: "GOO FLOOD", does: "Covers their questions in goo", rank: "common", hue: h("#3c7a0c", "#a4f03c", "#f4ffb0"), dom: 15 },
  venom: { name: "Venom", move: "ROYAL POISON", does: "Poison that grows until they get 3 right in a row", rank: "rare", hue: h("#5a0c7a", "#c84af0", "#f8c8ff"), dom: 15 },
  shadow: { name: "Shadow", move: "SECOND SELF", does: "Your shadow fights beside you for 11 seconds", rank: "uncommon", hue: h("#181830", "#5a5aa8", "#c8c8ff"), dom: 20 },
  love: { name: "Love", move: "HEARTBREAKER", does: "Their hits heal you for 8 seconds", rank: "epic", hue: h("#c81c5a", "#ff6aa8", "#ffe8f4"), dom: 16 },
  tide: { name: "Tide", move: "GREAT WAVE", does: "Big hit. Washes away everything bad on you", rank: "uncommon", hue: h("#0c3c9c", "#2c9cf0", "#e0fbff"), dom: 15 },
  dice: { name: "Dice", move: "ROLL OF FATE", does: "Rolls a die. 48 damage for every dot", rank: "uncommon", hue: h("#8a1c3c", "#ffe0b0", "#ffffff"), dom: 18 },
  flip: { name: "Topsy", move: "UPSIDE DOWN", does: "Turns their screen upside down", rank: "rare", hue: h("#0c6a7a", "#5af0f0", "#fff0a0"), dom: 18 },
  beast: { name: "Beast", move: "PRIMAL RAGE", does: "3 claws. Your hits can crit for 10 seconds", rank: "uncommon", hue: h("#7a3a0c", "#ffa03c", "#fff4d0"), dom: 17 },
  bomb: { name: "Bomb", move: "HOT POTATO", does: "Hits, then hands them a bomb. It hurts you only half as much", rank: "uncommon", hue: h("#8a2a04", "#ffb02c", "#fff8c8"), dom: 21 },
  dragon: { name: "Dragon", move: "SKY TYRANT", does: "Giant breath. Your hits burn for 12 seconds", rank: "legendary", hue: h("#0c5a4a", "#3ce8a0", "#f0ffd8"), dom: 17 },
  blood: { name: "Blood", move: "LAST STAND", does: "The lower your health, the harder it hits", rank: "epic", hue: h("#5a0010", "#f01c3c", "#ffc8c8"), dom: 20 },
  mirror: { name: "Mirror", move: "STOLEN MOVE", does: "Uses your rival's own special, half again as strong", rank: "epic", hue: h("#4a6aa8", "#c8e4ff", "#ffffff"), dom: 19 },
  trade: { name: "Trade", move: "FAIR EXCHANGE", does: "Hits them, then swaps fruits", rank: "uncommon", hue: h("#9a5a04", "#ffcc3c", "#fffbe0"), dom: 18 },
  nova: { name: "Nova", move: "BORN OF THE SUN", does: "Grows a sun. Answers feed it, then it explodes", rank: "epic", hue: h("#c83c04", "#ffa81c", "#fffbe0"), dom: 22 },
  time: { name: "Time", move: "REWIND", does: "Stops time. They freeze while your health turns back 12 seconds", rank: "mythic", hue: h("#1c4a8a", "#6ae0e8", "#fff0b0"), dom: 14 },
  soul: { name: "Soul", move: "SECOND LIFE", does: "Hits them, and if you fall you stand back up once", rank: "legendary", hue: h("#1c5a7a", "#8af0e0", "#f0fffc"), dom: 20 },
  joy: { name: "Nika", move: "GIANT'S LAUGH", does: "The biggest hit of all. It heals you, and your next 3 hits do double", rank: "celestial", hue: h("#e8902a", "#ffe98c", "#ffffff"), dom: 13 },
  akuma: { name: "Akuma", move: "DOMI REVERSI", does: "Crushes them, steals half their power and flips their screen", rank: "celestial", hue: h("#4a0010", "#ff2450", "#ffc0a0"), dom: 4 },
  band: { name: "Headband", move: "LOCKED IN", does: "Ties them up and spins them out. You keep a third of your power", rank: "creator", hue: h("#1c2c74", "#ffc832", "#fffbe6"), dom: 7 },
  chop: { name: "Chop", move: "CHOP-CHOP FESTIVAL", does: "Hits, then their next 2 hits miss you", rank: "common", hue: h("#1c4c9c", "#48b0e8", "#fff4ea"), dom: 21 },
  spring: { name: "Spring", move: "SPRING HOPPER", does: "Hits and jumps your streak up by 5", rank: "common", hue: h("#5a6484", "#d6dff0", "#ffffff"), dom: 21 },
  kilo: { name: "Kilo", move: "TEN TON PRESS", does: "Hits harder the healthier they are", rank: "common", hue: h("#a8641c", "#ffb42c", "#fff6c8"), dom: 21 },
  spike: { name: "Spike", move: "STINGER STEP", does: "Their next 3 hits prick them back", rank: "common", hue: h("#3c2470", "#a48ae0", "#f0e8ff"), dom: 21 },
  wax: { name: "Wax", move: "CANDLE CHAMPION", does: "Hits and gives you a wax shield", rank: "common", hue: h("#8478b8", "#e0dcff", "#ffffff"), dom: 13 },
  snow: { name: "Snow", move: "WHITEOUT", does: "Hits and freezes away some of their power", rank: "common", hue: h("#5c98cc", "#bfe6ff", "#ffffff"), dom: 12 },
  bubble: { name: "Bubble", move: "FOAM PARTY", does: "Their power fills half as fast for 11 seconds", rank: "uncommon", hue: h("#c0489c", "#ff9ae0", "#fff0fc"), dom: 15 },
  swamp: { name: "Swamp", move: "BOTTOMLESS BOG", does: "Pulls some of their power into yours", rank: "uncommon", hue: h("#33441a", "#7c9438", "#e8ffa0"), dom: 20 },
  munch: { name: "Munch", move: "DINNER TIME", does: "Eats everything good on them and heals you", rank: "uncommon", hue: h("#54607c", "#a8b4c8", "#ffffff"), dom: 10 },
  slow: { name: "Slow", move: "SLOW BEAM", does: "Their power can't fill for 6 seconds", rank: "common", hue: h("#6c28a8", "#d08cff", "#fbf0ff"), dom: 14 },
  biscuit: { name: "Biscuit", move: "COOKIE KNIGHT", does: "Hits, shields you and heals you a little", rank: "rare", hue: h("#7c4414", "#ecb468", "#fff4d8"), dom: 18 },
  door: { name: "Door", move: "AIR DOOR", does: "Comes from behind, straight past any shield", rank: "uncommon", hue: h("#0c4438", "#58d0a0", "#eafff4"), dom: 11 },
  gas: { name: "Gas", move: "SMILING CLOUD", does: "Chokes them for 9 seconds", rank: "rare", hue: h("#4c1c78", "#b880ec", "#fff0ff"), dom: 23 },
  magnet: { name: "Magnet", move: "IRON TITAN", does: "Hits harder every round", rank: "uncommon", hue: h("#8c1c3c", "#ff6a7c", "#eaf0ff"), dom: 2 },
  diamond: { name: "Diamond", move: "BRILLIANT RUSH", does: "You take half damage for 10 seconds", rank: "rare", hue: h("#1c7cb8", "#8ce8ff", "#ffffff"), dom: 19 },
  mochi: { name: "Mochi", move: "DOUGH BARRAGE", does: "Your next 3 hits do double", rank: "rare", hue: h("#a86c60", "#ffd8c8", "#ffffff"), dom: 21 },
  paw: { name: "Paw", move: "PAW CANNON", does: "Hands back the pain you just took", rank: "rare", hue: h("#8c1430", "#ff7a8c", "#fff0f2"), dom: 5 },
  forest: { name: "Forest", move: "THIRSTY GROVE", does: "Roots drink their health for 10 seconds", rank: "epic", hue: h("#14401c", "#48b850", "#e4ffb0"), dom: 16 },
  leopard: { name: "Leopard", move: "SIX KING FANG", does: "Big hit. Your hits can crit for 9 seconds", rank: "epic", hue: h("#7c4c0c", "#f4c050", "#fff8d8"), dom: 3 },
  float: { name: "Float", move: "ISLAND FALL", does: "Drops an island. No specials for them for 8 seconds", rank: "epic", hue: h("#4c3c8c", "#a894e8", "#f0ecff"), dom: 8 },
  hobby: { name: "Hobby", move: "TOY BOX", does: "Turns them into a toy: weak hits and no specials", rank: "epic", hue: h("#a81c64", "#ff7ac0", "#fff0b0"), dom: 18 },
  thorn: { name: "Thorn", move: "BRIAR GARDEN", does: "Every hit they land hurts them for 10 seconds", rank: "epic", hue: h("#5c0c1c", "#e02848", "#e4ffd0"), dom: 20 },
  mammoth: { name: "Mammoth", move: "LAST STAMPEDE", does: "Tramples them, and you stay huge for 10 seconds", rank: "epic", hue: h("#5c3820", "#c88448", "#fff4d8"), dom: 12 },
  buddha: { name: "Buddha", move: "GOLDEN PALM", does: "Huge shockwave, and you take half damage for 10 seconds", rank: "legendary", hue: h("#a86410", "#ffc83c", "#fffbe0"), dom: 5 },
  homie: { name: "Homie", move: "SUN AND STORM", does: "A sun and a storm hit together, and take their life for you", rank: "legendary", hue: h("#a83c0c", "#ffa024", "#fff4c8"), dom: 22 },
  orochi: { name: "Orochi", move: "EIGHT HEADS", does: "8 bites, and every one feeds you", rank: "legendary", hue: h("#3c1c68", "#a068dc", "#ffe8a0"), dom: 17 },
  wolf: { name: "Wolf", move: "FROST HOWL", does: "Freezes them solid and shields you in ice", rank: "legendary", hue: h("#2864a8", "#a8ecff", "#ffffff"), dom: 1 },
  azure: { name: "Azure", move: "TYRANT'S BREATH", does: "A dragon burns through any shield, and your hits burn too", rank: "mythic", hue: h("#143c8c", "#48a0ff", "#ffe8a0"), dom: 2 },
  qilin: { name: "Qilin", move: "DREAM'S END", does: "A long sleep for them while you heal", rank: "mythic", hue: h("#6c2ca8", "#e8a0ff", "#fff0ff"), dom: 16 },
  age: { name: "Age", move: "DISTANT FUTURE", does: "Awakens you, and makes them old and weak", rank: "mythic", hue: h("#a83c78", "#ffa8d8", "#fff4fb"), dom: 14 },
  nidhogg: { name: "Nidhoggr", move: "WORLD EATER", does: "Black lightning that keeps burning. Halves their power and stops their specials", rank: "celestial", hue: h("#0c1034", "#5c7cff", "#d8fbff"), dom: 2 },
};
export const IDS = Object.keys(FRUITS) as FruitId[];
export const RANKS: Record<Rank, { name: string; color: string; n: number }> = { common: { name: "Common", color: "#cbd8ea", n: 0 }, uncommon: { name: "Uncommon", color: "#7ae89a", n: 1 }, rare: { name: "Rare", color: "#6ac8ff", n: 2 }, epic: { name: "Epic", color: "#d08cff", n: 3 }, legendary: { name: "Legendary", color: "#ffc83c", n: 4 }, mythic: { name: "Mythic", color: "#ff7a8c", n: 5 }, creator: { name: "Creator 1/1", color: "#ffe27a", n: 5 }, celestial: { name: "Celestial", color: "#8af6ff", n: 6 } };
export const HEALTH = 1400, ROUND = 26, ROUNDS = 9, STAKES = [1, 1.15, 1.35, 1.6, 1.9, 2.3, 2.8, 3.4, 4], AWAKE = 1.5;
/** Damage when a finisher lands; the special effect is on top. Rarities come from real matches played by scripts/measure-fruits.ts, and scripts/test-fruit-balance.ts keeps every rarity ahead of the one below it. */
export const POWER: Record<FruitId, number> = {
  sand: 72, ice: 70, smoke: 62, bloom: 25, giant: 45, mini: 85, fury: 45, slime: 65, chop: 75, spring: 105, kilo: 65, spike: 45, wax: 60, snow: 100, slow: 95,
  string: 110, rubber: 15, shadow: 85, tide: 150, dice: 48, beast: 125, bomb: 330, trade: 125, bubble: 115, swamp: 105, munch: 95, door: 160, magnet: 155,
  barrier: 40, light: 145, venom: 115, flip: 110, biscuit: 60, gas: 115, diamond: 115, mochi: 115, paw: 75,
  phoenix: 40, gravity: 250, love: 95, blood: 105, mirror: 130, nova: 130, forest: 45, leopard: 215, float: 205, hobby: 170, thorn: 190, mammoth: 175,
  thunder: 270, magma: 245, dragon: 250, soul: 145, buddha: 210, homie: 180, orochi: 190, wolf: 155, room: 190,
  flame: 330, dark: 180, quake: 385, time: 75, azure: 320, qilin: 175, age: 305,
  band: 275,
  joy: 345, akuma: 370, nidhogg: 355,
};
/** What each finisher does besides its damage. Lengths are in seconds, health in points, power as a share of a full bar. */
export interface Extra { burn?: number; freeze?: number; strung?: number; dark?: number; crack?: number; goo?: number; flip?: number; mini?: number; venom?: number; charm?: number; soap?: number; slow?: number; gas?: number; leech?: number; pin?: number; thorn?: number; prick?: number; drain?: number; steal?: number; heal?: number; shield?: number; bounce?: number; dodge?: number; regen?: number; giant?: number; shade?: number; crit?: number; ember?: number; tough?: number; boost?: number; combo?: number; gauge?: number; pierce?: 1 }
export const EXTRA: Partial<Record<FruitId, Extra>> = {
  sand: { heal: 60 }, smoke: { dodge: 2 }, bloom: { regen: 8 }, giant: { giant: 10 }, mini: { mini: 10 }, slime: { goo: 8 }, chop: { dodge: 2 }, spring: { combo: 5 }, spike: { prick: 3 }, wax: { shield: 70 }, snow: { drain: 0.25 },
  barrier: { shield: 130 }, ice: { freeze: 5 }, rubber: { bounce: 3 }, shadow: { shade: 11 }, flip: { flip: 8 }, beast: { crit: 10 }, bubble: { soap: 11 }, swamp: { steal: 0.25 }, munch: { heal: 60 }, slow: { slow: 6 }, biscuit: { shield: 60, regen: 3 }, door: { pierce: 1 },
  phoenix: { heal: 190 }, string: { strung: 6 }, venom: { venom: 1 }, love: { charm: 8 }, gas: { gas: 9 }, diamond: { tough: 10 }, mochi: { boost: 3 }, forest: { leech: 10 },
  leopard: { crit: 9 }, float: { pin: 8 }, hobby: { mini: 9, pin: 7 }, thorn: { thorn: 10 }, mammoth: { giant: 10 },
  thunder: { slow: 4 }, magma: { burn: 9, pierce: 1 }, dragon: { ember: 12 }, buddha: { tough: 10 }, homie: { heal: 130 }, orochi: { heal: 120 }, wolf: { freeze: 5, shield: 80 },
  flame: { burn: 10, ember: 10 }, dark: { steal: 1, dark: 8 }, quake: { crack: 8, pierce: 1 }, time: { freeze: 4 }, azure: { burn: 6, ember: 8, pierce: 1 }, qilin: { freeze: 7, regen: 8 }, age: { mini: 10 }, band: { gauge: 0.35 },
  joy: { heal: 80, boost: 3 }, akuma: { steal: 0.5, flip: 7 }, nidhogg: { drain: 0.5, pin: 8, burn: 7 },
};
/** How full the Headband Fruit leaves its owner's power bar. With its damage, that puts it level with the Mythics. */
export const LOCKED_IN = EXTRA.band!.gauge!;
/**
 * How a captain's wheel of twelve is filled, from their own fruits only. One pocket is always sea stone and at least three
 * are uncommon; the lines below say how often anything better gets one, and everything still open is common. The more fruits
 * of a rarity somebody owns, the likelier that rarity is: [with their first one, with every one the tree grows].
 */
export const UNCOMMON = 3, LUCK = { uncommon: [0, 0.6], rare: [0.25, 0.55], epic: [0.4, 0.6], legendary: [0.2, 0.3], mythic: [0.1, 0.16], celestial: [0.06, 0.06] } as const, JACKPOT_CHANCE = 0.06;
/** The share of wheels with a pocket of this rarity, or for uncommon and rare, with one more than they always have. */
export function chanceOf(r: keyof typeof LUCK, bag: readonly FruitId[]): number {
  const n = bag.filter((i) => FRUITS[i].rank === r && !WON.includes(i)).length, all = IDS.filter((i) => FRUITS[i].rank === r && !WON.includes(i)).length, [lo, hi] = LUCK[r];
  return n ? lo + ((hi - lo) * Math.min(1, (n - 1) / Math.max(1, all - 1))) : 0;
}
/** One spin in how many offers this rarity, for a captain with these fruits. Null when they own none. Checked by scripts/test-fruit-tree.ts. */
export function spinsFor(r: Exclude<keyof typeof LUCK, "uncommon">, bag: readonly FruitId[], won: readonly FruitId[] = []): number | null {
  const own = chanceOf(r, bag), pockets = own + (r === "rare" && own ? 0.94 : 0) + won.filter((i) => FRUITS[i].rank === r).length * CELESTIAL_CHANCE;
  return pockets ? Math.round(12 / (3 * pockets)) : null;
}
/** How often one spin puts each rarity among the three pockets a captain picks from: with one fruit of it, then with all of them. Checked by scripts/test-fruit-tree.ts. */
export const OFFERED: readonly (readonly [Rank | "jackpot", string])[] = [["common", "Most spins"], ["uncommon", "2 in 3 spins"], ["rare", "1 in 3 spins"], ["epic", "1 in 10, up to 1 in 7"], ["legendary", "1 in 20, up to 1 in 13"], ["mythic", "1 in 40, up to 1 in 25"], ["celestial", "1 in 67 spins"], ["jackpot", "1 in 67 spins"]];
/** Celestial fruits have to be won. Once a captain has one, it takes a common pocket on their own wheel this often. */
export const CELESTIAL_CHANCE = 0.07;
export const CELESTIALS: readonly FruitId[] = ["joy", "akuma"];
/** A creator's own fruit is on their wheel a little more often than a Mythic is on anyone's: they only have the one. */
export const CREATORS: readonly FruitId[] = ["band"], CREATOR_CHANCE = 0.2;
/** The Flame Fruit is a Colosseum prize: it never grows on the tree, and only a captain who won it is ever dealt it. */
export const PRIZES: readonly FruitId[] = ["flame"];
/** Never grown, and never dealt to a captain who does not own it. */
export const WON: readonly FruitId[] = [...CELESTIALS, ...CREATORS, ...PRIZES];
const mixed = <T,>(L: readonly T[], R: () => number) => L.map((x) => [R(), x] as const).sort((a, b) => a[0] - b[0]).map((x) => x[1]);
// Preserve the draw when possible. More than four copies cannot fit three
// spaces apart on a twelve-pocket wheel. Fill excess from owned low tiers.
function separatePockets(draw: Pocket[], bag: readonly FruitId[]): Pocket[] {
  const counts = new Map<Pocket, number>();
  const extras: number[] = [];
  const wheel = draw.slice();
  for (const [i, p] of wheel.entries()) {
    const n = counts.get(p) ?? 0;
    if (n === 4) extras.push(i);
    else counts.set(p, n + 1);
  }
  for (const i of extras) {
    const next = bag.filter(p => (counts.get(p) ?? 0) < 4)
      .sort((a, b) => RANKS[FRUITS[a].rank].n - RANKS[FRUITS[b].rank].n)[0];
    if (!next) return draw;
    wheel[i] = next;
    counts.set(next, (counts.get(next) ?? 0) + 1);
  }
  // Search in order of scarcity, checking both joins around the ball.
  const out: Pocket[] = [];
  function place(): boolean {
    const i = out.length;
    if (i === 12) return true;
    const choices = [...counts.keys()].sort((a, b) => counts.get(b)! - counts.get(a)!);
    for (const p of choices) {
      const n = counts.get(p)!;
      if (!n || p === out[i - 1] || p === out[i - 2] ||
          (i >= 10 && p === out[0]) || (i === 11 && p === out[1])) continue;
      out.push(p);
      counts.set(p, n - 1);
      if (place()) return true;
      out.pop();
      counts.set(p, n);
    }
    return false;
  }
  // Rotate the repaired sequence to keep the most frequent fruit off a fixed slot.
  if (!place()) return draw;
  const start = out.indexOf(wheel[0]);
  return [...out.slice(start), ...out.slice(0, start)];
}
export function dealWheel(bag: readonly FruitId[], won: readonly FruitId[] = [], R: () => number = Math.random): Pocket[] {
  const L: Pocket[] = ["stone"], of = (r: Rank) => mixed(bag.filter((i) => FRUITS[i].rank === r), R);
  /* Everybody that rare gets one pocket before anybody gets two; if there is nobody that rare, the next rarity down stands in. */
  const take = (r: Rank, n: number) => { const all = of(r); for (let i = 0; i < n && all.length; i++) L.push(all[i % all.length]); };
  if (R() < JACKPOT_CHANCE) L.push("jackpot"); for (const r of ["celestial", "mythic", "legendary", "epic"] as const) if (R() < chanceOf(r, bag)) take(r, 1); take("rare", R() < chanceOf("rare", bag) ? 2 : 1); take("uncommon", UNCOMMON + (R() < chanceOf("uncommon", bag) ? 1 : 0));
  for (const id of won) if (WON.includes(id) && R() < (CREATORS.includes(id) ? CREATOR_CHANCE : CELESTIAL_CHANCE)) L.push(id); take(of("common").length ? "common" : "uncommon", 12 - L.length);
  // The three pockets a captain picks from should be three different fruits, so doubles are kept apart.
  let best = L, clash = 99; for (let i = 0; i < 40 && clash; i++) { const w = mixed(L, R), c = w.reduce((n, p, j) => n + (p === w[(j + 1) % 12] ? 2 : 0) + (p === w[(j + 2) % 12] ? 1 : 0), 0); if (c < clash) { clash = c; best = w; } } return clash ? separatePockets(best, bag) : best;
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
