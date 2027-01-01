import { tally, typed } from "../tally";
import { Theirs } from "../said";
import { SUNK, UNDER, sinkRaft, sinkShip } from "./wreck";
import { hintFor } from "../arena";
import { CHARACTERS_QUESTION } from "@/data/bank/characters";
import type { Question } from "@/data/questions";
import { acceptGuess, checkGuess, parseEntries, warmQuestion, type ParsedEntry } from "@/lib/daily";
import { SecondGuess } from "@/lib/second-guess";
import { Deck, nameDeck, pickDeck, recent, shuffled, type Pick, type Seen } from "../questions";
import { crewHaul, HAULS, STORY, STORY_APART, STORY_AT, WORDS, type Haul } from "@/data/arena/events";
import * as X from "./extra";
import type { RaidSound } from "../raid/sound";
import type { Link, Move } from "../link";
import * as D from "./data";
import { isCrew, loanDeck } from "@/lib/davy-deck";
import type { EventId, Rival, Role, Trick } from "./data";
import type { Fest, Mate, Side } from "./fest";

export type Stage = "crews" | "watch" | "wheel" | "champ" | "how" | "race" | "ball" | "shot" | "box" | "cannon" | "dive" | "climb" | "cards" | "serpent" | "hide" | "steal" | "final" | "end";
const edge = (c: Card) => D.EDGE[c.rarity];
/** `id` is this card alone, the same on both screens. Both captains can bring the same pirate, so their picture is `face`. */
export interface Card { id: string; face: string; name: string; role: Role; rarity: D.Rarity; side: Side | null; tired: boolean; stolen: boolean }
export interface View {
  /** The "did you mean" answer that Enter will send. */
  near?: string;
  stage: Stage; cards: Card[]; turn: Side; left: number; total: number; banner: { big: string; small: string; tone: string } | null; say: { who: Side; text: string } | null; results: Won[]; event: EventId | null; wheel: number; spin: number; count: number;
  question: string; hint: string; feed: { t: string; tier: string; who: Side; n: number }[]; options: string[]; picked: number; right: number; foePick: number; a: number; b: number; meter: number; doubles: number; frozen: number; ink: number; foeStall: number;
  shot: { /** "none": their shot, and this captain has already used their one block. */ mode: "shoot" | "block" | "none"; at: number; width: number; speed: number; t0: number; stop: number | null; ok: boolean } | null; pair: [string, string, number, string, string, number, string?, string?] | null; call: number; streak: number; /** Goes up with every new thing to type. */ asked: number; shown: boolean; hidden: string; shadow: string; grow: number;
  /** Treasure Dive: what is sinking, and the three chests. */
  haul: { ask: string; item: string; bins: string[] } | null; /** Mast Climb: two moments of the story, and the storm. */ story: { a: string; b: string } | null; gust: { n: number; left: number } | null; lock: number;
  /** Memory Deck. */
  board: Slot[]; mine: boolean; stats: import("../tally").Typed & { answers: number; best: ParsedEntry | null; streak: number; stolen: number; lost: number }; won: boolean; /** Nobody won. */ draw?: boolean;
}
export interface Slot { pair: number; kind: "face" | "fruit" | "sign" | "kraken"; label: string; face: string; up: boolean; by: Side | null; bad?: boolean }
export interface Options { rival: Rival; events: EventId[] | null; from: "start" | "final"; /** Another captain on the other end. */ link?: Link; /** The five pirates each side brings, one for every job. */ crews?: Record<Side, string[]> }
/** Who took an event. A tie is a tie: nobody steals. */
export type Won = Side | "tie";
class Over extends Error {}
const any = <T,>(L: readonly T[], R: () => number = Math.random) => L[Math.floor(R() * L.length)], mixUp = <T,>(L: readonly T[], R: () => number = Math.random) => L.map((x) => [R(), x] as const).sort((a, b) => a[0] - b[0]).map((x) => x[1]), other = (s: Side): Side => (s === "you" ? "foe" : "you");
const plain = (x: string) => x.toLowerCase().replace(/[^a-z0-9]/g, "");
const TIERS = ["common", "uncommon", "rare", "epic", "luffillion"];

/** Runs one Davy Back Fight from the crews coming aboard to the last flag. The screen reads `v` and calls the input methods. */
export class Match {
  v: View; clock = 0; dead = false; auto = false; private waits: { t: number; go: () => void; no: (e: Error) => void }[] = []; private skipNow = false; private chosen = ""; q: Question | null = null; private names: Deck<Question>; private used = new Set<string>(); private quick: Deck<Pick>; private meals: Deck<(typeof D.PAIRS)[number]>; private words: Deck<(typeof WORDS)[number]>; private days: Deck<EventId>; private pull: ((e: ParsedEntry) => void) | null = null; private foeMeter = 0; private foeDouble = 0; private foeTrickAt = 0; private combo = 0; target = ""; private shadows: Deck<(typeof D.SHADOWS)[number]>; private playing = false;
  constructor(public s: Fest, public a: RaidSound, public o: Options, private change: () => void) {
    this.v = { stage: "crews", cards: [], turn: "you", left: 0, total: 1, banner: null, say: null, results: [], event: null, wheel: 0, spin: 0, count: 0, question: "", hint: "", feed: [], options: [], picked: -1, right: -1, foePick: -1, a: 0, b: 0, meter: 0, doubles: 0, frozen: 0, ink: 0, foeStall: 0, shot: null, pair: null, call: 0, streak: 0, asked: 0, shown: false, hidden: "", shadow: "", grow: 1, haul: null, story: null, gust: null, lock: 0, board: [], mine: false, stats: { answers: 0, best: null, streak: 0, stolen: 0, lost: 0 }, won: false };
    this.net = o.link ?? null; const R = this.net?.rng("setup") ?? Math.random; this.shadows = new Deck("dark", D.SHADOWS, (x) => x[1], R);
    this.names = nameDeck(R, 12, 72); this.quick = pickDeck(R); this.meals = new Deck("pair", D.PAIRS, (x) => x[0], R); this.words = new Deck("word", WORDS, (x) => x[0], R); this.days = new Deck<EventId>("event", D.ALL_EVENTS, (x) => x, R);
  }
  // ---------- two captains ----------
  private net: Link | null = null; private heard: Move[] = []; private told = new Map<string, Move>(); private x2: Record<Side, boolean> | null = null;
  private roll(key: string) { return this.net?.rng(key) ?? Math.random; }
  private hear(m: Move) {
    const { s, a, v } = this; if (m.k === "set") { this.told.set(String(m.at), m); return; }
    if (m.k === "trick") { if (!this.playing) return; const k = m.t as Trick; if (k === "double") a.play("double", 0.6); else if (k === "beam") { v.frozen = 7; s.beam("foe"); a.play("beam", 1); } else if (k === "ink") { v.ink = this.clock; a.play("ink", 1); s.shake(5); } else return; this.banner(D.TRICKS[k].name, `${this.o.rival.name} used a trick!`, "#d08cff", 1.2); return; }
    if (m.k === "nextq") { if (this.playing && (v.stage === "race" || v.stage === "final") && Number(m.n) === this.pages + 1) this.turnPage(); return; }
    this.heard.push(m);
  }
  /** Goes on once both captains are here, so neither starts behind. */
  private async meet(at: string) { const N = this.net; if (!N) return; N.arrive(at); await this.held(() => N.meet(at)); }
  private async held(done: () => boolean) { while (!done()) { this.net!.hold(true); await this.wait(0.03); } this.net!.hold(false); }
  /** Something each captain decides once: a pick, a guess, a shot. */
  private put(at: string, d: Record<string, unknown>) { this.net?.send({ k: "set", at, ...d }); }
  private async got1(at: string) { await this.held(() => this.told.has(at)); return this.told.get(at)!; }
  /** The first captain's screen says who won something both were racing for. */
  private async rule(at: string, mine: () => Won): Promise<Won> { const N = this.net!; if (N.host) { await this.wait(0.4); this.pull2?.(); const w = mine(); this.put(at, { side: w === "tie" ? w : w === "you" ? "p1" : "p2" }); return w; } const { side } = await this.got1(at); return side === "tie" ? "tie" : side === N.role ? "you" : "foe"; }
  /** The score decides, and a level score is a tie. */
  private ahead(): Won { const { a, b } = this.v; return a === b ? "tie" : a > b ? "you" : "foe"; }
  /** Takes in the last of the other captain's rows before the ruling. */
  private pull2: (() => void) | null = null;
  private foeRows(go: (e: ParsedEntry, d: number) => void) { for (const m of this.heard.splice(0)) if (m.k === "row") { const tier = TIERS.includes(String(m.tier)) ? String(m.tier) : "common"; this.theirs.add(typeof m.q === "string" ? m.q : this.q?.id, String(m.name ?? "")); go({ name: String(m.name ?? "").slice(0, 40), tier } as unknown as ParsedEntry, Math.max(0, Math.min(3, Number(m.by) || 0))); } }
  private set(p: Partial<View>) { Object.assign(this.v, p); this.change(); }
  private wait(d: number) { return new Promise<void>((go, no) => { if (this.dead) no(new Over()); else this.waits.push({ t: this.clock + d, go, no }); }); }
  private soon(d: number, f: () => void) { void this.wait(d).then(f, () => undefined); }
  private async until(done: () => boolean, d: number, tick?: (left: number) => void, quiet = false) { const end = this.clock + d; this.set({ total: d, left: d }); let beat = Math.ceil(d); while (this.clock < end && !done()) { await this.wait(0.03); const left = Math.max(0, end - this.clock); this.v.left = left; if (Math.ceil(left) < beat) { beat = Math.ceil(left); if (!quiet && beat <= 3 && beat > 0 && d > 4) this.a.play("tick", 0.8, 1 + (3 - beat) * 0.14); } tick?.(left); this.change(); } }
  tick(dt: number) { if (this.net) { for (const m of this.net.take()) this.hear(m); const v = this.v; this.net.eye(() => ({ hp: [v.results.filter((r) => r === "you").length, v.results.filter((r) => r === "foe").length], of: 0, round: v.results.length + 1, q: v.question, event: v.event ? D.EVENTS[v.event]?.name ?? "" : "" })); } this.clock += Math.min(dt, 0.1); if (!this.waits.length) return; const L = this.waits.filter((w) => w.t <= this.clock); if (!L.length) return; this.waits = this.waits.filter((w) => w.t > this.clock); for (const w of L) w.go(); }
  stop() { this.dead = true; this.net?.hold(false); for (const w of this.waits) w.no(new Over()); this.waits = []; }
  private banner(big: string, small = "", tone = "#ffe28a", d = 1.6) { const b = { big, small, tone }; this.set({ banner: b }); this.soon(d, () => { if (this.v.banner === b) this.set({ banner: null }); }); }
  private say(text: string, d = 2.6) { if (this.net) return; const x = { who: "foe" as Side, text }; this.set({ say: x }); this.soon(d, () => { if (this.v.say === x) this.set({ say: null }); }); }
  crew(s: Side) { return this.v.cards.filter((c) => c.side === s); }
  private mate(id: string) { return this.s.crew.find((m) => m.id === id)!; }
  /** The average edge of everyone on the rope. */
  private might(s: Side) { const L = this.crew(s); return L.reduce((n, c) => n + edge(c), 0) / Math.max(1, L.length); }
  get skill() { return this.o.rival.skill; }

