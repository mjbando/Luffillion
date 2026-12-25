/**
 * The voyage after dark. Every arc keeps its landmarks: the sun is swapped for a moon and stars, the land is
 * graded to moonlight, windows and bulbs light up and cast a glow, and lamps burn along the road.
 */
import { SAGA_SCENES, type Env } from "./sagas";
import { SAGA_FX } from "./saga-fx";
import { CHRISTMAS_SCENES, christmasSnow } from "./christmas-voyage";
import { Brush, BULB, glow, GOLD, hex, mod, props, rnd, sky, stamp, art } from "./christmas-kit";

/** Night runs from 7 PM to 7 AM on the game's own clock, in New York. */
export function isNightVoyage(now: number = Date.now()): boolean {
  const h = Number(new Intl.DateTimeFormat("en-US", { timeZone: "America/New_York", hour: "2-digit", hourCycle: "h23" }).format(now));
  return h >= 19 || h < 7;
}

type RGB = [number, number, number];
interface Night {
  /** Sky from top to horizon. */ ramp: string[]; /** Moon: across, down, size. Left out where there is no sky to hang it in. */ moon?: [number, number, number];
  /** Paint that stands for glass by day, and what it glows by night. */ lit: Record<string, string>; lamp: Lamp; tint?: RGB; /** A strip above the road (from, to) where that paint is something else, like a ship's hull. */ dark?: [number, number];
}
type Lamp = "post" | "torch" | "dial" | "wisp" | "jelly" | "string" | "candle" | "paper" | "fire";
const W1 = "#ffd668", W2 = "#ffb84a", MOONLIT: RGB = [0.36, 0.43, 0.74];
const NIGHTS: readonly Night[] = [
  { ramp: ["#040a26", "#0a1a48", "#16346e", "#2c5a8c", "#5a88a4"], moon: [0.84, 0.17, 11], lit: { "#74c0fc": W1 }, lamp: "post" },
  { ramp: ["#080824", "#161444", "#30225e", "#5c3a70", "#96607a"], moon: [0.7, 0.2, 14], lit: { "#5c3317": W2, "#8a5226": W2 }, lamp: "torch", tint: [0.4, 0.4, 0.68] },
  { ramp: ["#050c30", "#0e2258", "#1c4484", "#3a74ac", "#7ab0cc"], moon: [0.8, 0.16, 10], lit: { "#77542a": W1 }, lamp: "dial", tint: [0.4, 0.48, 0.68] },
  { ramp: ["#040818", "#0a1638", "#142a5c", "#264878", "#4a6c90"], moon: [0.56, 0.18, 10], lit: { "#343a40": W1 }, dark: [28, 40], lamp: "torch", tint: [0.36, 0.43, 0.62] },
  { ramp: ["#05020e", "#0e0620", "#1c0c38", "#301450", "#4a2064"], moon: [0.8, 0.2, 13], lit: { "#e1a555": W1, "#e3aa52": W1, "#ff6b6b": "#ff6b6b", "#8ce99a": "#8ce99a" }, lamp: "wisp", tint: [0.66, 0.66, 0.86] },
  { ramp: ["#040a22", "#0a1c48", "#163a70", "#2e6492", "#6a9cb4"], moon: [0.22, 0.17, 10], lit: { "#5c6b7a": W1 }, lamp: "torch", tint: [0.38, 0.45, 0.66] },
  { ramp: [], lit: { "#5f3dc4": "#ffe07a", "#ffe066": "#ffe066" }, lamp: "jelly", tint: [0.3, 0.42, 0.66] },
  { ramp: ["#0c0624", "#200e42", "#441c5c", "#782e66", "#b0506a"], moon: [0.34, 0.15, 11], lit: { "#7a5233": W2, "#8d6a40": W2 }, lamp: "string", tint: [0.42, 0.38, 0.66] },
  { ramp: ["#10082e", "#26124e", "#4a2070", "#7c3a86", "#b466a0"], moon: [0.82, 0.17, 12], lit: { "#7048e8": "#fff0a0" }, lamp: "candle", tint: [0.44, 0.4, 0.74] },
  { ramp: ["#060620", "#12103c", "#281c5c", "#4c2c70", "#80406c"], moon: [0.24, 0.24, 24], lit: { "#5a2d1a": W1, "#ffd43b": W1 }, lamp: "paper", tint: [0.42, 0.4, 0.68] },
  { ramp: ["#030818", "#081634", "#102c50", "#1c4a68", "#38707c"], moon: [0.14, 0.18, 12], lit: {}, lamp: "fire", tint: [0.5, 0.56, 0.78] },
  { ramp: ["#04061e", "#0c1240", "#1c2464", "#3a3a80", "#6a5490"], moon: [0.5, 0.15, 30], lit: { "#ffe4a3": "#ffe4a3", "#f4d287": "#ffdc8a", "#f5db9c": "#ffe4a3", "#e9c16d": "#ffcf5a", "#ffe6a3": "#ffe6a3" }, lamp: "torch", tint: [0.5, 0.54, 0.78] },
];
/** Christmas scenes that already have a night sky of their own keep it. */
const OWN_SKY = new Set([1, 4, 5, 6, 9, 10, 11]);
/** Arcs whose far layer is sunbeams, which have no place at night. */
const SUNBEAMS = new Set([0, 1, 7]);
const XMAS_LIT: Record<string, string> = Object.fromEntries([...BULB.filter((c) => c !== GOLD), "#ffcf5a", "#ffb23c", "#ffe9a8", "#fff0a0", "#fff0a8", "#ffb84a", "#ffd84a", "#ffe88a", "#ffc83c", "#ffe27a"].map((c) => [c, c]));

