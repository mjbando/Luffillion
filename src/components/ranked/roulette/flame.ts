import { bayer, clamp, Fb, noise, px, ramp, type Ramp } from "../abyss/engine";
import { EZ, PI, TAU, clip, cos, floor, glow, go, max, min, mix, pulse, rand, random, ring, sin, type Ctx, type Hue } from "../raid/fx";
import { Sculpt, toCanvas } from "../raid/sculpt";
import type { Img } from "./art";
import { FRUITS } from "./data";
import type { Hall, Side } from "./hall";

/** INFERNO SERPENT: it climbs out of a burning seal beside its master, arches over the room and dives straight through them. */
interface Serpent { heads: Img[]; body: Img; fire: Img[] }
let made: Serpent | null = null;
/** Paints the serpent ahead of time, so the first one never stutters. */
export const prepareFlame = () => (made ??= { heads: [1, 0.55, 0].map(makeHead), body: makeBody(), fire: [0, 1, 2, 3, 4, 5].map(makeFire) });

type Mats = Record<number, [Ramp, number, number, number]>;
const INK = px("#1c0206"), SCALE = ramp("#2c0408", "#64080c", "#a81a10", "#e4481a", "#ff8c30", "#ffd070"), HORN = ramp("#3c1010", "#8a3418", "#d88438", "#ffd88c", "#fffbe4"), BELLY = ramp("#9c3408", "#e87c14", "#ffb82c", "#ffe880", "#fffce0"), MAW = ramp("#c83408", "#ff8a14", "#ffd83c", "#fffbd0"), HEAT = ["#7c0a08", "#d42c0c", "#ff7414", "#ffb824", "#ffe868", "#fffde0"].map((c) => px(c));
const HW = 200, HH = 150, NX = 46, NY = 82; // the head's picture, and where the neck joins it
/** The head from the side, facing right. `k` opens the jaws. */
function makeHead(k: number) {
  const s = new Sculpt(HW, HH), M: Mats = { 1: [SCALE, 0.2, 0, 0.35], 2: [HORN, 0.12, 6, 0.5], 3: [BELLY, 0.08, 5, 0.3], 4: [MAW, 0.05, 0, 0.2], 5: [HORN, 0.04, 0, 0.8] }, HX = 80, HY = 88;
  const R = (a: number) => (p: number[]) => { const x = p[0] - HX, y = p[1] - HY; return [HX + x * cos(a) - y * sin(a), HY + x * sin(a) + y * cos(a)]; }, up = R(-0.36 * k), dn = R(0.5 * k), U = (L: number[][]) => L.map(up), D = (L: number[][]) => L.map(dn);
  // neck, and the horns swept back behind the brow
  s.limb([[8, 86], [30, 84], [58, 82], [80, 80]], 28, 25, 0, 1); s.limb([[10, 106], [40, 107], [72, 101]], 10, 9, 13, 3);
  s.limb(U([[78, 58], [54, 44], [34, 38], [8, 44]]), 9, 1, 30, 2); s.limb(U([[72, 66], [48, 58], [32, 58], [14, 66]]), 6.5, 0.8, 34, 2); s.limb(U([[90, 52], [74, 32], [60, 22], [40, 17]]), 7, 0.8, 12, 2);
  // inside of the mouth, white hot
  if (k > 0.1) { const a = up([112, 86]), b = dn([112, 92]), c = up([166, 84]), d = dn([152, 94]); s.poly([HX - 6, HY - 10, ...a, ...c, (c[0] + d[0]) / 2 - 34, (c[1] + d[1]) / 2, ...d, ...b, HX - 6, HY + 10], 6, 4); }
  // lower jaw
  s.limb(D([[70, 98], [98, 106], [128, 106], [156, 98]]), 13, 6, 12, 1); s.limb(D([[76, 110], [104, 115], [130, 113], [152, 104]]), 6, 3, 18, 3); for (const [x, l] of [[104, 12], [118, 10], [132, 12], [148, 20]]) s.limb(D([[x, 99], [x + 1, 99 - l * 0.6], [x + 3, 98 - l]]), 4, 0.7, 24, 5);
  s.limb(D([[96, 116], [92, 124], [82, 131]]), 5, 0.8, 16, 2); s.limb(D([[118, 116], [115, 123], [107, 129]]), 4, 0.8, 16, 2);
  // skull and snout
  s.ell(82, 74, 28, 26, 14, 24, 1); { const a = up([112, 72]), b = up([146, 74]), c = up([168, 78]); s.ell(a[0], a[1], 28, 17, 16, 20, 1, -0.36 * k); s.ell(b[0], b[1], 24, 13.5, 17, 18, 1, 0.08 - 0.36 * k); s.ell(c[0], c[1], 11, 10, 19, 14, 1); }
  s.limb(U([[86, 86], [116, 88], [146, 89], [172, 86]]), 4.5, 4, 30, 1); for (const [x, l] of [[102, 11], [116, 10], [130, 13], [144, 10], [164, 24]]) s.limb(U([[x, 88], [x + 1, 88 + l * 0.6], [x - 1, 89 + l]]), l > 20 ? 5 : 4, 0.7, 36, 5);
  // brow, nose horn, cheek
  s.limb(U([[74, 60], [94, 55], [114, 60], [128, 70]]), 7.5, 3, 34, 2); s.limb(U([[154, 66], [158, 54], [150, 42]]), 6, 0.8, 24, 2); s.limb(U([[136, 64], [134, 54], [124, 47]]), 4.5, 0.8, 22, 2); s.ell(76, 88, 15, 14, 24, 14, 1); s.limb([[70, 96], [56, 106], [38, 108], [22, 118]], 7, 0.8, 30, 2);
  const f = s.render(M, { rim: px("#ffb03c"), ink: INK, top: 0.74, under: 0.5 });
  // the eye: a white-hot slit under the brow, and heat in the nostril and between the scales
  const [ex, ey] = up([106, 69]).map(Math.round); for (let y = -7; y <= 7; y++) for (let x = -12; x <= 12; x++) { const Y = y - x * (0.28 - 0.3 * k), h = 5.6 * (1 - (x / 12) ** 2); if (Math.abs(Y) > h + 1.3) continue; f.set(ex + x, ey + y, Math.abs(Y) > h || Math.abs(x - 2) < 1.3 ? INK : px(Math.hypot(x - 2, Y) < 4.6 ? "#ffffff" : "#ffe04a")); }
  const [nx, ny] = up([168, 74]).map(Math.round); f.disc(nx, ny, 3.4, 2.2, () => INK); f.disc(nx + 1, ny, 1.6, 1, () => px("#ffe04a"));
  for (let y = 62; y < 104; y++) for (let x = 0; x < 62; x++) { const r = floor(y / 8), X = x + (r % 2) * 6, d = Math.hypot((X % 12) - 6, (y % 8) - 1); if (d > 6.2 && d < 7.2 && s.m[y * HW + x] === 1 && s.z[y * HW + x] > 0) f.set(x, y, px((x + y) % 5 ? "#ff7414" : "#ffd84a")); }
  return toCanvas(f);
}
/** One turn of the body, drawn so it repeats without a seam: dark scales with fire between them, and a bright belly. */
function makeBody() {
  const W = 36, H = 64, f = new Fb(W, H); for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const v = (y - 31.5) / 30.5, a = Math.abs(v); if (a > 1) continue; if (a > 0.95) { f.set(x, y, INK); continue; } const nz = Math.sqrt(1 - v * v), lit = 0.3 + nz * 0.34 - v * 0.26 + Math.pow(max(0, 1 - Math.abs(v + 0.45) * 3.4), 2) * 0.3;
    if (v > 0.46) { const p = (x + v * 5) % 9; f.set(x, y, p < 1.4 ? px("#a83c08") : BELLY[min(4, max(0, floor(clamp(lit + 0.34 - p * 0.03 + bayer(x, y) * 0.14) * 5)))]); continue; }
    if (v > 0.42) { f.set(x, y, INK); continue; }
    const r = floor((y + 40) / 9), X = (x + (r % 2) * 6) % 12, d = Math.hypot(X - 6, ((y + 40) % 9) - 1); f.set(x, y, d > 7.1 ? px(d > 8 ? "#ffe04a" : "#ff8418") : d > 6.3 ? INK : SCALE[min(5, max(0, floor(clamp(lit - d * 0.045 + (d < 3 ? 0.12 : 0) + bayer(x, y) * 0.14) * 6)))]);
  } return toCanvas(f);
}
/** One tongue of flame, standing up. */
function makeFire(n: number) {
  const W = 52, H = 92, f = new Fb(W, H); for (let y = 0; y < H; y++) { const u = 1 - y / (H - 1), mid = 26 + sin(u * 4.2 + n * 1.05) * 8 * u + sin(u * 9 - n * 1.05) * 3 * u; for (let x = 0; x < W; x++) { const lick = (noise(x * 0.15 + n * 7, y * 0.09 + n * 3) - 0.5) * 9 * u, w = 21 * Math.pow(sin(min(1, (1 - u) * 1.35 + 0.02) * PI * 0.62), 1.25) + 0.6, d = Math.abs(x - mid + lick) / w; if (d > 1 || (u < 0.12 && d > 0.5 + u * 4)) continue; const heat = (1 - d) * 1.15 * (1 - u * 0.62) + (1 - u) * 0.2 + bayer(x, y) * 0.07; f.set(x, y, HEAT[min(5, max(0, floor(heat * 6)))]); } } return toCanvas(f);
}

