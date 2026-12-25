"use client";
import { useEffect, useRef } from "react";
import { addPx, bayer, clamp, drawTentacle, Fb, fbm, mixPx, noise, px, ramp, runScene, seeded, tone, type Tentacle } from "./engine";

/*
 * The ranked hero: a ghost ship bearing down on you out of the eye of a storm, kraken arms either side,
 * seen from the lantern-lit deck where your captain waits. Original scenery, drawn in code.
 */
const SKY = ramp("#010509", "#020c12", "#04161c", "#07242a", "#0b3639", "#124d4b", "#1d6b60", "#349079", "#62b994", "#a4e0b4", "#dcf9d6", "#f6fff0");
const STORM = ramp("#062026", "#0b3639", "#175a57", "#2b8577", "#58b79a", "#96e6bd", "#d5ffe4", "#f4fff6", "#ffffff");
const SAIL = ramp("#071a1b", "#0c2a2a", "#143f3b", "#205a50", "#347a68", "#539c80", "#83c39c", "#bfe8bd", "#ecffe0");
const HULL = ramp("#020708", "#050f11", "#0a1b1c", "#112b2a", "#1b403a", "#2a5a4d", "#437c66", "#74ad8a", "#b4e4b5");
const BONE = ramp("#0c1f1c", "#29463b", "#5c8168", "#96bb94", "#cfe9bd", "#f7ffe2");
const WOOD = ramp("#0a0507", "#170b0a", "#28140f", "#3d2014", "#58301a", "#7a4722", "#a3652d", "#cf8f43", "#f3c26b");
const IRON = ramp("#05090c", "#0f1a1e", "#1f3134", "#3b5554", "#6d8b82", "#b5d0bd");
const EYE = px("#7dffce"), WHITE = px("#eafff2");