// ---------- grading, one pixel at a time
interface Grade { r: Uint8ClampedArray; g: Uint8ClampedArray; b: Uint8ClampedArray; lit: Map<number, RGB>; /** Quick no: is any lit paint near this colour? */ near: Uint8Array }
const grades = new Map<string, Grade>();
function gradeFor(k: number, xmas: boolean): Grade {
  const key = `${k}${xmas}`; let q = grades.get(key); if (q) return q;
  const n = NIGHTS[k], t = xmas && OWN_SKY.has(k) && k !== 6 ? ([0.62, 0.66, 0.86] as RGB) : n.tint ?? MOONLIT, ramp = (m: number, lift: number) => Uint8ClampedArray.from({ length: 256 }, (_, v) => v * m + lift);
  q = { r: ramp(t[0], 5), g: ramp(t[1], 7), b: ramp(t[2], 18), lit: new Map(Object.entries(xmas ? XMAS_LIT : n.lit).map(([a, b]) => { const h = hex(a); return [(h[0] << 16) | (h[1] << 8) | h[2], hex(b)]; })), near: new Uint8Array(4096) };
  for (const v of q.lit.keys()) q.near[((v >> 20) & 15) << 8 | ((v >> 12) & 15) << 4 | ((v >> 4) & 15)] = 1;
  grades.set(key, q); return q;
}
let layer: HTMLCanvasElement | null = null, seen: { x: number; y: number; n: number; c: RGB }[] = [];
/** Paints land and landmarks on a layer of their own, then turns that layer to night. Remembers where the lights are. */
function land(k: number, e: Env, x0: number, x1: number, xmas: boolean): HTMLCanvasElement | null {
  const { W, H, gy } = e; layer ??= document.createElement("canvas"); if (layer.width !== W || layer.height !== H) { layer.width = W; layer.height = H; }
  const c = layer.getContext("2d", { willReadFrequently: true }); if (!c) return null;
  const a = Math.max(0, Math.round(x0 - e.cam)), b = Math.min(W, Math.round(x1 - e.cam)); if (b <= a) return null;
  c.setTransform(1, 0, 0, 1, 0, 0); c.globalAlpha = 1; c.globalCompositeOperation = "source-over"; c.imageSmoothingEnabled = false; c.clearRect(0, 0, W, H);
  const n: Env = { ...e, c }; c.save(); c.beginPath(); c.rect(a, 0, b - a, H); c.clip();
  if (xmas) { const s = CHRISTMAS_SCENES[k]; if (k === 6) s.sky(n); s.far(n); s.near(n, x0, x1); }
  else { const s = SAGA_SCENES[k], fx = SAGA_FX[k]; if (k === 6) (fx.sky ?? s.sky)(n); if (!SUNBEAMS.has(k)) fx.back?.(n); s.far(n); fx.mid?.(n); s.near(n, x0, x1); c.globalAlpha = 0.35; fx.ground?.(n, x0, x1); c.globalAlpha = 1; }
  c.restore();
  const D = xmas ? undefined : NIGHTS[k].dark, dark = D && [gy - D[1], gy - D[0]];
  const { r, g, b: bl, lit, near } = gradeFor(k, xmas), img = c.getImageData(a, 0, b - a, H), d = img.data, w = b - a, cells = new Map<number, { x: number; y: number; n: number; c: RGB }>();
  for (let i = 0, y = 0; y < H; y++) for (let x = 0; x < w; x++, i += 4) {
    if (!d[i + 3]) continue;
    const L = y < gy && (!dark || y < dark[0] || y > dark[1]) && near[(d[i] >> 4) << 8 | (d[i + 1] >> 4) << 4 | (d[i + 2] >> 4)] ? lit.get((d[i] << 16) | (d[i + 1] << 8) | d[i + 2]) : undefined;
    if (L) { d[i] = L[0]; d[i + 1] = L[1]; d[i + 2] = L[2]; const q = (y >> 4) * 4096 + ((x + a + Math.round(e.cam)) >> 4), o = cells.get(q); if (o) { o.x += x; o.y += y; o.n++; } else cells.set(q, { x, y, n: 1, c: L }); }
    else { d[i] = r[d[i]]; d[i + 1] = g[d[i + 1]]; d[i + 2] = bl[d[i + 2]]; }
  }
  c.putImageData(img, a, 0); seen = [...cells.values()].map((o) => ({ x: o.x / o.n + a, y: o.y / o.n, n: o.n, c: o.c }));
  return layer;
}

