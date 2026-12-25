/*
 * A tiny software pixel renderer for the ranked lobby's painted scenes. Everything is drawn into one
 * small Uint32 framebuffer (about 1/4 of the screen's pixels) and put on screen in one go, so a whole
 * animated scene costs a single small canvas: no filters, no blended layers, no images to download.
 */
export type Ramp = readonly number[];

/** "#rrggbb" to a little-endian RGBA pixel. */
export function px(hex: string): number {
  const n = parseInt(hex.slice(1), 16);
  return (0xff000000 | ((n & 255) << 16) | (n & 0xff00) | (n >> 16)) >>> 0;
}
export const ramp = (...c: string[]): Ramp => c.map(px);

const B8 = [0, 32, 8, 40, 2, 34, 10, 42, 48, 16, 56, 24, 50, 18, 58, 26, 12, 44, 4, 36, 14, 46, 6, 38, 60, 28, 52, 20, 62, 30, 54, 22, 3, 35, 11, 43, 1, 33, 9, 41, 51, 19, 59, 27, 49, 17, 57, 25, 15, 47, 7, 39, 13, 45, 5, 37, 63, 31, 55, 23, 61, 29, 53, 21].map((v) => (v + 0.5) / 64 - 0.5);
/** Ordered-dither threshold in [-0.5, 0.5). */
export const bayer = (x: number, y: number) => B8[((y & 7) << 3) | (x & 7)];

/** Picks a colour from a ramp for t in 0..1, dithering between neighbours. */
export function tone(r: Ramp, t: number, x: number, y: number, amount = 0.9): number {
  const i = Math.round(t * (r.length - 1) + bayer(x, y) * amount);
  return r[i < 0 ? 0 : i >= r.length ? r.length - 1 : i];
}

