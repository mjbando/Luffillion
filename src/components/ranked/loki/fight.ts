import { hintFor } from "../arena";
import { acceptGuess, warmQuestion, type ParsedEntry } from "@/lib/daily";
import { SecondGuess } from "@/lib/second-guess";
import { RANKED_QUESTIONS } from "@/lib/ranked-questions";
import type { Question } from "@/data/questions";
import type { RaidSound } from "../raid/sound";
import * as R from "./rules";
import type { Form, Landed, Move, Special, Tier, Turn } from "./rules";
import type { Outcome, Scene } from "./scene";
import { CUE } from "./engine";
import { blood, defeat, dragon, intro, victory, wake } from "./cinema";

export type Stage = "lobby" | "intro" | "question" | "resolve" | "pick" | "read" | "mirror" | "storm" | "freeze" | "clash" | "cinema" | "won" | "lost";
export interface View {
  stage: Stage; round: number; hp: number; maxHp: number; form: Form; hearts: number; storm: number; ward: boolean; shatter: number; streak: number; dealt: number; best: Tier | null; bestName: string; face: string; ready: boolean;
  question: string; near: string; left: number; total: number; answer: ParsedEntry | null; missed: boolean; /** Answers so far in a Tempest. */ chain: ParsedEntry[]; tempest: boolean; finish: boolean;
  picks: Special[]; pick: Special | null; combo: number; combos: number; cue: string; cueMove: Move | null; feint: boolean; move: Move | null; blow: string;
  watching: boolean; mark: number | null; lane: number; runes: number[]; broken: number; slip: number; beats: ("" | "perfect" | "good" | "miss")[];
  banner: { big: string; small: string; tone: string } | null; note: string; cine: boolean; ended: { rounds: number; seconds: number } | null;
}
export interface Report { log: Landed[]; finish: Landed | null; rounds: number }
export interface Options { startForm: Form; immortal: boolean; captain: { id: string; name: string; color: string }; count?: () => Promise<void>; /** Preview only: jump to one thing. */ watch?: "storm" | "mirror" | "freeze" | "clash" | "finish" | "defeat" | "victory"; done?: () => void }
class Over extends Error {}

/** Runs one raid from the waiting field to the last blow. The screen reads `v` and calls the input methods. */
export class Fight {
  v: View; clock = 0; dead = false; report: Report = { log: [], finish: null, rounds: 0 };
  private waits: { t: number; go: () => void; no: (e: Error) => void }[] = []; private deck: Question[]; private q: Question | null = null; private last: string[] = []; private lastTurn: Turn | "" = ""; private began = 0; private opened = 0; private moveAt = 0; private healed = false; private again = new SecondGuess(); private beatAt = -1; private beatDone = true; private struck = false;
  constructor(public s: Scene, public a: RaidSound, public o: Options, private change: () => void) {
    this.v = { stage: "lobby", round: 0, hp: R.BOSS_HP, maxHp: R.BOSS_HP, form: 0, hearts: R.HEARTS, storm: 0, ward: false, shatter: 0, streak: 0, dealt: 0, best: null, bestName: "", face: "", ready: false, question: "", near: "", left: 0, total: 1, answer: null, missed: false, chain: [], tempest: false, finish: false, picks: [], pick: null, combo: 0, combos: 0, cue: "", cueMove: null, feint: false, move: null, blow: "", watching: false, mark: null, lane: 1, runes: [], broken: 0, slip: 0, beats: [], banner: null, note: "", cine: false, ended: null };
    this.deck = RANKED_QUESTIONS.filter((q) => q.prompt.length <= R.QUESTION_LENGTH).map((q) => [Math.random(), q] as const).sort((x, y) => x[0] - y[0]).map((x) => x[1]);
    s.live = false; s.hear = (n, vol, rate, pan, delay) => a.play(n, vol, rate, delay, pan); s.hush = (n) => a.cut(n, 0.09);
    a.onStart = (bpm, d) => { s.bpm = bpm; s.musicAt = performance.now() / 1000 + d; };
  }
  private set(p: Partial<View>) { Object.assign(this.v, p); this.s.wound = 1 - this.v.hp / this.v.maxHp; this.change(); }
  private wait(d: number) { return new Promise<void>((go, no) => { if (this.dead) no(new Over()); else this.waits.push({ t: this.clock + d, go, no }); }); }
  private async until(done: () => boolean, d: number) { const end = this.clock + d; this.set({ total: d, left: d }); let beat = Math.ceil(d); while (this.clock < end && !done()) { await this.wait(0.03); const left = Math.max(0, end - this.clock); this.v.left = left; if (Math.ceil(left) < beat) { beat = Math.ceil(left); if (beat <= 3 && beat > 0 && d > 5) this.a.play("tick", 0.8, 1 + (3 - beat) * 0.12); } this.change(); } }
  tick(dt: number) { this.clock += Math.min(dt, 0.1); this.pulse(); if (!this.waits.length) return; const L = this.waits.filter((w) => w.t <= this.clock); if (!L.length) return; this.waits = this.waits.filter((w) => w.t > this.clock); for (const w of L) w.go(); }
  /** The air of the place he is in, and whether the field makes its own sounds. */
  private air(on: boolean) { const { s, a } = this, f = on ? this.v.form : 0; s.live = on; if (!on) s.unwind(); a.bed("air", on ? `amb${f}` : "", [0.42, 0.42, 0.44, 0.26][f], 0.9); if (!on) a.bed("held", ""); }
  private heartAt = 0;
  /** One heart left, or none of you moving: you hear your own. */
  private pulse() { const v = this.v, cold = v.stage === "freeze"; if (!this.s.live || this.clock < this.heartAt || !(cold || (v.hearts === 1 && v.stage !== "won" && v.stage !== "lost"))) return; this.heartAt = this.clock + (cold ? 0.62 : 1.15); this.a.play("heart", cold ? 0.75 : 0.5, cold ? 1.15 : 1); }
  stop() { this.dead = true; this.air(false); this.s.hear = null; for (const w of this.waits) w.no(new Over()); this.waits = []; }
  private banner(big: string, small = "", tone = "#ffe98c", d = 1.6) { const b = { big, small, tone }; this.set({ banner: b }); void this.wait(d).then(() => { if (this.v.banner === b) this.set({ banner: null }); }, () => undefined); }
  private get you() { return this.s.you!; }
  private get floor() { return R.floorOf(this.v.form, this.v.maxHp); }

