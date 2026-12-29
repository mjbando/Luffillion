import { tally, type Typed } from "../tally";
import { hintFor } from "../arena";
import { acceptGuess, warmQuestion, type ParsedEntry } from "@/lib/daily";
import { SecondGuess } from "@/lib/second-guess";
import { RANKED_QUESTIONS } from "@/lib/ranked-questions";
import type { Question } from "@/data/questions";
import * as R from "./rules";
import type { Form, Move, Special, Tier } from "./rules";
import type { Actor, Reaction, Scene } from "./scene";
import type { RaidSound } from "./sound";
import { reign, takeCaptain } from "./domi";
import type { CrewLink } from "./crew";

export type Stage = "lobby" | "intro" | "question" | "resolve" | "pick" | "read" | "clash" | "cinema" | "won" | "lost";
export interface Fighter {
  /** Their place in the crew. */ seat: number; id: string; name: string; color: string; you: boolean; hearts: number; max: number; thrall: boolean; will: number; /** Times their crew has brought them back. */ returns: number; streak: number; dealt: number; best: Tier | null; bestName: string;
  answer: ParsedEntry | null; at: number; move: Move | null; moveAt: number; pick: Special | null; status: "" | "thinking" | "locked" | "miss"; actor: Actor | null; face: string; saves: number; ready: boolean;
}
export interface View {
  /** Seconds until the lobby closes; null with no crew to wait for. */ lobbyLeft: number | null; /** Who the fight is waiting for. */ waiting: string;
  /** The "did you mean" answer that Enter will send. */
  near?: string;
  stage: Stage; round: number; hp: number; maxHp: number; form: Form; fighters: Fighter[]; question: string; hint: string; left: number; total: number; combo: number; combos: number; cue: string; cueMove: Move | null; feint: boolean; picks: Special[]; clash: number; ward: boolean; banner: { big: string; small: string; tone: string } | null; note: string; special: boolean; /** His finisher is on: nothing else on the screen. */ cine: boolean; ended: { rounds: number; seconds: number } | null;
}
export interface Options { startForm: Form; immortal: boolean; captain: { id: string; name: string; color: string }; /** Preview only: go straight to being taken, or to the end of a lost raid. */ /** Three, two, one, once the captain is ready. */ count?: () => Promise<void>; /** The captains who may join you. Without it you go in alone. */ crew?: CrewLink; /** Counts the attempt, once the raid really begins. */ begin?: () => Promise<void>; /** The raid ended for you without a last scene: why. */ cut?: (why: string) => void; watch?: "taken" | "lost"; done?: () => void }
/** Each place in a crew has its own colour. */
export const SEAT_COLOR = ["#ffd84a", "#58b4ff", "#ff7ad0", "#5fe0a0"] as const;
const TIERS = Object.keys(R.TIER_DAMAGE) as Tier[];
class Over extends Error {}

/** Runs one raid from the waiting field to the last blow. The screen reads `view` and calls the input methods. */
export class Fight {
  v: View; clock = 0; dead = false; private waits: { t: number; go: () => void; no: (e: Error) => void }[] = []; private deck: Question[] = []; private q: Question | null = null; private last: string[] = []; private deadline = 0; private began = 0; private taps = 0; holding = false; private rnd: () => number = Math.random; private k = 0; private many = false; private opened = 0;
  constructor(public s: Scene, public a: RaidSound, public o: Options, private change: () => void) {
    this.v = { lobbyLeft: null, waiting: "", stage: "lobby", round: 0, hp: 1, maxHp: 1, form: 0, fighters: [], question: "", hint: "", left: 0, total: 1, combo: 0, combos: 0, cue: "", cueMove: null, feint: false, picks: [], clash: 0.5, ward: false, banner: null, note: "", special: false, cine: false, ended: null };
    this.shuffle();
    a.onStart = (bpm, d) => { s.bpm = bpm; s.musicAt = performance.now() / 1000 + d; };
  }
  private shuffle() { this.deck = RANKED_QUESTIONS.filter((q) => q.prompt.length <= 76).map((q) => [this.rnd(), q] as const).sort((x, y) => x[0] - y[0]).map((x) => x[1]); }
  get me() { return this.v.fighters.find((f) => f.you)!; }
  get living() { return this.v.fighters.filter((f) => !f.thrall); }
  private acts(L: Fighter[]) { return L.map((f) => f.actor!); }
  private set(p: Partial<View>) { Object.assign(this.v, p); this.change(); }
  private wait(d: number) { return new Promise<void>((go, no) => { if (this.dead) no(new Over()); else this.waits.push({ t: this.clock + d, go, no }); }); }
  private async until(done: () => boolean, d: number, tick?: (left: number) => void) { const end = this.clock + d; this.deadline = end; this.set({ total: d, left: d }); let beat = Math.ceil(d); while (this.clock < end && !done()) { await this.wait(0.03); const left = Math.max(0, end - this.clock); this.v.left = left; if (Math.ceil(left) < beat) { beat = Math.ceil(left); if (beat <= 3 && beat > 0 && d > 5) this.a.play("tick", 0.8, 1 + (3 - beat) * 0.12); } tick?.(left); this.change(); } }
  tick(dt: number) { this.clock += Math.min(dt, 0.1); if (!this.waits.length) return; const L = this.waits.filter((w) => w.t <= this.clock); if (!L.length) return; this.waits = this.waits.filter((w) => w.t > this.clock); for (const w of L) w.go(); }
  stop() { this.dead = true; for (const w of this.waits) w.no(new Over()); this.waits = []; }
  private banner(big: string, small = "", tone = "#ffe98c", d = 1.6) { const b = { big, small, tone }; this.set({ banner: b }); void this.wait(d).then(() => { if (this.v.banner === b) this.set({ banner: null }); }, () => undefined); }