/** The Dutchman, seen bow-on. `S` is its height in pixels; drawn once. */
function buildShip(S: number) {
  const u = S / 200, W = Math.round(158 * u), H = Math.round(214 * u), c = W / 2;
  const f = new Fb(W, H), rnd = seeded(1726);
  const both = (x: number, y: number, col: number) => { f.set(Math.round(c + x), Math.round(y), col); f.set(Math.round(c - 1 - x), Math.round(y), col); };
  // Shrouds and ratlines behind everything.
  for (let k = 0; k < 4; k++) {
    const bx = (46 - k * 6) * u, tx = 2 * u, y0 = 130 * u, y1 = (18 + k * 4) * u;
    const n = Math.round(y0 - y1);
    for (let i = 0; i <= n; i++) both(bx + ((tx - bx) * i) / n, y0 - i, HULL[2]);
  }
  for (let y = 26 * u; y < 128 * u; y += 6 * u) {
    const out = (46 * (y / u - 18)) / 112 * u;
    for (let x = out * 0.62; x < out; x++) both(x, y, HULL[2]);
  }
  // Mast, topmast, yards.
  for (let y = 0; y < 132 * u; y++) for (let x = 0; x < (y < 24 * u ? 1.4 : 2.6) * u; x++) both(x, y, HULL[x < 1 ? 5 : 2]);
  const yard = (y: number, half: number) => {
    for (let x = 0; x < half * u; x++) for (let j = 0; j < 2.4 * u * (1 - (x / (half * u)) * 0.45); j++) both(x, y * u + j - x * 0.02, HULL[j < 1 ? 6 : 1]);
  };
  // Sails: moonlight shines through them, brightest near the middle; torn hems and shot holes.
  const holes = Array.from({ length: 30 }, () => [(rnd() * 2 - 1) * 52, 26 + rnd() * 104, 0.8 + rnd() * rnd() * 4.4]);
  const sail = (y0: number, y1: number, a: number, b: number, arc: number, glow: number) => {
    for (let y = y0 * u; y < (y1 + 10) * u; y++) {
      const t = (y / u - y0) / (y1 - y0), half = (a + (b - a) * Math.min(1, t) + Math.sin(Math.min(1, t) * Math.PI) * 3) * u;
      for (let x = -half; x < half; x++) {
        const nx = x / half, X = c + x;
        const hem = y1 - arc * (1 - nx * nx) + (noise(x / u * 0.42 + y0, 3) * 13 - 5) + (noise(x / u * 1.7 + y0, 8) > 0.62 ? 4 : 0);
        if (y / u > hem) continue;
        if (holes.some(([hx, hy, r]) => { const dx = x / u - hx, dy = (y / u - hy) * 0.7; return dx * dx + dy * dy < r * r * (0.6 + noise(x, y) * 0.8); })) continue;
        const fold = Math.sin(nx * 7.5 + Math.sin(t * 2.2) * 1.4) * 0.1 + Math.sin(nx * 19 + t * 3) * 0.045;
        const seam = Math.abs(((x / u + 200) % 12) - 6) < 0.6 ? -0.1 : 0;
        let li = glow - Math.abs(nx) * 0.3 - t * 0.16 + fold + seam + (fbm(x / u * 0.2 + y0, y / u * 0.2, 3) - 0.5) * 0.34;
        if (Math.abs(nx) > 0.965) li = 0.92;
        if (y / u - y0 < 1.4) li = 0.85;
        if (hem - y / u < 1.3) li -= 0.22;
        f.set(Math.round(X), Math.round(y), tone(SAIL, clamp(li), X | 0, y | 0, 0.85));
      }
    }
  };
  sail(98, 130, 60, 63, 12, 0.44); yard(95, 66);
  sail(57, 92, 45, 55, 7, 0.62); yard(54, 51);
  sail(24, 51, 26, 36, 5, 0.78); yard(21, 32);
  // Emblem on the middle sail: skull over crossed anchors, burned dark into the canvas.
  const ink = HULL[1];
  const ex = 0, ey = 72;
  for (let y = -13; y <= 15; y += 1 / u) for (let x = 0; x <= 17; x += 1 / u) {
    const cran = (x * x) / 72 + ((y + 3) * (y + 3)) / 58 < 1, jaw = x < 4.8 && y > 1 && y < 9;
    const eye = ((x - 3.6) ** 2) / 6 + ((y + 2) ** 2) / 6.5 < 1, nose = x < 1.2 && y > 1.8 && y < 4.4, teeth = y > 5.6 && y < 8.6 && Math.abs((x % 2.4) - 1.2) < 0.35;
    const an = Math.abs(y - 1 - (x - 8) * 0.62) < 1.15 && x > 8 || Math.abs(y - 1 + (x - 8) * 0.62) < 1.15 && x > 8 || (x > 14.4 && x < 16.2 && Math.abs(Math.abs(y - 1) - 4.6) < 3);
    if (((cran || jaw) && !eye && !nose && !teeth) || an) both((ex + x) * u, (ey + y) * u, ink);
  }
  // Rails and forecastle.
  for (let y = 126 * u; y < 134 * u; y++) for (let x = 0; x < 45 * u; x++) if (y > 131 * u || y < 128 * u || x % Math.max(3, 4 * u) < 1.2 * u) both(x, y, HULL[y < 127 * u ? 7 : 3]);
  // Hull: bulging planks closing on the stem.
  for (let y = 131 * u; y < H; y++) {
    const t = (y / u - 131) / 83;
    const half = (45 + Math.sin(Math.min(1, t * 2.4) * Math.PI) * 4 - Math.pow(clamp(t), 1.7) * 34) * u;
    for (let x = 0; x < half; x++) {
      const nx = x / half, bend = (y / u - 131) + nx * nx * 9 - nx * 4, plank = bend / 5.4, fr = plank - Math.floor(plank);
      let li = 0.3 + nx * nx * 0.22 - t * 0.12 + (noise(x / u * 0.3 + Math.floor(plank) * 13, plank * 3) - 0.5) * 0.26;
      if (fr < 0.2) li -= 0.2; else if (fr > 0.82) li += 0.1;
      if ((Math.floor(x / u + Math.floor(plank) * 7.3) % 17) < 1) li -= 0.15;
      if (nx > 0.94) li = 0.85;
      if (x < 1.6 * u) li = 0.66; else if (x < 3.4 * u) li -= 0.12;
      if (t > 0.55 && noise(x / u * 0.6, y / u * 0.6) > 0.72) li += 0.34; // barnacles
      both(x, y, tone(HULL, clamp(li), x | 0, y | 0, 0.8));
    }
  }
  // Wales: two heavy iron-bound ribs.
  for (const wy of [142, 158]) for (let x = 0; x < (47 - (wy - 142) * 0.55) * u; x++) {
    const yy = wy * u - (x / (46 * u)) ** 2 * 9 * u + 4 * u;
    for (let j = 0; j < 2.6 * u; j++) both(x, yy + j, HULL[j < 1 ? 6 : 2]);
    if (Math.round(x) % Math.round(7 * u) === 0) both(x, yy + 1, BONE[4]);
  }
  // Glowing hawse ports with anchor chains and anchors.
  f.disc(c + 26 * u, 151 * u, 4.4 * u, 3.8 * u, (nx, ny) => (nx * nx + ny * ny > 0.6 ? HULL[6] : EYE)); f.disc(c - 26 * u, 151 * u, 4.4 * u, 3.8 * u, (nx, ny) => (nx * nx + ny * ny > 0.6 ? HULL[6] : EYE));
  for (let y = 154; y < 178; y += 1 / u) both((29 + Math.sin(y * 0.3) * 0.7 + (y - 154) * 0.16) * u, y * u, (y | 0) % 4 < 2 ? BONE[3] : HULL[1]);
  for (let k = -9; k <= 9; k += 1 / u) { both((33 + k) * u, (186 - k * k * 0.075) * u, BONE[3]); both((33 + k) * u, (187.2 - k * k * 0.075) * u, HULL[1]); if (Math.abs(k) < 1) for (let q = 170; q < 187; q += 1 / u) both((33 + k) * u, q * u, BONE[k < 0 ? 4 : 2]); }
  // Figurehead: a horned skull the size of a longboat.
  const sk = (x: number, y: number) => { // signed shapes in ship units, x >= 0
    const cr = (x / 15.5) ** 2 + ((y - 131) / 14) ** 2 < 1, ch = x < 12.5 - (y - 138) * 0.36 && y >= 138 && y < 149, jw = x < 9.4 - (y - 150) * 0.32 && y >= 150.4 && y < 161;
    return cr || ch || jw;
  };
  for (let s = 0; s < 1; s += 0.004 / u) { // horns
    const a = -0.35 - s * 1.5, hx = 13 + Math.cos(-0.4) * 26 * s + s * s * 3, hy = 124 - Math.sin(s * 1.75) * 21 - s * 6, r = 4.3 * (1 - s) + 0.5;
    for (let k = -r; k < r; k += 0.6 / u) both((hx + Math.cos(a + 1.57) * k) * u, (hy + Math.sin(a + 1.57) * k) * u, tone(BONE, clamp(0.45 - (k / r) * 0.4 - ((s * 14) % 1 < 0.25 ? 0.2 : 0)), hx * u, hy * u));
  }
  for (let y = 116; y < 162; y += 1 / u) for (let x = 0; x < 17; x += 1 / u) {
    if (!sk(x, y)) continue;
    const eye = ((x - 6.9) / 5.7) ** 2 + ((y - 134.6) / 5.4) ** 2 < 1 && y > 134.4 - (x - 1.5) * 0.52, nose = x < 2.6 - Math.abs(y - 143) * 0.45 + 0.4 && y > 140 && y < 146.5;
    const gap = y >= 149 && y < 150.4, tooth = y > 146.4 && y < 155 && Math.abs(((x + 1.4) % 2.9) - 1.45) < 0.42;
    let li = 0.86 - (x / 15.5) ** 2 * 0.42 - clamp((y - 128) / 40) * 0.34 + (noise(x * 0.9, y * 0.9) - 0.5) * 0.24;
    if (y < 121) li += 0.1;
    if (((x - 6.6) / 6.2) ** 2 + ((y - 134.4) / 5.8) ** 2 < 1) li -= 0.3; // brow shadow
    if (Math.abs(x - 3.4 - Math.sin(y * 1.3)) < 0.45 && y < 127) li -= 0.42; // crack
    both(x * u, y * u, eye || nose || gap || tooth ? HULL[0] : tone(BONE, clamp(li), x * u, y * u, 0.8));
  }
  for (const s of [1, -1]) f.disc(c + s * 6.2 * u, 136 * u, 2.1 * u, 1.9 * u, (nx, ny) => (nx * nx + ny * ny > 0.4 ? EYE : WHITE));
  // Rail lanterns.
  for (const s of [1, -1]) { f.rect(c + s * 41 * u - 2 * u, 115 * u, 4 * u, 6 * u, EYE); f.rect(c + s * 41 * u - 1 * u, 116.4 * u, 2 * u, 3 * u, WHITE); f.rect(c + s * 41 * u - 2.6 * u, 113.6 * u, 5.4 * u, 1.6 * u, HULL[1]); f.rect(c + s * 41 * u - 0.6 * u, 121 * u, 1.4 * u, 6 * u, HULL[1]); }
  // Moonlit rim on every upward or outward edge.
  const src = f.d.slice();
  for (let y = 1; y < H; y++) for (let x = 1; x < W - 1; x++) {
    const i = y * W + x;
    if (src[i] && y < 128 * u && !src[i - W] && noise(x * 0.4, y * 0.4) > 0.3) f.d[i] = SAIL[8];
  }
  return { f, u, c };
}

