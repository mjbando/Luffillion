import { bayer, clamp, Fb, noise, px, ramp, type Ramp } from "../abyss/engine";
import { EZ, PI, TAU, bolt, clip, cos, floor, glow, go, max, min, mix, pulse, rand, random, ring, seal, sin, type Ctx, type Hue } from "../raid/fx";
import { Sculpt, toCanvas } from "../raid/sculpt";
import type { Img } from "./art";
import { FRUITS } from "./data";
import type { Hall, Side } from "./hall";

/** The two rarest finishers. One idea each, no longer than any other fruit's: the care goes into the drawing and the hit. */
type Mats = Record<number, [Ramp, number, number, number]>;
interface Nika { fist: Img; arm: Img; puff: Img[] }
interface Claw { back: Img; front: Img }
let nika: Nika | null = null, claws: Claw[] | null = null;
/** Paints what a finisher needs ahead of time, so the first one never stutters. */
export function prepare(id: "joy" | "akuma") { if (id === "joy") nika ??= { fist: makeFist(), arm: makeArm(), puff: [3, 11, 27].map(makePuff) }; else claws ??= [0, 0.4, 0.75, 1].map(makeClaw); }

const INK = px("#2a1030"), SKIN = ramp("#6c4a8c", "#a886c4", "#dcc4ec", "#fbf0fb", "#ffffff"), WISP = ramp("#8a78c0", "#b8a8e4", "#e0d8fa", "#fbf8ff", "#ffffff"), GILT = ramp("#6a2c0c", "#b4640f", "#f0a828", "#ffdc68", "#fffbe0");
const curl = (f: Fb, x: number, y: number, r: number, c: number, turns = 1.6, a0 = 0, w = 1.3) => { for (let i = 0; i < 90; i++) { const u = i / 90, a = a0 + u * TAU * turns; f.disc(x + Math.cos(a) * u * r, y + Math.sin(a) * u * r, w, w, () => c); } };
/** A smooth tapering tube bent through three points, one solid piece however many beads it is made of. */
function tube(s: Sculpt, [a, b, c]: number[][], r0: number, r1: number, z0: number, mat: number, z1 = z0, pow = 1) { const id = s.n + 1, n = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) + Math.hypot(c[0] - b[0], c[1] - b[1])); for (let i = 0; i <= n; i++) { const u = i / n, v = 1 - u, r = max(0.7, mix(r0, r1, u ** pow)); s.n = id - 1; s.ell(v * v * a[0] + 2 * u * v * (2 * b[0] - (a[0] + c[0]) / 2) + u * u * c[0], v * v * a[1] + 2 * u * v * (2 * b[1] - (a[1] + c[1]) / 2) + u * u * c[1], r, r, mix(z0, z1, u), r, mat); } }
/** A white rubber fist seen side on: knuckles, folded fingers, the thumb across them, a wreath of cloud at the wrist. */
function makeFist() {
  const s = new Sculpt(210, 164), M: Mats = { 1: [SKIN, 0.05, 0, 0.32], 2: [WISP, 0.06, 0, 0.3], 3: [GILT, 0.08, 0, 0.7] };
  for (let i = 0; i < 40; i++) s.ell(i * 1.6, 82, 14, 24 + i * 0.1, 0, 22, 1);
  s.ell(104, 80, 47, 55, 4, 34, 1); s.ell(126, 58, 34, 40, 10, 30, 1);
  for (let i = 0; i < 4; i++) { const y = 37 + i * 27, o = [0, 8, 7, -2][i]; tube(s, [[122, y - 1], [146 + o, y - 3], [168 + o, y]], 14, 15.5, 22, 1, 28); tube(s, [[176 + o, y - 3], [181 + o, y + 3], [174 + o, y + 6]], 13, 12, 30, 1); tube(s, [[162 + o, y + 5], [150 + o * 0.7, y + 5], [138 + o * 0.6, y + 4]], 11.5, 10.5, 44, 1); }
  tube(s, [[82, 134], [98, 126], [118, 121]], 20, 16, 50, 1, 58); tube(s, [[118, 121], [134, 119], [149, 111]], 16.5, 12, 60, 1, 64);
  for (let i = 0; i < 9; i++) { const u = i / 8 - 0.5; s.ell(56 - Math.cos(u * PI) * 5 + (i % 2) * 7, 82 + u * 86, 15, 13.5, 46 - Math.abs(u) * 40, 14, 2); }
  for (let i = 0; i < 2; i++) for (let j = 0; j <= 40; j++) { const u = j / 40 - 0.5; s.n = 700 + i; s.ell(31 - i * 11 + Math.cos(u * PI) * 5, 82 + u * 54, 3.4, 3.4, 34, 4, 3); }
  const f = s.render(M, { rim: px("#fff4c8"), ink: INK, top: 0.8, under: 0.28 });
  curl(f, 96, 62, 19, px("#b08ccc"), 1.9, 1.2, 1.6); f.disc(150, 107, 7, 5.4, (nx, ny) => px(Math.hypot(nx, ny) > 0.8 ? "#a886c4" : ny < -0.2 ? "#ffffff" : "#ffe4ee"));
  for (let i = 0; i < 4; i++) { const y = 37 + i * 27, o = [0, 8, 7, -2][i]; for (let j = 0; j < 7; j++) { f.set(164 + o - (j > 1 && j < 5 ? 1 : 0), y - 12 + j, px("#a886c4")); f.set(170 + o - (j > 1 && j < 5 ? 1 : 0), y - 12 + j, px("#a886c4")); } }
  for (let y = 0; y < 164; y++) for (let x = 0; x < 3; x++) f.d[y * 210 + x] = 0; return toCanvas(f);
}
/** One turn of the arm, drawn so it repeats without a seam. */
function makeArm() { const W = 24, H = 50, f = new Fb(W, H); for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const v = (y - 24.5) / 23.5; if (Math.abs(v) > 1) continue; if (Math.abs(v) > 0.955) { f.set(x, y, INK); continue; } const li = 0.62 - v * 0.42 + Math.pow(max(0, 1 - Math.abs(v + 0.42) * 3), 2) * 0.35 + (v > 0.7 ? 0.1 : 0) - (Math.sin(((x + v * v * 7) / W) * TAU) > 0.93 ? 0.1 : 0); f.set(x, y, SKIN[min(4, max(0, floor(clamp(li + bayer(x, y) * 0.16) * 5)))]); } return toCanvas(f); }
function makePuff(seed: number) { const s = new Sculpt(72, 46); for (let i = 0; i < 8; i++) { const u = i / 7, r = 7 + 10 * Math.sin(u * PI) * (0.8 + rand(seed + i) * 0.4); s.ell(11 + u * 50, 30 - r * 0.5 + rand(seed + i * 3) * 4, r, r * 0.92, rand(seed * 2 + i) * 8, r, 1); } const f = s.render({ 1: [WISP, 0.06, 0, 0.3] }, { rim: px("#ffffff"), ink: px("#7a68b4"), top: 0.95, under: 0.12 }); curl(f, 30, 24, 7, px("#b8a8e4"), 1.5, seed, 1); return toCanvas(f); }

