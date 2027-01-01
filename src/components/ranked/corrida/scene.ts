import { loadSprite } from "../raid/scene";
import { Engine, H, type Actor } from "./kit/engine";
import { art, flat, has, loadSet, solid, tint, tone, type Img } from "./kit/art";
import { makeStage } from "./kit/stage";
import { ASHEN, EZ, PI, TAU, abs, bolt, clip, cos, dust, flame, floor, glow, go, max, min, mix, path, pulse, rand, random, ring, round, sin, type Ctx, type Hue } from "./kit/fx";
import { SKY, SKY_NAMES } from "./sky";

export type Act = 0 | 1 | 2 | 3;
export interface Star { id: string; name: string; wins?: number }
/** The colours of the light in each act. */
const LIGHT = ["#fff0dc", "#7484cc", "#b87890", "#ffbe9c"], AIR = ["#8cc0e0", "#1a2050", "#3a0c24", "#8a3a5a"];
export const ACT_HUE: readonly Hue[] = [H.gold, H.fire, H.red, H.fire];
const FIRST = ["cor/bowl", "cor/bowl-glow", "cor/gate", "cor/gate-glow", "cor/portcullis", "cor/tunnel", "cor/city", "cor/city-glow", "cor/brazier", "fire"] as const;
const LATER = ["cor/crowd0", "cor/crowd1", "cor/crowd2", "cor/statue", "cor/statue-glow", "cor/screen", "cor/banner", "cor/fin", "boom", "dust", "crack"] as const;
const PAPER = ["#ff4a5a", "#ffd24a", "#ffffff", "#4ac0ff", "#6ae08a", "#ff8ad0"], GOLD = ["#2a0e04", "#5c2a08", "#9a5a12", "#d69428", "#ffd35c", "#fff2b4", "#ffffff"] as const;
const lit = new Map<string, Img>();
/** A picture under the light of one act, with the air of that hour between us and it. */
const under = (n: string, a: number, air = 0): Img => {
  const k = `${n}${a}${air}`, hit = lit.get(k); if (hit) return hit; if (!has(n)) return art(n);
  const i = art(n), c = document.createElement("canvas"); c.width = i.width; c.height = i.height; const g = c.getContext("2d")!; g.drawImage(i, 0, 0); g.globalCompositeOperation = "multiply"; g.fillStyle = LIGHT[a]; g.fillRect(0, 0, c.width, c.height); g.globalCompositeOperation = "destination-in"; g.drawImage(i, 0, 0);
  if (air) { g.globalCompositeOperation = "source-atop"; g.globalAlpha = air; g.fillStyle = AIR[a]; g.fillRect(0, 0, c.width, c.height); } lit.set(k, c); return c;
};
const forget = (keep: number[]) => { for (const k of [...lit.keys()]) if (!keep.some((a) => new RegExp(`${a}(0|0\\.\\d+)$`).test(k))) lit.delete(k); };
interface Pillar { a: Actor; x: number; y: number; h: number; up: number; place: number; name: string; wins: number }

/** The Grand Corrida: a living arena that goes from golden afternoon to the last sunset. */
export class Arena extends Engine {
  stage: ReturnType<typeof makeStage>; ready = false; private crowdIn = false; act: Act = 0; private from: Act = 0; private turn = 1;
  st = { f: 0, dark: 0, cage: 0, wind: 0, glory: 0, bx: 0, ba: 0, gate: 0.36, gold: 0, tunnel: 0, bars: 0, spot: 0, sx: 0, sy: 60 };
  /** How loud the stands are: 0 sleepy, 1 on their feet. It settles by itself. */ mood = 0.18; private rest = 0.18; private waveAt = -9; private lastWave = 0;
  /** Lobby: who leads, shown in the golden frames. */ private faces: { img: Img; frames: number; name: string; wins: number }[] = [];
  pillars: Pillar[] = []; searching = false; /** Behind a fight: no captain of its own, no frames. */ plain = false; /** Pixels at each side that panels cover. */ side = 0; statues = true; private swing = 0; private fire = 0;
  constructor(wrap: HTMLElement, bg: HTMLCanvasElement, fg: HTMLCanvasElement) { super(wrap, bg, fg); this.stage = makeStage(bg, SKY, SKY_NAMES); void loadSet(FIRST).then(() => { this.ready = true; void loadSet(LATER).then(() => { this.crowdIn = true; }); }); this.size(); }
  /** Seen from a little further back than a raid, so the whole bowl fits. */
  size() { const w = this.wrap.clientWidth, h = this.wrap.clientHeight; if (w < 40 || h < 40) return; const room = max(120, h - this.inset); this.s = max(0.5, min(w / 300, room / (w > h * 1.15 ? 372 : 340))); this.vw = Math.ceil(w / this.s); this.vh = Math.ceil(h / this.s); this.hz = round(room / this.s - 88); this.fg.width = this.vw * this.Q; this.fg.height = this.vh * this.Q; const P = this.post && this.has(); this.bg.width = P ? this.fg.width : this.vw; this.bg.height = P ? this.fg.height : this.vh; this.fg.style.visibility = P ? "hidden" : "visible";  this.stand(); }
  protected has() { return !!this.stage; }
  protected get hot() { return true; }
  protected finish(p: Parameters<Engine["finish"]>[0]) { this.stage?.finish(this.fg, { ...p, f: [2.4, 0.5, 1.6, 2.5][this.act], hz: (this.vh - this.hz) * this.Q, amt: [0.2, 0.42, 0.42, 0.32][this.act] + 0.08 * this.beat + 0.3 * this.st.glory }); }
  stop() { this.stage?.stop(); lit.clear(); }
  /** Moves the day on. `d` 0 puts it there at once. */
  setAct(a: Act, d = 0) { if (a === this.act && this.st.f === a) return; this.from = d ? this.act : a; this.act = a; this.turn = d ? 0 : 1; if (d) { this.tween(this as unknown as Record<string, number>, { turn: 1 }, d); this.tween(this.st, { f: a, cage: a === 2 ? 1 : a === 3 ? 0.35 : 0 }, d); this.later(d + 0.2, () => forget([a])); } else { Object.assign(this.st, { f: a, cage: a === 2 ? 1 : a === 3 ? 0.35 : 0 }); forget([a]); } }
  cheer(a = 1, hold = 0) { this.mood = max(this.mood, a); if (hold) { this.rest = max(this.rest, a * 0.8); this.later(hold, () => { this.rest = 0.18; }); } if (a > 0.6 && this.t - this.waveAt > 3) this.waveAt = this.t; }
  async actor(id: string, name: string, color: string): Promise<Actor> { const { img, frames, scale } = await loadSprite(id); return { img, frames, fw: img.width / frames, h: img.height * scale, white: solid(img, "#ffffff"), ink: solid(img, "#05030d"), ice: tone(img, [[60, 30, 6], [200, 130, 30], [255, 220, 110], [255, 250, 220]], 0.9), name, color, hx: 0, hy: 66, x: 0, y: 66, lift: 0, rot: 0, sx: 1, sy: 1, flash: 0, alpha: 1, guard: 0, ghost: 0, charge: 0, frozen: 0, phase: random() * 9 }; }
  async leaders(L: readonly Star[]) { const now = await Promise.all(L.slice(0, 2).map(async (l) => { const s = await loadSprite(l.id).catch(() => null); return s && { img: s.img, frames: s.frames, name: l.name, wins: l.wins ?? 0 }; })); this.faces = now.filter((q) => !!q); }

