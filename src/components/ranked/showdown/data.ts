/** Execution Grounds (saved as "showdown"): two pirates, one very big cannon. Say an answer and it swings to the other one. */
export type Move = "guns" | "smoke" | "light" | "ice" | "magma" | "meteor" | "ball" | "roots";
export interface Commander { id: string; name: string; move: Move; attack: string; twist: string; color: string; line: string; hue: string }
export const COMMANDERS: readonly Commander[] = [
  { id: "koby", name: "KOBY", move: "guns", attack: "SCATTER SHOT", twist: "No tricks. Just a very big cannon.", color: "#7cc8ff", hue: "blue", line: "Ready… I'm sorry about this!" },
  { id: "smoker", name: "SMOKER", move: "smoke", attack: "WHITE OUT", twist: "The smoke hides the fuse. Listen for it.", color: "#dce6f0", hue: "white", line: "You won't see it coming." },
  { id: "kizaru", name: "KIZARU", move: "light", attack: "SPEED OF LIGHT", twist: "Every answer burns an extra second off the next fuse.", color: "#ffe45a", hue: "gold", line: "Ohhh, scary, scary." },
  { id: "aokiji", name: "AOKIJI", move: "ice", attack: "ICE AGE", twist: "Your question freezes. Tap to crack it.", color: "#8ae8ff", hue: "blue", line: "Let's cool this down." },
  { id: "akainu", name: "AKAINU", move: "magma", attack: "GREAT ERUPTION", twist: "The question burns up after every pass.", color: "#ff6a3c", hue: "fire", line: "I'll burn this out by the root." },
  { id: "fujitora", name: "FUJITORA", move: "meteor", attack: "FALLING STARS", twist: "The question comes one word at a time.", color: "#c08aff", hue: "violet", line: "The sky is heavy tonight." },
  { id: "sentomaru", name: "SENTOMARU", move: "ball", attack: "WRECKING BALL", twist: "The ball grows with every pass. After 7 it can take 2 lives.", color: "#ffb45a", hue: "gold", line: "Load the big one." },
  { id: "ryokugyu", name: "RYOKUGYU", move: "roots", attack: "KILLER FOREST", twist: "The roots drink your haki.", color: "#7ae86a", hue: "green", line: "The forest is thirsty." },
];
export const HEARTS = 3, LOUD: Record<string, number> = { common: 0.17, uncommon: 0.23, rare: 0.33, epic: 0.48, luffillion: 0.75 };
/** Every right answer cools the bomb. The next captain gets a fresh fuse, but a shorter one each time, down to the floor. */
export const FUSE = { start: 10, shrink: 0.9, floor: 2.6, fresh: 1.5 };
export const fuseFor = (answers: number) => Math.max(FUSE.floor, FUSE.start * FUSE.shrink ** answers);
/** How many seconds a rarer answer burns off the fuse your rival gets. */
export const BURN: Record<string, number> = { common: 0, uncommon: 0.5, rare: 1.3, epic: 2.4, luffillion: 4 };
export const PUSH: Record<string, number> = { common: 0.16, uncommon: 0.2, rare: 0.27, epic: 0.36, luffillion: 0.55 };
export const BERRY: Record<string, number> = { common: 12, uncommon: 25, rare: 60, epic: 150, luffillion: 400 };
export const TIER_NAME: Record<string, string> = { common: "", uncommon: "UNCOMMON", rare: "RARE!", epic: "EPIC!", luffillion: "LUFFILLION!!" };
export const TIER_COLOR: Record<string, string> = { common: "#e8f0ff", uncommon: "#6af0a0", rare: "#62c0ff", epic: "#e08aff", luffillion: "#ffd84a" };
export interface Rival { id: string; name: string; tag: string; color: string; skill: number; think: number; blank: number; hello: string; pass: string[]; hit: string[]; end: [string, string] }
export const RIVALS: readonly Rival[] = [
  { id: "perona", name: "Perona", tag: "Rookie", color: "#8ae65a", skill: 0.3, think: 3.9, blank: 0.2, hello: "I don't even want to be here!", pass: ["You have it!", "Not me! Him!", "Horo horo!"], hit: ["My umbrella!", "That was so not cute!"], end: ["Horo horo! Bye-bye!", "This is the worst day ever!"] },
  { id: "katakuri", name: "Katakuri", tag: "Veteran", color: "#e8c070", skill: 0.56, think: 2.9, blank: 0.11, hello: "I already know what you'll say.", pass: ["I saw that coming.", "Yours.", "Too slow."], hit: ["I didn't see that…", "Impressive."], end: ["You did well.", "The future changed."] },
  { id: "kaido", name: "Kaido", tag: "Emperor", color: "#ff7a8a", skill: 0.76, think: 2.15, blank: 0.055, hello: "A cannon? That's all?", pass: ["WORORORO!", "Catch!", "Boring!"], hit: ["That tickled!", "Now it's a party!"], end: ["Another day I didn't die.", "At last! Somebody fun!"] },
];
export const PLAYERS: readonly (readonly [string, string, string])[] = [["luffy", "Luffy", "#ff5a4a"], ["zoro", "Zoro", "#5ae08a"], ["whitebeard", "Whitebeard", "#ffe08a"], ["roger", "Roger", "#ff6a7a"], ["rocks-d-xebec", "Rocks", "#6a9cff"], ["beast-luffy", "Beast Luffy", "#d9a8ff"], ["afro-luffy", "Afro Luffy", "#ffb84a"], ["colosseum-lucy", "Lucy", "#f43f5e"], ["davy-jones", "Davy Jones", "#2dd4bf"], ["emet", "Emet", "#ff9a5c"], ["celestial-imu", "Imu", "#ff4a6e"], ["celestial-loki", "Loki", "#c98aff"], ["celestial-king-harald", "King Harald", "#8ae0ff"], ["celestial-kong", "Kong", "#ffb060"], ["celestial-ryuma", "Ryuma", "#5af0e0"]];
/** The last blow. Classic's own finishers, plus the big finishes that belong to one captain. */
export interface Finish { id: string; name: string; who?: string; film?: string; title?: string; at?: number; /** Played instead of the captain's usual film while this victory animation is equipped. */ victory?: string }
export const FINISHES: readonly Finish[] = [
  { id: "default", name: "Into the sea" }, { id: "drown", name: "Drown" }, { id: "plank", name: "Walk the Plank" }, { id: "cannon", name: "Cannon Shot" }, { id: "colosseum-boxing", name: "K.O.", who: "afro-luffy" }, { id: "colosseum-thor-elephant", name: "Thor Elephant", who: "colosseum-lucy" }, { id: "summon-kraken", name: "Summon the Kraken" },
  { id: "film-luffy", name: "Heaven’s Judgment", who: "beast-luffy", film: "beast-luffy", at: 11.6 }, { id: "film-emet", name: "Joy Boy’s Final Gift", who: "emet", film: "emet", at: 13.95 }, { id: "film-imu", name: "Domi Reversi", who: "celestial-imu", film: "imu", at: 15.1 }, { id: "film-loki", name: "Ragnarök", who: "celestial-loki", film: "loki", at: 12 }, { id: "film-loki-world", name: "Ragnir: Worldbreaker", who: "celestial-loki", film: "loki-world", at: 16.1, victory: "world-breaker" }, { id: "film-harald", name: "Verdict of the World Tree", who: "celestial-king-harald", film: "king-harald", at: 12.6 }, { id: "film-kong", name: "Heaven’s Iron Gavel", who: "celestial-kong", film: "kong", at: 12.6 }, { id: "film-ryuma", name: "Requiem of the Last Dragon", who: "celestial-ryuma", film: "ryuma", at: 13.2 },
];
/** The big finish of a captain: the one they equipped, or else the one that came with them. */
export const finishOf = (who: string, victory?: string | null): Finish | undefined => FINISHES.find((f) => f.who === who && !!f.victory && f.victory === victory) ?? FINISHES.find((f) => f.who === who && !f.victory);