  async run() {
    try {
      /* whatever either captain was asked lately goes to the back of the pile, the same way on both screens */ if (this.net) { const mine = recent(["name", "pick", "dark", "pair", "word", "event"]); this.put("asked", { seen: mine }); const all = [mine, (await this.got1("asked")).seen as Seen]; for (const d of [this.names, this.quick, this.shadows, this.meals, this.words, this.days]) d.sort(all); }
      await this.board(); await this.open(); const order = this.o.events ?? [this.days.next(), this.days.next(), this.days.next()]; order.forEach((e, i) => this.soon(0.4 + i * 0.7, () => X.warm(e)));
      if (this.o.from === "start") for (const e of order) await this.event(e);
      await this.final();
    } catch (e) { if (!(e instanceof Over)) throw e; }
  }

  // ---------- the crews ----------
  /** Both captains' own five come aboard, job by job, so everybody sees who can be stolen. */
  private async board() {
    const { s, v, a } = this; s.go("harbor"); a.music("m1", 0.8); this.set({ stage: "crews", total: 5 }); for (const d of [1.5, 5, 9]) this.soon(d, () => a.play("gull", 0.8, 0.9 + Math.random() * 0.3)); this.say(this.o.rival.hello, 3.6);
    // Whoever knows the crews says so: a page left open from before decks doesn't.
    let mine = this.o.crews; const N = this.net, host = N?.host ?? true; if (N) { this.put("crews", { known: !!mine, you: mine?.you ?? [], foe: mine?.foe ?? [] }); const g = await this.got1("crews"); if (!mine && g.known) mine = { you: g.foe as string[], foe: g.you as string[] }; }
    if (!mine || !isCrew(mine.you) || !isCrew(mine.foe)) { const R = this.roll("crews"), one = loanDeck(R), two = loanDeck(R); mine = host ? { you: one, foe: two } : { you: two, foe: one }; }
    const by = (L: string[]) => D.JOBS.map((j) => D.PIRATES.get(L.find((id) => D.PIRATES.get(id)!.job === j)!)!), crews = { you: by(mine.you), foe: by(mine.foe) }, ready = await Promise.all((["you", "foe"] as Side[]).map((t) => Promise.all(crews[t].map((p) => s.mate(p.id, p.name, t))))); if (this.dead) throw new Over();
    await this.meet("crews"); await this.wait(0.5);
    for (let i = 0; i < D.JOBS.length; i++) for (const t of host ? (["you", "foe"] as Side[]) : (["foe", "you"] as Side[])) {
      const p = crews[t][i], m = ready[t === "you" ? 0 : 1][i], c: Card = { id: `${(t === "you") === host ? "a" : "b"}-${p.id}`, face: p.id, name: p.name, role: p.job, rarity: p.rarity, side: t, tired: false, stolen: false }; m.id = c.id; v.cards = [...v.cards, c];
      m.hop = 190; m.x = 0; s.crew.push(m); s.muster(0.35); s.tween(m, { hop: 0 }, 0.36, "in"); a.play("join", 0.8, (t === "you" ? 1 : 0.85) + i * 0.05); const big = D.RARITIES.indexOf(c.rarity) >= 4; s.later(0.36, () => { const [x, y] = s.spot(m); s.shake(big ? 6 : 3); s.motes.smoke(x, y + 18, big ? 12 : 6, 70, big ? D.RARITY_COLOR[c.rarity] : "#e8dcc8"); s.pop(x, y - 16, c.name, D.RARITY_COLOR[c.rarity], big ? 16 : 13, 1); }); this.change(); await this.wait(0.42);
    }
    await this.wait(2.6);
  }
  private async open() {
    const { s, a } = this; this.set({ stage: "watch" }); a.duck(0.12, 4.4); a.play("open", 1); s.roar(0.8, 4); this.banner("THE OPENING VOW", "Three coins to the sea", "#ffd84a", 2);
    for (let i = 0; i < 3; i++) s.later(0.2 + i * 0.34, () => { const x0 = (i - 1) * 30; a.play("coin", 0.7, 1 + i * 0.12); s.play(1, (c, k, p) => { const f = s.A.bits.coin[Math.floor(p * 16) % 4]; c.drawImage(f, x0 - 9 + (i - 1) * 20 * k, -6 - Math.sin(k * Math.PI) * 110 + k * 54, 18, 18); }, { z: 4, add: false }); s.later(1, () => { s.splash(x0 + (i - 1) * 20, 50, 0.8); }); });
    await this.wait(2.35); s.boom(0, -40, 1.6); s.flash("#ffffff", 0.5); s.confetti(0, -90, 120, 90); s.roar(1, 3); this.banner("DAVY BACK FIGHT!", "Win an event, steal a crewmate", "#ff7a4a", 2.1); await this.wait(2.2);
  }

  // ---------- one event, from the wheel to the theft ----------
  private async event(e: EventId) {
    const { s, a, v } = this, E = D.EVENTS[e], at = v.results.length, slot = D.ALL_EVENTS.indexOf(e), turns = 5, end = turns * 360 + 360 - slot * 45 - 22.5 + (Math.random() - 0.5) * 26; Object.assign(v, { event: null, a: 0, b: 0, feed: [], wheel: 0, spin: 0 }); this.set({ stage: "wheel" }); await this.wait(0.35);
    this.set({ wheel: end, spin: 3.1 }); let last = 0; const t0 = this.clock; while (this.clock - t0 < 3.1) { await this.wait(0.03); const k = Math.min(1, (this.clock - t0) / 3.1), r = end * (1 - Math.pow(1 - k, 3.2)); if (Math.floor(r / 45) !== last) { last = Math.floor(r / 45); a.play("spin", 0.8, 0.8 + k * 0.5); } }
    a.play("land", 0.9); a.duck(0.3, 1.2); this.set({ event: e }); this.banner(E.name, E.line, "#ffd84a", 1.7); s.confetti(0, -80, 40); await this.wait(1.7);
    // who goes
    const mine = this.crew("you"), fresh = mine.filter((c) => !c.tired), best = (L: Card[]) => L.find((c) => c.role === E.role) ?? L.find((c) => c.role === "trickster") ?? any(L); this.chosen = ""; this.set({ stage: "champ" }); await this.until(() => !!this.chosen, 13); let pickedFoe: Card | undefined; const me = mine.find((c) => c.id === this.chosen) ?? best(fresh.length ? fresh : mine), theirs = this.crew("foe"), tf = theirs.filter((c) => !c.tired), late = this.net ? (this.put(`champ${at}`, { id: me.id }), await this.got1(`champ${at}`)) : null; pickedFoe = late ? theirs.find((c) => c.id === late.id) ?? theirs[0] : undefined; const foe = pickedFoe ?? (Math.random() < 0.35 + this.skill * 0.6 ? best(tf.length ? tf : theirs) : any(tf.length ? tf : theirs)); me.tired = foe.tired = true;
    a.play("whistle", 0.5); await s.change(e, () => { s.champ = { you: this.mate(me.id), foe: this.mate(foe.id) }; s.crew.forEach((m) => { m.x = 0; m.y = 60; }); if (e === "cannon") s.muster(0.01); s.st.d = E.day; Object.assign(s.race, { a: 0, b: 0, va: 0, vb: 0, view: 0, frozenA: 0, frozenB: 0 }); Object.assign(s.ball, { b: 0, fly: 0 }); Object.assign(s.box, { ax: 0, bx: 0, ar: 0, br: 0, ady: 0, bdy: 0, ag: 0, bg: 0, af: 0, bf: 0, who: null, reveal: 0, color: 0 }); Object.assign(s.gun, { a: 0, b: 0 }); X.resetExtra(s); });
    this.skipNow = false; Object.assign(v, { haul: null, story: null, gust: null, lock: 0, board: [], picked: -1, right: -1, meter: me.role === "trickster" ? 1 : 0, doubles: 0, frozen: 0, ink: 0, foeStall: 0, streak: 0, hint: "", options: [], question: "", pair: null }); this.foeMeter = foe.role === "trickster" ? 1 : 0; this.foeDouble = 0; this.foeTrickAt = 0; this.combo = 0; a.music(e === "race" || e === "ball" || e === "dive" || e === "climb" ? "m2" : "m3", 0.8); this.set({ stage: "how" }); await this.until(() => this.skipNow, 9, undefined, true); await this.meet(`go${at}`); this.heard = []; this.x2 = this.net ? { you: false, foe: false } : null;
    this.set({ stage: "watch" }); for (let i = 3; i > 0; i--) { this.set({ count: i }); a.play("count", 1, 1 + (3 - i) * 0.12); await this.wait(0.62); } this.set({ count: 0 }); a.play(e === "box" ? "bell" : "go", 1); s.roar(1, 1.5); s.shake(4); this.banner(e === "box" ? "FIGHT!" : "GO!", "", "#ffd84a", 0.7); this.playing = true;
    const win = await { race: () => this.race(me, foe), ball: () => this.ball(me, foe), box: () => this.box(me, foe), cannon: () => this.cannon(me, foe), dive: () => this.dive(me, foe), climb: () => this.climb(me, foe), cards: () => this.cards(me, foe), serpent: () => this.serpent(me, foe) }[e](); this.playing = false; Object.assign(v, { frozen: 0, ink: 0, foeStall: 0 }); s.race.frozenA = s.race.frozenB = 0;
    v.results.push(win); this.set({ stage: "watch" });
    if (win === "tie") { this.banner("IT'S A TIE!", "Nobody steals a crewmate", "#8ae0ff", 2.4); a.play("whistle", 0.8); s.roar(0.8, 1.6); await this.wait(2.5); await s.change("harbor", () => { s.st.d = E.day + 0.12; s.muster(0.01); }); a.music("m1", 0.8); return; }
    this.banner(win === "you" ? "YOU WIN!" : `${this.o.rival.name.toUpperCase()} WINS`, win === "you" ? "Take one of their crew" : "They get one of yours", win === "you" ? "#ffd84a" : "#ff6a5a", 2.2); a.play(win === "you" ? "cheer" : "lose", 1); this.say(any(win === "you" ? this.o.rival.lose : this.o.rival.win), 3); if (win === "you") s.confetti(0, -60, 90, 80); await this.wait(2.3); await this.theft(win, E.day);
  }
  private async theft(win: Side, day: number) {
    const { s, a, v } = this; await s.change("harbor", () => { s.st.d = day + 0.12; s.muster(0.01); }); a.music("m1", 0.8); const lose = other(win), L = this.crew(lose); this.chosen = ""; v.hidden = "";
    const at = v.results.length; if (win === "you") { if (this.net) { this.set({ stage: "watch" }); if (L.length > 1) { this.banner("THEY ARE HIDING SOMEONE", "Then you steal", "#ffd84a", 2); v.hidden = String((await this.got1(`hide${at}`)).id ?? ""); } } else if (L.length > 1) v.hidden = any(L).id; this.set({ stage: "steal" }); await this.until(() => !!this.chosen, 14, () => { s.mark = this.mate(this.target) ?? null; }); }
    else { if (L.length > 1) { this.set({ stage: "hide" }); await this.until(() => !!this.chosen, 9, () => { s.mark = this.mate(this.target) ?? null; }); v.hidden = this.chosen || ""; this.put(`hide${at}`, { id: v.hidden }); } this.set({ stage: "watch" }); this.say(any(this.o.rival.steal), 2.6); await this.wait(0.9); }
    const free = L.filter((c) => c.id !== v.hidden), fresh = free.filter((c) => !c.tired), taken = this.net && win === "foe" ? await this.got1(`steal${at}`) : null, c = win === "you" ? free.find((x) => x.id === this.chosen) ?? any(free) : (taken && free.find((x) => x.id === taken.id)) || any(fresh.length ? fresh : free); if (win === "you") this.put(`steal${at}`, { id: c.id }); this.target = ""; this.set({ stage: "watch" }); a.play("hook", 1); s.later(0.88, () => a.play("steal", 1)); a.duck(0.35, 3); const d = s.steal(this.mate(c.id), win); await this.wait(1.95); c.side = win; c.stolen = !c.stolen; c.tired = false; v.stats[win === "you" ? "stolen" : "lost"]++; this.banner(win === "you" ? `${c.name.toUpperCase()} JOINS YOU` : `YOU LOST ${c.name.toUpperCase()}`, `${this.crew("you").length} against ${this.crew("foe").length}`, win === "you" ? "#ffd84a" : "#ff6a5a", 1.9); await this.wait(d - 1.4);
  }

