import { loadSprite } from "../../raid/scene";
import { tone, solid, type Img } from "./art";
import { ASHEN, EZ, Motes, SNOWY, TAU, bolt, boom, clip, cos, dust, floor, glow, go, hexShield, max, min, mix, path, rand, random, ring, round, sin, type Ctx, type Ease, type Hue } from "./fx";
import { flat } from "./art";
type Move = "jump" | "dodge" | "guard" | "parry" | "strike";

export const H = {
  blue: { lo: "#1a2cff", mid: "#38bcff", hi: "#dcfbff" }, bolt: { lo: "#3a1cff", mid: "#8f9cff", hi: "#ffffff" }, ice: { lo: "#1c6adf", mid: "#7fe0ff", hi: "#ffffff" }, violet: { lo: "#4a10b8", mid: "#b45cff", hi: "#f4dcff" }, curse: { lo: "#6a0a9a", mid: "#e05cff", hi: "#ffe0ff" },
  gold: { lo: "#b85a00", mid: "#ffc02e", hi: "#fff8d0" }, red: { lo: "#a00022", mid: "#ff2446", hi: "#ffd6cc" }, fire: { lo: "#b82a04", mid: "#ff8a24", hi: "#fff0b8" }, white: { lo: "#5a7ab0", mid: "#dcecff", hi: "#ffffff" }, green: { lo: "#0a8a5a", mid: "#46f0a4", hi: "#e4fff0" }, teal: { lo: "#04786e", mid: "#3ff0d0", hi: "#e0fffa" },
} satisfies Record<string, Hue>;
/** The colour of each right answer, the same on the field and on the buttons. */
export const CUE: Record<Move, string> = { jump: "#ff5a4a", dodge: "#b45cff", guard: "#e6f2ff", parry: "#3ff0d0", strike: "#ffc02e" };

export interface Actor { img: Img; white: Img; ice: Img; ink: Img; frames: number; fw: number; h: number; name: string; color: string; hx: number; hy: number; x: number; y: number; lift: number; rot: number; sx: number; sy: number; flash: number; alpha: number; guard: number; ghost: number; charge: number; frozen: number; phase: number }
interface Fx { t0: number; d: number; z: number; add: boolean; f: (c: Ctx, k: number, p: number) => void }
interface Tw { o: Record<string, number>; to: Record<string, number>; from: Record<string, number> | null; t0: number; d: number; e: Ease }
const COLD = [[8, 30, 70], [40, 110, 190], [130, 205, 245], [235, 252, 255]];

