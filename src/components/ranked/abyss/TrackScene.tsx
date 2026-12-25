"use client";
import { useEffect, useRef } from "react";
import { bayer, clamp, drawTentacle, Fb, fbm, noise, px, ramp, seeded, tone } from "./engine";

/*
 * The reward track's backdrop: one long painting that dives from the moonlit surface at tier 1 down to the
 * gates of the Locker at tier 30. Painted once, then left alone, so scrolling stays smooth.
 */
const SEA = ramp("#010406", "#02090d", "#041218", "#062027", "#093239", "#0e4a4c", "#17665f", "#2b8876", "#54b495", "#9ae2b8", "#e2fbdc");
const ROCK = ramp("#010304", "#040c0e", "#091819", "#102725", "#1a3b35", "#2b584a", "#4c8168");
const LAVA = ramp("#200802", "#5a1604", "#b03806", "#f27a16", "#ffc24a", "#fff3b8");
const GOLD = ramp("#1c0d04", "#3f1f07", "#70400c", "#a86a14", "#d99a25", "#f6c84a", "#ffe98c");
const BONE = ramp("#0c1f1c", "#29463b", "#5c8168", "#96bb94", "#cfe9bd");

function paint(W: number, H: number) {
  const f = new Fb(W, H), rnd = seeded(30), surf = (x: number) => H * 0.12 + Math.sin(x * 0.05) * 3 + Math.sin(x * 0.13) * 2 - x * 0.05;
  for (let x = 0; x < W; x++) for (let y = 0; y < H; y++) {
    const p = x / W, s = surf(x), depth = clamp(p * 1.05 + (y / H - 0.4) * 0.16);
    if (y < s) { f.d[y * W + x] = tone(SEA, clamp(0.16 + (y / H) * 1.6 + clamp(1 - Math.hypot(x - 60, y - 6) / 70) * 0.5), x, y, 0.95); continue; }
    const ray = Math.pow(clamp(noise((x + y * 0.55) * 0.045, 2) * 1.3 - 0.35), 1.3) * clamp(1 - p * 1.7) * clamp(1 - y / H * 0.8);
    let t = 0.58 * Math.pow(1 - depth, 1.75) + 0.045 + ray * 0.36 + (fbm(x * 0.017, y * 0.026, 4) - 0.5) * (0.26 - p * 0.1);
    if (y - s < 2) t = 0.95; else if (y - s < 5) t += 0.2;
    f.d[y * W + x] = tone(SEA, clamp(t), x, y, 0.95);
  }
  // Ridges either side of the route, taller and blacker the deeper we go.
  for (let x = 0; x < W; x++) { const p = x / W, h = (0.1 + 0.5 * Math.pow(fbm(x * 0.012, 3, 5), 1.6) + p * 0.1) * H; for (let y = H - h; y < H; y++) { const e = y - (H - h); f.set(x, y, tone(ROCK, clamp((e < 2 ? 0.7 : 0.4 - e / 90) * (1 - p * 0.45) + (noise(x * 0.25, y * 0.3) - 0.5) * 0.4), x, y | 0, 0.9)); } }
  for (let x = Math.floor(W * 0.36); x < W; x++) { const p = x / W, h = Math.max(0, (p - 0.36) * 1.1 * Math.pow(fbm(x * 0.03 + 90, 7, 5), 1.5)) * H; for (let y = 0; y < h; y++) f.set(x, y, tone(ROCK, clamp((h - y < 2 ? 0.5 : 0.24) + (noise(x * 0.3, y * 0.18) - 0.5) * 0.4), x, y, 0.9)); }
  const mid = Math.round(H * 0.44), at = (tier: number) => ((tier - 0.5) / 30) * W;
  // Reef and kelp (1-8)
  for (let i = 0; i < 170; i++) { const x = rnd() * W * 0.34, h = 14 + rnd() * H * 0.5, ph = rnd() * 9, c = [["#0c3b2c", "#1c6a4a", "#4fb277"], ["#0b2c30", "#145056", "#2c8582"]][i % 2].map(px); for (let j = 0; j < h; j++) { const xx = x + Math.sin(j * 0.09 + ph) * (2 + j * 0.05); f.set(xx, H - j, c[1]); f.set(xx + 1, H - j, c[0]); if (j % 5 < 2) { f.set(xx + (j % 10 < 5 ? -1 : 2), H - j, c[2]); f.set(xx + (j % 10 < 5 ? -2 : 3), H - j + 1, c[1]); } } }
  for (const [tx, ty, n, d] of [[2.2, 0.36, 15, 1], [4.8, 0.5, 11, 1], [7.4, 0.32, 13, -1], [11.6, 0.42, 9, 1]] as const) for (let i = 0; i < n; i++) { const x = at(tx) + (rnd() - 0.5) * 70, y = H * ty + (rnd() - 0.5) * 34; for (let k = 0; k < 6; k++) { const w = [1, 2, 2, 1, 0, 1][k]; for (let j = -w; j <= w; j++) f.set(x + k * -d, y + j, SEA[j < 0 ? 9 : 7]); } f.set(x - 1 * d, y, SEA[0]); }
  // A drowned galleon (10-13)
  { const x0 = at(10.2), y0 = H * 0.93, L = at(13.4) - x0; for (let x = 0; x < L; x++) for (let y = 0; y < 58; y++) { const p = x / L, top = 58 - 34 - Math.pow(Math.abs(p - 0.45) * 2, 2.4) * 22, bot = 58 - Math.pow(Math.abs(p - 0.5) * 2, 3) * 24; if (y < top || y > bot) continue; const rib = x % 13 < 3, hole = noise(x * 0.06 + 5, y * 0.09) > 0.62; if (hole && !rib) continue; f.set(x0 + x + y * 0.3, y0 - 52 + y - p * 10, tone(ROCK, clamp((rib ? 0.86 : 0.58) - y / 130 + (y % 6 < 1 ? -0.3 : 0) + (noise(x * 0.3, y) - 0.5) * 0.2), x, y, 0.7)); } for (const [m, h, l] of [[0.25, 82, 14], [0.56, 100, 22]]) { f.line(x0 + L * m, y0 - 32, x0 + L * m + l, y0 - 32 - h, ROCK[5], 3); f.line(x0 + L * m + l * 0.6 - 24, y0 - 32 - h * 0.62, x0 + L * m + l * 0.6 + 24, y0 - 32 - h * 0.7, ROCK[5], 2); f.rope(x0 + L * m + l, y0 - 32 - h, x0 + L * 0.9, y0 - 40, 12, ROCK[4]); for (let i = -20; i < 18; i++) for (let j = 0; j < 22 + noise(i * 0.4, m * 9) * 16; j++) if (noise(i * 0.3, j * 0.2 + m) > 0.26) f.set(x0 + L * m + l * 0.6 + i - j * 0.1, y0 - 31 - h * 0.65 + j, SEA[clamp(6 - (j >> 3), 3, 6)]); } }
  // Leviathan bones (15-18)
  { const x0 = at(15), y0 = mid + 14; for (let i = 0; i < 250; i++) { const x = x0 + i, y = y0 + Math.sin(i * 0.02) * 12; f.disc(x, y, 2.4, i % 8 < 5 ? 4 : 2.4, (nx, ny) => BONE[ny < -0.2 ? 3 : 2]); if (i % 17 === 0 && i > 34 && i < 220) { const len = 46 * Math.sin((i - 20) / 215 * Math.PI) + 10; for (let j = 0; j < len; j++) { const a = j / len; f.rect(x - a * a * 16 + 8, y + j, 2.6 - a * 1.6, 1, BONE[a < 0.7 ? 3 : 2]); f.rect(x - a * a * 12 + 6, y - j * 0.55, 2.2 - a, 1, BONE[1]); } } } }
  // Anglers' lamps in the dark (19-25)
  for (const [t, y, r] of [[19.5, 0.3, 11], [21.6, 0.47, 15], [24.2, 0.36, 12]] as const) { const x = at(t), yy = H * y; f.glow(x + r * 1.7, yy - r * 1.5, r * 3.4, 90, 190, 150); f.disc(x, yy, r * 1.25, r, (nx, ny) => (nx > 0.2 && ny > -0.05 && ny < 0.5 ? (Math.abs((nx * 9) % 1) < 0.4 && ny < 0.24 ? BONE[4] : px("#010304")) : ROCK[clamp(Math.round(2.8 - ny * 2 + nx), 0, 5)])); for (let i = 0; i < r; i++) for (let j = -i * 0.5; j < i * 0.5; j++) f.set(x - r * 1.05 - i * 0.7, yy + j, ROCK[2]); for (let i = 0; i < 20; i++) f.set(x + r * 0.2 + (i / 20) * r * 1.5, yy - r - Math.sin((i / 20) * 2.6) * r * 0.7, ROCK[4]); f.disc(x + r * 1.7, yy - r * 1.42, 2.4, 2.4, () => px("#f4fff6")); f.disc(x + r * 0.42, yy - r * 0.4, 2, 2, () => px("#ffe98a")); }
  // Vents (24-29)
  for (let i = 0; i < 15; i++) { const x = at(23.6 + i * 0.4), h = 12 + rnd() * 34; for (let y = 0; y < h; y++) { const w = 3 + (h - y) * 0.26 + noise(y * 0.3, i) * 4; for (let k = -w; k <= w; k++) f.set(x + k, H - y, noise(k * 0.3 + i * 9, y * 0.24) > 0.66 || y > h - 3 ? LAVA[clamp(Math.round(3 + (y > h - 3 ? 1 : 0) - Math.abs(k) / w * 2), 0, 5)] : ROCK[Math.abs(k) > w - 1.4 ? 3 : 1]); } f.glow(x, H - h, 34, 120, 44, 6); for (let k = 0; k < 16; k++) f.set(x + (rnd() - 0.5) * 22, H - h - rnd() * 70, LAVA[2 + ((rnd() * 3) | 0)]); }
  // Great chains, and the Locker gate at the end.
  const chain = (x0: number, y0: number, x1: number, y1: number, sag: number, z: number) => { const n = Math.hypot(x1 - x0, y1 - y0) / (5 * z); for (let i = 0; i < n; i++) { const p = i / n, x = x0 + (x1 - x0) * p, y = y0 + (y1 - y0) * p + Math.sin(p * Math.PI) * sag; if (i % 2) f.disc(x, y, 4.4 * z, 2.7 * z, (nx, ny) => (nx * nx + ny * ny < 0.3 ? null : ROCK[ny < 0 ? 6 : 3])); else f.rect(x - 3 * z, y - z * 0.8, 6 * z, 1.7 * z, ROCK[5]); } };
  chain(at(18.4), -4, at(23.4), H * 0.36, 30, 1.2); chain(at(22.4), H + 4, at(27.6), H * 0.28, 26, 1.5); chain(at(25.6), -4, W + 6, H * 0.5, 34, 1.8);
  { const gx = W - 66; for (let y = 0; y < H; y++) for (let x = gx - 74; x < W; x++) { const d = Math.hypot(x - gx, (y - H * 0.5) * 0.62); if (d > 74) continue; if (d > 60) { const a = Math.atan2(y - H * 0.5, x - gx), st = Math.floor((a + 3.2) * 6); f.set(x, y, (a + 3.2) * 6 - st < 0.07 || d < 61.5 ? ROCK[0] : tone(ROCK, clamp(0.72 - (d - 60) / 30 + (noise(st * 5, 3) - 0.5) * 0.3 + (noise(x * 0.4, y * 0.4) - 0.5) * 0.25), x, y, 0.8)); } else { const q = clamp(1 - d / 60); f.set(x, y, tone(ramp("#010608", "#042420", "#0a5246", "#17907a", "#5fe6bf", "#e4fff4"), clamp(q * 0.95 + (fbm(x * 0.05, y * 0.05, 3) - 0.5) * 0.5 - 0.06), x, y, 0.95)); } } for (let k = 0; k < 9; k++) { const a = -2.9 + k * 0.33; f.disc(gx + Math.cos(a) * 67, H * 0.5 + Math.sin(a) * 67 / 0.62, 3.4, 3.4, (nx, ny) => GOLD[clamp(Math.round(4 - nx - ny * 2), 1, 6)]); } }
  drawTentacle(f, { x: at(27.8), y: H + 4, len: H * 0.8, r: 12, a: -1.7, curl: 0.026, side: 1, phase: 1 }, 1); drawTentacle(f, { x: at(6.3), y: H + 4, len: H * 0.62, r: 8, a: -1.4, curl: 0.04, side: -1, phase: 3 }, 1);
  for (let i = 0; i < W * 0.12; i++) { const x = rnd() * W, y = rnd() * H, p = x / W; if (y > surf(x) + 6) f.set(x, y, SEA[p < 0.4 ? 9 : p < 0.75 ? 7 : 5]); }
  for (let i = 0; i < 40; i++) { const x = rnd() * W * 0.8, y = H * 0.2 + rnd() * H * 0.7, r = 1 + rnd() * 2.4; for (let a = 0; a < 6.28; a += 0.4) f.set(x + Math.cos(a) * r, y + Math.sin(a) * r, SEA[8]); }
  for (let x = 0; x < W; x++) for (let y = 0; y < H; y++) if ((y < 5 && y + bayer(x, y) * 5 < 2.5) || (H - y < 6 && H - y + bayer(x, y) * 5 < 3)) f.d[y * W + x] = SEA[0];
  return f;
}

export default function TrackScene() {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const c = ref.current; if (!c) return;
    let key = "";
    const go = () => {
      const w = Math.round(c.clientWidth / 2), h = Math.round(c.clientHeight / 2); if (w < 40 || h < 40 || key === `${w}x${h}`) return;
      key = `${w}x${h}`; c.width = w; c.height = h;
      const ctx = c.getContext("2d"), f = paint(w, h); ctx?.putImageData(new ImageData(new Uint8ClampedArray(f.d.buffer as ArrayBuffer), w, h), 0, 0);
    };
    const t = window.setTimeout(go, 60), ro = new ResizeObserver(go); ro.observe(c);
    return () => { window.clearTimeout(t); ro.disconnect(); };
  }, []);
  return <canvas ref={ref} className="bp-dive" aria-hidden="true" />;
}
