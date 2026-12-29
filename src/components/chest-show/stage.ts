/**
 * The little theatre every chest opens in: one low-resolution canvas, scaled up by whole pixels so that the
 * scenery, the light and the chest all share the game's pixel size. Every picture is worked out from the time
 * alone, so a scene can wait for the server, be skipped, or be drawn at any moment without keeping a history.
 */
export const clamp = (v: number, a = 0, b = 1) => Math.max(a, Math.min(b, v));
export const lerp = (a: number, b: number, k: number) => a + (b - a) * k;
export const seg = (t: number, a: number, b: number) => clamp((t - a) / (b - a));
export const outC = (k: number) => 1 - (1 - k) ** 3;
export const inC = (k: number) => k * k * k;
export const io = (k: number) => (k < 0.5 ? 4 * k * k * k : 1 - (-2 * k + 2) ** 3 / 2);
export const outBack = (k: number) => 1 + 2.7 * (k - 1) ** 3 + 1.7 * (k - 1) ** 2;
export const bounce = (k: number) => { const n = 7.5625, d = 2.75; return k < 1 / d ? n * k * k : k < 2 / d ? n * (k -= 1.5 / d) * k + 0.75 : k < 2.5 / d ? n * (k -= 2.25 / d) * k + 0.9375 : n * (k -= 2.625 / d) * k + 0.984375; };
/** Up and back down again. */
export const hump = (k: number) => Math.sin(clamp(k) * Math.PI);
export const rnd = (i: number, k = 0) => { const v = Math.sin(i * 127.1 + k * 311.7 + 7.3) * 43758.5453; return v - Math.floor(v); };
export const TAU = Math.PI * 2;
type C = CanvasRenderingContext2D;
export type P = readonly [number, number];
export type RGB = [number, number, number];
export const rgb = (h: string): RGB => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
const B4 = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map((v) => (v + 0.5) / 16);
export const bayer = (x: number, y: number) => B4[(y & 3) * 4 + (x & 3)];
/** Smooth value noise, 0 to 1. */
export const noise = (x: number, y: number, s = 0) => { const X = Math.floor(x), Y = Math.floor(y), a = x - X, b = y - Y, f = (i: number, j: number) => rnd(X + i + (Y + j) * 57, s), u = a * a * (3 - 2 * a), v = b * b * (3 - 2 * b); return lerp(lerp(f(0, 0), f(1, 0), u), lerp(f(0, 1), f(1, 1), u), v); };

const PROPS = { sword: [0, 24, 97, 12, 40], coin0: [25, 13, 13, 6, 6], coin1: [39, 10, 13, 5, 6], coin2: [50, 4, 12, 2, 6], coin3: [55, 10, 13, 5, 6], dragon: [66, 135, 59, 54, 40], jaw: [202, 84, 37, 11, -3], feather: [287, 27, 14, 14, 6], leaf: [315, 21, 13, 11, 7], flower: [337, 16, 16, 8, 8], fish: [354, 22, 14, 13, 8] } as const;
export type Prop = keyof typeof PROPS;
const LAYER = { back: 0, inside: 1, body: 2, bodyGlow: 3, lid: 4, lidGlow: 5, lock: 6, mid: 7 } as const;

export interface ChestPose {
  x?: number; y?: number; r?: number; a?: number;
  /** Squash: 1 is normal, below 1 is flattened onto the floor. */
  sq?: number;
  /** 0 shut, 1 wide open. */
  open?: number; mouth?: string; light?: string;
  lid?: { x?: number; y?: number; r?: number; a?: number };
  lock?: { x?: number; y?: number; r?: number; a?: number } | null;
  /** How far the wings, vines or tentacles behind it are turned and pushed out. */
  wing?: number; out?: number; backA?: number;
  shine?: number; halo?: number;
}

const make = (w: number, h: number) => { const c = document.createElement("canvas"); c.width = Math.max(1, Math.round(w)); c.height = Math.max(1, Math.round(h)); return c; };

