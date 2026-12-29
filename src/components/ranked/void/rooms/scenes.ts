import { addPx, bayer, clamp, Fb, fbm, noise, px, ramp, seeded, tone, type Ramp } from "../../abyss/engine";
import { glyph } from "../KingdomScene";

/*
 * Painted rooms behind every ranked window. Each painter draws its still room once and then only touches the
 * few pixels that move (flames, lanterns, dust), so a room costs one small canvas. Original scenery only.
 */
export type RoomId = "milestones" | "shop" | "achievements" | "characters" | "locker" | "bans" | "log" | "raid" | "treasury" | "decks";
type Painter = (W: number, H: number, opt: { step?: number }) => { fb: Fb; draw: (t: number) => void };

const K = px("#02030c");
const STONE = ramp("#030316", "#080926", "#10133a", "#1b2252", "#2b376f", "#435592", "#6b82bb", "#a3b9e4", "#e2eeff");
const GOLD = ramp("#1c0d04", "#3f1f07", "#70400c", "#a86a14", "#d99a25", "#f6c84a", "#ffe98c", "#fffce0");
const WOOD = ramp("#0a0507", "#170b0a", "#28140f", "#3d2014", "#58301a", "#7a4722", "#a3652d", "#cf8f43", "#f3c26b");
const NIGHT = ramp("#05051c", "#0b0a30", "#161048", "#2a1766", "#451f78", "#692a82", "#943a80", "#c25072", "#e8735c", "#fb9d52", "#ffc862", "#ffeaa0");
const IRON = ramp("#05070f", "#0d1220", "#1a2336", "#2e3b54", "#4d5f7e", "#8194b2", "#c3d2e6");
const PAPER = ramp("#3a2412", "#6b4a26", "#9c7440", "#c79f62", "#e4c68a", "#f4e0b0", "#fdf3d2");
const RED = ramp("#1c0410", "#4a0a22", "#8c1435", "#cf2a4c", "#ff5c72", "#ffa5a4");
const FIRE = ramp("#7a1c06", "#d2480c", "#ff8a1e", "#ffc648", "#fff6c0");
const BLUE = ramp("#0b2a7a", "#1660c8", "#2fb0f4", "#8cf0ff", "#f4ffff");
const LIQ: Ramp[] = [ramp("#031428", "#0a2f5c", "#1258a0", "#2a90dd", "#66c4ff", "#c4ecff"), ramp("#2a1002", "#6b2c05", "#b85a0c", "#ee9320", "#ffc94a", "#ffeeb0"), ramp("#1c0410", "#4a0a22", "#8c1435", "#cf2a4c", "#ff5c72", "#ffa5a4"), ramp("#04140c", "#0b2e1b", "#14522f", "#1f8048", "#38b568", "#b0f5c4"), ramp("#120620", "#2a0f49", "#4b1c80", "#7432b8", "#a55ceb", "#e0b8ff")];

