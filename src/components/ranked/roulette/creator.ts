import { EZ, PI, TAU, clip, cos, glint, glow, go, max, min, mix, pulse, ring, sin, type Ctx, type Hue } from "../raid/fx";
import { FRUITS } from "./data";
import type { Hall, Side } from "./hall";

/** A length of white cloth with gold edges. `half` is its half width along the way, `turn` how far it has twisted there. */
function cloth(c: Ctx, at: (u: number) => [number, number], half: (u: number) => number, turn: (u: number) => number, n = 34) {
  const P: number[][] = []; for (let i = 0; i <= n; i++) { const u = i / n, [x, y] = at(u), [a, b] = at(min(1, u + 0.01)), [d, e] = at(max(0, u - 0.01)), L = Math.hypot(a - d, b - e) || 1, f = cos(turn(u)), w = half(u) * (0.35 + 0.65 * Math.abs(f)); P.push([x, y, (-(b - e) / L) * w, ((a - d) / L) * w, f]); }
  const strip = (k0: number, k1: number, col: (f: number, i: number) => string, grow = 0) => { for (let i = 0; i < n; i++) { const [x0, y0, a0, b0, f] = P[i], [x1, y1, a1, b1] = P[i + 1], g = (v: number) => v + Math.sign(v) * grow; c.fillStyle = c.strokeStyle = col(f, i); c.lineWidth = 0.7; c.beginPath(); c.moveTo(x0 + a0 * g(k0), y0 + b0 * g(k0)); c.lineTo(x1 + a1 * g(k0), y1 + b1 * g(k0)); c.lineTo(x1 + a1 * g(k1), y1 + b1 * g(k1)); c.lineTo(x0 + a0 * g(k1), y0 + b0 * g(k1)); c.closePath(); c.fill(); c.stroke(); } };
  strip(-1, 1, () => "#141a3c", 0.28); strip(-1, 1, (f) => (f > 0 ? "#ffffff" : "#c4c2e0")); strip(0.15, 1, (f) => (f > 0 ? "#dcdaf0" : "#9c98c4")); strip(-1, -0.66, (f) => (f > 0 ? "#ffd84a" : "#c88008")); strip(0.66, 1, (f) => (f > 0 ? "#ffb41c" : "#a86208"));
}