  async run() {
    try {
      await this.lobby(); if (this.o.watch) await this.watch(this.o.watch); await this.o.count?.(); await this.open();
      for (this.v.round = 1; this.v.round <= R.ROUND_LIMIT; this.v.round++) await this.round();
      await this.lose("Thirty-five rounds, and the World Tree is ash.");
    } catch (e) { if (!(e instanceof Over)) throw e; }
  }

  // ---------- before the fight ----------
  /** Ready up. He hangs in his chains until you do. */
  ready() { if (this.v.stage !== "lobby" || this.v.ready) return; this.a.play("pick", 0.9, 1.2); this.set({ ready: true }); }
  private async lobby() {
    const { s, o, a } = this; s.reset(); Object.assign(s.lk, { ink: 0.9, face: 0.6, y: 14, lift: 20 }); s.hm.on = 0; a.music("m1", 2); const y = await s.enter(o.captain.id, o.captain.name, o.captain.color); if (this.dead) throw new Over();
    const c = document.createElement("canvas"); c.width = y.fw; c.height = y.img.height; c.getContext("2d")!.drawImage(y.img, 0, 0, y.fw, y.img.height, 0, 0, y.fw, y.img.height); y.lift = 260; s.tween(y, { lift: 0 }, 0.35, "in"); a.play("join", 0.9); s.later(0.34, () => { s.shake(6); s.motes.rubble(y.x, y.y, 14, 120, ["#bfeaff", "#6fb4e8", "#2c5c9c"]); }); this.set({ face: c.toDataURL() });
    this.air(true); while (!this.v.ready) await this.wait(0.05); a.play("open", 0.8); await this.wait(0.4); this.air(false);
  }
  private async open() {
    const { s, a, o } = this; this.began = Date.now();
    if (o.startForm) { this.set({ stage: "resolve", form: o.startForm, hp: Math.round(this.v.maxHp * R.FORM_AT[o.startForm]) }); s.reset((o.startForm - 1) as Form); await this.evolve(o.startForm, false); return; }
    this.set({ stage: "intro" }); a.music("", 0.4); a.play("intro", 1); const d = intro(s); await this.wait(6.3); this.banner("LOKI", "The Accursed Prince", "#e0a8ff", 1.9); await this.wait(d - 6.3); a.music("m1", 0.5); this.air(true);
  }