  protected backdrop(dt: number) {
    const { st, t } = this, F = this.flashC, W = this.vw / 2; this.mood += (this.rest + (this.searching ? 0.25 : 0) - this.mood) * (1 - Math.exp(-dt * 0.55)); if (t - this.lastWave > 13) { this.lastWave = t; this.waveAt = t; }
    this.stage?.draw({ t, f: st.f, beat: this.beat, hz: this.hz, dark: st.dark, cx: 0, cage: st.cage, wind: st.wind, glory: st.glory, flash: [F.r, F.g, F.b, F.a], bolt: [st.bx, 0, st.ba] }, this.vw, this.vh, this.post);
    const loud = this.mood > 0.55, a = this.act; if (random() < dt * (loud ? 30 : a === 0 ? 7 : 3) && st.dark < 0.5) this.motes.add({ x: (random() - 0.5) * W * 2.2, y: -this.hz * (0.2 + 0.8 * random()), vx: (random() - 0.4) * 26, vy: 24 + random() * 26, life: 5, s: 1.6 + random() * 1.6, col: PAPER[floor(random() * 6)], drag: 0, add: false });
    if (a > 0 && random() < dt * (a === 2 ? 26 : 14)) this.motes.add({ x: (random() - 0.5) * W * 2.2, y: 80 - random() * 120, vx: 8 + random() * 22, vy: -18 - random() * 44, life: 2.8, s: 1 + random() * 1.5, col: random() < 0.35 ? "#ffe0a0" : a === 2 ? "#ff4a4a" : "#ff8a2c", drag: 0.05 });
    if ((a === 1 || a === 3) && !this.calmMotion && t > this.fire && st.dark < 0.3 && !st.tunnel) { this.fire = t + (a === 1 ? 2.2 : 1.6) + random() * 3; this.firework((random() - 0.5) * min(this.vw * 0.8, 420), -150 - random() * min(170, max(20, this.hz - 190))); }
  }
  protected struck(x: number, a: number) { this.st.bx = x; this.st.ba = this.calmMotion ? a * 0.25 : a; this.tween(this.st, { ba: 0 }, 0.4, "out"); }
  firework(x: number, y: number, h?: Hue, r = 58) {
    const q = h ?? [H.gold, H.red, H.green, H.blue, H.curse][floor(random() * 5)], sd = random() * 99, kind = floor(random() * 3); this.play(0.6, (c, k) => { const Y = mix(-30, y, EZ.out(k)); path(c, [[x, Y + 22 * (1 - k)], [x + sin(k * 14) * 1.5, Y]], q.hi, 2 * (1 - k * 0.6)); glow(c, x, Y, 9, q.mid, 0.8); }, { z: -1 });
    this.play(2.3, (c, k) => {
      const grow = (u: number) => 1 - (1 - u) ** 4, sag = (u: number) => 46 * u * u, n = kind === 1 ? 64 : 46, fade = 1 - go(k, 0.55, 0.45); if (k < 0.14) { glow(c, x, y, r * 1.1 * (1 - k * 7), q.mid, 0.5); glow(c, x, y, r * 0.3 * (1 - k * 7), "#ffffff", 0.9); } glow(c, x, y, r * 1.4, q.mid, 0.09 * (1 - k));
      for (let i = 0; i < n; i++) { const an = (i / n) * TAU + sd + rand(i + sd) * 0.1, m = kind === 2 ? (i % 2 ? 1 : 0.55) : kind === 1 ? 0.35 + 0.65 * rand(i * 3 + sd) : 0.86 + 0.16 * rand(i + sd), at = (u: number): [number, number] => { const R = r * m * grow(clip(u)); return [x + cos(an) * R, y + sin(an) * R * 0.96 + sag(clip(u)) * (0.6 + 0.4 * m)]; }, cr = i % 3 ? q.mid : q.hi, tail = kind === 1 ? 0.26 : 0.14; for (let j = 0; j < 5; j++) { const u0 = k - tail * (j / 5) * (0.5 + k), u1 = k - tail * ((j + 1) / 5) * (0.5 + k); if (u1 < 0) break; c.globalAlpha = fade * (1 - j / 5) * 0.9; path(c, [at(u0), at(u1)], j ? cr : q.hi, (1.9 - j * 0.28) * (1 - k * 0.45)); } const [X, Y] = at(k), tw = rand(i + floor(this.t * 16) * 3); c.globalAlpha = fade * (k > 0.4 ? tw : 1); c.fillStyle = "#ffffff"; const z = k > 0.4 && tw > 0.8 ? 1.6 : 1; c.fillRect(round((X - z / 2) * 2) / 2, round((Y - z / 2) * 2) / 2, z, z); }
    }, { z: -1, delay: 0.6 }); this.later(0.6, () => { this.onBang(x); });
  }
  /** The page plays a distant bang. */ onBang: (x: number) => void = () => undefined;

