/** The Loki raid's rules: pure numbers and tables, shared by the fight, the difficulty simulator and the server that checks a win. */
export type Tier = "common" | "uncommon" | "rare" | "epic" | "luffillion";
export type Move = "jump" | "dodge" | "guard" | "parry" | "strike";
export type Special = "blow" | "tempest" | "shatter" | "ward" | "apple";
export type Form = 0 | 1 | 2 | 3;
/** What Loki does on his turn: a string of blows to read, a trick to see through, or his storm let loose. */
export type Turn = "read" | "mirror" | "storm";

export const ROUND_LIMIT = 35;
export const HEARTS = 4;
export const BOSS_HP = 13000;
/** He evolves when his health drops to these shares, and no blow can skip a form. */
export const FORM_AT = [1, 0.87, 0.68, 0.44] as const;
export const TIERS: readonly Tier[] = ["common", "uncommon", "rare", "epic", "luffillion"];
export const TIER_DAMAGE: Record<Tier, number> = { common: 55, uncommon: 100, rare: 180, epic: 300, luffillion: 520 };
export const TIER_NAME: Record<Tier, string> = { common: "COMMON", uncommon: "UNCOMMON", rare: "RARE", epic: "EPIC", luffillion: "ONE IN A LUFFILLION" };
export const TIER_COLOR: Record<Tier, string> = { common: "#dfe9f5", uncommon: "#5fe0a0", rare: "#58b4ff", epic: "#c98aff", luffillion: "#ffd24a" };
export const QUESTION_LENGTH = 62;
export const ANSWER_SECONDS = [11, 10, 9, 8] as const;
export const READ_SECONDS = [3.2, 2.7, 2.35, 2.05] as const;
/** Blows he strings together, by form, and how often a tell is a lie. */
export const COMBO = [1, 2, 2, 3] as const;
export const FEINT = [0, 0.12, 0.28, 0.38] as const;

/** Easy answers feed the storm; rare ones calm it. When it is full he lets it go on his next breath. */
export const STORM_FULL = 6;
export const TIER_STORM: Record<Tier, number> = { common: 2, uncommon: 1, rare: 0, epic: -1, luffillion: -3 };
export const MISS_STORM = 2, SCRAPE_STORM = 1;
/** Lightning falls on three lanes: how many times, how long each mark burns, and how many lanes it takes. */
export const STORM_VOLLEYS = [5, 6, 7, 8] as const;
export const STORM_SECONDS = [1.05, 0.9, 0.78, 0.68] as const;
export const STORM_DOUBLE = [0.25, 0.5, 0.7, 0.85] as const;
export const STORM_MAX_HITS = 2, STORM_FLAWLESS = 320;

/** He splits in three and trades places. Only the real one is worth hitting. */
export const MIRROR_CHANCE = [0.25, 0.4, 0.4, 0.3] as const;
export const MIRROR_SWAPS = [3, 4, 5, 6] as const;
export const MIRROR_SWAP_SECONDS = [0.62, 0.52, 0.44, 0.37] as const;
export const MIRROR_PICK_SECONDS = 3, MIRROR_DAMAGE = 300;

/** Caught by the frost: the runes have to be broken in the order they are written. */
export const FREEZE_RUNES = [3, 4, 5, 5] as const;
export const FREEZE_SECONDS = 4.2;

/** Hammer against haki, at every change of form: each blow has to be met on the beat. */
export const CLASH_BEATS = [0, 5, 6, 7] as const;
export const CLASH_GAP = [0, 0.95, 0.82, 0.7] as const;
export const CLASH_PERFECT = 0.085, CLASH_GOOD = 0.19, CLASH_NEED = 0.6, CLASH_DAMAGE = 0.025;

export const SPECIAL_EVERY = 5;
export const BLOW_POWER = 2.5;
/** Tempest: as many answers to one question as you can give, each hitting for this share. */
export const TEMPEST_POWER = 0.8, TEMPEST_MAX = 4;
export const SHATTER_POWER = 1.4, SHATTER_ROUNDS = 4;
export const APPLE_CHANCE = 0.12;
export const COUNTER_DAMAGE = 70, STRIKE_DAMAGE = 150, PARRY_DAMAGE = 110;
/** At the very end only an answer this rare can finish him. Anything less and he pulls himself back up. */
export const FINISH_TIERS: readonly Tier[] = ["rare", "epic", "luffillion"];
export const FINISH_SECONDS = 9, FINISH_HEAL = 0.05;