/** LOCKED IN: he pulls the knot tight, the tails cross the room and wind around them, and one pull spins them out. */
export function creatorMove(H: Hall, s: Side, awake: boolean, P: number): { land: number; end: number } {
  const h: Hue = FRUITS.band.hue, o: Side = s === "you" ? "foe" : "you", me = H.P(s), them = H.P(o), q = s === "you" ? 1 : -1, [mx, my] = H.heart(s), [tx, ty] = H.heart(o), gy = 54, B = awake ? 1.15 : 1, m = H.motes, WHIP = 0.3, WIND = 0.46, TIE = 0.82, HIT = 0.98, kx = mx - q * 2, ky = my - me.h * 0.2;
  const T = (d: number, f: () => void) => H.later(P + d, f), draw = (d0: number, d: number, f: (c: Ctx, k: number, p: number) => void, z = 3, add = true) => H.play(d, f, { delay: P + d0, z, add });
  // tight
  T(0, () => { H.tween(me, { sy: 0.93, sx: 1.05 }, 0.12, "out"); H.tween(me, { rot: -q * 0.12, x: -q * 5 }, 0.24, "out"); H.tween(me, { sy: 1, sx: 1 }, 0.2, "back", 0.14); }); T(WHIP - 0.04, () => { H.tween(me, { rot: q * 0.18, x: q * 9 }, 0.12, "in"); }); T(TIE, () => H.tween(me, { rot: -q * 0.24, x: -q * 12 }, 0.14, "in")); T(HIT + 0.3, () => H.tween(me, { rot: 0, x: 0 }, 0.35, "back"));
  draw(0.02, 0.5, (c, k) => { const a = pulse(k, 0, 1, 0.25); glow(c, kx, ky, 34 * a, h.mid, 0.8); glint(c, kx + q * 9, ky, 20 * a, k * 1.6); });
  // the tails, there and back
  const out = (p: number) => (p < HIT ? EZ.out(go(p, WHIP - 0.12, WIND - WHIP + 0.12)) : 1 - EZ.io(go(p, HIT + 0.14, 0.34)));
  draw(0.06, 1.42, (c, _, p0) => { const p = p0 + 0.06, r = out(p), pull = pulse(p, TIE, HIT + 0.12, 0.08), sx = kx + me.x, sy = ky; c.globalAlpha = 1 - go(p, HIT + 0.4, 0.08); for (const j of [0, 1]) { const L = mix(24, Math.abs(tx - mx) - 4, r), at = (u: number): [number, number] => [sx + q * u * L - (1 - r) * q * u * 40, sy + mix(j * 9 - 4, (ty - 6 + (j ? 15 : -13)) - sy, r) * u - sin(u * PI) * (22 * r * (1 - pull) * (j ? -0.5 : 1)) + sin(u * 7 - p * 22 + j * 2) * 6 * (1 - pull) * u * (1.2 - u)]; cloth(c, at, (u) => (5.6 - u * 0.8) * B, (u) => (1 - pull) * (u * 6 - p * 9 + j) * (0.4 + r * 0.6)); } }, 4, false);
  // around them, behind and in front
  const wrap = (front: boolean) => (c: Ctx, _: number, p0: number) => { const p = p0 + WIND, tight = EZ.back(go(p, TIE - 0.08, 0.16)), off = go(p, HIT, 0.16); for (let i = 0; i < 4; i++) { const u = go(p, WIND + i * 0.075, 0.14); if (!u) continue; const R = mix(36, 25, tight) * B * (1 + off * 1.5), y = ty - 24 + i * 16 + sin(i * 2) * 2, x = tx + them.x, a0 = front ? 0 : PI, S = i % 2 ? -1 : 1; c.save(); if (off < 1) cloth(c, (v) => { const a = a0 + (S > 0 ? v : 1 - v) * PI * u; return [x + cos(a) * R, y + sin(a) * R * 0.3 + cos(a) * S * 5]; }, () => 6.2 * B * (1 - off), () => (front ? 0 : PI), 18); c.restore(); } };
  draw(WIND, HIT + 0.16 - WIND, wrap(false), 1, false); draw(WIND, HIT + 0.16 - WIND, wrap(true), 3, false);
  T(WIND, () => H.shake(4)); T(TIE, () => { H.shake(7); H.tween(them, { sx: 0.8, sy: 1.06 }, 0.06); draw(-P, 0.28, (c, k) => { const e = EZ.out(k); ring(c, tx, ty, 26 + 34 * e, 40 + 34 * e, h.hi, 5 * (1 - k)); }); draw(-P, 0.3, (c, k) => glint(c, tx, ty - 4, 38 * (1 - k), k)); });
  // the pull: they go round like a top
  T(HIT, () => {
    H.shake(12); H.flash(h.hi, 0.34, 0.24); m.burst(tx, ty, 26, 230, h, {}, q > 0 ? 0 : PI, 2.8); m.rubble(tx, gy, 12, 170, ["#ffc832", "#fffbe6", "#c88008"]); them.flash = 1; H.tween(them, { flash: 0 }, 0.16); H.tween(them, { lift: 34, x: q * 16 }, 0.2, "out"); H.tween(them, { lift: 0 }, 0.2, "in", 0.24); H.tween(them, { x: 0 }, 0.3, "io", 0.3);
    for (let i = 0; i < 6; i++) H.tween(them, { sx: i % 2 ? 1 : -1 }, 0.075, "lin", i * 0.075); H.tween(them, { sy: 0.84, sx: 1.14 }, 0.05, "out", 0.46); H.tween(them, { sy: 1, sx: 1 }, 0.2, "back", 0.52); H.later(0.45, () => { H.shake(5); m.smoke(tx, gy, 7, 90, "#8c7c5c"); });
    draw(-P, 0.5, (c, k) => { const y = ty - 26 * sin(k * PI); for (let i = 0; i < 4; i++) { const a = k * 15 + i * 1.57, R = 34 + i * 7; c.globalAlpha = (1 - k) * 0.95; c.beginPath(); c.ellipse(tx + them.x, y - 24 + i * 17, R, R * 0.27, 0, a, a + 2.5); c.strokeStyle = i % 2 ? "#ffffff" : h.mid; c.lineWidth = 5 * (1 - k * 0.6); c.stroke(); } }, 3);
    draw(-P, 0.42, (c, k) => { const e = EZ.out(k); ring(c, tx, gy, 30 + 90 * e, 9 + 24 * e, h.mid, 8 * (1 - k)); ring(c, tx, gy, 16 + 66 * e, 5 + 17 * e, "#ffffff", 5 * (1 - k)); }, 1);
  });
  // home again, and still burning
  draw(HIT + 0.4, 0.42, (c, k) => { const a = 1 - k; glow(c, kx, ky, 44 * a, h.mid, 0.9 * a); ring(c, kx, ky, 12 + 34 * EZ.out(k), 12 + 34 * EZ.out(k), h.hi, 3.5 * a); glint(c, kx + q * 8, ky, 26 * a, clip(k) * TAU * 0.3); });
  return { land: P + HIT, end: P + 1.72 };
}