  // ---------- a round ----------
  private async round() {
    const { s, a, v } = this, special = R.isSpecial(v.round); this.set({ answer: null, missed: false, pick: null, move: null, chain: [], tempest: false, blow: "", note: "" });
    if (special) { this.set({ stage: "pick", picks: R.dealSpecials(this.healed, v.hearts < R.HEARTS, Math.random) }); a.play("special", 0.8); a.bed("held", "charge", 0.3, 0.8); this.banner("SPECIAL ATTACK", "Choose your technique", "#ffc02e", 1.5); s.tween(this.you, { charge: 0.8 }, 0.4); await this.until(() => !!v.pick, 7); if (!v.pick) this.set({ pick: "blow" }); a.bed("held", ""); await this.wait(0.3); }
    const secs = R.ANSWER_SECONDS[v.form]; if (v.pick === "tempest") await this.tempest(secs); else { await this.ask(secs); await this.answered(secs); }
    if (v.shatter > 0) this.set({ shatter: v.shatter - 1 }); await this.settle();
    if (v.storm >= R.STORM_FULL || R.lokiMoves(v.round)) { const t = R.planTurn(v.form, v.storm, this.lastTurn, Math.random); this.lastTurn = t; if (t === "storm") await this.stormTurn(); else if (t === "mirror") await this.mirrorTurn(); else await this.readTurn(); await this.settle(); }
    this.set({ stage: "resolve", blow: "" }); await this.wait(0.2);
  }
  private deal() { const q = (this.q = this.deck.pop() ?? RANKED_QUESTIONS[Math.floor(Math.random() * RANKED_QUESTIONS.length)]); warmQuestion(q); this.again.clear(); this.opened = this.clock; this.set({ stage: "question", question: q.prompt, near: "", answer: null, missed: false }); this.a.play("round", 0.7); }
  private async ask(secs: number) { this.deal(); await this.until(() => !!this.v.answer, secs); if (!this.v.answer) this.set({ missed: true }); this.set({ stage: "resolve" }); await this.wait(0.3); }
  /** What a hint would say now. */
  hint() { return hintFor(this.q, new Set(this.v.chain.map((e) => e.name))); }
  answer(typed: string): "good" | "bad" | "old" | "off" {
    const v = this.v; if (v.stage !== "question" || v.answer || !this.q) return "off"; const text = this.again.take(typed); v.near = ""; if (!text) return "off"; const e = acceptGuess(this.q, text);
    if (!e) { v.near = this.again.miss(this.q, text); this.a.play("bad", 0.8); this.change(); return "bad"; }
    if (v.tempest) { if (v.chain.some((x) => x.name === e.name)) { this.a.play("bad", 0.8); this.change(); return "old"; } v.chain = [...v.chain, e]; this.land(e, text); this.a.play("good", 0.8, 1 + v.chain.length * 0.08); this.gust(e); this.change(); return "good"; }
    v.answer = e; this.a.play("good", 0.9, e.tier === "luffillion" ? 1.5 : e.tier === "epic" ? 1.3 : 1); if (!v.finish) this.land(e, text); else this.report.finish = { q: this.q.id, a: text, r: v.round }; this.change(); return "good";
  }
  private land(e: ParsedEntry, a: string) { const v = this.v, tier = e.tier as Tier; this.report.log.push({ q: this.q!.id, a, r: v.round }); if (!v.best || R.TIERS.indexOf(tier) > R.TIERS.indexOf(v.best)) { v.best = tier; v.bestName = e.name; } }
  private power() { return this.v.shatter > 0 ? R.SHATTER_POWER : 1; }
  private feed(n: number) { const v = this.v, was = v.storm, now = Math.max(0, Math.min(R.STORM_FULL, was + n)); if (now === was) return; this.set({ storm: now }); if (now >= R.STORM_FULL) { this.a.play("warn", 0.8); this.banner("HIS STORM IS FULL", "Get ready to move", "#8f9cff", 1.2); } }
  private damage(d: number, col: string, big = false) { const v = this.v, real = Math.max(0, Math.min(d, v.hp - this.floor)); v.dealt += d; const [x, y] = this.s.heart(); this.s.pop(x + (Math.random() - 0.5) * 70, y - 10 - Math.random() * 36, String(d), col, big ? 32 : 16 + Math.min(13, d / 34)); this.set({ hp: v.hp - real }); }
  private async answered(secs: number) {
    const { s, a, v } = this, y = this.you, e = v.answer; if (!e) { s.tween(y, { charge: 0 }, 0.3); s.punish(); a.play("swat", 0.9); s.later(0.1, () => this.hurt()); this.feed(R.MISS_STORM); await this.wait(0.8); return; }
    const tier = e.tier as Tier, hue = R.TIER_COLOR[tier], sp = v.pick; let d = R.answerDamage(tier, Math.max(0, 1 - (this.clock - this.opened - 0.3) / secs), v.streak, this.power()); v.streak++;
    s.pop(y.x, y.y - y.h - 8, e.name.length > 20 ? e.name.slice(0, 19) + "…" : e.name, hue, tier === "luffillion" ? 17 : 13, 1.6);
    if (sp && sp !== "blow") { s.tween(y, { charge: 0 }, 0.4); await this.bless(sp); d = Math.round(d * 0.6); }
    const blow = sp === "blow"; if (blow) { d = Math.round(d * R.BLOW_POWER); a.duck(0.35, 1.6); a.play("splitter", 1); } else { const n = this.turns++; if (tier === "epic" || tier === "luffillion") a.duck(0.45, 1.2); const kit = { common: ["cut1"], uncommon: ["cut2"], rare: ["wave", "barrage", "pillar"], epic: ["dive", "drill", "moon"], luffillion: ["dawn"] }[tier]; a.play(kit[n % kit.length], tier === "common" ? 0.8 : 1); s.combo_ = n; }
    let done = 0; const { at, len } = s.attack(y, tier, blow ? "blow" : "", (share) => { const part = share < 1 ? Math.round(d * share) : d; done += part; this.damage(part, hue, blow || tier === "luffillion"); }); void done; await this.wait(Math.max(len, at + 0.3)); this.feed(R.TIER_STORM[tier]); if (tier === "epic" && R.TIER_STORM.epic < 0) this.change();
  }
  private turns = 0;
  /** One question, as many answers as you can. Every one hits the moment it lands. */
  private async tempest(secs: number) { const { s, a, v } = this; this.set({ tempest: true }); a.duck(0.7, secs); this.deal(); await this.until(() => v.chain.length >= R.TEMPEST_MAX, secs); this.set({ stage: "resolve", tempest: false }); s.tween(this.you, { charge: 0 }, 0.3); if (!v.chain.length) { this.set({ missed: true }); s.punish(); a.play("swat", 0.9); s.later(0.1, () => this.hurt()); this.feed(R.MISS_STORM); await this.wait(0.8); return; } await this.wait(0.55); if (v.chain.length >= R.TEMPEST_MAX) { this.banner("FULL TEMPEST", `${R.TEMPEST_MAX} hits`, "#5fe0a0", 1.1); a.play("perfect", 0.9); await this.wait(0.5); } v.streak++; this.feed(Math.min(...v.chain.map((e) => R.TIER_STORM[e.tier as Tier]))); }
  private gust(e: ParsedEntry) { const { s, a, v } = this, tier = e.tier as Tier, hue = R.TIER_COLOR[tier], d = R.answerDamage(tier, Math.max(0, v.left / v.total), v.streak, R.TEMPEST_POWER * this.power()); s.pop(this.you.x, this.you.y - this.you.h - 8 - v.chain.length * 5, e.name.length > 20 ? e.name.slice(0, 19) + "…" : e.name, hue, 13, 1.2); a.play("tempest", 1, 0.94 + v.chain.length * 0.07); s.attack(this.you, tier, "tempest", () => this.damage(d, hue)); }
  private async bless(p: Special) {
    const { s, a, v } = this; if (p === "apple") { a.play("apple", 1); s.bless("apple"); this.healed = true; this.banner("GOLDEN APPLE", "You got a heart back", "#ffd24a", 1.2); this.set({ hearts: Math.min(R.HEARTS, v.hearts + 1) }); await this.wait(1.1); }
    if (p === "ward") { a.play("ward", 1); s.bless("ward"); this.banner("RUNE WARD", "His next hit will break on it", "#58b4ff", 1.2); this.set({ ward: true }); this.feed(-3); await this.wait(1.1); }
    if (p === "shatter") { a.play("shatter", 1); s.bless("shatter"); this.banner("SCALE BREAKER", `You hit 40% harder for ${R.SHATTER_ROUNDS} rounds`, "#ff8a7a", 1.2); this.set({ shatter: R.SHATTER_ROUNDS + 1 }); await this.wait(0.9); }
  }
  choose(p: Special) { if (this.v.stage !== "pick" || this.v.pick) return; this.a.play("pick", 0.9, 0.8); this.set({ pick: p }); }
  private hurt(n = 1) { const v = this.v; v.streak = 0; if (!this.o.immortal) v.hearts = Math.max(0, v.hearts - n); this.a.play("hurt", 1); this.s.pop(...this.s.mid(), n > 1 ? `-${n} HEARTS` : "-1 HEART", "#ff5a6e", 15); if (v.hearts === 1) this.a.play("warn", 0.9, 1, 0.3); try { navigator.vibrate?.(n > 1 ? 180 : 80); } catch { /* not allowed here */ } this.change(); }