// ---------- the sky
function stars(e: Env, low = 0.72) { const { c, W, gy, t } = e, n = Math.round((W * gy) / 620); for (let i = 0; i < n; i++) { const x = Math.floor(rnd(i, 21) * W), y = Math.floor(rnd(i, 22) ** 1.25 * gy * low), b = Math.sin(t / (520 + rnd(i, 23) * 900) + i * 2.1), big = i % 17 === 0; c.globalAlpha = b > -0.4 ? (big ? 1 : 0.55 + rnd(i, 24) * 0.45) : 0.28; c.fillStyle = i % 6 === 0 ? "#ffe6b0" : i % 5 === 0 ? "#b8d0ff" : "#ffffff"; c.fillRect(x, y, 1, 1); if (big && b > 0) { c.globalAlpha = 0.5; c.fillRect(x - 1, y, 3, 1); c.fillRect(x, y - 1, 1, 3); } } c.globalAlpha = 1; }
function moon(e: Env, [fx, fy, r]: [number, number, number]) {
  const x = Math.round(e.W * fx), y = Math.round(e.gy * fy), q = Math.max(6, Math.round(r * Math.min(1.25, Math.max(0.8, e.gy / 170)))); glow(e, x, y, q * 3.4, "#9cc0ff", 0.42); glow(e, x, y, q * 1.9, "#e8f0ff", 0.5);
  stamp(e, art(`nightmoon:${q}`, q * 2 + 4, q * 2 + 4, (b) => { const m = q + 2; b.d(m, m, q, "#fff6da").d(m + q * 0.12, m + q * 0.14, q * 0.86, "#f4e4bc").d(m - q * 0.1, m - q * 0.1, q * 0.84, "#fffae8"); for (const [u, v, s] of [[-0.35, -0.2, 0.2], [0.3, 0.28, 0.26], [0.1, -0.5, 0.13], [-0.25, 0.45, 0.15], [0.52, -0.16, 0.12]]) b.d(m + u * q, m + v * q, Math.max(1, s * q), "#e4cf9c"); }), x - q - 2, y - q - 2);
}
/** One falls every few seconds, never twice in the same place. */
function shootingStar(e: Env) { const T = 7200, i = Math.floor(e.t / T), k = (e.t % T) / 620; if (k > 1) return; const { c, W, gy } = e, x = rnd(i, 31) * W * 0.8 + k * 70, y = 6 + rnd(i, 32) * gy * 0.22 + k * 26; c.fillStyle = "#ffffff"; for (let j = 0; j < 12; j++) { c.globalAlpha = (1 - j / 12) * (1 - k); c.fillRect(Math.round(x - j * 2.6), Math.round(y - j), 2, 1); } c.globalAlpha = 1; }
/** Thin cloud that catches the moon. */
function veil(e: Env, tint: string) { const { c, W, gy, t, cam } = e, sp = 150, off = cam * 0.05 + t * 0.0022; for (let i = Math.floor(off / sp) - 1; i * sp - off < W + 80; i++) { const x = i * sp - off + rnd(i, 41) * 60, y = gy * (0.12 + rnd(i, 42) * 0.34), w = 46 + rnd(i, 43) * 44; c.fillStyle = tint; for (let j = 0; j < 4; j++) { c.globalAlpha = 0.2 - j * 0.03; const q = w * (1 - j * 0.2); c.fillRect(Math.round(x + (w - q) * 0.4), Math.round(y - 2 + j * 2), Math.round(q), 2); } } c.globalAlpha = 1; }

