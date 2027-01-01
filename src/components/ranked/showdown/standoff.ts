import { tally, typed } from "../tally";
import { Theirs } from "../said";
import type { Question } from "@/data/questions";
import { hintFor } from "../arena";
import { acceptGuess, parseEntries, warmQuestion, type ParsedEntry } from "@/lib/daily";
import { SecondGuess } from "@/lib/second-guess";
import { nameDeck, recent, type Deck, type Seen } from "../questions";
import type { RaidSound } from "../raid/sound";
import type { Link, Move } from "../link";
import * as D from "./data";
import { COMMANDERS, HEARTS, type Commander, type Rival } from "./data";
import type { Plaza } from "./plaza";
import { FINISH_SECONDS } from "../finish/FinishStage";

export type Stage = "watch" | "card" | "rally" | "clash" | "finish" | "won" | "lost" | "drawn";
export interface View {
  /** The "did you mean" answer that Enter will send. */
  near?: string;
  stage: Stage; round: number; cmd: Commander; hearts: [number, number]; side: number; fuse: number; phase: number; /** Goes up each time an answer cools the bomb. */ cooled: number; passes: number; /** Goes up with every new question. */ asked: number; question: string; iced: number; feed: { t: string; tier: string; side: number; n: number }[]; haki: [number, number]; streak: number; now: number; thinking: boolean; clash: { x: number; left: number; total: number; n: number }; left: number; total: number;
  /** The finisher on stage, and who is on the wrong end of it. */
  finish: { f: D.Finish; lose: number } | null; banner: { big: string; small: string; tone: string } | null; say: { t: string; who: number } | null; bounty: [number, number]; note: string; stats: import("../tally").Typed & { answers: number; best: ParsedEntry | null; streak: number; hits: number; seconds: number };
}
export interface Options { rival: Rival; player: readonly [string, string, string]; first: number; finish: D.Finish; foeFinish: D.Finish; /** Another captain on the other end. */ link?: Link; /** Skips straight to the last blow. */ watch?: boolean }
class Over extends Error {}
const any = <T,>(L: readonly T[]) => L[Math.floor(Math.random() * L.length)], mixUp = <T,>(L: readonly T[], R: () => number = Math.random) => L.map((x) => [R(), x] as const).sort((a, b) => a[0] - b[0]).map((x) => x[1]), clip = (x: number) => Math.max(0, Math.min(1, x)), TIERS = ["common", "uncommon", "rare", "epic", "luffillion"], rank = (t: string) => Math.max(0, TIERS.indexOf(t));