export function seeded(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const h2 = (x: number, y: number) => {
  let h = Math.imul(x, 374761393) + Math.imul(y, 668265263);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
};
export function noise(x: number, y: number): number {
  const xi = Math.floor(x), yi = Math.floor(y), fx = x - xi, fy = y - yi;
  const u = fx * fx * (3 - 2 * fx), v = fy * fy * (3 - 2 * fy);
  const a = h2(xi, yi), b = h2(xi + 1, yi), c = h2(xi, yi + 1), d = h2(xi + 1, yi + 1);
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
}
export const fbm = (x: number, y: number, o = 4) => {
  let s = 0, a = 0.5, n = 0;
  for (let i = 0; i < o; i++) { s += noise(x, y) * a; n += a; a *= 0.5; x = x * 2.03 + 17; y = y * 2.03 + 9; }
  return s / n;
};

export const clamp = (v: number, a = 0, b = 1) => (v < a ? a : v > b ? b : v);
export const mixPx = (a: number, b: number, t: number) => {
  const k = (t * 256) | 0, j = 256 - k;
  return (0xff000000 | ((((a & 0xff00ff) * j + (b & 0xff00ff) * k) >>> 8) & 0xff00ff) | ((((a & 0xff00) * j + (b & 0xff00) * k) >>> 8) & 0xff00)) >>> 0;
};
export const addPx = (a: number, r: number, g: number, b: number) =>
  (0xff000000 | (Math.min(255, ((a >> 16) & 255) + b) << 16) | (Math.min(255, ((a >> 8) & 255) + g) << 8) | Math.min(255, (a & 255) + r)) >>> 0;

export class Fb {
  d: Uint32Array;
  constructor(public w: number, public h: number, buffer?: ArrayBufferLike) {
    this.d = buffer ? new Uint32Array(buffer) : new Uint32Array(w * h);
  }
  set(x: number, y: number, c: number) {
    x |= 0; y |= 0;
    if (x >= 0 && y >= 0 && x < this.w && y < this.h) this.d[y * this.w + x] = c;
  }
  get(x: number, y: number) { return x >= 0 && y >= 0 && x < this.w && y < this.h ? this.d[y * this.w + x] : 0; }
  rect(x: number, y: number, w: number, h: number, c: number) {
    for (let j = y | 0; j < y + h; j++) for (let i = x | 0; i < x + w; i++) this.set(i, j, c);
  }
  line(x0: number, y0: number, x1: number, y1: number, c: number, r = 0) {
    const n = Math.max(1, Math.ceil(Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0))));
    for (let i = 0; i <= n; i++) {
      const x = Math.round(x0 + ((x1 - x0) * i) / n), y = Math.round(y0 + ((y1 - y0) * i) / n);
      if (r) this.rect(x - (r >> 1), y - (r >> 1), r, r, c); else this.set(x, y, c);
    }
  }
  /** Hanging rope or chain between two points. */
  rope(x0: number, y0: number, x1: number, y1: number, sag: number, a: number, b = a) {
    const n = Math.ceil(Math.hypot(x1 - x0, y1 - y0));
    for (let i = 0; i <= n; i++) {
      const t = i / n;
      this.set(Math.round(x0 + (x1 - x0) * t), Math.round(y0 + (y1 - y0) * t + Math.sin(Math.PI * t) * sag), i % 3 === 0 ? b : a);
    }
  }
  disc(cx: number, cy: number, rx: number, ry: number, f: (nx: number, ny: number, x: number, y: number) => number | null) {
    for (let y = Math.floor(cy - ry); y <= cy + ry; y++) for (let x = Math.floor(cx - rx); x <= cx + rx; x++) {
      const nx = (x + 0.5 - cx) / rx, ny = (y + 0.5 - cy) / ry;
      if (nx * nx + ny * ny > 1) continue;
      const c = f(nx, ny, x, y);
      if (c !== null) this.set(x, y, c);
    }
  }
  blit(s: Fb, dx: number, dy: number) {
    dx = Math.round(dx); dy = Math.round(dy);
    for (let y = Math.max(0, -dy); y < s.h && y + dy < this.h; y++) {
      const o = (y + dy) * this.w + dx, q = y * s.w;
      for (let x = Math.max(0, -dx); x < s.w && x + dx < this.w; x++) { const c = s.d[q + x]; if (c) this.d[o + x] = c; }
    }
  }
  /** Dithered light pool: brightens what is already painted. */
  glow(cx: number, cy: number, r: number, red: number, green: number, blue: number, ry = r) {
    for (let y = Math.max(0, Math.floor(cy - ry)); y <= Math.min(this.h - 1, cy + ry); y++) for (let x = Math.max(0, Math.floor(cx - r)); x <= Math.min(this.w - 1, cx + r); x++) {
      const nx = (x - cx) / r, ny = (y - cy) / ry, q = 1 - Math.sqrt(nx * nx + ny * ny);
      if (q <= 0) continue;
      const k = Math.round((q * q + bayer(x, y) * 0.12) * 6) / 6;
      if (k <= 0) continue;
      const i = y * this.w + x;
      if (this.d[i]) this.d[i] = addPx(this.d[i], red * k, green * k, blue * k);
    }
  }
  outline(c: number) {
    const src = this.d.slice();
    for (let y = 0; y < this.h; y++) for (let x = 0; x < this.w; x++) {
      const i = y * this.w + x;
      if (src[i]) continue;
      if ((x > 0 && src[i - 1]) || (x < this.w - 1 && src[i + 1]) || (y > 0 && src[i - this.w]) || (y < this.h - 1 && src[i + this.w])) this.d[i] = c;
    }
  }
}