  async run() {
    try {
      if (this.o.watch) await this.watch(this.o.watch);
      await this.lobby(); await this.gather(); await this.o.count?.(); await this.intro();
      for (this.v.round = 1; this.v.round <= R.ROUND_LIMIT; this.v.round++) { await this.round(); }
      await this.lose(`Dawn never came. ${R.ROUND_LIMIT} rounds, and he still stands.`);
    } catch (e) { if (!(e instanceof Over)) throw e; }
  }

  private async watch(what: "taken" | "lost") {
    const { s, v } = this, C = this.o.captain; s.lights(this.o.startForm); this.set({ form: this.o.startForm, stage: "resolve" }); await this.join(this.fighter(C.id, C.name, C.color, true));
    for (const f of v.fighters) f.hearts = f.max = R.HEARTS; this.began = Date.now(); this.set({ maxHp: R.BOSS_HP as number, hp: Math.round(R.BOSS_HP * [1, 0.7, 0.4, 0.15][this.o.startForm]) }); await this.wait(1); this.me.hearts = 0; await this.fallen(); await this.wait(3.6); this.o.done?.(); throw new Over();
  }
  /** Taken, but able to fill the bar that lets the crew call them back. */
  private fights(f: Fighter) { return !f.thrall || (f.will < R.WILL_NEEDED && f.returns < R.MAX_RETURNS); }
  /** Taken, bar full, and still allowed back. */
  private get waiting() { return this.v.fighters.filter((f) => f.thrall && f.will >= R.WILL_NEEDED && f.returns < R.MAX_RETURNS); }