  // ---------- shared by every event ----------
  /** Keeps both sides' tricks running; returns false while the rival is stuck. */
  private tricks(dt: number) {
    const v = this.v, s = this.s; if (v.frozen > 0) { v.frozen = Math.max(0, v.frozen - dt * 1.6); if (!v.frozen) this.freed(); } if (v.ink && this.clock > v.ink + 6) v.ink = 0; if (v.foeStall > 0) v.foeStall = Math.max(0, v.foeStall - dt); s.race.frozenA = v.frozen; s.race.frozenB = v.foeStall;
    if (this.net) return true; if (this.foeMeter >= 1) { this.foeTrickAt ||= this.clock + 1.5 + Math.random() * 3; if (this.clock > this.foeTrickAt) { this.foeMeter = 0; this.foeTrickAt = 0; const k = any(["beam", "ink", "double"] as Trick[]); if (k === "double") { this.foeDouble = 2; this.a.play("double", 0.6); } else if (k === "beam") { v.frozen = 7; s.beam("foe"); this.a.play("beam", 1); } else { v.ink = this.clock; this.a.play("ink", 1); s.shake(5); } this.banner(D.TRICKS[k].name, `${this.o.rival.name} used a trick!`, "#d08cff", 1.2); } } return v.foeStall <= 0;
  }
  private freed() { this.a.play("free", 0.8); this.change(); }
  tap() { const v = this.v; if (v.frozen > 0) { v.frozen = Math.max(0, v.frozen - 1); this.a.play("pick", 0.5, 1.2 + (7 - v.frozen) * 0.08); if (!v.frozen) this.freed(); this.change(); } }
  wiped() { this.set({ ink: 0 }); }
  trick(k: Trick) { const v = this.v; if (!this.playing || v.meter < 1 || v.frozen > 0) return; v.meter = 0; this.net?.send({ k: "trick", t: k }); if (k === "double") { v.doubles = 2; this.a.play("double", 1); this.s.flash("#ffd84a", 0.3); } else { v.foeStall = k === "beam" ? 4.5 : 3.6; if (k === "beam") { this.s.beam("you"); this.a.play("beam", 1); } else { this.a.play("ink", 1); this.s.shake(4); const x = this.s.vw * 0.28; this.s.play(1, (c, q) => { c.fillStyle = "#0a0614"; c.globalAlpha = 1 - q; for (let i = 0; i < 12; i++) { c.beginPath(); c.arc(x + Math.cos(i * 2.4) * 34 * Math.min(1, q * 5) * (0.4 + (i % 3) * 0.3), 14 + Math.sin(i * 2.4) * 28 * Math.min(1, q * 5) + q * 20, 7 + (i % 4) * 3, 0, 7); c.fill(); } }, { z: 4, add: false }); } } this.banner(D.TRICKS[k].name + "!", D.TRICKS[k].does, "#d08cff", 1); }
  private charge(n: number) { const v = this.v, was = v.meter; v.meter = Math.min(1, v.meter + n); if (v.meter >= 1 && was < 1) this.a.play("ready", 0.9); }
  private twice(s: Side) { if (this.x2 && ["ball", "box", "cannon", "serpent"].includes(this.v.stage)) { const on = this.x2[s]; if (on && s === "you" && this.v.doubles > 0) this.v.doubles--; this.x2[s] = false; return on ? 2 : 1; } if (s === "you") { if (this.v.doubles > 0) { this.v.doubles--; return 2; } } else if (this.foeDouble > 0) { this.foeDouble--; return 2; } return 1; }
  private streak(ok: boolean) { this.combo = ok ? this.combo + 1 : 0; this.v.streak = this.combo; this.v.stats.streak = Math.max(this.v.stats.streak, this.combo); if (ok) this.v.stats.answers++; }
  private again = new SecondGuess();
  private prev: { q: Question; used: Set<string>; till: number } | null = null; private pages = 0; private pageAt = 0;
  private nextQ() { this.again.clear(); this.v.near = ""; this.q = this.names.next(); warmQuestion(this.q); this.used = new Set(); this.v.asked++; this.set({ question: this.q.prompt }); }
  /** A fresh pile of paper for a typed event. */
  private openBook() { this.prev = null; this.pages = 0; this.pageAt = this.clock + 15; this.nextQ(); }
  /** Both captains get the same new question at the same moment. A word already half typed still counts for a second or two. */
  private turnPage() { const old = { q: this.q!, used: this.used, till: this.clock + 2.2 }; this.pages++; this.pageAt = this.clock + 15; this.nextQ(); this.prev = old; this.banner("NEW QUESTION!", "", "#8ae0ff", 0.8); this.a.play("pick", 0.9, 0.8); }
  private page() { if (this.clock < this.pageAt || (this.net && !this.net.host)) return; this.net?.send({ k: "nextq", n: this.pages + 1 }); this.turnPage(); }
  private theirs = new Theirs(); /** The question the last right answer was to. */ private gave = "";
  taken(name: string) { return this.used.has(name) || this.theirs.has(this.q?.id, name); }
  /** What a hint would say now. */
  hint() { if (!this.playing) return null; return this.v.stage === "box" || this.v.stage === "serpent" ? (this.v.shown ? null : this.target || null) : hintFor(this.q, this.theirs.spent(this.q, this.used)); }
  private feed(t: string, tier: string, who: Side) { this.v.feed = [{ t, tier, who, n: this.clock }, ...this.v.feed].slice(0, 6); }
  /** Typed answers: the race, the final and the shadow board all come through here. */
  answer(typed: string): "good" | "bad" | "old" | "off" {
    const v = this.v, a = this.a; if (v.frozen > 0 || !this.playing) return "off"; if (v.stage === "box" || v.stage === "serpent" ? v.shown : !this.q || (v.stage !== "race" && v.stage !== "final")) return "off"; const text = this.again.take(typed); v.near = ""; if (!text) return "off";
    if (v.stage === "serpent") { if (plain(text) === plain(this.target)) { if (this.chosen) return "off"; this.chosen = "you"; if (this.net) { this.guessT = this.clock - this.askedAt; this.x2!.you = v.doubles > 0; this.put(this.askAt, { ok: true, t: this.guessT, x2: this.x2!.you }); } return "good"; } a.play("bad", 0.8); this.change(); return "bad"; }
    if (v.stage === "box") { if (v.shown) return "off"; const g = acceptGuess(CHARACTERS_QUESTION, text), t = checkGuess(CHARACTERS_QUESTION, this.target); if (g && t && g.name === t.name) { if (this.chosen) return "off"; this.chosen = "you"; if (this.net) { this.guessT = this.clock - this.askedAt; this.x2!.you = v.doubles > 0; this.put(this.askAt, { ok: true, t: this.guessT, x2: this.x2!.you }); } return "good"; } a.play("bad", 0.8); v.near = g ? "" : this.again.miss(CHARACTERS_QUESTION, text); this.change(); return "bad"; }
    if (!this.q || (v.stage !== "race" && v.stage !== "final")) return "off"; const now = acceptGuess(this.q, text), late = !now && this.prev && this.clock < this.prev.till ? this.prev : null, e = now ?? (late ? acceptGuess(late.q, text) : null), used = late ? late.used : this.used; if (!e) { v.near = this.again.miss(this.q, text); a.play("bad", 0.8); this.streak(false); this.change(); return "bad"; } if (used.has(e.name) || this.theirs.has(now ? this.q.id : late!.q.id, e.name)) { a.play("bad", 0.5, 1.4); return "old"; }
    used.add(e.name); tally(v.stats, e, now ? this.q.id : late!.q.id); this.streak(true); const rank = TIERS.indexOf(e.tier); if (!v.stats.best || rank > TIERS.indexOf(v.stats.best.tier)) v.stats.best = e; this.feed(e.name, e.tier, "you"); a.play(rank > 2 ? "epic" : rank > 0 ? "rare" : "good", 0.9, 1 + Math.min(5, this.combo) * 0.03); this.charge(D.METER[e.tier] ?? 0.3); this.gave = now ? this.q.id : late!.q.id; this.pull?.(e); this.change(); return "good";
  }
  private foeWord(): ParsedEntry { const E = this.theirs.fresh(this.q!, this.used), r = Math.random(), k = this.skill, tier = r < 0.62 - k * 0.24 ? "common" : r < 0.88 - k * 0.12 ? "uncommon" : r < 0.98 - k * 0.05 ? "rare" : "epic", L = E.filter((e) => e.tier === tier), e = any(L.length ? L : E); this.theirs.add(this.q!.id, e.name); return e; }
  private gap(behind: number) { return (9.4 - this.skill * 6.6) * (0.65 + Math.random() * 0.7) * (behind > 0.25 ? 0.86 : behind < -0.25 ? 1.12 : 1); }