function setup(W: number, H: number) {
  const tall = H > W * 0.95; // phone
  const fb = new Fb(W, H), rnd = seeded(77);
  const hz = Math.round(H * (tall ? 0.4 : 0.575)), cx = W / 2;
  const deckY = Math.round(H * (tall ? 0.545 : 0.8));
  const S = Math.round(Math.min(tall ? W * 0.98 : H * 0.6, hz * 0.99));
  const mx = cx, my = hz - S * 0.6, mr = S * 0.375;

  // ---- sky: the eye of the storm, painted twice (calm and lightning-lit) ----
  const sky = new Fb(W, H), lit = new Fb(W, H);
  for (let y = 0; y < hz + 2; y++) for (let x = 0; x < W; x++) {
    const dx = x - mx, dy = (y - my) * 1.22, r = Math.hypot(dx, dy) / S, th = Math.atan2(dy, dx);
    const sw = th + 1.9 * Math.log(r + 0.16);
    const n = fbm(Math.cos(sw) * 2.6 * (0.7 + r) + 9 + r * 2.4, Math.sin(sw) * 2.6 * (0.7 + r) + 5, 5);
    const n2 = fbm(Math.cos(sw + 0.09) * 2.6 * (0.7 + r) + 9.1 + r * 2.4, Math.sin(sw + 0.09) * 2.6 * (0.7 + r) + 4.86, 5);
    const eye = clamp(1 - Math.abs(r - 0.44) * 2.1), ridge = clamp((n - n2) * 7, -0.35, 0.5);
    const base = 0.05 + clamp(1 - r / 1.55) * 0.26 + eye * 0.14 + (n - 0.5) * (0.5 + eye * 0.35) + ridge * (0.2 + eye * 0.55);
    const horizon = clamp(1 - (hz - y) / (H * 0.17)) ** 2 * 0.2;
    let t = clamp(base + horizon, 0, 0.86);
    if (r < 0.47 && n < 0.52) t = Math.max(t * 0.5, 0.26 - r * 0.1);
    sky.d[y * W + x] = tone(SKY, t, x, y, 0.95);
    lit.d[y * W + x] = tone(STORM, clamp(t * 1.15 + ridge * 0.4), x, y, 0.95);
  }
  for (let i = 0; i < W * 0.12; i++) { const x = rnd() * W, y = rnd() * hz * 0.7; if (sky.get(x | 0, y | 0) === SKY[1] || sky.get(x | 0, y | 0) === SKY[0]) sky.set(x, y, SKY[rnd() < 0.3 ? 9 : 6]); }
  // Moon: dithered halo, cratered face.
  for (const s of [sky, lit]) {
    for (let y = Math.max(0, my - mr * 1.9) | 0; y < Math.min(hz, my + mr * 1.9); y++) for (let x = Math.max(0, mx - mr * 1.9) | 0; x < Math.min(W, mx + mr * 1.9); x++) {
      const r = Math.hypot(x - mx, y - my) / mr;
      if (r > 1 && r < 1.9) { const k = (1.9 - r) / 0.9; if (k * k * 0.75 + bayer(x, y) * 0.3 > 0.22) { const i = y * W + x; s.d[i] = addPx(s.d[i], 22 * k, 62 * k, 48 * k); } }
      if (r <= 1) {
        const nx = (x - mx) / mr, ny = (y - my) / mr;
        let t = 0.93 - r * r * 0.12 - clamp((nx + ny) * 0.1) + (fbm(nx * 2.4 + 7, ny * 2.4 + 2, 4) - 0.5) * 0.62;
        for (const [ax, ay, ar] of [[-0.45, -0.36, 0.2], [0.42, -0.5, 0.13], [0.55, 0.12, 0.17], [-0.62, 0.2, 0.12], [-0.12, -0.72, 0.1], [0.1, 0.55, 0.2]]) {
          const q = Math.hypot(nx - ax, ny - ay) / ar;
          if (q < 1) t -= 0.13 - (nx - ax + ny - ay) / ar * 0.07; else if (q < 1.22 && nx - ax + ny - ay > 0) t += 0.08;
        }
        s.d[y * W + x] = tone(SKY, clamp(t, 0.62, 1), x, y, 0.8);
      }
    }
  }
  // Horizon: skull rock on the left, broken stacks and wrecks on the right.
  const far = new Fb(W, H), F1 = px("#06191d"), F2 = px("#0a282b"), F3 = px("#174944");
  const rock = (x0: number, w: number, h: number, seed: number, col: number, hi: number) => {
    for (let x = 0; x < w; x++) {
      const p = x / w, top = Math.pow(Math.sin(p * Math.PI), 0.55) * h * (0.6 + noise(p * 6 + seed, seed) * 0.6);
      for (let y = 0; y < top; y++) far.set(x0 + x, hz - y, y > top - 2 && x > w * 0.3 ? hi : noise(x * 0.3 + seed, y * 0.18) > 0.7 ? F2 : col);
    }
  };
  const k = S / 185;
  rock(W * 0.015, 86 * k, 26 * k, 4, F1, F3); rock(W * 0.8, 70 * k, 20 * k, 11, F1, F3); rock(W * 0.9, 26 * k, 56 * k, 21, F1, F3); rock(W * 0.735, 13 * k, 32 * k, 31, F1, F3); rock(W * 0.965, 30 * k, 74 * k, 5, F1, F3);
  if (!tall) {
    const sx = W * 0.115, sy = hz - 33 * k; // skull rock
    for (let y = -31; y < 34; y += 1 / k) for (let x = -27; x < 27; x += 1 / k) {
      const e = noise(x * 0.35 + 50, y * 0.35) * 0.22, cr = (x / 26) ** 2 + ((y + 4) / 26) ** 2 < 0.88 + e, jw = Math.abs(x) < 16 + e * 14 && y > 12;
      const eye = ((Math.abs(x) - 9.5) / 6.2) ** 2 + ((y - 1) / 6.8) ** 2 < 0.8 + e, nose = Math.abs(x) < (y - 8) * 0.5 && y > 9 && y < 15, mouth = y > 21 && Math.abs(x) < 11 && y > 23 + Math.abs(x) * 0.2 && ((x + 40) % 5 > 1.4 || y > 28);
      if ((cr || jw) && !nose) far.set(sx + x * k, sy + y * k, eye || mouth ? F1 : x - y * 0.4 > 13 + e * 30 || (y < -22 + e * 8 && x > -8) ? F3 : noise(x * 0.4, y * 0.22) > 0.62 ? F2 : px("#08201f"));
      if (eye && !nose && Math.abs(Math.abs(x) - 9.5) < 2 && Math.abs(y - 2) < 2) far.set(sx + x * k, sy + y * k, EYE);
    }
  }
  for (const [wx, l, a] of [[0.29, 30, -0.35], [0.7, 24, 0.3]] as const) { // drowned masts
    const x0 = W * wx, y1 = hz - l * k; far.line(x0, hz + 2, x0 + a * l * k, y1, F2, 2);
    far.line(x0 + a * l * k * 0.7 - 9 * k, hz - l * 0.62 * k, x0 + a * l * k * 0.7 + 9 * k, hz - l * 0.78 * k, F2);
    far.rope(x0 + a * l * k, y1, x0 + 14 * k, hz, 3, F2);
  }
  sky.blit(far, 0, 0); lit.blit(far, 0, 0);

  const ship = buildShip(S);
  const shipX = Math.round(cx - ship.f.w / 2), shipY = hz - Math.round(S * 0.985);

  // ---- foreground deck, rail, mast and lanterns ----
  const deck = new Fb(W, H), vy = deckY - (H - deckY) * 1.15 - 14;
  for (let y = deckY; y < H; y++) for (let x = 0; x < W; x++) {
    const z = y - vy, p = (x - cx) / z * (tall ? 13 : 5.4) + 100, id = Math.floor(p), fr = p - id;
    const joint = Math.abs(((1400 / z + noise(id, 4) * 9) % 3.2)) < 0.05;
    let li = 0.32 + (fbm(id * 7.7 + fr * 1.4, 700 / z + id, 3) - 0.5) * 0.42 + (noise(id * 3.1, 1) - 0.5) * 0.12 + clamp((y - deckY) / (H - deckY)) * 0.06;
    if (fr < 0.07 || joint) li = 0.04; else if (fr < 0.15) li += 0.11;
    const cxd = Math.abs(x - cx) / W;
    li -= cxd * 0.16;
    deck.d[y * W + x] = tone(WOOD, clamp(li), x, y, 0.8);
    if (fr > 0.45 && fr < 0.55 && joint) deck.set(x, y, IRON[3]);
  }
  const railH = Math.round((tall ? 25 : 30) * (tall ? 0.8 : 1));
  const rt = deckY - railH;
  for (let x = 0; x < W; x++) for (let y = 0; y < 7; y++) deck.set(x, rt + y, tone(WOOD, [0.92, 0.66, 0.5, 0.4, 0.3, 0.16, 0.05][y] + (noise(x * 0.09, y) - 0.5) * 0.2, x, y, 0.7));
  for (let x = 0; x < W; x++) for (let y = 0; y < 5; y++) deck.set(x, deckY - 4 + y, tone(WOOD, [0.6, 0.38, 0.24, 0.1, 0.02][y], x, y, 0.6));
  const gap = 12, prof = [3, 3, 2, 2, 3, 4, 4, 4, 3, 2, 2, 2, 3, 4, 4, 3, 2, 3];
  for (let x = ((cx % gap) | 0); x < W; x += gap) for (let y = 0; y < railH - 11; y++) {
    const w = prof[Math.floor((y / (railH - 11)) * prof.length)];
    for (let i = -w; i <= w; i++) deck.set(x + i, rt + 7 + y, tone(WOOD, clamp(0.44 - (i / w) * 0.3 * (x < cx ? -1 : 1) - 0.06), x + i, y, 0.6));
  }
  for (let x = -8; x < W; x += 34) deck.rope(x, rt + 7, x + 34, rt + 7, 5, px("#b08a54"), px("#6a4a28")); // swagged line
  for (let x = 6; x < W; x += 9) if (noise(x, 91) > 0.45) for (let j = 0; j < 3 + noise(x, 7) * 9; j++) deck.set(x + (j % 3 === 2 ? 1 : 0), rt + 6 + j, px(j % 2 ? "#1f6b52" : "#2f9270")); // weed

  const lights: [number, number, number][] = [];
  const lantern = (x: number, y: number, z: number) => {
    const g = (a: number, b: number, w: number, h: number, c: number) => deck.rect(Math.round(x + a * z), Math.round(y + b * z), Math.max(1, Math.round(w * z)), Math.max(1, Math.round(h * z)), c);
    g(-1, -15, 2, 3, IRON[3]); g(-3, -12, 6, 2, IRON[4]); g(-5, -10, 10, 2, IRON[2]); g(-5, -10, 10, 1, IRON[5]);
    g(-4, -8, 8, 9, px("#ffb648")); g(-3, -7, 6, 7, px("#ffd778")); g(-1.5, -5, 3, 5, px("#fffbe0"));
    for (const o of [-5, -1, 4]) g(o, -8, 1, 9, IRON[1]);
    g(-5, 1, 10, 2, IRON[3]); g(-3, 3, 6, 1, IRON[1]);
    lights.push([x, y - 3 * z, z]);
  };
  const post = (x: number, w: number, top: number) => {
    for (let y = top; y < deckY + 6; y++) for (let i = -w; i <= w; i++) deck.set(x + i, y, tone(WOOD, clamp(0.62 - Math.abs(i / w + (x < cx ? -0.35 : 0.35)) * 0.44 + (noise(i * 0.5 + x, y * 0.13) - 0.5) * 0.3), x + i, y, 0.7));
    deck.rect(x - w - 2, top - 2, w * 2 + 5, 4, WOOD[7]); deck.rect(x - w - 2, top + 1, w * 2 + 5, 2, WOOD[2]);
    for (const b of [0.35, 0.75]) { const y = Math.round(top + (deckY - top) * b); deck.rect(x - w - 1, y, w * 2 + 3, 3, IRON[2]); deck.rect(x - w - 1, y, w * 2 + 3, 1, IRON[4]); deck.set(x, y + 1, IRON[5]); }
  };
  const pw = tall ? 5 : 7, lz = tall ? 1.15 : 1.5;
  const px1 = Math.round(W * (tall ? 0.03 : 0.255)), px2 = Math.round(W * (tall ? 0.97 : 0.745));
  for (const p of [px1, px2]) { post(p, pw, rt - 12); lantern(p, rt - 16, lz); }
  // The foremast on the right (the WANTED poster is nailed to it), rigging on the left.
  const mw = tall ? 11 : 17, mxp = Math.round(W * (tall ? 0.79 : 0.875));
  if (!tall) {
    for (let y = 0; y < deckY + 14; y++) for (let i = -mw; i <= mw; i++) {
      const q = i / mw;
      deck.set(mxp + i, y, tone(WOOD, clamp(0.44 - q * 0.32 - q * q * 0.22 + (fbm(i * 0.32 + 9, y * 0.035, 3) - 0.5) * 0.5 - (Math.abs(q) > 0.93 ? 0.2 : 0) + clamp((y - H * 0.3) / H) * 0.22), mxp + i, y, 0.8));
    }
    for (const by of [0.1, 0.34, 0.7]) { const y = Math.round(H * by); for (let i = -mw - 2; i <= mw + 2; i++) for (let j = 0; j < 8; j++) deck.set(mxp + i, y + j + Math.round((i / mw) ** 2 * -2), IRON[clamp(Math.round(3.6 - (i / mw) * 1.6 - j * 0.5 + (j === 0 ? 1 : 0)), 0, 5)]); for (const i of [-10, 0, 10]) deck.rect(mxp + i, y + 3, 2, 2, IRON[5]); }
    for (let j = 0; j < 14; j++) for (let i = -mw - 5; i <= mw + 5; i++) deck.set(mxp + i, deckY + 2 + j + Math.round((1 - (i / (mw + 5)) ** 2) * 5), tone(ramp("#2a180e", "#6a4a28", "#b08a54", "#e2c083"), clamp(0.62 - (i / mw) * 0.3 - ((i + j * 2 + 60) % 5 < 2 ? 0.34 : 0)), i, j, 0.5)); // rope coil round the foot
    // Shrouds fanning down to the rail at far left and right.
    for (let q = 0; q < 6; q++) { deck.line(-6 + q * 11, rt + 2, W * 0.085 + q * 1.6 - 30, -4, px("#2c1c12"), 1); deck.line(-5 + q * 11, rt + 2, W * 0.085 + q * 1.6 - 29, -4, px("#7a5a34")); }
    for (let y = 14; y < rt - 4; y += 15) { const p = y / rt, a = (W * 0.085 - 30) * (1 - p) - 6 * p, b = a + 8 * (1 - p) + 55 * p; deck.rope(a, y, b, y, 1.4, px("#8d6a3e"), px("#4a321c")); }
    // Cannon, shot and barrels.
    const barrel = (x: number, y: number, r: number, h: number) => { for (let j = 0; j < h; j++) { const w = r * (0.8 + 0.2 * Math.sin((j / h) * Math.PI)); for (let i = -w; i <= w; i++) { const band = j / h; const iron = (band > 0.13 && band < 0.23) || (band > 0.77 && band < 0.87); deck.set(x + i, y - h + j, iron ? IRON[clamp(Math.round(3.4 - (i / w) * -1.4), 0, 5)] : tone(WOOD, clamp(0.44 + (i / w) * -0.3 * (x > cx ? 1 : -1) - (i / w) ** 2 * 0.14 - (Math.round(i + 60) % 5 === 0 ? 0.18 : 0)), x + i, y, 0.6)); } } deck.disc(x, y - h, r * 0.8, 3.4, (nx, ny) => (nx * nx + ny * ny > 0.7 ? WOOD[7] : WOOD[2])); };
    barrel(W - 22, H - 12, 15, 38); barrel(W - 54, H - 6, 13, 32);
  }
  // Moon and lantern light on the boards.
  for (const [x, y, z] of lights) { deck.glow(x, y, 62 * z, 120, 62, 14, 58 * z); deck.glow(x, deckY + 16, 70 * z, 70, 34, 6, 26 * z); }
  deck.glow(cx, deckY + 4, W * 0.24, 10, 52, 42, (H - deckY) * 0.8);

  // ---- moving parts ----
  const arms: Tentacle[] = tall ? [
    { x: W * 0.09, y: hz + 12, len: S * 0.86, r: S * 0.062, a: -1.72, curl: 0.028, side: 1, phase: 0 },
    { x: W * 0.92, y: hz + 12, len: S * 0.92, r: S * 0.066, a: -1.42, curl: 0.027, side: -1, phase: 2.1 },
  ] : [
    { x: cx - S * 0.9, y: hz + 14, len: S * 1.08, r: S * 0.074, a: -1.78, curl: 0.0215, side: 1, phase: 0 },
    { x: cx + S * 0.92, y: hz + 14, len: S * 1.16, r: S * 0.078, a: -1.36, curl: 0.0205, side: -1, phase: 2.1 },
    { x: cx - S * 1.32, y: hz + 8, len: S * 0.62, r: S * 0.045, a: -1.35, curl: 0.034, side: -1, phase: 4 },
    { x: cx + S * 0.6, y: hz + 8, len: S * 0.5, r: S * 0.036, a: -1.25, curl: 0.044, side: 1, phase: 5.2 },
    { x: cx - S * 0.6, y: hz + 8, len: S * 0.44, r: S * 0.034, a: -1.9, curl: 0.05, side: -1, phase: 1.2 },
  ];
  const drops = Array.from({ length: Math.round(W * H / 1500) }, () => [rnd() * W, rnd() * H, 0.7 + rnd() * 0.6] as const);
  const souls = Array.from({ length: tall ? 9 : 22 }, () => [rnd() * W, rnd(), 0.35 + rnd() * 0.6, rnd() * 9] as const);
  const bolt = (seed: number) => { const q = seeded(seed), out: [number, number, number, number][] = []; const go = (x: number, y: number, len: number, dir: number, d: number) => { for (let i = 0; i < len && y < hz - 6; i++) { const nx = x + (q() - 0.5) * 17 * k + dir * 5 * k, ny = y + (5 + q() * 9) * k; out.push([x, y, nx, ny]); x = nx; y = ny; if (d < 2 && q() < 0.17) go(x, y, 3 + q() * 5, q() < 0.5 ? -1 : 1, d + 1); } }; go(W * (seed % 2 ? 0.18 : 0.79), 0, 40, seed % 2 ? 0.2 : -0.2, 0); return out; };
  const bolts = [bolt(3), bolt(8), bolt(13)];
  const DEEP = px("#031418"), FOAM = px("#a8f0cf"), FOAM2 = px("#4fae93");
  const seaH = deckY - hz;

  const draw = (t: number) => {
    const cyc = t % 9.5, strike = cyc > 6 && cyc < 6.16 || cyc > 6.3 && cyc < 6.52, bn = Math.floor(t / 9.5) % 3;
    fb.d.set(strike ? lit.d : sky.d);
    if (strike) for (const [a, b, c, d] of bolts[bn]) { fb.line(a - 1, b, c - 1, d, STORM[5]); fb.line(a + 1, b, c + 1, d, STORM[5]); fb.line(a, b, c, d, STORM[8]); }
    // Arms behind, then the ship heaving on the swell, then the near arms.
    for (let i = 2; i < arms.length; i++) drawTentacle(fb, arms[i], t);
    const bob = Math.sin(t * 0.8) * 2.4 * k;
    fb.blit(ship.f, shipX + Math.round(Math.sin(t * 0.45) * 1.4), shipY + bob);
    const pulse = 0.75 + 0.25 * Math.sin(t * 2.1);
    for (const s of [1, -1]) {
      fb.glow(cx + s * 6.6 * ship.u, shipY + 135 * ship.u + bob, 13 * k, 20 * pulse, 170 * pulse, 120 * pulse);
      fb.glow(cx + s * 41 * ship.u, shipY + 118 * ship.u + bob, 17 * k, 10, 110 * pulse, 80 * pulse);
      fb.glow(cx + s * 26 * ship.u, shipY + 151 * ship.u + bob, 12 * k, 6, 90 * pulse, 62 * pulse);
    }
    drawTentacle(fb, arms[0], t); drawTentacle(fb, arms[1], t);
    // Sea: a real reflection of everything above, broken by the swell.
    for (let y = hz; y < Math.min(H, deckY); y++) {
      const d = (y - hz) / seaH, amp = 0.8 + d * 7, wave = Math.sin(y * 0.9 / (0.4 + d) + t * 2.2) * amp + Math.sin(y * 0.31 - t * 1.3) * amp * 0.6;
      const sy = Math.max(0, Math.round(hz - 1 - (y - hz) * (1.35 + d * 1.1) + Math.sin(y * 1.7 + t * 3) * d * 3)), row = y * W, src = sy * W, dk = 0.34 + d * 0.3;
      const glint = Math.sin(y * 2.3 + t * 1.7);
      for (let x = 0; x < W; x++) {
        const xx = clamp(Math.round(x + wave), 0, W - 1);
        let c = mixPx(fb.d[src + xx], DEEP, dk);
        const n = Math.sin(x * (0.16 - d * 0.09) + y * 1.9 + t * 1.6) + Math.sin(x * 0.047 - t * 0.9 + y * 0.7);
        if (n > 1.5 && glint > -0.2) c = mixPx(c, FOAM2, 0.4 + 0.3 * d);
        fb.d[row + x] = c;
      }
    }
    // The maelstrom she sails out of: foam running round nested rings.
    for (let i = 0; i < 7; i++) {
      const R = S * (0.3 + i * 0.125), ry = R * 0.15, cyy = hz + S * 0.045 + i * 1.6, n = Math.ceil(R * 3.6), sp = t * (0.9 - i * 0.07) + i * 1.3;
      for (let j = 0; j < n; j++) {
        const a = (j / n) * Math.PI * 2, q = Math.sin(a * 3 + sp * 2.2 + i) + noise(a * 5 + i * 3, sp * 0.4) * 1.5;
        if (q < 0.95) continue;
        const x = cx + Math.cos(a + sp * 0.2) * R, y = cyy + Math.sin(a + sp * 0.2) * ry;
        if (y > hz && y < deckY) fb.set(x, y, q > 1.9 ? FOAM : FOAM2);
        if (q > 1.5 && y + 1 < deckY) fb.set(x + 1, y + 1, FOAM2);
      }
    }
    // Bow wave and foam collars.
    for (let i = -22; i <= 22; i++) { const x = cx + i * 1.25 * k, h = Math.max(0, 4.5 - Math.abs(Math.abs(i) - 9) * 0.4 + Math.sin(i * 1.7 + t * 6) * 1.6) * k; for (let j = 0; j < h; j++) fb.set(x, hz + 3 - j, j > h - 2 ? WHITE : FOAM); }
    for (const a of arms) for (let i = -a.r * 1.7; i < a.r * 1.7; i++) if (Math.sin(i * 0.9 + t * 4) > -0.3) { fb.set(a.x + i, Math.min(a.y, deckY - 1) - 2 + Math.sin(i * 0.5 + t * 3), FOAM); fb.set(a.x + i * 1.15, Math.min(a.y, deckY - 1), FOAM2); }
    // Lost souls rising off the water.
    for (const [sx, o, sp, ph] of souls) {
      const p = (o + t * 0.05 * sp) % 1, y = hz + seaH * 0.7 - p * (hz * 0.8), x = sx + Math.sin(t * sp + ph) * 7;
      if (p > 0.93) continue;
      fb.set(x, y, WHITE); fb.set(x, y + 1, EYE); fb.set(x + (Math.sin(t * 2 + ph) > 0 ? 1 : 0), y + 2, FOAM2); fb.set(x - (Math.sin(t * 2 + ph) > 0 ? 1 : 0), y + 3, px("#1c6a5c"));
      fb.glow(x, y, 5, 4, 60, 44);
    }
    for (const [dx, dy, sp] of drops) { // rain
      const y = (dy + t * 330 * sp) % (H + 12) - 12, x = (dx - t * 74 * sp - y * 0.05 + W * 60) % W, L = Math.round(6 * sp);
      for (let j = 0; j < L; j++) { const i = ((y + j) | 0) * W + ((x - j * 0.23) | 0); if (y + j >= 0 && y + j < H && fb.d[i]) fb.d[i] = addPx(fb.d[i], 26, 48, 44); }
    }
    fb.blit(deck, 0, 0);
    const fl = 0.8 + 0.2 * Math.sin(t * 9) * Math.sin(t * 5.3);
    for (const [x, y, z] of lights) { fb.glow(x, y, 26 * z, 105 * fl, 60 * fl, 14 * fl); }
    for (let i = 0; i < 14; i++) { const p = (i * 0.37 + t * 1.9) % 1; if (p < 0.4) { const x = (i * 97.3 + Math.floor(t * 1.9 + i * 0.37) * 53.7) % W, y = deckY + 4 + ((i * 61.7) % (H - deckY - 6)); fb.set(x - p * 6, y, px("#5fae97")); fb.set(x + p * 6, y, px("#5fae97")); } } // splashes
  };
  return { fb, draw };
}

export default function HarborScene() {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => (ref.current ? runScene(ref.current, 14, setup, (w) => (w > 1500 ? 3 : 2)) : undefined), []);
  return <canvas ref={ref} className="ab-scene" aria-hidden="true" />;
}
