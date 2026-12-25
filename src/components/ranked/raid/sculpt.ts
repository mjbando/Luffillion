import { bayer, Fb, fbm, noise, px, ramp, tone, clamp, type Ramp } from "../abyss/engine";

/**
 * A small pixel sculptor: shapes are laid down as rounded solids with real depth, then lit once by a
 * cold light from above and a burning light from below. Gives new art the same dense shading at 1:1 pixels.
 */
export class Sculpt {
  z: Float32Array; m: Uint8Array; nx: Float32Array; ny: Float32Array; u: Float32Array; id: Uint16Array; n = 0;
  constructor(public w: number, public h: number) {
    const k = w * h; this.z = new Float32Array(k).fill(-1e6); this.m = new Uint8Array(k); this.nx = new Float32Array(k); this.ny = new Float32Array(k); this.u = new Float32Array(k); this.id = new Uint16Array(k);
  }
  private put(x: number, y: number, z: number, nx: number, ny: number, mat: number, u: number) {
    if (x < 0 || y < 0 || x >= this.w || y >= this.h) return;
    const i = y * this.w + x; if (z < this.z[i]) return;
    this.z[i] = z; this.nx[i] = nx; this.ny[i] = ny; this.m[i] = mat; this.u[i] = u; this.id[i] = this.n;
  }
  ell(cx: number, cy: number, rx: number, ry: number, z: number, d: number, mat: number, ang = 0) {
    this.n++; const c = Math.cos(ang), s = Math.sin(ang), R = Math.max(rx, ry) + 1;
    for (let y = Math.floor(cy - R); y <= cy + R; y++) for (let x = Math.floor(cx - R); x <= cx + R; x++) {
      const dx = x - cx, dy = y - cy, a = (dx * c + dy * s) / rx, b = (-dx * s + dy * c) / ry, q = a * a + b * b;
      if (q > 1) continue;
      this.put(x, y, z + d * Math.sqrt(1 - q), a * c - b * s, a * s + b * c, mat, Math.atan2(b, a));
    }
    return this;
  }
  /** A tapering limb along points; `r` runs from the first radius to the last. */
  limb(p: number[][], r0: number, r1: number, z: number, mat: number, z1 = z, pow = 1) {
    this.n++; const id = this.n, q: number[][] = [];
    for (let i = 0; i < p.length - 1; i++) { // Catmull-Rom through the points
      const a = p[Math.max(0, i - 1)], b = p[i], c = p[i + 1], d = p[Math.min(p.length - 1, i + 2)], n = Math.ceil(Math.hypot(c[0] - b[0], c[1] - b[1]));
      for (let k = 0; k < n; k++) { const t = k / n, t2 = t * t, t3 = t2 * t; q.push([0, 1].map((j) => 0.5 * (2 * b[j] + (c[j] - a[j]) * t + (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * t2 + (3 * b[j] - a[j] - 3 * c[j] + d[j]) * t3))); }
    }
    q.push(p[p.length - 1]);
    const L = q.length;
    q.forEach(([x, y], i) => {
      const t = i / L, r = Math.max(0.6, r0 + (r1 - r0) * Math.pow(t, pow)), a = q[Math.max(0, i - 2)], b = q[Math.min(L - 1, i + 2)], h = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, tx = -(b[1] - a[1]) / h, ty = (b[0] - a[0]) / h;
      for (let k = -r; k <= r; k += 0.5) { const v = k / r; this.n = id; this.put(Math.round(x + tx * k), Math.round(y + ty * k), z + (z1 - z) * t + r * Math.sqrt(Math.max(0, 1 - v * v)), tx * v, ty * v, mat, i); }
    });
    return this;
  }
  poly(v: number[], z: number, mat: number, nx = 0, ny = 0) {
    this.n++; const ys = v.filter((_, i) => i % 2), P = [...v, v[0], v[1]];
    for (let y = Math.floor(Math.min(...ys)); y <= Math.max(...ys); y++) {
      const s: number[] = []; for (let i = 0; i < P.length - 2; i += 2) { const a = P[i + 1], b = P[i + 3]; if ((a > y) !== (b > y)) s.push(P[i] + ((P[i + 2] - P[i]) * (y - a)) / (b - a)); }
      s.sort((a, b) => a - b); for (let j = 0; j + 1 < s.length; j += 2) for (let x = Math.round(s[j]); x <= s[j + 1]; x++) this.put(x, y, z, nx, ny, mat, x + y);
    }
    return this;
  }
  mirror(f: (k: 1 | -1) => void) { f(1); f(-1); return this; }
  /** Lights everything. `mats` is [ramp, texture strength, band spacing, gloss] per material number. */
  render(mats: Record<number, [Ramp, number, number, number]>, o: { rim?: number; under?: number; ink?: number; top?: number } = {}) {
    const f = new Fb(this.w, this.h), { w, h } = this, ink = o.ink ?? px("#07040c"), rim = o.rim ?? px("#ff4a4a"), top = o.top ?? 0.5, under = o.under ?? 0.34;
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const i = y * w + x, z = this.z[i]; if (z < -1e5) continue;
      const nx = this.nx[i], ny = this.ny[i], nz = Math.sqrt(Math.max(0, 1 - nx * nx - ny * ny)), [R, tex, band, gloss] = mats[this.m[i]];
      let li = 0.2 + top * Math.max(0, -ny * 0.72 - nx * 0.3 + nz * 0.42) + under * 0.42 * Math.max(0, ny * 0.9 + Math.abs(nx) * 0.3);
      li += (fbm(x * 0.16, y * 0.16, 3) - 0.5) * tex + (noise(x * 0.8, y * 0.8) - 0.5) * tex * 0.5;
      if (band) li += (Math.floor(this.u[i]) % band < Math.max(1, band * 0.28) ? -0.17 : 0.03);
      li += gloss * Math.pow(Math.max(0, -ny * 0.64 - nx * 0.38 + nz * 0.66), 16);
      let ao = 0; // darker where something stands in front
      for (const [dx, dy, k] of [[-2, -2, 1], [2, -2, 1], [0, -4, 1.2], [-4, 0, 0.7], [4, 0, 0.7], [0, 3, 0.5]] as const) { const X = x + dx, Y = y + dy; if (X < 0 || Y < 0 || X >= w || Y >= h) continue; const d = this.z[Y * w + X] - z; if (d > 2) ao += Math.min(1, d / 14) * k * 0.085; }
      f.d[i] = tone(R, clamp(li - ao), x, y, 0.8);
      const edge = (X: number, Y: number) => X < 0 || Y < 0 || X >= w || Y >= h || this.z[Y * w + X] < -1e5, near = (X: number, Y: number) => { const q = Y * w + X; return X >= 0 && Y >= 0 && X < w && Y < h && this.id[q] !== this.id[i] && this.z[q] - z > 1.6; };
      if (edge(x - 1, y) || edge(x + 1, y) || edge(x, y - 1) || edge(x, y + 1)) f.d[i] = ink;
      else if (near(x - 1, y) || near(x + 1, y) || near(x, y - 1)) f.d[i] = ink;
      else if (edge(x, y + 2) || edge(x - 2, y) || edge(x + 2, y)) { if (bayer(x, y) > -0.34) f.d[i] = rim; }
    }
    return f;
  }
}
export function toCanvas(f: Fb) {
  const c = document.createElement("canvas"); c.width = f.w; c.height = f.h; const g = c.getContext("2d")!, im = g.createImageData(f.w, f.h);
  im.data.set(new Uint8ClampedArray(f.d.buffer)); g.putImageData(im, 0, 0); return c;
}
const HIDE = ramp("#07030c", "#130818", "#241026", "#3a1734", "#571f40", "#7e2c48", "#b04a50", "#e08a62"), BONE = ramp("#2a1c2c", "#5a4450", "#8e7478", "#c4aea2", "#ece0cc", "#fffaf0"), GOLD = ramp("#2a1206", "#5e2c0a", "#96540e", "#d08a1c", "#f4bd3c", "#ffe58c", "#fffbe0"),
  HAIR = ramp("#30243e", "#5c4c74", "#8f80ac", "#c0b4d8", "#e8e0f4", "#ffffff"), FLESH = ramp("#120208", "#340612", "#6a0c1c", "#a81a22", "#e04026", "#ff8a3c", "#ffd88a"), INK = ramp("#020106", "#05020a", "#0a0412", "#140820", "#1f0d2c");
