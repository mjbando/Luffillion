/** Sparks, shockwaves, lightning and flying pieces, drawn on a small canvas so every pixel stays chunky. */
type Bit = { x: number; y: number; vx: number; vy: number; g: number; life: number; t: number; s: number; c: string };
type Shard = { img: HTMLCanvasElement; x: number; y: number; vx: number; vy: number; r: number; vr: number; t: number };
const CELL = 3, rnd = (a: number, b: number) => a + Math.random() * (b - a), any = <T,>(l: readonly T[]) => l[(Math.random() * l.length) | 0];
export class VoteFx {
  private g: CanvasRenderingContext2D; private raf = 0; private last = 0; private bits: Bit[] = []; private rings: { x: number; y: number; t: number; d: number; r: number; c: string }[] = []; private bolts: { p: [number, number][][]; t: number; c: string }[] = []; private shards: Shard[] = [];
  /** Colours of the embers that drift up from the bottom. */
  embers: readonly string[] = ["#ffd75e", "#ff8a4a"]; rate = 9; private due = 0; still = matchMedia("(prefers-reduced-motion: reduce)").matches;
  constructor(private c: HTMLCanvasElement) { this.g = c.getContext("2d")!; this.size(); this.raf = requestAnimationFrame(this.frame); }
  size() { const w = Math.ceil(this.c.clientWidth / CELL), h = Math.ceil(this.c.clientHeight / CELL); if (w !== this.c.width || h !== this.c.height) { this.c.width = w; this.c.height = h; } }
  stop() { cancelAnimationFrame(this.raf); }
  burst(x: number, y: number, tones: readonly string[], n = 40, v = 120, g = 160) { if (this.still) return; for (let i = 0; i < n; i++) { const a = rnd(0, 6.283), k = v * rnd(0.25, 1); this.bits.push({ x: x / CELL, y: y / CELL, vx: Math.cos(a) * k, vy: Math.sin(a) * k - v * 0.25, g, life: rnd(0.35, 1.1), t: 0, s: any([1, 1, 2, 2, 3]), c: any(tones) }); } }
  /** Paper and gold thrown up from both lower corners. */
  confetti(tones: readonly string[], n = 130) { if (this.still) return; const { width: w, height: h } = this.c; for (let i = 0; i < n; i++) { const s = i % 2; this.bits.push({ x: s ? w : 0, y: h * 0.86, vx: (s ? -1 : 1) * rnd(30, w * 0.85), vy: -rnd(h * 0.6, h * 1.45), g: h * 1.25, life: rnd(1.4, 2.6), t: 0, s: any([2, 2, 3]), c: any(tones) }); } }
  ring(x: number, y: number, c: string, r = 70, d = 0.5) { this.rings.push({ x: x / CELL, y: y / CELL, t: 0, d, r: r / CELL, c }); }
  bolt(x0: number, y0: number, x1: number, y1: number, c: string) {
    if (this.still) return; const line = (a: [number, number], b: [number, number], j: number): [number, number][] => { let p = [a, b]; for (let k = 0; k < 5; k++) { const q: [number, number][] = [p[0]]; for (let i = 1; i < p.length; i++) { const [ax, ay] = p[i - 1], [bx, by] = p[i]; q.push([(ax + bx) / 2 + rnd(-j, j), (ay + by) / 2 + rnd(-j, j)], p[i]); } p = q; j *= 0.55; } return p; };
    const a: [number, number] = [x0 / CELL, y0 / CELL], b: [number, number] = [x1 / CELL, y1 / CELL], j = Math.hypot(b[0] - a[0], b[1] - a[1]) * 0.16, main = line(a, b, j), p = [main]; for (let i = 0; i < 3; i++) { const s = any(main); p.push(line(s, [s[0] + rnd(-24, 24), s[1] + rnd(-20, 20)], 5)); } this.bolts.push({ p, t: 0, c });
  }
  /** Breaks a picture into pieces that fall off the screen. */
  shatter(img: CanvasImageSource, x: number, y: number, w: number, h: number, dir: number) {
    if (this.still) return; const W = Math.max(1, Math.round(w / CELL)), H = Math.max(1, Math.round(h / CELL)), whole = document.createElement("canvas"); whole.width = W; whole.height = H; whole.getContext("2d")!.drawImage(img, 0, 0, W, H); const nx = 9, ny = 8, cx = W / 2, cy = H / 2;
    for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { const a = Math.round((i * W) / nx), b = Math.round((j * H) / ny), pw = Math.max(1, Math.round(((i + 1) * W) / nx) - a), ph = Math.max(1, Math.round(((j + 1) * H) / ny) - b), c = document.createElement("canvas"); c.width = pw; c.height = ph; c.getContext("2d")!.drawImage(whole, a, b, pw, ph, 0, 0, pw, ph); this.shards.push({ img: c, x: x / CELL + a + pw / 2, y: y / CELL + b + ph / 2, vx: (a - cx) * rnd(1.4, 3) + dir * rnd(20, 90), vy: (b - cy) * rnd(1, 2.4) - rnd(20, 90), r: 0, vr: rnd(-7, 7), t: 0 }); }
  }
  private frame = (now: number) => {
    const dt = Math.min(0.05, (now - (this.last || now)) / 1000), { g, c } = this, W = c.width, H = c.height; this.last = now; g.clearRect(0, 0, W, H);
    if (!this.still) { this.due += dt * this.rate; while (this.due > 1) { this.due--; this.bits.push({ x: rnd(0, W), y: H + 2, vx: rnd(-6, 6), vy: -rnd(16, 46), g: -4, life: rnd(2, 5), t: 0, s: any([1, 1, 2]), c: any(this.embers) }); } }
    for (const s of this.shards) { s.t += dt; s.vy += 260 * dt; s.x += s.vx * dt; s.y += s.vy * dt; s.r += s.vr * dt; g.save(); g.translate(Math.round(s.x), Math.round(s.y)); g.rotate(Math.round(s.r * 4) / 4); g.imageSmoothingEnabled = false; g.drawImage(s.img, -s.img.width / 2, -s.img.height / 2); g.restore(); } this.shards = this.shards.filter((s) => s.y < H + 40);
    for (const r of this.rings) { r.t += dt; const k = Math.min(1, r.t / r.d), R = r.r * (1 - (1 - k) ** 3), th = Math.max(1, Math.round(5 * (1 - k))); g.fillStyle = k < 0.25 ? "#ffffff" : r.c; for (let i = 0, n = Math.max(12, Math.ceil(R * 4)); i < n; i++) { const a = (i / n) * 6.283; g.fillRect(Math.round(r.x + Math.cos(a) * R), Math.round(r.y + Math.sin(a) * R), th, th); } } this.rings = this.rings.filter((r) => r.t < r.d);
    for (const b of this.bolts) { b.t += dt; if (Math.random() < 0.25) continue; b.p.forEach((p, i) => { for (const [col, w] of i ? [[b.c, 1]] as const : [[b.c, 4], ["#ffffff", 2]] as const) { g.fillStyle = col; for (let k = 1; k < p.length; k++) { const [ax, ay] = p[k - 1], [bx, by] = p[k], n = Math.ceil(Math.hypot(bx - ax, by - ay)); for (let q = 0; q <= n; q++) g.fillRect(Math.round(ax + ((bx - ax) * q) / (n || 1) - w / 2), Math.round(ay + ((by - ay) * q) / (n || 1) - w / 2), w, w); } } }); } this.bolts = this.bolts.filter((b) => b.t < 0.17);
    for (const p of this.bits) { p.t += dt; p.vy += p.g * dt; p.vx *= 1 - 0.7 * dt; p.x += p.vx * dt; p.y += p.vy * dt; if (p.t > p.life * 0.7 && Math.random() < 0.4) continue; g.fillStyle = p.t < 0.06 ? "#ffffff" : p.c; g.fillRect(Math.round(p.x), Math.round(p.y), p.s, p.s); } this.bits = this.bits.filter((p) => p.t < p.life);
    this.raf = requestAnimationFrame(this.frame);
  };
}
