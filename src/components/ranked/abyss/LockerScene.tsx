"use client";
import { useEffect, useRef } from "react";
import { addPx, bayer, clamp, drawTentacle, Fb, fbm, noise, px, ramp, runScene, seeded, tone, type Tentacle } from "./engine";

/*
 * The bottom of the Locker: a drowned treasure hoard, a wreck's ribs, and something enormous awake in the
 * dark behind it. The pass's final captain (a DOM sprite, still veiled) stands on the hoard in front of the eye.
 */
const SEA = ramp("#01060a", "#020d12", "#04171c", "#062329", "#0a3337", "#0f4746", "#186059", "#2a8270", "#4fae90", "#8fdcb2");
const LID = ramp("#020a0c", "#06181a", "#0b2829", "#123c39", "#1c544c", "#2d7161", "#48937a", "#76bb95", "#b4e6b8");
const IRIS = ramp("#3a0f05", "#6b1f06", "#a63c08", "#d9680c", "#f59a1b", "#ffc944", "#ffe98a", "#fffbd6");
const GOLD = ramp("#1c0d04", "#3f1f07", "#70400c", "#a86a14", "#d99a25", "#f6c84a", "#ffe98c", "#fffce0");
const TIMBER = ramp("#020707", "#07100f", "#0e1d1a", "#182f29", "#26463b", "#3c6552", "#5f8d70");
const BONE = ramp("#0c1f1c", "#29463b", "#5c8168", "#96bb94", "#cfe9bd", "#f7ffe2");