// ---------- lamps along the road
const light = (e: Env, x: number, y: number, r: number, col: string, a: number, i = 0) => { e.c.save(); e.c.globalCompositeOperation = "lighter"; glow(e, x, y, r, col, a * (0.88 + 0.12 * Math.sin(e.t / 170 + i * 3))); e.c.restore(); };
/** Light lying on the road. */
const pool = (e: Env, x: number, w: number, col: string, a = 0.16) => { const { c, gy } = e; c.save(); c.globalCompositeOperation = "lighter"; c.fillStyle = col; for (let j = 0; j < 5; j++) { c.globalAlpha = a * (1 - j * 0.17); const q = w * (1 - j * 0.14); c.fillRect(Math.round(x - q), gy + j * 3, Math.round(q * 2), 3); } c.restore(); };
const flame = (e: Env, x: number, y: number, s: number, i: number, cols = ["#ff7a24", "#ffb83c", "#fff0a8"]) => { const b = new Brush(e.c, 0, 0), h = Math.sin(e.t / 90 + i) * s * 0.35, k = Math.sin(e.t / 130 + i * 2) * s * 0.25; b.d(x, y, s, cols[0], s * 1.1).p([x - s, y, x + s, y, x + k, y - s * 2.6 - h], cols[0]).d(x, y + s * 0.2, s * 0.66, cols[1]).p([x - s * 0.6, y, x + s * 0.6, y, x + k * 0.7, y - s * 1.6 - h * 0.6], cols[1]).d(x, y + s * 0.3, Math.max(1, s * 0.34), cols[2]); };
const DRAW: Record<Lamp, (e: Env, x: number, i: number, b: Brush) => void> = {
  post: (e, x, i, b) => { const y = e.gy; b.r(x, y - 34, 2, 34, "#2a1c14").r(x - 1, y - 2, 4, 2, "#1a120c").r(x + 1, y - 34, 8, 2, "#2a1c14").r(x + 7, y - 32, 1, 2, "#1a120c").r(x + 5, y - 30, 5, 7, "#1a120c").r(x + 6, y - 29, 3, 5, "#ffe48a"); light(e, x + 7, y - 26, 26, "#ffb040", 0.55, i); pool(e, x + 7, 26, "#ffa838"); },
  torch: (e, x, i, b) => { const y = e.gy; b.r(x, y - 24, 2, 24, "#3a2414").r(x - 2, y - 27, 6, 4, "#5a4030"); flame(e, x + 1, y - 29, 3, i); light(e, x + 1, y - 31, 28, "#ff9430", 0.6, i); pool(e, x + 1, 28, "#ff8a28"); },
  dial: (e, x, i, b) => { const y = e.gy - 30 + Math.sin(e.t / 700 + i) * 3; b.d(x, y, 4, "#fff4c8", 3).r(x - 5, y + 2, 11, 2, "#c89a5a").r(x - 3, y + 4, 7, 1, "#8a6430").r(x, y - 2, 1, 4, "#ffd668"); light(e, x, y, 28, "#ffe08a", 0.6, i); pool(e, x, 26, "#ffd880", 0.12); },
  wisp: (e, x, i) => { for (let j = 0; j < 3; j++) { const u = e.t / (1500 + j * 260) + i * 2 + j * 2.1, X = x + Math.sin(u) * 22 + j * 13, Y = e.gy - 16 - j * 9 - Math.cos(u * 1.4) * 7; light(e, X, Y, 13, "#4affb0", 0.75, i + j); flame(e, X, Y, 1.7, i + j, ["#2ad48a", "#8affc8", "#f0fff8"]); } },
  jelly: (e, x, i, b) => { const y = e.gy - 58 - rnd(i, 51) * 60 + Math.sin(e.t / 900 + i) * 6, col = ["#6af0ff", "#ff9ae8", "#b89aff"][mod(i, 3)]; e.c.globalAlpha = 0.85; b.d(x, y, 6, col, 4).r(x - 6, y + 1, 13, 1, "#ffffff"); for (let j = 0; j < 4; j++) for (let q = 0; q < 8; q++) b.r(x - 5 + j * 3 + Math.round(Math.sin(e.t / 260 + q * 0.7 + j)), y + 3 + q, 1, 1, col); e.c.globalAlpha = 1; light(e, x, y + 2, 26, col, 0.6, i); },
  string: (e, x, i, b) => { const y = e.gy - 62, w = 74; for (let j = 0; j <= 24; j++) { const u = j / 24, X = x + u * w, Y = y + Math.sin(u * Math.PI) * 12; b.r(X, Y, 3, 1, "#2a1828"); if (j % 4 === 2) { b.d(X, Y + 3, 2, j % 8 === 2 ? "#ffd668" : "#ff9a6a").r(X, Y + 2, 1, 1, "#fff6d0"); light(e, X, Y + 3, 11, "#ffb04a", 0.6, i + j); } } b.r(x - 1, y - 1, 2, 63, "#2a1828"); pool(e, x + w / 2, 40, "#ff9a48", 0.12); },
  candle: (e, x, i, b) => { const y = e.gy; b.r(x - 2, y - 24, 5, 24, "#fff0f6").r(x + 1, y - 24, 2, 24, "#e4b8d0").r(x - 2, y - 18, 5, 2, "#ff8ab8").r(x - 2, y - 10, 5, 2, "#ff8ab8").r(x, y - 27, 1, 3, "#3a2030"); flame(e, x, y - 29, 2.2, i, ["#ff9a3c", "#ffd23c", "#fffbe0"]); light(e, x, y - 30, 24, "#ffb860", 0.6, i); pool(e, x, 22, "#ffa878"); },
  paper: (e, x, i, b) => { const y = e.gy; b.r(x, y - 32, 2, 32, "#2a1418").r(x - 4, y - 33, 10, 2, "#2a1418"); b.d(x + 1, y - 24, 5, "#ff5a3c", 6).d(x + 1, y - 24, 3, "#ffc05a", 5).r(x - 2, y - 31, 6, 1, "#1a0c10").r(x - 2, y - 18, 6, 1, "#1a0c10"); light(e, x + 1, y - 24, 25, "#ff7a3c", 0.6, i); pool(e, x + 1, 24, "#ff7a3a"); },
  fire: (e, x, i, b) => { const y = e.gy; b.p([x - 9, y, x + 9, y, x + 6, y - 3, x - 6, y - 3], "#3a2418").r(x - 8, y - 3, 16, 2, "#5a3a24"); flame(e, x, y - 6, 5, i); light(e, x, y - 10, 40, "#ff9030", 0.62, i); pool(e, x, 38, "#ff8424", 0.18); for (let j = 0; j < 4; j++) { const k = mod(e.t / 1500 + j / 4 + i * 0.3, 1); e.c.globalAlpha = 1 - k; b.r(x + Math.sin(k * 7 + j * 2) * 5, y - 14 - k * 34, 1, 1, "#ffc04a"); } e.c.globalAlpha = 1; },
};
/** Fireflies near the ground, or drifting plankton under the sea. */
function flies(e: Env, k: number) { const { c, W, t, gy, cam } = e, col = k === 6 ? "#8affff" : k === 8 ? "#ffc0ec" : k === 4 ? "#9affc8" : "#e8ff7a", n = Math.round(W / 26); for (let i = 0; i < n; i++) { const b = Math.sin(t / (420 + rnd(i, 61) * 500) + i * 2); if (b < 0.1) continue; const x = mod(rnd(i, 62) * (W + 30) + Math.sin(t / 1300 + i) * 14 - cam * 0.8, W + 30) - 15, y = gy - (k === 6 ? rnd(i, 63) * gy * 0.9 : 4 + rnd(i, 63) * 34) + Math.cos(t / 900 + i * 1.7) * 5; c.globalAlpha = b * 0.3; c.fillStyle = col; c.fillRect(Math.round(x) - 1, Math.round(y) - 1, 3, 3); c.globalAlpha = b; c.fillRect(Math.round(x), Math.round(y), 1, 1); } c.globalAlpha = 1; }

