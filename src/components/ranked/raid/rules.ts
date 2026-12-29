/** The Imu raid's rules: pure numbers and tables, shared by the fight, its test simulator and (later) the server. */
export type Tier = "common" | "uncommon" | "rare" | "epic" | "luffillion";
export type Move = "dodge" | "jump" | "guard" | "strike";
export type Special = "overwhelm" | "sanctuary" | "liberate" | "ward";
export type Form = 0 | 1 | 2 | 3;

export const ROUND_LIMIT = 35;
export const HEARTS = 4;
/** Her health for a crew of one to four. The owner's numbers. Over 35 rounds, simulated experts win about 3% alone and 37 to 46% as a crew of two to four; weaker crews run out of hearts long before they run out of rounds. */
export const CREW_HP = [0, 15000, 28000, 39200, 50000] as const;
export const BOSS_HP = CREW_HP[1];
/** She changes when her health drops to these shares, and no blow can skip a form. */
export const FORM_AT = [1, 0.74, 0.46, 0.18] as const;
export const TIER_DAMAGE: Record<Tier, number> = { common: 70, uncommon: 110, rare: 165, epic: 250, luffillion: 420 };
export const TIER_NAME: Record<Tier, string> = { common: "COMMON", uncommon: "UNCOMMON", rare: "RARE", epic: "EPIC", luffillion: "ONE IN A LUFFILLION" };
export const TIER_COLOR: Record<Tier, string> = { common: "#dfe9f5", uncommon: "#5fe0a0", rare: "#58b4ff", epic: "#c98aff", luffillion: "#ffd24a" };
export const ANSWER_SECONDS = [13, 12, 11, 10] as const;
export const READ_SECONDS = [3.8, 3.1, 2.7, 2.3] as const;
/** How many attacks she strings together, by form. */
export const COMBO = [1, 2, 2, 3] as const;
export const FEINT = [0, 0, 0.3, 0.4] as const;
export const SPECIAL_EVERY = 5;
export const SPECIAL_POWER = 2.6;
/** How often a special round offers a heart back. At most once in a whole raid. */
export const HEAL_CHANCE = 0.12;
export const COUNTER_DAMAGE = 60, STRIKE_DAMAGE = 130;
/** Will a turned player must gather by answering before their crew can get the chance to bring them back. */
export const WILL_NEEDED = 4;
export const TIER_WILL: Record<Tier, number> = { common: 1, uncommon: 1, rare: 2, epic: 3, luffillion: 4 };
/** How often a special round then offers that chance, how often one player can be brought back, and with how many hearts. */
export const LIBERATE_CHANCE = 0.4, MAX_RETURNS = 2, RETURN_HEARTS = 2;
export const CLASH_SECONDS = 5;

export function answerDamage(tier: Tier, speed: number, streak: number, echo: boolean, unison: boolean) {
  return Math.round(TIER_DAMAGE[tier] * (1 + 0.2 * speed) * (1 + Math.min(streak, 5) * 0.08) * (echo ? 0.5 : 1) * (unison ? 1.2 : 1));
}
export const formFor = (share: number): Form => (share > FORM_AT[1] ? 0 : share > FORM_AT[2] ? 1 : share > FORM_AT[3] ? 2 : 3);
export type Phase = "question" | "special";
export const roundKind = (round: number): Phase => (round % SPECIAL_EVERY === 0 ? "special" : "question");
/** She moves after rounds 2 and 4 of every five. */
export const imuMoves = (round: number) => round % SPECIAL_EVERY === 2 || round % SPECIAL_EVERY === 4;

export interface Attack { id: string; name: string; move: Move; cue: string; forms: readonly Form[]; heavy?: boolean }
/**
 * Every tell follows one rule, so it can be learned: LOW means jump, FROM ABOVE means dodge,
 * EVERYWHERE means guard, and a GOLD EYE is an opening to strike.
 */
export const ATTACKS: readonly Attack[] = [
  { id: "crescent", name: "Reaper's Crescent", move: "jump", cue: "Her blade drags along the floor", forms: [0, 1] },
  { id: "snare", name: "Abyss Seal", move: "jump", cue: "A seal burns under your feet", forms: [0, 1, 2] },
  { id: "tail", name: "Tail of the Abyss", move: "jump", cue: "A shadow races along the ground", forms: [2, 3] },
  { id: "trident", name: "Judgement Fall", move: "dodge", cue: "Tridents gather overhead", forms: [0, 1, 2] },
  { id: "maki", name: "Black Maki", move: "dodge", cue: "Black flame drips from above", forms: [1, 2] },
  { id: "claw", name: "Hand of the Sovereign", move: "dodge", cue: "A giant hand rises over you", forms: [3] },
  { id: "arsenal", name: "Grimoire Arsenal", move: "guard", cue: "Blades surround the whole field", forms: [0, 1, 2] },
  { id: "gaze", name: "Gaze of the Throne", move: "guard", cue: "Every eye opens at once", forms: [1, 2, 3] },
  { id: "mother", name: "Mother Flame", move: "guard", cue: "A second sun fills the sky", forms: [3], heavy: true },
  { id: "omen", name: "Omen's Maw", move: "strike", cue: "The Omen shows a gold eye", forms: [0, 1, 2] },
  { id: "swarm", name: "Blue Hour", move: "strike", cue: "Butterflies close around a gold core", forms: [0, 1] },
  { id: "heart", name: "Open Heart", move: "strike", cue: "The gold eye in her chest opens", forms: [2, 3] },
];
export const attackById = (id: string) => ATTACKS.find((a) => a.id === id)!;
export const MOVES: readonly { id: Move; name: string; rule: string }[] = [
  { id: "jump", name: "JUMP", rule: "It comes in LOW" }, { id: "dodge", name: "DODGE", rule: "It falls from ABOVE" },
  { id: "guard", name: "GUARD", rule: "It is EVERYWHERE" }, { id: "strike", name: "STRIKE", rule: "A GOLD EYE opens" },
];
export const SPECIALS: Record<Special, { name: string; what: string }> = {
  overwhelm: { name: "OVERWHELM", what: "One giant blow" }, sanctuary: { name: "SANCTUARY", what: "Rare! Get 1 heart back" },
  liberate: { name: "LIBERATE", what: "Rare! Bring a teammate back with 2 hearts" }, ward: { name: "HAKI WARD", what: "Block her next hit" },
};
export const FORMS = [
  { name: "THE EMPTY THRONE", title: "Imu, Sovereign of the World" }, { name: "THE CROWNED ABYSS", title: "Imu, Unveiled" },
  { name: "THE DEMON", title: "Imu, Reversed" }, { name: "THE DEVOURER", title: "Imu, Eater of History" },
] as const;

/** Picks her next attacks: never the same one twice running, and never the same answer three times. */
export function planCombo(form: Form, last: string[], rand: () => number): { id: string; feint: string | null }[] {
  const out: { id: string; feint: string | null }[] = [], recent = [...last];
  for (let i = 0; i < COMBO[form]; i++) {
    const lastMoves = recent.slice(-2).map((x) => attackById(x).move);
    const pool = ATTACKS.filter((a) => a.forms.includes(form) && !recent.slice(-2).includes(a.id) && !(lastMoves.length > 1 && lastMoves.every((m) => m === a.move)));
    const real = pool[Math.floor(rand() * pool.length)];
    const fakes = ATTACKS.filter((a) => a.forms.includes(form) && a.move !== real.move && a.id !== "mother");
    out.push({ id: real.id, feint: rand() < FEINT[form] ? fakes[Math.floor(rand() * fakes.length)].id : null });
    recent.push(real.id);
  }
  return out;
}