const HIDE = ramp("#12030e", "#2e0a1e", "#5a1430", "#8c2040", "#c23a4e", "#f0806c"), HORN = ramp("#2c1a26", "#6a4a50", "#b09482", "#ecdcc0", "#fffaf0"), GOLD = ramp("#3a1606", "#8a460c", "#d08c1c", "#ffcf54", "#fff8d0");
/** His hand, palm toward us, in two sheets so that whoever it catches sits between them. `k` closes the fingers. */
function makeClaw(k: number): Claw {
  const W = 176, H = 230, C = 88, M: Mats = { 1: [HIDE, 0.22, 0, 0.3], 2: [HORN, 0.12, 6, 0.5], 3: [GOLD, 0.1, 0, 0.8], 4: [HIDE, 0.24, 8, 0.2] }, B = new Sculpt(W, H), F = new Sculpt(W, H), L = { rim: px("#ff4a5e"), ink: px("#060104"), top: 0.62, under: 0.5 };
  for (let i = 0; i < 26; i++) B.ell(C, 134 + i * 4, 19 + i * 0.32, 8, 0, 18, 1); B.ell(C, 110, 41, 34, 4, 22, 1); B.ell(C - 20, 124, 19, 20, 18, 12, 1); B.ell(C + 22, 122, 17, 18, 18, 12, 1);
  B.mirror((d) => { for (let j = 0; j < 3; j++) tube(B, [[C + d * (4 + j * 7), 140], [C + d * (5 + j * 7), 184], [C + d * (6 + j * 9), 229]], 3.2, 4, 17 - j * 3, 1); });
  for (const [y, r] of [[152, 4.4], [163, 3]] as const) B.limb([[C - 23, y - 3], [C, y + 5], [C + 23, y - 3]], r, r, 32, 3); B.ell(C, 158, 6, 7, 38, 5, 3);
  [[-34, 92, -1.35, 0.88], [-12, 82, -1.7, 1.06], [12, 82, -1.44, 1.08], [34, 92, -1.1, 0.92]].forEach(([bx, by, , len], i) => { const sd = bx < 0 ? -1 : 1, b = [C + bx, by], m = [C + bx * mix(1.55, 1.34, k), mix(by - 34 * len, by - 27 * len, k)], e = [C + mix(bx * 1.9 + sd * 3, bx * 0.98, k), mix(by - 58 * len, by - 9, k)], t = [C + mix(bx * 2.05, bx * 0.5 + sd * 2, k), mix(by - 76 * len, by + 12, k)], S = k > 0.5 ? F : B, z = k > 0.5 ? 30 : 14;
    tube(B, [b, [(b[0] + m[0]) / 2 + sd * 2, (b[1] + m[1]) / 2], m], 11.5, 9, 12, 1); B.ell(m[0], m[1], 10.5, 10, 16, 9, 1); if (S === F) F.ell(m[0], m[1], 10.5, 10, z - 6, 9, 1); tube(S, [m, [(m[0] + e[0]) / 2 + sd * 3 * k, (m[1] + e[1]) / 2], e], 8.6, 6.8, z, 1); S.ell(e[0], e[1], 7.6, 7.4, z + 6, 7, 1); tube(S, [e, [mix(e[0], t[0], 0.5) + sd * 2, mix(e[1], t[1], 0.5)], t], 6, 1.2, z + 12, 2, z + 12, 0.8); if (i === 1 || i === 2) S.limb([[mix(m[0], e[0], 0.45) - 8, mix(m[1], e[1], 0.45)], [mix(m[0], e[0], 0.45) + 8, mix(m[1], e[1], 0.45) + 1]], 2.6, 2.6, z + 14, 3); });
  const T = k > 0.5 ? F : B, a = [C - 30, 124], b = [mix(C - 60, C - 50, k), mix(102, 106, k)], c = [mix(C - 72, C - 30, k), mix(74, 95, k)], d = [mix(C - 74, C - 6, k), mix(50, 100, k)]; tube(B, [a, [(a[0] + b[0]) / 2 - 2, (a[1] + b[1]) / 2 + 3], b], 14, 10.5, 16, 1); B.ell(b[0], b[1], 11, 10.5, 18, 9, 1); if (T === F) F.ell(b[0], b[1], 11, 10.5, 24, 9, 1); tube(T, [b, [(b[0] + c[0]) / 2 - 3, (b[1] + c[1]) / 2 - 2], c], 9.6, 7.4, 30, 1); tube(T, [c, [(c[0] + d[0]) / 2, (c[1] + d[1]) / 2 - 2], d], 6.4, 1.2, 44, 2, 44, 0.8);
  const f = B.render(M, L); // an eye in the palm
  for (let y = -12; y <= 12; y++) for (let x = -20; x <= 20; x++) { const hh = 10.5 * (1 - (x / 19) ** 2), X = C + x, Y = 111 + y; if (Math.abs(y) > hh + 1.6 || Math.abs(x) > 19) continue; const r = Math.hypot(x, y); f.set(X, Y, Math.abs(y) > hh ? px("#060104") : r < 8.6 ? (Math.abs(x) < 1.7 ? px("#060104") : r < 5.6 ? px("#ffd24c") : px("#ff2a3c")) : px(y < -4 ? "#c88c78" : "#ffeccc")); } f.set(C - 4, 107, px("#ffffff")); f.set(C - 3, 107, px("#ffffff"));
  return { back: toCanvas(f), front: toCanvas(F.render(M, L)) };
}