export class Standoff {
  v: View; clock = 0; dead = false; private waits: { t: number; go: () => void; no: (e: Error) => void }[] = []; private skipNow = false; q: Question | null = null; private deck: Deck<Question>; used = new Set<string>(); private live = false; private end = 0; private whole = 1; private pending: { e: ParsedEntry; side: number } | "blast" | null = null; private botAt = 0; private words = 0; private wordAt = 0; private beatAt = 0; private got = 0; /** One marine runs the whole match. */ private marine: Commander; private answers = 0; private hush = false;
  constructor(public s: Plaza, public a: RaidSound, public o: Options, private change: () => void) {
    this.net = o.link ?? null; const R = this.net?.rng("setup") ?? Math.random, first = this.net ? COMMANDERS[Math.floor(R() * COMMANDERS.length)] : o.first > 0 ? COMMANDERS[o.first] : COMMANDERS[0]; this.marine = first;
    this.v = { stage: "watch", round: 0, cmd: first, hearts: [HEARTS, HEARTS], side: 0, fuse: 0, phase: 0, cooled: 0, passes: 0, asked: 0, question: "", iced: 0, feed: [], haki: [0, 0], streak: 0, now: 0, thinking: false, clash: { x: 0, left: 0, total: 1, n: 0 }, left: 0, total: 1, finish: null, banner: null, say: null, bounty: [30, this.net ? 30 : Math.round(o.rival.skill * 1600)], note: "", stats: { answers: 0, best: null, streak: 0, hits: 0, seconds: 0 } };
    this.deck = nameDeck(R, 26, 68);
  }
  // ---------- two captains ----------
  private net: Link | null = null; private foeMoves: Move[] = []; private theirSeen: Seen | null = null; private ruling: number | null = null; private even = false;
  private hear(m: Move) { if (m.k === "asked") this.theirSeen = m.seen as Seen; else if (m.k === "nextq") { if (Number(m.n) === this.v.clash.n) this.turnPage(); } else if (m.k === "won") { this.ruling = m.side === "draw" ? -1 : m.side === this.net!.role ? 0 : 1; if (typeof m.x === "number") this.v.clash.x = -m.x; } else this.foeMoves.push(m); }
  /** Goes on once both captains are here, so neither starts behind. */
  private async meet(at: string) { const N = this.net; if (!N) return; N.arrive(at); while (!N.meet(at)) { N.hold(true); await this.wait(0.03); } N.hold(false); }
  /** Tells the server who won, the moment it is known. */
  private settle(win: number) { this.net?.report(win < 0 ? { won: false, draw: true, lives: 0, stolen: 0, lost: 0, ...typed(this.v.stats) } : { won: win === 0, lives: win ? 0 : Math.max(1, this.v.hearts[0]), stolen: 0, lost: 0, ...typed(this.v.stats) }); }
  private set(p: Partial<View>) { Object.assign(this.v, p); this.change(); }
  private wait(d: number) { return new Promise<void>((go, no) => { if (this.dead) no(new Over()); else this.waits.push({ t: this.clock + d, go, no }); }); }
  private soon(d: number, f: () => void) { void this.wait(d).then(f, () => undefined); }
  private async until(done: () => boolean, d: number) { const end = this.clock + d; this.set({ total: d, left: d }); while (this.clock < end && !done()) { await this.wait(0.03); this.v.left = Math.max(0, end - this.clock); this.change(); } }
  tick(dt0: number) { if (this.net) { for (const m of this.net.take()) this.hear(m); const v = this.v; this.net.eye(() => ({ hp: [Math.max(0, v.hearts[0]), Math.max(0, v.hearts[1])], of: 3, round: v.round, q: v.question, side: v.stage === "rally" ? v.side : -1 })); } const dt = Math.min(dt0, 0.1); this.clock += dt; this.v.now = this.clock; if (this.v.stage === "rally" || this.v.stage === "clash") this.v.stats.seconds += dt; if (!this.waits.length) return; const L = this.waits.filter((w) => w.t <= this.clock); if (!L.length) return; this.waits = this.waits.filter((w) => w.t > this.clock); for (const w of L) w.go(); }
  stop() { this.dead = true; this.net?.hold(false); for (const w of this.waits) w.no(new Over()); this.waits = []; }
  private banner(big: string, small = "", tone = "#ffd84a", d = 1.5) { const b = { big, small, tone }; this.set({ banner: b }); this.soon(d, () => { if (this.v.banner === b) this.set({ banner: null }); }); }
  private say(t: string, who: number, d = 2.2) { if (this.net) return; const q = { t, who }; this.set({ say: q }); this.soon(d, () => { if (this.v.say === q) this.set({ say: null }); }); }

  async run() {
    try {
      await this.intro(); const { v, a } = this; let lead = this.net && !this.net.host ? 1 : 0; if (this.o.watch) { await this.lastBlow(0); await this.finish(0); return; }
      for (;;) {
        // Both on their last life: one showdown, and it is over.
        if (v.hearts[0] === 1 && v.hearts[1] === 1) { await this.clashRound(); break; }
        lead = await this.round(lead); if (Math.min(...v.hearts) <= 0) { const win = v.hearts[0] > 0 ? 0 : 1; this.settle(win); a.music("", 0.3); this.banner("FINISH THEM!", "", win ? "#8a9cff" : "#ff7a5a", 1.4); await this.wait(0.9); await this.lastBlow(win); break; }
      }
      if (this.even) { a.play("cool", 0.6); this.banner("IT'S A DRAW!", "", "#ffe08a", 2.4); await this.wait(2.4); this.set({ stage: "drawn" }); a.music("m1", 1); return; }
      await this.finish(v.hearts[0] > 0 ? 0 : 1);
    } catch (e) { if (!(e instanceof Over)) throw e; }
  }
  private async intro() { const { s, a, o } = this; /* what either captain was asked lately goes to the back, the same way on both screens */ if (this.net) { const mine = recent(["name"]); this.net.send({ k: "asked", seen: mine }); while (!this.theirSeen) { this.net.hold(true); await this.wait(0.03); } this.net.hold(false); this.deck.sort([mine, this.theirSeen]); } a.music("", 0.5); a.play("open", 1); const [y, r] = await Promise.all([s.runner(o.player[0], o.player[1]), s.runner(o.rival.id, o.rival.name)]); if (this.dead) throw new Over(); s.men = [y, r]; s.st.chain = 1; s.st.dark = 1; s.tween(s.st, { dark: 0 }, 1.2); this.banner("EXECUTION GROUNDS", "Two pirates. One very big cannon.", "#ffffff", 2); await this.wait(2); this.say(o.rival.hello, 1, 2.6); if (!this.net) await this.wait(1.5); }