  // ---------- the minute before ----------
  private fighter(id: string, name: string, color: string, you: boolean, seat = 0): Fighter { return { seat, id, name, color, you, hearts: 0, max: 0, thrall: false, will: 0, returns: 0, streak: 0, dealt: 0, best: null, bestName: "", answer: null, at: 0, move: null, moveAt: 0, pick: null, status: "", actor: null, face: "", saves: 0, ready: false }; }
  private async join(f: Fighter) {
    const s = this.s; f.actor = await s.addActor(f.id, f.name, f.color, f.you, this.v.fighters.length, this.v.fighters.length + 1); if (this.dead) return;
    const { img, fw } = f.actor, c = document.createElement("canvas"); c.width = fw; c.height = img.height; c.getContext("2d")!.drawImage(img, 0, 0, fw, img.height, 0, 0, fw, img.height); f.face = c.toDataURL();
    this.v.fighters.push(f); s.regroup(); const a = f.actor; a.x = a.hx; a.y = a.hy; a.lift = 260; s.tween(a, { lift: 0 }, 0.35, "in"); this.a.play("join", 0.9); s.later(0.34, () => { s.shake(5); s.motes.rubble(a.x, a.y, 10, 110); s.play(0.5, (g, k) => { g.beginPath(); g.ellipse(a.x, a.y, 60 * k, 14 * k, 0, 0, 7); g.strokeStyle = f.color; g.lineWidth = 3 * (1 - k); g.stroke(); }); }); this.change();
  }
  /** Ready up, or take it back. The field starts once everyone on it is ready. */
  ready(on = true) { const f = this.me; if (this.v.stage !== "lobby" || !f || f.ready === on) return; f.ready = on; this.o.crew?.ready(on); this.a.play("pick", 0.9, on ? 1.2 : 0.8); this.change(); }
  /** Ends it here, with a word about why. */
  private cut(why: string): never { this.dead = true; for (const w of this.waits) w.no(new Over()); this.waits = []; window.setTimeout(() => this.o.cut?.(why), 0); throw new Over(); }
  /** Puts whoever has just come in on the field, and takes away whoever left. */
  private async roster(c: CrewLink) {
    for (const f of [...this.v.fighters]) if (!f.you && !c.seats.some((x) => x.seat === f.seat && x.name === f.name && !x.gone)) this.away(f);
    for (const x of c.seats) { if (x.gone) continue; const f = this.v.fighters.find((q) => q.seat === x.seat); if (!f) await this.join(this.fighter(x.character, x.name, SEAT_COLOR[x.seat], x.seat === c.me, x.seat)); else if (!f.you && f.ready !== x.ready) { f.ready = x.ready; this.a.play("pick", 0.6, x.ready ? 1.4 : 0.9); } if (this.dead) throw new Over(); }
  }
  private away(f: Fighter) { this.v.fighters = this.v.fighters.filter((x) => x !== f); const a = f.actor; if (a) { a.gone = true; this.s.actors = this.s.actors.filter((x) => x !== a); this.s.motes.burst(...this.s.mid(a), 24, 120, { lo: "#1a2c5c", mid: f.color, hi: "#ffffff" }); } this.s.regroup(); this.change(); }
  /** The captains who came in together, all loaded, all with the same dice. */
  private async gather() {
    const c = this.o.crew, v = this.v; if (this.o.begin) try { await this.o.begin(); } catch (e) { this.cut(e instanceof Error ? e.message : "The raid couldn't open. Try again."); }
    if (c) { this.many = v.fighters.length > 1; this.rnd = c.rng(); this.shuffle(); this.set({ lobbyLeft: null }); this.k = -1; await this.meet(this.step(), {}, true); }
    const n = v.fighters.length; for (const f of v.fighters) f.hearts = f.max = R.HEARTS; this.set({ maxHp: R.CREW_HP[n], hp: R.CREW_HP[n] });
  }
  private step() { return ++this.k; }
  /** Hands in your part of step `k` and waits for everybody's. A captain who left is taken off the field, on every screen at the same step. */
  private async meet(k: number, mine: Record<string, unknown>, quiet = false): Promise<Map<Fighter, Record<string, unknown>>> {
    const c = this.o.crew, v = this.v; if (!c) return new Map([[this.me, mine]]); if (!c.has(k, c.me)) c.put(k, mine); const from = this.clock, seats = v.fighters.map((f) => f.seat); let L = c.all(k, seats);
    while (!L) { if (c.over) this.cut(c.over); const slow = this.clock - from > 1.4 ? (c.silence > 4 ? "Your connection dropped. Trying to get back…" : `Waiting for ${v.fighters.filter((f) => !f.you && !c.has(k, f.seat)).map((f) => f.name).join(" and ") || "your crew"}…`) : ""; if (slow !== v.waiting) this.set({ waiting: slow }); await this.wait(0.03); L = c.all(k, seats); }
    if (v.waiting) this.set({ waiting: "" }); const out = new Map<Fighter, Record<string, unknown>>(), lost: Fighter[] = []; for (const l of L) { const f = v.fighters.find((x) => x.seat === l.seat)!; if (l.d) out.set(f, l.d); else lost.push(f); }
    for (const f of lost) { if (f.you) this.cut(c.over || "You lost touch with your crew, and they fought on without you."); const share = v.hp / v.maxHp; this.away(f); if (!quiet) { const max = R.CREW_HP[v.fighters.length]; this.set({ maxHp: max, hp: Math.max(1, Math.ceil(share * max)) }); this.banner(`${f.name.toUpperCase()} LEFT`, "He weakens to match the crew that is left", "#a9b8dc", 1.8); } }
    if (lost.length && !quiet) { await this.wait(0.6); if (!this.living.length) await this.lose("He has the whole crew. History will not remember you."); } return out;
  }
  /** Shows who has made up their mind. */
  private seen_(k: number) { const c = this.o.crew; if (c) for (const f of this.v.fighters) if (!f.you && f.status === "thinking" && c.has(k, f.seat)) f.status = "locked"; }
  private everyone(k: number) { return !!this.o.crew?.all(k, this.v.fighters.map((f) => f.seat)); }
  /** A minute for others to join. It starts when all are ready, or when the minute is up; alone, only when you say so. */
  private async lobby() {
    const { s, o } = this; s.lights(0); s.imu.a = 1; this.a.music("m1", 2);
    const c = o.crew; if (!c) { await this.join(this.fighter(o.captain.id, o.captain.name, o.captain.color, true)); while (!this.me.ready) await this.wait(0.05); await this.wait(0.5); return; }
    while (c.status === "open") { if (c.over) this.cut(c.over); await this.roster(c); this.set({ lobbyLeft: Math.ceil(c.closesIn / 1000) }); await this.wait(0.1); }
    await this.roster(c); for (const f of this.v.fighters) f.ready = true; this.v.fighters.sort((x, y) => x.seat - y.seat); this.s.actors = this.v.fighters.map((f) => f.actor!); this.s.regroup(); this.change(); await this.wait(0.5);
  }
  private async intro() {
    const { s, a, o } = this; this.set({ stage: "intro" }); a.music("", 0.4); a.play("intro", 1); const d = s.intro(); this.began = Date.now();
    await this.wait(4.35); this.banner("IMU", "Sovereign of the World", "#9cd4ff", 2.1); await this.wait(d - 4.35);
    if (o.startForm) { this.v.hp = Math.round(this.v.maxHp * R.FORM_AT[o.startForm]); for (let f = 1; f <= o.startForm; f++) if (f === o.startForm) { if (f > 1) s.lights((f - 1) as Form); await this.change_(f as Form, false); } }
    else a.music("m1", 0.5);
  }