/** `land` is when it hits; `end` is when the fight may go on. */
export function flameMove(H: Hall, s: Side, awake: boolean, P: number): { land: number; end: number } {
  const A = prepareFlame(), h: Hue = FRUITS.flame.hue, o: Side = s === "you" ? "foe" : "you", me = H.P(s), them = H.P(o), q = s === "you" ? 1 : -1, [mx, my] = H.heart(s), [tx, ty] = H.heart(o), gy = 54, B = awake ? 1.18 : 1, m = H.motes, HIT = 0.84, R0 = 15 * B, z = 0.56 * B, LEN = 250;
  const T = (d: number, f: () => void) => H.later(P + d, f), draw = (d0: number, d: number, f: (c: Ctx, k: number, p: number) => void, zz = 3, add = true) => H.play(d, f, { delay: P + d0, z: zz, add });
  // its road, in steps of one unit, worked out as if it always goes left to right
  const D = (tx - mx) * q, crest = -min(158, H.hz * 0.74), ox = 30, pts = [[ox, gy + 280], [ox, gy + 120], [ox - 2, gy], [ox - 14, my - 40], [ox - 4, mix(my, crest, 0.72)], [D * 0.36, crest], [D * 0.72, crest + 22], [D * 0.93, mix(crest, ty, 0.6)], [D, ty], [D + 4, gy + 30], [D + 2, gy + 170], [D, gy + 420]], road: number[][] = []; let hitAt = 0;
  for (let i = 0; i < pts.length - 1; i++) { const a = pts[max(0, i - 1)], b = pts[i], c = pts[i + 1], d = pts[min(pts.length - 1, i + 2)], n = Math.ceil(Math.hypot(c[0] - b[0], c[1] - b[1])); if (i === 8) hitAt = road.length; for (let j = 0; j < n; j++) { const t = j / n; road.push([0, 1].map((e) => 0.5 * (2 * b[e] + (c[e] - a[e]) * t + (2 * a[e] - 5 * b[e] + 4 * c[e] - d[e]) * t * t + (3 * b[e] - a[e] - 3 * c[e] + d[e]) * t ** 3))); } }
  const on = (i: number, p: number): [number, number, number] => { const I = max(1, min(road.length - 2, i)), j = floor(I), [x0, y0] = road[j - 1], [x1, y1] = road[j + 1], a = Math.atan2(y1 - y0, x1 - x0), w = sin(i * 0.036 - p * 13) * 5 * clip((hitAt - i) / 60); return [road[j][0] - sin(a) * w, road[j][1] + cos(a) * w, a]; };
  const RISE = 150, head = (p: number) => (p < HIT ? RISE + (hitAt - RISE) * (0.55 * EZ.out(clip(p / 0.62)) + 0.45 * go(p, 0.4, HIT - 0.4) ** 2) : hitAt + (p - HIT) * 960);
  const floorClip = (c: Ctx) => { c.beginPath(); c.moveTo(-60, -H.hz - 80); c.lineTo(D + 170, -H.hz - 80); c.lineTo(D + 170, gy); c.lineTo(D + 34 * B, gy); c.ellipse(D, gy, 34 * B, 10 * B, 0, 0, PI); c.lineTo(ox + 30 * B, gy); c.ellipse(ox, gy, 30 * B, 9 * B, 0, 0, PI); c.lineTo(-60, gy); c.closePath(); c.clip(); };
  const flame = (c: Ctx, x: number, y: number, hh: number, a: number, n: number) => { if (hh < 3) return; c.save(); c.translate(x, y); c.rotate(a); c.drawImage(A.fire[((n % 6) + 6) % 6], -hh * 0.29, -hh, hh * 0.58, hh * 1.04); c.restore(); };
  // two burning seals: where it comes from and where it goes
  const seal = (X: number, r: number, d0: number, d: number) => { draw(d0, d, (c, k) => { const e = EZ.back(clip(k * 5)) * (1 - go(k, 0.82, 0.18)); if (e <= 0) return; c.fillStyle = "#1c0204"; c.beginPath(); c.ellipse(X, gy, r * e, r * 0.29 * e, 0, 0, TAU); c.fill(); c.strokeStyle = "#ffb824"; c.lineWidth = 2.4; c.stroke(); c.strokeStyle = "#e4481a"; c.lineWidth = 1.6; c.beginPath(); c.ellipse(X, gy, r * 1.22 * e, r * 0.36 * e, 0, 0, TAU); c.stroke(); for (let i = 0; i < 7; i++) { const a = PI + ((i + 0.5) / 7) * PI; flame(c, X + cos(a) * r * 1.05 * e, gy + sin(a) * r * 0.3 * e + 1, (13 + rand(i) * 9) * e, 0, floor(H.t * 14) + i); } }, 1, false); draw(d0, d, (c, k) => { const e = clip(k * 5) * (1 - go(k, 0.82, 0.18)); for (let i = 0; i < 5; i++) { const a = ((i + 0.5) / 5) * PI; flame(c, X + cos(a) * r * 1.05 * e, gy + sin(a) * r * 0.3 * e + 2, (9 + rand(i + 9) * 7) * e, 0, floor(H.t * 14) + i * 2); } }, 3, false); };
  seal(mx + q * ox, 30 * B, 0, 1.0); seal(tx, 34 * B, HIT - 0.12, 0.8);
  T(0, () => { H.shake(5); H.tween(me, { sy: 0.9, sx: 1.08 }, 0.1); H.tween(me, { sy: 1.05, sx: 0.98, lift: 6 }, 0.22, "back", 0.1); m.rubble(mx + q * ox, gy, 10, 150, ["#3c0c08", "#a81a10", "#ffb824"]); }); T(0.52, () => H.tween(me, { rot: q * 0.2, x: q * 8 }, 0.14, "in")); T(HIT + 0.2, () => H.tween(me, { rot: 0, x: 0, lift: 0, sy: 1, sx: 1 }, 0.35, "io"));
  // the serpent
  const at = (c: Ctx) => { c.translate(mx, 0); c.scale(q, 1); };
  draw(0.02, 1.36, (c, _, p0) => { const p = p0 + 0.02, U = head(p); at(c); for (let i = 0; i < 9; i++) { const u = U - i * 24; if (u < RISE - 10 || u > hitAt + 20) continue; const [x, y] = on(u, p); glow(c, x, y, (44 - i * 2.6) * B, h.lo, 0.7); } }, 1);
  draw(0.02, 1.36, (c, _, p0) => { const p = p0 + 0.02, U = head(p), n = floor(H.t * 16); at(c); floorClip(c); const thick = (i: number) => R0 * Math.pow(clip((LEN - (U - i)) / LEN), 0.62) * (1 + 0.06 * sin(i * 0.09 - p * 16));
    for (let i = floor((U - LEN) / 9) * 9 + 9; i < U - 12; i += 9) { if (i < 60) continue; const [x, y, a] = on(i, p), r = thick(i); flame(c, x + sin(a) * r * 0.72, y - cos(a) * r * 0.72, r * (1.5 + rand(i) * 0.7), a - 0.72 + sin(H.t * 9 + i) * 0.12, n + i / 9); }
    for (let i = floor((U - LEN) / 2) * 2; i < U - 6; i += 2) { if (i < 40) continue; const [x, y, a] = on(i, p), r = thick(i); c.save(); c.translate(x, y); c.rotate(a); c.drawImage(A.body, (((i * 2) % 36) + 36) % 36, 0, 5, 64, -1.4, -r, 3.4, r * 2); c.restore(); }
    const [x, y, a] = on(U, p); c.save(); c.translate(x, y); c.rotate(a); c.scale(z, z); for (let i = 0; i < 4; i++) flame(c, -30 + i * 9, -8 - i * 8, 46 - i * 5, -1.15 + i * 0.12 + sin(H.t * 11 + i) * 0.1, n + i * 2); c.drawImage(A.heads[p < 0.4 ? 2 : p < 0.48 ? 1 : p < HIT - 0.01 ? 0 : p < HIT + 0.05 ? 1 : 2], -NX, -NY); c.restore(); }, 3, false);
  for (let i = 0; i < 22; i++) T(0.08 + i * 0.034, () => { const [x, y] = on(head(0.08 + i * 0.034) - 20, 0); m.add({ x: mx + q * x + (random() - 0.5) * 22, y: y + (random() - 0.5) * 16, vx: -q * 30, vy: -30 - random() * 50, life: 0.7, s: 1.6 + random() * 2.4, col: i % 3 ? "#ff8a24" : "#ffe868" }); });
  // through them, and the floor goes up
  T(HIT, () => {
    H.shake(13); H.flash("#ffd070", 0.4, 0.28); them.flash = 1; H.tween(them, { flash: 0 }, 0.2); them.burn = 1; m.burst(tx, ty, 24, 230, h); m.rubble(tx, gy, 18, 230, ["#3c0c08", "#a81a10", "#ff8c30", "#ffd070"]); H.tween(them, { sy: 0.8, sx: 1.16 }, 0.06); H.tween(them, { lift: 46, rot: q * 0.35, sy: 1.08, sx: 0.96 }, 0.26, "out", 0.1); H.tween(them, { lift: 0, rot: 0, sy: 1, sx: 1 }, 0.24, "in", 0.52); H.later(0.76, () => { H.shake(5); m.smoke(tx, gy, 8, 100, "#3c1410"); });
    draw(-P, 0.45, (c, k) => { const e = EZ.out(k); ring(c, tx, gy, 34 + 96 * e, 10 + 25 * e, h.mid, 9 * (1 - k)); ring(c, tx, gy, 20 + 70 * e, 6 + 18 * e, h.hi, 5 * (1 - k)); }, 1);
  });
  const wall = (front: boolean) => (c: Ctx, k: number, p: number) => { const n = floor(H.t * 15), up = EZ.out(clip(p / 0.16)) * (1 - EZ.in(go(k, 0.5, 0.5))); for (let i = 0; i < 7; i++) { const a = (front ? 0 : PI) + ((i + 0.5) / 7) * PI, d = 1 - Math.abs(i - 3) * 0.13; flame(c, tx + cos(a) * 34 * B, gy + sin(a) * 9 + 3, (front ? 62 : 158) * B * up * d * (0.82 + rand(i + n) * 0.3), cos(a) * 0.1, n + i * 2); } };
  draw(HIT + 0.05, 0.74, (c, k, p) => { const a = pulse(p, 0, 0.7, 0.12); glow(c, tx, gy - 50, 84 * B, h.lo, a, 120); void k; }, 1); draw(HIT + 0.05, 0.74, wall(false), 1, false); draw(HIT + 0.05, 0.74, wall(true), 4, false);
  return { land: P + HIT, end: P + 1.68 };
}