/** A stage with a clock of its own: things move on it, effects play over it, and one captain stands on it. */
export abstract class Engine {
  t = 0; vw = 300; vh = 330; hz = 238; s = 1; Q = 2; inset = 0; cineInset = 0; c: Ctx; motes = new Motes(); fx: Fx[] = []; tw: Tw[] = []; you: Actor | null = null;
  cam = { x: 0, y: 0, z: 1, r: 0 }; shakeA = 0; slow = 1; private stop_ = 0; /** Time the picture stood still and still has to make up, so it never falls behind the sound. */ private owed = 0; bpm = 100; musicAt = -1; private perf = 0; private frames = 0; /** Frames slower than this for a while turn the detail down. */ slowAt = 0.027; beat = 0; /** Fewer flashes and no shaking, for people who asked their device for less motion. */ calmMotion = false;
  protected flashC = { r: 0, g: 0, b: 0, a: 0 };
  /** The last pass over the picture: glow, shockwaves, split colour. Off on phones that cannot keep up. */ post = true; protected edge: number[] = [0, 0, 0]; heat = 0; private waves: { x: number; y: number; t0: number; d: number; r: number; s: number }[] = []; protected len = { ca: 0, zb: 0, x: 0, y: 0 };
  private due: { t: number; f: () => void }[] = [];
  /** Where the field's own sounds go: a name, how loud, how fast, where on the field and how much later. Silent until a fight listens. */
  hear: ((n: string, vol: number, rate: number, pan: number, delay: number) => void) | null = null; /** While the fight itself is on. The big scenes bring their own sound. */ live = false;
  protected say(n: string, vol = 1, x = 0, rate = 1, delay = 0) { if (this.live) this.hear?.(n, vol, rate, clip(0.5 + x / this.vw) * 1.5 - 0.75, delay); }
  constructor(public wrap: HTMLElement, public bg: HTMLCanvasElement, public fg: HTMLCanvasElement) { this.c = fg.getContext("2d")!; try { this.calmMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches; } catch { /* no such setting here */ } }
  size() {
    const w = this.wrap.clientWidth, h = this.wrap.clientHeight; if (w < 40 || h < 40) return; const room = max(150, h - this.inset);
    this.s = max(0.55, min(w / 300, room / 318)); this.vw = Math.ceil(w / this.s); this.vh = Math.ceil(h / this.s); this.hz = round(room / this.s - 88); this.fg.width = this.vw * this.Q; this.fg.height = this.vh * this.Q; const P = this.post && this.has(); this.bg.width = P ? this.fg.width : this.vw; this.bg.height = P ? this.fg.height : this.vh; this.fg.style.visibility = P ? "hidden" : "visible";
  }
  protected abstract has(): boolean;
  later(d: number, f: () => void) { this.due.push({ t: this.t + d, f }); }
  tween<T extends object>(o: T, to: Partial<Record<keyof T, number>>, d: number, e: Ease = "io", delay = 0) { const O = o as unknown as Record<string, number>, keys = Object.keys(to); for (const q of this.tw) if (q.o === O && !delay && q.t0 < this.t + d) for (const k of keys) delete q.to[k]; /* what is planned for afterwards still happens */ this.tw.push({ o: O, to: { ...(to as Record<string, number>) }, from: null, t0: this.t + delay, d: max(d, 0.001), e }); }
  play(d: number, f: Fx["f"], o: { z?: number; add?: boolean; delay?: number } = {}) { this.fx.push({ t0: this.t + (o.delay ?? 0), d, z: o.z ?? 3, add: o.add ?? true, f }); }
  shake(a: number) { this.shakeA = min(17, max(this.shakeA, this.calmMotion ? a * 0.15 : a)); }
  flash(h: string, a: number, d = 0.35) { const n = parseInt(h.slice(1), 16), f = this.flashC; this.tw = this.tw.filter((q) => q.o !== (f as unknown)); Object.assign(f, { r: (n >> 16) / 255, g: ((n >> 8) & 255) / 255, b: (n & 255) / 255, a: this.calmMotion ? min(0.25, a * 0.3) : a }); this.tween(f, { a: 0 }, d, "out"); }
  /** Everything holds its breath for `d` real seconds as a blow lands. */
  hitstop(d: number) { if (!this.calmMotion) this.stop_ = max(this.stop_, d); }
  /** Two frames of ink: white on black, then black on white. */
  impact(x: number, y: number, col = "#ffffff") {
    if (this.calmMotion) return; this.lens(x, y, 0.045, 0.3); this.shock(x, y, 420, 20, 0.9); this.play(0.14, (c, _, p) => { const w = p < 0.07, W = this.vw, V = this.vh; c.fillStyle = w ? col : "#05030d"; c.globalAlpha = 0.92; c.fillRect(-W * 2, -V * 3, W * 4, V * 6); c.fillStyle = w ? "#05030d" : col; c.globalAlpha = 1; for (let i = 0; i < 30; i++) { const a = rand(i + (w ? 3 : 60)) * TAU, q = 0.012 + 0.05 * rand(i + 9), r = 34 + 40 * rand(i + 20); c.beginPath(); c.moveTo(x + cos(a) * r, y + sin(a) * r); c.lineTo(x + cos(a - q) * 900, y + sin(a - q) * 900); c.lineTo(x + cos(a + q) * 900, y + sin(a + q) * 900); c.fill(); } this.silhouettes(c, w ? "ink" : "white"); }, { z: 5, add: false });
  }
  async enter(id: string, name: string, color: string) {
    const { img, frames, scale } = await loadSprite(id), fw = img.width / frames, a: Actor = { img, frames, fw, h: img.height * scale, white: solid(img, "#ffffff"), ink: solid(img, "#05030d"), ice: tone(img, COLD, 0.9), name, color, hx: 0, hy: 66, x: 0, y: 66, lift: 0, rot: 0, sx: 1, sy: 1, flash: 0, alpha: 1, guard: 0, ghost: 0, charge: 0, frozen: 0, phase: random() * 9 }; this.you = a; return a;
  }
  mid(a = this.you!): [number, number] { return [a.x, a.y - a.lift - a.h * 0.5]; }

