/** Drawing tools for the fight: light, lightning, seals, slashes and particles, all on one 2D canvas. */
export const { min, max, sin, cos, PI, abs, floor, round, hypot, atan2, sqrt, random } = Math;
export const TAU = PI * 2;
export const clip = (x: number) => (x < 0 ? 0 : x > 1 ? 1 : x);
export const mix = (a: number, b: number, k: number) => a + (b - a) * k;
export const go = (t: number, a: number, d: number) => clip((t - a) / d);
export const pulse = (t: number, a: number, b: number, f = 0.1) => min(clip((t - a) / f), clip((b - t) / f));
export const rand = (n: number) => { const x = sin(n * 127.1 + 311.7) * 43758.5453; return x - floor(x); };
export const EZ = { lin: (x: number) => x, io: (x: number) => x * x * (3 - 2 * x), in: (x: number) => x * x * x, out: (x: number) => 1 - (1 - x) ** 3, back: (x: number) => { const s = 2.1; x--; return x * x * ((s + 1) * x + s) + 1; }, snap: (x: number) => 1 - (1 - x) ** 5 };
export type Ease = keyof typeof EZ;
export type Ctx = CanvasRenderingContext2D;
export interface Hue { lo: string; mid: string; hi: string }
export const HUES: Record<string, Hue> = {
  blue: { lo: "#1a2cff", mid: "#38bcff", hi: "#dcfbff" }, red: { lo: "#a00022", mid: "#ff2446", hi: "#ffd6cc" }, violet: { lo: "#4a10b8", mid: "#b45cff", hi: "#f4dcff" },
  gold: { lo: "#b85a00", mid: "#ffc02e", hi: "#fff8d0" }, white: { lo: "#5a7ab0", mid: "#dcecff", hi: "#ffffff" }, green: { lo: "#0a8a5a", mid: "#46f0a4", hi: "#e4fff0" }, fire: { lo: "#b82a04", mid: "#ff8a24", hi: "#fff0b8" }, black: { lo: "#1c0418", mid: "#7a1038", hi: "#ff5a6e" },
};
export const TIER_HUE: Record<string, Hue> = { common: HUES.white, uncommon: HUES.green, rare: HUES.blue, epic: HUES.violet, luffillion: HUES.gold };