  private get tunnelled() { return this.st.tunnel > 0.9; }
  private both(f: (a: Act, k: number) => void) { if (this.turn < 1) { f(this.from, 1); f(this.act, this.turn); } else f(this.act, 1); }
  protected paint(c: Ctx) {
    const { st } = this, wide = max(1, this.vw / 776); c.save(); c.translate(0, 16); c.scale(wide, wide); c.translate(0, -16); if (this.ready) this.world(c); c.restore();
    if (st.dark > 0) { c.globalAlpha = min(1, st.dark); c.fillStyle = "#050208"; c.fillRect(-this.vw, -this.vh * 2, this.vw * 2, this.vh * 4); c.globalAlpha = 1; }
    if (st.spot > 0) this.spot(c, st.sx, st.sy, st.spot); this.layer(c, 1); for (const p of this.pillars) this.pillar(c, p); this.layer(c, 2); for (const a of this.pair) if (a) this.drawYou(c, a); this.motes.draw(c, false); if (this.you && !this.plain) this.drawYou(c); c.globalCompositeOperation = "lighter"; this.motes.draw(c, true); c.globalCompositeOperation = "source-over"; this.layer(c, 3); this.layer(c, 4); if (st.tunnel > 0) this.tunnel(c); this.layer(c, 5);
  }
  private world(c: Ctx) {
    const { st, t } = this, px = -(this.you?.x ?? 0) * 0.05, X = round((px - 390) * 2) / 2, night = this.act ? 1 : 0.35; this.layer(c, -2);
    this.both((a, k) => { c.globalAlpha = k; c.drawImage(under("cor/city", a, 0.24), px * 0.4 - 275, -300, 550, 220); c.globalAlpha = 1; }); c.globalCompositeOperation = "lighter"; c.globalAlpha = night; c.drawImage(tint("cor/city-glow", ["#000000", "#ffc45a"]), px * 0.4 - 275, -300, 550, 220); c.globalAlpha = 1; c.globalCompositeOperation = "source-over"; this.layer(c, -1);
    if (this.act === 1 || this.turn < 1) this.beams(c, this.act === 1 ? this.turn : this.from === 1 ? 1 - this.turn : 0);
    this.both((a, k) => { c.globalAlpha = k; c.drawImage(under("cor/bowl", a, 0.1), X, -300, 780, 340); c.globalAlpha = 1; }); if (this.crowdIn) this.crowd(c, X);
    c.globalCompositeOperation = "lighter"; c.globalAlpha = [0.16, 0.95, 0.7, 0.6][this.act] * (0.86 + 0.14 * this.beat); c.drawImage(tint("cor/bowl-glow", ["#000000", this.act === 2 ? "#ff5a3a" : "#ffb850"]), X, -300, 780, 340); c.globalAlpha = 1; c.globalCompositeOperation = "source-over";
    this.layer(c, 0); this.gate(c, px); if (!this.plain) this.frames_(c, px); if (this.statues && has("cor/statue")) this.marble(c, px); this.fires(c, px); this.fins(c); if (st.cage > 0.05) this.strings(c);
  }
  /** Thousands of people. Each block of seats picks its own moment to jump, and now and then a wave goes round. */
  private crowd(c: Ctx, X: number) {
    const { t, act: a } = this, C = [0, 1, 2].map((i) => under(`cor/crowd${i}`, a, 0.08)), L = max(0, floor((-this.vw / 2 - X) / 13)), R = min(60, Math.ceil((this.vw / 2 - X) / 13)), w = (t - this.waveAt) / 2.6, m = this.mood, bands = [100, 188, 262, 330, 404, 480, 560];
    for (let i = L; i < R; i++) { const wave = pulse(w * 1.3 - 0.15, i / 60, 0.07); for (let j = 0; j < 6; j++) { const tick = floor(t * (3.2 + 2.6 * m) + rand(i * 7 + j * 31) * 9), q = rand(tick * 1.7 + i * 13.1 + j * 5.7), up = max(wave, 0) + (q < m * 0.95 ? 0.8 : q < 0.12 + m ? 0.4 : 0), I = C[up > 0.6 ? 2 : up > 0.3 ? 1 : 0], hop = up > 0.6 ? round(abs(sin(t * 9 + i * 1.7 + j)) * 2.4) / 2 : 0, y = bands[j], h = bands[j + 1] - y; c.drawImage(I, i * 26, y, 26, h, X + i * 13, y / 2 - 300 - hop, 13, h / 2); } }
    // camera flashes and lanterns in the dark
    if (a) { c.globalCompositeOperation = "lighter"; for (let i = 0; i < 26; i++) { const k = (t * 0.7 + rand(i * 5)) % 1; if (rand(i + floor(t * 0.7 + rand(i * 5)) * 3) > 0.25 + m) continue; const x = X + 780 * rand(i * 3 + floor(t * 0.7 + rand(i * 5))), y = -20 - 130 * rand(i * 9 + 2) - abs(x) * 0.18; if (abs(x) > 100) glow(c, x, y, 7 * (1 - k), "#fff4d8", 0.8 * (1 - k)); } c.globalCompositeOperation = "source-over"; }
  }
  private beams(c: Ctx, a: number) { if (a <= 0) return; c.save(); c.globalCompositeOperation = "lighter"; for (const [x, s, w] of [[-250, 0.31, 0.5], [250, 0.27, -0.5], [-120, 0.41, 0.35], [120, 0.36, -0.35]] as const) { const an = w * 0.6 + sin(this.t * s + x) * 0.42, L = 420; const g = c.createLinearGradient(x, -120, x + sin(an) * L, -120 - cos(an) * L); g.addColorStop(0, "#ffe9b0"); g.addColorStop(1, "#ffe9b000"); c.fillStyle = g; c.globalAlpha = 0.13 * a; c.beginPath(); c.moveTo(x - 3, -120); c.lineTo(x + sin(an - 0.07) * L, -120 - cos(an - 0.07) * L); c.lineTo(x + sin(an + 0.07) * L, -120 - cos(an + 0.07) * L); c.lineTo(x + 3, -120); c.fill(); } c.restore(); }
  /** Fire bowls along the wall, and long flags between the arches. */
  private fires(c: Ctx, px: number) {
    const { t } = this; if (has("cor/banner")) for (const k of [-1, 1]) for (const [x, y, s] of [[168, -150, 0.8], [252, -176, 0.95], [342, -212, 1.12]] as const) { if (x - 40 > this.vw / 2) continue; const I = under("cor/banner", this.act, 0.05), w = 26 * s; for (let j = 0; j < 25; j++) { const q = j / 25, dx = sin(t * 2.2 + q * 4 + x) * 3.4 * q * (1 + this.st.wind); c.drawImage(I, 0, j * 10, 84, 10, k * x + px - w / 2 + dx, y + q * 77 * s, w, 3.25 * s); } }
    if (!has("cor/brazier")) return; const F = [H.fire, H.fire, H.red, H.fire][this.act]; for (const k of [-1, 1]) for (const [x, y, s] of /* on the strip of sand between the wall and the water, which starts at y 27.5, 37.5 and 52 here */ [[105, 24.5, 0.42], [212, 30, 0.54], [320, 41, 0.72]] as const) { if (x - 30 > this.vw / 2) continue; const X = k * x + px, I = under("cor/brazier", this.act); c.fillStyle = "#1a06108c"; c.beginPath(); c.ellipse(X, y - 1, 29 * s, 5.5 * s, 0, 0, TAU); c.fill(); flame(c, X, y - 62 * s, 14 * s, (34 + 26 * this.mood) * s, t, floor(x + k), F, 0.95); c.drawImage(I, X - 30 * s, y - 100 * s, 60 * s, 100 * s); c.globalCompositeOperation = "lighter"; glow(c, X, y - 74 * s, 40 * s, F.mid, 0.5 * (this.act ? 1 : 0.4)); c.globalCompositeOperation = "source-over"; }
  }
  private gate(c: Ctx, px: number) {
    const { st, t } = this, x = px - 105, y = -230, q = 1 - st.gate; c.drawImage(under("cor/tunnel", this.act, 0.25), px - 31, -66, 62, 82); // what waits inside
    { c.save(); c.beginPath(); c.rect(px - 31, -66, 62, 82); c.clip(); c.globalCompositeOperation = "lighter"; for (const [i, d, r] of [[0, 17.5, 13], [1, 10.8, 8], [2, 7.2, 5]] as const) for (const k of [-1, 1]) glow(c, px + k * d, -25 + i * 5.4, r * 0.86 * (0.92 + 0.16 * sin(t * (11 + i * 3) + k * 2 + sin(t * 7 + i))), "#ff9a3c", (this.act ? 0.62 : 0.34) + 0.12 * sin(t * 9 + i * 2 + k)); glow(c, px, -14, 15 + sin(t * 1.4), "#ffe2a0", 0.18); c.restore(); }
    if (q > 0.02) { c.save(); c.beginPath(); c.rect(px - 31, -66, 62, 82); c.clip(); c.globalCompositeOperation = "lighter"; glow(c, px, 10, 60 * q, "#ffcf7a", 0.9 * q ** 5, 70); c.restore(); }
    if (this.searching) { c.save(); const e = 0.6 + 0.4 * sin(t * 2.6), blink = (t * 0.5) % 1 < 0.05; c.globalCompositeOperation = "lighter"; if (!blink) for (const k of [-6, 6]) glow(c, px + k, -22 + sin(t * 1.3) * 1.5, 7, "#ff4a3a", e); glow(c, px, -20, 38, "#ff3a2a", 0.18 * e); c.restore(); }
    c.save(); c.beginPath(); c.rect(px - 31, -66, 62, 82); c.clip(); c.drawImage(under("cor/portcullis", this.act), px - 31, -69 - q * 78, 62, 85); c.restore();
    this.both((a, k) => { c.globalAlpha = k; c.drawImage(under("cor/gate", a), x, y, 210, 255); c.globalAlpha = 1; }); for (const k of [-1, 1]) { c.globalCompositeOperation = "source-over"; flame(c, px + k * 38.5, -203, 7.5, 17 + 9 * this.mood, t, 31 + k, H.fire, 0.95); c.globalCompositeOperation = "lighter"; glow(c, px + k * 38.5, -210, 18, "#ffa040", this.act ? 0.5 : 0.25); } // the two urns on the roof of the royal box
    c.globalCompositeOperation = "lighter"; c.globalAlpha = (this.act ? 0.9 : 0.4) * (0.93 + 0.07 * sin(t * 7 + sin(t * 3.1))); c.drawImage(tint("cor/gate-glow", ["#000000", "#ffb850"]), x, y, 210, 255); c.globalAlpha = 1; c.globalCompositeOperation = "source-over";
  }
  /** Gold frames over the stands, with whoever leads alive inside them. */
  private frames_(c: Ctx, px: number) {
    if (!has("cor/screen") || this.vw < 330 || this.tunnelled) return; this.faces.forEach((f, i) => { const k = i ? 1 : -1, x = k * min(212, max(112, this.vw / 2 - this.side / this.s - 62)) + px, y = -196 + sin(this.t * 1.1 + i * 2) * 2.5, S = 0.86; c.save(); c.translate(round(x * 2) / 2, y); c.scale(S, S); path(c, [[-40, -60], [-46, -260]], "#2a1a18", 2); path(c, [[40, -60], [46, -260]], "#2a1a18", 2); c.beginPath(); c.rect(-41, -33, 82, 73); c.clip(); const g = c.createLinearGradient(0, -33, 0, 40); g.addColorStop(0, i ? "#1c3c70" : "#7a1a24"); g.addColorStop(1, i ? "#0a1430" : "#2a0612"); c.fillStyle = g; c.fillRect(-41, -33, 82, 73); c.globalCompositeOperation = "lighter"; for (let j = 0; j < 12; j++) { const a = (j / 12) * TAU + this.t * 0.25; c.fillStyle = i ? "#4a8ae0" : "#ffb03a"; c.globalAlpha = 0.16; c.beginPath(); c.moveTo(0, 6); c.lineTo(cos(a) * 90, 6 + sin(a) * 90); c.lineTo(cos(a + 0.24) * 90, 6 + sin(a + 0.24) * 90); c.fill(); } c.globalAlpha = 1; c.globalCompositeOperation = "source-over"; const fw = f.img.width / f.frames, h = 100, w = (fw * h) / f.img.height, F = f.frames > 1 ? floor(this.t * 11) % f.frames : 0; c.drawImage(f.img, F * fw, 0, fw, f.img.height, -w / 2, -28 + sin(this.t * 3 + i) * 0.8, w, h); c.globalAlpha = 0.1; c.fillStyle = "#fff"; const s = ((this.t * 0.22 + i * 0.4) % 1) * 200 - 100; c.beginPath(); c.moveTo(s, -33); c.lineTo(s + 18, -33); c.lineTo(s - 12, 40); c.lineTo(s - 30, 40); c.fill(); c.restore(); c.save(); c.translate(round(x * 2) / 2, y); c.scale(S, S); c.drawImage(under("cor/screen", this.act === 0 ? 0 : 3), -65, -65, 130, 125); c.font = '700 11px "Pixelify Sans", monospace'; c.textAlign = "center"; c.lineJoin = "round"; const say = `#${i + 1} ${f.name}`; c.strokeStyle = "#14060a"; c.lineWidth = 4; c.strokeText(say, 0, 56, 124); c.fillStyle = i ? "#dbe8ff" : "#ffe48a"; c.fillText(say, 0, 56, 124); c.restore(); });
  }
  /** Marble gladiators on both sides of the gate. A champion turns them to gold. */
  private marble(c: Ctx, px: number) { const g = this.st.gold; for (const k of [-1, 1]) { const w = 72, h = 125, x = k * min(150, max(118, this.vw / 2 - 46)) + px * 1.2; c.save(); c.translate(x, 26); c.fillStyle = "#0004"; c.beginPath(); c.ellipse(0, -2, 34, 7, 0, 0, TAU); c.fill(); c.scale(-k, 1); c.drawImage(under("cor/statue", this.act, 0.08), -w / 2, -h, w, h); if (g > 0) { const H_ = h * g; c.drawImage(tint("cor/statue", GOLD), 0, 520 * (1 - g), 300, 520 * g, -w / 2, -H_, w, H_); c.globalCompositeOperation = "lighter"; glow(c, 0, -h * g, 30, "#ffd35c", 0.8 * pulse(g, 0.5, 0.5), 8); } c.restore(); } }
  /** Whether a spot on the ground is water. The same ditch the sky's shader paints, a little in from both banks. */
  private wet(x: number, y: number) { const d = 6812 / y, R = Math.hypot((x * d) / 262, d - 122); return y > 1 && R > 101 && R < 167; }
  /** Something with a fin goes round and round in the ditch. It dives wherever there isn't water behind all of it, so it never shows over the ring or the banks. */
  private fins(c: Ctx) {
    if (!has("cor/fin")) return; const I = under("cor/fin", this.act), wide = max(1, this.vw / 776);
    // The water is painted by the page's width, not with the rest of the scenery, so the widening is taken back here.
    c.save(); c.translate(0, 16); c.scale(1 / wide, 1 / wide); c.translate(0, -16);
    for (let i = 0; i < 4; i++) {
      const turn = i % 2 ? 1 : -1, a = this.t * (0.16 + 0.03 * i) * turn + i * 1.7, R = 133 - 20 * cos(a) + 4 * sin(this.t * 0.7 + i), d = 122 + cos(a) * R; if (d < 40) continue;
      const y = 6812 / d, x = (sin(a) * R * 262) / d, q = 262 / d, dir = cos(a) * turn > 0 ? 1 : -1, w = 11 * q, h = 7.5 * q; if (abs(x) > this.vw / 2 + 30) continue;
      // How much of it can be out of the water here, and a slow bob of its own.
      let fit = 1; for (; fit > 0; fit -= 0.05) { const H = h * fit; if (this.wet(x, y - H) && this.wet(x - w / 2, y - H * 0.3) && this.wet(x + w / 2, y - H * 0.3) && this.wet(x - dir * w * 1.5, y) && this.wet(x + dir * w * 0.5, y)) break; }
      const k = max(0, min(1, (fit - 0.3) / 0.45)) * (0.86 + 0.14 * sin(this.t * 2 + i)), up = h * min(fit, k); if (up < 1) continue;
      c.save(); c.beginPath(); c.rect(x - w, y - h * 1.2, w * 2, h * 1.2); c.clip(); c.translate(x, y + h - up); c.scale(-dir, 1); c.drawImage(I, 0, 0, 110, 80, -w / 2, -h, w, h); c.restore();
      c.globalAlpha = 0.5 * k; path(c, [[x - dir * w * 0.4, y], [x - dir * w * 1.5, y + 0.8]], "#e8fbff", 0.8); c.globalAlpha = 1;
    }
    c.restore();
  }
  /** The nearest strings of the cage, cutting into the sand. */
  private strings(c: Ctx) { const { t, st } = this; c.save(); c.globalCompositeOperation = "lighter"; for (let i = 0; i < 14; i++) { const k = i < 7 ? -1 : 1, n = i % 7, x = k * (118 + n * 42), y = 22 + n * 5, q = clip(st.cage * 1.6 - n * 0.08); if (q <= 0) continue; const sh = 0.35 + 0.5 * pulse((t * 0.5 + rand(i)) % 1, 0.5, 0.5), X0 = x * 0.18, Y0 = -440, Yb = mix(Y0, y, q), Xb = mix(X0, x, q); c.globalAlpha = 0.5; path(c, [[X0, Y0], [Xb, Yb]], "#ff8a9a", 1.8); c.globalAlpha = sh; path(c, [[X0, Y0], [Xb, Yb]], "#ffffff", 0.8); if (q >= 1) { glow(c, x, y, 10, "#ff6a7a", 0.5); if (random() < 0.02) this.motes.burst(x, y, 4, 60, H.white, { g: 200 }); } } c.restore(); }
  private spot(c: Ctx, x: number, y: number, a: number) { c.save(); c.globalCompositeOperation = "lighter"; const T = -this.hz - 20, g = c.createLinearGradient(0, T, 0, y); g.addColorStop(0, "#fff2c800"); g.addColorStop(1, "#fff2c8"); c.fillStyle = g; c.globalAlpha = 0.24 * a; c.beginPath(); c.moveTo(x - 8, T); c.lineTo(x + 8, T); c.lineTo(x + 48, y); c.lineTo(x - 48, y); c.fill(); c.globalAlpha = 0.36 * a; c.fillStyle = "#ffe9b0"; c.beginPath(); c.ellipse(x, y, 48, 13, 0, 0, TAU); c.fill(); c.restore(); }