  // ---------- his turn: read the tell, choose the best move ----------
  move(m: Move) { if (this.v.stage !== "read" || !this.v.combo) return; this.moveAt = this.clock; this.a.play("pick", 0.7); this.set({ move: m }); }
  private async readTurn() {
    const { s, a, v } = this, plan = R.planCombo(v.form, this.last, Math.random), n = plan.length; a.play("read", 0.6); this.banner("READ HIM", n > 1 ? `${n} attacks in a row` : "The signs show the best move", "#e0a8ff", 1); this.set({ stage: "read", combos: n, combo: 0, cue: "", cueMove: null, feint: false, move: null }); await this.wait(0.75);
    for (let i = 0; i < n; i++) {
      const p = plan[i], at = R.attackById(p.id), base = R.READ_SECONDS[v.form], start = this.clock, show = (x: R.Attack, d: number) => { s.tell(x.id, d, x.move); a.play({ jump: "low", dodge: "above", guard: "all", parry: "straight", strike: "eye" }[x.move], 1); this.set({ cue: v.form < 2 ? x.cue : "", cueMove: v.form === 0 ? x.move : null }); }; let d = base; this.set({ combo: i + 1, feint: false, move: null, blow: "" });
      if (p.feint) { const f = R.attackById(p.feint); show(f, base * 0.6 + 0.3); d = base * 0.6 + base * 0.82; void this.wait(base * 0.6).then(() => { s.dropTell(); a.play("feint", 1); this.set({ feint: true }); show(at, base * 0.82); }, () => undefined); } else show(at, d);
      await this.until(() => false, d);
      const mv = v.move, best = mv === at.move, alt = !best && mv !== null && mv === at.alt, perfect = best && this.moveAt - start < d * (p.feint ? 0.82 : 0.55); let out: Outcome = best ? "best" : alt ? "alt" : "bad"; const frozen = out === "bad" && !!at.freeze && !v.ward; if (out === "bad" && v.ward) out = "ward"; this.last.push(p.id); this.set({ cue: "", cueMove: null, blow: at.name });
      s.unwind(); a.play(p.id, 1); if (mv === "jump" || mv === "dodge") a.play(mv, 0.9);
      const T = s.release(p.id, { move: mv, out: frozen ? "alt" : out, perfect }, () => {
        if (frozen) return; if (out === "bad") this.hurt(at.heavy ? 2 : 1); else if (out === "ward") { a.play("guard", 1); s.pop(...s.mid(), "WARDED", "#58b4ff", 15); this.set({ ward: false }); }
        else if (out === "alt") { a.play("guard", 0.6, 0.85); s.pop(...s.mid(), "SCRAPED BY", "#ffb07a", 14); this.feed(R.SCRAPE_STORM); }
        else if (at.move === "strike") { a.play("gold", 1); this.damage(Math.round(R.STRIKE_DAMAGE * this.power()), "#ffd24a", true); } else if (at.move === "parry") { a.play("parry", 1); s.pop(...s.mid(), perfect ? "PERFECT PARRY" : "PARRY", CUE.parry, 15); this.damage(Math.round(R.PARRY_DAMAGE * this.power() * (perfect ? 1 : 0.6)), CUE.parry); }
        else if (perfect) { a.play("perfect", 0.9); if (at.move === "guard") a.play("guard", 0.8); s.pop(...s.mid(), "PERFECT", "#ffe98c", 15); this.damage(Math.round(R.COUNTER_DAMAGE * this.power()), "#ffe98c"); } else { if (at.move === "guard") a.play("guard", 0.8); s.pop(...s.mid(), "SAFE", "#8ff0c0", 13); }
      });
      if (frozen) { await this.wait(0.5); await this.frozen(); if (i < n - 1 && v.hearts > 0) this.set({ stage: "read", combo: 0 }); await this.wait(0.5); } else await this.wait(T + 0.2);
      if (v.hearts <= 0 || v.hp <= this.floor) break;
    }
    this.set({ combo: 0, move: null, feint: false });
  }