const MATS: Record<number, [Ramp, number, number, number]> = { 1: [HIDE, 0.3, 0, 0.16], 2: [BONE, 0.16, 7, 0.3], 3: [GOLD, 0.1, 0, 0.7], 4: [HAIR, 0.1, 5, 0.25], 5: [FLESH, 0.25, 0, 0.3], 6: [INK, 0.2, 0, 0.1], 7: [HIDE, 0.34, 9, 0.12] };
function lidEye(f: Fb, x: number, y: number, rx: number, ry: number, gold = false, slant = 0) {
  const lid = px("#06020a"), wh = ramp("#7a1830", "#d86a5a", "#ffd8b0", "#fff6dc"), ir = gold ? ramp("#7a3a00", "#ffb020", "#fff2a0") : ramp("#5a0010", "#ff1a34", "#ff7a4a");
  for (let j = -Math.ceil(ry) - 2; j <= ry + 2; j++) for (let i = -Math.ceil(rx) - 2; i <= rx + 2; i++) {
    const q = Math.abs(i) / rx, hh = ry * (1 - q * q); if (q > 1.12) continue;
    const X = Math.round(x + i), Y = Math.round(y + j + i * slant); if (slant && j < -hh * 0.45) { if (j > -hh * 0.45 - 2) f.set(X, Y, lid); continue; }
    if (Math.abs(j) > hh + 1.4) continue;
    if (Math.abs(j) > hh) { f.set(X, Y, lid); continue; }
    const r = Math.hypot(i, j), R = Math.min(rx * 0.5, ry * 1.05);
    f.set(X, Y, r < R ? (Math.abs(i) < Math.max(0.8, R * 0.2) ? lid : tone(ir, 1 - r / R, X, Y)) : tone(wh, 0.9 - q * 0.8 - (j < 0 ? 0.2 : 0), X, Y));
  }
}
/** The last form: her face, risen from the Abyss until it fills the sky. Jaw and hands are separate so they can move. */
export function makeDevourer() {
  const W = 330, H = 250, C = 165, s = new Sculpt(W, H);
  // back horns, sweeping out and up
  s.mirror((k) => { const X = (v: number) => C + k * v;
    s.limb([[X(34), 92], [X(78), 92], [X(118), 66], [X(132), 24], [X(116), -14]], 19, 2, 0, 2, 8, 1.3);
    s.limb([[X(26), 72], [X(44), 40], [X(40), 6], [X(24), -20]], 15, 2, 14, 2, 20, 1.3);
    s.limb([[X(52), 112], [X(92), 124], [X(122), 112], [X(144), 82]], 12, 1.5, 6, 2, 10, 1.2);
    for (let j = 0; j < 4; j++) s.limb([[X(84 + j * 11), 92 - j * 9 - j * j * 1.4], [X(92 + j * 12), 74 - j * 12], [X(92 + j * 13), 58 - j * 13]], 4.5 - j * 0.6, 0.8, 24, 3);
    // hair: heavy white ropes down both sides
    for (let j = 0; j < 7; j++) { const w = j * 9, sw = Math.sin(j * 2.1) * 9; s.limb([[X(26 + w * 0.5), 74 + j * 3], [X(56 + w * 0.8), 108 + j * 6], [X(50 + w + sw), 160 + j * 5], [X(70 + w * 1.25 - sw), 206 + j * 3], [X(60 + w * 1.4 + sw), 262]], 11 - j * 0.7, 3, 26 - j * 3, 4, 14 - j * 3); }
    // shoulders and collar
    s.ell(X(96), 236, 74, 46, -10, 40, 1, k * 0.3); for (let j = 0; j < 5; j++) s.limb([[X(60 + j * 20), 208 + j * 5], [X(70 + j * 23), 184 + j * 7], [X(82 + j * 24), 166 + j * 11]], 7 - j * 0.5, 1, 24, 2);
    s.limb([[X(28), 214], [X(66), 206], [X(120), 218], [X(164), 240]], 6, 5, 34, 3);
  });
  s.ell(C, 206, 62, 70, -30, 30, 6); for (let j = -3; j <= 3; j++) s.limb([[C + j * 12, 176], [C + j * 15, 214], [C + j * 20, 256]], 6, 9, -4, 7);
  // skull
  s.ell(C, 108, 56, 62, 22, 46, 1).ell(C, 84, 50, 34, 34, 40, 1);
  s.mirror((k) => { const X = (v: number) => C + k * v;
    s.ell(X(31), 132, 20, 27, 40, 34, 1, k * 0.25); // cheek
    s.limb([[X(4), 110], [X(24), 100], [X(46), 86], [X(60), 60]], 9, 4, 62, 7, 50); // brow
    s.limb([[X(12), 128], [X(30), 141], [X(44), 134], [X(52), 112]], 5, 2, 64, 7, 46); // lower socket
    s.limb([[X(5), 124], [X(9), 140], [X(5), 148]], 5, 3, 72, 1);
    s.limb([[X(18), 150], [X(36), 158], [X(47), 146]], 5, 2.5, 62, 7, 50);
  });
  s.limb([[C, 78], [C, 104], [C, 132]], 6, 8, 70, 1, 82); // nose ridge
  // crown grown into the bone
  for (let j = -3; j <= 3; j++) { const x = C + j * 14, y = 62 + Math.abs(j) * 4; s.limb([[x, y], [x + j * 2, y - 24 + Math.abs(j) * 4], [x + j * 4, y - 46 + Math.abs(j) * 9]], 6 - Math.abs(j) * 0.4, 0.8, 74 - Math.abs(j) * 4, 3); }
  s.limb([[C - 50, 74], [C - 26, 64], [C, 61], [C + 26, 64], [C + 50, 74]], 6, 6, 70, 3);
  // upper jaw: a row of fangs
  s.limb([[C - 40, 158], [C - 20, 163], [C, 164], [C + 20, 163], [C + 40, 158]], 5.5, 5.5, 64, 5);
  for (let j = -5; j <= 5; j++) { const x = C + j * 7.4, big = Math.abs(j) === 3 || Math.abs(j) === 1; s.limb([[x, 162 - Math.abs(j) * 0.6], [x + j * 0.2, 170], [x + j * 0.3, big ? 190 : 178]], big ? 4 : 3, 0.7, 72, 2); }
  const head = s.render(MATS, { rim: px("#ff7a34"), under: 0.5 });
  // eyes: a tall one between the brows, and three down each side
  lidEye(head, C, 86, 6, 13, true); for (const k of [1, -1]) { lidEye(head, C + k * 29, 113, 18, 10, false, -k * 0.42); lidEye(head, C + k * 38, 146, 9, 4.6, false, -k * 0.3); lidEye(head, C + k * 25, 74, 8, 4.4, false, -k * 0.5);
    // molten cracks running down from her eyes
    for (const [x0, y0, n, sx, sd] of [[24, 124, 34, 0.12, 1], [38, 122, 22, 0.5, 5], [44, 96, 26, 0.35, 9]]) { let x = C + k * x0; for (let i = 0; i < n; i++) { x += k * sx * 0.6 + (noise(i * 0.7, sd) - 0.5) * 2; head.set(x, y0 + i, px(i < n * 0.4 ? "#ffd27a" : i < n * 0.75 ? "#ff5a24" : "#a01424")); head.set(x + 1, y0 + i, px("#5a0a14")); } } }
  for (const [x, y] of [[C, 62], [C - 28, 66], [C + 28, 66]]) head.disc(x, y, 4, 4, (nx, ny) => px(nx + ny < -0.5 ? "#ffd0c8" : nx + ny < 0.4 ? "#ff2446" : "#6a0418"));
  const jw = new Sculpt(120, 84), J = 60;
  jw.limb([[J - 46, 4], [J - 44, 34], [J - 24, 62], [J, 70], [J + 24, 62], [J + 44, 34], [J + 46, 4]], 10, 10, 10, 1).limb([[J - 34, 18], [J - 28, 40], [J, 52], [J + 28, 40], [J + 34, 18]], 5, 5, 18, 5);
  for (let j = -4; j <= 4; j++) { const x = J + j * 8, y = 48 - Math.abs(j) * 5, big = Math.abs(j) === 2; jw.limb([[x, y], [x - j * 0.3, y - 9], [x - j * 0.6, y - (big ? 24 : 14)]], big ? 4 : 3, 0.7, 26, 2); }
  for (let j = -2; j <= 2; j++) jw.limb([[J + j * 12, 66 - Math.abs(j) * 3], [J + j * 13, 74], [J + j * 14, 83]], 4, 0.8, 24, 3);
  const h = new Sculpt(120, 250), F = [[24, 60, 12, 26, 6, 0], [42, 50, 38, 18, 40, -8], [62, 48, 66, 14, 74, -10], [82, 54, 94, 24, 106, 2]];
  h.ell(56, 82, 34, 32, 10, 22, 1).limb([[59, 104], [61, 160], [64, 250]], 21, 34, 0, 1); for (let j = 0; j < 4; j++) h.limb([[34 - j * 2, 128 + j * 22], [60, 136 + j * 22], [88 + j * 2, 128 + j * 22]], 4, 4, 30, 3); h.limb([[30, 96], [10, 88], [2, 70]], 11, 5, 24, 7);
  h.limb([[2, 74], [-1, 60], [4, 48]], 5, 0.8, 30, 3);
  for (const [a, b, c, d, e2, g] of F) { h.limb([[a, b + 12], [c, d + 18], [e2, g + 16]], 9.5, 6, 26, 7, 30); h.ell(c, d + 18, 8, 7, 28, 12, 1); h.limb([[e2, g + 22], [e2 + (e2 - c) * 0.3, g + 6], [e2 + (e2 - c) * 0.1, g - 12]], 6, 0.8, 38, 3); h.limb([[(a + c) / 2 - 7, (b + d) / 2 + 17], [(a + c) / 2 + 7, (b + d) / 2 + 15]], 4, 4, 44, 3); }
  const hand = h.render(MATS, { rim: px("#ff7a34"), under: 0.45 }); lidEye(hand, 56, 86, 14, 7); for (let y = 150; y < 250; y++) for (let x = 0; x < 120; x++) if (bayer(x, y) + 0.5 < (y - 150) / 92 + (noise(x * 0.2, y * 0.2) - 0.5) * 0.3) hand.d[y * 120 + x] = 0;
  return { head: toCanvas(head), jaw: toCanvas(jw.render(MATS, { rim: px("#ff7a34"), under: 0.5 })), hand: toCanvas(hand) };
}
/** An Omen: a hound of black flame that climbs out of her seals. `open` is how far its maw gapes. */
export function makeOmen(open: number) {
  const s = new Sculpt(96, 84), o = open * 13;
  s.limb([[10, 84], [22, 66], [38, 50], [50, 40]], 20, 14, 0, 6).ell(52, 36, 19, 16, 14, 18, 6);
  s.limb([[52, 34], [72, 34 - o * 0.5], [90, 40 - o]], 13, 4, 18, 6).limb([[50, 46], [70, 50 + o * 0.6], [84, 54 + o]], 9, 3.5, 12, 6);
  s.limb([[56, 44], [72, 44 + o * 0.15], [82, 47]], 5, 2, 8, 5);
  for (let j = 0; j < 5; j++) { s.limb([[64 + j * 5, 43 - o * (0.3 + j * 0.13)], [65 + j * 5, 51 - o * (0.3 + j * 0.1)]], 2, 0.6, 30, 2); s.limb([[63 + j * 4.5, 49 + o * (0.42 + j * 0.12)], [64 + j * 4.5, 42 + o * (0.42 + j * 0.1)]], 1.9, 0.6, 28, 2); }
  for (const [a, b, c, d] of [[40, 26, 22, 4], [50, 21, 40, -2], [30, 38, 8, 22], [20, 56, 0, 44], [58, 22, 62, 4]]) s.limb([[a, b + 6], [(a + c) / 2 + 3, (b + d) / 2], [c, d]], 6, 0.7, 10, 6);
  const f = s.render(MATS, { rim: px("#c0204a"), top: 0.6 }); lidEye(f, 62, 27 - o * 0.2, 7, 4.6, true); return toCanvas(f);
}
/** The Mother Flame: a small sun held in black iron rings. */
export function makeSun() {
  const f = new Fb(96, 96), R = ramp("#5a0a04", "#b02408", "#f0601a", "#ffa63a", "#ffe08a", "#fffbe8");
  f.disc(48, 48, 44, 44, (nx, ny, x, y) => { const r = Math.hypot(nx, ny), a = Math.atan2(ny, nx); return tone(R, clamp(1.12 - r * 0.8 + (fbm(x * 0.09 + r * 3, y * 0.09, 4) - 0.5) * 0.9 - (Math.sin(a * 9 + r * 8) > 0.5 ? 0.08 : 0)), x, y); });
  return toCanvas(f);
}