const glows = new Map<string, HTMLCanvasElement>();
export function glow(c: Ctx, x: number, y: number, r: number, col: string, a = 1, ry = r) {
  if (a <= 0.01 || r <= 0) return;
  let g = glows.get(col);
  if (!g) { g = document.createElement("canvas"); g.width = g.height = 64; const q = g.getContext("2d")!, h = q.createRadialGradient(32, 32, 0, 32, 32, 32); h.addColorStop(0, col); h.addColorStop(0.35, col + "88"); h.addColorStop(1, col + "00"); q.fillStyle = h; q.fillRect(0, 0, 64, 64); glows.set(col, g); }
  const k = c.globalAlpha; c.globalAlpha = k * min(1, a); c.drawImage(g, x - r, y - ry, r * 2, ry * 2); c.globalAlpha = k;
}
export function path(c: Ctx, p: number[][], col: string, w: number) { c.beginPath(); for (let i = 0; i < p.length; i++) c.lineTo(p[i][0], p[i][1]); c.strokeStyle = col; c.lineWidth = w; c.stroke(); }
export function ring(c: Ctx, x: number, y: number, rx: number, ry: number, col: string, w: number) { if (rx <= 0 || ry <= 0) return; c.beginPath(); c.ellipse(x, y, rx, ry, 0, 0, TAU); c.strokeStyle = col; c.lineWidth = w; c.stroke(); }
/** A layered neon line: wide and dim, then thin and bright. */
export function neon(c: Ctx, draw: () => void, h: Hue, w = 1) { for (const [col, k, a] of [[h.lo, 5, 0.32], [h.mid, 2.1, 0.75], [h.hi, 0.8, 1]] as const) { const g = c.globalAlpha; c.globalAlpha = g * a; c.strokeStyle = col; c.lineWidth = k * w; draw(); c.stroke(); c.globalAlpha = g; } }
export function bolt(c: Ctx, x0: number, y0: number, x1: number, y1: number, seed: number, h: Hue, w = 1, forks = 2) {
  const L = hypot(x1 - x0, y1 - y0), n = max(3, round(L / 9)), nx = -(y1 - y0) / (L || 1), ny = (x1 - x0) / (L || 1), p: number[][] = [];
  for (let i = 0; i <= n; i++) { const k = i / n, o = (rand(seed + i * 3.7) - 0.5) * L * 0.2 * sin(PI * k) + (rand(seed * 2 + i) - 0.5) * 5 * (i && i < n ? 1 : 0); p.push([mix(x0, x1, k) + nx * o, mix(y0, y1, k) + ny * o]); }
  neon(c, () => { c.beginPath(); p.forEach((q) => c.lineTo(q[0], q[1])); }, h, w);
  for (let f = 0; f < forks; f++) { const q = p[1 + floor(rand(seed + f * 9) * (n - 2))], a = atan2(y1 - y0, x1 - x0) + (rand(seed + f) - 0.5) * 2; bolt(c, q[0], q[1], q[0] + cos(a) * L * 0.3, q[1] + sin(a) * L * 0.3, seed + f * 31 + 5, h, w * 0.6, 0); }
}
const starAt = (R: number, i: number): [number, number] => [R * sin((i * TAU * 2) / 5), -R * cos((i * TAU * 2) / 5)];
/** Imu's seal: two rings, a five-pointed star, written glyphs and an eye. `flat` squashes it onto the floor. */
export function seal(c: Ctx, x: number, y: number, R: number, flat: number, spin: number, k: number, h: Hue, a = 1, eye = 0) {
  if (a <= 0 || k <= 0 || R < 1) return;
  c.save(); c.translate(x, y); c.scale(1, flat); c.globalAlpha *= a; c.lineJoin = "round";
  neon(c, () => { c.beginPath(); c.arc(0, 0, R, -PI / 2, -PI / 2 + TAU * k); c.moveTo(R * 0.78, 0); c.arc(0, 0, R * 0.78, 0, TAU * k); }, h, R / 60 + 0.4);
  c.rotate(spin);
  neon(c, () => { c.beginPath(); const n = k * 5; for (let i = 0; i < 5; i++) { const q = clip(n - i); if (!q) break; const u = starAt(R * 0.78, i), v = starAt(R * 0.78, i + 1); c.moveTo(u[0], u[1]); c.lineTo(mix(u[0], v[0], q), mix(u[1], v[1], q)); } }, h, R / 60 + 0.5);
  c.strokeStyle = h.hi; c.lineWidth = 0.7 + R * 0.006; c.beginPath();
  for (let i = 0; i < 24 * k; i++) { const g = (i / 24) * TAU - spin * 2, r = R * 0.89, X = cos(g) * r, Y = sin(g) * r, s = R * 0.045; for (let j = 0; j < 3; j++) { const px = X + (floor(rand(i * 13 + j * 7) * 3) - 1) * s, py = Y + (floor(rand(i * 17 + j * 5) * 3) - 1) * s; if (j) c.lineTo(px, py); else c.moveTo(px, py); } }
  c.stroke();
  if (eye > 0) { c.rotate(-spin); const w = R * 0.3, e = R * 0.18 * eye; c.beginPath(); c.moveTo(-w, 0); c.quadraticCurveTo(0, -e * 2, w, 0); c.quadraticCurveTo(0, e * 2, -w, 0); c.fillStyle = h.lo; c.globalAlpha *= 0.7; c.fill(); neon(c, () => {}, h, 0.7); ring(c, 0, 0, e * 0.3, e * 0.8, h.hi, 1); }
  c.restore();
}
/** A crescent of light. `k` 0..1 plays the whole cut. */
export function slash(c: Ctx, x: number, y: number, R: number, a0: number, sweep: number, k: number, h: Hue, w = 9, flat = 1) {
  if (k <= 0 || k >= 1) return; const head = EZ.out(clip(k * 1.6)), tail = EZ.io(clip(k * 1.6 - 0.6));
  c.save(); c.translate(x, y); c.scale(1, flat);
  for (const [col, s, al] of [[h.lo, 1.5, 0.5], [h.mid, 1, 0.8], [h.hi, 0.5, 1]] as const) { c.beginPath(); const n = 18; for (let i = 0; i <= n; i++) { const u = mix(tail, head, i / n), a = a0 + sweep * u; c.lineTo(cos(a) * R, sin(a) * R); } for (let i = n; i >= 0; i--) { const q = i / n, u = mix(tail, head, q), a = a0 + sweep * u, r = R - w * s * sin(PI * min(1, q * 1.15 + 0.02)) * (1 - k * 0.4); c.lineTo(cos(a) * r, sin(a) * r); } c.fillStyle = col; const g = c.globalAlpha; c.globalAlpha = g * al; c.fill(); c.globalAlpha = g; }
  c.restore();
}
export function beam(c: Ctx, x0: number, y0: number, x1: number, y1: number, w: number, t: number, h: Hue, a = 1) {
  const L = hypot(x1 - x0, y1 - y0); if (L < 1 || w <= 0) return;
  c.save(); c.translate(x0, y0); c.rotate(atan2(y1 - y0, x1 - x0));
  for (const [col, k, al] of [[h.lo, 2.4, 0.4], [h.mid, 1.4, 0.65], [h.hi, 0.6, 1]] as const) { c.globalAlpha = a * al; c.beginPath(); const n = 22; for (let i = 0; i <= n; i++) c.lineTo((i / n) * L, -w * k * min(1, 0.35 + i / 5) * (1 + 0.45 * (rand(floor(t * 40) + i * 3) - 0.5))); for (let i = n; i >= 0; i--) c.lineTo((i / n) * L, w * k * min(1, 0.35 + i / 5) * (1 + 0.45 * (rand(floor(t * 40) + i * 7 + 4) - 0.5))); c.fillStyle = col; c.fill(); }
  c.restore(); c.globalAlpha = 1;
}
/** The gold opening: a four-point star with a slit eye. */
export function glint(c: Ctx, x: number, y: number, r: number, t: number, a = 1) {
  const s = r * (1 + 0.18 * sin(t * 16)); c.save(); c.translate(x, y); c.globalAlpha *= a; glow(c, 0, 0, s * 1.5, "#ffb020", 0.8);
  c.fillStyle = "#fff6c8"; for (let i = 0; i < 2; i++) { c.rotate(PI / 2); c.beginPath(); c.moveTo(-s * 1.5, 0); c.lineTo(0, -s * 0.13); c.lineTo(s * 1.5, 0); c.lineTo(0, s * 0.13); c.fill(); }
  c.rotate(PI / 4 + t * 0.8); c.fillStyle = "#ffc02e"; for (let i = 0; i < 2; i++) { c.rotate(PI / 2); c.beginPath(); c.moveTo(-s * 0.7, 0); c.lineTo(0, -s * 0.09); c.lineTo(s * 0.7, 0); c.lineTo(0, s * 0.09); c.fill(); }
  c.restore();
}
export function hexShield(c: Ctx, x: number, y: number, R: number, k: number, h: Hue, t: number, hit = 0) {
  const r = R * EZ.back(clip(k)); c.save(); c.translate(x, y); glow(c, 0, 0, r * 1.5, h.mid, 0.3 + hit * 0.6);
  neon(c, () => { c.beginPath(); for (let i = 0; i <= 6; i++) c.lineTo(cos((i / 6) * TAU + PI / 6) * r, sin((i / 6) * TAU + PI / 6) * r); }, h, 1 + hit);
  c.globalAlpha *= 0.4 + hit * 0.4; c.strokeStyle = h.mid; c.lineWidth = 0.7; const s = r / 3.2; c.beginPath();
  for (let a = -3; a <= 3; a++) for (let b = -3; b <= 3; b++) { const X = (a + (b & 1) * 0.5) * s * 1.73, Y = b * s * 1.5; if (hypot(X, Y) > r * 0.84 || rand(a * 7 + b * 13 + floor(t * 8)) < 0.35) continue; for (let i = 0; i <= 6; i++) { const u = (i / 6) * TAU + PI / 6; if (i) c.lineTo(X + cos(u) * s, Y + sin(u) * s); else c.moveTo(X + cos(u) * s, Y + sin(u) * s); } }
  c.stroke(); c.restore();
}
/** A butterfly, wings beating. */
export function moth(c: Ctx, x: number, y: number, s: number, t: number, h: Hue, a = 1) {
  const w = abs(sin(t * 9)) * 0.85 + 0.15; c.save(); c.translate(round(x), round(y)); c.globalAlpha *= a; c.scale(s, s);
  for (const k of [-1, 1]) for (const [q, col] of [[1, h.lo], [0.72, h.mid], [0.34, h.hi]] as const) { c.fillStyle = col; const X = k * w * q; c.beginPath(); c.moveTo(0, 0); c.lineTo(X * 5.6, -4.8 * q); c.lineTo(X * 6, -1.6 * q); c.lineTo(X * 2.4, 0.6 * q); c.lineTo(X * 4.2, 3.6 * q); c.lineTo(X * 1.6, 4 * q); c.closePath(); c.fill(); }
  c.fillStyle = "#04041a"; c.fillRect(-0.5, -2, 1, 5); c.restore();
}