/* ---------- kit ---------- */
function bricks(f: Fb, x0: number, y0: number, x1: number, y1: number, m: Ramp, li: (x: number, y: number) => number, bw = 22, bh = 10) {
  for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) {
    const r = Math.floor(y / bh), X = x + (r % 2) * (bw / 2) + 990, c = Math.floor(X / bw), fx = X % bw, fy = y - r * bh, edge = fx < 1 || fy < 1;
    const t = li(x, y) + (noise(c * 7.3, r * 5.1) - 0.5) * 0.2 + (noise(x * 0.35, y * 0.35) - 0.5) * 0.16 + (fy === 1 || fx < 2 ? 0.09 : fy === bh - 1 ? -0.07 : 0);
    f.set(x, y, edge ? m[0] : tone(m, clamp(t, 0.02, 0.95), x, y, 0.85));
  }
}
function planks(f: Fb, y0: number, m: Ramp, cx: number, li: (x: number, y: number) => number, w = 15) {
  for (let y = y0; y < f.h; y++) for (let x = 0; x < f.w; x++) {
    const z = 1 + (y - y0) * 0.03, p = (x - cx) / z / w + 400, i = Math.floor(p), q = p - i;
    f.set(x, y, tone(m, clamp(li(x, y) + (noise(i * 9 + q * 1.2, y * 0.14 + i) - 0.5) * 0.34 - (q < 0.07 ? 0.34 : q < 0.14 ? -0.08 : 0) - ((y + i * 17) % 41 === 0 ? 0.3 : 0) + (y === y0 ? 0.22 : 0)), x, y, 0.8));
  }
}
function slabs(f: Fb, y0: number, m: Ramp, cx: number, li: (x: number, y: number) => number) {
  for (let y = y0; y < f.h; y++) for (let x = 0; x < f.w; x++) {
    const z = y - y0 + 8, p = ((x - cx) / z) * 1.6 + 60, r = 190 / z, i = Math.floor(p), j = Math.floor(r), e = (p - i) * z < 1.7 || (r - j) * z * z < 190 * 1.1;
    f.set(x, y, tone(m, clamp(li(x, y) + (noise(i * 7, j * 3) - 0.5) * 0.18 + (noise(x * 0.2, y * 0.6) - 0.5) * 0.12 - (e ? 0.22 : 0)), x, y, 0.85));
  }
}
function column(f: Fb, cx: number, w: number, y0: number, y1: number, m: Ramp, side = 1, base = 0.42) {
  const h = w / 2;
  for (let y = y0; y < y1; y++) for (let x = -h; x < h; x++) {
    const v = x / h, flute = Math.sin(v * 9.5) * 0.09;
    f.set(cx + x, y, tone(m, clamp(base + v * side * 0.24 - v * v * 0.2 + flute + (fbm(x * 0.2 + cx, y * 0.06, 3) - 0.5) * 0.22), cx + x, y, 0.8));
  }
  for (const [y, s] of [[y0, 1], [y1, -1]] as const) for (let k = 0; k < 9; k++) {
    const ww = h + [5, 5, 4, 3, 2, 4, 4, 2, 1][k];
    for (let x = -ww; x < ww; x++) f.set(cx + x, y + s * k - (s < 0 ? 1 : 0), k === 5 || k === 6 ? GOLD[clamp(Math.round(4 + (x / ww) * side * 2 - (k === 6 ? 1.4 : 0)), 1, 6)] : tone(m, clamp(base + 0.12 - k * 0.03 + (x / ww) * side * 0.2), cx + x, y, 0.7));
    if (k === 8) for (let x = -ww; x < ww; x++) f.set(cx + x, y + s * 9 - (s < 0 ? 1 : 0), m[0]);
  }
}
function coin(f: Fb, x: number, y: number, rx: number, ry: number, k = 0) {
  f.disc(x, y + 1.4, rx, ry, () => GOLD[1]);
  f.disc(x, y, rx, ry, (nx, ny) => GOLD[clamp(Math.round((nx * nx + ny * ny > 0.6 ? (nx + ny < 0 ? 7 : 3) : 5) + k), 0, 7)]);
}
function heap(f: Fb, cx: number, base: number, w: number, h: number, seed: number) {
  const r = seeded(seed), n = Math.round(w * h * 0.2);
  for (let i = 0; i < n; i++) { const p = r() * 2 - 1, y = base - (1 - Math.abs(p) ** 1.7) * h * (1 - i / n); coin(f, cx + p * w, y, 2 + r() * 1.5, 1.2 + r() * 0.8, r() < 0.35 ? -1 : 0); }
  for (let i = 0; i < 3 + w / 9; i++) { const p = r() * 1.4 - 0.7, c = [px("#ff4a66"), px("#52e0b0"), px("#6ac0ff")][i % 3], y = base - (1 - Math.abs(p) ** 1.7) * h * 0.7; f.rect(cx + p * w - 1, y - 1, 3, 3, K); f.rect(cx + p * w, y - 1, 2, 2, c); f.set(cx + p * w, y - 1, px("#ffffff")); }
}
/** A banded treasure chest seen from the front; `glow` cracks the lid open. */
export function paintChest(f: Fb, cx: number, base: number, z: number, m: Ramp, body: Ramp, glow: boolean) {
  const W = 26 * z, H = 40 * z;
  for (let y = 0; y < H; y++) for (let x = -W; x <= W; x++) {
    const v = y / H, lid = v < 0.42, arch = lid ? 0.42 - Math.sqrt(Math.max(0, 1 - (x / (W + 2)) ** 2)) * 0.4 : 0; if (lid && v < arch) continue;
    const X = Math.abs(x) / W, gap = glow && v > 0.4 && v < 0.49;
    const band = X > 0.9 || (X > 0.56 && X < 0.7) || (lid && v - arch < 0.05) || v > 0.93 || (v > 0.49 && v < 0.55) || (v > 0.36 && v < 0.42);
    f.set(cx + x, base - H + y, gap ? px(v < 0.44 ? "#fff9d0" : "#ffbf45") : X > 0.98 || v > 0.985 ? K : band ? m[clamp(Math.round(4.2 - (x / W) * 1.3 - (lid ? (v - arch) * 5 : 0.4)), 1, 6)] : tone(body, clamp(0.62 - (x / W) * 0.22 - (Math.floor(y / (6 * z)) !== Math.floor((y - 1) / (6 * z)) ? 0.3 : 0) + (noise(x * 0.22, y * 0.8) - 0.5) * 0.34), cx + x, y, 0.7));
  }
  const s = Math.max(3, Math.round(5 * z)); f.rect(cx - s, base - H * 0.6, s * 2, s * 2.2, K); f.rect(cx - s + 1, base - H * 0.6 + 1, s * 2 - 2, s * 2.2 - 2, m[5]); f.rect(cx - 1, base - H * 0.6 + 3, 2, s, K);
}
function bottle(f: Fb, cx: number, base: number, h: number, w: number, m: Ramp, seed: number) {
  for (let y = 0; y < h; y++) { const v = y / h, hw = v < 0.3 ? Math.max(1.2, w * 0.24) : Math.min(w / 2, w * 0.24 + (v - 0.3) * w * 1.4) - (v > 0.94 ? 1 : 0); for (let x = -hw; x <= hw; x++) f.set(cx + x, base - h + y, v < 0.13 ? WOOD[6] : Math.abs(x) > hw - 1 ? m[4] : v > 0.46 ? tone(m, clamp(0.5 - x / w * 0.5 + (fbm(x * 0.3 + seed, y * 0.3, 2) - 0.5) * 0.8), cx + x, y, 0.8) : m[1]); if (y === Math.round(h * 0.5)) f.set(cx - hw + 2, base - h + y, px("#ffffff")); }
}
function flame(f: Fb, x: number, y: number, h: number, t: number, m: Ramp, seed = 0) {
  for (let j = 0; j < h; j++) { const v = j / h, w = Math.sin((1 - v) * 2.5) * h * 0.26 * (0.8 + 0.2 * Math.sin(t * 9 + seed + j)), ox = Math.sin(t * 6 + seed + v * 4) * v * h * 0.16; for (let i = -w; i <= w; i++) f.set(x + i + ox, y - j, m[clamp(Math.round(4.3 - v * 3 - Math.abs(i / (w + 0.1)) * 1.8), 0, 4)]); }
}
function lantern(f: Fb, x: number, y: number, t: number, seed: number, m: Ramp = FIRE) {
  const s = Math.sin(t * 1.1 + seed) * 2.6, X = x + s; f.line(x, 0, X, y, WOOD[2]);
  f.rect(X - 4, y, 9, 2, GOLD[4]); f.rect(X - 2, y - 2, 5, 2, GOLD[5]); f.rect(X - 4, y + 11, 9, 2, GOLD[3]); f.rect(X - 3, y + 2, 7, 9, m[1]); f.rect(X - 2, y + 3, 5, 7, m[2]); f.rect(X - 1, y + 4, 3, 5, Math.sin(t * 8 + seed) > -0.5 ? m[4] : m[3]); f.rect(X - 4, y + 2, 1, 9, GOLD[2]); f.rect(X + 4, y + 2, 1, 9, GOLD[2]);
}
function books(f: Fb, x0: number, x1: number, base: number, h: number, seed: number) {
  const r = seeded(seed); let x = x0;
  while (x < x1 - 2) { const w = 2 + Math.floor(r() * 3), hh = h * (0.66 + r() * 0.34), m = [RED, LIQ[0], LIQ[3], WOOD, LIQ[4]][Math.floor(r() * 5)], lean = r() < 0.12 ? 1 : 0; for (let j = 0; j < hh; j++) for (let i = 0; i < w; i++) f.set(x + i + (lean ? Math.floor(j / 5) : 0), base - 1 - j, i === w - 1 ? m[0] : Math.abs(j - hh * 0.75) < 1 ? GOLD[4] : m[i === 0 ? 3 : 2]); x += w + (lean ? 3 : 0); }
}
function shelf(f: Fb, x0: number, x1: number, y: number) { for (let x = x0; x < x1; x++) { f.set(x, y, WOOD[7]); f.set(x, y + 1, WOOD[5]); f.set(x, y + 2, WOOD[3]); f.set(x, y + 3, K); } for (const x of [x0 + 3, x1 - 6]) for (let j = 0; j < 6; j++) f.rect(x, y + 3 + j, 3 - j * 0.4, 1, WOOD[4]); }
const motes = (n: number, seed: number) => { const r = seeded(seed); return Array.from({ length: n }, () => [r(), r(), r(), r()]); };
function dust(f: Fb, ms: number[][], t: number, cols: number[], up = 5, y0 = 0, y1 = 1) { for (const [a, b, c, d] of ms) { const y = (((b - (t * up * (0.3 + c)) / f.h) % 1) + 1) % 1; if (Math.sin(t * 2 + d * 30) < -0.4) continue; f.set(a * f.w + Math.sin(t * 0.6 + d * 9) * 5, (y0 + y * (y1 - y0)) * f.h, cols[Math.floor(d * cols.length)]); } }
function clouds(f: Fb, m: Ramp, hy: number, sx: number, sy: number, seed: number, bias = 0) {
  for (let y = 0; y < hy; y++) for (let x = 0; x < f.w; x++) { const v = y / hy, d = Math.hypot((x - sx) / f.w * 1.7, (y - sy) / hy), n = fbm(x * 0.012 + seed, y * 0.05 + seed, 5), streak = n > 0.54 ? (n - 0.54) * 1.5 : 0; f.set(x, y, tone(m, clamp(0.1 + bias + v * 0.3 + clamp(0.75 - d) * 0.62 + streak * (0.3 + clamp(1 - d) * 1.3) - (n < 0.4 ? 0.08 : 0)), x, y, 0.95)); }
}
function stars(f: Fb, n: number, seed: number, y1: number) { const r = seeded(seed); for (let i = 0; i < n; i++) { const x = r() * f.w, y = r() * y1, b = r(); f.set(x, y, px(b > 0.85 ? "#ffffff" : b > 0.5 ? "#9db4ff" : "#54589c")); if (b > 0.96) { f.set(x + 1, y, px("#9db4ff")); f.set(x - 1, y, px("#9db4ff")); f.set(x, y + 1, px("#9db4ff")); f.set(x, y - 1, px("#9db4ff")); } } }
function sea(f: Fb, y0: number, m: Ramp, sx: number) { for (let y = y0; y < f.h; y++) for (let x = 0; x < f.w; x++) { const d = y - y0, n = Math.sin(x * 0.16 + d * 1.7) + Math.sin(x * 0.05 - d * 0.9); f.set(x, y, tone(m, clamp(0.5 - d / (f.h - y0) * 0.36 + n * 0.06 + clamp(1 - Math.abs(x - sx) / (14 + d * 1.4)) * (n > 0 ? 0.42 : 0.14)), x, y, 0.8)); } }
const start = (W: number, H: number) => { const fb = new Fb(W, H), bg = new Fb(W, H); return { fb, bg, still: () => fb.d.set(bg.d) }; };
const focal = (W: number, k = 0.68) => Math.round(W * (W < 260 ? 0.62 : k));
function vignette(f: Fb, left = 0.5) { for (let y = 0; y < f.h; y++) for (let x = 0; x < f.w; x++) { const v = clamp(left * (1 - x / (f.w * 0.5))) + clamp((y / f.h - 0.86) * 2.2) + clamp((x / f.w - 0.93) * 3); if (v > 0) { const k = 1 - clamp(Math.round(v * 7 + bayer(x, y) * 0.95) / 7, 0, 0.72), i = y * f.w + x, c = f.d[i]; f.d[i] = (0xff000000 | (((c >> 16) & 255) * k) << 16 | (((c >> 8) & 255) * k) << 8 | (c & 255) * k) >>> 0; } } }