  // ---------- caught in Niflheim: break the runes in order ----------
  private async frozen() { const { s, a, v } = this, n = R.FREEZE_RUNES[v.form], runes: number[] = []; while (runes.length < n) { const r = Math.floor(Math.random() * 4); if (r !== runes[runes.length - 1]) runes.push(r); } a.play("freeze", 1); s.freeze(); this.banner("FROZEN", "Break the runes in order!", "#7fe0ff", 1); this.set({ stage: "freeze", runes, broken: 0, slip: 0 }); await this.until(() => v.broken >= n, R.FREEZE_SECONDS); const ok = v.broken >= n; a.play("thaw", 1); a.play("melt", 0.7, 1, 0.1); s.thaw(ok); if (ok) { s.pop(...s.mid(), "FREE", "#bfeaff", 16); this.set({ stage: "resolve" }); } else { a.play("swat", 0.8); this.set({ stage: "resolve" }); this.hurt(); } await this.wait(0.7); }
  crack(i: number) { const v = this.v; if (v.stage !== "freeze" || v.broken >= v.runes.length) return; if (v.runes[v.broken] === i) { this.a.play("crack", 1, 1 + v.broken * 0.08); this.set({ broken: v.broken + 1 }); this.s.crackIce(v.broken / v.runes.length); } else { this.a.play("bad", 0.9); this.set({ broken: 0, slip: v.slip + 1 }); } }