interface P { x: number; y: number; vx: number; vy: number; g: number; life: number; age: number; s: number; col: string; add: boolean; drag: number }
export class Motes {
  p: P[] = []; cap = 520;
  add(q: Partial<P> & { x: number; y: number }) { if (this.p.length < this.cap) this.p.push({ vx: 0, vy: 0, g: 0, life: 0.8, age: 0, s: 1.5, col: "#fff", add: true, drag: 1.5, ...q }); }
  burst(x: number, y: number, n: number, sp: number, h: Hue, o: Partial<P> = {}, dir = 0, arc = TAU) { for (let i = 0; i < n; i++) { const a = dir + (random() - 0.5) * arc, v = sp * (0.25 + 0.75 * random()); this.add({ x, y, vx: cos(a) * v, vy: sin(a) * v, col: [h.lo, h.mid, h.mid, h.hi][floor(random() * 4)], life: 0.35 + random() * 0.55, s: 1 + random() * 2, ...o }); } }
  rubble(x: number, y: number, n: number, sp: number, cols = ["#1c2546", "#3f5280", "#90aace"]) { for (let i = 0; i < n; i++) this.add({ x: x + (random() - 0.5) * 20, y, vx: (random() - 0.5) * sp * 1.6, vy: -random() * sp * 1.7, g: 420, life: 0.7 + random() * 0.7, s: 1.5 + random() * 3.5, col: cols[floor(random() * cols.length)], add: false, drag: 0.4 }); }
  smoke(x: number, y: number, n: number, sp: number, col: string) { for (let i = 0; i < n; i++) this.add({ x: x + (random() - 0.5) * 16, y, vx: (random() - 0.5) * sp, vy: -random() * sp * 0.5, life: 0.6 + random() * 0.6, s: 4 + random() * 7, col, add: false, drag: 3 }); }
  step(dt: number) { let j = 0; for (const q of this.p) { q.age += dt; if (q.age >= q.life) continue; const d = max(0, 1 - q.drag * dt); q.vx *= d; q.vy = q.vy * d + q.g * dt; q.x += q.vx * dt; q.y += q.vy * dt; this.p[j++] = q; } this.p.length = j; }
  draw(c: Ctx, add: boolean) { for (const q of this.p) { if (q.add !== add) continue; const k = 1 - q.age / q.life, s = q.s * (add ? k * 0.8 + 0.3 : 0.6 + 0.4 * k); c.globalAlpha = min(1, k * 1.8) * (q.s > 4 ? 0.34 : 1); c.fillStyle = q.col; c.fillRect(round((q.x - s / 2) * 2) / 2, round((q.y - s / 2) * 2) / 2, s, s); } c.globalAlpha = 1; }
}