/* ---------- Shop: a night market inside the ruined arcade ---------- */
const shop: Painter = (W, H) => {
  const { fb, bg, still } = start(W, H), cx = focal(W), fy = H - 30, r = seeded(5);
  clouds(bg, NIGHT, fy, cx, H * 0.9, 4, -0.04); stars(bg, 90, 3, H * 0.6);
  for (let i = 0; i < W / 13; i++) { const x = i * 13 + r() * 6, h = 14 + r() * 26, w = 9 + r() * 8; for (let y = 0; y < h; y++) for (let k = 0; k < w; k++) bg.set(x + k, fy - y, px(k < 1 ? "#5a3a7c" : "#1a1040")); for (let k = 0; k < 5; k++) if (r() > 0.4) bg.rect(x + 2 + r() * (w - 4), fy - r() * h, 1, 2, px("#ffb04a")); }
  for (const x of [cx - 118, cx + 104]) { bricks(bg, x, 0, x + 20, fy, STONE, (X, y) => 0.4 + (x < cx ? (X - x) / 60 : (x + 20 - X) / 60) + (y / H - 0.5) * 0.2, 20, 11); for (let y = 0; y < fy; y++) { bg.set(x, y, K); bg.set(x + 19, y, STONE[x < cx ? 6 : 1]); } }
  for (let y = 26; y < fy; y++) for (let x = cx - 98; x < cx + 104; x++) bg.set(x, y, tone(WOOD, clamp(0.3 + 0.2 * clamp(1 - Math.abs(x - cx) / 110) - (y - 26) / 400 - ((x - cx + 500) % 13 === 0 ? 0.24 : 0) + (noise(Math.floor((x + 9) / 13) * 5, y * 0.16) - 0.5) * 0.24), x, y, 0.8));
  shelf(bg, cx - 94, cx - 34, 52); shelf(bg, cx + 38, cx + 100, 52); shelf(bg, cx - 94, cx - 40, 78); shelf(bg, cx + 44, cx + 100, 78);
  for (let i = 0; i < 7; i++) { bottle(bg, cx - 88 + i * 8.4, 52, 12 + (i * 7) % 8, 7, LIQ[i % 5], i * 3); if (i < 6) bottle(bg, cx + 45 + i * 9.4, 52, 12 + (i * 5) % 9, 8, LIQ[(i + 2) % 5], i * 5); }
  books(bg, cx - 92, cx - 62, 78, 15, 8); paintChest(bg, cx - 50, 78, 0.34, IRON, WOOD, false); paintChest(bg, cx + 56, 78, 0.36, LIQ[4], LIQ[4], false); heap(bg, cx + 84, 77, 12, 9, 4);
  slabs(bg, fy, STONE, cx, (x, y) => 0.4 + clamp(1 - Math.abs(x - cx) / 190) * 0.24 - (y - fy) / 120);
  const cy = fy - 12; for (let y = cy; y < H; y++) for (let x = cx - 122; x < cx + 128; x++) { const top = y < cy + 5; bg.set(x, y, y === cy ? WOOD[8] : top ? WOOD[6 - Math.floor((y - cy) / 2)] : tone(WOOD, clamp(0.44 - (y - cy) / 90 - ((x + 700) % 25 < 1 ? 0.3 : 0) + (noise(x * 0.08, y * 0.6) - 0.5) * 0.3), x, y, 0.8)); }
  for (let x = cx - 116; x < cx + 120; x += 25) for (let j = 0; j < 9; j++) for (let i = -j; i <= j; i++) if (Math.abs(i) + Math.abs(j - 9) < 9) bg.set(x + i, cy + 12 + j, GOLD[i < 0 ? 5 : 3]);
  for (let y = H - 12; y < H; y++) for (let x = cx - 122; x < cx + 128; x++) bg.set(x, y, tone(WOOD, clamp(0.2 - (y - H + 12) / 60), x, y, 0.8));
  heap(bg, cx - 74, cy + 2, 30, 13, 11); heap(bg, cx + 74, cy + 2, 32, 15, 12); paintChest(bg, cx, cy + 3, 1.12, GOLD, ramp("#1c0a06", "#451c10", "#6b2f1d", "#8f4627", "#bd6a38"), true); heap(bg, cx - 26, cy + 4, 12, 5, 2); heap(bg, cx + 27, cy + 4, 12, 5, 7);
  for (let x = cx - 128; x < cx + 134; x++) { const u = (x - cx + 660) % 22, h = 24 + Math.sqrt(1 - ((u - 11) / 11.5) ** 2) * 7; for (let y = 0; y < h; y++) bg.set(x, y, tone(Math.floor((x - cx + 660) / 22) % 2 ? RED : PAPER, clamp(0.66 - y / 62 - Math.abs(u - 11) / 60 + (y > 21 && y < 23 ? -0.3 : 0)), x, y, 0.7)); bg.set(x, h, K); bg.set(x, h - 1, GOLD[3]); }
  bg.glow(cx, cy - 26, 104, 96, 52, 6); bg.glow(cx - 64, 44, 60, 70, 34, 6); bg.glow(cx + 72, 44, 60, 70, 34, 6); vignette(bg, 0.6);
  const ms = motes(34, 8);
  return { fb, draw(t) { still(); for (const [x, y, s] of [[cx - 62, 32, 0], [cx + 66, 35, 2], [cx - 108, 40, 4], [cx + 114, 30, 5]]) { lantern(fb, x, y, t, s); fb.glow(x, y + 7, 24 + Math.sin(t * 7 + s) * 1.4, 70, 34, 4); } for (let i = 0; i < 7; i++) { const s = Math.sin(t * 2.2 + i * 2.1); if (s > 0.55) { const x = cx - 78 + ((i * 47) % 158), y = cy - 6 - (i % 3) * 3; fb.line(x - 2, y, x + 2, y, px("#fffbe0")); fb.line(x, y - 2, x, y + 2, px("#fffbe0")); } } dust(fb, ms, t, [px("#ffc648"), px("#ff8a1e")], 7); } };
};

/* ---------- Achievements: the hall of honours ---------- */
const achievements: Painter = (W, H) => {
  const { fb, bg, still } = start(W, H), cx = focal(W), fy = H - 32, M = ramp("#030a1c", "#071532", "#0d2450", "#163a74", "#245a9c", "#4488c4", "#86c0e6", "#d4f0ff");
  bricks(bg, 0, 0, W, fy, M, (x, y) => 0.32 + clamp(0.8 - Math.hypot((x - cx) / 130, (y - 50) / 80)) * 0.36, 30, 13);
  for (const o of [-168, -84, 84, 168]) { const x0 = cx + o; for (let y = 10; y < fy - 14; y++) for (let x = -15; x <= 15; x++) { const a = y < 26 ? Math.sqrt(Math.max(0, 1 - ((26 - y) / 16) ** 2)) * 15 : 15; if (Math.abs(x) > a) continue; const e = Math.abs(x) > a - 2; bg.set(x0 + x, y, e ? GOLD[x < 0 ? 5 : 3] : x % 7 === 0 || y % 17 === 0 ? K : tone(ramp("#12408a", "#2a7ccc", "#7cc8f4", "#dcf6ff"), clamp(0.86 - y / 110 + (noise(Math.floor((x + 21) / 7) * 5 + o, Math.floor(y / 17) * 3) - 0.5) * 0.5), x, y, 0.9)); } }
  for (const o of [-210, -126, -46, 46, 126, 210]) column(bg, cx + o, 17, 0, fy, M, o < 0 ? 1 : -1, 0.46);
  slabs(bg, fy, M, cx, (x, y) => 0.62 + clamp(1 - Math.abs(x - cx) / 90) * 0.26 - (y - fy) / 120);
  for (let y = fy; y < H; y++) { const w = 17 + (y - fy) * 0.9; for (let x = -w; x <= w; x++) bg.set(cx + x, y, Math.abs(x) > w - 2.4 ? GOLD[4] : tone(RED, clamp(0.56 - Math.abs(x) / w * 0.2 + (noise(x * 0.3, y * 0.4) - 0.5) * 0.2), cx + x, y, 0.7)); }
  const disc = (y0: number) => { for (let k = 0; k < 24; k++) { const a = k * 0.2618; for (let i = 27; i < (k % 2 ? 36 : 44); i += 0.5) for (let j = -2.8 * (1 - (i - 27) / 18); j <= 2.8 * (1 - (i - 27) / 18); j += 0.5) bg.set(cx + Math.cos(a) * i - Math.sin(a) * j, y0 + Math.sin(a) * i + Math.cos(a) * j, GOLD[j < 0 ? 5 : 3]); } bg.disc(cx, y0, 29, 29, (nx, ny, x, y) => { const q = Math.hypot(nx, ny); return q > 0.94 ? K : q > 0.84 ? GOLD[nx + ny < 0 ? 6 : 3] : tone(ramp("#04041a", "#0a0a34", "#1a1660", "#32289a"), clamp(q ** 3), x, y); }); }; disc(48);
  const plinth = (x: number, w: number, h: number) => { for (let y = 0; y < h; y++) for (let i = -w; i <= w; i++) { const cap = y < 4 || y > h - 4, ww = cap ? w : w - 3; if (Math.abs(i) > ww) continue; bg.set(x + i, fy + 6 - h + y, y === 0 ? M[7] : y === 3 ? GOLD[4] : cap ? M[5] : tone(M, clamp(0.62 - i / w * 0.24 - y / h * 0.2), x + i, y, 0.7)); } };
  plinth(cx, 25, 26);
  { const y0 = fy - 20; for (let y = 0; y < 44; y++) { const v = y / 44, w = v < 0.5 ? 17 - v * v * 26 : v < 0.62 ? 5 : v < 0.7 ? 7 : v < 0.86 ? 3.4 : 5 + (v - 0.86) * 60; for (let x = -w; x <= w; x++) bg.set(cx + x, y0 - 44 + y, Math.abs(x) > w - 1 ? GOLD[1] : y < 2 ? GOLD[7] : tone(GOLD, clamp(0.66 - x / w * 0.24 + (Math.abs(x + w * 0.42) < 1.6 ? 0.3 : 0) - (v > 0.5 ? 0.06 : 0) - (Math.abs(v - 0.3) < 0.03 ? 0.2 : 0)), cx + x, y, 0.6)); } for (const s of [1, -1]) for (let a = -1.3; a < 1.7; a += 0.02) for (let q = 8; q < 11; q++) bg.set(cx + s * (15 + Math.cos(a) * q), y0 - 31 + Math.sin(a) * q * 1.1, GOLD[q === 8 ? 6 : q === 9 ? 5 : 2]); glyph(bg, cx - 4, y0 - 39, 7, 1, () => GOLD[1]); }
  for (const [o, k] of [[-66, 0], [66, 1]] as const) { plinth(cx + o, 15, 18); const y0 = fy - 14; if (k) { for (let j = 0; j < 20; j++) for (let i = -1; i < 2; i++) bg.set(cx + o + i, y0 - j, IRON[4 - i]); bg.disc(cx + o, y0 - 22, 11, 11, (nx, ny) => { const q = Math.hypot(nx, ny); return q > 0.84 ? IRON[nx + ny < 0 ? 6 : 3] : tone(LIQ[0], 0.6 - (nx + ny) * 0.3, nx * 20, ny * 20); }); bg.disc(cx + o, y0 - 22, 3.5, 3.5, () => IRON[6]); } else { for (let i = 0; i < 24; i++) { const p = Math.abs((i % 8) - 4), h = 8 + p * 2.4; for (let j = 0; j < h; j++) bg.set(cx + o - 12 + i, y0 - j, j < 4 ? GOLD[3] : GOLD[clamp(6 - Math.floor(i / 6), 3, 7)]); } for (const i of [-8, 0, 8]) bg.rect(cx + o + i - 1, y0 - 3, 3, 2, px("#ff4a66")); } }
  for (const o of [-105, 105]) for (let y = 14; y < 74; y++) for (let x = -10; x <= 10; x++) { if (y > 66 + Math.abs(x) * 0.7) continue; bg.set(cx + o + x + Math.sin(y * 0.09) * 1.5, y, Math.abs(x) > 8 ? GOLD[4] : Math.hypot(x, y - 38) < 6 ? (Math.hypot(x, y - 38) < 3.6 ? K : GOLD[6]) : tone(o < 0 ? RED : LIQ[4], clamp(0.6 - y / 190 + Math.sin(x * 0.6) * 0.1), x, y, 0.7)); }
  for (const o of [-168, -84, 84, 168]) for (let y = 30; y < H; y++) for (let k = 0; k < 24; k++) { const x = cx + o - 12 + k + (y - 30) * (o < 0 ? 0.5 : -0.5), i = Math.floor(x); if (i >= 0 && i < W && (i + y) % 2 === 0) bg.set(i, y, addPx(bg.get(i, y), 16, 34, 48)); }
  bg.glow(cx, 50, 96, 74, 54, 14); vignette(bg, 0.62); const ms = motes(60, 4);
  return { fb, draw(t) { still(); dust(fb, ms, t, [px("#dcf6ff"), px("#7cc8f4"), px("#ffe98c")], 3); const q = Math.floor(t * 9) % 60; for (let j = 0; j < 40; j++) { const x = cx - 22 + q + j * 0.4, y = fy - 24 - j; if (x > cx - 15 && x < cx + 15 && fb.get(x, y) !== bg.get(0, 0) && q < 44 && j > 20) fb.set(x, y, px("#fffbe0")); } for (let i = 0; i < 5; i++) if (Math.sin(t * 2.4 + i * 1.9) > 0.7) { const x = cx - 40 + i * 20, y = 20 + (i * 31) % 50; fb.line(x - 3, y, x + 3, y, px("#fff6c0")); fb.line(x, y - 3, x, y + 3, px("#fff6c0")); } } };
};