  // ---------- three of him, one of them real ----------
  private async mirrorTurn() {
    const { s, a, v } = this, form = v.form; let real = Math.floor(Math.random() * 3); this.banner("WHICH ONE IS REAL?", "Keep your eyes on the marked one", "#5fe0a0", 1.5); this.set({ stage: "mirror", watching: true, mark: null }); a.play("mirror", 1); await this.wait(s.mirrorOpen(real) + 0.15); let prev = "";
    for (let i = 0; i < R.MIRROR_SWAPS[form]; i++) { let x = 0, y = 0; do { x = Math.floor(Math.random() * 3); y = (x + 1 + Math.floor(Math.random() * 2)) % 3; } while ([x, y].sort().join() === prev && Math.random() < 0.8); prev = [x, y].sort().join(); s.mirrorSwap(x, y, R.MIRROR_SWAP_SECONDS[form]); a.play("swap", 0.8, 0.9 + i * 0.05); if (real === x) real = y; else if (real === y) real = x; await this.wait(R.MIRROR_SWAP_SECONDS[form] + 0.04); }
    this.set({ watching: false }); a.play("pick", 0.8, 1.4); await this.until(() => v.mark !== null, R.MIRROR_PICK_SECONDS); const ok = v.mark === real; const d = s.mirrorHit(v.mark, () => { a.play("reveal", 0.8); if (ok) { a.play("gold", 1); this.damage(Math.round(R.MIRROR_DAMAGE * this.power()), "#ffd24a", true); this.feed(-2); } else if (v.ward) { this.set({ ward: false }); s.pop(...s.mid(), "WARDED", "#58b4ff", 15); } else { a.play("swat", 0.8); this.hurt(); } }); this.set({ stage: "resolve" }); if (!ok) this.banner("TRICKED", v.mark === null ? "You waited too long" : "That one was smoke", "#5fe0a0", 1.1); await this.wait(d);
  }
  point(i: number) { const v = this.v; if (v.stage === "mirror" && !v.watching && v.mark === null) { this.a.play("pick", 0.9); this.set({ mark: i }); } else if (v.stage === "storm") this.step(i); }

