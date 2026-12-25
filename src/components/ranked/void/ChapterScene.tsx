"use client";
import { useEffect, useRef } from "react";
import { bayer, clamp, Fb, fbm, noise, px, ramp, seeded, tone, type Ramp } from "../abyss/engine";
import { glyph } from "./KingdomScene";

/* One painting per chapter of the track, side by side: dawn ruins, a walking isle, an iron giant, a tempest, the record. Each is painted once. */
const RAMPS: Ramp[] = [
  ramp("#0c0a30", "#241556", "#4a2470", "#823a7c", "#c05c74", "#f08c60", "#ffc070", "#ffe8a8"),
  ramp("#04141e", "#08283a", "#0e4454", "#1a6a6c", "#3c9a86", "#7cc8a2", "#c0ecc2", "#f2ffe2"),
  ramp("#0c0608", "#221012", "#42201c", "#703824", "#a65c2c", "#dc9040", "#ffc86c", "#fff0b8"),
  ramp("#03040f", "#080c26", "#101a46", "#1c3070", "#34549c", "#6488cc", "#a8c8f4", "#f4faff"),
  ramp("#04020e", "#0c0624", "#1c0e44", "#341a6e", "#5a30a0", "#8c58d4", "#c89cff", "#f6e8ff"),
];
const GOLD = ramp("#140803", "#341906", "#64380c", "#9c6014", "#cf9124", "#f2c248", "#ffe68a");