  // ---------- a round ----------
  private healed = false; /** The step being played now. */ private at_ = 0;
  private async round() {
    const { s, a, v } = this, kind = R.roundKind(v.round); for (const f of v.fighters) { f.answer = null; f.pick = null; f.move = null; f.status = ""; }
    if (kind === "special") {
      const back = this.waiting.length > 0 && this.rnd() < R.LIBERATE_CHANCE, k = this.step(); this.at_ = k; if (this.me.thrall) this.o.crew?.put(k, {}); for (const f of this.living) f.status = "thinking"; this.set({ stage: "pick", special: true, picks: ["overwhelm", ...(!this.healed && this.rnd() < R.HEAL_CHANCE ? ["sanctuary" as const] : []), back ? "liberate" : "ward"] }); a.play("special", 0.5, 0.8); this.banner("SPECIAL ROUND", "Choose your technique", "#ffc02e", 1.6);
      for (const f of this.living) { s.tween(f.actor!, { charge: 0.7 }, 0.4); }
      await this.until(() => (this.o.crew ? this.everyone(k) : this.living.every((f) => f.pick)), 7, () => this.seen_(k)); const got = await this.meet(k, this.me.thrall ? {} : { p: this.me.pick ?? "overwhelm" }); for (const f of this.living) { const p = got.get(f)?.p as Special; f.pick = v.picks.includes(p) ? p : "overwhelm"; } await this.wait(0.3);
    } else this.set({ special: false });
    // the question
    this.again.clear(); this.v.near = ""; const q = (this.q = this.deck.pop() ?? RANKED_QUESTIONS[Math.floor(this.rnd() * RANKED_QUESTIONS.length)]); warmQuestion(q); const secs = R.ANSWER_SECONDS[v.form], k = this.step(); this.at_ = k; this.opened = this.clock; if (!this.fights(this.me)) this.o.crew?.put(k, {});
    for (const f of v.fighters) f.status = this.fights(f) ? "thinking" : ""; this.set({ stage: "question", question: q.prompt, hint: q.hint, note: "" }); a.play("round", 0.7);
    let open = v.fighters.filter((f) => this.fights(f)); await this.until(() => (this.o.crew ? this.everyone(k) : open.every((f) => f.answer)), secs, () => this.seen_(k));
    if (this.o.crew) { this.set({ stage: "resolve" }); const got = await this.meet(k, {}); open = open.filter((f) => v.fighters.includes(f)); for (const f of open) { const d = got.get(f), t = typeof d?.t === "string" ? d.t.slice(0, 60) : ""; f.answer = (t && acceptGuess(q, t)) || null; f.at = Math.max(0, Math.min(secs, Number(d?.at) || 0)); } }
    for (const f of open) if (!f.answer) f.status = "miss";
    this.set({ stage: "resolve" }); await this.wait(0.45);
    await this.resolve(secs, v.fighters.length); await this.afterHits();
    if (R.imuMoves(v.round)) { await this.read(); await this.afterHits(); }
    for (const f of v.fighters) f.status = ""; this.set({ stage: "resolve" }); await this.wait(0.25);
  }
  private again = new SecondGuess();
  /** What was typed in this raid, for the achievements that count it. */
  readonly told: Typed = {};
  /** What a hint would say now. */
  hint() { return hintFor(this.q); }
  answer(typed: string): "good" | "bad" | "off" {
    const f = this.me; if (this.v.stage !== "question" || f.answer || !this.q || !this.fights(f)) return "off"; const text = this.again.take(typed); this.v.near = ""; if (!text) return "off"; const e = acceptGuess(this.q, text); if (!e) { this.v.near = this.again.miss(this.q, text); this.a.play("bad", 0.8); this.change(); return "bad"; } f.answer = e; tally(this.told, e, this.q.id); f.at = this.clock - this.opened; f.status = "locked"; this.o.crew?.put(this.at_, { t: text, at: Math.round(f.at * 100) / 100 }); this.a.play("good", 0.9, e.tier === "luffillion" ? 1.5 : e.tier === "epic" ? 1.3 : 1); this.change(); return "good";
  }
  move(m: Move) { const f = this.me; if (this.v.stage !== "read" || f.thrall) return; f.move = m; f.moveAt = this.clock; this.a.play("pick", 0.8); this.change(); }
  choose(p: Special) { const f = this.me; if (this.v.stage !== "pick" || f.thrall || (this.o.crew && f.pick)) return; f.pick = p; f.status = "locked"; this.o.crew?.put(this.at_, { p }); this.a.play("pick", 0.9, 0.8); this.change(); }
  tap() { if (this.v.stage === "clash" && !this.me.thrall) { this.taps++; } }
  private hurt(f: Fighter, n = 1) { if (f.thrall) return; f.streak = 0; if (!(f.you && this.o.immortal)) f.hearts = Math.max(0, f.hearts - n); this.s.pop(...this.s.mid(f.actor!), `-${n} ♥`, "#ff5a6e", 16); if (f.you) { try { navigator.vibrate?.(n > 1 ? 160 : 70); } catch { /* not allowed here */ } } if (f.you && f.hearts === 1) this.a.play("warn", 1); this.change(); }
  private damage(f: Fighter, d: number, col: string, big = false) { const v = this.v, floor = v.form < 3 ? Math.ceil(v.maxHp * R.FORM_AT[v.form + 1]) : 0, real = Math.max(0, Math.min(d, v.hp - floor)); v.hp -= real; f.dealt += d; const [x, y] = this.s.heart(); this.s.pop(x + (Math.random() - 0.5) * 60, y - 10 - Math.random() * 30, String(d), col, big ? 30 : 15 + Math.min(12, d / 40)); this.change(); }
  private async resolve(secs: number, n: number) {
    const { s, a, v } = this, rank = (f: Fighter) => TIERS.indexOf(f.answer!.tier as Tier), hit = v.fighters.filter((f) => f.answer && !f.thrall).sort((x, y) => rank(x) - rank(y)), names = hit.map((f) => f.answer!.name), unison = n > 1 && this.living.length > 1 && hit.length === this.living.length && new Set(names).size === names.length;
    if (unison) { a.play("perfect", 0.8); this.banner("UNITED CREW", "Everyone answered, all different: +20% power", "#5fe0a0", 1.4); await this.wait(0.35); }
    for (const f of hit) {
      const e = f.answer!, tier = e.tier as Tier, echo = names.filter((x) => x === e.name).length > 1, act = f.actor!, hue = R.TIER_COLOR[tier]; let d = R.answerDamage(tier, Math.max(0, 1 - f.at / secs), f.streak, echo, unison); f.streak++; if (!f.best || TIERS.indexOf(tier) > TIERS.indexOf(f.best)) { f.best = tier; f.bestName = e.name; }
      s.pop(act.x, act.y - act.h - 8, e.name.length > 20 ? e.name.slice(0, 19) + "…" : e.name, hue, tier === "luffillion" ? 17 : 13, 1.7); if (tier === "luffillion") { this.banner("ONE IN A LUFFILLION", e.name, "#ffd24a", 2.3); a.duck(0.12, 2); } else if (tier === "epic") a.duck(0.5, 0.8);
      if (v.special && f.pick !== "overwhelm") { s.tween(act, { charge: 0 }, 0.4); await this.bless(f, tier); d = Math.round(d * 0.6); }
      const sp = v.special && f.pick === "overwhelm"; if (sp) d = Math.round(d * R.SPECIAL_POWER); a.play({ common: "cut1", uncommon: "cut2", rare: "wave", epic: "dive", luffillion: "dawn" }[tier], tier === "common" ? 0.75 : 1); const { at, len } = s.attack(act, tier, sp, () => { this.damage(f, d, hue, sp || tier === "luffillion"); if (sp) a.play("special", 1); }); await this.wait(tier === "common" || tier === "uncommon" ? (sp ? 0.7 : 0.32) : tier === "rare" ? 0.55 : Math.max(len, at + 0.3)); if (this.v.hp <= 0) { await this.wait(0.5); return; }
    }
    if (hit.length) await this.wait(0.45);
    // the turned fill their bar from inside; only their crew can finish it
    for (const f of v.fighters) if (f.thrall && f.answer && this.fights(f)) { f.will = Math.min(R.WILL_NEEDED, f.will + R.TIER_WILL[f.answer.tier as Tier]); this.change(); if (f.will >= R.WILL_NEEDED) { a.play("perfect", 0.9); s.motes.burst(...s.mid(f.actor!), 40, 170, { lo: "#b85a00", mid: "#ffc02e", hi: "#fff8d0" }); this.banner(f.you ? "YOUR BAR IS FULL" : `${f.name.toUpperCase()}'S BAR IS FULL`, f.you ? "Now your crew can get the chance to bring you back" : "Watch the special rounds for a chance to bring them back", "#ffd24a", 2.2); await this.wait(0.9); } else s.pop(f.actor!.x, f.actor!.y - f.actor!.h - 10, "RESIST!", "#ffd24a", 13); }
    const miss = v.fighters.filter((f) => !f.answer && !f.thrall); if (miss.length) { for (const f of miss) { s.tween(f.actor!, { charge: 0 }, 0.3); s.punish(f.actor!); s.later(0.08, () => a.play("hurt", 0.9)); s.later(0.1, () => this.hurt(f)); } await this.wait(0.75); }
  }
  private async bless(f: Fighter, tier: Tier) {
    const { s, a } = this, L = this.living; void tier; f.saves++;
    if (f.pick === "sanctuary") { a.play("heal", 1); this.banner("SANCTUARY", `${f.name} gave everyone a heart back`, "#5fe0a0", 1.3); s.blessing("sanctuary", this.acts(L)); for (const x of L) x.hearts = Math.min(x.max, x.hearts + 1); this.healed = true; this.change(); await this.wait(1); }
    else if (f.pick === "ward") { a.play("ward", 1); this.banner("HAKI WARD", "His next hit will break on it", "#58b4ff", 1.3); s.blessing("ward", this.acts(L)); this.set({ ward: true }); await this.wait(1.1); }
    else { const t = this.waiting[0]; if (t) await this.free(t, f); else { this.set({ ward: true }); s.blessing("ward", this.acts(L)); await this.wait(0.8); } }
  }
  private async free(f: Fighter, by: Fighter) { f.returns++; const left = R.MAX_RETURNS - f.returns; this.a.play("freed", 1); this.banner(f.you ? "YOU'RE BACK!" : `${f.name.toUpperCase()} IS BACK!`, `${by.you ? "You" : by.name} brought ${f.you ? "you" : "them"} back. ${left ? "It can happen once more" : "That was the last time"}`, "#ffd24a", 2.2); f.thrall = false; f.hearts = R.RETURN_HEARTS; f.will = 0; this.s.freed(f.actor!); this.change(); await this.wait(1.2); }