  // ---------- one commander ----------
  private async round(lead: number) {
    const { v, s, a } = this, c = this.marine; v.round++; Object.assign(v, { cmd: c, stage: "watch", feed: [], passes: 0, note: "", iced: 0, side: lead }); a.music(v.round < 3 ? "m2" : "m3", 0.6); if (v.round === 1) { a.play("arrive", 0.9); const [r] = await Promise.all([s.runner(c.id, c.name), this.wait(0.05)]); if (this.dead) throw new Over(); void s.takeCommand(r, c.move); await this.wait(0.9); a.play("land", 0.9); this.banner(c.name, "Runs the whole execution", c.color, 1.5); s.aimAt(lead); a.play("swing", 0.8); this.skipNow = false; this.set({ stage: "card" }); await this.until(() => this.skipNow, 6); }
    else { this.banner(`ROUND ${v.round}`, lead ? `The cannon is on ${this.o.rival.name}` : "The cannon is on you", c.color, 1.3); s.aimAt(lead); a.play("swing", 0.8); await this.wait(1.4); } await this.meet(`card${v.round}`);
    this.used.clear(); this.newQ(); this.answers = 0; this.light(D.fuseFor(0) + D.FUSE.fresh);
    this.set({ stage: "rally", side: lead }); const side = await this.rally(lead); // the fuse ran out on `side`
    await this.shoot(side);
    s.lower(); await this.wait(1); return side;
  }
  private light(d: number) { this.whole = d; this.end = this.clock + d; }
  private again = new SecondGuess();
  /** An answer counts as taken the moment it is sent. */
  /** What the rival has pushed with in the Last Stand. */ private theirSaid = new Theirs(); private saidTo = "";
  taken(name: string) { const p = this.pending; return this.used.has(name) || this.theirSaid.has(this.q?.id, name) || (!!p && p !== "blast" && p.e.name === name); }
  /** What a hint would say now. */
  private gave = "";
  hint() { return this.live ? hintFor(this.q, this.theirSaid.spent(this.q, this.used)) : null; }
  private newQ() { this.prev = null; this.again.clear(); this.v.near = ""; this.q = this.deck.next(); warmQuestion(this.q); this.used = new Set(); this.got = 0; this.words = this.v.cmd.move === "meteor" && this.v.stage !== "clash" ? 1 : 99; this.wordAt = this.clock + 0.35; this.v.asked++; this.v.question = this.text(); this.change(); }
  /** The last stand changes its question once, at the same moment for both. A word already half typed still counts for a second or two. */
  private paged = true; private prev: { q: Question; used: Set<string>; till: number } | null = null;
  private turnPage() { if (this.paged || !this.live) return; this.paged = true; const old = { q: this.q!, used: this.used, till: this.clock + 2.2 }; this.newQ(); this.prev = old; this.banner("NEW QUESTION!", "", "#ffd84a", 0.9); this.a.play("pick", 0.9, 0.8); }
  private text() { const w = this.q!.prompt.split(" "); return this.words >= w.length ? this.q!.prompt : w.slice(0, this.words).join(" ") + " …"; }
  private async rally(side: number) {
    const { v, s, a } = this, R = this.o.rival; const turn = (first: boolean) => { v.side = side; this.pending = null; v.iced = v.cmd.move === "ice" && side === 0 ? 3 : 0; v.note = ""; if (v.iced) a.play("freeze", 0.7); const known = Math.min(1, v.feed.length / 12); this.botAt = this.clock + (R.think * (0.55 + Math.random() * 0.95) + (first ? 0.9 : 0) + known * 0.9 + (v.cmd.move === "ice" ? 0.5 : 0) + (v.cmd.move === "magma" ? 0.5 : 0)); if (Math.random() < R.blank + v.passes * 0.012) this.botAt = this.clock + 99; if (this.net) this.botAt = Infinity; v.thinking = side === 1; this.change(); };
    turn(true); this.live = true; try { for (;;) {
      await this.wait(0.03); const left = this.end - this.clock, k = clip(1 - left / this.whole); v.fuse = clip(1 - left / D.FUSE.start); /* the fuse is drawn shorter as it shrinks */ const hot = Math.min(3.4, this.whole * 0.5), ph = left < hot ? 2 : k > 0.42 ? 1 : 0; if (ph !== v.phase) { v.phase = ph; if (ph) a.play(ph === 1 ? "cock" : "steady", 0.9); } s.aim.heat += ((ph === 2 ? 0.55 + 0.45 * clip(1 - left / hot) : ph * 0.28) - s.aim.heat) * 0.3; s.aim.tight = k; const gap = ph === 2 ? 0.26 + left * 0.07 : ph ? 0.55 : 1; if (this.clock > this.beatAt) { this.beatAt = this.clock + gap; a.play("beat", ph === 2 ? 1 : 0.55, ph === 2 ? 1.12 : 1); }
      if (this.words < 90 && this.clock > this.wordAt) { this.words++; this.wordAt = this.clock + 0.42; v.question = this.text(); if (this.words > 30) this.words = 99; } if (v.cmd.move === "roots") v.haki = [Math.max(0, v.haki[0] - 0.0009), Math.max(0, v.haki[1] - 0.0009)];
      let sent: number | null = null, out = false; if (this.net && side === 1 && !this.pending) { const m = this.foeMoves.shift(); if (m?.k === "boom") out = true; else if (m?.k === "blast") { this.pending = "blast"; sent = Number(m.left) || 0; } else if (m?.k === "pass") { this.pending = { e: this.theirs(m), side: 1 }; sent = Number(m.left) || 0; } }
      if (out) { this.net!.hold(false); return 1; }
      if (side === 1 && !this.pending && !this.net) { if (v.haki[1] >= 1 && left < 1.7 && this.botAt > this.clock + left) this.pending = "blast"; else if (this.clock > this.botAt) { const e = this.botEntry(); if (e) this.pending = { e, side: 1 }; } }
      this.change(); if (!this.pending) { if (left <= 0) { if (!this.net) return side; if (side === 0) { this.net.send({ k: "boom" }); return 0; } this.net.hold(true); } continue; } this.net?.hold(false);
      const P = this.pending, to = 1 - side; v.passes++; let cut = 0; if (P === "blast") { v.haki[side] = 0; s.blast(side); a.play("blast", 1); a.duck(0.25, 1.1, true); this.banner("HAKI!", side ? `${R.name} turned the cannon` : "The cannon turns away", side ? "#8a9cff" : "#ff7a6a", 1.2); if (side) this.say(any(R.pass), 1); } else { this.credit(P.e, side); s.pass(side, P.e.name, P.e.tier, D.TIER_COLOR[P.e.tier]); a.play("swing", 0.8, 1 + Math.min(10, v.passes) * 0.02); cut = D.BURN[P.e.tier]; if (v.cmd.move === "light") cut += 1; this.answers++; v.cooled++; a.play("sear", 0.6, 1.25); if (side === 1 && Math.random() < 0.3) this.say(any(R.pass), 1, 1.5); }
      // A right answer cools the bomb. Haki only turns it, so the next captain gets a short fuse at best.
      const next = v.cmd.move === "magma" || this.got >= 8 ? D.FUSE.fresh : 0, full = D.fuseFor(this.answers) + next, left2 = P === "blast" ? Math.min(full, 4.4) : Math.max(D.FUSE.floor + next, full - cut);
      this.whole = full; this.end = this.clock + (sent !== null && sent > 0 ? Math.min(sent, full + 1) : left2); if (this.net && side === 0) this.net.send(P === "blast" ? { k: "blast", left: this.end - this.clock } : { k: "pass", name: P.e.name, tier: P.e.tier, left: this.end - this.clock }); side = to; if (v.cmd.move === "magma") { this.newQ(); a.play("burnq", 0.6); } else if (++this.got >= 9) this.newQ(); turn(false);
    } } finally { this.live = false; v.thinking = false; v.phase = 0; }
  }
  private theirs(m: Move): ParsedEntry { const name = String(m.name ?? ""), tier = TIERS.includes(String(m.tier)) ? String(m.tier) : "common"; return parseEntries(this.q!).find((e) => e.name === name) ?? ({ name: name.slice(0, 40), tier, points: 0, rawParts: [], keys: [] } as unknown as ParsedEntry); }
  private credit(e: ParsedEntry, side: number) { const { v, a } = this, r = rank(e.tier); if (this.net && side && v.stage === "clash") this.theirSaid.add(this.saidTo || this.q?.id, e.name); else this.used.add(e.name); v.feed = [{ t: e.name, tier: e.tier, side, n: this.clock }, ...v.feed].slice(0, 8); v.haki[side] = Math.min(1, v.haki[side] + D.LOUD[e.tier] * (v.cmd.move === "roots" ? 1.5 : 1)); v.bounty[side] += D.BERRY[e.tier] * (side ? 1 : 1 + Math.min(1, v.streak * 0.1)); if (side) { a.play("botgood", 0.6, 0.9 + r * 0.06); return; } v.streak++; v.stats.answers++; v.stats.streak = Math.max(v.stats.streak, v.streak); if (!v.stats.best || r > rank(v.stats.best.tier)) v.stats.best = e; a.play(r > 2 ? "epic" : r > 0 ? "rare" : "good", 0.8, 1 + Math.min(8, v.streak) * 0.03); if (v.haki[0] >= 1) this.soon(0.25, () => a.play("ready", 0.8)); }
  private botEntry() { const L = parseEntries(this.q!).filter((e) => !this.used.has(e.name) && e.name.length < 26), s = this.o.rival.skill, x = Math.random(), want = x < 0.62 - s * 0.35 ? 0 : x < 0.9 - s * 0.24 ? 1 : x < 0.98 - s * 0.1 ? 2 : 3, near = L.filter((e) => rank(e.tier) === want); return any(near.length ? near : L.filter((e) => rank(e.tier) < 3)) ?? null; }