/* ---------- Characters: the flagship's deck at dusk ---------- */
const characters: Painter = (W, H) => {
  const { fb, bg, still } = start(W, H), cx = Math.round(W * 0.5), hy = H - 62, fy = H - 40;
  clouds(bg, NIGHT, hy, cx, hy, 21, 0.02); stars(bg, 70, 12, hy * 0.5); sea(bg, hy, ramp("#0b0a30", "#1c1354", "#3c2478", "#8a3f80", "#e87a5a", "#ffc862"), cx);
  for (let y = 4; y < fy - 12; y++) { const v = (y - 4) / (fy - 16), w = Math.min(W * 0.44, 118) * (0.86 + Math.sin(v * 3) * 0.12); for (let x = -w; x <= w; x++) { const hem = v > 0.93 && Math.abs(Math.sin(x * 0.05)) * 0.07 + 0.93 < v; if (hem) continue; const d = Math.hypot(x, (y - (fy - 16) * 0.46)); bg.set(cx + x, y, d < 32 ? (d < 24 ? tone(ramp("#04041a", "#0c0a38", "#241a70"), clamp(d / 24) ** 3, cx + x, y) : GOLD[x + y - 40 < 0 ? 6 : 4]) : Math.abs(((Math.atan2(y - (fy - 16) * 0.46, x) + 9) % 0.5236) - 0.2618) < 0.09 && d < 44 ? GOLD[5] : tone(ramp("#0e0a34", "#1e1658", "#34249a", "#5a40d0", "#8a78f0", "#cfc6ff"), clamp(0.5 + Math.sin(x * 0.11 + v * 2) * 0.13 - Math.abs(x) / w * 0.22 - (Math.round(x + 400) % 37 === 0 ? 0.16 : 0) - v * 0.12 + (v < 0.05 ? 0.2 : 0)), cx + x, y, 0.85)); } }
  for (let x = cx - 132; x < cx + 132; x++) for (let j = 0; j < 5; j++) bg.set(x, 2 + j, WOOD[[8, 6, 5, 4, 1][j]]);
  for (const s of [1, -1]) { for (let i = 0; i < 9; i++) bg.line(cx + s * (128 + i * 9), fy - 6, cx + s * 100, 0, WOOD[i % 2 ? 3 : 2]); for (let y = 8; y < fy - 6; y += 9) bg.line(cx + s * (100 + (y / fy) * 28), y, cx + s * (100 + (y / fy) * 100), y, WOOD[3]); }
  for (let x = 0; x < W; x++) { for (let j = 0; j < 5; j++) bg.set(x, fy - 18 + j, WOOD[[8, 6, 5, 3, 1][j]]); if (x % 13 < 4) for (let j = 5; j < 18; j++) bg.set(x, fy - 18 + j, WOOD[[7, 6, 4, 2][x % 13]]); }
  planks(bg, fy, WOOD, cx, (x, y) => 0.46 + clamp(1 - Math.hypot((x - cx) / 110, (y - fy - 18) / 34)) * 0.34 - (y - fy) / 160);
  for (let a = 0; a < 6.283; a += 0.004) for (const [R, c] of [[62, 5], [58, 3], [44, 4]] as const) bg.set(cx + Math.cos(a) * R, fy + 21 + Math.sin(a) * R * 0.2, GOLD[c]); for (let k = 0; k < 16; k++) { const a = k * 0.3927; bg.line(cx + Math.cos(a) * 45, fy + 21 + Math.sin(a) * 9, cx + Math.cos(a) * 57, fy + 21 + Math.sin(a) * 11.6, GOLD[4]); }
  for (const s of [1, -1]) { const x = cx + s * Math.min(W * 0.4, 168); for (let y = -11; y < 12; y++) for (let i = -9; i <= 9; i++) { const w = 9 - Math.abs(y) * 0.14; if (Math.abs(i) > w) continue; bg.set(x + i, fy + 2 + y, y === -11 ? WOOD[6] : Math.abs(y) === 6 ? IRON[4] : WOOD[clamp(Math.round(5 - i * 0.24 - (i % 4 === 0 ? 1.4 : 0)), 1, 7)]); } paintChest(bg, x + s * 26, fy + 15, 0.5, GOLD, WOOD, false); }
  bg.glow(cx, fy - 20, 120, 60, 34, 30); vignette(bg, 0.25); const ms = motes(40, 9);
  return { fb, draw(t) { still(); for (let i = 0; i < 40; i++) { const y = hy + 2 + (i * 7) % 24, x = (i * 53 + t * (4 + (i % 3) * 2)) % W; if (Math.sin(t * 2 + i) > 0.3 && y < fy - 19) fb.rect(x, y, 3 + (i % 4), 1, px(Math.abs(x - cx) < 60 ? "#ffe3a0" : "#a04f90")); } for (const s of [1, -1]) { const x = cx + s * Math.min(W * 0.34, 112); lantern(fb, x, 26, t, s * 3); fb.glow(x, 34, 28, 60, 32, 6); } dust(fb, ms, t, [px("#ffe98c"), px("#ff9ad0")], 6); } };
};