function setup(W: number, H: number) {
  const tall = W < H * 1.45, fb = new Fb(W, H), bg = new Fb(W, H), fg = new Fb(W, H), rnd = seeded(409);
  const ex = Math.round(W * (tall ? 0.5 : 0.715)), R = Math.min(tall ? W * 0.4 : W * 0.2, H * 0.56), ey = Math.round(H * (tall ? 0.38 : 0.4)), ry = R * 0.6;
  const floor = (x: number) => H - (tall ? 12 : 20) - noise(x * 0.03, 5) * 13 - noise(x * 0.11, 9) * 4;

  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const ray = Math.pow(clamp(noise((x + y * 0.42) * 0.05, 3) * 1.25 - 0.32), 1.4) * clamp(1 - y / (H * 0.85));
    const d = Math.hypot((x - ex) / (R * 2.3), (y - ey) / (ry * 2.8));
    let t = 0.26 * (1 - y / H) + 0.08 + ray * 0.42 + (fbm(x * 0.022, y * 0.03, 4) - 0.5) * 0.26 + clamp(1 - d) * 0.2;
    if (!tall) t -= clamp(1 - x / (W * 0.5)) * 0.1;
    bg.d[y * W + x] = tone(SEA, clamp(t), x, y, 0.95);
  }
  // Drowned city of wrecks on the skyline.
  for (let x = 0; x < W; x++) { const h = Math.pow(fbm(x * 0.028 + 60, 2, 4), 2) * H * 0.72; for (let y = H - h; y < H; y++) if (noise(x * 0.4, y * 0.3) > 0.12) bg.set(x, y, y < H - h + 1.5 ? SEA[4] : SEA[2]); }

  // The beast: wrinkled lids round the socket.
  const lid = new Fb(W, H);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const nx = (x - ex) / R, ny = (y - ey) / ry, open = 1 - Math.pow(Math.abs(nx), 2.1), r = Math.hypot(nx * 0.8, ny * 0.72);
    if (Math.abs(nx) < 1 && ny > -0.8 * open && ny < 0.74 * open) continue;
    const edge = Math.abs(nx) < 1 ? (ny < 0 ? -ny - 0.8 * open : ny - 0.74 * open) : (Math.abs(nx) - 1) * 1.4 + Math.abs(ny);
    const fade = clamp((1.72 - r) * 1.5) * (0.75 + fbm(x * 0.05, y * 0.05, 3) * 0.5);
    if (fade + bayer(x, y) * 0.8 < 0.5) continue;
    const wr = Math.sin(edge * 19 + fbm(x * 0.03, y * 0.06, 3) * 7) * 0.17, warts = noise(x * 0.24, y * 0.24) > 0.74 ? 0.14 : 0;
    let li = 0.4 - edge * 0.26 + wr + warts - ny * 0.1 + (noise(x * 0.5, y * 0.5) - 0.5) * 0.12;
    if (edge < 0.07) li = 0.14; else if (edge < 0.15) li += 0.3;
    lid.d[y * W + x] = tone(LID, clamp(li), x, y, 0.85);
  }

  // Wreck ribs and a leaning mast.
  const rib = (x0: number, y0: number, h: number, lean: number, w: number) => {
    for (let i = 0; i < h; i++) { const s = i / h, x = x0 + Math.sin(s * 1.75) * lean, ww = w * (1 - s * 0.55); for (let k = -ww; k <= ww; k++) if (noise(k * 0.4 + x0, i * 0.12) > 0.12 || s < 0.7) fg.set(x + k, y0 - i, tone(TIMBER, clamp(0.5 - (k / ww) * 0.32 * Math.sign(lean) + (noise(x0 + k, i * 0.2) - 0.5) * 0.4 - (1 - s) * 0.12), x + k, i, 0.8)); }
  };
  if (!tall) for (const [a, h, l, w] of [[0.965, 0.92, -26, 5], [0.915, 0.62, -20, 4], [1.0, 0.99, -34, 6]] as const) rib(W * a, H, H * h, l, w);
  else for (const [a, h, l, w] of [[0.02, 0.8, 14, 4], [0.98, 0.86, -15, 4]] as const) rib(W * a, H, H * h, l, w);

  // Sand, then the hoard piled up under the captain.
  for (let x = 0; x < W; x++) for (let y = floor(x); y < H; y++) fg.set(x, y, tone(TIMBER, clamp(0.4 - (y - floor(x)) / 40 + (noise(x * 0.3, y * 0.5) - 0.5) * 0.4), x, y | 0, 0.9));
  const hw = tall ? W * 0.47 : W * 0.235, top = H * (tall ? 0.7 : 0.7);
  const pile = (x: number) => { const p = (x - ex) / hw; return p * p > 1 ? H + 9 : top + (H - top) * Math.pow(Math.abs(p), 1.7) + (noise(x * 0.12, 77) - 0.5) * 9 * Math.min(1, Math.abs(p) * 3); };
  for (let x = Math.max(0, ex - hw) | 0; x < Math.min(W, ex + hw); x++) for (let y = pile(x); y < H; y++) fg.set(x, y, tone(GOLD, clamp(0.4 - (y - pile(x)) / H * 0.9 + (noise(x * 0.34, y * 0.5) - 0.5) * 0.6 - ((x - ex) / hw) * 0.1), x, y | 0, 0.9));
  for (let i = 0; i < hw * 5; i++) { // coins
    const x = ex + (rnd() * 2 - 1) * hw * 0.97, y0 = pile(x), y = y0 + rnd() * rnd() * (H - y0) + 1, r = 1.6 + rnd() * 1.7, li = 0.72 - ((y - top) / (H - top)) * 0.4 + rnd() * 0.25;
    fg.disc(x, y, r, r * (0.42 + rnd() * 0.4), (nx, ny) => { const e = nx * nx + ny * ny; return GOLD[clamp(Math.round((li + (e > 0.55 ? (ny < 0 ? 0.24 : -0.3) : 0)) * 7), 0, 7)]; });
  }
  const gem = (x: number, y: number, r: number, c: string[]) => { const g = ramp(...c); fg.disc(x, y, r, r * 0.9, (nx, ny) => (Math.abs(nx) + Math.abs(ny) > 1.15 ? null : g[ny < -0.15 ? (nx < 0.1 ? 3 : 2) : nx < -0.2 ? 2 : nx < 0.35 ? 1 : 0])); };
  gem(ex - hw * 0.46, pile(ex - hw * 0.46) + 4, 4, ["#4b0718", "#a3122f", "#ee3f58", "#ffc0c8"]); gem(ex + hw * 0.36, pile(ex + hw * 0.36) + 6, 4, ["#06263f", "#0d5c96", "#33a9e8", "#d2f4ff"]); gem(ex + hw * 0.62, pile(ex + hw * 0.62) + 3, 3, ["#04331f", "#0a8050", "#35d58a", "#d4ffe4"]); gem(ex - hw * 0.72, pile(ex - hw * 0.72) + 3, 3, ["#270a45", "#662aa8", "#ab66ee", "#eed9ff"]);
  // Goblet, crown, half-buried chest and skull.
  { const x = Math.round(ex - hw * 0.3), y = Math.round(pile(ex - hw * 0.3)); for (let j = -13; j < 2; j++) { const w = j < -5 ? 4.4 - (j + 13) * 0.24 : j < -1 ? 1 : 3.6; for (let i = -w; i <= w; i++) fg.set(x + i, y + j, GOLD[clamp(Math.round(5 - (i / w) * 2.4 + (j === -13 ? 1 : 0)), 0, 7)]); } }
  { const x = Math.round(ex + hw * 0.5), y = Math.round(pile(ex + hw * 0.5)) - 1; for (let i = -8; i <= 8; i++) { const h = 4 + Math.max(0, 5 - Math.abs(((i + 40) % 8) - 4) * 2.4); for (let j = 0; j < h; j++) fg.set(x + i, y - j, GOLD[clamp(Math.round(5.4 - i * 0.24 - (j < 1 ? 2 : 0)), 0, 7)]); } gem(x, y - 3, 2, ["#4b0718", "#a3122f", "#ee3f58", "#ffc0c8"]); }
  const chest = (x: number, y: number, z: number) => { for (let j = -20 * z; j < 14 * z; j++) for (let i = -19 * z; i <= 19 * z; i++) { const lidP = j < -4 * z, arch = lidP ? Math.sqrt(1 - (i / (20 * z)) ** 2) * 16 * z : 99; if (lidP && -j - 4 * z > arch) continue; const band = Math.abs(Math.abs(i) - 12 * z) < 2 * z || Math.abs(j + 4 * z) < 1.6 * z || Math.abs(i) > 17.4 * z; fg.set(x + i, y + j, band ? GOLD[clamp(Math.round(3.6 - i / (19 * z) * 1.6 + (j < -10 * z ? 1 : 0)), 0, 7)] : tone(ramp("#120806", "#2a130b", "#4d2412", "#7a3e1c", "#a65f2c"), clamp(0.56 - i / (40 * z) - ((j + 60) % (6 * z) < 1.2 ? 0.36 : 0)), i, j, 0.6)); } fg.rect(x - 3 * z, y - 7 * z, 6 * z, 8 * z, GOLD[6]); fg.rect(x - 1 * z, y - 5 * z, 2 * z, 4 * z, GOLD[0]); };
  chest(ex + hw * 0.86, H - 12, tall ? 0.62 : 0.95);
  const skull = (x: number, y: number, z: number) => { for (let j = -9 * z; j < 7 * z; j++) for (let i = -9 * z; i <= 9 * z; i++) { const X = i / z, Y = j / z, cr = (X / 8) ** 2 + ((Y + 2) / 7) ** 2 < 1, jw = Math.abs(X) < 4.5 && Y > 2 && Y < 6.5; if (!cr && !jw) continue; const eye = ((Math.abs(X) - 3.3) / 2.1) ** 2 + ((Y + 1) / 2.2) ** 2 < 1, tooth = Y > 4 && Math.abs((Math.abs(X) % 2) - 1) < 0.3; fg.set(x + i, y + j, eye || tooth || (Math.abs(X) < 1 && Y > 1.4 && Y < 3) ? BONE[0] : BONE[clamp(Math.round(4 - X * 0.2 - Y * 0.24), 0, 5)]); } };
  skull(ex - hw * 0.98, H - 13, tall ? 0.8 : 1.15);
  // A great anchor sunk in the sand and weed swaying off everything.
  if (!tall) { const ax = W * 0.47, ay = H - 6; for (let j = 0; j < H * 0.5; j++) for (let i = -2; i <= 2; i++) fg.set(ax + i + j * 0.24, ay - j, BONE[i < 0 ? 2 : i === 0 ? 1 : 0]); for (let a = 0.2; a < 2.94; a += 0.01) for (let r = 24; r < 29; r++) fg.set(ax + Math.cos(a) * r + 2, ay - 14 + Math.sin(a) * r * 0.66, BONE[r > 27 ? 2 : r > 25 ? 1 : 0]); fg.line(ax + H * 0.095 - 13, ay - H * 0.42 + 3, ax + H * 0.095 + 15, ay - H * 0.42 - 3, BONE[2], 3); }

  const weeds = Array.from({ length: tall ? 9 : 24 }, () => { let x = rnd() * W; if (Math.abs(x - ex) < hw * 0.8) x = ex + (x < ex ? -1 : 1) * hw * (0.95 + rnd() * 0.3); return [x, 24 + rnd() * H * 0.26, rnd() * 9, rnd() < 0.5 ? 1 : 0] as const; });
  const bubbles = Array.from({ length: tall ? 14 : 34 }, () => [rnd() * W, rnd(), 0.5 + rnd(), rnd() * 9, rnd() < 0.25 ? 2 : rnd() < 0.5 ? 1 : 0] as const);
  const jelly = tall ? [] : [[W * 0.42, H * 0.3, 11, 0], [W * 0.93, H * 0.24, 8, 2.6], [W * 0.53, H * 0.12, 6, 4.4]] as const;
  const arms: Tentacle[] = tall ? [] : [{ x: ex - R * 1.36, y: H + 4, len: H * 0.98, r: H * 0.068, a: -1.8, curl: 0.03, side: 1, phase: 0.4 }, { x: ex + R * 1.1, y: H + 4, len: H * 0.72, r: H * 0.052, a: -1.3, curl: 0.042, side: -1, phase: 2.7 }];
  const sparkle = Array.from({ length: 16 }, () => { const x = ex + (rnd() * 2 - 1) * hw * 0.8; return [x, pile(x) + rnd() * 12, rnd() * 6] as const; });

  const draw = (t: number) => {
    fb.d.set(bg.d);
    // The eye itself: iris, slit pupil and the light it throws; it blinks and it follows.
    const bl = t % 7.4, shut = bl > 6.9 ? 1 - Math.abs(bl - 7.15) / 0.25 : 0, open = 1 - clamp(shut) * 0.97;
    const lx = Math.sin(t * 0.37) * R * 0.09 + Math.sin(t * 0.9) * R * 0.02, ly = Math.sin(t * 0.29) * ry * 0.05, slit = 0.105 + 0.03 * Math.sin(t * 0.8);
    for (let y = Math.max(0, ey - ry) | 0; y < Math.min(H, ey + ry); y++) for (let x = Math.max(0, ex - R) | 0; x < Math.min(W, ex + R); x++) {
      const nx = (x - ex) / R, ny = (y - ey) / ry, o = 1 - Math.pow(Math.abs(nx), 2.1);
      if (ny < -0.86 * o || ny > 0.8 * o) continue;
      if (ny < -0.8 * o * open || ny > 0.74 * o * open) { fb.d[y * W + x] = tone(LID, clamp(0.46 - Math.abs(ny) * 0.2 + Math.sin(ny * 26) * 0.12), x, y, 0.8); continue; }
      const px0 = (x - ex - lx) / (R * 0.52), py = (y - ey - ly) / (R * 0.52), r = Math.hypot(px0, py), a = Math.atan2(py, px0);
      let c: number;
      if (r < 1) {
        const fib = noise(a * 13 + 40, r * 3) * 0.32 + noise(a * 31 + 9, r * 6) * 0.14;
        c = tone(IRIS, clamp(0.86 - Math.abs(r - 0.42) * 0.9 + fib - 0.3 - (r > 0.88 ? 0.5 : 0) - clamp(-ny - 0.3) * 0.5), x, y, 0.85);
        if (Math.abs(px0) < slit * 1.9 * Math.sqrt(Math.max(0, 1 - (py / 0.84) ** 2)) * 1.0) c = px("#020507");
        if (Math.hypot(px0 + 0.34, py + 0.36) < 0.12 || Math.hypot(px0 + 0.16, py + 0.52) < 0.05) c = IRIS[7];
      } else c = tone(ramp("#1a1508", "#4a4419", "#8d8a3e", "#c9c878"), clamp(0.72 - Math.abs(nx) * 0.7 - clamp(-ny - 0.1) * 0.7 - (noise(a * 9, r * 6) > 0.72 ? 0.3 : 0)), x, y, 0.9);
      fb.d[y * W + x] = c;
    }
    fb.blit(lid, 0, 0);
    fb.glow(ex, ey, R * 1.35, 74 * open, 34 * open, 4, ry * 1.9);
    for (const a of arms) drawTentacle(fb, a, t);
    for (const [jx, jy, r, ph] of jelly) {
      const pu = Math.sin(t * 1.6 + ph), x = jx + Math.sin(t * 0.3 + ph) * 9, y = jy + Math.sin(t * 0.5 + ph) * 8 - pu * 2, rr = r * (1 + pu * 0.09);
      fb.glow(x, y, r * 3, 10, 60, 62);
      fb.disc(x, y, rr, r * 0.8, (nx, ny) => (ny > 0.25 ? null : ny < -0.62 ? SEA[9] : nx * nx + ny * ny > 0.7 ? SEA[8] : (nx * 5 | 0) % 2 ? SEA[7] : px("#36a58f")));
      for (let k = -3; k <= 3; k++) for (let j = 0; j < r * (1.5 + (k & 1) * 0.6); j++) fb.set(x + k * r * 0.26 + Math.sin(j * 0.4 - t * 3 + k) * (1 + j * 0.05), y + r * 0.2 + j, j % 3 === 0 ? SEA[9] : SEA[7]);
    }
    fb.blit(fg, 0, 0);
    for (const [x, h, ph, kind] of weeds) { let xx = x; const y0 = floor(x) + 3; for (let j = 0; j < h; j++) { xx = x + Math.sin(j * 0.1 + t * 1.1 + ph) * j * 0.14; const c = kind ? [px("#0c3b2c"), px("#1c6a4a"), px("#3f9f69")] : [px("#0b2c30"), px("#145056"), px("#2c8582")]; fb.set(xx, y0 - j, c[1]); fb.set(xx + 1, y0 - j, c[0]); if (j % 5 < 2) fb.set(xx + (j % 10 < 5 ? -1 : 2), y0 - j, c[2]); } }
    for (const [x, y, ph] of sparkle) { const s = Math.sin(t * 2.2 + ph * 3); if (s > 0.86) { fb.set(x, y, GOLD[7]); fb.set(x - 1, y, GOLD[6]); fb.set(x + 1, y, GOLD[6]); fb.set(x, y - 1, GOLD[6]); fb.set(x, y + 1, GOLD[6]); if (s > 0.96) { fb.set(x - 2, y, GOLD[5]); fb.set(x + 2, y, GOLD[5]); fb.set(x, y - 2, GOLD[5]); fb.set(x, y + 2, GOLD[5]); } } }
    for (const [bx, o, sp, ph, r] of bubbles) {
      const p = (o + t * 0.06 * sp) % 1, y = H - p * (H + 10), x = bx + Math.sin(t * 1.4 + ph) * 3;
      if (r === 0) { const i = (y | 0) * W + (x | 0); if (y > 0 && y < H && x > 0 && x < W) fb.d[i] = addPx(fb.d[i], 40, 90, 80); }
      else { for (let a = 0; a < 6.28; a += 0.8 / r) fb.set(x + Math.cos(a) * (r + 0.6), y + Math.sin(a) * (r + 0.6), SEA[8]); fb.set(x - 1, y - 1, px("#eafff2")); }
    }
  };
  return { fb, draw };
}

export default function LockerScene() {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => (ref.current ? runScene(ref.current, 12, setup, () => 2) : undefined), []);
  return <canvas ref={ref} className="ab-scene" aria-hidden="true" />;
}
