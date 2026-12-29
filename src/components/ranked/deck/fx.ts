/** Light, sparks and scraps of foil behind the cards, painted small so every speck is a proper pixel. */
interface Bit { x: number; y: number; vx: number; vy: number; g: number; life: number; max: number; size: number; tone: string; spin: number; foil: boolean }
export class DeckFx {
  private c: CanvasRenderingContext2D; private raf = 0; private last = 0; private t = 0; private bits: Bit[] = []; private rings: { x: number; y: number; r: number; to: number; t: number; d: number; tone: string }[] = [];
  /** Rays behind everything: how strong they are now and where they are going. */
  rays = 0; aim = 0; tone = "#ffffff"; at = { x: 0.5, y: 0.45 }; drift = 0; /** Anything more a screen wants painted, over the sparks and under the flash. */ extra?: (c: CanvasRenderingContext2D, W: number, H: number, dt: number, px: number) => void; private flash = 0; private calm: boolean;
  constructor(private el: HTMLCanvasElement, private px = 3) { this.c = el.getContext("2d")!; this.calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches; this.size(); this.raf = requestAnimationFrame(this.frame); }
  size() { this.el.width = Math.ceil(this.el.clientWidth / this.px); this.el.height = Math.ceil(this.el.clientHeight / this.px); }
  stop() { cancelAnimationFrame(this.raf); }
  /** All places are in CSS pixels from the canvas corner. */
  burst(x: number, y: number, tones: readonly string[], n: number, speed: number, foil = false, up = 0.35) { if (this.calm) n = Math.ceil(n / 5); for (let i = 0; i < n; i++) { const a = Math.random() * 6.283, v = (0.25 + Math.random() * 0.75) * speed / this.px, max = 0.5 + Math.random() * (foil ? 1.5 : 0.8); this.bits.push({ x: x / this.px, y: y / this.px, vx: Math.cos(a) * v, vy: Math.sin(a) * v - (speed / this.px) * up, g: foil ? 70 : 110, life: max, max, size: foil ? 2 + Math.random() * 2 : 1 + Math.round(Math.random()), tone: tones[Math.floor(Math.random() * tones.length)], spin: Math.random() * 9, foil }); } }
  /** Sparks running off one spot, as the foil tears past it. */
  spray(x: number, y: number, tones: readonly string[], n = 3) { this.burst(x, y, tones, n, 210, false, 0.6); }
  ring(x: number, y: number, to: number, tone: string, d = 0.5) { this.rings.push({ x: x / this.px, y: y / this.px, r: 0, to: to / this.px, t: 0, d, tone }); }
  pop(k = 1) { this.flash = this.calm ? k * 0.3 : k; }
  private frame = (n: number) => {
    this.raf = requestAnimationFrame(this.frame); if (n - this.last < 15) return; const dt = Math.min(0.05, (n - this.last) / 1000), c = this.c, W = this.el.width, H = this.el.height; this.last = n; this.t += this.calm ? 0 : dt; this.rays += (this.aim - this.rays) * Math.min(1, dt * 5);
    c.clearRect(0, 0, W, H);
    if (this.rays > 0.01) {
      const X = this.at.x * W, Y = this.at.y * H, R = Math.hypot(W, H); c.fillStyle = this.tone;
      for (const [k, s, w, a] of [[12, 0.1, 0.13, 0.16], [9, -0.07, 0.1, 0.13], [7, 0.16, 0.05, 0.26]] as const) for (let i = 0; i < k; i++) { const q = (i / k) * 6.283 + this.t * s + k, wide = w * (0.7 + 0.3 * Math.sin(this.t * 1.3 + i * 2.1)); c.globalAlpha = a * this.rays; c.beginPath(); c.moveTo(X, Y); c.lineTo(X + Math.cos(q - wide) * R, Y + Math.sin(q - wide) * R); c.lineTo(X + Math.cos(q + wide) * R, Y + Math.sin(q + wide) * R); c.fill(); }
      const g = c.createRadialGradient(X, Y, 0, X, Y, R * 0.42); g.addColorStop(0, this.tone); g.addColorStop(1, "#0000"); c.globalAlpha = 0.5 * this.rays; c.fillStyle = g; c.fillRect(0, 0, W, H);
    }
    if (this.drift > 0 && !this.calm && Math.random() < this.drift * dt * 60) this.bits.push({ x: Math.random() * W, y: H + 2, vx: (Math.random() - 0.5) * 6, vy: -14 - Math.random() * 26, g: 0, life: 3, max: 3, size: 1, tone: Math.random() < 0.5 ? this.tone : "#ffffff", spin: 0, foil: false });
    for (const r of this.rings) { r.t += dt / r.d; const k = 1 - (1 - Math.min(1, r.t)) ** 3, q = k * r.to; c.globalAlpha = 1 - Math.min(1, r.t); c.fillStyle = r.tone; const N = Math.ceil(q * 5) + 8; for (let i = 0; i < N; i++) { const a = (i / N) * 6.283; c.fillRect(Math.round(r.x + Math.cos(a) * q), Math.round(r.y + Math.sin(a) * q), 2, 2); } } this.rings = this.rings.filter((r) => r.t < 1);
    for (const b of this.bits) { b.life -= dt; b.vy += b.g * dt; b.vx *= 1 - dt * (b.foil ? 2.2 : 1); if (b.foil) b.vy *= 1 - dt * 2.4; b.x += b.vx * dt; b.y += b.vy * dt; const k = b.life / b.max; if (k <= 0) continue; c.globalAlpha = Math.min(1, k * 2.4); c.fillStyle = b.foil && Math.sin(this.t * 11 + b.spin) > 0.6 ? "#ffffff" : b.tone; const h = b.foil ? Math.max(1, Math.abs(Math.sin(this.t * 8 + b.spin)) * b.size) : b.size; c.fillRect(Math.round(b.x), Math.round(b.y), Math.ceil(b.size), Math.ceil(h)); } this.bits = this.bits.filter((b) => b.life > 0 && b.y < H + 30);
    c.globalAlpha = 1; this.extra?.(c, W, H, this.calm ? 0 : dt, this.px);
    if (this.flash > 0.01) { c.globalAlpha = Math.min(1, this.flash); c.fillStyle = "#fff"; c.fillRect(0, 0, W, H); this.flash = Math.max(0, this.flash - dt * 3.4); } c.globalAlpha = 1;
  };
}
