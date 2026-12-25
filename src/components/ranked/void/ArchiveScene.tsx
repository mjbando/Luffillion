"use client";
import { useEffect, useRef } from "react";
import { addPx, bayer, clamp, Fb, fbm, noise, px, ramp, runScene, seeded, tone } from "../abyss/engine";
import { glyph } from "./KingdomScene";

/* The Lost History: the hall under the city where the record is kept. A great star-lock turns behind the pedestal. */
const STONE = ramp("#02020f", "#06071e", "#0c0e30", "#151a48", "#222c63", "#364684", "#566eac", "#8ea6d8", "#dbe8ff");
const GOLD = ramp("#140803", "#341906", "#64380c", "#9c6014", "#cf9124", "#f2c248", "#ffe68a", "#fffbdc");
const PAGE = ramp("#1c1030", "#3a2246", "#6a4658", "#a67a62", "#dcb27a", "#fbe4ae");

function setup(W: number, H: number, hue: () => [number, number, number]) {
  const tall = W < H * 1.45, fb = new Fb(W, H), bg = new Fb(W, H), rnd = seeded(97);
  const gx = Math.round(W * (tall ? 0.5 : 0.7)), R = Math.min(H * 0.46, W * (tall ? 0.44 : 0.3)), gy = Math.round(H * 0.44), fy = Math.round(H * 0.82);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { // coffered wall fading into the dark
    const d = Math.hypot(x - gx, (y - gy) * 1.1) / (R * 2.5), cw = 34, c = ((x - gx + 340) % cw), r = y % 26; let li = 0.4 - d * 0.32 + (fbm(x * 0.05, y * 0.05, 4) - 0.5) * 0.3; if (c < 1 || r < 1) li -= 0.22; else if (c < 2 || r < 2) li += 0.1; else if (c > 5 && c < cw - 5 && r > 5 && r < 21) li -= 0.12 - (c === 6 || r === 6 ? -0.08 : 0);
    if (y >= fy) { const z = y - fy + 9, p = (x - gx) / z * 3 + 50, fr = (p - Math.floor(p)) * z / 3; li = 0.42 - d * 0.16 + (noise(Math.floor(p) * 7, (220 / z) | 0) - 0.5) * 0.16 - (fr < 1.2 || (220 / z) % 1 < 0.05 ? 0.3 : 0); }
    bg.d[y * W + x] = tone(STONE, clamp(li, 0, 0.8), x, y, 0.95);
  }
  // Shelves of tablets and scrolls in deep niches.
  const shelf = (x0: number, w: number) => { for (let y = 8; y < fy - 2; y++) for (let x = 0; x < w; x++) { const e = Math.min(x, w - 1 - x), row = (y - 8) % 27, n = (y - 8) / 27 | 0; let c: number; if (e < 4) c = tone(STONE, 0.58 - e * 0.07 - Math.abs(x0 + x - gx) / W * 0.4, x, y); else if (row < 3) c = tone(GOLD, 0.56 - row * 0.16 - Math.abs(x0 + x - gx) / W * 0.6, x, y); else { const slot = Math.floor((x - 4) / 7), hgt = 13 + noise(slot * 3.3 + x0, n * 5) * 9, kind = noise(slot * 7 + x0, n * 2.2), q = (x - 4) % 7; c = row > 27 - hgt && q < 6 && kind > 0.22 ? (kind > 0.62 ? tone(PAGE, clamp(0.62 - q * 0.08 - (row === Math.ceil(27 - hgt) ? -0.3 : 0) - Math.abs(x0 + x - gx) / W * 0.7), x, y) : tone(STONE, clamp(0.66 - q * 0.07 - Math.abs(x0 + x - gx) / W * 0.5), x, y)) : STONE[0]; if (kind < 0.55 && kind > 0.22 && row === 20 && q > 1 && q < 4) c = px("#38b8e8"); } bg.set(x0 + x, y, c); } };
  if (!tall) { shelf(gx - Math.round(R * 1.92), 46); shelf(gx + Math.round(R * 1.42), 46); shelf(gx - Math.round(R * 3), 46); shelf(gx + Math.round(R * 2.5), 46); }
  const col = (x: number, w: number, dk: number) => { for (let y = 0; y < fy + 9; y++) for (let i = -w; i <= w; i++) { const q = i / w * (x < gx ? 1 : -1); bg.set(x + i, y, tone(STONE, clamp(0.5 + q * 0.32 - q * q * 0.12 + Math.sin(q * 10) * 0.09 - dk + (noise(i * 0.4 + x, y * 0.07) - 0.5) * 0.2), x + i, y, 0.8)); } for (const y0 of [0, 14, fy - 4]) for (let i = -w - 4; i <= w + 4; i++) for (let j = 0; j < (y0 === fy - 4 ? 13 : 7); j++) bg.set(x + i, y0 + j, tone(GOLD, clamp(0.72 - j * 0.09 - dk + (i / w) * 0.2 * (x < gx ? 1 : -1)), x + i, j, 0.6)); };
  if (!tall) { col(gx - Math.round(R * 1.3), 9, 0); col(gx + Math.round(R * 1.3), 9, 0); col(gx - Math.round(R * 2.42), 11, 0.14); col(gx + Math.round(R * 2.28), 11, 0.1); } else { col(8, 9, 0); col(W - 9, 9, 0); }
  if (!tall) for (let y = 0; y < H; y++) for (let x = 0; x < W * 0.42; x++) { const a = clamp(1 - x / (W * 0.42)) * 1.5 - 0.12; if (a + bayer(x, y) * 0.5 > 0.5) bg.d[y * W + x] = STONE[a > 0.9 ? 1 : 1 + ((x + y) % 2)]; }
  // Pedestal
  const ped = new Fb(W, H); for (const [w, h, y] of [[R * 0.6, 7, fy - 10], [R * 0.72, 8, fy - 3], [R * 0.88, 12, fy + 5]] as const) for (let j = -w * 0.09; j < h; j++) for (let x = -w; x < w; x++) { const q = x / w; if (j < 0 && q * q + (j / (w * 0.09)) ** 2 > 1) continue; if (j > h - w * 0.09 && 0) continue; ped.set(gx + x, y + j + Math.sqrt(1 - q * q) * w * 0.07, j < 0 ? tone(STONE, 0.7 - Math.abs(q) * 0.2, x + 999, y) : j < 1.5 ? GOLD[6] : j < 3 ? GOLD[3] : tone(STONE, clamp(0.56 - q * q * 0.36 - j / 50), x + 999, j + 9, 0.7)); }

  const pixels: { i: number; r: number; a: number; x: number; y: number }[] = [];
  for (let y = Math.max(0, gy - R) | 0; y < Math.min(H, gy + R); y++) for (let x = Math.max(0, gx - R) | 0; x < Math.min(W, gx + R); x++) { const r = Math.hypot(x - gx, y - gy) / R; if (r < 1) pixels.push({ i: y * W + x, r, a: Math.atan2(y - gy, x - gx), x, y }); }
  const slates = Array.from({ length: tall ? 4 : 9 }, (_, i) => { const w = 9 + rnd() * 7, h = w * 1.5, s = new Fb(Math.ceil(w), Math.ceil(h)); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (noise(x * 0.4 + i * 9, y * 0.4) > 0.16 || (x > 2 && y > 2 && x < w - 2 && y < h - 2)) s.set(x, y, STONE[x < 1 || y < 1 ? 7 : x > w - 2 ? 3 : 5]); glyph(s, w / 2 - 3, 2, i * 5, 1, () => px("#7ff0ff")); if (h > 19) glyph(s, w / 2 - 3, 11, i * 5 + 1, 1, () => px("#38b8e8")); const a = rnd() * 6.283; return [Math.cos(a) * R * (1.12 + rnd() * 0.5), Math.sin(a) * R * 0.72, rnd() * 6, s] as const; });
  const dust = Array.from({ length: tall ? 26 : 70 }, () => [rnd() * W, rnd(), rnd() * 9, 0.4 + rnd()] as const), stars = Array.from({ length: 110 }, () => [rnd() * 6.283, Math.sqrt(rnd()) * 0.6, rnd() * 6] as const);

  const draw = (t: number) => {
    fb.d.set(bg.d);
    const [hr, hg, hb] = hue();
    for (const p of pixels) {
      const { r, a, i, x, y } = p; let c = 0;
      if (r < 0.6) { // the sky inside the lock
        const s = a + 2.4 * r - t * 0.16, n = fbm(Math.cos(s) * r * 5 + 9, Math.sin(s) * r * 5 + 4, 3), v = clamp((0.6 - r) * 1.1 + n * 0.75 - 0.36), q = Math.round((v + bayer(x, y) * 0.12) * 7) / 7;
        c = (0xff000000 | (Math.min(255, 24 + hb * q * 0.9) << 16) | (Math.min(255, 8 + hg * q * 0.75) << 8) | Math.min(255, 12 + hr * q * 0.8)) >>> 0;
      } else {
        const band = r < 0.635 ? 0 : r < 0.76 ? 1 : r < 0.79 ? 2 : r < 0.93 ? 3 : 4, sp = [0, 0.12, 0, -0.07, 0][band], an = ((a + t * sp) / 6.2832 + 4) % 1, li = 0.55 - Math.cos(a - 0.8) * 0.26;
        const er = [0.6, 0.635, 0.76, 0.79, 0.93, 1], edge = Math.min(r - er[band], er[band + 1] - r) * R;
        if (edge < 0.9) c = GOLD[0]; else if (band === 0 || band === 2 || band === 4) { const nt = band === 4 ? (an * 50) % 1 < 0.2 : band === 2 ? (an * 36) % 1 < 0.3 : false; c = tone(GOLD, clamp(li + (edge < 1.9 ? 0.22 : 0) + (nt ? 0.3 : 0)), x, y, 0.7); }
        else { const n = band === 1 ? 16 : 24, cell = an * n, u = (cell - Math.floor(cell)) * 9 - 1, v = (r - er[band]) / (er[band + 1] - er[band]) * 10 - 1.6, id = Math.floor(cell) * 5 + band * 40, k = noise(id, 3); const on = u > 0 && u < 7 && v > 0 && v < 7 && (k > 0.66 ? Math.abs(Math.abs(u - 3.5) + Math.abs(v - 3.5) - 3) < 0.8 : k > 0.33 ? Math.abs(u - 3.5) < 0.7 || Math.abs(v - 1.6) < 0.7 : (v < 1.2 || u > 5.8 || (Math.abs(v - 4) < 0.7 && u < 4))); c = on ? (Math.sin(id * 1.7 + t * 1.5) > 0.2 ? px("#a8f4ff") : px("#2c9ad0")) : tone(STONE, clamp(li - 0.1 + (noise(x * 0.4, y * 0.4) - 0.5) * 0.1), x, y, 0.8); }
      }
      if (y < fy - 4) fb.d[i] = c;
    }
    for (const [a, r, ph] of stars) { const s = a + t * 0.05; if (Math.sin(t * 2 + ph) > 0) fb.set(gx + Math.cos(s) * r * R, gy + Math.sin(s) * r * R, px("#ffffff")); }
    for (let k = 0; k < 8; k++) { const a = k * 0.7854 + t * 0.03, x = gx + Math.cos(a) * R * 0.965, y = gy + Math.sin(a) * R * 0.965; if (y < fy - 8) { fb.disc(x, y, 4.6, 4.6, (nx, ny) => (nx * nx + ny * ny > 0.6 ? GOLD[nx + ny < 0 ? 7 : 2] : px(ny < 0 ? "#c4fbff" : "#28a4e0"))); } }
    fb.glow(gx, gy, R * 1.5, hr * 0.22, hg * 0.22, hb * 0.22, R * 1.3);
    for (const [x, y, ph, s] of slates) fb.blit(s, gx + x - s.w / 2 + Math.sin(t * 0.4 + ph) * 3, gy + y - s.h / 2 + Math.sin(t * 0.8 + ph) * 4);
    fb.blit(ped, 0, 0);
    for (let y = 0; y < fy - 8; y++) { const w = R * (0.14 + (y / fy) * 0.34); for (let x = -w; x < w; x++) if ((x + y * 3 | 0) % 2 === 0) { const i = y * W + Math.round(gx + x), k = (1 - Math.abs(x / w)) * 0.3; fb.d[i] = addPx(fb.d[i], hr * k * 0.7, hg * k * 0.7, hb * k * 0.7); } }
    for (const [x, o, ph, sp] of dust) { const p = (o + t * 0.025 * sp) % 1, X = x + Math.sin(t * 0.6 + ph) * 8, Y = H * (1 - p); const i = (Y | 0) * W + (X | 0); if (X >= 0 && X < W && Y > 0 && Y < H) fb.d[i] = Math.sin(t * 2 + ph) > 0.4 ? px("#ffe68a") : addPx(fb.d[i], 60, 60, 80); }
  };
  return { fb, draw };
}

export default function ArchiveScene({ color = "#ffd279" }: { color?: string }) {
  const ref = useRef<HTMLCanvasElement>(null), hue = useRef<[number, number, number]>([255, 210, 121]), goal = useRef<[number, number, number]>([255, 210, 121]);
  useEffect(() => { const n = parseInt(color.slice(1), 16); goal.current = [n >> 16, (n >> 8) & 255, n & 255]; }, [color]);
  useEffect(() => (ref.current ? runScene(ref.current, 12, (w, h) => setup(w, h, () => { hue.current = hue.current.map((v, i) => v + (goal.current[i] - v) * 0.22) as [number, number, number]; return hue.current; }), () => 2) : undefined), []);
  return <canvas ref={ref} className="ab-scene" aria-hidden="true" />;
}