export function answerDamage(tier: Tier, speed: number, streak: number, power = 1) {
  return Math.round(TIER_DAMAGE[tier] * (1 + 0.2 * speed) * (1 + Math.min(streak, 5) * 0.08) * power);
}
/** The least health he can be knocked down to in this form. */
export const floorOf = (form: Form, maxHp = BOSS_HP) => (form < 3 ? Math.ceil(maxHp * FORM_AT[form + 1]) : 0);
export const isSpecial = (round: number) => round % SPECIAL_EVERY === 0;
/** He moves after rounds 2 and 4 of every five, and whenever his storm is full. */
export const lokiMoves = (round: number) => round % SPECIAL_EVERY === 2 || round % SPECIAL_EVERY === 4;
export function planTurn(form: Form, storm: number, lastTurn: Turn | "", rand: () => number): Turn {
  if (storm >= STORM_FULL) return "storm";
  return lastTurn !== "mirror" && rand() < MIRROR_CHANCE[form] ? "mirror" : "read";
}

/** `move` is the best answer, `alt` one that keeps you standing but feeds his storm. */
export interface Attack { id: string; name: string; move: Move; alt: Move | null; cue: string; forms: readonly Form[]; heavy?: boolean; freeze?: boolean }
/**
 * Every tell follows one rule, so it can be learned: LOW means jump, FROM ABOVE means dodge, EVERYWHERE means guard,
 * STRAIGHT AT YOU means parry, and GOLD is an opening to attack.
 */
export const ATTACKS: readonly Attack[] = [
  { id: "chain", name: "Gleipnir's Lash", move: "jump", alt: "guard", cue: "His chains scrape along the ice", forms: [0, 1] },
  { id: "hammer", name: "Iron Thunder: One Hammer", move: "dodge", alt: "parry", cue: "The hammer climbs over your head", forms: [0, 1, 2] },
  { id: "rush", name: "Giant's Rush", move: "parry", alt: "dodge", cue: "He lowers his horns at you", forms: [0, 1, 2] },
  { id: "roar", name: "Roar of the Accursed Prince", move: "guard", alt: null, cue: "His haki fills the whole field", forms: [0, 1, 2] },
  { id: "stuck", name: "Overswing", move: "strike", alt: "guard", cue: "His hammer is stuck in the ice!", forms: [0, 1] },
  { id: "frost", name: "Niflheim", move: "jump", alt: null, cue: "Frost races along the ground", forms: [1, 2], freeze: true },
  { id: "squirrel", name: "Ratatoskr Unleashed", move: "parry", alt: "guard", cue: "The hammer wakes up and leaps", forms: [1, 2] },
  { id: "icicle", name: "Fimbulwinter", move: "dodge", alt: "guard", cue: "Spears of ice hang overhead", forms: [1, 2] },
  { id: "throwh", name: "Returning Thunder", move: "parry", alt: "jump", cue: "He winds up to throw", forms: [1, 2] },
  { id: "wings", name: "Wings over Midgard", move: "guard", alt: null, cue: "Black wings close around you", forms: [2, 3] },
  { id: "tail", name: "Níðhöggr's Coil", move: "jump", alt: "guard", cue: "A tail sweeps under the mist", forms: [2, 3] },
  { id: "scale", name: "Bared Heart", move: "strike", alt: "guard", cue: "A scale is loose: gold beneath it", forms: [2, 3] },
  { id: "talon", name: "Talon of the Root", move: "dodge", alt: null, cue: "A claw blots out the sky", forms: [3] },
  { id: "bite", name: "World Gnawer", move: "parry", alt: "dodge", cue: "His jaws drop straight at you", forms: [3], heavy: true },
  { id: "breath", name: "Thunder World", move: "guard", alt: null, cue: "Lightning gathers in his throat", forms: [3], heavy: true },
  { id: "roots", name: "Burning Roots", move: "jump", alt: "dodge", cue: "The ice splits, fire under it", forms: [3] },
  { id: "branch", name: "Fall of Yggdrasil", move: "dodge", alt: null, cue: "A burning branch breaks loose", forms: [3] },
];
export const attackById = (id: string) => ATTACKS.find((a) => a.id === id)!;
export const MOVES: readonly { id: Move; name: string; rule: string }[] = [
  { id: "jump", name: "JUMP", rule: "It comes LOW" }, { id: "dodge", name: "DODGE", rule: "It falls from ABOVE" }, { id: "guard", name: "GUARD", rule: "It is EVERYWHERE" },
  { id: "parry", name: "PARRY", rule: "STRAIGHT at you" }, { id: "strike", name: "ATTACK", rule: "GOLD opens" },
];
export const SPECIALS: Record<Special, { name: string; what: string }> = {
  blow: { name: "HEAVEN SPLITTER", what: "One giant blow, 2.5 times the damage" },
  tempest: { name: "TEMPEST", what: `Up to ${TEMPEST_MAX} answers, and every one hits` },
  shatter: { name: "SCALE BREAKER", what: `Hit 40% harder for ${SHATTER_ROUNDS} rounds` },
  ward: { name: "RUNE WARD", what: "Block his next hit and calm the storm" },
  apple: { name: "GOLDEN APPLE", what: "Rare! Get 1 heart back" },
};
export const FORMS = [
  { name: "THE CHAINED PRINCE", title: "Loki, bound under the World Tree" }, { name: "THE HAMMER WAKES", title: "Loki, lord of thunder and frost" },
  { name: "DRAGON-BLOODED", title: "Loki, half a man and half a nightmare" }, { name: "NÍÐHÖGGR", title: "The dragon that eats the World Tree" },
] as const;