/* ---------- Boosts & FX: the alchemist's cabin ---------- */
const locker: Painter = (W, H) => {
  const { fb, bg, still } = start(W, H), cx = focal(W), fy = H - 26, M = ramp("#060410", "#0e0a24", "#1a1440", "#2a2064", "#40348c", "#6656b8", "#a094e4");
  for (let y = 0; y < fy; y++) for (let x = 0; x < W; x++) { const p = Math.floor((x - cx + 720) / 18), q = (x - cx + 720) % 18; bg.set(x, y, tone(M, clamp(0.36 + clamp(0.9 - Math.hypot((x - cx) / 140, (y - 70) / 80)) * 0.4 + (noise(p * 6 + q * 0.12, y * 0.09) - 0.5) * 0.3 - (q < 1 ? 0.34 : q < 2 ? -0.1 : 0)), x, y, 0.85)); }
  const pX = cx + 92, pY = 40; bg.disc(pX, pY, 27, 27, (nx, ny) => { const q = Math.hypot(nx, ny); return q > 0.95 ? K : GOLD[clamp(Math.round(4.4 - (nx + ny) * 2 - (q < 0.84 ? 2 : 0)), 1, 7)]; }); for (let k = 0; k < 8; k++) bg.rect(pX + Math.cos(k * 0.785) * 24 - 1, pY + Math.sin(k * 0.785) * 24 - 1, 2, 2, GOLD[7]);
  const glassPane = (f: Fb, flash: number) => f.disc(pX, pY, 20, 20, (nx, ny, x, y) => { const w = ny > 0.36 + Math.sin(x * 0.3) * 0.06; return tone(ramp("#04061e", "#0c1244", "#1c2a7a", "#3a58c0", "#9cc4ff", "#ffffff"), clamp((w ? 0.42 : 0.16) + (fbm(x * 0.07, y * 0.1, 4) - 0.5) * 0.5 + flash), x, y, 0.9); }); glassPane(bg, 0);
  for (const [y, k] of [[34, 0], [62, 1], [90, 2]] as const) { shelf(bg, cx - 128, cx - 44, y); for (let i = 0; i < 8; i++) if ((i + k) % 4 !== 3) bottle(bg, cx - 122 + i * 10.2, y, 13 + ((i * 7 + k * 5) % 9), 9, LIQ[(i + k * 2) % 5], i + k * 9); } books(bg, cx - 74, cx - 58, 62, 16, 3);
  shelf(bg, cx + 66, cx + 128, 90); books(bg, cx + 70, cx + 100, 90, 17, 5); bg.disc(cx + 113, 82, 7, 7, (nx, ny) => LIQ[4][clamp(Math.round(3 - (nx + ny) * 2), 0, 5)]); bg.rect(cx + 108, 87, 11, 3, GOLD[4]);
  for (const [o, l] of [[-30, 14], [-22, 20], [22, 17], [30, 11]]) { bg.line(cx + o, 0, cx + o, l, WOOD[4]); for (let i = 0; i < 26; i++) bg.set(cx + o + Math.sin(i * 2.4) * (1 + i * 0.16), l + i * 0.5, LIQ[3][2 + (i % 3)]); }
  planks(bg, fy, M, cx, (x, y) => 0.5 - (y - fy) / 80 + clamp(1 - Math.abs(x - cx) / 130) * 0.16);
  const ty = fy - 10; for (let y = ty; y < H; y++) for (let x = cx - 74; x < cx + 80; x++) bg.set(x, y, y === ty ? WOOD[8] : y < ty + 5 ? WOOD[6 - ((y - ty) >> 1)] : Math.abs(x - cx) > 60 && Math.abs(x - cx) < 70 ? WOOD[3] : tone(WOOD, clamp(0.16 - (y - ty) / 200), x, y));
  for (let y = H - 13; y < H; y++) for (const o of [-70, 60]) bg.rect(cx + o, y, 10, 1, WOOD[3]);
  // The great flask: copper ring, coiled pipe, storm inside.
  const R = 25, by = ty - 1, gy = by - R - 3; for (let y = 0; y < 20; y++) for (let x = -5; x <= 5; x++) bg.set(cx + x, gy - R - 15 + y, Math.abs(x) > 3 ? LIQ[1][4] : y < 6 ? WOOD[6 - (x > 0 ? 1 : 0)] : LIQ[1][1]);
  bg.rect(cx - 8, gy - R + 1, 17, 3, GOLD[5]); bg.rect(cx - 8, gy - R + 3, 17, 1, GOLD[2]); bg.rect(cx - 15, by - 4, 31, 5, GOLD[3]); bg.rect(cx - 15, by - 4, 31, 1, GOLD[6]);
  for (let i = 0; i < 60; i++) { const t = i / 60, x = cx + 5 + t * 46, y = gy - R - 8 - Math.sin(t * 3.14) * 9 + t * 34 + Math.sin(t * 22) * 2.4; bg.rect(x, y, 3, 3, GOLD[2]); bg.rect(x, y, 2, 1, GOLD[6]); } bottle(bg, cx + 53, by + 1, 24, 15, LIQ[0], 4); bottle(bg, cx - 44, by + 1, 28, 17, LIQ[2], 7); bottle(bg, cx - 62, by + 1, 17, 10, LIQ[3], 2);
  bg.glow(cx, gy, 88, 80, 44, 8); bg.glow(cx - 86, 50, 50, 14, 30, 46); vignette(bg, 0.55); const ms = motes(26, 2), bub = motes(26, 14);
  return { fb, draw(t) { still(); const fl = Math.sin(t * 0.9) > 0.94 ? (Math.sin(t * 40) > 0 ? 0.5 : 0.2) : 0; if (fl) { glassPane(fb, fl); fb.glow(pX, pY, 50, 30, 40, 90); }
    fb.disc(cx, gy, R, R, (nx, ny, x, y) => { const q = Math.hypot(nx, ny); if (q > 0.93) return LIQ[1][nx + ny < 0 ? 5 : 3]; const lvl = -0.18 + Math.sin(nx * 5 + t * 2) * 0.04; if (ny < lvl) return Math.hypot(nx + 0.4, ny + 0.5) < 0.14 ? px("#ffffff") : px("#2a1808"); return tone(LIQ[1], clamp(0.44 + (fbm(nx * 2.4 + Math.sin(t * 0.5) * 0.6, ny * 2.4 - t * 0.5, 3) - 0.5) * 1.6 + (1 - q) * 0.24), x, y, 0.8); });
    if (Math.sin(t * 5) > 0.3) { let X = cx + Math.sin(t * 3) * 5, Y = gy - 2; const r = seeded(Math.floor(t * 8)); for (let i = 0; i < 4; i++) { const x2 = X + (r() - 0.5) * 14, y2 = Y + 5; fb.line(X, Y, x2, y2, px("#ffffff"), 2); X = x2; Y = y2; } }
    for (const [a, b, c] of bub) { const y = (((b - t * 0.35 * (0.5 + c)) % 1) + 1) % 1; fb.set(cx + (a - 0.5) * 34, gy - 3 + y * 22, LIQ[1][5]); fb.set(cx - 44 + (a - 0.5) * 11, by - 12 + y * 10, LIQ[2][5]); }
    for (let i = 0; i < 9; i++) { const v = (t * 0.22 + i / 9) % 1; fb.disc(cx + Math.sin(v * 6 + i) * 4, gy - R - 16 - v * 26, 1 + v * 3, 1 + v * 2, (_, __, x, y) => ((x + y) % 2 ? px("#ffcf7a") : null)); }
    flame(fb, cx - 26, by - 5, 9, t, FIRE, 2); fb.rect(cx - 28, by - 5, 5, 6, PAPER[5]); dust(fb, ms, t, [px("#66c4ff"), px("#ffc94a"), px("#e0b8ff")], 5); } };
};

/* ---------- Banned: Level 6 ---------- */
const bans: Painter = (W, H) => {
  const { fb, bg, still } = start(W, H), cx = Math.round(W / 2), fy = Math.round(H * 0.74), M = ramp("#020408", "#070c12", "#0f171f", "#1a2630", "#2b3b46", "#465a64", "#7c929a"), aw = Math.min(W * 0.43, H * 1.02), ah = H * 0.6;
  bricks(bg, 0, 0, W, fy + 6, M, (x, y) => 0.44 + clamp(0.7 - Math.min(Math.hypot(x - (cx - aw - 13), y - 50), Math.hypot(x - (cx + aw + 13), y - 50)) / 70) * 0.7 - y / H * 0.14, 26, 13);
  for (let y = 0; y <= fy; y++) for (let x = Math.floor(cx - aw - 9); x <= cx + aw + 9; x++) { const X = Math.abs(x - cx), top = fy - ah * Math.sqrt(Math.max(0, 1 - (X / (aw + 9)) ** 4)); if (y < top) continue; const inX = X / aw, topI = fy - (ah - 9) * Math.sqrt(Math.max(0, 1 - inX ** 4)); if (X < aw && y > topI) { const d = Math.hypot((x - cx) / aw, (y - fy + 10) / ah); bg.set(x, y, tone(ramp("#020206", "#0b0912", "#1c121c", "#38202a", "#603436", "#8c5040"), clamp(0.78 - d * 0.6 + (fbm(x * 0.05, y * 0.09, 4) - 0.5) * 0.5 - (y % 19 < 1 || (x + Math.floor(y / 19) * 13) % 34 < 1 ? 0.2 : 0)), x, y, 0.95)); } else { const a = Math.floor(Math.atan2(fy - y, x - cx) * 9); bg.set(x, y, X > aw + 7.5 || y < top + 1.4 ? K : tone(M, clamp(0.58 + (noise(a * 5, 3) - 0.5) * 0.3 - (Math.abs(Math.atan2(fy - y, x - cx) * 9 - a) < 0.08 ? 0.4 : 0)), x, y, 0.8)); } }
  slabs(bg, fy, M, cx, (x, y) => 0.4 + clamp(1 - Math.hypot((x - cx) / (aw * 1.1), (y - fy - 10) / 40)) * 0.24 - (y - fy) / 260);
  for (const s of [1, -1]) for (const o of [0.2, 0.62]) { const X = cx + s * aw * o; bg.rope(X, fy - ah + 14, X + s * 26, fy - ah + 22, 14, IRON[4], IRON[2]); for (let j = 0; j < 26; j++) bg.rect(X + s * 26 + Math.sin(j * 0.2), fy - ah + 20 + j, j % 4 < 2 ? 3 : 1, 1, IRON[j % 4 < 2 ? 5 : 3]); }
  { const r = seeded(9); for (let i = 0; i < 6; i++) { let x = r() * W, y = r() * fy * 0.6; for (let k = 0; k < 14; k++) { const n = x + (r() - 0.4) * 5, m = y + 2 + r() * 3; bg.line(x, y, n, m, M[0]); x = n; y = m; } } for (let i = 0; i < 4; i++) { const x = cx - aw * 0.8 + i * aw * 0.52, y = fy + 10 + (i % 2) * 14; for (let k = 0; k < 3; k++) bg.rect(x + k * 3, y + (k % 2), 7, 1, px("#8a94a0")); bg.disc(x + 11, y, 2, 2, () => px("#8a94a0")); bg.set(x + 11, y, K); } }
  const lit = [cx - aw - 13, cx + aw + 13]; for (const x of lit) { bg.rect(x - 2, 58, 4, 12, IRON[3]); for (let j = 0; j < 6; j++) bg.rect(x - 6 + j * 0.6, 53 + j, 12 - j * 1.2, 1, IRON[j < 1 ? 5 : 3]); bg.glow(x, 46, 66, 74, 24, 4, 74); }
  bg.glow(cx, fy + 4, aw, 40, 12, 6, 44);
  const fog = motes(22, 5);
  return { fb, draw(t) { still(); for (const x of lit) { flame(fb, x, 54, 17 + Math.sin(t * 8 + x) * 2, t, FIRE, x); if (Math.sin(t * 6 + x) > 0) fb.glow(x, 46, 30, 26, 10, 2); } for (const [a, b, c] of fog) { const x = ((a * W + t * (3 + c * 5)) % (W + 60)) - 30, y = fy + 6 + b * (H - fy - 8), w = 14 + c * 26; for (let i = 0; i < w; i++) { const X = Math.floor(x + i); if ((X + Math.floor(y)) % 2 === 0) fb.set(X, y, addPx(fb.get(X, y), 16, 22, 30)); } } const d = (t * 0.7) % 1; fb.rect(cx + aw * 0.4, fy - ah + 26 + d * d * (ah - 20), 1, 3, px("#8fd4ff")); for (let i = 0; i < 12; i++) { const v = (t * 0.3 + i / 12) % 1, x = lit[i % 2] + Math.sin(i * 9 + v * 5) * 9; fb.set(x, 46 - v * 44, FIRE[3 - Math.floor(v * 3)]); } } };
};