  // ---------- the walk in ----------
  /** Down in the tunnel, looking out through the bars. */
  private tunnel(c: Ctx) {
    const { st } = this, k = st.tunnel, z = 1 + (1 - k) * 5.5, W = min(this.vw * 0.36, 130) * z, cy = -40, top = cy - 105 * z, bot = 84 + (1 - k) * 340, V = this.vh * 3; const hole = () => { c.moveTo(-W, bot); c.lineTo(-W, top + W); c.arc(0, top + W, W, PI, TAU); c.lineTo(W, bot); c.closePath(); };
    c.save(); c.beginPath(); hole(); c.clip(); if (st.bars < 1) { c.translate(0, -st.bars * (bot - top + 40)); for (let i = -4; i <= 4; i++) { const x = (i * W) / 4.4; c.fillStyle = "#08060c"; c.fillRect(x - 6 * z, top - 40, 12 * z, bot - top + 46); c.fillStyle = "#4a4454"; c.fillRect(x - 4.5 * z, top - 40, 3 * z, bot - top + 40); c.fillStyle = "#08060c"; c.beginPath(); c.moveTo(x - 6 * z, bot + 5); c.lineTo(x, bot + 22 * z); c.lineTo(x + 6 * z, bot + 5); c.fill(); } for (let j = 0; j < 7; j++) { const y = top + 20 + (j * (bot - top)) / 6.4; c.fillStyle = "#08060c"; c.fillRect(-W, y - 5 * z, W * 2, 10 * z); c.fillStyle = "#5a5464"; c.fillRect(-W, y - 4 * z, W * 2, 2.6 * z); } } c.restore();
    c.save(); c.globalAlpha = clip(k * 6); c.fillStyle = "#07050b"; c.beginPath(); c.rect(-this.vw, -V, this.vw * 2, V * 2); hole(); c.fill("evenodd"); c.save(); c.clip("evenodd"); const bw = 46 * z, bh = 21 * z; for (let j = -14; j < 9; j++) for (let i = -9; i < 9; i++) { const X = (i + (j & 1 ? 0.5 : 0)) * bw, Y = cy + j * bh, d = Math.hypot(X + bw / 2, (Y + bh / 2 - cy) * 0.9) / W, n = rand(i * 7 + j * 13), a = clip(1.75 - d * 0.62) * (0.5 + 0.5 * n); if (a <= 0.02) continue; c.globalAlpha = a * 0.62 * k; c.fillStyle = n > 0.6 ? "#4a3436" : "#38282e"; c.fillRect(X + z, Y + z, bw - 2 * z, bh - 2 * z); c.globalAlpha = a * 0.5 * k; c.fillStyle = "#8a6450"; c.fillRect(X + z, Y + z, bw - 2 * z, z); } c.globalAlpha = 1; for (const m of [-1, 1]) { const X = m * W * 1.62, Y = cy + 6; c.fillStyle = "#1a1016"; c.fillRect(X - 3 * z, Y, 6 * z, 40 * z); flame(c, X, Y + 6 * z, 13 * z, 46 * z, this.t, m + 2, H.fire, 1); c.globalCompositeOperation = "lighter"; glow(c, X, Y - 14 * z, 90 * z, "#ff8a2c", 0.5); c.globalCompositeOperation = "source-over"; } c.restore(); c.beginPath(); for (let i = 0; i <= 16; i++) { const a0 = PI + (i / 16) * PI, r = W * 1.16; c.moveTo(cos(a0) * W, top + W + sin(a0) * W); c.lineTo(cos(a0) * r, top + W + sin(a0) * r); } for (let y = top + W; y < bot; y += 34 * z) for (const m of [-1, 1]) { c.moveTo(m * W, y); c.lineTo(m * W * 1.16, y); } c.strokeStyle = "#241a22"; c.lineWidth = 3 * z; c.stroke(); c.beginPath(); hole(); c.strokeStyle = "#8a6444"; c.lineWidth = 3.4 * z; c.stroke(); c.strokeStyle = "#ffd89a"; c.lineWidth = 1 * z; c.stroke(); c.restore();
  }
  /** The bars go up, the noise comes in, and you step out. Returns how long it lasts. */
  /** A finalist drops out of the dark into one beam of light, and the stands go mad. */
  chosen() {
    const a = this.you, y = 66; if (!a) return; if (this.calmMotion) { a.alpha = 1; this.st.spot = 0.9; return; } this.tween(this.st, { spot: 1 }, 0.35, "out"); a.alpha = 1; Object.assign(a, { lift: 330, sy: 1.25, sx: 0.85 }); this.tween(a, { lift: 0 }, 0.45, "in");
    this.later(0.45, () => { Object.assign(a, { sy: 0.7, sx: 1.3 }); this.tween(a, { sy: 1, sx: 1 }, 0.5, "back"); this.shake(13); this.hitstop(0.07); this.impact(0, y - 20, "#ffd35c"); this.blast(0, y, H.gold, 60, true); this.shock(0, y, 360, 16, 0.9); this.motes.rubble(0, y, 14, 170, ["#e8c89a", "#b08860", "#6c4a38"]); this.cheer(1, 9); });
    for (let i = 0; i < 7; i++) this.later(1.1 + i * 0.3, () => this.firework((i % 2 ? 1 : -1) * (40 + 22 * i) * min(1, this.vw / 420), -min(this.hz - 60, 220) + (i % 3) * 26, i % 2 ? H.gold : H.red, 60));
  }
  entrance(name: string, sfx: (n: string, delay?: number) => void) {
    const { st } = this, a = this.you; Object.assign(st, { tunnel: 1, bars: 0, dark: 0.25 }); this.rest = 0.1; this.mood = 0.1; if (a) { a.alpha = 0; }
    Object.assign(this.cam, { z: 1.12, y: 10 }); this.tween(this.cam, { z: 1, y: 0 }, 3.4, "io"); sfx("steps"); sfx("chain", 0.9);
    this.later(1.0, () => { this.tween(st, { bars: 0.42 }, 0.7, "out"); this.shake(3); }); this.later(1.9, () => { this.tween(st, { bars: 1, dark: 0 }, 0.8, "in"); this.shake(5); });
    this.later(2.7, () => { this.shake(9); sfx("roar"); this.mood = 1; this.rest = 1; this.waveAt = this.t; this.tween(st, { tunnel: 0 }, 1.0, "in"); this.flash(this.act ? "#ffb060" : "#fff2d0", 0.55, 0.9); this.lens(0, -30, 0.03, 0.22); });
    this.later(3.6, () => { if (!a) return; a.alpha = 1; Object.assign(a, { lift: 330, sy: 1.25, sx: 0.85 }); this.tween(a, { lift: 0 }, 0.42, "in"); });
    this.later(4.02, () => { if (a) { Object.assign(a, { sy: 0.7, sx: 1.3 }); this.tween(a, { sy: 1, sx: 1 }, 0.5, "back"); } const y = 66; sfx("land"); this.shake(15); this.hitstop(0.08); this.impact(0, y - 20, "#ffd35c"); this.blast(0, y, H.gold, 70, true); this.shock(0, y, 420, 18, 0.9); this.motes.rubble(0, y, 16, 190, ["#e8c89a", "#b08860", "#6c4a38"]); });
    this.later(4.75, () => { if (a) this.cutIn(a, name, "#b0182a", 1.5); sfx("sting"); });
    for (let i = 0; i < 9; i++) this.later(6.1 + i * 0.22, () => this.firework((i - 4) * min(46, this.vw / 11), -min(this.hz - 60, 230) + (i % 3) * 26, undefined, 66)); this.later(6.1, () => { sfx("title"); this.blessing(H.gold); });
    this.later(9.5, () => { this.rest = 0.18; }); return 9.3;
  }

