"use client";
import { useEffect, useRef } from "react";
import { addPx, bayer, clamp, Fb, fbm, mixPx, noise, px, ramp, runScene, seeded, tone, type Ramp } from "../abyss/engine";

/*
 * Season II hero: the lost kingdom under a black sun. A record of the missing century hangs in front of the
 * eclipse while the drowned city, its stone kings and your terrace wait below. Original scenery, drawn in code.
 */
const SKY = ramp("#030314", "#070728", "#0d0c3c", "#171150", "#2a1766", "#451f78", "#692a82", "#943a80", "#c25072", "#e8735c", "#fb9d52", "#ffc862", "#ffeaa0", "#fffce4");
export const STONE = ramp("#030316", "#080926", "#10133a", "#1b2252", "#2b376f", "#435592", "#6b82bb", "#a3b9e4", "#e2eeff");
const WARM = ramp("#060418", "#120a2c", "#241344", "#40205c", "#69346e", "#a04f70", "#dc7a62", "#ffb064", "#ffe3a0");
const GOLD = ramp("#1c0d04", "#3f1f07", "#70400c", "#a86a14", "#d99a25", "#f6c84a", "#ffe98c", "#fffce0");
const LEAF = ramp("#03100f", "#08241c", "#10402a", "#1f6438", "#3f8f48", "#7fc060", "#cdeb8c");
const CY = px("#6ff2ff"), CY2 = px("#1c9fd0"), CY3 = px("#0c4a86"), WHITE = px("#f4ffff");
const FIRE = ramp("#0b2a7a", "#1660c8", "#2fb0f4", "#8cf0ff", "#f4ffff");

/** One invented glyph in a 7x7 cell. */
export function glyph(f: Fb, x: number, y: number, seed: number, z: number, c: (i: number) => number) {
  const r = seeded(seed * 97 + 5), L = (a: number, b: number, d: number, e: number) => { const n = Math.max(1, Math.max(Math.abs(d - a), Math.abs(e - b)) * z); for (let i = 0; i <= n; i++) f.rect(x + (a + ((d - a) * i) / n) * z, y + (b + ((e - b) * i) / n) * z, Math.max(1, z), Math.max(1, z), c(b)); };
  const k = Math.floor(r() * 5);
  if (k === 0) { L(0, 0, 6, 0); L(6, 0, 6, 6); L(2, 3, 2, 6); L(2, 3, 4, 3); } else if (k === 1) { L(3, 0, 3, 6); L(0, 2, 6, 2); L(0, 6, 1, 4); L(6, 6, 5, 4); } else if (k === 2) { L(0, 0, 0, 6); L(0, 6, 6, 6); L(3, 0, 6, 0); L(6, 0, 6, 3); L(3, 3, 3, 3); } else if (k === 3) { L(0, 3, 3, 0); L(3, 0, 6, 3); L(6, 3, 3, 6); L(3, 6, 0, 3); L(3, 3, 3, 3); } else { L(0, 0, 4, 0); L(0, 0, 0, 4); L(2, 2, 6, 2); L(6, 2, 6, 6); L(2, 6, 4, 6); }
}

function sprite(w: number, h: number, fn: (f: Fb) => void) { const f = new Fb(Math.ceil(w), Math.ceil(h)); fn(f); return f; }

/** The stone record: two inscribed faces and a cap, seen from below its corner. */
function buildCube(s: number) {
  const f = new Fb(Math.ceil(s * 2.1), Math.ceil(s * 2.5)), cx = f.w / 2, top = s * 0.52, H = s * 1.42;
  const lit: { x: number; y: number; g: number }[] = [];
  for (let x = -s; x < s; x++) {
    const p = Math.abs(x) / s, skew = -p * s * 0.34, left = x < 0;
    for (let y = 0; y < H; y++) {
      const e = Math.min(s - Math.abs(x), y, H - y, Math.abs(x)), X = Math.round(cx + x), Y = Math.round(top + y + skew);
      const bite = noise(x * 0.12 + 9, y * 0.12) * 5 + noise(x * 0.4, y * 0.4) * 2; if (Math.min(s - Math.abs(x), y, H - y) < bite - 4.6) continue;
      let li = (left ? 0.3 : 0.17) + (fbm(x * 0.09 + 40, y * 0.09, 4) - 0.5) * 0.3 - (y / H) * 0.1;
      if (e < 1.4) li = left ? 0.72 : 0.5; else if (e < 3.2) li += 0.1;
      if (Math.abs(noise(x * 0.05 + 3, y * 0.07) - 0.5) < 0.016) li = 0.02;
      f.set(X, Y, tone(STONE, clamp(li), X, Y, 0.8));
    }
  }
  for (let y = -s * 0.34; y <= s * 0.0; y++) { const q = (y + s * 0.34) / (s * 0.34); for (let x = -s * (1 - Math.abs(q * 2 - 1) * 0) ; x < s; x++) { const lim = (y + s * 0.34 * (Math.abs(x) / s)); if (lim > 0 || y < -s * 0.68 + s * 0.34 * (Math.abs(x) / s)) continue; f.set(cx + x, top + y, tone(STONE, clamp(0.55 + (noise(x * 0.2, y * 0.3) - 0.5) * 0.3), x + 99, y + 99, 0.8)); } }
  // Engraved columns of glyphs on both faces.
  const mark = new Fb(f.w, f.h), z = 1, step = 10;
  for (const sd of [-1, 1]) for (let c = 0; c < 6; c++) for (let r = 0; r < 12; r++) { const gx = sd * (s * 0.12 + c * step * 0.92) - (sd < 0 ? 7 * z : 0), gy = s * 0.12 + r * step; if (gy > H - 9 * z || Math.abs(gx) + (sd > 0 ? 8 * z : 0) > s * 0.94) continue; if (noise(c * 5 + sd * 9, r * 3.3) < 0.16) continue; glyph(mark, cx + gx, top + gy - (Math.abs(gx) / s) * s * 0.34, (c + 1) * 13 + r * 7 + (sd > 0 ? 50 : 0), z, () => 1); }
  for (let i = 0; i < mark.d.length; i++) if (mark.d[i] && f.d[i]) { const x = i % f.w, y = (i / f.w) | 0; lit.push({ x, y, g: y / f.h + (x < cx ? 0 : 0.13) + noise(x * 0.12, y * 0.12) * 0.2 }); if (f.d[i - 1] && !mark.d[i - 1]) f.d[i - 1] = STONE[0]; }
  return { f, lit, cx, cy: top + H / 2 };
}