/* ---------- Log: the captain's desk ---------- */
const log: Painter = (W, H) => {
  const { fb, bg, still } = start(W, H), cx = focal(W), fy = H - 30;
  for (let y = 0; y < fy; y++) for (let x = 0; x < W; x++) { const p = Math.floor((x - cx + 720) / 16), q = (x - cx + 720) % 16; bg.set(x, y, tone(WOOD, clamp(0.26 + clamp(0.9 - Math.hypot((x - cx) / 150, (y - 70) / 90)) * 0.26 + (noise(p * 6 + q * 0.14, y * 0.08) - 0.5) * 0.24 - (q < 1 ? 0.26 : 0)), x, y, 0.85)); }
  const wy0 = 8, wy1 = fy - 20; for (let y = wy0; y < wy1; y++) for (let x = cx - 88; x < cx + 88; x++) { const d = Math.hypot((x - cx) / 100, (y - wy1) / 70), n = fbm(x * 0.02, y * 0.05, 5), w = y > wy1 - 24; bg.set(x, y, w ? tone(ramp("#0b0a30", "#1c1354", "#3c2478", "#8a3f80", "#e87a5a", "#ffc862"), clamp(0.42 + (Math.sin(x * 0.2 + y * 1.9) > 0.3 ? 0.12 : 0) + clamp(1 - Math.abs(x - cx) / 40) * 0.4), x, y) : tone(NIGHT, clamp(0.16 + clamp(1 - d) * 0.68 + (n - 0.5) * 0.5), x, y, 0.95)); }
  bg.disc(cx, wy1 - 34, 15, 15, (nx, ny) => { const q = Math.hypot(nx, ny); return q > 0.88 ? px("#fff6c0") : q > 0.8 ? GOLD[6] : px("#06061e"); }); bg.glow(cx, wy1 - 34, 50, 60, 40, 30);
  for (let y = wy0 - 4; y < wy1 + 4; y++) for (let x = cx - 92; x < cx + 92; x++) { const f = Math.min(x - cx + 92, cx + 91 - x, y - wy0 + 4, wy1 + 3 - y), m = Math.abs((x - cx + 900) % 36 - 18) < 1.6 || Math.abs((y - wy0) % 32 - 16) < 1.4; if (f < 4) bg.set(x, y, GOLD[[2, 6, 4, 1][f]]); else if (m) bg.set(x, y, WOOD[(x - cx + 900) % 36 === 17 ? 6 : 3]); }
  shelf(bg, cx - 156, cx - 100, 46); books(bg, cx - 154, cx - 102, 46, 19, 6); shelf(bg, cx - 156, cx - 100, 80); books(bg, cx - 154, cx - 120, 80, 18, 2); bottle(bg, cx - 110, 80, 18, 11, LIQ[0], 3);
  shelf(bg, cx + 100, cx + 156, 60); bg.disc(cx + 122, 44, 13, 13, (nx, ny, x, y) => tone(LIQ[0], clamp(0.6 - (nx + ny) * 0.3 + (noise(x * 0.2, y * 0.2) > 0.55 ? 0.3 : 0)), x, y)); for (let a = -2; a < 1.4; a += 0.03) bg.rect(cx + 122 + Math.cos(a) * 15, 44 + Math.sin(a) * 15, 2, 2, GOLD[4]); bg.rect(cx + 120, 57, 5, 3, GOLD[3]);
  for (let y = fy - 6; y < H; y++) for (let x = 0; x < W; x++) bg.set(x, y, y === fy - 6 ? WOOD[8] : y < fy ? WOOD[6 - ((y - fy + 6) >> 1)] : tone(WOOD, clamp(0.44 - (y - fy) / 110 + (noise(x * 0.05, y * 0.5) - 0.5) * 0.34 + clamp(1 - Math.abs(x - cx) / 120) * 0.16), x, y, 0.8));
  for (let y = 0; y < 17; y++) for (let x = -46; x < 52; x++) if (y > Math.abs(x) * 0.02) bg.set(cx + x + y * 0.5, fy + 5 + y, x < -44 || x > 49 || y > 15 ? PAPER[1] : tone(PAPER, clamp(0.76 - y / 60 + (noise(x * 0.12, y * 0.3) - 0.5) * 0.3), x, y, 0.7)); for (let i = 0; i < 40; i++) if (i % 4 < 2) bg.rect(cx - 30 + i * 1.8, fy + 13 + Math.sin(i * 0.3) * 4, 2, 1, px("#9c2a22")); bg.rect(cx + 46, fy + 9, 3, 3, px("#c22338"));
  bg.disc(cx - 66, fy + 5, 12, 8, (nx, ny) => { const q = Math.hypot(nx, ny); return q > 0.86 ? GOLD[nx + ny < 0 ? 6 : 3] : q > 0.74 ? GOLD[1] : PAPER[5]; }); bg.line(cx - 70, fy + 8, cx - 62, fy + 2, px("#c22338"), 1); bg.rect(cx + 74, fy - 14, 7, 14, PAPER[5]); bg.rect(cx + 79, fy - 14, 2, 14, PAPER[3]); bg.rect(cx + 68, fy, 19, 3, GOLD[4]);
  for (let i = 0; i < 30; i++) { const w = Math.sin(i / 30 * 3) * 4; for (let j = -w; j < w; j++) bg.set(cx + 58 + i * 0.4 + j * 0.8, fy + 2 - i * 0.9 + j * 0.3, j < 0 ? px("#e8eeff") : px("#8e9cd0")); } bg.rect(cx + 52, fy, 9, 8, IRON[2]); bg.rect(cx + 52, fy, 9, 2, IRON[5]);
  bg.glow(cx + 77, fy - 20, 70, 74, 40, 8); vignette(bg, 0.6); const ms = motes(30, 7);
  return { fb, draw(t) { still(); flame(fb, cx + 77, fy - 15, 13, t, FIRE, 1); for (let i = 0; i < 14; i++) { const x = cx - 80 + ((i * 37 + t * 5) % 160), y = wy1 - 20 + (i * 5) % 18; if (Math.sin(t * 2 + i) > 0.2 && (Math.floor(x - cx + 900) % 36 < 15 || Math.floor(x - cx + 900) % 36 > 21)) fb.rect(x, y, 4, 1, px("#ffd890")); } dust(fb, ms, t, [px("#ffc648"), px("#ffe98c")], 4); } };
};

/* ---------- Raid: the storm peak ---------- */
const raid: Painter = (W, H) => {
  const { fb, bg, still } = start(W, H), cx = Math.round(W * (W < 260 ? 0.5 : 0.62)), fy = H - 26, S = ramp("#0a0206", "#1e060e", "#460c16", "#86181c", "#c83a1a", "#f8802c", "#ffcf70"), vy = H * 0.3;
  const sky = new Float32Array(W * H);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const dx = (x - cx) * 0.62, dy = (y - vy) * 1.7, r = Math.hypot(dx, dy), a = Math.atan2(dy, dx) + 60 / (r + 14); const n = fbm(Math.cos(a) * r * 0.045 + 9, Math.sin(a) * r * 0.045 + r * 0.02, 5); const v = clamp(0.18 + (n - 0.42) * 1.5 + clamp(1 - r / 30) * 0.7 - r / 420); sky[y * W + x] = v; bg.set(x, y, tone(S, v, x, y, 0.95)); }
  const crag = (x0: number, w: number, h: number, seed: number, lava: boolean) => { for (let x = -w; x <= w; x++) { const p = 1 - Math.abs(x) / w, t = h * (p ** 1.25) * (0.78 + noise(x * 0.16 + seed, 2) * 0.44) + noise(x * 0.4, seed) * 5; for (let y = 0; y < t; y++) { const d = t - y, crack = lava && Math.abs(fbm(x * 0.05 + seed, y * 0.045, 3) - 0.5) < 0.017 && d > 4; bg.set(x0 + x, fy + 8 - y, crack ? FIRE[2 + ((x + y) % 2)] : tone(ramp("#06030a", "#120914", "#22121e", "#3c1e28", "#6a3030", "#b85a34"), clamp(0.4 - x / w * 0.3 + (d < 2 ? 0.34 : 0) + (fbm(x * 0.12 + seed, y * 0.1, 3) - 0.5) * 0.6), x0 + x, y, 0.85)); } } };
  crag(cx - 150, 78, 72, 3, false); crag(cx + 146, 84, 86, 8, true); crag(cx - 74, 52, 46, 5, true); crag(cx + 66, 48, 40, 12, false);
  for (let y = fy - 2; y < H; y++) for (let x = 0; x < W; x++) { const e = fy - 2 + noise(x * 0.1, 3) * 6; if (y < e) continue; const l = Math.abs(fbm(x * 0.04, y * 0.09 + 3, 4) - 0.5) < 0.03; bg.set(x, y, l ? FIRE[3 - ((x + y) % 2)] : tone(ramp("#06030a", "#160b14", "#2c161e", "#4e262a", "#84402e"), clamp(0.5 - (y - e) / 60 + (y - e < 2 ? 0.3 : 0) + (noise(x * 0.3, y * 0.3) - 0.5) * 0.3), x, y, 0.85)); }
  for (const o of [-112, 108]) { for (let y = 0; y < 52; y++) bg.rect(cx + o + Math.sin(y * 0.05) * 2, fy - y, 3, 1, WOOD[y % 7 ? 4 : 2]); for (let y = 0; y < 30; y++) for (let x = 0; x < 20 - (y > 22 ? (y - 22) * 1.6 : 0); x++) bg.set(cx + o + 3 + x, fy - 50 + y + Math.sin(x * 0.4) * 1.6, y < 1 || x > 18 ? K : tone(RED, clamp(0.5 + Math.sin(x * 0.5) * 0.14 - y / 90), x, y)); bg.disc(cx + o + 12, fy - 37, 5, 5, (nx, ny) => (Math.hypot(nx, ny) > 0.6 ? GOLD[5] : null)); }
  bg.glow(cx, fy, 110, 90, 30, 0, 50); vignette(bg, 0.6);
  const em = motes(90, 6); let bolt: [number, number][] = [], seen = -1;
  return { fb, draw(t) { still(); const k = Math.floor(t / 1.7), ph = t / 1.7 - k; if (k !== seen) { seen = k; const r = seeded(k * 31 + 7); let x = r() * W, y = 0; bolt = [[x, y]]; while (y < fy - 20 - r() * 20) { x += (r() - 0.5) * 20; y += 4 + r() * 8; bolt.push([x, y]); } } if (ph < 0.16) { if (ph < 0.05) for (let i = 0; i < W * (fy - 30); i++) if (sky[i] > 0.4 && fb.d[i] === bg.d[i]) fb.d[i] = addPx(fb.d[i], 40, 22, 46); for (let i = 1; i < bolt.length; i++) { fb.line(bolt[i - 1][0] - 1, bolt[i - 1][1], bolt[i][0] - 1, bolt[i][1], px("#b46aff"), 3); fb.line(bolt[i - 1][0], bolt[i - 1][1], bolt[i][0], bolt[i][1], px("#ffffff")); } fb.glow(bolt[bolt.length - 1][0], bolt[bolt.length - 1][1], 30, 70, 40, 110); }
    for (const [a, b, c, d] of em) { const y = (((b - t * (0.06 + c * 0.12)) % 1) + 1) % 1; fb.rect(((a * W + (1 - y) * 60 + Math.sin(t + d * 9) * 4) % W), y * H, d > 0.8 ? 2 : 1, d > 0.8 ? 2 : 1, FIRE[1 + Math.floor(d * 3.9)]); } for (let i = 0; i < 60; i++) { const x = (i * 71 + t * 260) % (W + 30), y = (i * 43 + t * 190) % H; fb.line(x, y, x - 3, y - 4, px("#7a3040")); } } };
};