/** `land` is when it hits; `end` is when the fight may go on. */
export function celestialMove(H: Hall, id: "joy" | "akuma", s: Side, awake: boolean, P: number): { land: number; end: number } {
  prepare(id); const h: Hue = FRUITS[id].hue, o: Side = s === "you" ? "foe" : "you", me = H.P(s), them = H.P(o), sd = s === "you" ? -1 : 1, q = -sd, [mx, my] = H.heart(s), [tx, ty] = H.heart(o), gy = 54, B = awake ? 1.15 : 1, m = H.motes;
  const T = (d: number, f: () => void) => H.later(P + d, f), draw = (d0: number, d: number, f: (c: Ctx, k: number, p: number) => void, z = 3, add = true) => H.play(d, f, { delay: P + d0, z, add });

  if (id === "joy") { // GIANT'S LAUGH: the arm winds up behind the shoulder, snaps across the room, and springs home
    const A = nika!, HIT = 0.8, z1 = 0.62 * B, sx0 = mx + q * 10, sy0 = my - 4, ax = mx + sd * 16, ay = my - 66, bx = tx - q * 58 * z1, by = ty - 2, aim = Math.atan2(by - sy0, (bx - sx0) * q);
    T(0, () => { H.tween(me, { sx: 1.14, sy: 0.86 }, 0.1); H.tween(me, { sx: 0.94, sy: 1.08, rot: sd * 0.2, x: sd * 6 }, 0.4, "out", 0.1); }); T(0.6, () => { H.tween(me, { rot: q * 0.26, x: q * 12, sx: 1.06, sy: 0.95 }, 0.12, "in"); H.tween(me, { rot: 0, x: 0, sx: 1, sy: 1 }, 0.4, "back", 0.36); });
    const shawl = (front: boolean) => (c: Ctx, k: number, p: number) => { const a0 = EZ.back(clip(p / 0.22)) * (1 - go(k, 0.88, 0.12)); for (let i = 0; i < 8; i++) { const a = i * 0.785 + p * 3.2; if (sin(a) > 0 !== front) continue; const im = A.puff[i % 3], z = (0.36 + 0.05 * sin(p * 6 + i)) * a0, x = mx + me.x + cos(a) * 25, y = my - 7 + sin(a) * 6 - 3 * sin(p * 5 + i); c.drawImage(im, x - 36 * z, y - 23 * z, 72 * z, 46 * z); } }; draw(0.02, 1.62, shawl(false), 1, false); draw(0.02, 1.62, shawl(true), 3, false);
    draw(0.06, 1.3, (c, _, p0) => { const p = p0 + 0.06, wind = EZ.back(clip((p - 0.06) / 0.38)), out = EZ.in(go(p, 0.6, HIT - 0.6)), home = go(p, HIT + 0.16, 0.36), back = home > 0 ? 1 - (1 - home) ** 3 : 0, sh = p > 0.34 && p < 0.6 ? sin(p * 95) * 1.4 : 0, fly = out * (1 - back);
      const cx = mix(sx0, ax, wind), cy = mix(sy0, ay, wind), X = mix(cx, bx, fly) + sh, Y = mix(cy, by, fly) - sin(clip(out) * PI) * 8 * (1 - back), z = mix(0.2, 0.46, wind) * B * (1 - fly) + z1 * fly, gone = 1 - go(home, 0.86, 0.14), ang = mix(-1.05 - 0.5 * wind * (1 - out), aim, clip(out * 1.3)) * (1 - back) + -0.4 * back, press = pulse(p, HIT, HIT + 0.17, 0.04);
      const dx = (X - sx0) * q, dy = Y - sy0, L = Math.hypot(dx, dy) - 6 * z, a = Math.atan2(dy, dx), wob = p > HIT ? sin(p * 46) * 9 * max(0, 1 - (p - HIT) / 0.42) : 0; c.save(); c.globalAlpha = gone; c.translate(sx0, sy0); c.scale(q, 1);
      c.save(); c.rotate(a); const n = Math.ceil(L / 3); for (let i = 0; i < n; i++) { const u = i / n, r = mix(8, 25 * z, 0.25 + 0.75 * u), bow = sin(u * PI) * (wob + (1 - out) * -14 * wind); c.drawImage(A.arm, (i * 3) % 24, 0, 3, 50, i * 3, bow - r, 3.6, r * 2); } c.restore();
      c.translate(dx, dy); c.rotate(ang); c.scale(z * (1 - press * 0.2), z * (1 + press * 0.13)); if (out > 0.05 && out < 1) for (let i = 0; i < 3; i++) { c.save(); c.globalAlpha = gone * (0.34 - i * 0.1); c.drawImage(A.fist, -62 - (i + 1) * 46, -82); c.restore(); } c.drawImage(A.fist, -62, -82); c.restore(); }, 4, false);
    draw(0.12, 0.46, (c, k) => { for (let i = 0; i < 3; i++) { const u = (k * 1.5 + i / 3) % 1; c.globalAlpha = sin(u * PI) * 0.8; c.beginPath(); c.ellipse(ax, ay, 46 * (1 - u) + 10, 40 * (1 - u) + 9, 0, i * 2 + k * 9, i * 2 + k * 9 + 2.2); c.strokeStyle = i % 2 ? "#ffffff" : h.mid; c.lineWidth = 2.6; c.stroke(); } }, 3);
    T(HIT, () => { H.shake(11); H.flash("#fff4d0", 0.3, 0.22); m.burst(tx, ty, 18, 210, h, {}, q > 0 ? 0 : PI, 2.4); them.flash = 1; H.tween(them, { flash: 0 }, 0.16); H.tween(them, { sx: 0.5, sy: 1.2, x: q * 6 }, 0.05, "out"); H.tween(them, { sx: 1.25, sy: 0.8, x: q * 20, rot: q * 0.5, lift: 26 }, 0.16, "out", 0.16); H.tween(them, { sx: 1, sy: 1, x: 0, rot: 0 }, 0.34, "io", 0.34); H.tween(them, { lift: 0 }, 0.2, "in", 0.34);
      draw(-P, 0.42, (c, k) => { const e = EZ.out(k); ring(c, tx - q * 6, ty, 22 + 34 * e, 40 + 62 * e, "#ffffff", 7 * (1 - k)); ring(c, tx - q * 2, ty, 12 + 22 * e, 26 + 46 * e, h.mid, 5 * (1 - k)); }, 3);
      draw(-P, 0.6, (c, k) => { for (let i = 0; i < 6; i++) { const a = (i / 6) * TAU + 0.4, r = 26 + 44 * EZ.out(k), z = 0.44 * (1 - k * 0.5); c.globalAlpha = 1 - go(k, 0.55, 0.45); c.drawImage(A.puff[i % 3], tx + cos(a) * r * 0.75 - 36 * z, ty + sin(a) * r - 23 * z, 72 * z, 46 * z); } }, 4, false); });
    return { land: P + HIT, end: P + 1.72 };
  }

  // DOMI REVERSI: a hand comes up through the seal, turns them over, and puts them down hard
  const A = claws!, UP = 0.24, SHUT = 0.56, HIT = 1.14, z = 0.94 * B, lift = min(78, H.hz * 0.42), hold = (p: number) => (p < SHUT ? 0 : p < HIT - 0.13 ? EZ.back(clip((p - SHUT - 0.06) / 0.3)) * lift : lift * (1 - EZ.in(go(p, HIT - 0.13, 0.13))));
  T(0, () => { H.tween(H.st, { dark: 0.08 }, 0.25); H.tween(me, { lift: 10 }, 0.4, "out"); }); draw(0, 1.72, (c, k, p) => { const a = 1 - go(k, 0.78, 0.22), open = EZ.back(clip(p / 0.3)); c.save(); c.globalCompositeOperation = "source-over"; c.globalAlpha = 0.92 * a; c.fillStyle = "#0a0106"; c.beginPath(); c.ellipse(tx, gy, 40 * open * B, 11.5 * open * B, 0, 0, TAU); c.fill(); c.restore(); seal(c, tx, gy, 66 * B * max(0.01, open), 0.29, p * 0.9, clip(p / 0.3), h, a); }, 1);
  const place = (c: Ctx, p: number, im: Img, fade: number) => { const rise = EZ.back(go(p, UP, 0.24)), Y = ty - hold(p) + (1 - rise) * 190, quake = p > SHUT && p < SHUT + 0.12 ? sin(p * 120) * 1.6 : 0; c.beginPath(); c.moveTo(tx - 140, -H.hz - 60); c.lineTo(tx + 140, -H.hz - 60); c.lineTo(tx + 140, gy); c.lineTo(tx + 40 * B, gy); c.ellipse(tx, gy, 40 * B, 11 * B, 0, 0, PI); c.lineTo(tx - 140, gy); c.closePath(); c.clip(); c.globalAlpha = fade; c.translate(tx + quake, Y); c.scale(q, 1); c.drawImage(im, -88 * z, -84 * z, 176 * z, 230 * z); };
  const which = (p: number) => A[p < SHUT - 0.08 ? 0 : p < SHUT - 0.04 ? 1 : p < SHUT ? 2 : p < HIT + 0.1 ? 3 : 0], D = HIT + 0.34 - UP, fade = (p: number) => 1 - go(p, HIT + 0.12, 0.22);
  draw(UP, D, (c, _, p0) => { const p = p0 + UP; glow(c, tx, ty - hold(p), 74 * B, h.mid, 0.5 * fade(p)); c.globalCompositeOperation = "source-over"; place(c, p, which(p).back, fade(p)); }, 1); draw(UP, D, (c, _, p0) => { const p = p0 + UP; place(c, p, which(p).front, fade(p)); }, 3, false);
  T(UP, () => { H.shake(6); m.rubble(tx, gy, 16, 170, ["#1c0612", "#5e152c", "#ff2450"]); }); T(SHUT, () => { H.shake(8); H.tween(them, { sx: 0.82, sy: 0.94 }, 0.05); draw(-P, 0.3, (c, k) => ring(c, tx, ty, 30 + 40 * EZ.out(k), 30 + 40 * EZ.out(k), h.hi, 4 * (1 - k)), 3); });
  T(SHUT + 0.06, () => { H.tween(them, { lift }, 0.3, "back"); H.tween(them, { rot: q * PI }, 0.3, "io", 0.06); }); T(HIT - 0.13, () => H.tween(them, { lift: 0 }, 0.13, "in"));
  for (let i = 0; i < 7; i++) draw(SHUT + 0.1 + i * 0.035, 0.42, (c, k) => { const e = EZ.io(k), x = mix(tx, mx, e), y = mix(ty - lift * 0.8, my, e) - sin(k * PI) * (22 + rand(i) * 26); for (let j = 0; j < 4; j++) glow(c, x + j * q * 5, y + j * 1.5, 11 - j * 2, j ? h.mid : "#ffd8a0", 0.95 - j * 0.2); }, 4);
  T(HIT, () => { H.shake(13); H.flash(h.mid, 0.32, 0.25); m.rubble(tx, gy, 26, 250, ["#1c0612", "#5e152c", "#ff2450", "#ffb080"]); m.smoke(tx, gy, 10, 150, "#1c0610"); them.flash = 1; H.tween(them, { flash: 0 }, 0.18); H.tween(H.st, { dark: 0 }, 0.4); H.tween(me, { lift: 0 }, 0.3, "io", 0.2); H.tween(them, { sy: 0.62, sx: 1.25 }, 0.05); H.tween(them, { sy: 1, sx: 1 }, 0.2, "back", 0.1); H.tween(them, { lift: 30 }, 0.16, "out", 0.2); H.tween(them, { rot: q * TAU }, 0.32, "io", 0.2); H.tween(them, { lift: 0 }, 0.16, "in", 0.36);
    draw(-P, 0.5, (c, k) => { const e = EZ.out(k); ring(c, tx, gy, 50 + 90 * e, 14 + 24 * e, h.hi, 7 * (1 - k)); ring(c, tx, gy, 30 + 74 * e, 9 + 19 * e, h.mid, 9 * (1 - k)); }, 1); draw(-P, 0.26, (c, k) => { c.globalAlpha = 1 - k; const n = floor(k * 5); for (let i = 0; i < 5; i++) { const a = PI + ((i + 0.5) / 5) * PI; bolt(c, tx, gy - 4, tx + cos(a) * 78, gy - 4 + sin(a) * 60, n + i * 7, { lo: "#2c0010", mid: "#ff2450", hi: "#ffd8c0" }, 1, 1); } }, 4); }); T(HIT + 0.56, () => { them.rot = 0; });
  for (let i = 0; i < 18; i++) T(HIT + 0.1 + i * 0.012, () => m.add({ x: tx + (random() - 0.5) * 70, y: ty - random() * 40, vy: -40 - random() * 60, life: 0.7, s: 1.8 + random() * 2.2, col: i % 3 ? "#ff2450" : "#2a0612" }));
  return { land: P + HIT, end: P + 1.95 };
}