  frame(dt0: number, now: number) {
    let hold = 1; if (this.stop_ > 0) { this.stop_ -= dt0; hold = 0.04; this.owed += dt0 * 0.96; } else if (this.owed > 0) { const q = min(this.owed, dt0 * 0.3); this.owed -= q; hold = 1 + q / max(dt0, 1e-6); } const dt = min(0.1, dt0) * this.slow * hold; this.t += dt; const { t, c } = this;
    if (dt0 > 0.001 && dt0 < 0.25) { this.perf = this.perf * 0.95 + dt0 * 0.05; if (++this.frames > 150 && this.perf > this.slowAt && this.Q > 1) { if (this.post) this.post = false; else this.Q = this.Q > 1.5 ? 1.5 : 1; this.frames = 0; this.perf = 0; this.size(); } }
    for (const q of this.tw) { if (t < q.t0) continue; q.from ??= Object.fromEntries(Object.keys(q.to).map((k) => [k, q.o[k]])); const k = EZ[q.e](clip((t - q.t0) / q.d)); for (const n in q.to) q.o[n] = mix(q.from[n], q.to[n], k); }
    this.tw = this.tw.filter((q) => t < q.t0 + q.d);
    if (this.due.length) { const go_ = this.due.filter((q) => q.t <= t).sort((a, b) => a.t - b.t); this.due = this.due.filter((q) => q.t > t); for (const q of go_) q.f(); }
    const b = this.musicAt >= 0 ? ((now - this.musicAt) * this.bpm) / 60 : t * 1.4; this.beat = Math.exp(-(b - floor(b)) * 4) * (this.musicAt >= 0 ? 1 : 0.4);
    this.shakeA *= Math.exp(-dt0 * 7); const sh = this.shakeA, sx = (rand(floor(now * 60)) - 0.5) * sh, sy = (rand(floor(now * 60) + 9) - 0.5) * sh, k = this.cam;
    this.wrap.style.transform = `translate(${((k.x + sx) * this.s).toFixed(1)}px,${((k.y + sy) * this.s).toFixed(1)}px) rotate(${(k.r + (rand(floor(now * 60) + 4) - 0.5) * sh * 0.05).toFixed(3)}deg) scale(${(k.z * 1.02 + sh * 0.004).toFixed(4)})`;
    this.motes.step(dt); this.backdrop(dt);
    c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, this.fg.width, this.fg.height); c.setTransform(this.Q, 0, 0, this.Q, (this.vw / 2) * this.Q, this.hz * this.Q); c.imageSmoothingEnabled = false; c.lineCap = "round";
    this.paint(c); this.fx = this.fx.filter((q) => t < q.t0 + q.d);
    const L = this.len, z = Math.exp(-dt0 * 6); L.ca *= z; L.zb *= Math.exp(-dt0 * 9); for (let i = 0; i < 3; i++) this.edge[i] *= Math.exp(-dt0 * 3.2); this.waves = this.waves.filter((q) => t < q.t0 + q.d); if (this.post && this.has()) this.finish({ t, ca: L.ca, zb: L.zb, zc: this.px(L.x, L.y), edge: this.edge, heat: this.calmMotion ? 0 : this.heat, shocks: this.waves.slice(-4).map((q) => { const p = clip((t - q.t0) / q.d), [x, y] = this.px(q.x, q.y); return [x, y, q.r * this.Q * EZ.out(p), q.s * this.Q * (1 - p) * (1 - p)]; }) });
  }
  private px(x: number, y: number): [number, number] { return [(x + this.vw / 2) * this.Q, (this.vh - this.hz - y) * this.Q]; }
  protected abstract finish(s: { t: number; ca: number; zb: number; zc: [number, number]; edge: number[]; heat: number; shocks: number[][] }): void;
  /** The air itself is pushed outwards from a point. */
  shock(x: number, y: number, r = 240, s = 13, d = 0.7) { if (!this.calmMotion) this.waves.push({ x, y, t0: this.t, d, r, s }); }
  /** The lens reacts: colours split, and the picture smears towards a point. */
  lens(x: number, y: number, ca = 0.02, zb = 0.12) { if (this.calmMotion) return; const L = this.len; L.ca = max(L.ca, ca); L.zb = max(L.zb, zb); L.x = x; L.y = y; }
  /** The rim of the screen burns in a colour for a moment. */
  rim(col: string, a = 0.8) { const n = parseInt(col.slice(1), 16), k = this.calmMotion ? a * 0.4 : a; this.edge = [((n >> 16) / 255) * k, (((n >> 8) & 255) / 255) * k, ((n & 255) / 255) * k]; }
  /** A painted explosion with everything that belongs to it. `ground` leaves broken, glowing ice behind. */
  blast(x: number, y: number, h: Hue, r = 60, ground = false) {
    const turn = random() * TAU, t2 = random() * TAU; this.play(0.46, (c, k) => { boom(c, x, y, r, k, h, turn); }, { z: 4, add: false }); this.play(0.34, (c, k) => { c.globalAlpha = 0.45 * (1 - k); boom(c, x, y, r * 1.5, k, h, t2); }, { z: 4 }); this.play(0.22, (c, k) => { glow(c, x, y, r * 2.4 * (1 - k * 0.5), h.mid, 0.8 * (1 - k)); glow(c, x, y, r * 0.7 * (1 - k), "#ffffff", 0.9); }, { z: 4 }); if (r > 44) this.shock(x, y, r * 3.6, 4 + r * 0.09, 0.6);
    if (ground) { const fire = this.hot, m = random() < 0.5 ? -1 : 1, s = r / 95; this.play(0.7, (c, k) => dust(c, x, y + 10, r * 1.5, k, fire ? ASHEN : SNOWY), { z: 4, add: false }); this.play(2.2, (c, k) => { c.save(); c.translate(x, y + 2); c.scale(m * s, s); c.globalAlpha = 1 - k * k; c.globalCompositeOperation = "source-over"; const g = EZ.out(clip(k * 12)); c.beginPath(); c.ellipse(0, 0, 130 * g, 40 * g, 0, 0, TAU); c.clip(); c.drawImage(flat("crack", "#04060f"), -120, -37.5, 240, 75); c.globalCompositeOperation = "lighter"; c.globalAlpha = (1 - k) ** 2; c.drawImage(flat("crack", h.mid), -120, -37, 240, 74); c.drawImage(flat("crack", h.hi), -120, -36.5, 240, 73); c.restore(); }, { z: 1 }); }
  }
  protected get hot() { return false; }
  layer(c: Ctx, z: number) { for (const q of this.fx) { if (q.z !== z || this.t < q.t0) continue; const p = this.t - q.t0; if (p > q.d) continue; c.save(); c.globalCompositeOperation = q.add ? "lighter" : "source-over"; q.f(c, clip(p / q.d), p); c.restore(); } }
  /** Forgets everything that was under way. */
  clear() { this.fx = []; this.tw = []; this.due = []; this.motes.p = []; Object.assign(this.cam, { x: 0, y: 0, z: 1, r: 0 }); this.slow = 1; this.owed = 0; this.shakeA = 0; this.flashC.a = 0; this.waves = []; this.edge = [0, 0, 0]; Object.assign(this.len, { ca: 0, zb: 0 }); }
  protected abstract backdrop(dt: number): void; protected abstract paint(c: Ctx): void; protected abstract silhouettes(c: Ctx, kind: "ink" | "white"): void;

  /** Holds the camera on a point of the field, never past the edge of the picture. */
  look(x: number, y: number, z: number, d: number, e: Ease = "io") { const m = z - 1, X = -z * x, Y = -z * (this.hz + y - 0.42 * this.vh); this.tween(this.cam, { x: max((-m * this.vw) / 2, min((m * this.vw) / 2, X)), y: max(-m * 0.58 * this.vh, min(m * 0.42 * this.vh, Y)), z }, d, e); }
  home(d = 0.5) { this.tween(this.cam, { x: 0, y: 0, z: 1, r: 0 }, d, "io"); }

  drawYou(c: Ctx, a = this.you!, flat?: "ink" | "white") {
    if (!a || a.alpha <= 0) return; const t = this.t, f = a.frames > 1 && a.frozen < 0.5 ? floor((t * 11 + a.phase * 3) % a.frames) : 0, idle = a.lift > 2 || a.frozen > 0.5 ? 0 : sin(t * 3 + a.phase) * 1.3, w = a.fw * (a.h / a.img.height), face = a.x > 2 ? -1 : 1;
    const put = (img: Img, x: number, y: number, al: number) => { c.save(); c.globalAlpha = al * a.alpha; c.translate(round(x * 2) / 2, round((y - a.h / 2) * 2) / 2); c.rotate(a.rot); c.scale(a.sx * face, a.sy * (1 + idle * 0.008)); c.drawImage(img, f * a.fw, 0, a.fw, a.img.height, -w / 2, -a.h / 2, w, a.h); c.restore(); };
    if (flat) { put(flat === "ink" ? a.ink : a.white, a.x, a.y - a.lift, 1); return; }
    // a reflection in the ice, a shadow, and their own colour underfoot
    c.save(); c.globalAlpha = 0.2 * a.alpha * clip(1 - a.lift / 90); c.translate(a.x, a.y + 2 + a.lift * 0.4); c.scale(face * a.sx, -0.6); c.drawImage(a.img, f * a.fw, 0, a.fw, a.img.height, -w / 2 + sin(t * 2) * 1.2, -a.h, w, a.h); c.restore();
    c.save(); c.globalAlpha = 0.5 * a.alpha * clip(1 - a.lift / 130); c.fillStyle = "#02020a"; c.beginPath(); c.ellipse(a.x, a.y + 1, w * 0.4 * (1 - clip(a.lift / 200) * 0.4), 4.5, 0, 0, TAU); c.fill(); c.globalCompositeOperation = "lighter"; ring(c, a.x, a.y + 1, w * 0.46, 6, a.color, 1.2); glow(c, a.x, a.y, w * 0.6, a.color, 0.22, 10); c.restore();
    if (a.ghost > 0) for (let i = 4; i; i--) put(a.white, mix(a.x, a.hx, i * 0.07 * a.ghost), mix(a.y - a.lift, a.hy, i * 0.07 * a.ghost), 0.13 * a.ghost);
    if (a.charge > 0) { c.save(); c.globalCompositeOperation = "lighter"; const [mx, my] = this.mid(a); glow(c, mx, my, a.h * (0.7 + 0.12 * sin(t * 18)), a.color, 0.6 * a.charge); for (let i = 0; i < 9; i++) { const q = (t * 1.7 + rand(i + a.phase)) % 1, x = a.x + (rand(i * 3) - 0.5) * w * 1.3; path(c, [[x, a.y - q * a.h * 1.2], [x, a.y - q * a.h * 1.2 - 12]], a.color, 1.2 * (1 - q) * a.charge); } if (a.charge > 0.8) bolt(c, mx, my, mx + (rand(floor(t * 15)) - 0.5) * 70, my + (rand(floor(t * 15) + 3) - 0.5) * 80, floor(t * 15), { lo: a.color, mid: a.color, hi: "#ffffff" }, 0.6, 1); c.restore(); }
    put(a.img, a.x, a.y - a.lift + idle * 0.4, 1);
    if (a.flash > 0) { c.globalCompositeOperation = "lighter"; put(a.white, a.x, a.y - a.lift, a.flash); c.globalCompositeOperation = "source-over"; }
    if (a.frozen > 0) { put(a.ice, a.x, a.y - a.lift, a.frozen); c.save(); c.globalAlpha = 0.5 * a.frozen; const W = w * 0.42, T = a.y - a.h * 0.92, B = a.y + 3; const P = [[-W, B], [-W * 1.25, B - a.h * 0.3], [-W * 0.95, T + 14], [-W * 0.4, T - 4], [W * 0.2, T - 9], [W * 0.8, T + 6], [W * 1.2, B - a.h * 0.42], [W * 1.02, B]].map(([x, y]) => [a.x + x, y]); c.beginPath(); P.forEach((q) => c.lineTo(q[0], q[1])); c.closePath(); c.fillStyle = "#7fd4ff"; c.fill(); c.globalAlpha = a.frozen; path(c, [...P, P[0]], "#e8fbff", 1.6); path(c, [P[2], [a.x - W * 0.3, B - a.h * 0.4], P[1]], "#ffffff", 0.9); path(c, [P[4], [a.x + W * 0.3, B - a.h * 0.5], P[6]], "#ffffff", 0.9); c.restore(); }
    if (a.guard > 0) { c.save(); c.globalCompositeOperation = "lighter"; hexShield(c, a.x, a.y - a.lift - a.h / 2, a.h * 0.68, a.guard, H.blue, t, a.flash); c.restore(); }
  }
  /** Words and numbers that jump out of a hit. */
  pop(x: number, y: number, text: string, col: string, size = 17, d = 1.1) { const dx = (random() - 0.5) * 10, W = this.vw / 2 - 8; this.play(d, (c, k) => { const e = EZ.back(clip(k * 6)), a = 1 - go(k, 0.7, 0.3); c.globalAlpha = a; c.font = `700 ${size * (0.5 + 0.5 * e)}px "Pixelify Sans", monospace`; c.textAlign = "center"; c.lineJoin = "round"; const half = c.measureText(text).width / 2, X = max(-W + half, min(W - half, x + dx)), Y = y - 26 * EZ.out(k); c.strokeStyle = "#04020a"; c.lineWidth = 4.5; c.strokeText(text, X, Y); c.fillStyle = col; c.fillText(text, X, Y); }, { z: 5, add: false }); }
  /** The captain's face across the whole screen, and the name of what is coming. */
  cutIn(a: Actor, text: string, col: string, d = 0.85) {
    this.say("cut", 0.75);
    const F = 0, W = this.vw, y0 = -this.hz + this.vh * 0.33; this.play(d, (c, k, p) => {
      const o = EZ.snap(clip(p / 0.16)) * (1 - EZ.in(go(p, d - 0.14, 0.14))), h = 50 * o; if (o <= 0.01) return; c.save(); c.translate(0, y0); c.rotate(-0.07); c.fillStyle = "#04030d"; c.fillRect(-W, -h - 4, W * 2, h * 2 + 8); c.beginPath(); c.rect(-W, -h, W * 2, h * 2); c.clip(); const g = c.createLinearGradient(-W / 2, 0, W / 2, 0); g.addColorStop(0, "#04030d"); g.addColorStop(0.5, col); g.addColorStop(1, "#04030d"); c.globalAlpha = 0.85; c.fillStyle = g; c.fillRect(-W, -h, W * 2, h * 2); c.globalAlpha = 1;
      for (let i = 0; i < 26; i++) { const q = (rand(i) + p * (2.4 + rand(i + 40))) % 1; c.fillStyle = i % 3 ? "#ffffff" : "#04030d"; c.globalAlpha = i % 3 ? 0.55 : 0.4; c.fillRect(W * 0.6 - q * W * 1.4, -h + rand(i + 9) * h * 2, 50 + 70 * rand(i + 5), 1 + rand(i + 3) * 2); } c.globalAlpha = 1;
      const s = (150 / a.img.height) * 1.3, w = a.fw * s, x = mix(-W * 0.6, -W * 0.13, EZ.snap(clip(p / 0.24))) + p * 10; for (const [im, dx] of [[a.ink, -4], [a.ink, 4], [a.img, 0]] as const) c.drawImage(im, F * a.fw, 0, a.fw, a.img.height * 0.62, round(x - w / 2 + dx), -92, w, a.img.height * 0.62 * s); 
      c.restore(); c.save(); c.translate(0, y0 + 50); c.rotate(-0.07); const S = min(27, (W * 0.84) / (text.length * 0.6)); c.font = `700 ${S}px "Pixelify Sans", monospace`; c.textAlign = "right"; c.lineJoin = "round"; c.globalAlpha = o; const X = W * 0.46 + (1 - EZ.snap(clip((p - 0.08) / 0.2))) * 160; c.lineWidth = 7; c.strokeStyle = "#04030d"; c.strokeText(text, X, 2); c.fillStyle = "#ffffff"; c.fillText(text, X, 2); c.restore();
    }, { z: 5, add: false });
  }
  hurt(a = this.you!) { const [x, y] = this.mid(a), s = random() < 0.5 ? 1 : -1; a.flash = 1; this.tween(a, { flash: 0 }, 0.4, "out"); this.tween(a, { x: a.hx + s * 16, rot: s * 0.4, lift: 12 }, 0.12, "out"); this.tween(a, { x: a.hx, rot: 0, lift: 0 }, 0.42, "io", 0.18); this.motes.burst(x, y, 30, 210, H.red, { g: 160 }); this.shake(11); this.flash("#ff2446", 0.35, 0.3); this.rim("#ff1030", 1.1); this.lens(x, y, 0.03, 0.08); this.blast(x, y, H.red, 58); this.hitstop(0.07); this.play(0.32, (c, k) => { for (let i = 0; i < 9; i++) { const q = (i / 9) * TAU + 0.4; path(c, [[x + cos(q) * 40 * k, y + sin(q) * 40 * k], [x + cos(q) * 64 * EZ.out(k), y + sin(q) * 64 * EZ.out(k)]], "#ffd6cc", 4 * (1 - k)); } glow(c, x, y, 60 * (1 - k), "#ff2446", 1); }, { z: 4 }); }
  dash(a: Actor, to: [number, number], d: number, back = 0.12) { this.tween(a, { ghost: 1 }, 0.05); this.tween(a, { x: to[0], lift: a.hy - to[1] - a.h * 0.4 }, d, "in"); this.tween(a, { x: a.hx, lift: 0, ghost: 0 }, 0.4, "io", d + back); }
  /** Lightning from the sky to a point on the ice. */
  thunder(x: number, y: number, h: Hue = H.bolt, w = 2.2, d = 0.42) { this.struck(x, 1); const T = -this.hz - 20, x0 = x + (random() - 0.5) * 70; this.play(d, (c, k) => { c.globalAlpha = 1 - k * k; const n = floor(this.t * 22); bolt(c, x0, T, x, y, n * 3 + 1, h, w * (1 - 0.5 * k), 3); if (k < 0.4) bolt(c, x0 + 12, T, x, y, n * 5 + 2, h, w * 0.5, 1); glow(c, x, y, 70 * (1 - k), h.mid, 1, 26); ring(c, x, y, 80 * EZ.out(k), 17 * EZ.out(k), h.hi, 4 * (1 - k)); }, { z: 4 }); this.blast(x, y - 6, h, 34 + w * 14, true); this.motes.burst(x, y, 16, 190, h, { g: 260 }, -Math.PI / 2, 2.4); this.motes.rubble(x, y, 7, 130, ["#bfeaff", "#6fb4e8", "#2c5c9c"]); this.shake(7); }
  protected struck(_x: number, _a: number) { /* the sky answers in the scene */ }
  protected blessing(h: Hue) { const a = this.you; this.flash(h.mid, 0.3, 0.6); if (!a) return; this.play(1.1, (c, k) => { const [x, y] = this.mid(a), e = min(clip(k / 0.2), clip((1 - k) / 0.3)); c.globalAlpha = e; const g = c.createLinearGradient(0, a.y - 170, 0, a.y); g.addColorStop(0, h.mid + "00"); g.addColorStop(1, h.mid + "aa"); c.fillStyle = g; c.fillRect(x - 22, a.y - 170, 44, 170); for (let i = 0; i < 3; i++) ring(c, x, a.y - ((k * 90 + i * 30) % 90), 28, 7, h.hi, 1.6); glow(c, x, y, 54, h.mid, 0.6); }, { z: 4 }); for (let i = 0; i < 20; i++) this.motes.add({ x: a.x + (random() - 0.5) * 38, y: a.y - random() * 20, vy: -40 - random() * 80, col: h.hi, life: 1, drag: 0.2 }); }
}
