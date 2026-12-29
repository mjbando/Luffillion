/**
 * Paints the Creator Chest and the bus that brings it: `npx tsx scripts/art/creator-chest.ts <folder>` writes raw pixels
 * (width and height in the name), which are kept as public/chests/creator.png and creator-props.png.
 */
import fs from "node:fs";
import { bayer, clamp, Fb, noise, px, ramp, tone, type Ramp } from "../../src/components/ranked/abyss/engine";
import { Sculpt } from "../../src/components/ranked/raid/sculpt";
const out = process.argv[2] ?? "/tmp", K = px("#070914"), { PI, sin, cos, abs, hypot, floor, min, max } = Math;
const NAVY = ramp("#0a0e28", "#121a44", "#1d2a68", "#2d4094", "#4a63c4", "#8ea6f0"), GOLD = ramp("#3a1a06", "#7a420c", "#b8741a", "#e8a82c", "#ffd45c", "#fff2b0", "#fffdf0"), WHITE = ramp("#6c6a9c", "#a8a6cc", "#d8d8ee", "#f6f6ff", "#ffffff"), BLACK = ramp("#04050c", "#0c0e1c", "#1a1e34", "#30385a", "#6c7aa8"), GLASS = ramp("#0a1838", "#16356c", "#2f68ac", "#7cc0ec", "#eafcff"), LAMP = ramp("#a86a10", "#ffc840", "#fff0a0", "#ffffff"), SKIN = ramp("#7a4c30", "#b87c50", "#e4b080", "#fbdcb4", "#fff4e0");
const save = (n: string, f: Fb) => fs.writeFileSync(`${out}/${n}-${f.w}x${f.h}.raw`, Buffer.from(f.d.buffer));
/** A flat plate, lit from the upper left, with a bevel. */
const plate = (f: Fb, x: number, y: number, w: number, h: number, R: Ramp, o: { v?: number; grain?: number; bevel?: number; round?: number } = {}) => { const { v = 0.5, grain = 0.1, bevel = 0.22, round = 0 } = o; for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { const cx = min(i, w - 1 - i), cy = min(j, h - 1 - j); if (round && cx + cy < round) continue; let l = v + 0.16 - (j / h) * 0.3 - (i / w) * 0.08 + (noise((x + i) * 0.35, (y + j) * 0.35) - 0.5) * grain; if (j < 1 || i < 1) l += bevel; if (j >= h - 1 || i >= w - 1) l -= bevel; f.set(x + i, y + j, tone(R, clamp(l), x + i, y + j, 0.6)); } };
/** A bar that is round from top to bottom, like a pipe or a rolled lid. */
const pipe = (f: Fb, x: number, y: number, w: number, h: number, R: Ramp, lift = 0) => { for (let j = 0; j < h; j++) { const u = (j + 0.5) / h * 2 - 1, l = 0.62 - u * 0.42 + max(0, 1 - abs(u + 0.45) * 3) * 0.34 + lift; for (let i = 0; i < w; i++) f.set(x + i, y + j, tone(R, clamp(l - (i > w - 3 ? 0.2 : 0) + (i < 2 ? 0.08 : 0)), x + i, y + j, 0.6)); } };
const ball = (f: Fb, x: number, y: number, rx: number, ry: number, R: Ramp, gloss = 0.6, base = 0.5) => f.disc(x, y, rx, ry, (a, b, X, Y) => tone(R, clamp(base - a * 0.26 - b * 0.4 + gloss * Math.pow(max(0, 1 - hypot(a + 0.38, b + 0.42) * 1.9), 2)), X, Y, 0.6));
/** White cloth with gold edges, folding as it goes. */
function cloth(f: Fb, P: (u: number) => [number, number], w: (u: number) => number, fold: number, ph = 0) {
  const n = 240, done = new Map<number, number>(); for (let i = 0; i <= n; i++) { const u = i / n, [x, y] = P(u), [a, b] = P(min(1, u + 0.01)), [c, d] = P(max(0, u - 0.01)), L = hypot(a - c, b - d) || 1, nx = -(b - d) / L, ny = (a - c) / L, t = cos(u * fold + ph), W = w(u) * (0.4 + 0.6 * abs(t)); for (let k = -W; k <= W; k += 0.35) { const v = k / W, X = Math.round(x + nx * k), Y = Math.round(y + ny * k); const gold = abs(v) > 0.72, l = (t > 0 ? 0.86 : 0.42) - v * 0.18 - (1 - abs(t)) * 0.3; done.set(Y * f.w + X, gold ? tone(GOLD, clamp(l - 0.08), X, Y, 0.5) : tone(WHITE, clamp(l), X, Y, 0.5)); } } for (const [q, c] of done) if (q >= 0 && q < f.d.length) f.d[q] = c;
}
const FONT: Record<string, string> = { "1": "010110010010111", "/": "001001010100100" };
const tiny = (f: Fb, x: number, y: number, t: string, c: number) => [...t].forEach((ch, i) => [...FONT[ch]].forEach((b, q) => { if (b === "1") f.set(x + i * 4 + (q % 3), y + floor(q / 3), c); }));
const L = () => new Fb(160, 118);