  // ---------- his storm, let loose ----------
  private step(i: number) { const v = this.v; if (i < 0 || i > 2 || i === v.lane) return; this.set({ lane: i }); this.a.play("dodge", 0.55, 1.2); this.s.step(i); }
  shift(by: number) { if (this.v.stage === "storm") this.step(this.v.lane + by); }
  private async stormTurn() {
    const { s, a, v } = this, plan = R.planStorm(v.form, Math.random), gap = R.STORM_SECONDS[v.form]; let hits = 0; this.set({ stage: "storm", lane: 1, combos: plan.length, combo: 0 }); this.banner(v.form === 3 ? "THUNDER WORLD" : "IRON THUNDER: FIVE ARROWS", "Move out of the red!", "#8f9cff", 1.4); a.play("storm", 1); a.bed("air", v.form === 3 ? "amb3" : "amb1", v.form === 3 ? 0.4 : 0.65, 0.6); await this.wait(s.stormOpen() + 0.1);
    for (let i = 0; i < plan.length; i++) { this.set({ combo: i + 1 }); s.volley(plan[i], gap, i); a.play("mark", 0.7, 0.9 + i * 0.05); await this.wait(gap); a.play(i % 2 ? "icicle" : "bolt", 1); if (plan[i].includes(v.lane) && hits < R.STORM_MAX_HITS) { if (v.ward) { this.set({ ward: false }); a.play("guard", 1); s.pop(...s.mid(), "WARDED", "#58b4ff", 15); } else { hits++; this.hurt(); s.hurt(); } if (v.hearts <= 0) break; } await this.wait(0.16); }
    await this.wait(0.4); this.air(true); s.stormEnd(); this.set({ stage: "resolve", storm: 0, combo: 0 }); if (!hits && v.hearts > 0) { a.play("perfect", 1); this.banner("UNTOUCHED", "The storm turns on him", "#ffe98c", 1.2); const [x] = s.heart(); s.later(0.35, () => { s.thunder(x, 24); a.play("bolt", 1); this.damage(Math.round(R.STORM_FLAWLESS * this.power()), "#ffe98c", true); }); await this.wait(1.1); } await this.wait(0.4);
  }