  // ---------- his turn: read the tell, choose the move ----------
  private async read() {
    const { s, a, v } = this, plan = R.planCombo(v.form, this.last, this.rnd), thr = v.fighters.filter((f) => f.thrall), n = plan.length + (thr.length ? 1 : 0); this.banner("READ HIM", n > 1 ? `${n} attacks in a row` : "His body tells you what is coming", "#ff6a72", 1.1); this.set({ stage: "read", combos: n, combo: 0, cue: "", cueMove: null, feint: false }); await this.wait(0.7); let safe = v.ward;
    for (let i = 0; i < n; i++) {
      let L = this.living; if (!L.length) break; const turned = i >= plan.length, p = plan[i], at = turned ? null : R.attackById(p.id), beast = turned ? thr[Math.floor(this.rnd() * thr.length)] : null; if (turned) L = [L[Math.floor(this.rnd() * L.length)]]; const k = this.step(); if (!L.includes(this.me)) this.o.crew?.put(k, {}); const right: Move = at?.move ?? "dodge", base = R.READ_SECONDS[v.form], start = this.clock; for (const f of v.fighters) { f.move = null; f.moveAt = 0; f.status = L.includes(f) ? "thinking" : ""; }
      const show = (id: string, m: Move, d: number, hint: string) => { s.tell(id, this.acts(L), d, m); a.play({ jump: "low", dodge: "above", guard: "all", strike: "eye" }[m], 1); this.set({ cue: hint, cueMove: v.form === 0 ? m : null }); };
      this.set({ combo: i + 1, feint: false }); let d = base;
      if (p?.feint) { const f0 = R.attackById(p.feint); show(f0.id, f0.move, base * 0.62 + 0.3, ""); d = base * 0.62 + base * 0.78; void this.wait(base * 0.62).then(() => { s.dropTell(); a.play("feint", 1); this.set({ feint: true }); show(p.id, right, base * 0.78, ""); }, () => undefined); } else show(turned ? "thrall" : p.id, right, base, turned ? `${beast!.name} leaps at ${L[0].you ? "YOU" : L[0].name}` : v.form === 0 ? at!.cue : "");
      await this.until(() => false, d);
      if (this.o.crew) { const got = await this.meet(k, this.me.move ? { m: this.me.move, at: Math.round((this.me.moveAt - start) * 1000) / 1000 } : {}); L = L.filter((f) => v.fighters.includes(f)); for (const f of L) { const g = got.get(f), m = g?.m as Move; f.move = R.MOVES.some((x) => x.id === m) ? m : null; f.moveAt = start + Math.max(0, Number(g?.at) || 0); } if (!L.length || (beast && !v.fighters.includes(beast))) { s.dropTell(); this.set({ cue: "", cueMove: null, feint: false }); continue; } }
      const RX: Reaction[] = L.map((f) => { const ok = f.move === right, w = safe && !ok; return { ok, move: f.move, perfect: ok && f.moveAt - start < d * (p?.feint ? 0.82 : 0.5), ward: w }; }); if (!turned) { this.last.push(p.id); a.play(p.id === "swarm" ? "arsenal" : p.id === "heart" ? "gaze" : p.id, 1); } else a.play("cut2", 1); const mv = this.me.move; if (!this.me.thrall && L.includes(this.me) && (mv === "jump" || mv === "dodge")) a.play(mv, 0.9);
      const land = (j: number) => { const f = L[j], r = RX[j]; f.status = r.ok ? "" : "miss"; if (!r.ok) { if (r.ward) { a.play("guard", 1); s.pop(...s.mid(f.actor!), "WARDED", "#58b4ff", 14); } else { a.play("hurt", 1); this.hurt(f, at?.heavy ? 2 : 1); } } else { if (right === "guard") a.play("guard", 0.8, 0.95 + j * 0.06); if (right === "strike") { if (!j) a.play("gold", 1); this.damage(f, R.STRIKE_DAMAGE, "#ffd24a"); } else if (r.perfect) { s.pop(...s.mid(f.actor!), "PERFECT", "#ffe98c", 14); if (f.you) a.play("perfect", 0.9); this.damage(f, R.COUNTER_DAMAGE, "#ffe98c"); } else s.pop(...s.mid(f.actor!), "SAFE", "#8ff0c0", 12); } };
      let T = 0.95; if (turned) { const act = L[0].actor!, r = RX[0]; s.lunge(beast!.actor!, act); if (r.move === "dodge") { const sd = act.hx > 0 ? -1 : 1; s.tween(act, { x: act.hx + sd * 40, ghost: 1 }, 0.2, "out"); s.tween(act, { x: act.hx, ghost: 0 }, 0.35, "io", 0.55); } s.later(0.24, () => { if (!r.ok && !r.ward) s.hurt(act); land(0); }); } else T = s.release(p.id, this.acts(L), RX, land);
      if (safe && RX.some((r) => r.ward)) { safe = false; this.set({ ward: false }); } this.set({ cue: "", cueMove: null }); await this.wait(T + 0.25); if (v.hp <= (v.form < 3 ? Math.ceil(v.maxHp * R.FORM_AT[v.form + 1]) : 0)) break; if (this.living.some((f) => f.hearts <= 0)) await this.fallen(); if (!this.living.length) return;
    }
  }