function paint(z: number, W: number, H: number) {
  const f = new Fb(W, H), R = RAMPS[z], rnd = seeded(z * 77 + 5), cx = W * 0.5;
  const ink = (i: number) => R[clamp(i, 0, 7)];
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const X = x + z * W, n = fbm(X * 0.011, y * 0.032, 5), q = y / H; let t = z === 0 ? 0.2 + q * 0.55 : z === 1 ? 0.62 - q * 0.36 : z === 2 ? 0.14 + q * 0.4 : z === 3 ? 0.36 - q * 0.12 : 0.2 + Math.sin(X * 0.01) * 0.05;
    t += (n - 0.5) * (z === 3 ? 0.85 : z === 4 ? 0.7 : 0.45); const e = Math.min(x, W - 1 - x); if (e < 40) t = t * (0.55 + e / 89);
    f.d[y * W + x] = tone(R, clamp(t, 0.03, 0.86), x, y, 0.95);
  }
  const hill = (base: number, amp: number, fr: number, a: number, b: number, sd: number) => { for (let x = 0; x < W; x++) { const h = base + fbm(x * fr + sd, sd, 4) * amp; for (let y = H - h; y < H; y++) { const d = y - (H - h); f.set(x, y, tone(R, clamp(d < 1.6 ? b : a - d * 0.0016 + (noise(x * 0.2, y * 0.25) - 0.5) * 0.12), x, y | 0, 0.8)); } } };
  if (z === 0) { // First Light
    f.disc(cx * 0.62, H * 0.36, 44, 44, (nx, ny, x, y) => tone(ramp("#ffb060", "#ffd884", "#fff2c0", "#ffffff"), 0.95 - Math.hypot(nx, ny) * 0.6, x, y)); f.glow(cx * 0.62, H * 0.36, 130, 120, 70, 24);
    for (let i = 0; i < 9; i++) { const y = H * 0.36 - 44 + i * 10; f.rect(cx * 0.62 - 60, y, 120, i * 0.5, R[4]); }
    hill(30, 60, 0.012, 0.34, 0.66, 3); const col = (x: number, w: number, h: number, base: number, br: boolean) => { for (let y = 0; y < h; y++) for (let i = -w; i <= w; i++) { if (br && y < 9 && noise(i * 0.4 + x, 1) * 13 > y) continue; f.set(x + i, base - h + y, tone(R, clamp(0.3 - i / w * 0.22 + Math.sin(i * 1.5) * 0.06), x + i, y, 0.7)); } if (!br) f.rect(x - w - 3, base - h - 4, w * 2 + 7, 5, ink(5)); };
    for (let i = 0; i < 17; i++) col(40 + i * 48 + rnd() * 10, 5 + rnd() * 3, 60 + rnd() * 90, H - 20, rnd() < 0.6); for (const x of [W * 0.3, W * 0.62]) { f.rect(x - 60, H * 0.3, 128, 6, ink(5)); f.rect(x - 57, H * 0.3 + 6, 122, 9, ink(2)); for (let k = 0; k < 14; k++) glyph(f, x - 52 + k * 8.4, H * 0.3 + 7, k + x, 1, () => ink(5)); col(x - 48, 7, H * 0.62, H * 0.96, false); col(x + 52, 7, H * 0.62, H * 0.96, false); } hill(8, 26, 0.03, 0.12, 0.44, 9);
  } else if (z === 1) { // The Walking Isle: a mountain on legs, far off in the mist
    hill(40, 90, 0.008, 0.5, 0.62, 5); const bx = cx * 1.05, by = H * 0.46; for (const [lx, w] of [[-120, 17], [-70, 20], [58, 20], [112, 17]]) for (let y = by; y < H; y++) for (let i = -w - (y - by) * 0.05; i < w + (y - by) * 0.05; i++) f.set(bx + lx + i + Math.sin(y * 0.02 + lx) * 3, y, tone(R, clamp(0.38 - i / w * 0.1 + (y - by) / H * 0.3 + (y % 11 < 1.4 ? -0.08 : 0)), i | 0, y | 0));
    for (let y = -70; y < 44; y++) for (let x = -168; x < 168; x++) { if ((x / 168) ** 2 + (y / (y < 0 ? 68 : 44)) ** 2 < 0.92 + noise(x * 0.08, y * 0.08) * 0.14) f.set(bx + x, by + y, tone(R, clamp(0.36 - y / 300 - x / 1100 + (fbm(x * 0.07, y * 0.09, 3) - 0.5) * 0.24), x + 999, y + 999)); } // body
    for (let i = 0; i < 26; i++) { const x = bx - 130 + rnd() * 260, top = by - Math.sqrt(clamp(1 - ((x - bx) / 168) ** 2)) * 62, s = 5 + rnd() * 12; f.rect(x - 1, top - s * 0.7, 2, s, ink(1)); f.disc(x, top - s, s, s * 0.66, (nx, ny) => ink(ny < -0.3 ? 5 : ny < 0.2 ? 3 : 2)); } for (const x of [-60, 0, 46]) { const b = by - 62; for (let k = 0; k < 4; k++) { f.rect(bx + x - 14 + k * 3, b - 10 - k * 9, 28 - k * 6, 3, ink(6)); f.rect(bx + x - 10 + k * 3, b - 7 - k * 9, 20 - k * 6, 6, ink(2)); f.set(bx + x, b - 4 - k * 9, GOLD[6]); } }
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const m = clamp((y / H - 0.5) * 1.6) * (0.4 + fbm(x * 0.012 + 60, y * 0.04, 3) * 0.7); if (m + bayer(x, y) * 0.5 > 0.52) f.d[y * W + x] = ink(m > 0.7 ? 5 : 4); } hill(6, 30, 0.02, 0.18, 0.4, 14); for (let i = 0; i < 90; i++) { const x = rnd() * W, h = 10 + rnd() * 26; f.line(x, H, x + (rnd() - 0.5) * 12, H - h, ink(1 + (i % 2))); }
  } else if (z === 2) { // The Iron Giant: half-buried works, turning no more
    const gear = (x: number, y: number, r: number, n: number, li: number) => f.disc(x, y, r * 1.14, r * 1.14, (nx, ny, X, Y) => { const q = Math.hypot(nx, ny) * 1.14, a = Math.atan2(ny, nx); if (q > 1 && Math.sin(a * n) < 0.1) return null; if (q < 0.22 || (q < 0.7 && q > 0.36 && Math.abs(Math.sin(a * 3)) > 0.42)) return q < 0.12 ? GOLD[3] : null; return tone(R, clamp(li - (nx + ny) * 0.2 + (q > 0.93 ? 0.16 : q < 0.75 && q > 0.71 ? -0.2 : 0) + (noise(X * 0.3, Y * 0.3) - 0.5) * 0.2), X, Y, 0.7); });
    gear(W * 0.2, H * 0.4, 78, 16, 0.32); gear(W * 0.36, H * 0.86, 60, 13, 0.4); gear(W * 0.78, H * 0.34, 92, 18, 0.3); gear(W * 0.62, H * 0.9, 50, 12, 0.42); gear(W * 0.95, H * 0.84, 56, 12, 0.42);
    const hx = cx, hy = H * 0.52; for (let y = -84; y < 104; y++) for (let x = -76; x < 76; x++) { const a = Math.abs(x), w = y < -30 ? 58 - (-30 - y) * 0.55 : 58 + (y + 30) * 0.12; if (a > w || (y < -84 + a * a * 0.008)) continue; let li = 0.44 - x / 420 - (y + 84) / 640 + (fbm(x * 0.06, y * 0.06, 3) - 0.5) * 0.3; if (a > w - 2) li = 0.7; if (Math.abs(a - 34) < 1 || Math.abs(y + 34) < 1 || Math.abs(y - 26) < 1) li = 0.08; const eye = y > -18 && y < -4 && a > 10 && a < 34 - (y + 18) * 0.5; if (eye) { f.set(hx + x, hy + y, y > -15 && y < -7 && a > 14 && a < 29 ? px(y < -11 ? "#d8fbff" : "#4cc8f0") : ink(0)); continue; } if (y > 42 && y < 74 && a < 40 && Math.floor((x + 100) / 9) % 2) li = 0.06; if ((a % 22 < 2.4) && ((y + 200) % 30 < 2.4)) li = 0.86; f.set(hx + x, hy + y, tone(R, clamp(li), x + 999, y + 999, 0.8)); } f.glow(hx - 22, hy - 11, 44, 10, 70, 100); f.glow(hx + 22, hy - 11, 44, 10, 70, 100);
    hill(12, 46, 0.018, 0.16, 0.5, 8); for (let i = 0; i < 70; i++) f.set(rnd() * W, rnd() * H, GOLD[4 + (i % 3)]);
  } else if (z === 3) { // The Tempest
    for (let b = 0; b < 6; b++) { const go = (x: number, y: number, n: number, d: number) => { for (let i = 0; i < n && y < H; i++) { const nx = x + (rnd() - 0.5) * 26, ny = y + 6 + rnd() * 13; f.line(x - 1, y, nx - 1, ny, ink(5)); f.line(x + 1, y, nx + 1, ny, ink(4)); f.line(x, y, nx, ny, d ? ink(6) : px("#fff6c0")); x = nx; y = ny; if (d < 2 && rnd() < 0.2) go(x, y, 5, d + 1); } }; const x = W * (0.08 + b * 0.17) + rnd() * 30; go(x, 0, 30, 0); f.glow(x, 0, 120, 50, 70, 120, 90); }
    for (let i = 0; i < 700; i++) { const x = rnd() * W, y = rnd() * H, l = 5 + rnd() * 9; for (let j = 0; j < l; j++) f.set(x - j * 0.4, y + j, ink(4 + (i % 2))); } for (let L = 0; L < 4; L++) for (let x = 0; x < W; x++) { const y0 = H - 66 + L * 18 - Math.pow(Math.abs(Math.sin(x * 0.017 + L * 1.7)), 3) * 40 * (1 - L * 0.18); for (let y = y0; y < H; y++) f.set(x, y, y - y0 < 2 ? ink(7) : y - y0 < 4 ? ink(5) : tone(R, clamp(0.42 - L * 0.06 - (y - y0) * 0.008), x, y | 0)); }
  } else { // The Lost Record
    for (let i = 0; i < 420; i++) { const x = rnd() * W, y = rnd() * H; f.set(x, y, i % 7 === 0 ? px("#ffffff") : ink(5 + (i % 2))); if (i % 31 === 0) for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1], [2, 0], [-2, 0], [0, 2], [0, -2]]) f.set(x + a, y + b, ink(6)); }
    const ex = W * 0.9, ey = H * 0.5; for (let y = 0; y < H; y++) for (let x = Math.floor(W * 0.62); x < W; x++) { const dx = x - ex, dy = y - ey, r = Math.hypot(dx, dy) / 74, a = Math.atan2(dy, dx) / 6.2832 + 0.5; if (r < 1) f.set(x, y, ink(0)); else { const q = clamp((1.14 + noise(a * 60, 3) ** 2 * 1.6 - r) / 0.6); if (q + bayer(x, y) * 0.4 > 0.3) f.set(x, y, tone(ramp("#5a30a0", "#c86cc0", "#ff9c78", "#ffd890", "#fffbe0"), clamp(q * q + clamp(1.08 - r) * 8), x, y)); } }
    for (let i = 0; i < 15; i++) { const x = 20 + rnd() * W * 0.82, y = 14 + rnd() * (H - 90), w = 24 + rnd() * 22, h = w * 1.5; for (let j = 0; j < h; j++) for (let q = 0; q < w; q++) if (noise(q * 0.2 + i * 9, j * 0.2) > 0.15 || (q > 4 && j > 4 && q < w - 4 && j < h - 4)) f.set(x + q, y + j, q < 2 || j < 2 ? ink(6) : q > w - 3 || j > h - 3 ? ink(1) : tone(R, clamp(0.34 + (noise(q * 0.3, j * 0.3 + i) - 0.5) * 0.3 - q / w * 0.12), q, j)); for (let r = 0; r < 5; r++) for (let c = 0; c < 4; c++) if (5 + c * 9 + 7 < w - 2 && 5 + r * 9 + 7 < h - 2) glyph(f, x + 5 + c * 9, y + 5 + r * 9, i * 20 + r * 4 + c, 1, () => px((r + i) % 3 ? "#5fd8f8" : "#d6fbff")); }
  }
  for (let x = 0; x < W; x++) for (let j = 0; j < 5; j++) { if (j + bayer(x, j) * 4 < 2.4) { f.set(x, j, px("#03031a")); f.set(x, H - 1 - j, px("#03031a")); } }
  if (z) for (let y = 0; y < H; y++) { f.set(0, y, GOLD[3]); f.set(1, y, GOLD[5]); f.set(2, y, GOLD[1]); }
  return f;
}

export default function ChapterScene({ zone }: { zone: number }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const c = ref.current; if (!c) return; let key = "";
    const go = () => { const w = Math.round(c.clientWidth / 2), h = Math.round(c.clientHeight / 2); if (w < 40 || h < 40 || key === `${w}x${h}`) return; key = `${w}x${h}`; c.width = w; c.height = h; const f = paint(zone, w, h); c.getContext("2d")?.putImageData(new ImageData(new Uint8ClampedArray(f.d.buffer as ArrayBuffer), w, h), 0, 0); };
    // Paint a chapter just before it scrolls into view.
    const io = new IntersectionObserver((e) => { if (e[0].isIntersecting) { io.disconnect(); go(); } }, { rootMargin: "300px 900px" }); io.observe(c);
    return () => io.disconnect();
  }, [zone]);
  return <canvas ref={ref} className={`vc-chapter is-${zone}`} aria-hidden="true" />;
}
