/** The raid's own brushes: the shared ones, with heavier lightning, shockwaves, cuts and beams, and painted fire and explosions. */
import * as F from "../../raid/fx";
import { EZ, PI, TAU, atan2, clip, cos, floor, hypot, max, min, mix, rand, round, sin, type Ctx, type Hue } from "../../raid/fx";
import { art, tint } from "./art";
export * from "../../raid/fx";

const stroke = (c: Ctx, p: number[][], col: string, w: number, a: number) => { const g = c.globalAlpha; c.globalAlpha = g * a; c.lineJoin = "round"; c.strokeStyle = col; c.lineWidth = w; c.beginPath(); for (const q of p) c.lineTo(q[0], q[1]); c.stroke(); c.globalAlpha = g; };
/** Lightning with a body: it is thick where it is born, kinks hard, and thins out into its forks. */
export function bolt(c: Ctx, x0: number, y0: number, x1: number, y1: number, seed: number, h: Hue, w = 1, forks = 2) {
  const L = hypot(x1 - x0, y1 - y0); if (L < 2 || w <= 0.05) return; const n = max(3, min(26, round(L / (7 + w * 2.4)))), nx = -(y1 - y0) / L, ny = (x1 - x0) / L, p: number[][] = [], amp = min(L * 0.16, 34);
  for (let i = 0; i <= n; i++) { const k = i / n, e = sin(PI * min(1, k * 1.25)), o = ((rand(seed + floor(i / 3) * 7.7) - 0.5) * 1.5 + (rand(seed * 2 + i) - 0.5) * 0.8) * amp * (i && i < n ? max(0.25, e) : 0), s = (rand(seed + i * 5.1) - 0.5) * (L / n) * 0.5 * (i && i < n ? 1 : 0); p.push([mix(x0, x1, k) + nx * o + (ny * s), mix(y0, y1, k) + ny * o - nx * s]); }
  stroke(c, p, h.lo, w * 9 + 3, 0.2); stroke(c, p, h.mid, w * 3.8 + 0.8, 0.5);
  const side = (k: number) => p.map((q, i) => { const a = p[max(0, i - 1)], b = p[min(n, i + 1)], d = hypot(b[0] - a[0], b[1] - a[1]) || 1, t = i / n, z = w * (1.55 - t * 0.8) * (0.7 + 0.7 * rand(seed + i * 3)) * (i === n ? 0.1 : 1); return [q[0] + (-(b[1] - a[1]) / d) * z * k, q[1] + ((b[0] - a[0]) / d) * z * k]; });
  const A = side(1), B = side(-1).reverse(); c.fillStyle = h.hi; c.beginPath(); for (const q of A) c.lineTo(q[0], q[1]); for (const q of B) c.lineTo(q[0], q[1]); c.fill(); if (w > 1.4) stroke(c, p, "#ffffff", w * 0.9, 0.9);
  for (let f = 0; f < forks; f++) { const i = 1 + floor(rand(seed + f * 9) * (n - 2)), q = p[i], a = atan2(y1 - y0, x1 - x0) + (rand(seed + f) < 0.5 ? -1 : 1) * (0.45 + 0.6 * rand(seed + f * 3)), l = L * (0.18 + 0.24 * rand(seed + f * 5)); bolt(c, q[0], q[1], q[0] + cos(a) * l, q[1] + sin(a) * l, seed + f * 31 + 5, h, w * 0.5, w > 1.8 && f < 2 ? 1 : 0); }
}
/** A shockwave with a heavy side, a white edge and a torn rim. Thin ones stay plain circles. */
export function ring(c: Ctx, x: number, y: number, rx: number, ry: number, col: string, w: number) {
  if (rx <= 0 || ry <= 0 || w <= 0) return; if (w < 3.4 || rx < 14) { F.ring(c, x, y, rx, ry, col, w); return; } const q = ry / rx, t = w * 1.35, a = rx * 0.021;
  c.fillStyle = col; c.beginPath(); c.ellipse(x, y, rx + t * 0.4, ry + t * 0.4 * q, 0, 0, TAU); c.ellipse(x + sin(a) * t * 0.35, y + cos(a) * t * 0.35 * q, max(0.1, rx - t), max(0.1, ry - t * q), 0, TAU, 0, true); c.fill("evenodd");
  const g = c.globalAlpha; c.globalAlpha = g * 0.85; F.ring(c, x, y, rx, ry, "#ffffff", max(0.8, w * 0.16)); c.globalAlpha = g * 0.6; c.beginPath(); for (let i = 0; i < 16; i++) { const an = rand(i * 3 + 1) * TAU, l = t * (0.6 + 1.6 * rand(i + 7)); c.moveTo(x + cos(an) * rx, y + sin(an) * ry); c.lineTo(x + cos(an + 0.05) * (rx + l), y + sin(an + 0.05) * (ry + l * q)); c.lineTo(x + cos(an + 0.1) * rx, y + sin(an + 0.1) * ry); } c.fill(); c.globalAlpha = g;
}
/** A cut that leaves a torn wake and a star at its tip. */
export function slash(c: Ctx, x: number, y: number, R: number, a0: number, sweep: number, k: number, h: Hue, w = 9, flat = 1) {
  if (k <= 0 || k >= 1) return; F.slash(c, x, y, R * 1.04, a0, sweep, k, h, w * 1.5, flat); const head = EZ.out(clip(k * 1.6)), tail = EZ.io(clip(k * 1.6 - 0.6)), g = c.globalAlpha; c.save(); c.translate(x, y); c.scale(1, flat);
  for (let i = 0; i < 6; i++) { const r = R * (0.62 + 0.62 * rand(i + R)), u0 = mix(tail, head, 0.1 + 0.4 * rand(i + 3)), u1 = mix(tail, head, 0.6 + 0.4 * rand(i + 9)); c.globalAlpha = g * (0.35 + 0.5 * rand(i + 5)) * (1 - k * 0.6); c.strokeStyle = i % 2 ? h.hi : h.mid; c.lineWidth = 0.7 + 1.5 * rand(i + 2); c.beginPath(); for (let j = 0; j <= 8; j++) { const a = a0 + sweep * mix(u0, u1, j / 8); c.lineTo(cos(a) * r, sin(a) * r); } c.stroke(); }
  if (k < 0.6) { const a = a0 + sweep * head, X = cos(a) * R, Y = sin(a) * R, s = w * 1.5 * (1 - k); c.globalAlpha = g; c.fillStyle = "#ffffff"; c.beginPath(); for (let j = 0; j < 8; j++) { const q = (j / 8) * TAU + a, r = j % 2 ? s * 0.22 : s * (j % 4 ? 0.9 : 1.7); c.lineTo(X + cos(q) * r, Y + sin(q) * r); } c.fill(); } c.restore(); c.globalAlpha = g;
}
/** A beam with strands that wind round it and rings that run down its length. */
export function beam(c: Ctx, x0: number, y0: number, x1: number, y1: number, w: number, t: number, h: Hue, a = 1) {
  F.beam(c, x0, y0, x1, y1, w, t, h, a); const L = hypot(x1 - x0, y1 - y0); if (L < 8 || w < 3) return; const g = c.globalAlpha; c.save(); c.translate(x0, y0); c.rotate(atan2(y1 - y0, x1 - x0));
  for (let s = 0; s < 3; s++) { c.globalAlpha = g * a * 0.85; c.strokeStyle = s ? h.hi : "#ffffff"; c.lineWidth = max(0.8, w * 0.09); c.beginPath(); for (let i = 0; i <= 26; i++) c.lineTo((i / 26) * L, sin(i * 0.62 - t * 24 + s * 2.1) * w * (1.35 + 0.3 * rand(floor(t * 30) + i))); c.stroke(); }
  for (let i = 0; i < 4; i++) { const q = (t * 2.6 + i / 4) % 1; c.globalAlpha = g * a * (1 - q) * 0.8; F.ring(c, q * L, 0, w * 0.6, w * (1.5 + q), h.hi, 2.2 * (1 - q) + 0.4); } c.restore(); c.globalAlpha = g;
}
const HEAT = (h: Hue) => ["#0a0410", "#1a0a20", h.lo, h.lo, h.mid, h.mid, h.hi, "#ffffff"] as const;
/** One frame of a painted explosion, `k` 0 to 1. */
export function boom(c: Ctx, x: number, y: number, r: number, k: number, h: Hue, turn = 0) { const S = tint("boom", HEAT(h)); if (S.width < 2 || k >= 1) return; const f = min(9, floor(k * 10)); c.save(); c.translate(x, y); c.rotate(turn); c.drawImage(S, f * 200, 0, 200, 200, -r, -r, r * 2, r * 2); c.restore(); }
export function dust(c: Ctx, x: number, y: number, r: number, k: number, cols: readonly string[]) { const S = tint("dust", cols); if (S.width < 2 || k >= 1) return; const f = min(9, floor(k * 10)); const g = c.globalAlpha; c.globalAlpha = g * 0.75; c.drawImage(S, f * 200, 0, 200, 200, x - r, y - r * 1.8, r * 2, r * 2); c.globalAlpha = g; }
export const SNOWY = ["#16264c", "#2c4a80", "#5a86bc", "#a4cce8", "#e4f6ff", "#ffffff"] as const, ASHEN = ["#0a0408", "#241016", "#4a2226", "#84403a", "#c87a50", "#f0b880"] as const;
/** A tongue of painted fire standing on (x, y). */
export function flame(c: Ctx, x: number, y: number, w: number, hgt: number, t: number, sd: number, u: Hue, a = 1) { const S = tint("fire", ["#140206", "#140206", u.lo, u.lo, u.mid, u.mid, u.hi, "#ffffff"]); if (S.width < 2 || a <= 0 || hgt < 1) return; const g = c.globalAlpha, f = floor(t * 14 + sd * 3.7) % 10, W = w * 1.9, m = sd % 2 ? -1 : 1; c.globalAlpha = g * min(1, a * 1.15); c.save(); c.translate(x, y); c.scale(m, 1); c.drawImage(S, f * 72, 0, 72, 112, -W, -hgt * 1.5, W * 2, hgt * 1.5); c.restore(); c.globalAlpha = g; }
/** A spire of ice pushed up out of the ground, `up` 0 to 1. */
export function spire(c: Ctx, i: number, x: number, y: number, s: number, up: number, flip = false) { if (up <= 0) return; const S = art("spikes"), h = 200 * min(1.12, up); c.save(); c.translate(x, y); c.scale((flip ? -1 : 1) * s * 0.5, s * 0.5); c.drawImage(S, (i % 6) * 90, 0, 90, min(200, h), -45, -h, 90, min(200, h)); c.restore(); }