export class Stage {
  g: C; W = 0; H = 0; cx = 0; gy = 0; now = 0;
  /** The colour of what is inside, once the server has said. */
  col = "#ffffff"; rank = 0;
  /** More pictures, for a scene that has some of its own. */
  extra: HTMLImageElement | null = null;
  private cache = new Map<string, HTMLCanvasElement>();
  constructor(readonly canvas: HTMLCanvasElement, readonly strip: HTMLImageElement, readonly props: HTMLImageElement) { this.g = canvas.getContext("2d")!; }
  size(vw: number, vh: number) {
    const s = Math.max(1, Math.floor(Math.min(vw / 185, vh / 235))), W = Math.ceil(vw / s), H = Math.ceil(vh / s);
    if (W === this.W && H === this.H) return;
    this.W = this.canvas.width = W; this.H = this.canvas.height = H; this.canvas.style.width = `${W * s}px`; this.canvas.style.height = `${H * s}px`;
    this.cx = Math.round(W / 2); this.gy = Math.round(H * 0.66); this.g.imageSmoothingEnabled = false; this.cache.clear();
  }
  /** Something painted once and kept. */
  keep(key: string, w: number, h: number, paint: (g: C, w: number, h: number) => void) {
    let c = this.cache.get(key); if (!c) { if (this.cache.size > 700) this.cache.clear(); c = make(w, h); const g = c.getContext("2d")!; g.imageSmoothingEnabled = false; paint(g, c.width, c.height); this.cache.set(key, c); } return c;
  }
  /** A picture made pixel by pixel. */
  dots(key: string, w: number, h: number, f: (x: number, y: number) => readonly [number, number, number, number?] | null) {
    return this.keep(key, w, h, (g, W, H) => { const d = g.createImageData(W, H); for (let y = 0, i = 0; y < H; y++) for (let x = 0; x < W; x++, i += 4) { const c = f(x, y); if (c) { d.data[i] = c[0]; d.data[i + 1] = c[1]; d.data[i + 2] = c[2]; d.data[i + 3] = c[3] ?? 255; } } g.putImageData(d, 0, 0); });
  }
  /** A backdrop: f gives 0 to 1 and the ramp turns it into dithered colour. Null leaves a hole. */
  paint(key: string, ramp: string[], f: (x: number, y: number) => number | null, w = this.W + 16, h = this.H + 16) {
    const R = ramp.map(rgb), n = R.length - 1; return this.dots(key, w, h, (x, y) => { const v = f(x, y); return v === null ? null : R[clamp(Math.floor(clamp(v) * n + bayer(x, y)), 0, n)]; });
  }
  put(c: CanvasImageSource, x: number, y: number, a = 1) { const g = this.g; if (a <= 0) return; g.globalAlpha = a; g.drawImage(c, Math.round(x), Math.round(y)); g.globalAlpha = 1; }
  rect(x: number, y: number, w: number, h: number, c: string, a = 1) { const g = this.g; if (a <= 0) return; g.globalAlpha = a; g.fillStyle = c; g.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h)); g.globalAlpha = 1; }
  fill(c: string, a: number) { if (a > 0) this.rect(-40, -40, this.W + 80, this.H + 80, c, clamp(Math.round(a * 8) / 8)); }
  /** A flash of light: it brightens what is there instead of painting over it. */
  flash(c: string, a: number) { if (a > 0.02) this.add(() => this.rect(-40, -40, this.W + 80, this.H + 80, c, clamp(Math.ceil(a * 10) / 10))); }
  add(f: () => void) { const g = this.g; g.globalCompositeOperation = "lighter"; f(); g.globalCompositeOperation = "source-over"; }
  disc(x: number, y: number, r: number, c: string, a = 1) {
    if (r < 0.5) return; const q = Math.round(r * 2) / 2, n = Math.ceil(q) * 2 + 1, m = (n - 1) / 2;
    this.put(this.keep(`d${q}${c}`, n, n, (g) => { g.fillStyle = c; for (let j = 0; j < n; j++) { const w = Math.floor(Math.sqrt(Math.max(0, q * q - (j - m) ** 2))); if (Math.abs(j - m) <= q) g.fillRect(m - w, j, w * 2 + 1, 1); } }), Math.round(x) - m, Math.round(y) - m, a);
  }
  /** Banded, dithered light. */
  glow(x: number, y: number, r: number, c: string, a = 1, flat = 1) {
    const q = Math.max(6, Math.round(r / 10) * 10); if (r < 4 || a <= 0) return; const [R, G, B] = rgb(c), h = Math.max(3, Math.round(q * flat));
    const s = this.dots(`g${q}${c}${flat}`, q * 2, h * 2, (i, j) => { const d = 1 - Math.hypot((i - q + 0.5) / q, (j - h + 0.5) / h); if (d <= 0) return null; const v = Math.floor(d * 7 + bayer(i, j)) / 7; return v ? [R, G, B, 235 * v ** 1.7] : null; });
    this.add(() => this.put(s, x - q, y - h, clamp(a)));
  }
  /** A pillar of light standing on (x, y). */
  beam(x: number, y: number, w0: number, w1: number, h: number, c: string, a = 1) {
    const W = Math.max(4, Math.round(Math.max(w0, w1) / 6) * 6), H = Math.max(8, Math.round(h / 16) * 16); if (h < 6 || a <= 0) return; const [R, G, B] = rgb(c), k0 = w0 / Math.max(w0, w1), k1 = w1 / Math.max(w0, w1);
    const s = this.dots(`b${W}|${H}|${k0.toFixed(1)}|${k1.toFixed(1)}${c}`, W, H, (i, j) => { const u = j / H, half = (lerp(k1, k0, u) * W) / 2, d = 1 - Math.abs(i - W / 2 + 0.5) / half; if (d <= 0) return null; const v = Math.floor(Math.min(1, d * 1.5) * (0.45 + 0.55 * u) * 6 + bayer(i, j)) / 6; return [R, G, B, 220 * v]; });
    this.add(() => this.put(s, x - W / 2, y - H, clamp(a)));
  }
  poly(p: readonly P[], c: string, a = 1) {
    if (a <= 0) return; const g = this.g; g.globalAlpha = a; g.fillStyle = c; let lo = 1e9, hi = -1e9; for (const q of p) { lo = Math.min(lo, q[1]); hi = Math.max(hi, q[1]); } lo = Math.max(-60, Math.floor(lo)); hi = Math.min(this.H + 60, Math.ceil(hi));
    for (let y = lo; y < hi; y++) { const X: number[] = [], Y = y + 0.5; for (let i = 0; i < p.length; i++) { const q = p[i], r = p[(i + 1) % p.length]; if (q[1] <= Y !== r[1] <= Y) X.push(q[0] + ((Y - q[1]) * (r[0] - q[0])) / (r[1] - q[1])); } X.sort((m, n) => m - n); for (let i = 0; i + 1 < X.length; i += 2) { const l = Math.round(X[i]), w = Math.round(X[i + 1]) - l; if (w > 0) g.fillRect(l, y, w, 1); } } g.globalAlpha = 1;
  }
  line(x0: number, y0: number, x1: number, y1: number, c: string, w = 1, a = 1) { const n = Math.ceil(Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0), 1)), g = this.g; if (a <= 0) return; g.globalAlpha = a; g.fillStyle = c; for (let i = 0; i <= n; i++) g.fillRect(Math.round(lerp(x0, x1, i / n) - w / 2), Math.round(lerp(y0, y1, i / n) - w / 2), w, w); g.globalAlpha = 1; }
  /** An ellipse outline, whole or in part, that may be tilted and broken into dashes. */
  ring(x: number, y: number, rx: number, ry: number, c: string, o: { w?: number; a?: number; from?: number; to?: number; tilt?: number; dash?: number } = {}) {
    const { w = 1, a = 1, from = 0, to = TAU, tilt = 0, dash = 0 } = o, n = Math.ceil(((Math.max(rx, ry) * TAU * Math.abs(to - from)) / TAU) * 1.1) + 4, ca = Math.cos(tilt), sa = Math.sin(tilt), g = this.g; if (a <= 0 || rx < 1) return; g.globalAlpha = clamp(a); g.fillStyle = c;
    for (let i = 0; i <= n; i++) { if (dash && Math.floor((i / n) * dash) % 2) continue; const t = lerp(from, to, i / n), u = Math.cos(t) * rx, v = Math.sin(t) * ry; g.fillRect(Math.round(x + u * ca - v * sa - w / 2), Math.round(y + u * sa + v * ca - w / 2), w, w); } g.globalAlpha = 1;
  }
  shock(t: number, at: number, dur: number, x: number, y: number, r: number, c: string, w = 3, flat = 1) { const k = (t - at) / dur; if (k <= 0 || k >= 1) return; const R = outC(k) * r; this.ring(x, y, R, R * flat, c, { w: Math.max(1, Math.round(w * (1 - k))), a: k < 0.6 ? 1 : Math.round((1 - k) * 10) / 4 }); }
  rays(x: number, y: number, n: number, turn: number, len: number, c: string, a: number, fat = 0.5) { this.add(() => { for (let i = 0; i < n; i++) { const t = turn + (i / n) * TAU, h = (Math.PI / n) * fat * (0.6 + rnd(i, 4) * 0.8); this.poly([[x, y], [x + Math.cos(t - h) * len, y + Math.sin(t - h) * len], [x + Math.cos(t + h) * len, y + Math.sin(t + h) * len]], c, a * (0.55 + rnd(i, 9) * 0.45)); } }); }
  star(x: number, y: number, r: number, c: string, a = 1) { r = Math.round(r); if (r < 0) return; this.rect(x - r, y, r * 2 + 1, 1, c, a); this.rect(x, y - r, 1, r * 2 + 1, c, a); if (r > 2) { const q = Math.round(r / 3); this.rect(x - q, y - q, q * 2 + 1, q * 2 + 1, c, a * 0.8); this.rect(x - 1, y - 1, 3, 3, "#ffffff", a); } }
  /** A round, lit limb: tentacles, vines, chains and the dragon's neck. Ramp is outline, dark, middle, light, glint. */
  tube(p: readonly P[], w: (k: number) => number, ramp: string[], mark?: (x: number, y: number, k: number, i: number, nx: number, ny: number, r: number) => void) {
    const n = p.length - 1; if (n < 1) return;
    for (let q = 0; q < 4; q++) for (let i = 0; i <= n; i++) { const r = w(i / n) / 2, [x, y] = p[i]; if (q === 0) this.disc(x, y, r + 1, ramp[0]); else if (q === 1) this.disc(x, y, r, ramp[1]); else if (q === 2) this.disc(x - r * 0.18, y - r * 0.22, r * 0.72, ramp[2]); else this.disc(x - r * 0.34, y - r * 0.4, r * 0.32, i % 3 ? ramp[3] : ramp[4] ?? ramp[3]); }
    if (mark) for (let i = 1; i < n; i++) { const a = p[i - 1], b = p[i + 1], d = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; mark(p[i][0], p[i][1], i / n, i, -(b[1] - a[1]) / d, (b[0] - a[0]) / d, w(i / n) / 2); }
  }
  prop(n: Prop, x: number, y: number, r = 0, a = 1, flip = false, s = 1) { const [sx, w, h, ox, oy] = PROPS[n], g = this.g; if (a <= 0) return; g.save(); g.globalAlpha = a; g.translate(Math.round(x), Math.round(y)); g.rotate(r); if (flip || s !== 1) g.scale(flip ? -s : s, s); g.drawImage(this.props, sx, 0, w, h, -ox, -oy, w, h); g.restore(); }
  coin(x: number, y: number, spin: number, a = 1) { this.prop((`coin${((Math.floor(spin) % 4) + 4) % 4}`) as Prop, x, y, 0, a); }
  /** Many small things thrown from one place. */
  spray(t: number, at: number, n: number, seed: number, o: { x: number; y: number; dir?: number; wide?: number; v: [number, number]; g?: number; life: [number, number]; over?: number; from?: number; drag?: number }, draw: (x: number, y: number, k: number, i: number) => void) {
    if (t < at) return; for (let i = 0; i < n; i++) { const L = lerp(o.life[0], o.life[1], rnd(i, seed)), u = t - at - rnd(i, seed + 1) * (o.over ?? 0); if (u < 0 || u > L) continue; const d = (o.dir ?? -Math.PI / 2) + (rnd(i, seed + 2) - 0.5) * (o.wide ?? TAU), v = lerp(o.v[0], o.v[1], rnd(i, seed + 3)), q = o.drag ? (1 - Math.exp(-u * o.drag)) / o.drag : u, f = o.from ?? 0; draw(o.x + Math.cos(d) * (v * q + f), o.y + Math.sin(d) * (v * q + f) + ((o.g ?? 0) * u * u) / 2, u / L, i); }
  }
  /** Things pulled in to one place, for as long as it goes on. */
  gather(t: number, a: number, b: number, n: number, seed: number, x: number, y: number, r: [number, number], draw: (x: number, y: number, k: number, i: number) => void) { for (let i = 0; i < n; i++) { const L = 0.5 + rnd(i, seed) * 0.6, s = a + rnd(i, seed + 1) * Math.max(0, b - a - L), k = (t - s) / L; if (k <= 0 || k >= 1) continue; const d = rnd(i, seed + 2) * TAU + k * 1.3, R = lerp(r[0], r[1], rnd(i, seed + 3)) * (1 - k * k); draw(x + Math.cos(d) * R, y + Math.sin(d) * R, k, i); } }
  /** Things that drift about for good. */
  drift(n: number, seed: number, vx: number, vy: number, draw: (x: number, y: number, k: number, i: number) => void) { for (let i = 0; i < n; i++) { const s = 0.5 + rnd(i, seed + 2), W = this.W + 20, H = this.H + 20, x = (((rnd(i, seed) * W + this.now * vx * s) % W) + W) % W, y = (((rnd(i, seed + 1) * H + this.now * vy * s) % H) + H) % H; draw(x - 10 + Math.sin(this.now * 1.3 + i) * 3, y - 10, s - 0.5, i); } }
  layer(n: keyof typeof LAYER, sx = 0, sy = 0, w = 160, h = 118, dx = 0, dy = 0) { this.g.drawImage(this.strip, LAYER[n] * 160 + sx, sy, w, h, sx - 80 + dx, sy - 105 + dy, w, h); }
  /** The chest itself, from the same eight layers as in the shop, standing on (x, y). */
  chest(p: ChestPose = {}) {
    const g = this.g, { x = this.cx, y = this.gy, r = 0, a = 1, sq = 1, open = 0, wing = 0, out = 0, backA = 1, shine = 0.6 } = p; if (a <= 0) return;
    g.save(); g.translate(Math.round(x), Math.round(y)); g.rotate(r); if (sq !== 1) g.scale(2 - sq > 1 ? 1 + (1 - sq) * 0.6 : 1 - (sq - 1) * 0.4, sq); g.globalAlpha = a;
    if (backA > 0) { g.globalAlpha = a * backA; for (const s of [-1, 1]) { g.save(); g.translate(s * (36 + out), -28); g.rotate(s * wing); g.translate(-s * 36, 28); this.layer("back", s < 0 ? 0 : 80, 0, 80, 118); g.restore(); } g.globalAlpha = a; }
    g.save(); g.translate(0, p.halo ?? 0); this.layer("mid", 0, 0, 160, 45); g.restore(); this.layer("mid", 0, 45, 160, 73);
    const lift = Math.round(open * 25), lid = p.lid ?? {}, inner = (lid.a ?? 1) > 0.5 && !lid.x && !lid.r;
    if (open > 0) { // the dark under the lid, then the hoard
      if (inner) { const M = rgb(p.mouth ?? "#160a06"), L = rgb(p.light ?? this.col); for (let j = 0; j < lift + 6; j++) { const k = j / (lift + 6), n = Math.round(lerp(39, 37, k)); g.fillStyle = `rgb(${[0, 1, 2].map((i) => Math.round(lerp(M[i], L[i], Math.floor(k * 5) / 9 * open))).join()})`; g.fillRect(-n, -45 - lift - 2 + j, n * 2, 1); g.fillStyle = "#08050a"; g.fillRect(-n - 1, -45 - lift - 2 + j, 1, 1); g.fillRect(n, -45 - lift - 2 + j, 1, 1); } }
      this.layer("inside");
    }
    this.layer("body"); g.globalAlpha = a * clamp(shine); this.layer("bodyGlow"); g.globalAlpha = a * (lid.a ?? 1);
    if ((lid.a ?? 1) > 0) { g.save(); g.translate(lid.x ?? 0, (lid.y ?? 0) - lift - 45); g.rotate(lid.r ?? 0); if (open > 0 && inner) g.scale(1, 1 - open * 0.16); g.translate(0, 45); this.layer("lid"); g.globalAlpha *= clamp(shine); this.layer("lidGlow"); g.restore(); }
    if (p.lock !== null) { const l = p.lock ?? {}; g.globalAlpha = a * (l.a ?? 1); g.save(); g.translate(l.x ?? 0, (l.y ?? 0) - 41); g.rotate(l.r ?? 0); g.translate(0, 41); this.layer("lock"); g.restore(); }
    g.restore();
  }
  /** Tremble and zoom the whole picture. */
  shot(t: number, f: () => void, o: { shake?: [number, number, number][]; zoom?: number; y?: number } = {}) {
    let s = 0; for (const [at, dur, amp] of o.shake ?? []) { const k = (t - at) / dur; if (k > 0 && k < 1) s = Math.max(s, amp * (1 - k)); } const q = Math.floor(this.now * 28), g = this.g, z = o.zoom ?? 1, py = this.gy - 45; g.save(); g.translate(Math.round((rnd(q, 1) - 0.5) * 2 * s), Math.round((rnd(q, 2) - 0.5) * 2 * s + (o.y ?? 0))); f(); g.restore();
    if (z !== 1) { const c = this.keep("lens", this.W, this.H, () => undefined), q = c.getContext("2d")!, w = this.W / z, h = this.H / z; q.drawImage(this.canvas, 0, 0); g.drawImage(c, this.cx - w / 2, py - (py / this.H) * h, w, h, 0, 0, this.W, this.H); }
  }
  bars(k: number) { const h = Math.round(this.H * 0.085 * clamp(k)); this.rect(0, 0, this.W, h, "#000000"); this.rect(0, this.H - h, this.W, h, "#000000"); }
  /** Everything but the middle goes dark. */
  dim(a: number, r = 0.5) { if (a <= 0) return; const { W, H, cx } = this, cy = this.gy - 40, R = Math.max(W, H) * r; this.put(this.dots(`v${r}`, W + 40, H + 40, (x, y) => { const v = Math.floor(clamp((Math.hypot(x - 20 - cx, y - 20 - cy) - R * 0.45) / R) * 6 + bayer(x, y)) / 6; return v ? [2, 2, 8, 255 * v] : null; }), -20, -20, clamp(a)); }
}
export interface Scene {
  /** Where it waits for the server, when the lid opens, when the recruit starts to rise, and when the card turns. */
  hold: number; open: number; rise: number; end: number;
  draw(s: Stage, t: number): void;
}