/** Three choices on a special round: the two big attacks, and one that keeps you alive. */
export function dealSpecials(healed: boolean, hurt: boolean, rand: () => number): Special[] {
  return ["blow", "tempest", !healed && hurt && rand() < APPLE_CHANCE ? "apple" : rand() < 0.5 ? "shatter" : "ward"];
}
/** Picks his next blows: none he used lately, and never the same answer three times running. */
export function planCombo(form: Form, last: readonly string[], rand: () => number): { id: string; feint: string | null }[] {
  const out: { id: string; feint: string | null }[] = [], recent = [...last];
  for (let i = 0; i < COMBO[form]; i++) {
    const lately = recent.slice(-4), moves = recent.slice(-2).map((x) => attackById(x).move);
    const open = ATTACKS.filter((a) => a.forms.includes(form) && !(moves.length > 1 && moves.every((m) => m === a.move)) && a.id !== recent[recent.length - 1]), fresh = open.filter((a) => !lately.includes(a.id)), pool = fresh.length ? fresh : open;
    const real = pool[Math.floor(rand() * pool.length)], fakes = ATTACKS.filter((a) => a.forms.includes(form) && a.move !== real.move && !a.heavy && a.id !== real.id);
    out.push({ id: real.id, feint: rand() < FEINT[form] ? fakes[Math.floor(rand() * fakes.length)].id : null }); recent.push(real.id);
  }
  return out;
}
/** Which lanes the lightning takes next. One lane is always left, and it is never the one it left last time twice over. */
export function planStorm(form: Form, rand: () => number): number[][] {
  const out: number[][] = []; let safe = [1, 1];
  for (let i = 0; i < STORM_VOLLEYS[form]; i++) {
    let free = Math.floor(rand() * 3); if (safe[0] === free && safe[1] === free) free = (free + 1 + Math.floor(rand() * 2)) % 3; safe = [safe[1], free];
    const hit = [0, 1, 2].filter((l) => l !== free); out.push(rand() < STORM_DOUBLE[form] ? hit : [hit[Math.floor(rand() * 2)]]);
  }
  return out;
}

/** What a page has to hand in with a win: every answer that landed. The server grades them again. */
export interface Landed { q: string; a: string; r: number }
/** The most damage the answers in a report could have done, plus the most every parry, trick and clash could add. */
export function mostDamage(L: readonly { tier: Tier; r: number }[], rounds: number) {
  const by = new Map<number, Tier[]>(); for (const x of L) by.set(x.r, [...(by.get(x.r) ?? []), x.tier]);
  let d = 0; for (const [r, t] of by) d += isSpecial(r) ? Math.max(answerDamage(t[0], 1, 5, BLOW_POWER * SHATTER_POWER), ...[t.reduce((s, x) => s + answerDamage(x, 1, 5, TEMPEST_POWER * SHATTER_POWER), 0)]) : answerDamage(t[0], 1, 5, SHATTER_POWER);
  const fed = L.reduce((s, x) => s + Math.max(0, TIER_STORM[x.tier]), 0) + MISS_STORM * Math.max(0, rounds - by.size), storms = Math.ceil(fed / STORM_FULL) + 1, turns = Math.ceil(rounds * 0.4);
  return d + turns * 480 + Math.ceil(storms * 0.6) * STORM_FLAWLESS * SHATTER_POWER + 3 * CLASH_DAMAGE * BOSS_HP;
}
