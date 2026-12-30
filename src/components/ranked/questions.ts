import type { Question } from "@/data/questions";
import { arenaQuestions, QUICK_MORE } from "@/lib/arena-questions";
import { MOVERS } from "@/data/arena/who";
import { QUICK } from "./davyback/data";

/** A multiple-choice question: right answer first, faces when the answers are pirates. */
export interface Pick { ask: string; from: readonly string[]; faces?: readonly string[]; key: string }
const shuffled = <T,>(L: readonly T[], R: () => number) => L.map((x) => [R(), x] as const).sort((a, b) => a[0] - b[0]).map((x) => x[1]);
const mark = (s: string) => { let h = 2166136261; for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619); return (h >>> 0).toString(36); };

// ---------- remembering what was asked ----------
/** What this captain has been asked lately, oldest first. Kept on the device, so a new match starts on something new. */
export type Seen = Record<string, string[]>;
const SHELF = "lf-asked", KEEP: Record<string, number> = { name: 400, pick: 500, eat: 130, dark: 130, pair: 100, word: 220, event: 4 };
function load(): Seen { try { const d = JSON.parse(localStorage.getItem(SHELF) ?? "{}"); return d && typeof d === "object" && !Array.isArray(d) ? d : {}; } catch { return {}; } }
/** The part of it another captain needs, short enough to send. */
export function recent(kinds: readonly string[]): Seen { const d = load(); return Object.fromEntries(kinds.map((k) => [k, (Array.isArray(d[k]) ? d[k] : []).slice(-(KEEP[k] ?? 100))])); }
const clean = (x: unknown): string[] => (Array.isArray(x) ? x.filter((y): y is string => typeof y === "string" && y.length < 9).slice(-600) : []);
function remember(kind: string, key: string) { try { const d = load(), L = (Array.isArray(d[kind]) ? d[kind] : []).filter((x) => x !== key); L.push(key); d[kind] = L.slice(-(KEEP[kind] ?? 100)); localStorage.setItem(SHELF, JSON.stringify(d)); } catch { /* private window: it just forgets */ } }

/**
 * One pile of questions. Nothing comes up twice until the whole pile has been through, and whatever either captain
 * saw longest ago comes before anything they saw recently. Two captains with the same dice get the same pile.
 */
export class Deck<T> {
  private at = 0; private L: T[]; private base: T[]; private keys: Map<T, string>;
  constructor(private kind: string, all: readonly T[], name: (x: T) => string, R: () => number) { this.keys = new Map(all.map((x) => [x, mark(name(x))])); this.L = this.base = shuffled(all, R); this.sort([recent([kind])]); }
  /** Puts fresh questions first for everyone at the table. */
  sort(seen: readonly (Seen | undefined)[]) {
    const age = new Map<string, number>(); for (const s of seen) { const L = clean(s?.[this.kind]); L.forEach((k, i) => { const old = L.length - i; age.set(k, Math.min(age.get(k) ?? Infinity, old)); }); }
    const of = (x: T) => age.get(this.keys.get(x)!) ?? 1e9; this.L = this.base.map((x, i) => [of(x), i, x] as const).sort((a, b) => b[0] - a[0] || a[1] - b[1]).map((x) => x[2]); this.at = 0;
  }
  next(): T { const x = this.L[this.at++ % this.L.length]; remember(this.kind, this.keys.get(x)!); return x; }
  get size() { return this.L.length; }
}

/** Attacks a second pirate on the list has used too, so that pirate is never offered as a wrong answer. */
const ALSO: Record<string, readonly string[]> = { "Fire Fist": ["Sabo"], "Thunder Bagua": ["Yamato"], "Newkama Kenpo": ["Bon Clay"] };
let picks: Pick[] | null = null;
export function allPicks(): Pick[] {
  if (picks) return picks; const said = new Set<string>(), L: Pick[] = [];
  for (const [ask, ...from] of [...QUICK, ...QUICK_MORE]) { if (said.has(ask)) continue; said.add(ask); L.push({ ask, from, key: ask }); }
  // Every named attack is its own question. The wrong pirates are the same for both captains.
  MOVERS.forEach(([name, face, moves], i) => moves.forEach((m, j) => { const wrong: (typeof MOVERS)[number][] = []; for (let k = 1; wrong.length < 3; k++) { const x = MOVERS[(i + 1 + ((j * 13 + k * 11 + i * 3) % (MOVERS.length - 1))) % MOVERS.length]; if (x[0] !== name && !ALSO[m]?.includes(x[0]) && !wrong.includes(x)) wrong.push(x); } L.push({ ask: `Whose attack is ${m}?`, from: [name, ...wrong.map((x) => x[0])], faces: [face, ...wrong.map((x) => x[1])], key: `move ${name} ${m}` }); }));
  return (picks = L);
}
export const pickDeck = (R: () => number) => new Deck<Pick>("pick", allPicks(), (p) => p.key, R);
export const nameDeck = (R: () => number, least: number, fits: number) => new Deck<Question>("name", arenaQuestions(least, fits), (q) => q.id, R);
export { shuffled };