/** A drowned stone king, hands folded on his sword. `side` faces the light. */
function buildKing(h: number, side: 1 | -1, broken: boolean) {
  const u = h / 200, f = new Fb(Math.ceil(104 * u), Math.ceil(206 * u)), c = f.w / 2;
  const put = (x: number, y: number, li: number, warm = true) => { const X = Math.round(c + x * u), Y = Math.round(y * u), r = warm && x * side > 0 ? WARM : STONE; f.set(X, Y, tone(r, clamp(li + (fbm(x * 0.13 + 7 * side, y * 0.1, 3) - 0.5) * 0.3 - (Math.abs(noise(x * 0.09 + side * 20, y * 0.05) - 0.5) < 0.013 ? 0.4 : 0)), X, Y, 0.8)); };
  const st = 0.8 / u;
  for (let y = 58; y < 206; y += st) { // robe
    const w = y < 78 ? 20 + Math.sqrt((y - 58) / 20) * 27 : 47 - Math.sin(clamp((y - 78) / 60) * Math.PI) * 8 + Math.max(0, y - 140) * 0.05;
    for (let x = -w; x < w; x += st) { const nx = x / w; if (broken && x * side < -26 + (y - 60) * 0.4 && y < 104 && noise(x * 0.2, y * 0.2) < 0.75) continue; const fold = y > 96 ? Math.sin(x * 0.42 + Math.sin(y * 0.03) * 1.4) * 0.15 : Math.sin((Math.abs(x) + y * 0.8) * 0.5) * 0.08; put(x, y, 0.34 + nx * side * 0.32 + fold - Math.max(0, y - 150) * 0.0022 + (Math.abs(nx) > 0.955 && x * side > 0 ? 0.34 : 0)); }
  }
  for (let y = 66; y < 92; y += st) for (let x = -31; x < 31; x += st) if (Math.abs(x) + (y - 66) * 1.05 < 31) put(x, y, 0.5 + (x * side) / 120 - (Math.floor((y - 66 + Math.abs(x) * 0.0) / 4) % 2) * 0.16); // collar
  for (let y = 10; y < 70; y += st) { const w = y < 34 ? 19.5 * Math.sqrt(clamp(1 - ((y - 34) / 25) ** 2)) : 19.5 - Math.max(0, y - 44) * 0.22; for (let x = -w; x < w; x += st) { const face = Math.abs(x) < 11.5 - Math.max(0, y - 48) * 0.3 && y > 25 && y < 60; put(x, y, face ? 0.46 + (x * side) / 40 - (y > 46 ? 0.02 : 0) : 0.36 + (x * side) / 42 - (Math.abs(x) < 13.6 && y > 23 && y < 62 ? 0.26 : 0) + (Math.abs(x) > w - 1.6 && x * side > 0 ? 0.34 : 0)); } }
  for (let y = 26; y < 66; y += st) for (let x = -12; x < 12; x += st) { const a = Math.abs(x); if (y > 30 && y < 34 && a > 1.6 && a < 9.6 - (y - 30) * 0.2) put(x, y, 0.72 + (x * side) / 60); if (y > 34.4 && y < 38.6 && a > 2.8 && a < 8.6) put(x, y, 0.02, false); if (a < 1.7 + (y - 34) * 0.09 && y > 33 && y < 46) put(x, y, x * side > 0 ? 0.76 : 0.3); if (y > 48 && y < 50 && a < 5.6) put(x, y, 0.08); if (y > 50 && a < 9.6 - (y - 50) * 0.36) put(x, y, 0.42 + (x * side) / 40 + Math.sin(x * 1.7) * 0.14); }
  for (let y = -2; y < 17; y += st) for (let x = -20; x < 20; x += st) { const k = Math.abs(((x + 60) % 9.6) - 4.8), t = 1 + k * 1.75 + (broken && x * side < -4 ? 8 + noise(x, 1) * 4 : 0); if (y > t && y < 17) put(x, y, y > 13 ? 0.76 : 0.56 + (x * side) / 60); } // crown
  for (let y = 100; y < 206; y += st) for (let x = -4.6; x < 4.6; x += st) put(x, y, 0.62 + (x * side) / 9 - (Math.abs(x) < 0.9 ? 0.4 : 0)); for (let y = 94; y < 101; y += st) for (let x = -20; x < 20; x += st) if (Math.abs(x) < 20 - Math.abs(y - 97.4) * 1.6) put(x, y, 0.7 + (x * side) / 80); // sword
  for (let y = 78; y < 96; y += st) for (let x = -13; x < 13; x += st) if ((x / 12.6) ** 2 + ((y - 87) / 8.4) ** 2 < 1) put(x, y, 0.56 + (x * side) / 34 - (Math.abs(((y + 40) % 4.4) - 2.2) < 0.5 ? 0.3 : 0));
  // Ivy and moss.
  for (let v = 0; v < 15; v++) { let x = (noise(v * 7.7, side * 3 + 9) - 0.5) * 84, y = 58 + noise(v * 3.1, 4) * 46; const len = 20 + noise(v, 8) * 76; for (let j = 0; j < len; j += st) { x += (noise(v * 9, j * 0.2) - 0.5) * 1.5; const X = Math.round(c + x * u), Y = Math.round((y + j) * u); if (!f.get(X, Y)) continue; f.set(X, Y, LEAF[2]); if (noise(j * 0.9, v) > 0.42) { const d = Math.floor(noise(j, v * 3) * 5) - 2; f.set(X + d, Y, LEAF[3 + (d * side > 0 ? 2 : 0)]); f.set(X + d, Y + 1, LEAF[2]); f.set(X + d + 1, Y, LEAF[4]); } } }
  return { f, u, c };
}