// ---------- the chest ----------
function lamp(f: Fb, x: number, y: number, r: number, on = false) { ball(f, x, y, r + 2, r + 2, GOLD, 0.7); f.disc(x, y, r + 0.4, r + 0.4, () => K); f.disc(x, y, r, r, (a, b, X, Y) => (on ? tone(LAMP, clamp(1.2 - hypot(a, b) * 0.8), X, Y, 0.5) : tone(GLASS, clamp(0.72 - a * 0.25 - b * 0.4 + (abs(a + b * 0.4) < 0.16 ? 0.26 : 0) - (hypot(a, b) > 0.8 ? 0.2 : 0)), X, Y, 0.5))); if (!on) { f.set(x - r * 0.4, y - r * 0.5, px("#ffffff")); f.set(x - r * 0.4 + 1, y - r * 0.5, px("#ffffff")); } }
const EQ = [5, 9, 13, 8, 4];
function body() {
  const f = L(); for (const d of [-1, 1]) { const x = 80 + d * 30; for (let y = 96; y < 106; y++) for (let i = -7; i <= 7; i++) { if (abs(i) > 6 && (y < 98 || y > 103)) continue; f.set(x + i, y, tone(BLACK, clamp(0.5 - (y - 96) * 0.03 - abs(i) * 0.03 - ((y + (abs(i) % 3)) % 3 ? 0 : 0.3)), x + i, y, 0.5)); } }
  plate(f, 40, 61, 80, 33, NAVY, { v: 0.46, grain: 0.24, bevel: 0 }); for (let y = 62; y < 93; y++) for (const x of [57, 102]) f.set(x, y, NAVY[0]);
  // quilted like a good jacket, with the sound of a voice sewn on in gold
  for (let y = 63; y < 92; y++) for (let x = 58; x < 102; x++) if ((x + y) % 11 === 0 || (x - y + 220) % 11 === 0) f.set(x, y, NAVY[1]);
  for (const d of [-1, 1]) EQ.forEach((h, i) => { const x = 80 + d * (12 + i * 0) + d * i * 0; void x; });
  for (const d of [-1, 1]) [6, 11, 7].forEach((h, i) => { const x = 80 + d * (19 - i * 3) + (d < 0 ? 0 : -1), y = 85 - h / 2; for (let j = 0; j < h; j++) { f.set(x, y + j, tone(GOLD, 0.78 - j / h * 0.35, x, j, 0.4)); f.set(x + 1, y + j, GOLD[1]); } });
  for (const d of [-1, 1]) { const x = d < 0 ? 40 : 105; plate(f, x, 60, 15, 34, GOLD, { v: 0.56, grain: 0.14 }); lamp(f, x + 7.5, 73, 5); ball(f, x + 7.5, 87.5, 3, 2.6, ramp("#6a2008", "#e8641a", "#ffb04a", "#fff0c8"), 0.6); for (const q of [62, 91]) for (const r of [2, 12]) f.set(x + r, q, GOLD[6]); }
  pipe(f, 38, 59, 84, 3, GOLD); pipe(f, 35, 92, 90, 6, GOLD); for (let i = 0; i < 12; i++) if (abs(i - 5.5) > 2) { f.set(40 + i * 7.2, 94, GOLD[6]); f.set(40 + i * 7.2, 95, GOLD[1]); } plate(f, 71, 90, 18, 9, NAVY, { v: 0.4, bevel: 0.1, round: 1 }); tiny(f, 74, 92, "1/1", px("#ffe27a")); f.outline(K); return f;
}
function bodyGlow() { const f = L(); for (const x of [47.5, 112.5]) { f.disc(x, 73, 5, 5, (a, b, X, Y) => tone(LAMP, clamp(1.25 - hypot(a, b) * 0.8), X, Y, 0.5)); f.disc(x, 87.5, 2, 1.7, () => px("#ffe0a0")); } for (const d of [-1, 1]) [6, 11, 7].forEach((h, i) => { const x = 80 + d * (19 - i * 3) + (d < 0 ? 0 : -1); for (let j = 0; j < h; j++) f.set(x, 85 - h / 2 + j, px("#fff6c0")); }); return f; }
const dome = (x: number) => 30 + Math.pow(abs(x - 80) / 42, 4) * 5;
function lid() {
  const f = L(); // the arch of the headphones, behind the lid
  for (let i = 0; i <= 400; i++) { const a = PI + (i / 400) * PI, x = 80 + cos(a) * 46, y = 50 + sin(a) * 36; f.disc(x, y, 3.6, 3.6, () => K); } for (let i = 0; i <= 400; i++) { const a = PI + (i / 400) * PI, x = 80 + cos(a) * 46, y = 50 + sin(a) * 36, l = 0.62 + cos(a + 0.9) * 0.3; f.disc(x, y, 2.6, 2.6, (nx, ny, X, Y) => tone(BLACK, clamp(l * 0.8 - nx * 0.2 - ny * 0.34), X, Y, 0.5)); if (sin(a) < -0.3 && i % 5 < 3) f.set(x, y, tone(GOLD, clamp(l + 0.1), floor(x), floor(y), 0.4)); }
  for (let x = 38; x < 122; x++) for (let y = floor(dome(x)); y < 57; y++) { const u = (y - 30) / 27, band = (x >= 40 && x < 55) || (x >= 105 && x < 120), l = 0.9 - u * 0.62 + max(0, 1 - abs(u - 0.2) * 7) * 0.24 + (noise(x * 0.3, y * 0.3) - 0.5) * 0.12 - (abs(x - 80) > 40 ? 0.2 : 0), edge = x === 55 || x === 104; f.set(x, y, edge ? NAVY[0] : tone(band ? GOLD : NAVY, clamp(band ? l * 0.78 : l * 0.72 - ((x + y) % 11 === 0 || (x - y + 220) % 11 === 0 ? 0.14 : 0)), x, y, 0.6)); }
  for (const x of [43, 51, 108, 116]) { f.set(x, 34, GOLD[6]); f.set(x, 35, GOLD[1]); }
  // the headband, tied round it, and its knot
  for (let x = 37; x < 123; x++) { const u = (x - 80) / 43, y0 = 40 + (1 - u * u) * 1.6; for (let j = 0; j < 11; j++) { const y = floor(y0 + j), crease = sin(x * 0.42 + j * 0.55) > 0.82 || sin(x * 0.19 - j * 0.4 + 2) > 0.93; f.set(x, y, j === 0 || j === 10 ? tone(GOLD, 0.72 - abs(u) * 0.2, x, y, 0.5) : tone(WHITE, clamp(0.98 - j * 0.045 - abs(u + 0.15) * 0.3 - (crease ? 0.26 : 0)), x, y, 0.5)); } f.set(x, floor(y0) - 1, K); f.set(x, floor(y0) + 11, NAVY[0]); }
  ball(f, 116, 41.5, 6, 4.4, WHITE, 0.4, 0.6); ball(f, 117, 50, 6, 4.2, WHITE, 0.4, 0.55); ball(f, 113, 46, 4.4, 5.4, WHITE, 0.5, 0.74); for (let y = 42; y < 51; y++) f.set(113 + (y % 3 === 0 ? 1 : 0), y, WHITE[1]);
  // cups
  for (const d of [-1, 1]) { const x = 80 + d * 47; f.disc(x, 50, 8.4, 11, () => K); ball(f, x, 50, 7.4, 10, BLACK, 0.7, 0.56); f.disc(x, 50, 5.2, 7, () => K); f.disc(x, 50, 4.6, 6.2, (a, b, X, Y) => tone(GOLD, clamp(0.6 - a * 0.24 - b * 0.4), X, Y, 0.5)); f.disc(x, 50, 2.8, 3.8, (a, b, X, Y) => tone(NAVY, clamp(0.7 - a * 0.3 - b * 0.4), X, Y, 0.5)); }
  pipe(f, 35, 55, 90, 6, GOLD); for (let i = 0; i < 15; i++) if (abs(i - 7) > 2) { const x = 39 + i * 5.9; ball(f, x, 58, 1.6, 1.6, i % 2 ? GLASS : WHITE, 0.6, 0.7); } f.outline(K); return f;
}
function lidGlow() { const f = L(); for (const d of [-1, 1]) { const x = 80 + d * 47; f.disc(x, 50, 5, 6.8, (a, b) => (hypot(a, b) > 0.62 ? px("#fff6c0") : px("#ffc832"))); f.disc(x, 50, 2, 2.8, () => px("#ffffff")); } for (let x = 45; x < 110; x++) { const u = (x - 80) / 43; if ((x * 7) % 5 < 3) f.set(x, 40 + (1 - u * u) * 1.6 + 2, px("#ffffff")); } return f; }
function lock() { const f = L(); f.disc(80, 64, 16, 16, () => K); f.disc(80, 64, 15, 15, (a, b, X, Y) => { const r = hypot(a, b), ang = Math.atan2(b, a), kn = r > 0.86 && floor(((ang + PI) / PI) * 14) % 2 ? -0.18 : 0; return tone(GOLD, clamp(0.58 - a * 0.26 - b * 0.4 + kn + (r > 0.68 && r < 0.76 ? -0.3 : 0) + max(0, 1 - hypot(a + 0.5, b + 0.6) * 2.6) * 0.5), X, Y, 0.6); }); f.disc(80, 64, 10.4, 10.4, () => K); f.disc(80, 64, 9.6, 9.6, (a, b, X, Y) => tone(NAVY, clamp(0.62 - a * 0.3 - b * 0.36), X, Y, 0.6)); for (let y = -6; y <= 6; y++) { const w = 9.5 * (1 - abs(y) / 6.6); for (let x = 0; x < w; x++) f.set(76.5 + x, 64 + y, x > w - 2 && y > 0 ? px("#d8d8ee") : x < 1 ? px("#d8d8ee") : px("#ffffff")); f.set(76.5 + w, 64 + y, px("#b8741a")); } return f; }
function inside() { const f = L(); for (let x = 41; x < 119; x++) { const y0 = 49 + abs(x - 80) * 0.12 + sin(x * 0.9) * 1.2; for (let y = floor(y0); y < 61; y++) { const X = x + (floor(y / 3) % 2) * 3, e = X % 6; f.set(x, y, tone(GOLD, clamp(0.86 - (y - y0) * 0.03 - (e < 1 ? 0.45 : 0) - (y % 3 === 0 ? 0.2 : 0) + (noise(x, y) - 0.5) * 0.3), x, y, 0.5)); } } for (const [x, R] of [[56, GLASS], [70, WHITE], [92, NAVY], [106, GLASS]] as const) ball(f, x, 51.5, 3, 2.8, R, 0.9, 0.7); f.outline(K); return f; }
/** The loose ends of the headband, streaming out like wings. */
function back() { const f = L(); for (const d of [1, -1]) { const X = (v: number) => 80 + d * v, tip = (u: number) => (u > 0.9 ? 1 - (u - 0.9) * 7 : 1);
  cloth(f, (u) => [X(30 + u * 47), 62 - u * 38 + sin(u * 7.2) * 7 * (0.4 + u)], (u) => (4.2 + u * 1.8) * tip(u), 7.4, d > 0 ? 0 : 0.5); cloth(f, (u) => [X(32 + u * 46), 66 - u * 4 + sin(u * 7.6 + 0.6) * 6.4 * (0.4 + u)], (u) => (4.2 + u * 1.6) * tip(u), 8, d > 0 ? 1.1 : 0.6); } f.outline(K); return f; }