  // ---------- the shot ----------
  /** There is no blocking it. Whoever the cannon points at loses a life. */
  private async shoot(side: number) {
    const { v, s, a, o } = this, c = v.cmd, big = c.move === "ball" ? Math.min(1.7, 0.8 + v.passes * 0.12) : 1, heavy = c.move === "ball" && v.passes >= 7, cost = heavy && v.hearts[side] > 2 ? 2 : 1; this.set({ stage: "watch", question: "", note: "" }); s.aimAt(side, 0.1); a.duck(0.2, 2.6, true); a.play("fire_" + c.move, 1); this.banner(c.attack + (heavy ? " x2" : ""), side ? `at ${o.rival.name}` : "at you!", c.color, 1.1);
    s.fire(side, 1.25, big); await this.wait(1.35); s.land(side, false); await this.wait(0.09); a.play("hit", 1); a.play("boom_" + c.move, 1); if (side === 0) try { navigator.vibrate?.(150); } catch { /* not allowed here */ }
    v.hearts[side] -= cost; const left = v.hearts[side]; if (side === 0) v.streak = 0; else { v.stats.hits++; v.bounty[0] += 150; if (left > 0) this.say(any(o.rival.hit), 1); }
    this.banner(side ? "DIRECT HIT!" : "YOU'RE HIT!", left > 0 ? `${side ? o.rival.name + " has" : "You have"} ${left} ${left === 1 ? "life" : "lives"} left` : "No lives left", side ? "#8aff9a" : "#ff5a4a", 1.6); this.change(); await this.wait(1.6);
  }

