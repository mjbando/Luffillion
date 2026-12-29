import type { ArenaReport } from "@/lib/ranked-vote";
import type { HintPurse } from "./ArenaHint";
import { parseEntries } from "@/lib/daily";
import { BOSSES } from "@/lib/davy-boss";
import type { Link } from "./link";
import type { Question } from "@/data/questions";
/** An answer that would be accepted right now, for a hint. Never the rarest kind, the same as in every other mode. */
export function hintFor(q: Question | null, used: ReadonlySet<string> = new Set()): string | null { const L = q ? parseEntries(q).filter((e) => e.tier !== "luffillion" && !used.has(e.name)) : [], short = L.filter((e) => e.name.length < 24); return (short.length ? short : L)[Math.floor(Math.random() * (short.length || L.length))]?.name ?? null; }
/** A battle that already knows who is fighting. It skips its own title screen and opens on the fight. */
export interface Arena { /** The captain had the sound off before the match. */ muted?: boolean;
  you: { name: string; character: string; /** Has earned their own filmed finish. */ film?: boolean; fruits?: import("@/lib/celestial-fruits").WonFruit[] };
  /** skill runs from 0 (a Bronze bot) to 1 (the top of the ladder). */
  foe: { name: string; character: string; skill: number; film?: boolean; finisher?: string; fruits?: import("@/lib/celestial-fruits").WonFruit[]; /** The weekly boss crew in Davy Back Fight. */ boss?: boolean };
  /** Another captain is on the other end. Without it the rival is played by the computer. */
  link?: Link;
  /** Davy Back Fight: the five pirates each captain brought. */
  crews?: { you: string[]; foe: string[] };
  /** Devil Fruit Roulette: the fruits each captain can spin. */
  bags?: { you: string[]; foe: string[] };
  finisher?: string;
  /** The captain's hint tokens. One can be spent in a battle. */
  hint?: HintPurse;
  /** Settles when the battle is on screen, so the count-in is not used up behind the vote. */
  open?: Promise<void>;
  /** What the button on the last screen says. */
  next: string;
  onEnd: (r: ArenaReport) => void;
  onQuit: () => void;
}
const mix = (a: number, b: number, k: number) => a + (b - a) * Math.max(0, Math.min(1, k));
const LINES = {
  hello: ["Let's see what you know.", "Good luck. You'll need it!", "Ready when you are.", "Don't blink."],
  win: ["Too slow!", "That one's mine.", "Keep up!"], lose: ["Ow! Lucky shot.", "Not bad.", "You'll pay for that!"], pass: ["Your turn!", "Catch!", "Not me!"], steal: ["You're with me now!", "Welcome aboard!"],
  end: [["Good fight!", "GG. Rematch?"], ["Well played!", "You earned that one."]],
};
const one = (l: readonly string[]) => l[Math.floor(Math.random() * l.length)];
/** Any captain as a rival, playing at the level of their rank. */
export function arenaRival(f: Arena["foe"]) {
  // The weekly boss plays better than any captain on the ladder, and has things to say about it.
  const b = f.boss && BOSSES.find((x) => x.id === f.character); if (b) return { id: b.id, name: f.name, tag: b.ship, color: b.tone, skill: 0.94, think: 1.7, blank: 0.02, hello: b.hello, pass: [...b.win], hit: [...b.lose], win: [...b.win], lose: [...b.lose], hurt: [...b.lose], steal: [...b.steal], end: [b.end[0], b.end[1]] as [string, string], boss: true };
  const k = f.skill; return { id: f.character, name: f.name, tag: "", color: "#ff8a6a", skill: mix(0.12, 0.9, k), think: mix(4.7, 1.75, k), blank: mix(0.3, 0.035, k), hello: one(LINES.hello), pass: LINES.pass, hit: LINES.lose, win: LINES.win, lose: LINES.lose, hurt: LINES.lose, steal: LINES.steal, end: [one(LINES.end[0]), one(LINES.end[1])] as [string, string] };
}