  // ---------- the closing ceremony ----------
  private pillar(c: Ctx, p: Pillar) {
    if (p.up <= 0) return; const w = p.place === 1 ? 62 : 52, h = p.h * p.up, y = p.y - h, G = p.place === 1 ? ["#fff0b0", "#e0a030", "#8a4a10"] : p.place === 2 ? ["#f4f8ff", "#a8b4cc", "#4c566e"] : ["#ffd0a0", "#c07840", "#5c2c18"]; c.save(); c.beginPath(); c.rect(p.x - w, y - 260, w * 2, h + 262); c.clip(); c.fillStyle = "#120a12"; c.fillRect(p.x - w / 2 - 5, y - 1, w + 10, h + 6); const g = c.createLinearGradient(p.x - w / 2, 0, p.x + w / 2, 0); g.addColorStop(0, "#e8d4b8"); g.addColorStop(0.45, "#b89a80"); g.addColorStop(1, "#5a4048"); c.fillStyle = g; c.fillRect(p.x - w / 2, y + 8, w, h); for (let i = 0; i < 5; i++) { c.fillStyle = "#3a262c55"; c.fillRect(p.x - w / 2 + 5 + (i * (w - 8)) / 5, y + 14, 2.5, h); c.fillStyle = "#fff4"; c.fillRect(p.x - w / 2 + 8 + (i * (w - 8)) / 5, y + 14, 1, h); } c.fillStyle = G[2]; c.fillRect(p.x - w / 2 - 4, y, w + 8, 11); c.fillStyle = G[1]; c.fillRect(p.x - w / 2 - 4, y, w + 8, 7); c.fillStyle = G[0]; c.fillRect(p.x - w / 2 - 4, y, w + 8, 2); c.fillStyle = "#1a0c12"; c.fillRect(p.x - 12, y + 18, 24, 24); c.fillStyle = G[1]; c.fillRect(p.x - 11, y + 19, 22, 22); c.font = '700 20px "Pixelify Sans", monospace'; c.textAlign = "center"; c.fillStyle = "#1a0c12"; c.fillText(String(p.place), p.x, y + 37); c.restore();
    p.a.x = p.a.hx = p.x; p.a.y = p.a.hy = y + 1; if (p.a.alpha > 0) { if (p.place === 1) { c.save(); c.globalCompositeOperation = "lighter"; glow(c, p.x, y - 40, 74, "#ffd35c", 0.55 + 0.2 * this.beat); for (let i = 0; i < 10; i++) { const a = (i / 10) * TAU + this.t * 0.3; c.fillStyle = "#ffd35c"; c.globalAlpha = 0.12; c.beginPath(); c.moveTo(p.x, y - 36); c.lineTo(p.x + cos(a) * 120, y - 36 + sin(a) * 120); c.lineTo(p.x + cos(a + 0.2) * 120, y - 36 + sin(a + 0.2) * 120); c.fill(); } c.restore(); } this.drawYou(c, p.a); }
  }
  async ceremony(L: readonly Star[], sfx: (n: string, delay?: number) => void, say: (place: number) => void) {
    const { st } = this, acts = await Promise.all(L.slice(0, 3).map((l, i) => this.actor(l.id, l.name, ["#ffd35c", "#dbe8ff", "#ffb070"][i]))); this.you = null; const gap = min(84, this.vw / 3.5), P = L.slice(0, 3).map((l, i): Pillar => ({ a: { ...acts[i], alpha: 0 }, x: [0, -gap, gap][i], y: 78, h: [88, 62, 48][i], up: 0, place: i + 1, name: l.name, wins: l.wins ?? 0 })); this.faces = []; /* the frames would give it away */ this.pillars = [...P].reverse(); this.statues = true;
    this.tween(st, { dark: 0.62 }, 1.2); this.rest = 0.12; let at = 1.4; const rise = (i: number) => { const p = P[i]; if (!p) return; const first = i === 0; this.later(at, () => { sfx(first ? "heart" : "roll"); Object.assign(st, { sx: p.x, sy: p.y }); this.tween(st, { spot: 1, dark: first ? 0.82 : 0.62 }, 0.5); this.look(p.x, 10, first ? 1.24 : 1.14, 1.1); });
      const t1 = at + (first ? 2.9 : 1.5); this.later(t1, () => { sfx("rise"); this.tween(p, { up: 1 }, 0.9, "out"); this.shake(first ? 9 : 5); for (let j = 0; j < 6; j++) this.later(j * 0.14, () => { this.motes.rubble(p.x + (random() - 0.5) * 50, p.y, 5, 110, ["#e8c89a", "#b08860", "#6c4a38"]); this.play(0.8, (c, k) => dust(c, p.x + (rand(j) - 0.5) * 60, p.y + 6, 44, k, ASHEN), { z: 3, add: false }); }); });
      this.later(t1 + 0.9, () => { const y = p.y - p.h; p.a.alpha = 1; Object.assign(p.a, { lift: 260 }); this.tween(p.a, { lift: 0 }, 0.34, "in"); this.later(0.34, () => { say(p.place); sfx(first ? "champion" : "land"); sfx("roar"); this.blast(p.x, y, first ? H.gold : i === 1 ? H.white : H.fire, first ? 90 : 58); this.mood = 1; this.shake(first ? 15 : 9); this.tween(st, { dark: first ? 0 : 0.5, spot: first ? 0.6 : 1 }, 0.5); if (first) { this.impact(p.x, y - 30, "#ffd35c"); this.hitstop(0.12); this.flash("#ffe48a", 0.8, 1.2); this.tween(st, { glory: 1, gold: 1 }, 1.6); this.rest = 1; this.home(1.2); this.setAct(1); for (let j = 0; j < 26; j++) this.later(0.3 + j * 0.3, () => this.firework((random() - 0.5) * min(this.vw * 0.95, 460), -min(this.hz - 50, 150 + random() * 170), undefined, 56 + random() * 26)); for (let j = 0; j < 90; j++) this.later(random() * 5, () => this.motes.add({ x: (random() - 0.5) * this.vw, y: -this.hz, vx: (random() - 0.5) * 30, vy: 50 + random() * 50, life: 6, s: 2 + random() * 2, col: random() < 0.5 ? "#ffd35c" : PAPER[floor(random() * 6)], drag: 0, add: false })); } }); });
      at = t1 + (first ? 1.5 : 3); };
    for (const i of [2, 1, 0]) rise(i); return at + 2.4;
  }
  protected silhouettes(c: Ctx, kind: "ink" | "white") { if (this.you && !this.plain) this.drawYou(c, this.you, kind); for (const a of this.pair) if (a) this.drawYou(c, a, kind); for (const p of this.pillars) if (p.a.alpha > 0) this.drawYou(c, p.a, kind); }
  /** One more win on the board. */
  /** A win can come in before your captain has been drawn, so the party waits for them a moment. */
  won(tries = 20) { const a = this.you; if (!a && tries > 0) { this.later(0.15, () => this.won(tries - 1)); return; } this.cheer(1, 4); this.flash("#ffd35c", 0.35, 0.7); if (a) { this.tween(a, { lift: 34 }, 0.22, "out"); this.tween(a, { lift: 0 }, 0.24, "in", 0.22); this.later(0.46, () => { this.blast(0, 66, H.gold, 54, true); this.shake(7); }); } this.blessing(H.gold); for (let i = 0; i < 5; i++) this.later(0.3 + i * 0.25, () => this.firework((i - 2) * min(70, this.vw / 6), -min(this.hz - 60, 210) + (i % 2) * 30)); }
  // ---------- two captains, seen from the stands ----------
  pair: [Actor | null, Actor | null] = [null, null];
  /** Puts both of them on the sand, with room for the widest on a phone. */
  stand() { const w = max(52, min(this.vw / 2 - 44, 112)); this.pair.forEach((a, i) => { if (!a) return; a.hx = (i ? 1 : -1) * w; a.hy = 66; if (!this.tweening(a)) a.x = a.hx; }); }
  private tweening(a: Actor) { return this.tw.some((q) => q.o === (a as unknown)); }
  async fighters(L: readonly { id: string; name: string; color: string }[], sfx: (n: string, d?: number) => void = () => undefined) {
    const two = await Promise.all(L.map((l) => this.actor(l.id, l.name, l.color))); this.pair = [two[0], two[1]]; this.stand(); two.forEach((a, i) => { a.x = a.hx; if (this.calmMotion) return; a.lift = 300; a.alpha = 0; this.later(0.25 + i * 0.3, () => { a.alpha = 1; this.tween(a, { lift: 0 }, 0.36, "in"); }); this.later(0.61 + i * 0.3, () => { a.sy = 0.72; a.sx = 1.28; this.tween(a, { sy: 1, sx: 1 }, 0.4, "back"); this.blast(a.hx, 66, i ? H.red : H.blue, 38, true); this.shake(6); sfx("land"); }); });
  }
  /** One of them answers. The rarer the answer, the harder it lands. */
  strike(i: 0 | 1, tier: string, word: string, sfx: (n: string, d?: number, v?: number, r?: number) => void = () => undefined) {
    const a = this.pair[i], b = this.pair[1 - i]; if (!a || !b) return; const P = ({ common: 0.15, uncommon: 0.3, rare: 0.55, epic: 0.8, luffillion: 1 } as Record<string, number>)[tier] ?? 0.2, h = ({ common: H.white, uncommon: H.green, rare: H.blue, epic: H.violet, luffillion: H.gold } as Record<string, Hue>)[tier] ?? H.white, dir = i ? -1 : 1, seed = random() * 99;
    const land = () => {
      const [x, y] = this.mid(b); if (P > 0.5) { this.hurt(b); this.blast(x, y, h, 44 + 46 * P); } else { b.flash = 1; this.tween(b, { flash: 0 }, 0.3, "out"); this.tween(b, { x: b.hx + dir * 11, rot: dir * 0.16 }, 0.07, "out"); this.tween(b, { x: b.hx, rot: 0 }, 0.3, "io", 0.1); this.motes.burst(x, y, 16, 150, h, { g: 160 }); this.shake(3 + 6 * P); }
      this.play(0.34, (c, k) => { const R = 30 + 44 * P; c.save(); c.translate(x, y); c.rotate(dir * (-0.7 + 0.25 * sin(seed))); c.scale(1, 0.4); for (const [w, col] of [[9, h.lo], [5, h.mid], [2, h.hi]] as const) { c.globalAlpha = 1 - k; c.strokeStyle = col; c.lineWidth = w * (1 - k * 0.8) * (0.7 + P); c.beginPath(); c.arc(0, 0, R * (0.75 + 0.5 * k), -1.5 + k * 1.2, 1.1 + k * 1.2); c.stroke(); } c.restore(); }, { z: 4 }); if (word) this.pop(x, y - 34, word, h.mid, 13 + 7 * P, 1.5); this.cheer(0.4 + 0.6 * P, P > 0.7 ? 2 : 0); sfx("bang", 0, 0.35 + 0.5 * P, 1.5 - 0.6 * P); if (this.act === 2 && P > 0.5) this.thunderAt(b.x, P > 0.7);
    };
    if (P < 0.5) { const [x0, y0] = this.mid(a), [x1, y1] = this.mid(b); this.tween(a, { x: a.hx + dir * 14, rot: dir * 0.12 }, 0.08, "out"); this.tween(a, { x: a.hx, rot: 0 }, 0.3, "io", 0.14); this.play(0.22, (c, k) => { const x = mix(x0 + dir * 16, x1, k), y = mix(y0, y1, k) - sin(k * PI) * 14; for (let j = 0; j < 7; j++) { const u = max(0, k - j * 0.06); glow(c, mix(x0 + dir * 16, x1, u), mix(y0, y1, u) - sin(u * PI) * 14, (15 - j * 1.6) * (0.7 + P), j < 2 ? h.hi : h.mid, 0.85 - j * 0.1); } ring(c, x, y, 9, 13, h.hi, 2); }); this.later(0.22, land); return; }
    if (tier === "luffillion") { this.cutIn(a, "ONE IN A LUFFILLION!", "#d07a08", 1.05); sfx("sting"); this.cheer(1, 6); }
    const wait = tier === "luffillion" ? 0.95 : 0; this.later(wait, () => { a.charge = 1; this.tween(a, { charge: 0 }, 0.5); this.dash(a, [b.hx - dir * 34, 40], 0.17, 0.16); });
    this.later(wait + 0.17, () => { land(); if (P > 0.7) { this.hitstop(0.1); this.impact(...this.mid(b), h.mid); } if (tier === "luffillion") { this.thunder(b.hx, 60, H.gold); for (let j = 0; j < 6; j++) this.later(0.25 + j * 0.2, () => this.firework((j - 2.5) * min(60, this.vw / 7), -min(this.hz - 70, 190) + (j % 2) * 30, H.gold)); sfx("roar"); } });
  }
  /** Something happens to one of them that nobody threw: a bomb goes off in their hands, or both of them miss. */
  blow(i: 0 | 1, sfx: (n: string) => void = () => undefined) { const a = this.pair[i]; if (!a) return; const [x, y] = this.mid(a); this.hurt(a); this.blast(x, y + 10, H.fire, 78, true); this.shock(x, y, 300, 15, 0.7); this.cheer(0.9); sfx("bang"); }
  /** The last of them is still standing. */
  ending(win: 0 | 1 | null, sfx: (n: string, d?: number) => void = () => undefined) {
    sfx("bell"); if (win === null) { this.cheer(0.8, 4); return; } const a = this.pair[win], b = this.pair[1 - win], d = win ? -1 : 1; if (!a || !b) return; if (this.calmMotion) { this.tween(b, { alpha: 0.35 }, 0.3); this.st.sx = a.hx; this.st.spot = 0.9; return; }
    this.slow = 0.35; this.later(0.25, () => { this.slow = 1; }); this.impact(...this.mid(b), "#ffd35c"); this.blast(...this.mid(b), H.gold, 96); this.shake(16); this.tween(b, { x: b.hx + d * 34, lift: 46, rot: d * 1.1 }, 0.3, "out"); this.tween(b, { lift: -6, rot: d * 1.52 }, 0.3, "in", 0.3); this.later(0.62, () => { this.motes.rubble(b.x, 66, 10, 120, ["#e8c89a", "#b08860", "#6c4a38"]); this.shake(6); });
    this.later(1, () => { Object.assign(this.st, { sx: a.hx, sy: 66 }); this.tween(this.st, { spot: 1, dark: 0.3 }, 0.5); sfx("win"); sfx("roar", 0.1); this.cheer(1, 9); for (let j = 0; j < 3; j++) { this.tween(a, { lift: 30 }, 0.2, "out", j * 0.52); this.tween(a, { lift: 0 }, 0.2, "in", j * 0.52 + 0.2); } for (let j = 0; j < 9; j++) this.later(0.2 + j * 0.28, () => this.firework((random() - 0.5) * min(this.vw * 0.8, 380), -min(this.hz - 60, 200) + random() * 50)); });
  }
  /** Something lands in the fight that the arena is watching. */
  hit(side: number, big = false) { this.cheer(big ? 1 : 0.75); if (this.act === 2) { this.thunderAt(side * 90, big); } }
  private thunderAt(x: number, big: boolean) { this.struck(x, big ? 0.8 : 0.4); this.play(0.3, (c, k) => { c.globalAlpha = 1 - k; bolt(c, x * 0.3, -this.hz, x, -60, floor(this.t * 20), H.red, big ? 1.6 : 0.8, 2); ring(c, x, 20, 40 * k, 8 * k, "#ff8a9a", 2 * (1 - k)); }, { z: 0 }); }
}
void flat;