  // ---------- one life each ----------
  private async clashRound(): Promise<void> {
    const { v, s, a, o } = this, R = o.rival, lead = 0; v.clash.n++; Object.assign(v, { stage: "watch", feed: [], note: "", iced: 0, side: 0 }); a.music("", 0.3); a.play("clash", 1); s.startClash(lead * 0.09); this.banner("LAST STAND!", "One life each. Both of you, at once!", "#ffb0e0", 1.9); await this.wait(1.9); await this.meet(`clash${v.clash.n}`); a.music("m4", 0.2);
    const T = 20; this.used.clear(); Object.assign(v.clash, { x: lead * 0.09, left: T, total: T }); this.set({ stage: "clash" }); this.newQ(); this.live = true; this.paged = false; const end = this.clock + T; let bot = this.clock + R.think * 0.8 + 0.9, last = Math.ceil(T);
    if (this.net) bot = Infinity; this.ruling = null; let late = 0;
    while (this.net && !this.net.host ? this.ruling === null : this.clock < end && Math.abs(v.clash.x) < 1) { await this.wait(0.03); v.clash.left = Math.max(0, end - this.clock); if (!this.paged && v.clash.left < T / 2 && (!this.net || this.net.host)) { this.net?.send({ k: "nextq", n: v.clash.n }); this.turnPage(); } const hot = 1 + 0.7 * (1 - v.clash.left / T); if (this.pending) { const P = this.pending; this.pending = null; const k = P === "blast" ? 0.42 : D.PUSH[P.e.tier] * hot; if (P === "blast") { v.haki[0] = 0; a.play("blast", 0.9); this.banner("HAKI!", "", "#ff7a6a", 0.8); } else { this.credit(P.e, 0); s.pop(-40, -58, P.e.name.toUpperCase(), D.TIER_COLOR[P.e.tier], 17); } v.clash.x = this.net ? v.clash.x + k : Math.max(-1, v.clash.x + k); this.net?.send(P === "blast" ? { k: "push", by: k, blast: true } : { k: "push", by: k, q: this.gave, name: P.e.name, tier: P.e.tier }); s.push(0, k); a.play("push", 0.9, 1 + k * 0.4); }
      if (this.net) { for (const m of this.foeMoves.splice(0)) if (m.k === "push") this.shove(m); if (!v.clash.left) { late += 0.03; if (late > 1.5) this.net.hold(true); } }
      if (this.clock > bot) { bot = this.clock + R.think * (0.9 + Math.random() * 0.9); if (Math.random() > R.blank + 0.05) { const e = this.botEntry(); if (e) { const blast = v.haki[1] >= 1, k = (blast ? 0.36 : D.PUSH[e.tier] * hot * 0.92); if (blast) { v.haki[1] = 0; a.play("blast", 0.7); this.say("HAAAA!", 1, 1); } else { this.credit(e, 1); s.pop(40, -58, e.name.toUpperCase(), "#c8d4ff", 14); } v.clash.x -= k; s.push(1, k); a.play("push", 0.6, 0.8); } } }
      s.clash.x = Math.max(-0.96, Math.min(0.96, v.clash.x)); const n = Math.ceil(v.clash.left); if (n < last) { last = n; if (n <= 5) a.play("count", 0.9, 1 + (5 - n) * 0.06); } this.change(); }
    this.live = false; if (this.net?.host) { await this.wait(0.4); for (const m of this.foeMoves.splice(0)) if (m.k === "push") this.shove(m); } this.net?.hold(false); const win = this.ruling ?? (Math.abs(v.clash.x) < 0.02 ? -1 : v.clash.x > 0 ? 0 : 1), lose = 1 - win; if (this.net?.host) this.net.send({ k: "won", side: win < 0 ? "draw" : win ? "p2" : "p1", x: v.clash.x }); this.settle(win);
    // Time ran out with the blast dead in the middle: nobody won.
    if (win < 0) { this.even = true; this.set({ stage: "watch", question: "", note: "" }); a.music("", 0.2); a.play("break", 1); s.tween(s.clash, { on: 0 }, 0.3); for (const i of [0, 1]) s.tween(s.aura, { [i]: 0 } as never, 0.4); s.shake(12); this.banner("DEAD EVEN!", "Neither of you gave an inch", "#ffb0e0", 2.2); await this.wait(2.4); return; }
     v.hearts[lose] = 0; this.set({ stage: "watch", question: "", note: "" }); a.music("", 0.2); const custom = (win ? o.foeFinish : o.finish).id !== "default"; s.endClash(win, !custom); a.play("break", 1); await this.wait(0.35); this.banner(custom ? "FINISH THEM!" : "K.O.!", "", win ? "#8a9cff" : "#ff7a5a", 1.7); await this.wait(custom ? 0.9 : 2.3); if (custom) await this.lastBlow(win);
  }
  /** The other captain pushes back. */
  private shove(m: Move) { const { v, s, a } = this, k = Math.max(0, Math.min(1.2, Number(m.by) || 0)); if (m.blast) { v.haki[1] = 0; a.play("blast", 0.7); this.banner("HAKI!", "", "#8a9cff", 0.8); } else { const e = this.theirs(m); this.saidTo = typeof m.q === "string" ? m.q : ""; this.credit(e, 1); s.pop(40, -58, e.name.toUpperCase(), "#c8d4ff", 14); } v.clash.x -= k; s.push(1, k); a.play("push", 0.6, 0.8); }
  /** The winner's own finisher, on the same sea. */
  finishDone = false;
  private async lastBlow(win: number) { const { s, a, o } = this, f = win ? o.foeFinish : o.finish; if (f.id === "default") { s.endClash(win, true); a.play("break", 1); await this.wait(2.3); return; } this.finishDone = false; a.music("", 0.2); s.finisher(true, f.id === "summon-kraken" ? 0.5 : 0); a.play("swing", 0.9); await this.wait(0.4); this.set({ stage: "finish", finish: { f, lose: 1 - win }, banner: null, say: null }); const end = this.clock + (f.film ? 24 : FINISH_SECONDS(f.id)); while (this.clock < end && !this.finishDone) await this.wait(0.05); s.finisher(false, 0, 1 - win); await this.wait(0.4); this.set({ stage: "watch", finish: null }); }
  private async finish(win: number) { const { v, s, a, o } = this; s.escape(win); a.play(win ? "lose" : "win", 1); if (!win) v.bounty[0] += 500 + v.hearts[0] * 250; this.banner(win ? "CAPTURED!" : "YOU GOT AWAY!", "", win ? "#8a9cff" : "#ffe08a", 2.4); await this.wait(2.6); this.say(o.rival.end[win ? 0 : 1], 1, 5); this.set({ stage: win ? "lost" : "won" }); await this.wait(2.5); a.music("m1", 1); }