/** One arc at night. Drawn in place of its daytime scene. */
export function drawNightScene(k: number, env: Env, x0: number, x1: number, xmas = false) {
  const e: Env = { ...env, sagaStart: x0, sagaEnd: x1 }, n = NIGHTS[k];
  if (n.ramp.length && !(xmas && OWN_SKY.has(k))) { sky(e, `night${k}`, n.ramp, 0.2); stars(e); if (n.moon) moon(e, n.moon); veil(e, n.ramp[3]); shootingStar(e); }
  else if (xmas && k !== 6) { CHRISTMAS_SCENES[k].sky(e); if (k === 1) { e.c.globalAlpha = 0.34; e.c.fillStyle = "#06082a"; e.c.fillRect(0, 0, e.W, e.gy + 12); e.c.globalAlpha = 1; } shootingStar(e); }
  const l = land(k, e, x0, x1, xmas), found = seen; if (l) e.c.drawImage(l, 0, 0);
  e.c.save(); e.c.globalCompositeOperation = "lighter"; for (const o of found) if (o.n >= 4) glow(e, o.x, o.y, Math.min(20, 9 + Math.sqrt(o.n)), `#${o.c.map((v) => v.toString(16).padStart(2, "0")).join("")}`, Math.min(0.42, 0.12 + o.n / 90)); e.c.restore();
  const b = new Brush(e.c, 0, 0);
  if (!xmas) props(e, x0 + 30, x1 - 30, n.lamp === "string" ? 120 : n.lamp === "fire" ? 210 : n.lamp === "wisp" ? 128 : 118, (x, i) => DRAW[n.lamp](e, x, i, b), 46);
  if (!xmas || k === 6) flies(e, k);
  if (xmas) christmasSnow(k, e);
}
/** A soft light the runner carries, so they stay easy to see. */
export function drawRunnerLight(e: Env, x: number, y: number) { e.c.save(); e.c.globalCompositeOperation = "lighter"; glow(e, x, y, 34, "#ffd890", 0.3); e.c.restore(); }