export interface Tentacle { x: number; y: number; len: number; r: number; a: number; curl: number; side: 1 | -1; phase: number }
const FLESH = ramp("#03100f", "#08211f", "#0f3835", "#195349", "#2b7763", "#4c9f80", "#86cba0", "#c9f0c4");
const SUCK = ramp("#1a3a30", "#7fb596", "#dff3cf", "#fbffe9");
/** One muscular, curling kraken arm. `s` 0..1 is how far it has risen. */
export function drawTentacle(f: Fb, t: Tentacle, time: number, hide = 1) {
  let x = t.x, y = t.y, a = t.a + Math.sin(time * 0.9 + t.phase) * 0.05;
  const n = Math.round(t.len * hide);
  let nextSuck = t.r * 0.9;
  const sucks: [number, number, number, number][] = [];
  for (let i = 0; i < n; i++) {
    const s = i / n, r = Math.max(1.1, t.r * Math.pow(1 - s, 0.72));
    a += t.side * (t.curl * (0.15 + 2.6 * s * s * s) * (1 + 0.16 * Math.sin(time * 1.1 + t.phase + s * 3)) - 0.0065 * Math.sin(s * 5 + time * 0.8 + t.phase) * (1 - s));
    x += Math.cos(a); y += Math.sin(a);
    const nx = -Math.sin(a), ny = Math.cos(a);
    for (let k = -r; k <= r; k += 0.5) {
      const v = k / r, xx = Math.round(x + nx * k), yy = Math.round(y + ny * k);
      // Light comes from the moon: up and toward the middle of the scene.
      const li = 0.5 + 0.46 * (nx * v * -t.side * 0.9 + ny * v * -0.75) + 0.12 * Math.sqrt(Math.max(0, 1 - v * v));
      const spot = noise(i * 0.16 + t.phase * 9, k * 0.42 + 40) > 0.66 ? -0.16 : 0;
      const ring = i % Math.max(3, Math.round(r * 0.5)) === 0 ? -0.07 : 0;
      f.set(xx, yy, tone(FLESH, clamp(li + spot + ring), xx, yy, 0.8));
    }
    // Suckers down the inner edge.
    if (i >= nextSuck && r > 1.8) { sucks.push([x - nx * r * 0.5 * -t.side * -1, y - ny * r * 0.5 * -t.side * -1, r * 0.34, a]); nextSuck = i + r * 0.95 + 1; }
  }
  for (const [sx, sy, r] of sucks) {
    const q = Math.max(1, r);
    f.disc(sx + 0.5, sy + 0.5, q + 0.4, q + 0.4, (nx, ny) => { const d = nx * nx + ny * ny; return SUCK[d > 0.72 ? 1 : d > 0.34 ? (ny < 0 ? 3 : 2) : q > 1.6 ? 0 : 2]; });
  }
}

/** Runs `draw` about `fps` times a second while the canvas is on screen and the tab is visible. */
export function runScene(canvas: HTMLCanvasElement, fps: number, setup: (w: number, h: number) => { fb: Fb; draw: (t: number) => void }, scaleFor: (cssW: number) => number) {
  const ctx = canvas.getContext("2d");
  if (!ctx) return () => undefined;
  const still = window.matchMedia("(prefers-reduced-motion: reduce)");
  let scene: ReturnType<typeof setup> | null = null, img: ImageData | null = null;
  let raf = 0, cost = 0, last = -1e9, seen = true, key = "", timer = 0;
  const paint = (t: number) => {
    if (!scene || !img) return;
    scene.draw(t);
    img.data.set(new Uint8ClampedArray(scene.fb.d.buffer));
    ctx.putImageData(img, 0, 0);
  };
  const size = () => {
    const box = canvas.getBoundingClientRect(), s = scaleFor(box.width);
    const w = Math.ceil(box.width / s), h = Math.ceil(box.height / s);
    if (w < 8 || h < 8 || key === `${w}x${h}`) return;
    key = `${w}x${h}`;
    canvas.width = w; canvas.height = h;
    scene = setup(w, h); img = ctx.createImageData(w, h);
    paint(last > 0 ? last / 1000 : 2);
  };
  const loop = (now: number) => {
    raf = 0;
    if (!seen || document.hidden || still.matches) return;
    // Anything behind an open window holds still, so the window in front gets all the time.
    const open = document.querySelectorAll("[data-void-window]");
    if (open.length && !open[open.length - 1].contains(canvas)) { raf = requestAnimationFrame(loop); return; }
    // On a slow device the scene draws less often, so scrolling and buttons always stay smooth.
    if (now - last >= Math.max(1000 / fps, cost * 4) - 4) { last = now; const a = performance.now(); paint(now / 1000); cost = cost * 0.8 + (performance.now() - a) * 0.2; }
    raf = requestAnimationFrame(loop);
  };
  const wake = () => { if (!raf) raf = requestAnimationFrame(loop); };
  const io = new IntersectionObserver((e) => { seen = e[0].isIntersecting; if (seen) wake(); });
  const ro = new ResizeObserver(() => { window.clearTimeout(timer); timer = window.setTimeout(size, key ? 120 : 0); });
  size(); io.observe(canvas); ro.observe(canvas);
  document.addEventListener("visibilitychange", wake); still.addEventListener("change", wake);
  wake();
  return () => {
    cancelAnimationFrame(raf); window.clearTimeout(timer); io.disconnect(); ro.disconnect();
    document.removeEventListener("visibilitychange", wake); still.removeEventListener("change", wake);
  };
}