  // ---------- the donut race ----------
  private async race(me: Card, foe: Card): Promise<Won> {
    const { s, a, v } = this, r = s.race; this.set({ stage: "race" }); this.openBook(); let ga = 0, gb = 0, next = this.clock + 2 + this.gap(0) * 0.7, win: Won | null = null; let mineTier = ""; const go = (w: Side, e: ParsedEntry, k: number) => { const d = (D.ROW[e.tier] ?? 0.07) * k * this.twice(w); mineTier = w === "you" ? e.tier : ""; if (w === "you") this.net?.send({ k: "row", q: this.gave, name: e.name, tier: e.tier, by: d }); row(w, d); }, row = (w: Side, d: number) => { if (w === "you") ga = Math.min(1, ga + d); else gb = Math.min(1, gb + d); s.row(w, d); a.play(d > 0.11 ? "surge" : "oar", w === "you" ? 1 : 0.45); if (w === "you" && mineTier) { const e = { tier: mineTier }; s.pop(0, 0, `${D.TIER_NAME[e.tier] || "ROW!"}`, D.TIER_COLOR[e.tier] ?? "#fff", d > 0.11 ? 26 : 18); if (d > 0.11) s.roar(0.9, 1.2); } }; let half = false; /* level on answers and side by side on the water is a tie */ const lead = (): Won => (Math.abs(ga - gb) < 0.0005 ? (Math.abs(r.a - r.b) < 0.02 ? "tie" : r.a > r.b ? "you" : "foe") : ga > gb ? "you" : "foe");
    if (this.net) { next = Infinity; this.pull2 = () => this.foeRows((e, d) => { this.feed(e.name, e.tier, "foe"); row("foe", Math.min(0.6, d)); }); }
    const T = this.net ? 76 : 75; this.pull = (e) => go("you", e, (me.role === "racer" ? 1.25 : 1) * (1 + edge(me))); await this.until(() => !!win || !!this.told.get(`race${v.results.length}`), T, () => { this.pull2?.(); this.page(); const dt = 0.03; const ok = this.tricks(dt); if (!ok) next = Math.max(next, this.clock + 0.4 + v.foeStall * 0.1); if (this.clock > next) { const e = this.foeWord(); this.feed(e.name, e.tier, "foe"); this.foeMeter += (D.METER[e.tier] ?? 0.3) * 0.55; go("foe", e, (foe.role === "racer" ? 1.25 : 1) * (1 + edge(foe))); next = this.clock + this.gap(ga - gb); } r.a += (ga - r.a) * 0.09; r.b += (gb - r.b) * 0.09; v.a = r.a; v.b = r.b; if (!half && Math.max(ga, gb) > 0.7) { half = true; this.banner("FINAL STRETCH!", "", "#ffd84a", 1.1); a.play("whistle", 0.6); s.roar(1, 3); } if (r.a > 0.985 || r.b > 0.985) win = Math.abs(r.a - r.b) < 0.003 ? "tie" : r.a > r.b ? "you" : "foe"; }); this.pull = null; const w = this.net ? await this.rule(`race${v.results.length}`, lead) : win ?? lead(); this.pull2 = null; s.roar(1, 3); s.confetti(60, -60, 80, 70); return w;
  }

  private askAt = ""; private askedAt = 0; private myGuess = -1;
  // ---------- the groggy ring ----------
  pick(i: number) { const v = this.v; if (v.stage !== "ball" || v.picked >= 0 || v.right >= 0 || v.frozen > 0 || v.foePick === -2) return; v.picked = i; const ok = v.options[i] === this.target; if (this.net) { this.x2!.you = this.v.doubles > 0; this.guessT = this.clock - this.askedAt; this.put(this.askAt, { i, ok, t: this.guessT, x2: this.x2!.you }); } this.a.play(ok ? "good" : "bad", 0.9); this.streak(ok); if (ok) this.charge(0.34); this.change(); }
  /** Each captain can stop one goal, so blocks can't drag the game out. */
  private async ball(me: Card, foe: Card): Promise<Won> {
    const { s, a, v } = this; let pos = 0, blocked = false;
    for (let n = 0; n < 16 && v.a < 2 && v.b < 2; n++) {
      const { ask: text, from } = this.quick.next(), L = [...from]; this.target = L[0]; const at = this.askAt = `ball${v.results.length}-${n}`; if (this.net) { await this.meet(at); this.askedAt = this.clock; this.x2 = { you: false, foe: false }; } Object.assign(v, { question: text, options: mixUp(L, this.roll(at)), picked: -1, right: -1, foePick: -1 }); this.set({ stage: "ball" }); let foeAt = this.clock + 1.7 + (1.15 - this.skill) * 4.2 * (0.55 + Math.random() * 0.7), who: Side | null = null, foeWrong = false; const good = v.options.indexOf(L[0]);
      if (this.net) who = await this.versus(at, good); else await this.until(() => !!who || (v.picked >= 0 && foeWrong), 8, () => { const ok = this.tricks(0.03); if (!ok) foeAt = Math.max(foeAt, this.clock + 0.6); if (v.picked === good) who = "you"; else if (!foeWrong && this.clock > foeAt) { if (Math.random() < 0.5 + this.skill * 0.48) { who = "foe"; v.foePick = good; this.foeMeter += 0.2; } else { foeWrong = true; v.foePick = (good + 1 + Math.floor(Math.random() * 3)) % 4; } } });
      this.set({ right: good }); if (who) { const step = this.twice(who); pos = Math.max(-2, Math.min(2, pos + (who === "you" ? step : -step))); a.play("pass", 1); s.tween(s.ball, { b: pos * 0.5 }, 0.45, "back"); s.pop(0, 10, who === "you" ? "YOUR BALL!" : "THEIR BALL!", who === "you" ? "#ffd84a" : "#ff8a7a", 17); } else a.play("gasp", 0.5);
      await this.wait(1);
      if (Math.abs(pos) === 2) {
        const mine = pos > 0, wide = 0.2 + (me.role === "shooter" ? 0.1 : 0) - (this.net ? 0 : mine ? this.skill * 0.05 : foe.role === "shooter" ? 0.05 : 0) + (edge(me) - edge(foe)) * 0.45, sh = { mode: mine ? "shoot" as const : blocked ? "none" as const : "block" as const, at: 0.26 + this.roll(at + "goal")() * 0.48, width: wide, speed: 0.75 + (this.net ? 0.5 : this.skill) * 0.35, t0: this.clock, stop: null as number | null, ok: false }; v.shot = sh; this.set({ stage: "shot" }); a.play("mystery", 0.6); a.duck(0.4, 2); if (sh.mode === "none") await this.wait(1.3); else await this.until(() => sh.stop !== null, 5); const x = sh.stop ?? -1; sh.ok = Math.abs(x - sh.at) <= sh.width / 2; this.change(); let theirs = false, closer = true; if (this.net) { const off = Math.abs(x - sh.at) / sh.width; this.put(at + "shot", { ok: sh.ok, off }); const f = await this.got1(at + "shot"); theirs = f.ok === true; closer = off < Number(f.off) || (off === Number(f.off) && mine); } a.play("kick", 1); /* two captains: a good shot still goes in unless the keeper was closer to the middle */ const goal = mine ? sh.ok && !(theirs && !closer) : this.net ? theirs && !(sh.ok && closer) : sh.mode === "none" ? Math.random() < 0.6 + this.skill * 0.35 : !sh.ok, stopped = !goal && (mine ? sh.ok : this.net ? theirs : sh.ok); if (stopped && !mine) blocked = true; s.shot(mine ? "you" : "foe", goal, stopped); this.soon(0.48, () => a.play(goal ? "goal" : "save", 1)); if (goal) this.soon(0.5, () => { if (mine) v.a++; else v.b++; this.banner("GOAL!", `${v.a} - ${v.b}`, mine ? "#ffd84a" : "#ff6a5a", 1.4); }); else this.soon(0.5, () => this.banner(mine ? (stopped ? "SAVED!" : "MISSED!") : stopped ? "WHAT A BLOCK!" : "THEY MISSED!", !stopped ? "" : mine ? "They can't block again" : "That was your only block", mine ? "#ff6a5a" : "#ffd84a", 1.6)); await this.wait(2); v.shot = null; pos = 0; s.tween(s.ball, { b: 0 }, 0.4);
      }
    } return this.ahead();
  }
  /** Both captains answer the same question. The faster right answer takes it, by each one's own clock, so a slow connection costs nothing. */
  private async versus(at: string, good: number): Promise<Side | null> {
    const { v } = this, foe = () => this.told.get(at), done = () => { const f = foe(); return v.picked >= 0 && v.picked !== good && !!f || (v.picked === good && !!f) || (!!f?.ok && v.picked < 0 && this.clock - this.askedAt > Number(f.t) + 0.12); };
    await this.until(done, 8, () => { this.tricks(0.03); const f = foe(); if (f && v.foePick === -1 && !f.ok && !f.none) v.foePick = Number(f.i); });
    if (v.picked < 0) { v.right = good; this.put(at, { i: -1, ok: false, none: true, t: 99 }); }
    const f = await this.got1(at), mine = v.picked === good, theirs = f.ok === true; this.x2!.foe = f.x2 === true; if (theirs) v.foePick = good; if (!mine && !theirs) return null; if (mine !== theirs) return mine ? "you" : "foe"; const d = Number(f.t) - this.guessT; return (d === 0 ? this.net!.host : d > 0) ? "you" : "foe";
  }
  private guessT = 0;
  shoot() { const q = this.v.shot; if (!q || q.stop !== null || q.mode === "none") return; q.stop = this.needle(); this.change(); }
  needle() { const q = this.v.shot; if (!q) return 0; if (q.stop !== null) return q.stop; const t = ((this.clock - q.t0) * q.speed) % 2; return t < 1 ? t : 2 - t; }