/* ---------- Treasury: the sanctum among the stars ---------- */
const treasury: Painter = (W, H) => {
  const { fb, bg, still } = start(W, H), cx = Math.round(W / 2), fy = H - 40, N = ramp("#02021a", "#070634", "#120f5a", "#26208c", "#4a3cc4", "#7a5cf0", "#4ab4ff", "#a4f0ff", "#ffffff");
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const a = fbm(x * 0.012 + 3, y * 0.02 + (x - cx) * 0.006, 6), b = fbm(x * 0.03 + 40, y * 0.05, 4), d = Math.abs((y - H * 0.42) + (x - cx) * 0.16) / (H * 0.5); bg.set(x, y, tone(N, clamp(0.16 + (a - 0.4) * 1.5 * clamp(1.2 - d) + (b - 0.5) * 0.18), x, y, 0.95)); } stars(bg, Math.round(W * H / 260), 77, H);
  const gy = Math.round(H * 0.4), rk = Math.min(1, (gy - 3) / 73); for (const [R, th] of [[64 * rk, 6], [50 * rk, 2]] as const) for (let a = 0; a < 6.283; a += 0.4 / R) for (let q = 0; q < th; q += 0.6) { const n = Math.floor(a * 30 / 6.283), x = cx + Math.cos(a) * (R + q), y = gy + Math.sin(a) * (R + q); bg.set(x, y, th > 3 && q > 1.4 && q < 4.6 && (a * 30 / 6.283 - n) > 0.3 ? px("#0a0a3c") : GOLD[clamp(Math.round(4.4 - Math.cos(a - 0.8) * 1.8 + (q < 1 ? 1 : 0)), 1, 7)]); }
  for (let k = 0; k < 12; k++) { const a = k * 0.5236; bg.disc(cx + Math.cos(a) * (64 * rk + 3), gy + Math.sin(a) * (64 * rk + 3), 5, 5, (nx, ny) => (Math.hypot(nx, ny) > 0.7 ? GOLD[nx + ny < 0 ? 7 : 3] : px("#12307c"))); }
  for (const s of [1, -1]) for (const [o, h] of [[104, 0], [150, 14], [196, 30], [242, 44]]) column(bg, cx + s * o, 18, h, fy + 4, STONE, -s, 0.5);
  slabs(bg, fy, STONE, cx, (x, y) => 0.42 + clamp(1 - Math.hypot((x - cx) / 120, (y - fy) / 40)) * 0.4 - (y - fy) / 140); for (let k = 0; k < 3; k++) for (let y = 0; y < 6; y++) { const w = 66 - k * 13; for (let x = -w; x <= w; x++) bg.set(cx + x, fy + 8 - k * 6 + y, y === 0 ? STONE[8] : y === 1 ? GOLD[5] : y === 2 ? GOLD[2] : tone(STONE, clamp(0.6 - Math.abs(x) / w * 0.24 - y / 30), cx + x, y)); }
  bg.glow(cx, gy + 14, 104, 34, 70, 100); const ms = motes(80, 11), sh = motes(9, 21);
  return { fb, draw(t) { still(); for (let y = 0; y < fy - 2; y++) { const w = 15 + Math.sin(t * 1.4 + y * 0.05) * 1.6; for (let x = -w; x <= w; x++) { const X = Math.round(cx + x); if ((X + y) % 2 === 0) fb.set(X, y, addPx(fb.get(X, y), 16, 46, 60)); } } for (const [a, b, c] of sh) { const an = t * (0.12 + b * 0.1) + a * 6.28, R = 78 + c * 40, x = cx + Math.cos(an) * R, y = gy + Math.sin(an) * R * 0.42; for (let j = -5; j <= 5; j++) for (let i = -(5 - Math.abs(j)) * 0.5; i <= (5 - Math.abs(j)) * 0.5; i++) fb.set(x + i, y + j, i < 0 ? px("#a4f0ff") : px("#3a78e0")); } dust(fb, ms, t, [px("#ffffff"), px("#a4f0ff"), px("#ffe98c"), px("#c8a8ff")], 8); const q = (t * 0.35) % 2; if (q < 0.5) { const x = W * (0.1 + q * 1.4), y = 6 + q * 60; for (let i = 0; i < 18; i++) fb.set(x - i * 1.6, y - i * 0.7, i < 5 ? px("#ffffff") : px("#7aa8ff")); } } };
};