/** The Room of the Empty Throne. Everything but its floor and sky: walls, rose window, columns, dais, swords and throne. */
export function makeHall() {
  const W = 1000, H = 640, C = W / 2, G = H, f = new Fb(W, H);
  const ST = ramp("#05050f", "#0a0c1e", "#121730", "#1c2546", "#2a3860", "#3f5280", "#6078a6", "#90aace"), GD = ramp("#1c0e06", "#4a260a", "#8a5212", "#c98a22", "#f2c04a", "#ffeca0"), RD = ramp("#0c0208", "#2a0616", "#520c24", "#841832", "#b82c40", "#e85a52");
  const moonY = G - 200, RW = 92; // the rose window the moon stands in
  const inRose = (x: number, y: number) => Math.hypot(x - C, y - moonY) < RW;
  const inArch = (x: number, y: number) => { for (const k of [-1, 1]) for (const [d, w, top] of [[158, 32, 330], [272, 36, 350], [396, 38, 350]]) { const u = Math.abs(x - (C + k * d)), v = G - y; if (u < w && v > 74 && v < top - (u * u) / w * 1.25) return { u: x - (C + k * d), v, w, top }; } return null; };
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const v = G - y, d = Math.abs(x - C);
    if (v < 22) continue; // the live floor shows here
    if (inRose(x, y)) continue; const a = inArch(x, y);
    if (a) { const lead = Math.abs(a.u) < 1.2 || Math.abs((a.v % 46) - 0) < 1.3 || Math.abs(Math.abs(a.u) - a.w * 0.5) < 0.8; if (lead) f.set(x, y, tone(ST, 0.12, x, y)); continue; }
    const row = Math.floor(v / 15), bx = (x + (row % 2) * 17) % 34, joint = v % 15 < 1 || bx < 1, moon = clamp(1 - Math.hypot(x - C, (y - moonY) * 0.9) / 290);
    let li = 0.1 + moon * 0.5 + (fbm(x * 0.05, y * 0.05, 4) - 0.5) * 0.34 + (noise(row * 7.3, Math.floor((x + (row % 2) * 17) / 34) * 3.1) - 0.5) * 0.14 - clamp((v - 300) / 220) * 0.28;
    if (joint) li -= 0.16; else if (v % 15 === 14) li += 0.07;
    f.set(x, y, tone(ST, clamp(li), x, y));
  }
  const ringAt = (cx: number, cy: number, r0: number, r1: number, R: Ramp, k = 0) => { for (let y = Math.floor(cy - r1); y <= cy + r1; y++) for (let x = Math.floor(cx - r1); x <= cx + r1; x++) { const r = Math.hypot(x - cx, y - cy); if (r < r0 || r > r1) continue; const t = (r - r0) / (r1 - r0), a = Math.atan2(y - cy, x - cx); f.set(x, y, tone(R, clamp(0.42 + (t < 0.35 ? 0.4 : t > 0.8 ? -0.3 : 0) - Math.sin(a) * 0.2 + (k && Math.floor((a + 7) * k) % 2 ? -0.13 : 0)), x, y)); } };
  // rose window: stone rings, gold teeth, tracery of eyes
  ringAt(C, moonY, RW - 1, RW + 10, ST, 9); ringAt(C, moonY, RW + 10, RW + 15, GD, 24); ringAt(C, moonY, RW - 5, RW - 1, GD);
  for (let j = 0; j < 12; j++) { const a = (j / 12) * Math.PI * 2, c = Math.cos(a), s = Math.sin(a); f.line(C + c * 66, moonY + s * 66, C + c * (RW - 3), moonY + s * (RW - 3), px("#0a0c1e"), 3); f.line(C + c * 66 - 1, moonY + s * 66 - 1, C + c * (RW - 3) - 1, moonY + s * (RW - 3) - 1, px("#4a5c8c")); }
  ringAt(C, moonY, 64, 67, ST);
  for (let j = 0; j < 12; j++) { const a = ((j + 0.5) / 12) * Math.PI * 2, x = C + Math.cos(a) * (RW + 12), y = moonY + Math.sin(a) * (RW + 12); f.disc(x, y, 6, 6, (nx, ny, X, Y) => tone(GD, clamp(0.55 - ny * 0.4), X, Y)); f.disc(x, y, 3.4, 3.4, (nx, ny) => px(Math.hypot(nx, ny) < 0.4 ? "#12020a" : "#ff2446")); }
  // columns with gold collars, banners between them
  for (const k of [-1, 1]) for (const [d, w] of [[112, 15], [214, 17], [330, 20], [458, 22]]) {
    const cx = C + k * d;
    for (let v = 22; v < H; v++) for (let u = -w; u <= w; u++) { const t = u / w, y = G - v, fl = Math.cos(u * 1.35) * 0.09, side = -k * t; let li = 0.3 + side * 0.3 + Math.sqrt(1 - t * t) * 0.12 + fl + (noise(cx + u * 0.3, v * 0.08) - 0.5) * 0.16 - clamp((v - 280) / 260) * 0.25; if (side > 0.8) li += 0.22; if (Math.abs(t) > 0.96) li = 0.02; f.set(cx + u, y, tone(ST, clamp(li), cx + u, y)); }
    for (const [v0, hh, ex] of [[22, 12, 7], [36, 5, 4], [226, 6, 4], [340, 8, 6]]) for (let v = v0; v < v0 + hh; v++) for (let u = -w - ex; u <= w + ex; u++) { const t = u / (w + ex); f.set(cx + u, G - v, tone(GD, clamp(0.36 - k * t * 0.34 + (v === v0 + hh - 1 ? 0.3 : v === v0 ? -0.34 : 0) + (Math.abs(u) % 6 < 1 ? -0.12 : 0)), cx + u, G - v)); }
    f.disc(cx, G - 238, 9, 9, (nx, ny, X, Y) => tone(GD, clamp(0.55 - ny * 0.4 - nx * k * 0.2), X, Y)); lidEye(f, cx, G - 238, 7, 4);
  }
  for (const k of [-1, 1]) for (const d of [135, 191, 300, 362, 430]) { const cx = C + k * d; for (let v = 128; v < 318; v++) { const sw = Math.sin(v * 0.06 + d) * 1.5, w = 10, tail = v < 146 ? (146 - v) * 0.55 : 0; for (let u = -w; u <= w; u++) { if (tail && Math.abs(u) < tail) continue; const fold = Math.sin(u * 0.7 + v * 0.02) * 0.2; f.set(cx + u + sw, G - v, Math.abs(u) > w - 2 ? tone(GD, 0.5 + fold, cx + u, v) : tone(RD, clamp(0.34 + fold - k * u * 0.012), cx + u, v)); } } lidEye(f, cx + Math.sin(238 * 0.06 + d) * 1.5, G - 238, 7, 4); }
  // braziers
  return f;
}
/** The dais: stairs, twenty kings' swords and the throne, drawn apart from the wall so they can break differently. */
export function makeDais() {
  const W = 330, H = 250, C = W / 2, G = H - 1, f = new Fb(W, H);
  const ST = ramp("#04040c", "#0c0e20", "#181e38", "#283254", "#40507a", "#6478a4", "#9cb2d6", "#dcecff"), GD = ramp("#1c0e06", "#4a260a", "#8a5212", "#c98a22", "#f2c04a", "#ffeca0", "#fffbe0"), RD = ramp("#0c0208", "#2a0616", "#520c24", "#841832", "#b82c40", "#e85a52");
  // throne: a tall back like a pair of folded wings
  const s = new Sculpt(W, H), T: Record<number, [Ramp, number, number, number]> = { 1: [ST, 0.18, 0, 0.3], 2: [GD, 0.1, 0, 0.6], 3: [RD, 0.12, 6, 0.1] };
  s.poly([C - 34, G - 40, C - 44, G - 150, C - 26, G - 196, C, G - 222, C + 26, G - 196, C + 44, G - 150, C + 34, G - 40], 0, 1, 0, -0.2);
  s.poly([C - 22, G - 48, C - 29, G - 146, C - 16, G - 182, C, G - 200, C + 16, G - 182, C + 29, G - 146, C + 22, G - 48], 4, 3, 0, -0.35);
  s.mirror((k) => { const X = (v: number) => C + k * v;
    s.limb([[X(32), G - 40], [X(42), G - 110], [X(46), G - 158], [X(30), G - 204], [X(4), G - 234]], 6, 3, 10, 2);
    for (let j = 0; j < 7; j++) s.limb([[X(42 + j * 0.6), G - 92 - j * 14], [X(60 + j * 4), G - 108 - j * 18], [X(66 + j * 5.4), G - 134 - j * 20]], 6.5, 0.9, 4 - j * 0.4, j % 2 ? 1 : 2);
    s.limb([[X(24), G - 66], [X(46), G - 68], [X(58), G - 60]], 6, 5, 22, 2); s.ell(X(58), G - 60, 9, 9, 20, 10, 2); s.limb([[X(56), G - 54], [X(54), G - 40]], 6, 7, 14, 1);
  });
  s.ell(C, G - 50, 30, 9, 16, 10, 3); s.ell(C, G - 210, 12, 12, 14, 10, 2);
  const th = s.render(T, { rim: px("#6fa8ff"), top: 0.56, under: 0.16 }); lidEye(th, C, G - 210, 9, 6);
  f.blit(th, 0, 0);
  for (let j = 0; j < 5; j++) { const w = 74 + j * 21, y0 = G - 42 + j * 8.4; for (let y = Math.round(y0); y < y0 + 9; y++) for (let x = Math.round(C - w); x <= C + w; x++) { const top = y - y0 < 3, t = (x - C) / w, carpet = Math.abs(x - C) < 17 + j * 2.2; let li = (top ? 0.62 : 0.26) - Math.abs(t) * 0.3 + (noise(x * 0.12, y * 0.5 + j * 9) - 0.5) * 0.16; if (y - y0 < 1) li += 0.18; if (carpet) f.set(x, y, Math.abs(Math.abs(x - C) - (15 + j * 2.2)) < 1.4 ? tone(GD, li + 0.1, x, y) : tone(RD, li, x, y)); else f.set(x, y, tone(ST, clamp(li), x, y)); } }
  // twenty swords, each a little different
  for (let j = 0; j < 20; j++) { const k = j % 2 ? 1 : -1, n = j >> 1, x = C + k * (46 + n * 12.4 + (n % 2) * 3), y = G - 30 + Math.min(5, n) * 4.6 + (n % 3) * 2, L = 34 + ((j * 7) % 5) * 3.4, a = k * (0.05 + ((j * 5) % 4) * 0.045), dx = Math.sin(a), dy = -Math.cos(a), at = (q: number, o = 0) => [x + dx * q - dy * o, y + dy * q + dx * o] as const;
    for (let q = 0; q < L; q += 0.5) for (const o of [-1.6, -0.8, 0, 0.8, 1.6]) { const [X, Y] = at(q, o); f.set(X, Y, Math.abs(o) > 1.5 ? ST[0] : tone(ST, 0.55 + o * 0.24 + q / L * 0.2, X, Y)); }
    for (let o = -6; o <= 6; o += 0.5) for (const q of [L, L + 1, L + 2]) { const [X, Y] = at(q, o); f.set(X, Y, tone(GD, q === L ? 0.3 : 0.72 - Math.abs(o) * 0.05, X, Y)); }
    for (let q = L + 3; q < L + 12; q += 0.5) for (const o of [-1, 0, 1]) { const [X, Y] = at(q, o); f.set(X, Y, tone(RD, 0.4 + o * 0.2 + (Math.floor(q) % 3 ? 0.1 : -0.2), X, Y)); }
    const [X, Y] = at(L + 13); f.disc(X, Y, 2.6, 2.6, (nx, ny, a1, b1) => tone(GD, 0.6 - ny * 0.4, a1, b1)); }
  return f;
}