  // ---------- the combat ring ----------
  private async box(me: Card, foe: Card): Promise<Won> {
    const { s, a, v } = this, b = s.box; v.a = v.b = 100; this.playing = true;
    for (let n = 0; n < 9 && v.a > 0 && v.b > 0; n++) {
      const [id, name] = this.shadows.next(), who = await s.mate(id, name, "foe"); if (this.dead) throw new Over(); const at0 = this.askAt = `box${v.results.length}-${n}`; if (this.net) { await this.meet(at0); this.askedAt = this.clock; this.x2 = { you: false, foe: false }; } this.target = name; this.chosen = ""; v.asked++; Object.assign(b, { who, reveal: 0, color: 0 }); Object.assign(v, { shown: false, hint: "", shadow: "" }); this.again.clear(); v.near = ""; this.set({ stage: "box", question: "Who's that pirate?" }); a.play("mystery", 0.6); const T = 10, k = this.skill, can = Math.random() < 0.6 + k * 0.38; let at = this.clock + T * (0.92 - k * 0.42) * (0.72 + Math.random() * 0.5), left = T; if (!can || this.net) at = 1e9;
      const early = () => { const f = this.told.get(at0); return !!f?.ok && this.clock - this.askedAt > Number(f.t) + 0.12; }; await this.until(() => !!this.chosen || early(), T, (l) => { left = l; const p = 1 - l / T; b.reveal = p; b.color = Math.max(0, p - 0.5) * 1.3; if (p > 0.4 && !v.hint) v.hint = name.replace(/[^ .']/g, "_").replace("_", name[0]); if (!this.tricks(0.03)) at = Math.max(at, this.clock + 0.5); if (this.clock > at && !this.chosen) this.chosen = "foe"; });
      let w = this.chosen as Side | ""; if (this.net) { v.shown = true; if (w !== "you") this.put(at0, { ok: false, t: 99 }); const f = await this.got1(at0), mine = w === "you", theirs = f.ok === true, d = Number(f.t) - this.guessT; this.x2!.foe = f.x2 === true; w = mine && theirs ? ((d === 0 ? this.net.host : d > 0) ? "you" : "foe") : mine ? "you" : theirs ? "foe" : ""; if (w) left = Math.max(0, T - (w === "you" ? this.guessT : Number(f.t))); } const f = left / T; b.color = 1; b.reveal = 1; v.shown = true; this.set({ shadow: name }); a.play("reveal", 0.8);
      if (w) { const d = Math.round((16 + 26 * f) * ((w === "you" ? me : foe).role === "brawler" ? 1.3 : 1) * (1 + edge(w === "you" ? me : foe))) * this.twice(w), big = d >= 34; if (w === "you") { this.streak(true); this.charge(0.36); } else { this.streak(false); this.foeMeter += 0.3; } a.play(big ? "mega" : "punch", 1); const t = s.punch(w, big ? 0.9 : 0.35); await this.wait(big ? 0.5 : 0.2); if (w === "you") v.b = Math.max(0, v.b - d); else v.a = Math.max(0, v.a - d); s.pop(w === "you" ? 46 : -46, -30, String(d), w === "you" ? "#ffd84a" : "#ff6a5a", big ? 32 : 22); this.change(); if (v.a <= 0 || v.b <= 0) { s.ko(w === "you" ? "foe" : "you"); a.play("ko", 1); a.duck(0.2, 3); this.banner("K.O.!", "", "#ffd84a", 2); await this.wait(2.4); break; } await this.wait(Math.max(1.5, t)); }
      else { a.play("gasp", 0.6); this.streak(false); await this.wait(1.6); }
    } return this.ahead();
  }

  // ---------- cannon call ----------
  call(n: 1 | -1) { const v = this.v; if (v.stage !== "cannon" || v.call || v.shown || v.frozen > 0) return; this.a.play("pick", 0.9, n > 0 ? 1.2 : 0.8); if (this.net) { this.x2!.you = v.doubles > 0; this.put(this.askAt, { n, x2: this.x2!.you }); } this.set({ call: n }); }
  private async cannon(me: Card, foe: Card): Promise<Won> {
    const { s, a, v } = this, HULL = 12, L = mixUp(D.BOUNTIES, this.roll(`bounty${v.results.length}`)); let i = 1, A = L[0], fs = 0; const bank = { you: 0, foe: 0 }, more = (w: Side, n: number, c: Card) => { if (n) bank[w] += n * edge(c) * 1.5; if (bank[w] < 1) return n; bank[w]--; return n + 1; }; /* a rare gunner now and then lands one more */ v.a = v.b = HULL;
    for (let n = 0; n < 16 && v.a > 0 && v.b > 0; n++) {
      let B = L[i++ % L.length]; for (let g = 0; g < 40 && (B[0] === A[0] || Math.max(A[2], B[2]) / Math.min(A[2], B[2]) < 1.08); g++) B = L[i++ % L.length]; const up = B[2] > A[2] ? 1 : -1, close = Math.max(A[2], B[2]) / Math.min(A[2], B[2]) < 1.5; let foeAt = this.clock + 1.5 + Math.random() * 2; const foeOk = Math.random() < (close ? 0.42 : 0.56) + this.skill * 0.38; let fd = false;
      const at = this.askAt = `call${v.results.length}-${n}`; if (this.net) { await this.meet(at); this.askedAt = this.clock; this.x2 = { you: false, foe: false }; } Object.assign(v, { pair: [A[0], A[1], A[2], B[0], B[1], B[2], A[3], B[3]], call: 0, shown: false }); this.set({ stage: "cannon", question: `Is ${B[1]}'s bounty${B[3] ? ` (${B[3]})` : ""} higher or lower?` }); await this.until(() => !!v.call && (this.net ? this.told.has(at) : fd), 6.5, () => { if (!this.tricks(0.03)) foeAt = Math.max(foeAt, this.clock + 0.4); else if (!this.net && this.clock > foeAt) fd = true; });
      let theirs = false; if (this.net) { if (!v.call) { v.shown = true; this.put(at, { n: 0 }); } const f = await this.got1(at); fd = !!f.n; theirs = f.n === up; this.x2!.foe = f.x2 === true; } const ok = v.call === up, fok = this.net ? theirs : fd && foeOk; v.shown = true; this.streak(ok); fs = fok ? fs + 1 : 0; if (ok) this.charge(0.3); if (fok) this.foeMeter += 0.2; this.change(); a.play(ok ? "good" : "bad", 0.9); await this.wait(0.55);
      const dy = more("you", ok ? (1 + Math.min(2, this.combo - 1) + (me.role === "gunner" ? 1 : 0)) * this.twice("you") : 0, me), df = more("foe", fok ? (1 + Math.min(2, fs - 1) + (foe.role === "gunner" ? 1 : 0)) * this.twice("foe") : 0, foe); for (const [w, d] of [["you", dy], ["foe", df]] as const) { const shots = Math.max(1, Math.min(6, d)); if (w === "foe" && !fok && !fd) continue; s.fire(w, shots, d > 0); for (let q = 0; q < shots; q++) { a.play("cannon", w === "you" ? 0.9 : 0.6, 0.9 + Math.random() * 0.2, q * 0.13); a.play(d ? "hit" : "splash", w === "you" ? 0.8 : 0.6, 0.9 + Math.random() * 0.2, 0.5 + q * 0.13); } }
      if (dy > 2) this.banner(this.combo >= 3 ? "FULL VOLLEY!" : "DIRECT HIT!", `${this.combo} in a row`, "#ffd84a", 1); await this.wait(0.75); v.b = Math.max(0, v.b - dy); v.a = Math.max(0, v.a - df); s.gun.b = Math.round(((HULL - v.b) / HULL) * 9); s.gun.a = Math.round(((HULL - v.a) / HULL) * 9); this.change(); await this.wait(0.8); A = B;
    } const w = this.ahead(); if (Math.min(v.a, v.b) <= 0) { for (const q of ["you", "foe"] as const) if ((q === "you" ? v.a : v.b) <= 0) sinkShip(s, q, (id, vol, r) => a.play(id, vol, r)); a.duck(0.35, 4); this.set({ stage: "watch" }); await this.wait(UNDER + 0.15); this.banner(w === "you" ? "THEIR SHIP IS SUNK!" : w === "foe" ? "YOUR SHIP IS SUNK!" : "BOTH SHIPS SUNK!", w === "you" ? "Down to the bottom of the sea" : w === "foe" ? "Swim for it!" : "", w === "foe" ? "#ff6a5a" : "#ffd84a", 1.9); await this.wait(SUNK - UNDER); } return w;
  }

  // ---------- treasure dive ----------
  /** Eight treasures for one set of chests, then three new ones. Both captains are dealt the same. */
  private *sinking(R: () => number): Generator<{ h: Haul; item: string; bin: number }, never> { const kinds = shuffled(HAULS, R), said = new Set<string>(); for (let n = 0; ; n++) { const h: Haul = n % 2 ? kinds[(n >> 1) % kinds.length] : crewHaul(R), L = shuffled(h.bins.flatMap(([, M], bin: number) => shuffled(M, R).slice(0, 4).map((item) => ({ h, item, bin }))).filter((x) => !said.has(x.item)), R).slice(0, 8); for (const x of L) { said.add(x.item); yield x; } if (said.size > 150) said.clear(); } }
  private bin = -1; private binAt = 0;
  /** Which chest? */
  sort(i: number) { const v = this.v; if (v.stage !== "dive" || !this.playing || v.frozen > 0 || v.lock > 0 || v.picked >= 0 || !v.haul?.item) return; v.picked = i; v.right = this.bin; this.change(); }
  private async dive(me: Card, foe: Card): Promise<Won> {
    const { s, a, v } = this, x = s.x.dive, key = `dive${v.results.length}`, GOAL = 24, G = this.sinking(this.roll(key)); let mine = me.role === "shooter" ? 2 : 0, theirs = foe.role === "shooter" ? 2 : 0; x.a = mine; x.b = theirs; let bankA = 0, bankB = 0; let old: Haul | null = null, win = false;
    const add = (w: Side, n: number) => { if (w === "you") mine = Math.min(GOAL, mine + n); else theirs = Math.min(GOAL, theirs + n); v.a = mine; v.b = theirs; }; v.a = mine; v.b = theirs;
    const deal = () => { const q = G.next().value; if (q.h !== old) { old = q.h; a.play("reveal", 0.7); x.bins = q.h.bins.map((b) => b[0]); } this.bin = q.bin; this.binAt = this.clock; const T = Math.max(3.4, 5.2 - (this.clock - t0) * 0.03); Object.assign(x, { item: q.item, from: s.t, d: T, gone: 0 }); Object.assign(v, { picked: -1, right: -1, haul: { ask: q.h.ask, item: q.item, bins: q.h.bins.map((b) => b[0]) } }); dueAt = this.clock + T; this.change(); };
    const t0 = this.clock; let dueAt = 0, busy = false, foeAt = this.clock + 2.4, foeRun = 0; this.set({ stage: "dive" }); deal();
    const next = (d: number) => { busy = true; this.soon(d, () => { busy = false; if (this.playing && v.stage === "dive") deal(); }); };
    this.pull2 = () => { for (const m of this.heard.splice(0)) if (m.k === "gem") { const n = Math.max(-1, Math.min(6, Number(m.by) || 0)); add("foe", n); if (n > 0) X.haul(s, "foe", 0, n, false); else X.spill(s, "foe"); } };
    await this.until(() => win || !!this.told.get(key), 48, () => {
      this.pull2?.(); if (v.lock > 0) v.lock = Math.max(0, v.lock - 0.03); const ok = this.tricks(0.03); if (!ok) foeAt = Math.max(foeAt, this.clock + 0.4);
      if (!busy && v.picked >= 0) { const good = v.picked === this.bin; this.streak(good); if (good) { let n = (this.combo >= 4 ? 2 : 1) * this.twice("you"); bankA += n * edge(me) * 1.4; if (bankA >= 1) { bankA--; n++; } a.play("good", 0.8, 1 + Math.min(6, this.combo) * 0.05); a.play("coin", 0.9, 1 + Math.min(6, this.combo) * 0.06, 0.3); X.haul(s, "you", v.picked, n, true); add("you", n); this.charge(0.22); this.net?.send({ k: "gem", by: n }); s.pop(0, 14, n > 1 ? `+${n}` : "+1", n > 1 ? "#ffd84a" : "#ffffff", n > 1 ? 26 : 18); if (this.combo === 4) this.banner("DOUBLE HAUL!", "Keep the streak alive", "#ffd84a", 0.9); next(0.34); } else { a.play("bad", 0.9); a.play("splash", 0.5); X.spill(s, "you"); x.item = ""; if (mine > 0) { add("you", -1); this.net?.send({ k: "gem", by: -1 }); } v.lock = 0.9; next(0.95); } }
      else if (!busy && this.clock > dueAt) { x.gone = 1; x.item = ""; v.right = this.bin; this.streak(false); a.play("gasp", 0.4); this.set({}); next(0.6); }
      if (!this.net && this.clock > foeAt) { const k = this.skill; if (Math.random() < 0.6 + k * 0.36) { foeRun++; let n = (foeRun >= 4 ? 2 : 1) * this.twice("foe"); bankB += n * edge(foe) * 1.4; if (bankB >= 1) { bankB--; n++; } add("foe", n); X.haul(s, "foe", 0, n, false); this.foeMeter += 0.12; } else { foeRun = 0; if (theirs > 0) { add("foe", -1); X.spill(s, "foe"); } } foeAt = this.clock + (3.1 - k * 1.6) * (0.7 + Math.random() * 0.6); }
      if (mine >= GOAL || theirs >= GOAL) win = true; });
    v.haul = null; x.item = ""; const lead = (): Won => (mine === theirs ? "tie" : mine > theirs ? "you" : "foe"), w = this.net ? await this.rule(key, lead) : lead(); this.pull2 = null; this.banner(mine >= GOAL || theirs >= GOAL ? "CHEST FULL!" : "TIME!", `${mine} against ${theirs}`, "#ffd84a", 1.4); a.play("whistle", 0.7); s.roar(1, 2); await this.wait(1.4); return w;
  }

  // ---------- mast climb ----------
  /** Which came first? */
  first(i: number) { const v = this.v; if (v.stage !== "climb" || !this.playing || v.frozen > 0 || v.lock > 0 || v.gust || v.picked >= 0 || !v.story) return; v.picked = i; v.right = this.bin; this.change(); }
  private held2 = 0;
  hang() { const g = this.v.gust; if (!g) return; this.held2++; g.n = Math.max(0, g.n - 1); this.a.play("pick", 0.6, 1 + (8 - g.n) * 0.06); this.s.shake(1.5); this.change(); }
  private async climb(me: Card, foe: Card): Promise<Won> {
    const { s, a, v } = this, x = s.x.climb, key = `climb${v.results.length}`, R = this.roll(key), TOP = 16; let mine = me.role === "racer" ? 2 : 0, theirs = foe.role === "racer" ? 2 : 0, bankA = 0, bankB = 0, win = false; x.a = x.view = mine; x.b = theirs; v.a = mine; v.b = theirs;
    const go = (w: Side, n: number) => { if (w === "you") { mine = Math.max(0, Math.min(TOP, mine + n)); this.net?.send({ k: "rung", by: n }); X.climbTo(s, "you", mine); } else { theirs = Math.max(0, Math.min(TOP, theirs + n)); X.climbTo(s, "foe", theirs); } v.a = mine; v.b = theirs; if (mine >= TOP || theirs >= TOP) win = true; };
    const said = new Set<string>(), deal = () => { let i = 0, j = 0, tries = 0; do { i = Math.floor(R() * STORY.length); const far = Math.max(6, 28 - said.size); j = i + (R() < 0.5 ? -1 : 1) * (3 + Math.floor(R() * far)); tries++; } while ((j < 0 || j >= STORY.length || Math.abs(STORY_AT[i] - STORY_AT[j]) < STORY_APART || said.has(`${Math.min(i, j)}-${Math.max(i, j)}`)) && tries < 200); j = Math.max(0, Math.min(STORY.length - 1, j)); said.add(`${Math.min(i, j)}-${Math.max(i, j)}`); this.bin = i < j ? 0 : 1; Object.assign(v, { picked: -1, right: -1, story: { a: STORY[i], b: STORY[j] } }); this.change(); };
    // The storm comes at the same moments for both.
    const storms = [15, 33, 52].map((t) => t + this.roll(`${key}wind`)() * 4), t0 = this.clock; let busy = false, foeAt = this.clock + 2.6, foeRun = 0; this.set({ stage: "climb" }); deal();
    const next = (d: number) => { busy = true; this.soon(d, () => { busy = false; if (this.playing && v.stage === "climb") deal(); }); };
    this.pull2 = () => { for (const m of this.heard.splice(0)) if (m.k === "rung") go("foe", Math.max(-2, Math.min(4, Number(m.by) || 0))); };
    await this.until(() => win || !!this.told.get(key), 75, () => {
      this.pull2?.(); if (v.lock > 0) v.lock = Math.max(0, v.lock - 0.03); const ok = this.tricks(0.03); if (!ok) foeAt = Math.max(foeAt, this.clock + 0.4);
      if (storms.length && this.clock - t0 > storms[0]) { storms.shift(); v.gust = { n: 9, left: 3 }; s.tween(x, { gust: 1 }, 0.4); a.play("grow", 1); s.shake(8); this.banner("STORM! HOLD ON!", "Tap fast", "#8ae0ff", 1); if (!this.net && Math.random() > 0.45 + this.skill * 0.5) this.soon(3, () => { if (this.playing) go("foe", -1); }); foeAt = Math.max(foeAt, this.clock + 3.2); }
      if (v.gust) { v.gust.left -= 0.03; if (v.gust.n <= 0) { v.gust = null; s.tween(x, { gust: 0 }, 0.5); a.play("free", 0.9); this.banner("YOU HELD ON!", "", "#8aff9a", 0.8); } else if (v.gust.left <= 0) { v.gust = null; s.tween(x, { gust: 0 }, 0.5); a.play("lose", 0.6); go("you", -2); this.streak(false); this.banner("BLOWN DOWN!", "", "#ff7a6a", 0.9); } return; }
      if (!busy && v.picked >= 0) { const good = v.picked === this.bin; this.streak(good); if (good) { let n = (this.combo >= 4 ? 2 : 1) * this.twice("you"); bankA += n * edge(me) * 1.2; if (bankA >= 1) { bankA--; n++; } a.play("good", 0.8, 1 + Math.min(6, this.combo) * 0.05); a.play("heave", 0.4, 1.3); this.charge(0.26); go("you", n); s.pop(-Math.min(s.vw * 0.25, 92), -40, n > 1 ? `UP ${n}!` : "UP!", n > 1 ? "#ffd84a" : "#ffffff", 18); next(0.42); } else { a.play("bad", 0.9); go("you", -1); v.lock = 1.1; next(1.15); } }
      if (!this.net && this.clock > foeAt) { const k = this.skill; if (Math.random() < 0.55 + k * 0.4) { foeRun++; let n = (foeRun >= 4 ? 2 : 1) * this.twice("foe"); bankB += n * edge(foe) * 1.2; if (bankB >= 1) { bankB--; n++; } go("foe", n); this.foeMeter += 0.16; } else { foeRun = 0; go("foe", -1); } foeAt = this.clock + (5.9 - k * 2.7) * (0.7 + Math.random() * 0.6); } });
    v.story = null; v.gust = null; s.tween(x, { gust: 0 }, 0.4); const lead = (): Won => (mine === theirs ? "tie" : mine > theirs ? "you" : "foe"), w = this.net ? await this.rule(key, lead) : lead(); this.pull2 = null; this.banner(Math.max(mine, theirs) >= TOP ? "TOP OF THE WORLD!" : "TIME!", "", "#ffd84a", 1.5); a.play("bell", 0.9); s.confetti((w === "tie" ? 0 : w === "you" ? -1 : 1) * 90, -60, 90, 70); s.roar(1, 2); await this.wait(1.5); return w;
  }

  // ---------- memory deck ----------
  private flips: number[] = [];
  flip(i: number) { const v = this.v, c = v.board[i]; if (v.stage !== "cards" || !v.mine || !c || c.up || c.by) return; v.mine = false; this.flips.push(i); this.change(); }
  private async cards(me: Card, foe: Card): Promise<Won> {
    const { s, a, v } = this, x = s.x.cards, key = `cards${v.results.length}`, R = this.roll(key), take = Array.from({ length: 7 }, () => this.meals.next()); const slots: Slot[] = take.flatMap((m, pair) => [{ pair, kind: "face" as const, label: m[2], face: m[1], up: false, by: null }, { pair, kind: m[3], label: m[0], face: "", up: false, by: null }]); slots.push({ pair: -1, kind: "kraken", label: "Kraken", face: "", up: false, by: null }); v.board = shuffled(slots, R); v.a = v.b = 0; this.set({ stage: "cards", question: "", mine: false });
    /** What the rival still remembers. */
    const mind = new Map<number, number>(), keep = 0.3 + this.skill * 0.6, note = (i: number) => { if (!this.net && Math.random() < keep) mind.set(i, v.board[i].pair); };
    const peeks = (c: Card) => (c.role === "trickster" ? 4 : 0) + D.PEEK[c.rarity], see = peeks(me);
    if (see) { const L = v.board.map((_, i) => i).filter((i) => v.board[i].kind !== "kraken").sort(() => Math.random() - 0.5).slice(0, see); this.banner("A QUICK PEEK", see === 1 ? "Remember this one" : `Remember these ${["two", "three", "four", "five", "six"][see - 2]}`, "#d08cff", 1.6); for (const i of L) v.board[i].up = true; a.play("reveal", 0.8); this.change(); await this.wait(2.8); for (const i of L) v.board[i].up = false; this.change(); await this.wait(0.4); } if (!this.net) for (const i of [...v.board.keys()].sort(() => Math.random() - 0.5).slice(0, peeks(foe))) mind.set(i, v.board[i].pair); if (this.net) await this.meet(key);
    let turn: Side = (this.roll(`${key}coin`)() < 0.5) === (this.net?.host ?? true) ? "you" : "foe";
    for (let n = 0; n < 28 && v.a < 4 && v.b < 4; n++) {
      x.turn = turn; this.set({ turn }); const open: number[] = []; let ended = false;
      for (let k = 0; k < 2 && !ended; k++) {
        const free = v.board.map((c, i) => (c.up || c.by ? -1 : i)).filter((i) => i >= 0), at = `${key}-${n}-${k}`; let i = free[0];
        if (turn === "you") { this.flips = []; v.mine = true; this.change(); await this.until(() => this.flips.length > 0, 11); v.mine = false; i = this.flips[0] ?? any(free); this.put(at, { i }); }
        else if (this.net) { await this.until(() => this.told.has(at), 13, undefined, true); const m = await this.got1(at); i = free.includes(Number(m.i)) ? Number(m.i) : free[0]; }
        else { await this.wait(0.75 + Math.random() * 0.7); if (k === 1) { const p = v.board[open[0]].pair, know = free.find((q) => mind.get(q) === p && v.board[q].pair === p); i = know ?? any(free.filter((q) => !mind.has(q)).length ? free.filter((q) => !mind.has(q)) : free); } else { const seen = new Map<number, number>(); let pairAt = -1; for (const q of free) { const p = mind.get(q); if (p === undefined || p < 0 || v.board[q].pair !== p) continue; if (seen.has(p)) pairAt = q; seen.set(p, q); } const fresh = free.filter((q) => !mind.has(q)); i = pairAt >= 0 ? pairAt : any(fresh.length ? fresh : free); } }
        const c = v.board[i]; c.up = true; note(i); open.push(i); a.play(c.kind === "kraken" ? "grow" : "pick", 1, c.kind === "kraken" ? 1 : 1.1 + k * 0.15); this.change(); await this.wait(c.kind === "kraken" ? 0.5 : 0.55);
        if (c.kind === "kraken") { ended = true; c.by = turn; for (const q of open) if (q !== i) v.board[q].up = false; X.wakeKraken(s); a.play("bigsplash", 1); this.banner("KRAKEN!", "It shuffles the whole table", "#5affc0", 1.7); await this.wait(1.1); const down = v.board.map((z, q) => (z.up || z.by ? -1 : q)).filter((q) => q >= 0), mixed = shuffled(down.map((q) => v.board[q]), this.roll(`${key}kraken`)); down.forEach((q, z) => { v.board[q] = mixed[z]; }); mind.clear(); a.play("spin", 0.9); this.change(); await this.wait(1.2); }
      }
      if (ended) { turn = other(turn); continue; } const [p, q] = open.map((i) => v.board[i]);
      if (p.pair === q.pair) { p.by = q.by = turn; if (turn === "you") { v.a++; this.streak(true); } else v.b++; a.play(turn === "you" ? "epic" : "pass", 0.9); X.winPair(s, turn); s.roar(turn === "you" ? 1 : 0.6, 1.4); this.banner(turn === "you" ? "PAIR!" : "THEY GOT ONE", turn === "you" && v.a < 4 ? "Go again" : "", turn === "you" ? "#ffd84a" : "#ff8a7a", 1); this.change(); await this.wait(1.15); }
      else { p.bad = q.bad = true; if (turn === "you") this.streak(false); a.play("bad", turn === "you" ? 0.7 : 0.35); this.change(); await this.wait(1.15); p.up = q.up = false; p.bad = q.bad = false; this.change(); await this.wait(0.3); turn = other(turn); }
    } s.confetti(0, -60, 60, 60); await this.wait(0.7); return this.ahead();
  }

  // ---------- serpent spell ----------
  private async serpent(me: Card, foe: Card): Promise<Won> {
    const { s, a, v } = this, x = s.x.serpent; v.a = v.b = 100; this.playing = true; x.to = 1;
    for (let n = 0; n < 9 && v.a > 0 && v.b > 0; n++) {
      const at0 = this.askAt = `serpent${v.results.length}-${n}`, [word, clue] = this.words.next(); if (this.net) { await this.meet(at0); this.askedAt = this.clock; this.x2 = { you: false, foe: false }; } const R = this.roll(at0 + "mix"), good = word.split(""); let rest = shuffled(good, R); for (let g = 0; g < 9 && rest.join("") === word; g++) rest = shuffled(good, R); this.target = word; this.chosen = ""; v.asked++; const T = 15, k = this.skill, can = Math.random() < 0.62 + k * 0.34; Object.assign(v, { shown: false, shadow: "", hint: `${clue} (${word.length} letters)` }); this.again.clear(); v.near = "";
      Object.assign(x, { word: rest.join(""), sure: 0, rise: 0, clue }); s.tween(x, { rise: 1 }, 0.6, "lin"); s.splash(0, 54, 1.4); a.play("bigsplash", 0.5); a.play("mystery", 0.6); this.set({ stage: "serpent", question: rest.join(" ") }); let at = this.clock + T * (0.78 - k * 0.42) * (0.7 + Math.random() * 0.5), left = T; if (!can || this.net) at = 1e9;
      // Every so often one letter jumps to where it belongs.
      const steps = Math.min(word.length - 2, 5); const settle = (m: number) => { const L = [...x.word], w = good[m], from = L.indexOf(w, m); if (from < 0) return; L.splice(from, 1); L.splice(m, 0, w); x.word = L.join(""); x.sure = m + 1; v.question = L.join(" "); a.play("pass", 0.6, 1 + m * 0.08); };
      const early = () => { const f = this.told.get(at0); return !!f?.ok && this.clock - this.askedAt > Number(f.t) + 0.12; }; await this.until(() => !!this.chosen || early(), T, (l) => { left = l; const p = 1 - l / T; if (x.sure < steps && p > 0.24 + (x.sure * 0.66) / steps) settle(x.sure); if (!this.tricks(0.03)) at = Math.max(at, this.clock + 0.5); if (this.clock > at && !this.chosen) this.chosen = "foe"; });
      let w = this.chosen as Side | ""; if (this.net) { v.shown = true; if (w !== "you") this.put(at0, { ok: false, t: 99 }); const f = await this.got1(at0), mine = w === "you", theirs = f.ok === true, d = Number(f.t) - this.guessT; this.x2!.foe = f.x2 === true; w = mine && theirs ? ((d === 0 ? this.net.host : d > 0) ? "you" : "foe") : mine ? "you" : theirs ? "foe" : ""; if (w) left = Math.max(0, T - (w === "you" ? this.guessT : Number(f.t))); } const f = left / T; x.word = word; x.sure = word.length; v.shown = true; this.set({ shadow: word }); a.play("reveal", 0.8); await this.wait(0.45);
      if (w) { const who = w === "you" ? me : foe, d = Math.round((16 + 24 * f) * (who.role === "gunner" ? 1.3 : 1) * (1 + edge(who))) * this.twice(w), q = w === "you" ? 1 : -1; if (w === "you") { this.streak(true); this.charge(0.36); } else { this.streak(false); this.foeMeter += 0.3; } a.play(d > 38 ? "mega" : "surge", 1); await this.wait(X.bite(s, other(w), d / 60)); a.play("bigsplash", 1); a.play("hit", 0.9); if (w === "you") v.b = Math.max(0, v.b - d); else v.a = Math.max(0, v.a - d); s.pop(q * 90, 10, String(d), w === "you" ? "#ffd84a" : "#ff6a5a", d > 38 ? 32 : 24); this.change(); if (v.a <= 0 || v.b <= 0) { a.play("ko", 1); a.duck(0.2, 2.6); sinkRaft(s, other(w), q * Math.min(s.vw / 2 - 44, 196), (id, vol, r) => a.play(id, vol, r)); await this.wait(1.8); this.banner(w === "you" ? "THEIR RAFT IS SUNK!" : "YOUR RAFT IS SUNK!", "", w === "you" ? "#ffd84a" : "#ff6a5a", 1.7); await this.wait(1.9); break; } await this.wait(1.5); }
      else { a.play("gasp", 0.6); this.streak(false); s.tween(x, { rise: 0 }, 0.5, "lin"); await this.wait(1.5); }
    } return this.ahead();
  }

  // ---------- winner takes the crew ----------
  private async final() {
    const { s, a, v } = this, my = this.crew("you").length, fo = this.crew("foe").length, pull = { you: this.might("you"), foe: this.might("foe") }; a.music("", 0.6); this.set({ stage: "watch", event: null }); this.banner("THE LAST FIGHT", "Winner takes the whole crew", "#5affc0", 2.6); a.play("grow", 1); await this.wait(1.2); await s.change("final", () => { s.st.d = 3; s.st.storm = 0; s.st.whirl = 0; s.tug.p = 0; s.tug.show = 0; s.muster(0.01); }); s.tween(s.st, { storm: 0.85, whirl: 1 }, 1.6); s.tween(s.tug, { show: 1 }, 2); a.play("grow", 1); s.shake(8); await this.wait(1.3); a.music("m4", 0.5); this.skipNow = false; this.set({ stage: "how" }); await this.until(() => this.skipNow, 9, undefined, true); await this.meet("final"); this.heard = []; this.x2 = null;
    this.set({ stage: "watch" }); for (let i = 3; i > 0; i--) { this.set({ count: i }); a.play("count", 1, 1 + (3 - i) * 0.12); await this.wait(0.62); } this.set({ count: 0 }); a.play("go", 1);
    let p = (my - fo) * 0.06 + (pull.you - pull.foe) * 0.5; s.tween(s.tug, { p }, 0.8, "back"); this.banner("HEAVE!", my === fo ? "Even crews" : my > fo ? `${my} pull with you. You start ahead!` : `Only ${my} pull with you. Dig deep!`, "#5affc0", 1.6); Object.assign(v, { meter: this.crew("you").some((c) => c.role === "trickster") ? 0.6 : 0, doubles: 0, frozen: 0, ink: 0, feed: [], grow: 1 }); this.foeMeter = 0; this.foeDouble = 0; this.combo = 0; this.openBook(); this.playing = true; this.set({ stage: "final" });
    const heave = (w: Side, e: ParsedEntry) => { const n = w === "you" ? my : fo, d = (D.PULL[e.tier] ?? 0.1) * (1 + (n - 5) * 0.08) * (1 + pull[w]) * v.grow * this.twice(w); if (w === "you") this.net?.send({ k: "row", q: this.gave, name: e.name, tier: e.tier, by: d }); tug(w, d, e.tier); }, tug = (w: Side, d: number, tier: string) => { p += w === "you" ? d : -d; s.heave(w === "you" ? d : -d); a.play("heave", w === "you" ? 1 : 0.6, w === "you" ? 1 : 0.88); if (w === "you") s.pop(0, -30, D.TIER_NAME[tier] || "HEAVE!", D.TIER_COLOR[tier] ?? "#fff", d > 0.2 ? 28 : 19); }; this.pull = (e) => heave("you", e); let next = this.clock + 2.4 + this.gap(0) * 0.6, stage = 0; if (this.net) { next = Infinity; this.pull2 = () => this.foeRows((e, d) => { this.feed(e.name, e.tier, "foe"); tug("foe", d, e.tier); }); } const t0 = this.clock; const G = [1, 1.35, 1.8, 2.5, 3.5, 5];
    await this.until(() => this.net && !this.net.host ? this.told.has("flag") : Math.abs(p) >= 1, this.net && !this.net.host ? 175 : 150, () => { this.pull2?.(); this.page(); const ok = this.tricks(0.03); if (!ok) next = Math.max(next, this.clock + 0.4); if (this.clock > next && Math.abs(p) < 1) { const e = this.foeWord(); this.feed(e.name, e.tier, "foe"); this.foeMeter += (D.METER[e.tier] ?? 0.3) * 0.5; heave("foe", e); next = this.clock + this.gap(p) * 1.04; } const g = Math.min(5, Math.floor((this.clock - t0) / 15)); if (g > stage && Math.abs(p) < 1) { stage = g; v.grow = G[g]; a.play("grow", 1); s.shake(8); this.banner("THE WHIRLPOOL GROWS", `Every pull is ${G[g]}x stronger`, "#5affc0", 1.5); } v.a = Math.max(0, Math.min(1, (p + 1) / 2)); v.b = 1 - v.a; }, true);
    this.pull = null; this.playing = false; Object.assign(v, { frozen: 0, ink: 0, foeStall: 0 }); const lead = (): Won => (Math.abs(p) < 0.04 ? "tie" : p > 0 ? "you" : "foe"), win = this.net ? await this.rule("flag", lead) : lead(); this.pull2 = null;
    // Time ran out with the rope in the middle: both captains keep their crews.
    if (win === "tie") { v.won = false; v.draw = true; this.net?.report({ won: false, draw: true, lives: 0, stolen: v.stats.stolen, lost: v.stats.lost, ...typed(v.stats) }); this.set({ stage: "watch", say: null }); a.music("", 0.5); a.play("whistle", 1); s.tween(s.tug, { p: 0 }, 0.5); s.tween(s.st, { whirl: 0, storm: 0 }, 2); this.banner("IT'S A DRAW!", "Both captains keep their crews", "#8ae0ff", 2.6); await this.wait(3); await s.change("harbor", () => { s.st.d = 3; s.tug.p = 0; s.st.whirl = 0; s.st.storm = 0; s.muster(0.01); }); this.set({ stage: "end" }); this.soon(2.2, () => a.music("m1", 1)); return; }
    v.won = win === "you"; this.net?.report({ won: v.won, lives: v.won ? 1 : 0, stolen: v.stats.stolen, lost: v.stats.lost, ...typed(v.stats) }); this.set({ stage: "watch", say: null }); a.music("", 0.5); a.play("swallow", 1); s.endTug(win); await this.wait(0.7); sinkShip(s, other(win), (id, vol, r) => a.play(id, vol, r)); await this.wait(UNDER + 0.2); this.banner(v.won ? "THE FLAG IS YOURS!" : "THE FLAG IS LOST", "", v.won ? "#ffd84a" : "#ff6a5a", 2); await this.wait(1.2);
    for (const c of v.cards) if (c.side && c.side !== win) { c.side = win; c.stolen = !c.stolen; } await s.change("harbor", () => { for (const m of s.crew) if (m.side !== win) { m.side = win; m.stolen = !m.stolen; } s.st.d = 3; s.tug.p = 0; s.parade(win); }); a.play(v.won ? "win" : "lose", 1); for (let i = 0; i < 9; i++) this.soon(0.7 + i * 1.26, () => a.play("firework", 0.5, 0.9 + Math.random() * 0.25)); this.say(this.o.rival.end[v.won ? 1 : 0], 6); this.set({ stage: "end" }); this.soon(v.won ? 5.6 : 2.2, () => a.music("m1", 1));
  }

  // ---------- plain taps ----------
  aim(id: string) { this.target = id; this.a.play("pick", 0.5); this.change(); }
  choose(id: string) { const v = this.v, c = v.cards.find((x) => x.id === id); if (!c || this.chosen) return; if (v.stage === "champ") { if (c.side !== "you" || (c.tired && this.crew("you").some((x) => !x.tired))) return; } else if (v.stage === "hide") { if (c.side !== "you") return; } else if (v.stage === "steal") { if (c.side !== "foe" || id === v.hidden) return; } else return; this.chosen = id; this.a.play("pick", 1); this.change(); }
  skip() { this.skipNow = true; }
}
export type { Mate };