  // ---------- what follows a blow ----------
  private seen = false;
  private async fallen() {
    const { s, a, v } = this; for (const f of v.fighters) if (!f.thrall && f.hearts <= 0) {
      // Your own fall is played whole the first time, and whenever it ends the raid. After that, and for the others, it opens on the trident.
      const last = this.living.length < 2, whole = f.you && (last || (!this.seen && !this.many)), from = whole ? 0.7 : 6.4, was = v.stage, side = v.fighters.filter((x) => x.thrall).length % 2 ? -1 : 1; if (f.you) this.seen = true;
      this.set({ stage: "cinema", cine: true, banner: null }); s.inset = s.cineInset = Math.round(s.wrap.clientHeight * (s.wrap.clientWidth < 700 ? 0.17 : 0.1)); s.size(); f.will = 0; f.streak = 0; a.duck(whole ? 0.06 : 0.12, 9.6 - from, true); a.play(whole ? "domi" : "domis", 1); const d = takeCaptain(s, f.actor!, last ? 0 : side, whole); f.thrall = true;
      if (last) { await this.wait(d); await this.lose(this.many ? "He has the whole crew. History will not remember you." : "He took you, and there was nobody left to stop him."); }
      const rise = 9.29 - from, gone = f.returns >= R.MAX_RETURNS; await this.wait(rise); this.set({ cine: false }); a.play("taken", 1); this.banner(gone ? (f.you ? "HE HAS YOU" : `${f.name.toUpperCase()} IS HIS`) : f.you ? "YOU'RE NOT OUT!" : `${f.name.toUpperCase()} IS HIS NOW`, gone ? `${f.you ? "You were" : f.name + " was"} already brought back twice. This time it is for good.` : f.you ? "Answer to fill your bar. Then your crew can get a chance to bring you back." : "When their bar is full, you may get a chance to bring them back.", f.you && !gone ? "#ffd24a" : "#ff2446", 3.6);
      await this.wait(d - rise); s.regroup(); await this.wait(0.5); this.set({ stage: was });
    }
  }
  private async afterHits() { const v = this.v; if (v.hp <= 0) await this.win(); await this.fallen(); const next = (v.form + 1) as Form; if (v.form < 3 && v.hp <= Math.ceil(v.maxHp * R.FORM_AT[next])) await this.change_(next, true); }
  private async change_(f: Form, clash: boolean) {
    const { s, a, v } = this; this.set({ stage: "cinema", question: "" }); a.music("", 0.3); const F = R.FORMS[f];
    if (f === 1) { a.play("crowned", 1); const d = s.toCrowned(); await this.wait(2.2); this.banner(F.name, F.title, "#ff8aa0", 2); await this.wait(d - 2.2); } if (f === 2) { a.play("demon", 1); const d = s.toDemon(); await this.wait(3.1); this.banner(F.name, F.title, "#ff2446", 2.1); await this.wait(d - 3.1); } if (f === 3) { a.play("devourer", 1); const d = s.toDevourer(); await this.wait(5.6); this.banner(F.name, F.title, "#ffb040", 1.6); await this.wait(d - 5.6); }
    this.set({ form: f }); a.music(["m1", "m2", "m3", "m4"][f], 0.4); if (clash) await this.clash();
  }
  private async clash() {
    const { s, a, v } = this, c = this.o.crew, k = this.step(); let L = this.living; this.banner("HAKI CLASH", "Tap as fast as you can!", "#ffffff", 1.5); this.taps = 0; this.set({ stage: "clash", clash: 0.5 }); a.duck(0.6, R.CLASH_SECONDS); a.play("clash", 1); let p = 0.5, prev = this.clock, seen = 0; s.clash(() => p, this.acts(L), R.CLASH_SECONDS); const need = L.length * 5.6;
    if (c) {
      // Everyone pushes for the whole five seconds. What counts is what all of them hand in at the end.
      let mine = 0; const t0 = this.clock, wait = need; await this.until(() => false, R.CLASH_SECONDS, () => { const dt = this.clock - prev; prev = this.clock; if (!this.me.thrall) { mine += this.taps - seen + (this.holding ? 4.6 * dt : 0); c.tap(Math.round(mine)); } seen = this.taps; const all = mine + L.reduce((n, f) => n + (f.you ? 0 : (c.now[f.seat] ?? 0)), 0); p = Math.max(0.03, Math.min(0.97, 0.5 + ((all - wait * (this.clock - t0)) / L.length) * 0.05)); this.v.clash = p; });
      const got = await this.meet(k, this.me.thrall ? {} : { c: Math.round(mine) }); L = L.filter((f) => v.fighters.includes(f)); const sum = L.reduce((n, f) => n + Math.max(0, Math.min(90, Number(got.get(f)?.c) || 0)), 0); p = sum > L.length * 5.6 * R.CLASH_SECONDS ? 0.9 : 0.1; c.tap(0);
    } else await this.until(() => p >= 1 || p <= 0, R.CLASH_SECONDS, () => { const dt = this.clock - prev; prev = this.clock; const mine = this.me.thrall ? 0 : this.taps - seen + (this.holding ? 4.6 * dt : 0); seen = this.taps; p = Math.max(0, Math.min(1, p + ((mine - need * dt) / L.length) * 0.05)); this.v.clash = p; });
    a.cut("clash"); s.fx = s.fx.filter((q) => !(q.z === 5 && q.d === R.CLASH_SECONDS)); if (p > 0.5) { a.play("dive", 1); const [x, y] = s.heart(); s.flash("#ffffff", 1, 0.6); s.shake(14); s.motes.burst(x, y, 80, 300, { lo: "#1a2cff", mid: "#58b4ff", hi: "#ffffff" }); const d = Math.round(v.maxHp * 0.03); for (const f of L) f.dealt += Math.round(d / L.length); this.v.hp = Math.max(1, v.hp - d); s.pop(x, y, String(d), "#ffffff", 28); this.banner("YOU PUSHED HIM BACK", "", "#8ff0c0", 1.4); }
    else { a.play("claw", 1); s.flash("#ff2446", 0.8, 0.5); s.shake(15); for (const f of L) { s.hurt(f.actor!); this.hurt(f); } this.banner("OVERPOWERED", "You lose a heart", "#ff5a6e", 1.4); }
    this.set({ stage: "resolve" }); await this.wait(1.3); await this.fallen();
  }
  private async win(): Promise<never> { const { s, a } = this; this.set({ stage: "cinema", question: "" }); a.music("", 0.2); a.play("victory", 1); const d = s.victory(); await this.wait(d); this.set({ stage: "won", ended: { rounds: this.v.round, seconds: Math.round((Date.now() - this.began) / 1000) } }); await this.wait(2.6); a.music("m1", 3); throw new Over(); }
private async lose(why: string): Promise<never> { const { s, a } = this; this.set({ stage: "cinema", question: "", cine: true, banner: null }); s.inset = s.cineInset = Math.round(s.wrap.clientHeight * (s.wrap.clientWidth < 700 ? 0.46 : 0.4)); s.size(); a.music("", 0.4); a.play("reign", 1); await this.wait(reign(s)); this.set({ stage: "lost", cine: false, note: why, ended: { rounds: Math.min(this.v.round, R.ROUND_LIMIT), seconds: Math.round((Date.now() - this.began) / 1000) } }); throw new Over(); }
}