  // ---------- what follows a blow ----------
  private async settle() {
    const v = this.v; if (v.hearts <= 0) await this.lose("He froze you where you stood."); if (v.form < 3 && v.hp <= this.floor) { await this.evolve((v.form + 1) as Form, true); if (v.hearts <= 0) await this.lose("His hammer was heavier than your will."); }
    if (v.form === 3 && v.hp <= 0) await this.finish(); if (v.hearts <= 0) await this.lose("One answer away.");
  }
  private async evolve(f: Form, clash: boolean) {
    const { s, a } = this; this.set({ stage: "cinema", question: "", blow: "" }); this.air(false); a.music("", 0.3); const F = R.FORMS[f], [show, name, at] = f === 1 ? [wake, "wake", 5] as const : f === 2 ? [blood, "blood", 6.2] as const : [dragon, "dragon", 10.6] as const; a.play(name, 1); const d = show(s); await this.wait(at); this.banner(F.name, F.title, ["", "#8f9cff", "#c98aff", "#ffb040"][f], 1.9); await this.wait(d - at); this.set({ form: f }); this.air(true); a.music(["m1", "m2", "m3", "m4"][f], 0.4); if (clash) await this.clash();
  }
  /** Each blow has to be met as the ring closes. */
  private async clash() {
    const { s, a, v } = this, n = R.CLASH_BEATS[v.form], gap = R.CLASH_GAP[v.form]; this.banner("HAMMER CLASH", "Tap when the ring meets the circle", "#ffffff", 1.4); a.bed("held", "grind", 0.34, 0.5); this.set({ stage: "clash", beats: Array.from({ length: n }, () => "" as const) }); s.clashOpen(n * (gap + 0.16) + 1.5); await this.wait(1.1); let sum = 0;
    for (let i = 0; i < n; i++) { this.struck = false; this.beatDone = false; this.beatAt = this.clock + gap; let g: "perfect" | "good" | "miss" = "miss"; s.clashRing(gap); a.play("ring", 0.8, 0.46 / gap); const end = this.beatAt + R.CLASH_GOOD; while (this.clock < end && !this.struck) await this.wait(0.008); if (this.struck) { const off = Math.abs(this.hitAt - this.beatAt); g = off <= R.CLASH_PERFECT ? "perfect" : off <= R.CLASH_GOOD ? "good" : "miss"; } this.beatDone = true; if (g !== "miss") sum += 1; a.play(g === "perfect" ? "clang" : g === "good" ? "clang2" : "clangx", 1); s.clashHit(g); this.set({ beats: v.beats.map((x, j) => (j === i ? g : x)) }); await this.wait(0.16 + Math.max(0, this.beatAt - this.clock)); }
    a.bed("held", "", 0, 0.3); const won = sum / n >= R.CLASH_NEED; s.fx = s.fx.filter((q) => !(q.z === 5 && q.d > 3)); s.clashEnd(won); if (won) { const d = Math.round(v.maxHp * R.CLASH_DAMAGE); v.dealt += d; this.set({ hp: Math.max(this.floor + 1, v.hp - d) }); s.pop(...s.heart(), String(d), "#ffffff", 28); a.play("dive", 0.8); this.banner("YOU BROKE HIS SWING", "", "#8ff0c0", 1.3); } else { if (v.ward) this.set({ ward: false }); else this.hurt(); a.play("hammer", 0.8); this.banner("OVERPOWERED", "You lose a heart", "#ff5a6e", 1.3); } this.set({ stage: "resolve" }); await this.wait(1.3);
  }
  private hitAt = 0;
  tap() { if (this.v.stage !== "clash" || this.beatDone || this.struck) return; this.hitAt = this.clock; this.struck = true; }
  /** He is on his knees. Only a rare answer or better can end it. */
  private async finish() {
    const { s, a, v } = this; a.duck(0.35, R.FINISH_SECONDS + 2); s.tween(s.dr, { hy: -112, shake: 2, throat: 0.4 }, 0.6); s.tween(s.st, { dark: 0.35 }, 0.5); s.look(0, -60, 1.12, 0.8); a.play("special", 0.9); a.bed("held", "charge", 0.4, 1); this.banner("FINISH HIM", "Only a RARE answer or better can end this", "#ffd24a", 2); this.set({ stage: "resolve", finish: true }); await this.wait(1.7); await this.ask(R.FINISH_SECONDS); a.bed("held", ""); const e = v.answer; s.tween(s.st, { dark: 0 }, 0.4); s.home(0.4);
    if (e && R.FINISH_TIERS.includes(e.tier as Tier)) { a.play("splitter", 1); s.pop(this.you.x, this.you.y - this.you.h - 8, e.name, R.TIER_COLOR[e.tier as Tier], 17, 1.8); const { at } = s.attack(this.you, e.tier as Tier, "blow", () => s.pop(...s.heart(), "FALLEN", "#ffffff", 34, 1.4)); await this.wait(at + 0.6); await this.win(); }
    this.set({ finish: false, stage: "resolve" }); if (!e) { s.punish(); a.play("swat", 1); s.later(0.1, () => this.hurt()); } a.play("roar", 1); s.tween(s.dr, { hy: -160, jaw: 1.1 }, 0.3, "back"); s.shake(14); s.flash("#8f9cff", 0.8, 0.6); this.banner("HE RISES AGAIN", e ? `${e.name} was too common` : "No answer", "#ff8a24", 1.6); this.set({ hp: Math.round(v.maxHp * R.FINISH_HEAL) }); await this.wait(1.4); s.pose(0.5);
  }
  private async win(): Promise<never> { const { s, a, v } = this; this.report.rounds = v.round; this.set({ stage: "cinema", question: "", hp: 0, finish: false }); this.air(false); a.music("", 0.2); a.play("victory", 1); await this.wait(victory(s)); this.set({ stage: "won", ended: { rounds: v.round, seconds: Math.round((Date.now() - this.began) / 1000) } }); a.play("reward", 0.85); a.play("badge", 0.7, 1, 1.1); await this.wait(2.2); a.music("m1", 3); throw new Over(); }
  private async lose(why: string): Promise<never> { const { s, a, v } = this; this.report.rounds = Math.min(v.round, R.ROUND_LIMIT); this.set({ stage: "cinema", question: "", cine: true, banner: null }); this.air(false); s.inset = s.cineInset = Math.round(s.wrap.clientHeight * (s.wrap.clientWidth < 700 ? 0.42 : 0.34)); s.size(); a.music("", 0.4); a.play("defeat", 1); await this.wait(defeat(s)); this.set({ stage: "lost", cine: false, note: why, ended: { rounds: this.report.rounds, seconds: Math.round((Date.now() - this.began) / 1000) } }); a.play("lostend", 0.7); throw new Over(); }

  private async watch(what: NonNullable<Options["watch"]>): Promise<never> {
    const { s, v, o } = this, f = what === "finish" || what === "victory" ? 3 : (o.startForm || 1) as Form; s.reset(f); this.began = Date.now(); this.a.music(["m1", "m2", "m3", "m4"][f], 0.4); this.set({ form: f, stage: "resolve", round: 1, hp: Math.round(v.maxHp * R.FORM_AT[f]) }); this.air(true); await this.wait(0.8);
    if (what === "storm") await this.stormTurn(); if (what === "mirror") await this.mirrorTurn(); if (what === "freeze") await this.frozen(); if (what === "clash") await this.clash(); if (what === "finish") { this.set({ hp: 0 }); await this.finish(); } if (what === "victory") await this.win(); if (what === "defeat") await this.lose("He froze you where you stood."); await this.wait(1); o.done?.(); throw new Over();
  }
}