function shade() { const f = L(); f.disc(80, 106, 52, 3.4, (a, _, x, y) => (abs(a) > 0.8 && (x + y) % 2 ? null : px("#05060f"))); return f; }
{ const strip = new Fb(1280, 118); [back(), inside(), body(), bodyGlow(), lid(), lidGlow(), lock(), shade()].forEach((l, i) => strip.blit(l, i * 160, 0)); save("creator", strip); }

// ---------- the bus ----------
const BW = 188, BH = 184, BC = 94;
function bus(lit: boolean) {
  const f = new Fb(BW, BH); // wheels
  for (const d of [-1, 1]) for (let y = 160; y < 183; y++) for (let i = -13; i <= 13; i++) { if (abs(i) > 11 && (y < 163 || y > 179)) continue; const x = BC + d * 60 + i; f.set(x, y, tone(BLACK, clamp(0.46 - abs(i) * 0.02 - ((y + (abs(i) % 4)) % 4 === 0 ? 0.3 : 0)), x, y, 0.5)); }
  // the roof: a rail for the cargo, two horns and a pair of flags
  for (let i = 0; i < 9; i++) pipe(f, 40 + i * 13.2, 6, 2, 12, GOLD); pipe(f, 34, 4, 120, 3, GOLD); for (const d of [-1, 1]) { const x = BC + d * 74; for (let y = 0; y < 18; y++) f.set(x, y, GOLD[y % 5 ? 4 : 2]); for (let y = 0; y < 11; y++) for (let i = 0; i < 15 - abs(y - 5) * 0.3; i++) f.set(x + d * (i + 1), y + sin(i * 0.6) * 1.4 + 1, i > 4 && i < 10 && y > 2 && y < 8 && !(y === 5 && i % 2) ? WHITE[4] : NAVY[y < 3 ? 3 : 2]); }
  // body shell
  for (let y = 16; y < 166; y++) { const r = y < 26 ? (26 - y) * 0.9 : 0, hw = 78 + min(4, max(0, (y - 88) * 0.4)) - r; for (let x = floor(BC - hw); x <= BC + hw; x++) { const u = (x - BC) / hw; f.set(x, y, tone(NAVY, clamp(0.56 - abs(u) * 0.16 - u * 0.1 - (y - 16) / 150 * 0.18 + (abs(u) > 0.95 ? -0.2 : 0) + (noise(x * 0.2, y * 0.2) - 0.5) * 0.1 + (y < 20 ? 0.2 : 0)), x, y, 0.6)); } }
  for (const d of [-1, 1]) { pipe(f, BC + d * 80 - (d < 0 ? 2 : 1), 34, 3, 128, GOLD); for (let y = 24; y < 164; y++) f.set(BC + d * 73, y, GOLD[y % 2 ? 3 : 2]); }
  // the sign
  plate(f, 22, 19, 144, 25, GOLD, { v: 0.52 }); plate(f, 25, 22, 138, 19, BLACK, { v: 0.22, bevel: 0.05, grain: 0.05 }); for (let y = 23; y < 40; y += 2) for (let x = 27; x < 162; x += 2) f.set(x, y, px("#1c1a20"));
  const pane = (x: number, y: number, w: number, h: number, s: number) => { plate(f, x - 2, y - 2, w + 4, h + 4, GOLD, { v: 0.5, round: 2 }); for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { const g = ((i + j * 0.8 + s) % 34) < 8 ? 0.22 : ((i + j * 0.8 + s) % 34) < 11 ? 0.12 : 0, base = lit ? 0.62 : 0.3; f.set(x + i, y + j, tone(lit ? ramp("#7a4a12", "#d08a24", "#ffc44a", "#ffe89a", "#fffbe0") : GLASS, clamp(base - (j / h) * 0.26 + g), x + i, y + j, 0.6)); } if (lit) for (let q = 0; q < floor(w / 13); q++) { const X = x + 7 + q * 13; f.disc(X, y + h - 7, 4, 4.4, () => px("#3a1e10")); f.rect(X - 5, y + h - 4, 11, 4, px("#3a1e10")); if (q % 3 === 1) f.rect(X - 6, y + h - 10, 13, 1, px("#3a1e10")); } };
  pane(26, 49, 62, 26, 4); pane(100, 49, 62, 26, 18); pane(26, 100, 62, 32, 10); pane(100, 100, 62, 32, 26);
  // his headband goes all the way round
  for (let x = 12; x < 177; x++) { const u = (x - BC) / 82, y0 = 79 + (1 - u * u) * 2; for (let j = 0; j < 15; j++) { const y = floor(y0 + j), crease = sin(x * 0.26 + j * 0.5) > 0.86 || sin(x * 0.11 - j * 0.35) > 0.94; f.set(x, y, j < 2 || j > 12 ? tone(GOLD, clamp(0.74 - abs(u) * 0.24), x, y, 0.5) : tone(WHITE, clamp(0.98 - j * 0.03 - abs(u + 0.1) * 0.34 - (crease ? 0.24 : 0)), x, y, 0.5)); } f.set(x, floor(y0) - 1, K); f.set(x, floor(y0) + 15, NAVY[0]); }
  // the figurehead: a gold skull in headphones, crossed bones behind it
  { const s = new Sculpt(70, 60), M: Record<number, [Ramp, number, number, number]> = { 1: [GOLD, 0.1, 0, 0.7], 2: [BLACK, 0.05, 0, 0.5], 3: [WHITE, 0.08, 0, 0.3] }; for (const d of [-1, 1]) { s.limb([[35 - d * 28, 50], [35, 34], [35 + d * 28, 16]], 3, 3, 0, 1); for (const e of [-1, 1]) { s.ell(35 - d * 29, 50 + e * 3, 4, 3.6, 2, 4, 1); s.ell(35 + d * 29, 16 + e * 3, 4, 3.6, 2, 4, 1); } } s.ell(35, 26, 17, 16, 10, 15, 1); s.ell(35, 42, 10, 8, 10, 10, 1); s.limb([[17, 24], [20, 10], [35, 5], [50, 10], [53, 24]], 2.6, 2.6, 22, 2); for (const d of [-1, 1]) s.ell(35 + d * 18, 27, 5, 7.4, 24, 6, 2); s.limb([[19, 19], [35, 16], [51, 19]], 4, 4, 26, 3); const k = s.render(M, { rim: px("#fff2b0"), ink: K, top: 0.75, under: 0.3 }); for (const d of [-1, 1]) { k.disc(35 + d * 7, 29, 4.4, 4.6, () => K); k.disc(35 + d * 7, 29, 2, 2, () => px(lit ? "#fff6c0" : "#7a420c")); } k.rect(34, 35, 3, 3, K); for (let i = -2; i <= 2; i++) k.rect(34.5 + i * 4, 42, 1, 6, K); f.blit(k, BC - 35, 56); }
  // grille, lamps, bumper, plate
  for (let y = 138; y < 160; y++) for (let x = 40; x < 149; x++) f.set(x, y, y % 4 === 0 ? tone(GOLD, 0.66, x, y, 0.4) : y % 4 === 1 ? GOLD[1] : BLACK[1]);
  for (const d of [-1, 1]) { lamp(f, BC + d * 68, 148, 9, lit); ball(f, BC + d * 68, 164, 4, 3, ramp("#6a2008", "#e8641a", "#ffb04a", "#fff0c8"), 0.6); } pipe(f, 8, 158, 172, 10, GOLD); for (let i = 0; i < 22; i++) { f.set(13 + i * 7.6, 162, GOLD[6]); f.set(13 + i * 7.6, 163, GOLD[1]); }
  for (const d of [-1, 1]) { const x = BC + d * 88; f.line(BC + d * 80, 96, x, 100, GOLD[3], 2); ball(f, x, 107, 5, 9, GOLD, 0.5); f.disc(x, 107, 3.4, 7, (a, b, X, Y) => tone(GLASS, clamp(0.7 - a * 0.3 - b * 0.4), X, Y, 0.5)); }
  f.outline(K); return f;
}
/** A transponder snail that films things. */
function snail(awake: boolean) {
  const s = new Sculpt(56, 52), M: Record<number, [Ramp, number, number, number]> = { 1: [SKIN, 0.08, 0, 0.3], 2: [NAVY, 0.1, 0, 0.6], 3: [GOLD, 0.08, 0, 0.7], 4: [WHITE, 0.04, 0, 0.5] };
  s.ell(5, 46, 4, 3, 0, 3, 1); s.n = 40; s.limb([[5, 46], [18, 45], [32, 44], [42, 42]], 3, 6, 0, 1); s.ell(43, 40, 8, 8, 3, 8, 1); s.ell(43, 33, 8.4, 9, 8, 9, 1); s.ell(20, 29, 16, 15, 4, 14, 2); for (let i = 0; i < 60; i++) { const a = i / 60 * PI * 4.2, r = 13.5 * (1 - i / 66); s.n = 900; s.ell(20 + cos(a) * r, 29 + sin(a) * r * 0.94, 1.7, 1.7, 17, 2, 3); }
  const up = awake ? 0 : 9; for (const d of [0, 1]) { s.limb([[40 + d * 6, 28], [40 + d * 7, 20 + up * 0.5], [41 + d * 8, 12 + up]], 2, 1.6, 16 + d, 1); s.ell(41 + d * 8, 9 + up, 5, 5, 24 + d * 3, 5, awake ? 4 : 1); }
  const f = s.render(M, { rim: px("#fff0c8"), ink: K, top: 0.75, under: 0.3 }); if (awake) for (const d of [0, 1]) { f.disc(43 + d * 8, 9, 2.6, 3, () => px("#1d2a68")); f.disc(44 + d * 8, 9, 1.2, 1.4, () => K); f.set(42 + d * 8, 7, px("#ffffff")); } else for (const d of [0, 1]) for (let i = -3; i <= 3; i++) f.set(41 + d * 8 + i, 18 + (abs(i) < 2 ? 1 : 0), K);
  for (let i = 0; i < 6; i++) f.set(41 + i, 35 + (i > 0 && i < 5 ? 1 : 0), px("#7a3020")); f.disc(12, 14, 3, 2.6, () => K); f.disc(12, 14, 2, 1.7, () => px(awake ? "#ff2a3a" : "#5a1018")); if (awake) f.set(11, 13, px("#ffd0d0")); return f;
}
{ const p = new Fb(BW * 2 + 58, BH); p.blit(bus(false), 0, 0); p.blit(bus(true), BW, 0); p.blit(snail(false), BW * 2 + 1, 0); p.blit(snail(true), BW * 2 + 1, 54); save("creator-props", p); }
void bayer;
