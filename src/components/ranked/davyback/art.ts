import { clamp, Fb, fbm, noise, px, ramp, seeded, tone, type Ramp } from "../abyss/engine";
import { Sculpt, toCanvas } from "../raid/sculpt";

/** Everything painted for the festival: ships, rafts, the long island, tents, crowds, the ball field and the boxing ring. */
type Img = HTMLCanvasElement;
const WOOD = ramp("#1c0c08", "#3a1a10", "#5e2e18", "#8a4a24", "#b46c34", "#d89a54", "#f4cc88"), DARK = ramp("#120a14", "#24142a", "#3a2240", "#56345a", "#7a5078"), GOLD = ramp("#3a1a06", "#7a3e0a", "#b8700e", "#eaa21e", "#ffd050", "#fff0a0"), CLOTH = ramp("#7c6a5a", "#a8947a", "#d2bc98", "#efdcb8", "#fff6de");
export const SIDES = {
  you: { cloth: ramp("#4a0a14", "#7c1420", "#b4242c", "#e0483c", "#ff8258", "#ffc090"), trim: "#ffd050", hue: "#ff5a48" },
  foe: { cloth: ramp("#06283c", "#0c4a62", "#127a8c", "#22b0b0", "#6ae0d0", "#c4fff0"), trim: "#e8f4ff", hue: "#2cd0c8" },
};
const K = px("#0c0614");
function skull(f: Fb, x: number, y: number, s: number, ink = K, bone = px("#fff6de"), fox = false) {
  const B = (a: number, b: number, w: number, h: number, c: number) => f.rect(Math.round(x + a * s), Math.round(y + b * s), Math.max(1, Math.round(w * s)), Math.max(1, Math.round(h * s)), c);
  for (const k of [-1, 1]) { f.line(x - k * 11 * s, y - 8 * s, x + k * 11 * s, y + 9 * s, bone, Math.max(2, Math.round(3 * s))); for (const q of [-1, 1]) { f.disc(x + k * 11 * s, y + q * 8.5 * s, 2.4 * s, 2.4 * s, () => bone); } }
  if (fox) for (const k of [-1, 1]) for (let j = 0; j < 7 * s; j++) f.rect(Math.round(x + k * (6 - (j / s) * 0.35) * s - (k < 0 ? 0 : 2 * s)), Math.round(y - 14 * s + j), Math.max(1, Math.round(j * 0.5)), 1, bone);
  f.disc(x, y - 2 * s, 8 * s, 7.4 * s, () => bone); B(-5, 3, 10, 5, bone); for (const k of [-1, 1]) f.disc(x + k * 3.4 * s, y - 1.5 * s, 2.3 * s, 2.6 * s, () => ink); B(-0.6, 2, 1.4, 1.6, ink); for (let j = -2; j <= 2; j++) B(j * 2 - 0.3, 5, 0.8, 3, ink);
}
/** A galleon seen from the side, facing right. Sails come apart so they can fill with wind. */
export function makeShip(side: keyof typeof SIDES) {
  const W = 200, H = 96, f = new Fb(W, H), C = SIDES[side].cloth, trim = px(SIDES[side].trim), top = (x: number) => { const t = x / W; return 40 - Math.max(0, 0.24 - t) * 110 - Math.pow(Math.max(0, t - 0.7), 1.6) * 92; }, bot = (x: number) => { const t = x / W; return 94 - Math.pow(Math.abs(t - 0.46) / 0.54, 3) * 40; };
  for (let x = 4; x < W - 8; x++) { const a = Math.round(top(x)), b = Math.round(bot(x)); for (let y = a; y <= b; y++) { const v = (y - a) / (b - a), plank = Math.floor((y - a) / 5.2), seam = (y - a) % 5.2 < 1 || (Math.floor(x + plank * 23) % 46 === 0); let li = 0.66 - v * 0.42 + (fbm(x * 0.09, y * 0.5, 3) - 0.5) * 0.34 - (seam ? 0.2 : 0) + ((y - a) % 5.2 > 4 ? 0.07 : 0); if (x < 10 || x > W - 16) li -= 0.12; f.set(x, y, tone(v > 0.76 ? DARK : WOOD, clamp(v > 0.76 ? li + 0.3 : li), x, y)); }
    for (let j = 0; j < 4; j++) f.set(x, a + j, j === 0 ? GOLD[5] : j === 3 ? K : tone(GOLD, 0.62 - j * 0.14, x, a + j)); // rail
    for (let j = 0; j < 7; j++) f.set(x, a + 13 + j, j === 0 || j === 6 ? trim : tone(C, 0.66 - j * 0.06 + noise(x * 0.3, j) * 0.1, x, a + 13 + j)); // painted band
  }
  for (let i = 0; i < 6; i++) { const x = 48 + i * 21, y = Math.round(top(x)) + 27; f.rect(x - 6, y - 5, 12, 11, K); f.rect(x - 5, y - 4, 10, 9, DARK[1]); f.disc(x + 1, y + 0.5, 4.4, 4.4, (nx, ny, X, Y) => tone(ramp("#0a0c16", "#222a3c", "#4a5870", "#8ea2bc"), clamp(0.6 - nx * 0.25 - ny * 0.4), X, Y)); f.disc(x + 1, y + 0.5, 2.1, 2.1, () => K); f.rect(x - 7, y - 7, 14, 2, GOLD[3]); }
  for (let i = 0; i < 3; i++) for (let j = 0; j < 2; j++) { const x = 12 + i * 11, y = Math.round(top(x + 4)) + 22 + j * 13; f.rect(x, y, 8, 9, K); f.rect(x + 1, y + 1, 6, 7, px("#ffb93c")); f.rect(x + 1, y + 1, 6, 3, px("#fff0a0")); f.rect(x + 3, y + 1, 1, 7, WOOD[1]); f.rect(x - 1, y + 9, 10, 1, GOLD[4]); }
  // figurehead: a carved gold beast for each side
  const s = new Sculpt(46, 44), G: Record<number, [Ramp, number, number, number]> = { 1: [GOLD, 0.12, 0, 0.5], 2: [C, 0.12, 4, 0.2], 3: [ramp("#fff6de", "#fff6de"), 0, 0, 0] };
  s.limb([[2, 40], [14, 30], [22, 20]], 9, 8, 0, 1); s.ell(26, 17, 11, 10, 6, 10, 1); if (side === "you") { for (let i = 0; i < 9; i++) { const a = (i / 9) * 6.28; s.limb([[24 + Math.cos(a) * 8, 17 + Math.sin(a) * 8], [24 + Math.cos(a) * 15, 17 + Math.sin(a) * 15]], 4.4, 1, 0, 2); } s.ell(34, 20, 6, 5, 12, 6, 1); } else { s.limb([[28, 18], [38, 21], [45, 24]], 6, 1.6, 12, 1); for (const k of [0, 9]) s.limb([[20 + k, 12], [18 + k, 3], [17 + k, -2]], 5, 0.8, 8, 2); }
  const fh = s.render(G, { rim: px("#fff0a0"), top: 0.62, under: 0.2 }); fh.rect(side === "you" ? 29 : 28, 14, 4, 3, K); fh.set(side === "you" ? 31 : 30, 14, px("#ffffff")); if (side === "you") fh.line(32, 24, 39, 22, K);
  const hull = new Fb(W + 34, H + 14); hull.blit(f, 0, 14); hull.blit(fh, W - 24, 4); hull.outline(K);
  const sail = (w: number, h: number, mark: boolean) => { const g = new Fb(w + 16, h + 8), cx = (w + 16) / 2; for (let y = 0; y < h; y++) { const v = y / h, half = (w / 2) * (0.86 + 0.14 * v) - Math.sin(v * Math.PI) * 3; for (let x = Math.round(cx - half); x <= cx + half; x++) { const u = (x - cx) / half, fold = Math.sin(u * 9 + v * 2) * 0.06; let li = 0.74 - v * 0.24 - Math.abs(u + 0.18) * 0.22 + Math.sin(v * Math.PI) * 0.16 + fold + (fbm(x * 0.12, y * 0.12, 3) - 0.5) * 0.16; if (Math.abs(u) > 0.94) li -= 0.2; const stripe = Math.abs(Math.floor((u + 1) * 3.5) % 2) === 1; g.set(x, y + 4, tone(mark || !stripe ? CLOTH : C, clamp(li), x, y)); } } if (mark) skull(g, cx, h * 0.5 + 4, w / 46, px(side === "you" ? "#7c1420" : "#0c4a62"), px(side === "you" ? "#b4242c" : "#127a8c"), side === "foe"); g.outline(K); return toCanvas(g); };
  return { hull: toCanvas(hull), main: sail(84, 62, true), top: sail(58, 34, false), fore: sail(56, 48, false), W: W + 34, deck: 40 };
}
export function makeRaft(side: keyof typeof SIDES) {
  const s = new Sculpt(96, 40), C = SIDES[side].cloth, M: Record<number, [Ramp, number, number, number]> = { 1: [WOOD, 0.24, 9, 0.2], 2: [GOLD, 0.1, 0, 0.6], 3: [C, 0.12, 0, 0.3] };
  for (const [x, r] of [[20, 12], [48, 13], [75, 11]]) { s.ell(x, 25, r + 3, r, 4, 12, 1); for (const k of [-0.55, 0.55]) s.ell(x + k * r * 1.1, 25, 2, r - 0.6, 14, 4, 2); } s.limb([[2, 16], [30, 17], [66, 17], [94, 9]], 4, 3, 22, 3); s.limb([[2, 20], [40, 21], [90, 14]], 2, 1.6, 24, 2); return toCanvas(s.render(M, { rim: px("#fff0c0"), top: 0.6, under: 0.2 }));
}
/** The island where everything grows long: hills, tall trees, tents and flags. */
export function makeIsland(W = 900) {
  const H = 190, f = new Fb(W, H), GR = ramp("#0c3a2c", "#16603a", "#2a8c42", "#58b84c", "#9adc5c", "#dcf890"), TR = ramp("#1c3a22", "#2e6a2c", "#5aa034", "#9ad04a", "#e0f48a"), BK = ramp("#4a3020", "#7a5232", "#b0824e", "#e0ba7c"), r = seeded(7);
  const hill = (x: number, a: number, b: number) => 176 - 26 * fbm(x * 0.008 + a, b, 3) - 8 * Math.sin(x * 0.012 + a);
  for (let x = 0; x < W; x++) { const h = hill(x, 3, 5) - 12; for (let y = Math.round(h); y < H; y++) f.set(x, y, tone(GR, clamp(0.44 - (y - h) / 110 + (fbm(x * 0.05, y * 0.12, 3) - 0.5) * 0.4), x, y)); }
  const tree = (x: number, h: number, lean: number) => { const y0 = hill(x, 9, 2) + 4; for (let i = 0; i < h; i++) { const t = i / h, X = x + Math.sin(t * 2.2) * lean * 14 + Math.sin(i * 0.12) * 0.6, w = 2.4 * (1 - t * 0.55); for (let k = -w; k <= w; k += 0.5) f.set(X + k, y0 - i, tone(BK, clamp(0.55 - k * 0.2 + (i % 7 < 1 ? -0.25 : 0)), X + k, y0 - i)); } const tx = x + Math.sin(2.2) * lean * 14, ty = y0 - h; for (const [dx, dy, R] of [[0, 0, 11], [-9, 5, 8], [9, 4, 8], [-4, -7, 7], [6, -6, 6]]) f.disc(tx + dx, ty + dy, R, R * 0.74, (nx, ny, X, Y) => (nx * nx + ny * ny > 0.72 + 0.28 * noise(X * 0.5, Y * 0.5) ? null : tone(TR, clamp(0.56 - ny * 0.4 - nx * 0.22 + (noise(X * 0.4, Y * 0.4) - 0.5) * 0.5), X, Y))); };
  for (let i = 0; i < W / 34; i++) tree(i * 34 + r() * 22, 66 + r() * 78, r() - 0.5);
  for (let x = 0; x < W; x++) { const h = hill(x, 9, 2); for (let y = Math.round(h); y < H; y++) { const d = y - h; f.set(x, y, d < 1 ? GR[5] : tone(GR, clamp(0.72 - d / 70 + (fbm(x * 0.09, y * 0.2, 3) - 0.5) * 0.42), x, y)); } }
  // striped tents and long bunting
  for (let i = 0; i < W / 74; i++) { const x = 30 + i * 74 + r() * 18, y = hill(x, 9, 2) + 14, w = 21 + r() * 7, h = 24 + r() * 8, C = [SIDES.you.cloth, SIDES.foe.cloth, ramp("#5a3a06", "#a8700e", "#eaa21e", "#ffd050", "#fff0a0"), ramp("#3a1460", "#6a2c9c", "#a85ad0", "#dca0f4", "#fbe4ff")][i % 4]; for (let j = 0; j < h; j++) { const t = j / h, half = t < 0.42 ? w * (t / 0.42) * 1.06 : w * 0.94; for (let k = -half; k <= half; k++) { const st = Math.floor(((k / half + 1) / 2) * 7) % 2 === 0; f.set(x + k, y - h + j, tone(st ? CLOTH : C, clamp(0.76 - t * 0.2 - Math.abs(k / half) * 0.26 - (t > 0.42 && t < 0.5 ? 0.3 : 0)), x + k, y - h + j)); } } f.rect(x - 5, y - h * 0.44, 10, h * 0.44, DARK[0]); f.rect(x - 4, y - h * 0.36, 8, 3, px("#ffb93c")); f.rect(x, y - h - 9, 1, 9, K); f.rect(x + 1, y - h - 9, 7, 4, C[3]); }
  const g = new Fb(W, H); g.blit(f, 0, 0); return toCanvas(g);
}
/** A long-bodied festival dog, four walking frames. */
export function makeLongDog() { return [0, 1, 2, 3].map((k) => { const s = new Sculpt(96, 44), M: Record<number, [Ramp, number, number, number]> = { 1: [ramp("#4a2a14", "#80502a", "#b88444", "#e4b870", "#fff0c0"), 0.16, 0, 0.1], 2: [ramp("#2a1408", "#5a3214", "#8a5426"), 0.1, 0, 0] }, w = [0, 3, 0, -3][k]; s.limb([[14, 18], [74, 18]], 7, 6.4, 6, 1); for (const [x, q] of [[15, w], [21, -w], [68, -w], [74, w]]) s.limb([[x, 20], [x + q * 0.5, 30], [x + q, 42]], 2.6, 1.8, 2, 1); s.limb([[74, 18], [80, 8], [84, 4]], 5, 4.6, 8, 1).ell(86, 5, 6, 5, 12, 5, 1); s.limb([[82, 4], [79, 9], [79, 13]], 2.4, 2, 18, 2); s.limb([[14, 16], [4, 9 + w * 0.6], [1, 2 + w]], 2, 1, 4, 1); const f = s.render(M, { rim: px("#fff6d0"), top: 0.6 }); f.rect(87, 3, 2, 2, K); f.rect(91, 5, 2, 2, K); return toCanvas(f); }); }
/** Rows of cheering pirates, two frames: arms down, arms up. */
export function makeCrowd(W: number, rows: number, seed: number) {
  const r = seeded(seed), H = rows * 11 + 16, A = new Fb(W, H), B = new Fb(W, H), SK = [ramp("#8a5030", "#d8925c", "#ffcfa0"), ramp("#4a2818", "#8a5230", "#c0804c"), ramp("#7a4420", "#c07a48", "#f0b480")], CO = ["#e0483c", "#22b0b0", "#ffd050", "#7a5ad0", "#58b84c", "#f4f0e0", "#e87aa8", "#3a6ad0", "#f08a30"].map(px);
  for (let j = 0; j < rows; j++) for (let i = -1; i < W / 9 + 1; i++) { const x = Math.round(i * 9 + (j % 2) * 4 + r() * 3), y = 13 + j * 11 + Math.round(r() * 2), sk = SK[Math.floor(r() * 3)], c = CO[Math.floor(r() * 9)], hat = r(), hc = CO[Math.floor(r() * 9)], sign = r() < 0.05; const up = r() < 0.6; for (const [f, u] of [[A, 0], [B, 1]] as const) { const Y = y - (u && up ? 2 : 0); f.rect(x - 4, Y + 3, 9, 14, K); f.rect(x - 3, Y + 4, 7, 13, c); f.rect(x - 3, Y + 4, 2, 13, mixDark(c)); f.rect(x - 3, Y - 4, 7, 8, K); f.rect(x - 2, Y - 3, 5, 6, sk[1]); f.rect(x, Y - 3, 3, 4, sk[2]); f.set(x, Y - 1, K); f.set(x + 2, Y - 1, K); f.rect(x, Y + 1, 3, u ? 2 : 1, u ? px("#7c1420") : K); if (hat < 0.34) { f.rect(x - 3, Y - 6, 7, 3, hc); f.rect(x - 4, Y - 4, 9, 1, K); } else if (hat < 0.6) { f.rect(x - 3, Y - 5, 7, 2, hc); f.set(x - 4, Y - 3, hc); } else f.rect(x - 2, Y - 5, 6, 2, px(["#3a1a10", "#f4cc88", "#1c1c2c"][Math.floor(hat * 30) % 3])); if (u && up) { f.rect(x - 6, Y - 6, 2, 9, sk[1]); f.rect(x + 5, Y - 6, 2, 9, sk[1]); } if (sign) { f.rect(x, Y - 14 - u * 2, 1, 10, WOOD[3]); f.rect(x - 7, Y - 22 - u * 2, 16, 10, K); f.rect(x - 6, Y - 21 - u * 2, 14, 8, px("#fff6de")); f.rect(x - 4, Y - 19 - u * 2, 10, 1, c); f.rect(x - 4, Y - 16 - u * 2, 7, 1, c); } } }
  return [toCanvas(A), toCanvas(B)];
}
const mixDark = (c: number) => (0xff000000 | (((c >> 1) & 0x7f7f7f))) >>> 0;
/** The Groggy Ring: a chalked grass field with a tall net at each end. */
export function makeField(W = 1160, H = 300) {
  const f = new Fb(W, H), G = ramp("#1a5a2c", "#2a7a34", "#3f9c3e", "#62bc4a", "#94dc62", "#d0f48a"), C = W / 2, ch = px("#fbfff0");
  for (let y = 0; y < H; y++) { const z = 90 / (y + 24); for (let x = 0; x < W; x++) { const s = Math.floor(((x - C) * z) / 9 + 200) % 2; f.set(x, y, tone(G, clamp(0.44 + s * 0.13 + (noise(x * 0.7, y * 0.9) - 0.5) * 0.26 + (fbm(x * 0.04, y * 0.1, 3) - 0.5) * 0.2 + y / 900), x, y)); } }
  const ell = (rx: number, ry: number, cy: number, w: number) => { for (let a = 0; a < 6.2832; a += 0.0025) for (let k = 0; k < w; k++) { const x = C + Math.cos(a) * (rx + k * 1.4), y = cy + Math.sin(a) * (ry + k * 0.6); if (noise(x * 0.4, y * 0.8) > 0.2) f.set(x, y, ch); } };
  ell(144, 50, 58, 3); ell(34, 12, 58, 2); for (let y = 8; y < 109; y++) for (let k = 0; k < 2; k++) if (noise(3, y * 0.6) > 0.15) f.set(C + k, y, ch); for (const k of [-1, 1]) for (let a = -1.5; a < 1.5; a += 0.01) { f.set(C + k * (144 - Math.cos(a) * 40), 58 + Math.sin(a) * 27, ch); f.set(C + k * (145 - Math.cos(a) * 40), 58 + Math.sin(a) * 27, ch); }
  return toCanvas(f);
}
export function makeGoal(side: keyof typeof SIDES) {
  const f = new Fb(54, 120), C = SIDES[side].cloth; for (const x of [6, 44]) for (let y = 22; y < 118; y++) for (let k = 0; k < 4; k++) f.set(x + k, y, Math.floor(y / 9) % 2 ? tone(C, 0.7 - k * 0.12, x + k, y) : tone(CLOTH, 0.9 - k * 0.14, x + k, y)); for (let y = 26; y < 116; y++) for (let x = 10; x < 44; x++) if ((x + y) % 7 === 0 || (x - y + 700) % 7 === 0) f.set(x, y, px("#ffffff")); for (let a = 0; a < 6.283; a += 0.01) for (let k = 0; k < 4; k++) f.set(27 + Math.cos(a) * (19 + k), 20 + Math.sin(a) * (11 + k * 0.6), tone(GOLD, clamp(0.6 - Math.sin(a) * 0.3 + (k === 1 ? 0.2 : 0)), k, a * 50)); f.outline(K); return toCanvas(f);
}
/** The fight ring, standing on a ship's deck, with ropes in front drawn apart. */
export function makeRing() {
  const W = 300, H = 128, f = new Fb(W, H), C = W / 2, M = ramp("#5a6a9a", "#8c9cc8", "#c0cce8", "#e8eefc", "#ffffff"), post = (g: Fb, x: number, y: number, h: number, c: Ramp) => { for (let j = 0; j < h; j++) for (let k = -4; k <= 4; k++) g.set(x + k, y - j, j > h - 6 ? tone(GOLD, 0.7 - k * 0.06, x + k, j) : tone(c, clamp(0.66 - k * 0.09), x + k, j)); };
  for (let y = 40; y < 104; y++) { const t = (y - 40) / 64, half = 92 + t * 44; for (let x = Math.round(C - half); x <= C + half; x++) { const r = Math.hypot((x - C) / 1.9, (y - 72) * 1.5); f.set(x, y, r < 34 && r > 31 ? SIDES.you.cloth[2] : tone(M, clamp(0.66 + t * 0.16 + (noise(x * 0.5, y * 0.5) - 0.5) * 0.16 - Math.abs(x - C) / 900), x, y)); } } skull(f, C, 73, 1.5, M[2] as number, px("#aebcdc"));
  for (let y = 104; y < 124; y++) for (let x = Math.round(C - 137); x <= C + 137; x++) f.set(x, y, y < 107 ? GOLD[4] : Math.floor((x - C + 700) / 17) % 2 ? tone(SIDES.you.cloth, 0.62 - (y - 104) / 50, x, y) : tone(CLOTH, 0.7 - (y - 104) / 46, x, y));
  post(f, C - 92, 44, 44, SIDES.you.cloth); post(f, C + 92, 44, 44, SIDES.foe.cloth); for (const h of [12, 23, 34]) for (let x = C - 90; x < C + 90; x++) { const s = Math.sin(((x - C + 90) / 180) * 3.14) * 1.6; f.set(x, 44 - h + s, px("#ffffff")); f.set(x, 45 - h + s, SIDES.you.cloth[3]); f.set(x, 46 - h + s, K); } f.outline(K);
  const g = new Fb(W, 74); post(g, C - 136, 70, 62, SIDES.you.cloth); post(g, C + 136, 70, 62, SIDES.foe.cloth); for (const h of [16, 32, 48]) for (let x = C - 133; x < C + 133; x++) { const s = Math.sin(((x - C + 133) / 266) * 3.14) * 3; for (let k = 0; k < 3; k++) g.set(x, 70 - h + s + k, k === 0 ? px("#ffffff") : k === 1 ? SIDES.foe.cloth[3] : K); } g.outline(K); return { back: toCanvas(f), front: toCanvas(g) };
}
/** The great gilded board the mystery pirate appears on. */
export function makeBoard() {
  const W = 132, H = 118, f = new Fb(W, H), D = ramp("#10082a", "#221048", "#3a1c70", "#5a30a0"); for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const e = Math.min(x, y, W - 1 - x, H - 1 - y); if (e < 10) f.set(x, y, tone(GOLD, clamp(0.5 + (e < 3 ? 0.35 : e < 7 ? 0.05 : -0.28) + (x + y < 120 ? 0.1 : -0.08) + ((x + y) % 12 < 2 && e > 2 && e < 7 ? 0.25 : 0)), x, y)); else { const a = Math.atan2(y - H / 2, x - W / 2); f.set(x, y, tone(D, clamp(0.3 + (Math.floor((a / 6.283) * 20 + 40) % 2 ? 0.3 : 0) - Math.hypot(x - W / 2, y - H / 2) / 230), x, y)); } } for (const [x, y] of [[7, 7], [W - 8, 7], [7, H - 8], [W - 8, H - 8]]) f.disc(x, y, 7, 7, (nx, ny, X, Y) => (Math.hypot(nx, ny) < 0.5 ? px("#ff4a3c") : tone(GOLD, clamp(0.7 - ny * 0.4 - nx * 0.2), X, Y))); f.outline(K); return toCanvas(f);
}
/** Striped festival balloons that ride above everything. */
export function makeBalloon(k: number) {
  const f = new Fb(58, 84), C = [SIDES.you.cloth, SIDES.foe.cloth, ramp("#5a3a06", "#a8700e", "#eaa21e", "#ffd050", "#fff0a0")][k]; for (let y = 0; y < 58; y++) { const v = y / 58, half = v < 0.52 ? Math.sin((v / 0.52) * 1.5708) * 26 : 26 * Math.cos(((v - 0.52) / 0.48) * 1.18); for (let x = -half; x <= half; x++) { const u = x / Math.max(1, half), st = Math.floor((Math.asin(clamp((u + 1) / 2) * 2 - 1) / 3.1416 + 0.5) * 8) % 2 === 0; f.set(29 + x, y + 1, tone(st ? CLOTH : C, clamp(0.8 - u * 0.24 - Math.abs(u) * 0.2 - v * 0.34 + (Math.abs(v - 0.52) < 0.02 ? -0.2 : 0)), 29 + x, y)); } }
  if (k < 2) skull(f, 29, 25, 0.8, K, px("#fff6de"), k === 1); for (const q of [-1, 1]) f.line(29 + q * 9, 58, 29 + q * 6, 71, WOOD[1], 1); f.rect(22, 70, 15, 11, WOOD[3]); for (let j = 0; j < 11; j += 3) f.rect(22, 70 + j, 15, 1, WOOD[1]); f.rect(21, 69, 17, 2, GOLD[4]); f.outline(K); return toCanvas(f);
}
export function makeBits() {
  const ball = new Fb(18, 18); ball.disc(9, 9, 8, 8, (nx, ny, x, y) => (Math.abs(Math.sin(Math.atan2(ny, nx) * 2.5)) < 0.16 && Math.hypot(nx, ny) > 0.4 ? K : tone(ramp("#7a3a14", "#b4642a", "#e89a4c", "#ffd08a"), clamp(0.66 - nx * 0.3 - ny * 0.4), x, y))); ball.outline(K);
  const iron = new Fb(12, 12); iron.disc(6, 6, 5, 5, (nx, ny, x, y) => tone(ramp("#04040a", "#141826", "#2e3850", "#6a7c9c", "#dce8fa"), clamp(0.46 - nx * 0.4 - ny * 0.5), x, y));
  const glove = new Fb(20, 18); glove.disc(11, 8, 8, 7, (nx, ny, x, y) => tone(ramp("#5a0610", "#a01420", "#e0303a", "#ff7a6a", "#ffd0c0"), clamp(0.56 - nx * 0.2 - ny * 0.45), x, y)); glove.disc(8, 13, 4, 3, (_, ny, x, y) => tone(ramp("#5a0610", "#a01420", "#e0303a"), 0.7 - ny * 0.3, x, y)); glove.rect(0, 5, 5, 9, px("#fff6de")); glove.rect(0, 5, 5, 2, px("#d2bc98")); glove.outline(K);
  const mask = new Fb(20, 9); mask.rect(1, 2, 18, 5, K); mask.rect(3, 3, 5, 3, px("#ffffff")); mask.rect(12, 3, 5, 3, px("#ffffff")); mask.rect(5, 3, 2, 3, K); mask.rect(13, 3, 2, 3, K);
  const flag = new Fb(52, 40); for (let y = 0; y < 32; y++) for (let x = 3; x < 50; x++) flag.set(x, y + 2, tone(ramp("#05040c", "#12101e", "#241f34", "#3c3550"), clamp(0.5 + Math.sin(x * 0.3) * 0.2 - y / 90), x, y)); skull(flag, 26, 18, 1.15); flag.rect(0, 0, 3, 40, GOLD[3]); flag.outline(K);
  const coin = [1, 0.62, 0.2, 0.62].map((w) => { const c = new Fb(16, 16); c.disc(8, 8, 7 * w, 7, (nx, ny, x, y) => (Math.hypot(nx, ny) > 0.78 ? GOLD[2] : tone(GOLD, clamp(0.7 - nx * 0.25 - ny * 0.3), x, y))); if (w > 0.5) { c.rect(7, 4, 2, 8, GOLD[2]); } c.outline(K); return toCanvas(c); });
  return { ball: toCanvas(ball), iron: toCanvas(iron), glove: toCanvas(glove), mask: toCanvas(mask), flag: toCanvas(flag), coin };
}
export type ShipArt = ReturnType<typeof makeShip>; export type { Img };