  // ---------- input ----------
  answer(typed: string): "good" | "bad" | "old" | "off" {
    const { v, a, s } = this; if (!this.live || this.pending || !this.q || (v.stage === "rally" && (v.side !== 0 || v.iced > 0))) return "off"; const text = this.again.take(typed); v.near = ""; if (!text) return "off"; const now = acceptGuess(this.q, text), late = !now && this.prev && this.clock < this.prev.till ? this.prev : null, e = now ?? (late ? acceptGuess(late.q, text) : null), used = late ? late.used : this.used; if (!e) { v.near = this.again.miss(this.q, text); a.play("bad", 0.9); s.wrong(0); v.streak = 0; if (v.stage === "rally") this.end = Math.max(this.clock + 0.4, this.end - 0.4); v.note = v.near ? `Did you mean ${v.near}? Press Enter` : "Not on the list"; this.change(); return "bad"; } if (used.has(e.name) || this.theirSaid.has(now ? this.q.id : late!.q.id, e.name)) { a.play("bad", 0.5, 1.4); v.note = "Already used"; this.change(); return "old"; } v.note = ""; if (late) late.used.add(e.name); tally(v.stats, e, now ? this.q.id : late!.q.id); this.gave = now ? this.q.id : late!.q.id; this.pending = { e, side: 0 }; return "good";
  }
  blast() { const v = this.v; if (!this.live || this.pending || v.haki[0] < 1 || (v.stage === "rally" && v.side !== 0)) return; this.pending = "blast"; }
  crack() { const v = this.v; if (v.iced > 0) { v.iced--; this.a.play("crack", 0.8, 0.9 + (3 - v.iced) * 0.12); this.change(); } }
  skip() { this.skipNow = true; }
}