function setup(W: number, H: number) {
  const tall = H > W * 0.95, fb = new Fb(W, H), rnd = seeded(800);
  const hz = Math.round(H * (tall ? 0.42 : 0.6)), cx = Math.round(W / 2), deckY = Math.round(H * (tall ? 0.548 : 0.8));
  const S = Math.round(Math.min(tall ? W * 1.02 : H * 0.62, hz)), k = S / 185;
  const my = Math.round(hz - S * 0.625), mr = S * 0.325;
  const bg = new Fb(W, H), litSky: number[] = [];

  // ---- dusk ----
  for (let y = 0; y <= hz; y++) for (let x = 0; x < W; x++) {
    const dx = x - cx, dy = y - my, r = Math.hypot(dx, dy) / mr, q = y / hz;
    const band = fbm(x * 0.0075 + 3, y * 0.045 + Math.sin(x * 0.008) * 0.6, 5), wisp = fbm(x * 0.02 + 30, y * 0.11 + 8, 4);
    let t = 0.05 + Math.pow(q, 1.75) * 0.62 + clamp(1 - (hz - y) / (S * 0.24)) * 0.12;
    const cloud = clamp((band - 0.47) * 4.2), edge = clamp((band - fbm(x * 0.0075 + 3 + dx * 0.00003, (y - 3 * Math.sign(dy)) * 0.045 + Math.sin(x * 0.008) * 0.6, 5)) * 26, -0.4, 1);
    t += cloud * (0.05 + q * 0.1) + edge * cloud * (0.22 + q * 0.2) + (wisp - 0.5) * 0.12 * q;
    t += clamp(1 - (r - 1) / 2.1) ** 2 * 0.2 * (r > 1 ? 1 : 0);
    t -= clamp(Math.abs(dx) / W - 0.22) * 0.32;
    bg.d[y * W + x] = tone(SKY, clamp(t, 0, 0.93), x, y, 0.95);
  }
  for (let i = 0; i < W * 0.3; i++) { const x = rnd() * W, y = rnd() * rnd() * hz * 0.72; const c = bg.get(x | 0, y | 0); if (SKY.indexOf(c) < 5) { bg.set(x, y, rnd() < 0.25 ? WHITE : px("#8a90e0")); if (rnd() < 0.07) { for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) bg.set(x + a, y + b, px("#6a70d0")); } } }

  // ---- the black sun ----
  const crown: { i: number; a: number; p: number }[] = [];
  for (let y = Math.max(0, my - mr * 2.3) | 0; y < Math.min(hz, my + mr * 2.3); y++) for (let x = Math.max(0, cx - mr * 2.3) | 0; x < Math.min(W, cx + mr * 2.3); x++) {
    const dx = x - cx, dy = y - my, r = Math.hypot(dx, dy) / mr, i = y * W + x;
    if (r > 2.3) continue;
    const a = Math.atan2(dy, dx) / 6.2832 + 0.5;
    if (r > 1) {
      const ray = noise(a * 74, 2) * 0.55 + noise(a * 190, 7) * 0.45, reach = 1.12 + ray * ray * 1.5, q = clamp((reach - r) / (reach - 1));
      const k1 = q * q + clamp(1.075 - r) * 11; if (k1 + bayer(x, y) * 0.22 > 0.1) bg.d[i] = addPx(bg.d[i], 232 * k1, 176 * k1, 118 * k1);
      if (r < 2 && ((x + y * 3) % 2 === 0)) crown.push({ i, a, p: (2 - r) * (0.35 + ray) });
    } else bg.d[i] = tone(ramp("#010109", "#040418", "#0a0a2a", "#141340", "#24205c", "#4a3a86"), clamp((r ** 7) * 0.75 + (fbm(dx * 0.06 + 9, dy * 0.06, 4) - 0.5) * 0.34 + 0.1), x, y, 0.95);
  }

  // ---- the lost kingdom ----
  const city = new Fb(W, H);
  const block = (x0: number, base: number, w: number, h: number, r: Ramp, lo: number, roof: number, seed: number, win: number) => {
    const s = x0 + w / 2 < cx ? 1 : -1;
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const nx = (x + 0.5) / w * 2 - 1, d = h - y; let hide = false;
      if (roof === 1) hide = d < w * 0.5 && nx * nx + ((w * 0.5 - (h - d) - 0) / (w * 0.5)) ** 2 * (y < w * 0.5 ? 1 : 0) > 1; else if (roof === 2) hide = y < w * 1.1 && Math.abs(nx) > (y / (w * 1.1)) ** 1.3; else if (roof === 3) hide = y < 3 && (x >> 1) % 2 === 0;
      if (roof === 1 && y < w * 0.5) hide = nx * nx + (1 - y / (w * 0.5)) ** 2 > 1;
      if (hide || (noise(seed * 9 + x * 0.24, y * 0.24) < 0.2 && y < h * 0.4 && seed % 3 === 0)) continue;
      const course = y % 7 === 0 ? -0.1 : 0, edge = (s > 0 ? x > w - 2.4 : x < 1.6) ? 0.3 : 0;
      city.set(x0 + x, base - h + y, tone(r, clamp(lo + nx * s * 0.17 + course + edge - (1 - y / h) * -0.03 + (noise(x * 0.5 + seed, y * 0.4) - 0.5) * 0.12), x0 + x | 0, y, 0.7));
      if (win && y > w * 0.6 && y % 6 < 3 && (x + seed) % 5 < 2 && x > 1 && x < w - 2 && noise(seed + ((x + seed) / 5 | 0) * 7, (y / 6 | 0) * 3) > 0.62) city.set(x0 + x, base - h + y, y % 6 === 0 ? px("#ffe7a0") : px("#ff9d4a"));
    }
  };
  const haze = [ramp("#5a2a78", "#76357e", "#9c4a80", "#c9667a", "#f29a6a"), ramp("#2b1a5c", "#40246c", "#5f3278", "#94507a", "#e88a68", "#ffc67a"), ramp("#0f0d36", "#1a1548", "#2c1e5a", "#4d2f6c", "#8a4e72", "#f0966a", "#ffd890")];
  for (let L = 0; L < 3; L++) { let x = -10; let i = L * 40; while (x < W + 10) { const w = (7 + rnd() * 15) * k * (0.8 + L * 0.3), d = Math.abs(x + w / 2 - cx) / (W * 0.5), h = (26 + rnd() * 40 + (rnd() < 0.2 ? 34 : 0)) * k * (1.32 - d * 0.75) * (L === 0 ? 1.3 : L === 1 ? 0.95 : 0.58) * (Math.abs(x + w / 2 - cx) < S * 0.56 ? 0.42 : 1); block(Math.round(x), hz + 1, Math.round(w), Math.round(h), haze[L], 0.32, [0, 1, 2, 3, 0][Math.floor(rnd() * 5)], i++, L ? 1 : 0); x += w * (0.62 + rnd() * 0.6); } }
  for (const s of [-1, 1]) for (let a = 0; a < 7; a++) { const w = 17 * k, x0 = cx + s * (S * 0.62 + a * w), h = 34 * k - (a > 4 ? (a - 4) * 7 : 0); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const nx = x / w * 2 - 1; if (y > 7 * k && nx * nx * 1.5 + Math.max(0, 1 - (y - 7 * k) / (9 * k)) ** 2 < 0.92) continue; city.set(x0 + x - (s < 0 ? w : 0), hz - h + y, tone(haze[2], clamp(0.4 - nx * s * 0.2 + (y < 2 ? 0.36 : y < 5 ? -0.1 : 0) + (noise(x * 0.6 + a * 9, y * 0.5) - 0.5) * 0.2), x, y, 0.7)); } } // aqueduct
  // The great palace: stepped tiers, arcades, domes and one long spire.
  const P = ramp("#0a0930", "#141043", "#231a58", "#3a286e", "#5e3c7c", "#955a80", "#dd8672", "#ffc27c", "#fff0b8");
  const both = (x: number, y: number, li: number, c?: number) => { for (const s of [1, -1]) { const X = s > 0 ? cx + x : cx - 1 - x; city.set(X, y, c ?? tone(P, clamp(li + (noise(X * 0.4, y * 0.4) - 0.5) * 0.16), X | 0, y | 0, 0.7)); } };
  const tiers: [number, number][] = [[92, 25], [73, 21], [55, 19], [38, 17], [23, 15], [12, 16]]; let yy = hz;
  for (const [hw0, h0] of tiers) { const hw = hw0 * k, h = h0 * k, bay = Math.max(6, 8.4 * k); for (let y = 0; y < h; y++) for (let x = 0; x < hw; x++) { const Y = yy - h + y, ax = ((x % bay) / bay) * 2 - 1, ay = (y - h * 0.3) / (h * 0.62), arch = ay > 0 && ax * ax * 2.1 + Math.max(0, 1 - ay * 2.4) ** 2 < 0.8; if (y < 1.4) both(x, Y, 0.92); else if (y < 3) both(x, Y, 0.62); else if (y < 4.4) both(x, Y, 0.12); else if (arch) both(x, Y, 0, ay > 0.62 ? px("#ffb455") : ay > 0.3 ? px("#c4583f") : px("#3a1440")); else both(x, Y, 0.38 + (1 - x / hw) * 0.12 + (Math.abs(ax) > 0.84 ? 0.24 : 0)); } for (const e of [0.98, 0.62]) for (let y = 0; y < 12 * k; y++) { const w = y < 7 * k ? Math.sqrt(clamp(1 - (1 - y / (7 * k)) ** 2)) * 4.4 * k : 4 * k; for (let x = -w; x <= w; x++) both(hw * e + x - 3 * k, yy - h - 12 * k + y, 0.5 - (x / w) * 0.3); } yy -= h; }
  for (let y = 0; y < 44 * k; y++) { const w = (y / (44 * k)) ** 1.5 * 5 * k + 0.6; for (let x = 0; x < w; x++) both(x, yy - 44 * k + y, 0.84 - (x / w) * 0.4); } 
  bg.blit(city, 0, 0);
  for (let y = Math.round(hz - S * 0.24); y <= hz; y++) for (let x = 0; x < W; x++) { const m = clamp(1 - (hz - y) / (S * 0.24)) ** 2 * (0.42 + fbm(x * 0.012, y * 0.05, 3) * 0.5); if (m + bayer(x, y) * 0.4 > 0.42) { const i = y * W + x; bg.d[i] = mixPx(bg.d[i], px("#ff9e66"), 0.34); } } // golden sea haze

  const cube = buildCube(Math.round(S * 0.172)), kh = Math.round(S * (tall ? 0.62 : 0.93));
  const kl = buildKing(kh, 1, false), kr = buildKing(kh, -1, true);
  const klx = Math.round(W * (tall ? 0.13 : 0.215)) - kl.c, krx = Math.round(W * (tall ? 0.87 : 0.765)) - kr.c, ky = hz + 6 - Math.round(kh * 0.96);

  // ---- terrace ----
  const deck = new Fb(W, H), vy = deckY - (H - deckY) * 1.2 - 14, FL = ramp("#04041a", "#0a0b2c", "#141740", "#212857", "#343f76", "#51639c", "#8399cc", "#c9dcf6");
  for (let y = deckY; y < H; y++) for (let x = 0; x < W; x++) {
    const z = y - vy, X = (x - cx) / z * (tall ? 9 : 4.4), Z = 640 / z + (tall ? 0.4 : 0), row = Math.floor(Z), p = X + (row % 2) * 0.5 + 100, fr = p - Math.floor(p), fz = Z - row;
    let li = 0.36 + (noise(Math.floor(p) * 7.1, row * 5.3) - 0.5) * 0.2 + (fbm(x * 0.06, y * 0.11, 4) - 0.5) * 0.34;
    const jx = fr * z / (tall ? 9 : 4.4), jy = (1 - fz) * z * z / 640; if (jx < 1.3 || jy < 1.3) li = 0.03; else if (jx < 2.4 || jy < 2.4) li += 0.12;
    const rx = (x - cx) / (tall ? W * 0.62 : W * 0.3), ry = (y - (deckY + (H - deckY) * 0.56)) / ((H - deckY) * 0.62), rr = Math.hypot(rx, ry), an = Math.atan2(ry, rx);
    let c = tone(FL, clamp(li - Math.abs(x - cx) / W * 0.2), x, y, 0.85);
    if (Math.abs(rr - 0.96) < 0.035 || Math.abs(rr - 0.62) < 0.022 || (rr > 0.66 && rr < 0.91 && Math.abs(((an * 12) / Math.PI + 48) % 2 - 1) < 0.26 * (0.95 - rr) * 6) ) c = tone(GOLD, clamp(0.5 + (noise(x * 0.3, y * 0.4) - 0.5) * 0.6), x, y, 0.8);
    deck.d[y * W + x] = c;
  }
  const rh = Math.round(tall ? 22 : 30), rt = deckY - rh;
  for (let x = 0; x < W; x++) for (let y = 0; y < rh + 3; y++) { // parapet with a running key pattern
    let li = [0.98, 0.8, 0.62, 0.4, 0.14, 0.05][y] ?? (y > rh - 2 ? 0.7 - (y - rh + 2) * 0.16 : 0.36); if (y > 5 && y < rh - 2) { li += (noise(x * 0.18, y * 0.3) - 0.5) * 0.24; if ((x + 6) % 46 < 1) li = 0.05; else if ((x + 6) % 46 < 2) li += 0.16; }
    if (y < 4 && noise(x * 0.14, 3) < 0.22) { if (noise(x * 0.14, 3) < 0.13) continue; }
    deck.set(x, rt + y, tone(FL, clamp(li), x, y, 0.7));
  }
  const key = ["1111111.", "1.....1.", "1.111.1.", "1.1.1.1.", "1.1...1.", "1.11111.", "1.......", "11111111"]; for (let x = 0; x < W; x++) for (let j = 0; j < 8; j++) if (key[j][(x + 400 - cx % 8) % 8] === "1") { const c = noise(x * 0.05, 11) > 0.2; if (c) deck.set(x, rt + Math.round(rh * 0.36) + j, tone(GOLD, clamp(0.62 - j * 0.03 + (noise(x * 0.3, j) - 0.5) * 0.4), x, j, 0.7)); }
  for (let v = 0; v < W / 12; v++) { let x = rnd() * W; const len = 4 + rnd() * 20; for (let j = 0; j < len; j++) { x += (rnd() - 0.5) * 1.3; deck.set(x, rt + 1 + j, LEAF[2]); if (rnd() < 0.62) { const d = rnd() < 0.5 ? -1 : 1; deck.set(x + d, rt + 1 + j, LEAF[4]); deck.set(x + d * 2, rt + 1 + j, LEAF[rnd() < 0.4 ? 5 : 3]); } if (rnd() < 0.05) { const fx = x | 0, fy = rt + 1 + j; deck.set(fx, fy, px("#ffd6f0")); for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) deck.set(fx + a, fy + b, px("#f074b8")); } } }

  const flames: [number, number, number][] = [];
  const pillar = (x: number, w: number, top: number, bot: number, cap: boolean, glyphs: boolean) => {
    for (let y = top; y < bot; y++) for (let i = -w; i <= w; i++) { const q = i / w, s = x < cx ? 1 : -1; if (!cap && y < top + 9 && noise(i * 0.3 + x, 2) * 12 > y - top) continue; const flute = glyphs ? 0 : Math.sin(q * 9) * 0.11; deck.set(x + i, y, tone(FL, clamp(0.42 + q * s * 0.3 - q * q * 0.16 + flute + (fbm(i * 0.2 + x, y * 0.06, 3) - 0.5) * 0.34 - (y % 34 < 1 ? 0.3 : y % 34 < 2 ? -0.12 : 0)), x + i, y, 0.8)); }
    if (cap) for (const [dy, e, h, t] of [[-6, 5, 4, 0.8], [-2, 3, 3, 0.5], [1, 4, 2, 0.26]] as const) for (let i = -w - e; i <= w + e; i++) for (let j = 0; j < h; j++) deck.set(x + i, top + dy + j, tone(FL, clamp(t - j * 0.09 - i / (w * 7)), x + i, j, 0.6));
    for (const [dy, e, h, t] of [[-3, 3, 3, 0.7], [0, 6, 6, 0.44]] as const) for (let i = -w - e; i <= w + e; i++) for (let j = 0; j < h; j++) deck.set(x + i, bot + dy + j, tone(FL, clamp(t - j * 0.06 - i / (w * 7)), x + i, j, 0.6));
  };
  const brazier = (x: number, y: number, z: number) => { for (let j = 0; j < 13 * z; j++) { const w = j < 5 * z ? (11 - j / z * 1.1) * z : j < 9 * z ? 2.4 * z : (2.4 + (j / z - 9) * 1.3) * z; for (let i = -w; i <= w; i++) deck.set(x + i, y + j, GOLD[clamp(Math.round(j < 1.5 ? 6 : 4 - (i / w) * 2 * (x < cx ? -1 : 1) - j / (6 * z)), 0, 7)]); } flames.push([x, y, z]); };
  const bx1 = Math.round(W * (tall ? 0.055 : 0.275)), bx2 = Math.round(W * (tall ? 0.945 : 0.725)), bz = tall ? 0.95 : 1.25;
  for (const b of [bx1, bx2]) { pillar(b, tall ? 6 : 9, rt - (tall ? 3 : 4), deckY + 7, true, false); brazier(b, rt - (tall ? 10 : 11) - 13 * bz + 2, bz); }
  if (!tall) {
    const mxp = Math.round(W * 0.875); // the stele the poster hangs on
    pillar(mxp, 25, 24, deckY + 16, false, true); for (const s of [-1, 1]) for (let y = 44; y < deckY; y++) deck.set(mxp + s * 20, y, y % 34 < 2 ? FL[0] : GOLD[noise(y * 0.2, s) > 0.3 ? 4 : 2]);
    for (let r = 0; r < 14; r++) { const y = 46 + r * 21; if (y > H * 0.27 && y < H * 0.62) continue; if (y > deckY - 14) break; glyph(deck, mxp - 6, y, r * 11 + 3, 2, () => 1); }
    pillar(Math.round(W * 0.045), 15, Math.round(H * 0.4), deckY + 16, false, false); pillar(Math.round(W * 0.107), 12, Math.round(H * 0.64), deckY + 20, false, false);
    for (let i = 0; i < 30; i++) { const x = W * (0.02 + rnd() * 0.13), y = deckY + 20 + rnd() * 26, w = 2 + rnd() * 6; for (let j = 0; j < w * 0.7; j++) for (let q = -w; q < w; q++) if (Math.abs(q) + j < w * 1.2) deck.set(x + q, y + j, FL[clamp(5 - j - (q < 0 ? 0 : 1), 0, 7)]); }
  }
  const over = new Fb(W, H); // canopy hanging over both corners
  for (const s of tall ? [-1, 1] : [-1, 1]) for (let i = 0; i < (tall ? 26 : 74); i++) { const x0 = s < 0 ? rnd() * rnd() * W * (tall ? 0.24 : 0.2) : W - rnd() * rnd() * W * (tall ? 0.2 : 0.17), L = (8 + rnd() * 44) * (tall ? 0.7 : 1) * (1 - Math.abs(x0 - (s < 0 ? 0 : W)) / (W * 0.24)); let x = x0; for (let j = 0; j < L; j++) { x += (rnd() - 0.5) * 1.1; over.set(x, j, LEAF[1]); for (let q = 0; q < 3; q++) { const d = Math.round((rnd() - 0.5) * 7); over.set(x + d, j, LEAF[clamp(1 + Math.floor(rnd() * 3) + (s * d < 0 ? 1 : 0) + (rnd() < 0.08 ? 2 : 0), 0, 6)]); } if (rnd() < 0.03) { over.set(x, j, px("#f074b8")); over.set(x + 1, j, px("#ffd6f0")); } } }
  for (const [x, y, z] of flames) { deck.glow(x, y, 60 * z, 14, 74, 120, 60 * z); deck.glow(x, deckY + 14, 66 * z, 8, 44, 82, 24 * z); }
  deck.glow(cx, deckY + 2, W * 0.27, 66, 34, 22, (H - deckY) * 0.8);

  // ---- moving parts ----
  const falls = tall ? [[-0.46, 0.13], [0.43, 0.12]] : [[-0.5, 0.17], [0.475, 0.155], [-0.29, 0.1], [0.27, 0.09]];
  const petals = Array.from({ length: tall ? 14 : 34 }, () => [rnd() * W, rnd() * H, 0.5 + rnd(), rnd() * 9] as const), birds = Array.from({ length: 9 }, () => [rnd() * W, hz - S * (0.18 + rnd() * 0.3), rnd() * 6, 0.6 + rnd() * 0.6] as const);
  const rocks = Array.from({ length: tall ? 12 : 22 }, (_, i) => { const a = (i / (tall ? 12 : 22)) * 6.283, w = 2 + rnd() * 5 * k; return [a, mr * (0.86 + rnd() * 0.34), w, rnd() * 6, sprite(w * 2.4, w * 2, (g) => { for (let y = 0; y < g.h; y++) for (let x = 0; x < g.w; x++) if (Math.hypot(x - g.w / 2, (y - g.h / 2) * 1.2) < w * (0.72 + noise(x * 0.6 + i * 9, y * 0.6) * 0.6)) g.set(x, y, STONE[clamp(Math.round(5 - (x + y) / g.w * 3), 1, 7)]); })] as const; });
  const DEEP = px("#0a0a34"), seaH = deckY - hz, FO = px("#ffd79a"), FO2 = px("#c9688c");
  const boat = (bx: number, by: number, z: number) => { for (let i = -12 * z; i < 12 * z; i++) for (let j = 0; j < 4 * z - Math.max(0, Math.abs(i) - 8 * z) * 0.9; j++) fb.set(bx + i, by - j, px(j > 3 * z - 1 ? "#a04f70" : "#120a2c")); fb.line(bx, by - 4 * z, bx, by - 25 * z, px("#120a2c")); for (let j = 0; j < 16 * z; j++) for (let i = 0; i < (2 + Math.sin(j / (16 * z) * 2.7) * 9) * z; i++) fb.set(bx + 1 + i, by - 23 * z + j, px(i > 7 * z ? "#ffb064" : j % 6 < 1 ? "#69346e" : "#a04f70")); };

  const draw = (t: number) => {
    fb.d.set(bg.d);
    for (const p of crown) { const q = noise(p.a * 88 + t * 0.55, t * 0.5) * p.p; if (q > 0.32) { const v = (q - 0.32) * 2.1; fb.d[p.i] = addPx(fb.d[p.i], 160 * v, 128 * v, 92 * v); } }
    // A shooting star every so often.
    const sh = t % 6.6; if (sh < 0.7) { const n = Math.floor(t / 6.6), sx = W * (0.1 + noise(n * 3.7, 1) * 0.75), sy = hz * 0.08 + noise(n, 5) * hz * 0.2; for (let j = 0; j < 26; j++) fb.set(sx + sh * 150 - j * 1.6, sy + sh * 60 - j * 0.64, j < 3 ? WHITE : j < 10 ? px("#c9ccff") : px("#6a70d0")); }
    // Gold armillary rings turning about the record; back halves first.
    const bob = Math.sin(t * 0.7) * 2.6, ccx = cx, ccy = my + bob;
    const ring = (R: number, tilt: number, spin: number, front: boolean, w: number) => { const n = Math.ceil(R * 7), ct = Math.cos(tilt), stt = Math.sin(tilt), sq = 0.24 + 0.1 * Math.sin(spin); for (let j = 0; j < n; j++) { const a = (j / n) * 6.2832, x = Math.cos(a) * R, y = Math.sin(a) * R * sq; if ((y > 0) !== front) continue; const X = ccx + x * ct - y * stt, Y = ccy + x * stt + y * ct, notch = ((a + spin * 0.6) * 24) / 6.2832 % 1 < 0.16; for (let q = 0; q < w + (notch ? 1 : 0); q++) fb.set(X, Y + q, GOLD[notch ? 7 : clamp(Math.round((front ? 4.6 : 2.6) - q + Math.cos(a - 2.2) * 1.5), 1, 7)]); } };
    const R1 = S * 0.268, R2 = S * 0.232; ring(R1, -0.42, t * 0.5, false, 3); ring(R2, 0.5, -t * 0.6 + 2, false, 2);
    for (const [a, r, w, ph, sp] of rocks) { const an = a + t * 0.05, y = Math.sin(an) * r * 0.96; if (y > 0) continue; fb.blit(sp, ccx + Math.cos(an) * r * 1.02 - w, ccy + y + Math.sin(t + ph) * 2 - w); }
    const pulse = 0.72 + 0.28 * Math.sin(t * 1.4); fb.glow(ccx, ccy, S * 0.3, 14 * pulse, 84 * pulse, 128 * pulse);
    const ox = Math.round(ccx - cube.cx), oy = Math.round(ccy - cube.cy); fb.blit(cube.f, ox, oy);
    for (const g of cube.lit) { const v = Math.sin(g.g * 9 - t * 1.7); fb.set(ox + g.x, oy + g.y, v > 0.72 ? WHITE : v > -0.1 ? CY : v > -0.72 ? CY2 : CY3); }
    ring(R1, -0.42, t * 0.5, true, 3); ring(R2, 0.5, -t * 0.6 + 2, true, 2);
    for (const [a, r, w, ph, sp] of rocks) { const an = a + t * 0.05, y = Math.sin(an) * r * 0.96; if (y <= 0) continue; fb.blit(sp, ccx + Math.cos(an) * r * 1.02 - w, ccy + y + Math.sin(t + ph) * 2 - w); }
    for (let y = Math.round(ccy + S * 0.13); y < hz; y++) { const p = (y - ccy) / (hz - ccy), w = 1.6 + p * 2.4 + Math.sin(t * 5 + y * 0.2) * 0.6; for (let x = -w; x <= w; x++) if ((x + y) % 2 | 0 || Math.abs(x) < 1) { const i = y * W + Math.round(cx + x); fb.d[i] = addPx(fb.d[i], 30, 120 * (1 - p * 0.5), 160 * (1 - p * 0.5)); } } // the beam to the spire
    for (const [fx, fh] of falls) { const x0 = cx + fx * S, h = fh * S, w = (tall ? 3 : 4.4) * k; for (let y = 0; y < h; y++) for (let x = -w; x < w; x++) { const n = noise(x * 0.9 + fx * 40, y * 0.16 - t * 5.4); fb.set(x0 + x, hz - h + y, px(n > 0.66 ? "#fff0d8" : n > 0.42 ? "#f2b8b0" : "#a870a8")); } for (let i = 0; i < 10; i++) fb.set(x0 + Math.sin(i * 4.1 + t * 6) * w * 2, hz - 1 - Math.abs(Math.sin(i * 1.7 + t * 5)) * 5, px("#ffe6cc")); }
    for (const [x, y, ph, z] of birds) { const X = (x + t * 5 * z) % (W + 20) - 10, w = Math.sin(t * 6 + ph) > 0 ? -1 : 1; const c = px("#1a1040"); fb.set(X, y, c); fb.set(X - 1, y + w, c); fb.set(X + 1, y + w, c); fb.set(X - 2, y + w, c); fb.set(X + 2, y + w, c); }
    fb.blit(kl.f, klx, ky); fb.blit(kr.f, krx, ky);
    for (const [K, X] of [[kl, klx], [kr, krx]] as const) for (const s of [-1, 1]) { const ex = X + K.c + s * 5.6 * K.u, ey = ky + 36.6 * K.u; fb.rect(ex - 1.5 * K.u, ey - 0.8 * K.u, 3 * K.u, 1.7 * K.u, pulse > 0.75 ? WHITE : CY); fb.glow(ex, ey, 9 * K.u, 10 * pulse, 110 * pulse, 150 * pulse); }
    if (!tall) boat(W * 0.37 + Math.sin(t * 0.08) * 14, hz + 9 + Math.sin(t) * 0.8, 1); boat(tall ? W * 0.66 : W * 0.625 - Math.sin(t * 0.07) * 12, hz + (tall ? 5 : 13) + Math.sin(t + 2) * 0.8, tall ? 0.7 : 1.3);
    // Sea: a true reflection, broken by the swell.
    for (let y = hz; y < Math.min(H, deckY); y++) { const d = (y - hz) / seaH, amp = 0.6 + d * 6, wave = Math.sin(y * 0.9 / (0.4 + d) + t * 1.9) * amp + Math.sin(y * 0.31 - t * 1.2) * amp * 0.6, sy = Math.max(0, Math.round(hz - 1 - (y - hz) * (1.3 + d * 1.1) + Math.sin(y * 1.7 + t * 3) * d * 3)), row = y * W, src = sy * W, dk = 0.16 + d * 0.42, gl = Math.sin(y * 2.3 + t * 1.6); for (let x = 0; x < W; x++) { let c = mixPx(fb.d[src + clamp(Math.round(x + wave), 0, W - 1)], DEEP, dk); const n = Math.sin(x * (0.16 - d * 0.09) + y * 1.9 + t * 1.5) + Math.sin(x * 0.047 - t * 0.9 + y * 0.7), near = Math.abs(x - cx) < S * (0.2 + d * 0.5); if (n > (near ? 0.9 : 1.55) && gl > -0.3) c = mixPx(c, near ? FO : FO2, 0.6 - d * 0.15); fb.d[row + x] = c; } }
    if (!tall) { boat(W * 0.37 + Math.sin(t * 0.08) * 14, hz + 9 + Math.sin(t) * 0.8, 1); } boat(tall ? W * 0.66 : W * 0.625 - Math.sin(t * 0.07) * 12, hz + (tall ? 5 : 13) + Math.sin(t + 2) * 0.8, tall ? 0.7 : 1.3);
    for (const [K, X] of [[kl, klx], [kr, krx]] as const) for (let i = -46; i < 46; i++) if (Math.sin(i * 0.9 + t * 3) > -0.2) fb.set(X + K.c + i * K.u * 1.05, hz + 5 + Math.sin(i * 0.5 + t * 2.4) * 1.3, px("#ffcfa8"));
    fb.blit(deck, 0, 0);
    for (const [x, y, z] of flames) { // void fire
      const h = (22 + Math.sin(t * 11) * 2) * z; for (let j = 0; j < h; j++) { const p = j / h, w = (Math.sin((1 - p) * 2.6 + 0.35) * 8.4) * z * (1 - p * 0.35), sx = Math.sin(j * 0.34 - t * 9) * p * 3.6 * z; for (let i = -w; i <= w; i++) { const n = noise(i * 0.34 + x, j * 0.24 - t * 9); if (n < p * 0.72 - 0.1) continue; fb.set(x + i + sx, y - j + 1, FIRE[clamp(Math.round(4.6 - p * 3.4 - Math.abs(i / w) * 1.9 + n * 0.8), 0, 4)]); } }
      fb.glow(x, y - 7 * z, (32 + Math.sin(t * 9) * 2) * z, 16, 88, 138); for (let i = 0; i < 4; i++) { const p = (t * 0.7 + i * 0.27) % 1; fb.set(x + Math.sin(i * 9 + t * 3) * 7 * z, y - 14 * z - p * 34 * z, p < 0.5 ? FIRE[3] : FIRE[1]); }
    }
    fb.blit(over, 0, 0);
    for (const [x, y, sp, ph] of petals) { const Y = (y + t * 11 * sp) % (H + 6) - 3, X = (x - t * 9 * sp + Math.sin(t * 1.3 + ph) * 9 + W * 40) % W, fl = Math.sin(t * 3 + ph) > 0; fb.set(X, Y, px("#ff9ccc")); fb.set(X + 1, Y + (fl ? 0 : 1), px("#ffe0f0")); if (fl) fb.set(X + 2, Y, px("#e060a0")); }
  };
  void litSky;
  return { fb, draw };
}

export default function KingdomScene() {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => (ref.current ? runScene(ref.current, 14, setup, (w) => (w > 1500 ? 3 : 2)) : undefined), []);
  return <canvas ref={ref} className="ab-scene" aria-hidden="true" />;
}