/* ---------- Milestones: nine pillars up to the crown ---------- */
/** Pillar tops as a share of the height, left to right. */
export const PILLARS = [0.66, 0.6, 0.54, 0.49, 0.43, 0.38, 0.32, 0.27, 0.21] as const;
const milestones: Painter = (W, H, { step = 0 }) => {
  const { fb, bg, still } = start(W, H), sx = W * 0.945, sy = H * 0.11, r = seeded(33); clouds(bg, NIGHT, H, sx, sy + 20, 60, -0.02); stars(bg, 140, 4, H * 0.5);
  for (let k = 0; k < 26; k++) { const a = 1.7 + k * 0.075; for (let q = 24; q < W; q += 0.7) for (let j = -q * 0.012; j < q * 0.012; j++) { const x = Math.round(sx + Math.cos(a) * q - Math.sin(a) * j), y = Math.round(sy + Math.sin(a) * q + Math.cos(a) * j); if (x >= 0 && y >= 0 && x < W && y < H && k % 2 && (x + y) % 2) bg.set(x, y, addPx(bg.get(x, y), 5, 3, 1)); } }
  bg.glow(sx, sy, 96, 130, 84, 30); for (let k = 0; k < 20; k++) { const a = k * 0.314; for (let q = 25; q < (k % 2 ? 32 : 38); q += 0.5) for (let j = -2.4 * (1 - (q - 25) / 14); j <= 2.4 * (1 - (q - 25) / 14); j += 0.5) bg.set(sx + Math.cos(a) * q - Math.sin(a) * j, sy + Math.sin(a) * q + Math.cos(a) * j, GOLD[j < 0 ? 7 : 5]); }
  bg.disc(sx, sy, 26, 26, (nx, ny, x, y) => { const q = Math.hypot(nx, ny); return q > 0.9 ? px("#fffbe0") : q > 0.8 ? GOLD[6] : tone(ramp("#04041a", "#0a0a34", "#241a6a"), q ** 4, x, y); });
  for (let i = 0; i < W / 10; i++) { const x = i * 10, h = 16 + r() * 34 + x / W * 26; for (let y = 0; y < h; y++) for (let k = 0; k < 12; k++) bg.set(x + k, H - y, px(k === 0 ? "#4a2c72" : "#180f3c")); if (r() > 0.3) bg.rect(x + 3 + r() * 5, H - r() * h, 1, 2, px("#ffb04a")); }
  const pw = W / 9; PILLARS.forEach((p, i) => { const top = Math.round(p * H), x0 = Math.round(i * pw + 2), x1 = Math.round((i + 1) * pw - 2), on = i < step, M = on ? ramp("#0c0818", "#1c1030", "#38204c", "#663a5c", "#a4644e", "#e09a50", "#ffd684") : ramp("#03031a", "#090a2a", "#12163e", "#1e2656", "#303e78", "#4e629c", "#8ca4d0");
    for (let y = top; y < H; y++) for (let x = x0; x < x1; x++) { const u = (x - x0) / (x1 - x0), d = y - top, e = Math.min(x - x0, x1 - 1 - x); let c: number; if (d < 9) c = d === 0 ? (on ? GOLD[7] : STONE[7]) : d < 3 ? (on ? GOLD[5] : STONE[6]) : d === 3 ? K : d < 7 ? ((x - x0) % 8 < 5 ? (on ? GOLD[4] : STONE[4]) : K) : d === 7 ? (on ? GOLD[3] : STONE[3]) : K; else if (e < 3 ) continue; else if (e === 3) c = K; else { const panel = e > 8 && d > 14, b = Math.floor(d / 15), jn = d % 15 === 0 && !panel; c = tone(M, clamp((panel ? 0.24 : 0.52) + (0.5 - u) * -0.26 - d / H * 0.24 + (noise(b * 5 + i * 9, 2) - 0.5) * 0.14 + (fbm(x * 0.12, y * 0.12, 3) - 0.5) * 0.26 - (jn ? 0.3 : 0) + ((e === 8 || (d === 14 && e > 8)) ? -0.4 : e === 4 ? 0.14 : 0)), x, y, 0.85); } bg.set(x, y, c); }
    for (let k = 0; k < 6; k++) { const x = x0 + 4 + r() * (x1 - x0 - 8), l = 8 + r() * 26; if (!on) for (let j = 0; j < l; j++) bg.set(x + Math.sin(j * 0.4) * 1.3, top + 8 + j, LIQ[3][j % 3 === 0 ? 4 : 2]); }
    if (on) { heap(bg, (x0 + x1) / 2, top, pw * 0.42, 5 + i * 0.9, i * 7 + 3); bg.glow((x0 + x1) / 2, top - 6, pw * 0.9, 60, 34, 6); } });
  const ms = motes(70, 5), cs = motes(16, 9);
  return { fb, draw(t) { still(); for (let i = 0; i < step; i++) for (const s of [0.08, 0.92]) flame(fb, (i + s) * pw, PILLARS[i] * H - 1, 9, t, FIRE, i * 3 + s * 9); for (let i = step; i < 9; i++) if (Math.sin(t * 1.4 + i) > 0.2) flame(fb, (i + 0.5) * pw, PILLARS[i] * H - 1, 5, t, BLUE, i); dust(fb, ms, t, [px("#ffe98c"), px("#ff9d52"), px("#c8a8ff")], 7); for (const [a, b, c, d] of cs) { const y = ((b + t * (0.12 + c * 0.1)) % 1) * H, w = Math.abs(Math.sin(t * 5 + d * 9)) * 2.4 + 0.6, x = a * step * pw; if (y < PILLARS[Math.min(8, Math.floor(a * step))] * H - 6) fb.disc(x, y, w, 2.6, (nx) => GOLD[nx < 0 ? 7 : 4]); } } };
};

/* ---------- Davy Back decks: the captain's cabin, with a hand of cards on the table and the sea behind it ---------- */
const decks: Painter = (W, H) => {
  const { fb, bg, still } = start(W, H), cx = focal(W), fy = H - (H < 100 ? 18 : 34), hy = Math.round(H * 0.46), view = new Uint8Array(W * H), half = Math.min(112, W * 0.44);
  clouds(bg, NIGHT, hy, cx + 34, hy - 6, 8, 0.02); stars(bg, 80, 21, hy * 0.7); bg.disc(cx + 34, hy - 20, 15, 15, (nx, ny, x, y) => tone(PAPER, clamp(0.96 - noise(x * 0.3, y * 0.3) * 0.3), x, y, 0.6)); sea(bg, hy, ramp("#04082a", "#0a1a52", "#16387e", "#2c64ac", "#6aa4dc", "#ffe9b0"), cx + 34); bg.glow(cx + 34, hy - 20, 52, 60, 44, 30);
  // The stern window: five tall panes under an arch, everything around them is timber.
  for (let y = 0; y < fy; y++) for (let x = 0; x < W; x++) {
    const u = x - cx, top = 12 + (u / half) ** 2 * 16, pane = ((u + half) / (half * 2 / 5)), e = (pane - Math.floor(pane)) * (half * 2 / 5), glass = Math.abs(u) < half && y > top && y < fy - 20 && e > 4 && Math.abs(y - (hy + 18)) > 1.5;
    if (glass) { view[y * W + x] = 1; if (e < 6 || y < top + 2) bg.set(x, y, K); continue; }
    const rim = Math.abs(u) < half + 5 && y > top - 6 && y < fy - 15; const b = Math.floor((x + 400) / 17), g = (x + 400) % 17;
    bg.set(x, y, rim ? (Math.abs(u) < half && y > top && y < fy - 20 ? tone(GOLD, clamp(0.34 + (e < 2 ? 0.3 : 0)), x, y, 0.5) : tone(GOLD, clamp(0.4 + (y < top - 3 ? 0.3 : -0.08) - u / 700), x, y, 0.6)) : tone(WOOD, clamp(0.3 - (g < 1 ? 0.3 : g < 2 ? -0.12 : 0) + (noise(b * 9, y * 0.12) - 0.5) * 0.3 + clamp(0.6 - Math.hypot(u / 190, (y - 60) / 90)) * 0.3), x, y, 0.8));
  }
  for (let y = 0; y < 9; y++) for (let x = 0; x < W; x++) bg.set(x, y, y === 8 ? K : tone(WOOD, clamp(0.6 - y * 0.05 + (noise(x * 0.05, y) - 0.5) * 0.3), x, y, 0.8));
  planks(bg, fy, WOOD, cx, (x) => 0.36 + clamp(1 - Math.abs(x - cx) / 170) * 0.22);
  // The table, a map across it, coins and the hand that was dealt
  const ty = fy - 16, tw = Math.min(104, W * 0.42); for (let y = ty; y < H; y++) for (let x = -tw - (y - ty) * 0.35; x <= tw + (y - ty) * 0.35; x++) { const d = y - ty; if (d > 26) continue; bg.set(cx + x, y, d === 0 ? WOOD[8] : d > 20 ? (d === 21 ? K : tone(WOOD, clamp(0.34 - (d - 21) * 0.04), cx + x, y, 0.6)) : tone(WOOD, clamp(0.62 - d / 90 - (d % 7 === 0 ? 0.24 : 0) + (noise(x * 0.06, d) - 0.5) * 0.3), cx + x, y, 0.8)); }
  for (let y = 2; y < 18; y++) for (let x = -62 - y * 0.6; x < 30 + y * 0.2; x++) bg.set(cx + x, ty + y, tone(PAPER, clamp(0.72 - y / 60 + (fbm(x * 0.07, y * 0.12, 3) - 0.5) * 0.5 - (Math.abs(fbm(x * 0.05 + 9, y * 0.14, 3) - 0.5) < 0.02 ? 0.5 : 0)), cx + x, y, 0.7));
  const card = (x0: number, y0: number, tilt: number, m: Ramp) => { for (let y = 0; y < 26; y++) for (let x = 0; x < 18; x++) { const X = x0 + x + Math.round((y - 13) * tilt), Y = y0 + y - Math.round((x - 9) * tilt), e = x === 0 || y === 0 || x === 17 || y === 25, q = Math.abs(x - 8.5) / 7 + Math.abs(y - 12.5) / 11; for (const o of [0, 1]) bg.set(X, Y + o, e ? K : x < 2 || y < 2 || x > 15 || y > 23 ? m[5] : Math.abs(q - 0.9) < 0.13 ? m[5] : q < 0.34 ? GOLD[6] : m[q < 0.9 ? 3 : 2]); } };
  [[-34, 0.34, IRON], [-17, 0.17, LIQ[3]], [0, 0, LIQ[0]], [17, -0.17, LIQ[4]], [34, -0.34, GOLD]].forEach(([o, t, m]) => card(cx - 9 + (o as number), ty - 15 + Math.abs(o as number) * 0.16, t as number, m as Ramp));
  heap(bg, cx + tw * 0.74, ty + 9, 17, 11, 6); heap(bg, cx - tw * 0.8, ty + 9, 13, 8, 9); bg.glow(cx, ty - 2, 84, 70, 42, 10); bg.glow(cx - half - 12, 40, 50, 80, 40, 6); bg.glow(cx + half + 12, 40, 50, 80, 40, 6); vignette(bg, 0.62);
  const ms = motes(26, 3), glints = Array.from({ length: 70 }, (_, i) => { const y = hy + 1 + Math.floor((i / 70) ** 1.4 * (fy - 22 - hy)); return [cx + 34 + (noise(i * 3.1, 4) - 0.5) * (26 + (y - hy) * 2.4), y, i] as const; });
  return { fb, draw(t) { still(); for (const [x, y, i] of glints) { const X = Math.round(x + Math.sin(t * 0.9 + i) * 3); if (Math.sin(t * 2.6 + i * 1.7) > 0.1) for (let k = 0; k < 3; k++) if (view[y * W + X + k]) fb.set(X + k, y, px(i % 3 ? "#ffe9b0" : "#fffbe6")); } for (const [x, s] of [[cx - half - 12, 1], [cx + half + 12, 4]]) { lantern(fb, x, 30, t, s); fb.glow(x, 38, 26 + Math.sin(t * 7 + s) * 1.6, 70, 34, 4); } dust(fb, ms, t, [px("#ffc648"), px("#ffe98c")], 4); } };
};

export const ROOMS: Record<RoomId, Painter> = { milestones, shop, achievements, characters, locker, bans, log, raid, treasury, decks };
