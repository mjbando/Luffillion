/** What a bigger rank brings down with it: lightning, falling stars, stones circling the crest, and light drawn in before it all goes off. Painted on the same small canvas as the sparks. */
interface Bolt { pts: [number, number][]; arms: [number, number][][]; t: number }
interface Star { x: number; y: number; vx: number; vy: number; tail: [number, number][]; big: number }
export class Sky {
  private bolts: Bolt[] = []; private stars: Star[] = []; private motes: { a: number; r: number; v: number; s: number }[] = []; private jets: { x: number; t: number; w: number }[] = []; private t = 0; private near = 0;
  /** Stones around the crest, falling stars a second, and light drawn in a second. */
  stones = 0; fall = 0; pull = 0; dark = 0; private dim = 0;
  constructor(private tone: string, private at: () => { x: number; y: number; r: number }) {}
  private crooked(x0: number, y0: number, x1: number, y1: number, wide: number) { const n = Math.max(3, Math.round(Math.hypot(x1 - x0, y1 - y0) / 7)), L = Math.hypot(x1 - x0, y1 - y0) || 1; return Array.from({ length: n + 1 }, (_, i): [number, number] => { const k = i / n, o = (Math.random() - 0.5) * wide * Math.sin(k * 3.1416); return [x0 + (x1 - x0) * k - ((y1 - y0) / L) * o, y0 + (y1 - y0) * k + ((x1 - x0) / L) * o]; }); }
  /** Places are in CSS pixels, like the sparks. */
  strike(x0: number, y0: number, x1: number, y1: number, px = 3) { const pts = this.crooked(x0 / px, y0 / px, x1 / px, y1 / px, 26), arms = [0.35, 0.55, 0.7].map((k) => { const p = pts[Math.floor(pts.length * k)]; return this.crooked(p[0], p[1], p[0] + (Math.random() - 0.5) * 60, p[1] + 14 + Math.random() * 26, 12); }); this.bolts.push({ pts, arms, t: 0 }); }
  jet(x: number, w: number, px = 3) { this.jets.push({ x: x / px, t: 0, w: w / px }); }
  paint = (c: CanvasRenderingContext2D, W: number, H: number, dt: number, px: number) => {
    const o = this.at(), X = o.x / px, Y = o.y / px, R = o.r / px; this.t += dt; this.dim += (this.dark - this.dim) * Math.min(1, dt * 9);
    if (this.dim > 0.01) { c.globalAlpha = this.dim; c.fillStyle = "#010108"; c.fillRect(0, 0, W, H); }
    for (const j of this.jets) { j.t += dt / 1.5; if (j.t >= 1) continue; const up = Math.min(1, j.t * 5), k = 1 - j.t, h = H * up; for (const [w, a, tone] of [[j.w, 0.3, this.tone], [j.w * 0.55, 0.5, this.tone], [j.w * 0.2, 0.9, "#ffffff"]] as const) { c.globalAlpha = a * k; c.fillStyle = tone; const q = Math.max(1, Math.round(w * (0.5 + k / 2))); c.fillRect(Math.round(j.x - q / 2), Math.round(H - h), q, Math.ceil(h)); } } this.jets = this.jets.filter((j) => j.t < 1);
    if (Math.random() < this.fall * dt) { const v = 90 + Math.random() * 90; this.stars.push({ x: W * (0.25 + Math.random() * 1.1), y: -6, vx: -v * 0.62, vy: v, tail: [], big: Math.random() < 0.3 ? 3 : 2 }); }
    for (const s of this.stars) { s.tail.unshift([s.x, s.y]); if (s.tail.length > 16) s.tail.pop(); s.x += s.vx * dt; s.y += s.vy * dt; s.tail.forEach(([x, y], i) => { c.globalAlpha = 0.75 * (1 - i / 16) * Math.min(1, Math.max(0, (H * 0.62 - y) / 30)); c.fillStyle = i < 2 ? "#ffffff" : this.tone; const q = i < 3 ? s.big : i < 9 ? 2 : 1; c.fillRect(Math.round(x), Math.round(y), q, q); }); } this.stars = this.stars.filter((s) => s.y < H * 0.7);
    for (let i = this.pull * dt; i > Math.random(); i--) this.motes.push({ a: Math.random() * 6.283, r: R * (1.5 + Math.random() * 1.5), v: 0.5 + Math.random() * 0.6, s: Math.random() < 0.3 ? 2 : 1 });
    for (const m of this.motes) { m.v += dt * 2.6; m.r -= m.v * R * dt; m.a += dt * 1.1; c.fillStyle = m.s > 1 ? "#ffffff" : this.tone; for (let k = 0; k < 5; k++) { c.globalAlpha = 0.9 - k * 0.17; const r = m.r + k * m.v * 1.6; c.fillRect(Math.round(X + Math.cos(m.a - k * 0.012) * r), Math.round(Y + Math.sin(m.a - k * 0.012) * r), m.s, m.s); } } this.motes = this.motes.filter((m) => m.r > 3);
    this.near += ((this.stones ? 1 : 0) - this.near) * Math.min(1, dt * 2.2);
    for (let i = 0; i < this.stones; i++) for (let k = 9; k >= 0; k--) {
      const a = this.t * 1.15 + (i / this.stones) * 6.283 - k * 0.055, z = Math.sin(a), x = X + Math.cos(a) * R * 1.02 * this.near, y = Y + z * R * 0.3 * this.near + Math.cos(a) * R * 0.16; if (z < -0.12 && Math.abs(x - X) < R * 0.7) continue; const q = Math.round((z + 1) * 1.3 + 3);
      if (k) { c.globalAlpha = 0.5 * (1 - k / 10); c.fillStyle = this.tone; c.fillRect(Math.round(x), Math.round(y), 2, 2); continue; }
      c.globalAlpha = 1; for (let d = -q - 1; d <= q + 1; d++) { const w = q + 1 - Math.abs(d); c.fillStyle = "#05040f"; c.fillRect(Math.round(x) - w, Math.round(y) + d, w * 2 + 1, 1); if (Math.abs(d) > q) continue; const v = q - Math.abs(d); c.fillStyle = d < 0 ? "#ffffff" : this.tone; c.fillRect(Math.round(x) - v, Math.round(y) + d, v + 1, 1); c.fillStyle = this.tone; c.fillRect(Math.round(x) + 1, Math.round(y) + d, v, 1); }
    }
    for (const b of this.bolts) { b.t += dt / 0.42; const on = b.t < 0.18 || (b.t > 0.28 && b.t < 0.6) ? 1 : 0.35 * (1 - b.t); for (const [line, w] of [[b.pts, 5], ...b.arms.map((a) => [a, 3])] as [[number, number][], number][]) for (const [q, tone, al] of [[w + 2, this.tone, 0.35], [w - 1, this.tone, 0.9], [Math.max(1, w - 3), "#ffffff", 1]] as const) { c.fillStyle = tone; c.globalAlpha = Math.max(0, on * al); for (let i = 1; i < line.length; i++) { const [x0, y0] = line[i - 1], [x1, y1] = line[i], n = Math.ceil(Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0))) || 1; for (let k = 0; k < n; k += 1) c.fillRect(Math.round(x0 + ((x1 - x0) * k) / n - q / 2), Math.round(y0 + ((y1 - y0) * k) / n - q / 2), q, q); } } } this.bolts = this.bolts.filter((b) => b.t < 1);
    c.globalAlpha = 1;
  };
}
