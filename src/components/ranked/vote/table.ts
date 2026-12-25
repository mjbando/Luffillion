import { Stage, bayer, clamp, hump, inC, lerp, noise, outBack, outC, rgb, rnd, seg, TAU, type P } from "../../chest-show/stage";
/** The strait two rival ships meet in, and the coin that settles it when their captains disagree. */
export interface TableState {
  phase: "meet" | "vote" | "reveal" | "gather" | "spin" | "won";
  /** Seconds into this phase. */
  t: number;
  /** What is in the draw, in order, and which one of them comes out. */
  pool: string[]; win: number; tone: string; tones: string[];
  /** Where each card lay when it was picked up, in screen pixels. */
  from: { x: number; y: number; w: number }[];
}
const R = 52, sin = Math.sin, cos = Math.cos, abs = Math.abs, PI = Math.PI;
/** The coin's own clock, in seconds after it is thrown. */
export const COIN = { peak: 1.7, slam: 3.1, edge: 3.47, clack: 4.5 };
export class Table {
  s: Stage; covers = new Map<string, HTMLImageElement>();
  constructor(canvas: HTMLCanvasElement, props: HTMLImageElement) { this.s = new Stage(canvas, props, props); }
  get scale() { return this.s.canvas.clientWidth / this.s.W || 1; }
  /** How far the view has followed the coin up. */
  private climb(o: TableState) { if (o.phase !== "spin") return 0; const t = o.t; return t < COIN.peak ? outC(seg(t, 0.05, COIN.peak)) : t < 2.25 ? 1 : 1 - inC(seg(t, 2.25, COIN.slam)); }
  draw(o: TableState) {
    const s = this.s, { W, H, cx, g } = s, up = this.climb(o), y0 = Math.round(up * H * 1.5), sea = Math.round(H * 0.7), t = o.t, spin = o.phase === "spin", won = o.phase === "won";
    g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1; g.globalCompositeOperation = "source-over";
    const top = H * 1.5, tall = Math.round(H * 2.5);
    s.put(s.dots("sky", W + 16, tall, (x, y) => { const v = y / tall, u = (x - 8) / W, seam = 0.5 + (0.5 - v) * 0.16 + (noise(y * 0.045, 3) - 0.5) * 0.05, red = u < seam, d = abs(u - seam), n = noise(x * 0.03, y * 0.05) * 0.6 + noise(x * 0.1, y * 0.12, 2) * 0.4, k = clamp(v * 0.95 + (n - 0.5) * 0.5 - d * 0.35 + (d < 0.03 ? 0.2 : 0)), L = red ? REDS : BLUES; return L[clamp(Math.floor(k * 6 + bayer(x, y)), 0, 6)]; }), -8, y0 - top);
    for (let i = 0; i < 120; i++) { const y = rnd(i, 2) * H * 1.7 - top + y0; if (y < -4 || y > H) continue; const b = sin(s.now * (1 + rnd(i, 3) * 3) + i); if (i % 11 === 0) s.star(rnd(i, 1) * W, y, 2 + b, "#ffffff"); else s.rect(rnd(i, 1) * W, y, 1, 1, i % 3 ? "#ffffff" : "#ffe9a8", b > -0.4 ? 0.9 : 0.35); }
    // the moon waits at the top of the throw
    const my = y0 - top + H * 0.46; if (my > -120) { s.glow(cx, my, 150, "#ffd98a", 0.55); s.disc(cx, my, 74, "#fff3cc"); s.put(s.dots("moon", 151, 151, (x, y) => { const X = x - 75, Y = y - 75, d = Math.hypot(X, Y); if (d > 74) return null; const c = noise(x * 0.07, y * 0.07) * 0.7 + noise(x * 0.2, y * 0.2, 5) * 0.3, v = 0.95 - d / 200 - (c > 0.6 ? 0.3 : 0) - (X + Y) / 420; return MOON[clamp(Math.floor(v * 4 + bayer(x, y)), 0, 4)]; }), cx - 75, my - 75); }
    if (up > 0.02) for (let l = 0; l < 3; l++) for (let p = 0; p < 3; p++) for (let i = 0; i < Math.ceil(W / 13) + 6; i++) { const f = 1 + l * 0.35, x = (((i * 13 + s.now * (4 + l * 5) * (l % 2 ? -1 : 1)) % (W + 78)) + W + 78) % (W + 78) - 39, r = 11 + rnd(i, l) * 10, y = (up * H * 1.5 - H * (0.42 + l * 0.2)) * f + rnd(i, l + 5) * 9 + (noise(i * 0.5, l) - 0.5) * 34; if (y < -40 || y > H + 40) continue; s.disc(x - p * 2, y - p * 3, r - p * 3.6, (x < cx ? ["#3a0e28", "#7a2440", "#d8707a"] : ["#0e1e54", "#24468f", "#7ab0ee"])[p]); if (!p) s.disc(x, y + 9, r * 0.9, x < cx ? "#3a0e28" : "#0e1e54"); }
    if (y0 < H) this.strait(o, y0, sea);
    // speed, on the way up and on the way down
    if (spin) { const fast = t < 1.2 ? 1 - t / 1.2 : t > 2.45 && t < COIN.slam ? seg(t, 2.45, 2.9) : 0; if (fast > 0) for (let i = 0; i < 46; i++) { const x = rnd(i, 1) * W, L = 24 + rnd(i, 2) * 60, d = t < 1.2 ? 1 : -1, y = (((rnd(i, 3) * (H + 120) + d * s.now * 900) % (H + 120)) + H + 120) % (H + 120) - 60; if (abs(x - cx) > 34) s.rect(x, y, 1, L, "#ffffff", fast * 0.6); } }
    if (o.phase === "gather") this.mint(o); if (spin) this.toss(o); if (won) this.poster(o);
  }
  /** Sea, the two ships, and the barrelhead between them. */
  private strait(o: TableState, y0: number, sea: number) {
    const s = this.s, { W, H, cx } = s, now = s.now, near = o.phase === "gather" || o.phase === "spin";
    for (let r = 0; r < 9; r++) { const y = sea - 6 + r * (H - sea) / 7 + y0, a = 2 + r * 0.7; for (let x = 0; x < W; x += 2) { const w = sin(x * (0.05 - r * 0.003) + now * (0.9 + r * 0.16) + r * 1.9) * a, l = x < cx; s.rect(x, y + w, 2, H - y - w + 4, (l ? SEAR : SEAB)[Math.min(4, r >> 1)]); if (sin(x * 0.14 + r * 3 + now * 1.4) > 0.55) s.rect(x, y + w, 2, 1, l ? "#ff9a86" : "#8accff"); } }
    for (const d of [-1, 1]) { const x = cx + d * W * (W > H ? 0.5 : 0.56), y = sea + 16 + sin(now * 1.1 + d) * 2.5 + y0; s.put(this.ship(d < 0), x - 90, y - 176); s.glow(x - d * 40, y - 58, 34 + sin(now * 7 + d) * 2, "#ffb03a", 0.8); }
    for (let r = 6; r < 9; r++) { const y = sea + 4 + (r - 5) * (H - sea) / 5 + y0; for (let x = 0; x < W; x += 2) { const w = sin(x * 0.045 + now * 1.5 + r * 2.2) * 3, l = x < cx; s.rect(x, y + w, 2, H - y + 8, l ? "#2a0a20" : "#081a48"); s.rect(x, y + w, 2, 1, l ? "#c2485a" : "#3f7fd0"); } }
    if (near) { const k = o.phase === "gather" ? outBack(seg(o.t, 0, 0.4)) : 1, y = lerp(H + 60, H * 0.84, k) + y0 + this.hit(o); s.put(this.barrel(), cx - 80, y - 12); }
  }
  private hit(o: TableState) { return o.phase === "spin" ? hump(seg(o.t, COIN.slam, COIN.slam + 0.16)) * 7 + hump(seg(o.t, COIN.clack, COIN.clack + 0.12)) * 3 : 0; }
  private ship(red: boolean) {
    const A = (red ? ["#1a0508", "#3a0c12", "#6a1a1e", "#a8342e", "#f07a5a"] : ["#050c22", "#0c1e48", "#1a3a7c", "#2f64b8", "#7ab8f8"]).map(rgb), D = ["#120806", "#2a140c", "#4a2614", "#7a4422", "#b8763a", "#ffd98a"].map(rgb);
    return this.s.dots(`ship${red}`, 180, 190, (x0, y) => {
      const x = red ? x0 : 179 - x0, n = noise(x * 0.2, y * 0.4) - 0.5, sail = (cx: number, y1: number, y2: number, w: number) => { const k = (y - y1) / (y2 - y1); if (k < 0 || k > 1) return -1; const e = w * (0.84 + 0.16 * sin(k * PI)), u = (x - cx - sin(k * PI) * 7) / e; return abs(u) < 1 ? 0.62 - u * 0.4 - (k > 0.93 || k < 0.05 ? 0.3 : 0) + n * 0.35 + (Math.floor((x - cx) / 13) % 2 ? 0.05 : -0.05) : -1; };
      const cross = (cx: number, cy: number, r: number) => { const d = Math.hypot(x - cx, y - cy); return d < r ? (d > r - 3 ? 2 : abs(abs(x - cx) - abs(y - cy)) < 2.4 ? 2 : 1) : 0; }; const m = cross(66, 74, 17); 
      if (x > 128 && y > 118 - (x - 128) * 0.7 && y < 123 - (x - 128) * 0.7 && x < 178) return D[3]; // bowsprit
      const hullTop = 128 - Math.max(0, x - 96) * 0.16 - Math.max(0, 40 - x) * 0.3, hullEnd = 146 - Math.max(0, y - 132) * 0.55;
      if (y > hullTop && x < hullEnd && y < 188) { const v = (y - hullTop) / 60; if (y < hullTop + 4) return D[5]; if (y > hullTop + 20 && y < hullTop + 24) return D[4]; if (y > hullTop + 28 && y < hullTop + 38 && x % 24 > 7 && x % 24 < 18) return x % 24 > 9 && x % 24 < 16 && y > hullTop + 30 ? D[0] : D[4]; return D[clamp(Math.floor((0.7 - v * 0.5 + n * 0.5 - (Math.floor(y - hullTop) % 9 === 0 ? 0.3 : 0)) * 4 + bayer(x, y) * 0.8), 0, 4)]; }
      if (m) return m === 2 ? D[5] : A[0]; for (const q of [[66, 46, 110, 42], [66, 8, 40, 30], [116, 66, 114, 22]] as const) { const v = sail(q[0], q[1], q[2], q[3]); if (v >= 0) return A[clamp(Math.floor(v * 4 + bayer(x, y)), 0, 4)]; }
      if ((abs(x - 66) < 2.4 || abs(x - 116) < 1.8) && y > (x < 90 ? 2 : 58) && y < 134) return D[x % 2 ? 3 : 2]; if (y > 40 && y < 43 && x > 22 && x < 110) return D[3];
      const rope = (ax: number, ay: number, bx: number, by: number) => { const k = (x - ax) / (bx - ax); return k > 0 && k < 1 && abs(y - lerp(ay, by, k)) < 0.7; }; return rope(66, 4, 176, 86) || rope(10, 118, 66, 20) ? D[2] : null;
    });
  }
  private barrel() { const D = ["#1a0c08", "#3a1c0e", "#643416", "#9a5a26", "#d08a44", "#ffd08a"].map(rgb), G = ["#4a2207", "#a8641a", "#ffd24a"].map(rgb); return this.s.dots("barrel", 160, 90, (x, y) => { const X = x - 80, e = Math.hypot(X / 74, (y - 15) / 13); if (e < 1) { const r = Math.hypot(X / 74, (y - 15) / 13); return r > 0.9 ? G[y < 15 ? 1 : 2] : r > 0.85 ? D[0] : D[clamp(Math.floor((0.66 - r * 0.2 + (noise(x * 0.05, y * 0.9) - 0.5) * 0.6 - (Math.floor((X + 80) / 19) !== Math.floor((X + 79) / 19) ? 0.5 : 0)) * 5 + bayer(x, y) * 0.7), 0, 5)]; } if (y < 15) return null; const w = 74 + sin((y - 15) / 60) * 5, u = X / w; if (abs(u) > 1 || y < 15 + 13 * Math.sqrt(1 - Math.min(1, (X / 74) ** 2))) return null; const by = y - 13 * Math.sqrt(1 - Math.min(1, u * u)); if (by > 24 && by < 32) return G[clamp(Math.floor((1 - abs(u + 0.3)) * 2 + bayer(x, y) * 0.8), 0, 2)]; return D[clamp(Math.floor((0.8 - abs(u + 0.3) * 0.7 - (Math.floor(Math.asin(u) * 7) !== Math.floor(Math.asin(Math.max(-1, u - 0.014)) * 7) ? 0.4 : 0) + (noise(x * 0.5, y * 0.06) - 0.5) * 0.4) * 4 + bayer(x, y) * 0.8), 0, 4)]; }); }
  /** One face of the coin: a struck rim around the old picture of the mode. */
  private face(id: string) {
    const img = this.covers.get(id); return this.s.keep(`face${id}${img ? 1 : 0}`, R * 2 + 1, R * 2 + 1, (g, w) => {
      const c = document.createElement("canvas"); c.width = 150; c.height = 88; const q = c.getContext("2d")!; if (img) q.drawImage(img, 0, 0); const px = q.getImageData(0, 0, 150, 88).data, d = g.createImageData(w, w);
      for (let y = 0; y < w; y++) for (let x = 0; x < w; x++) { const X = x - R, Y = y - R, r = Math.hypot(X, Y), i = (y * w + x) * 4; let v: readonly number[] | null = null; if (r > R + 0.3) continue; const a = Math.atan2(Y, X), lit = (-X - Y * 1.3) / R; if (r > R - 1) v = GOLD[0]; else if (r > 42) { const bead = r > 44.5 && r < 48.5 && Math.hypot(sin(a * 18) * 3, r - 46.5) < 2 ? 0.35 : 0; v = GOLD[clamp(Math.floor((0.5 + lit * 0.3 + bead - (r < 43.4 || (r > 49.4 && Math.floor((a / TAU) * 72 + 72) % 2) ? 0.3 : 0)) * 5 + bayer(x, y) * 0.8), 0, 5)]; } else { const u = clamp(Math.round(75 + X * 1.03), 0, 149), z = clamp(Math.round(44 + Y * 1.03), 0, 87), j = (z * 150 + u) * 4; v = [px[j], px[j + 1], px[j + 2]]; } d.data[i] = v[0]; d.data[i + 1] = v[1]; d.data[i + 2] = v[2]; d.data[i + 3] = 255; } g.putImageData(d, 0, 0);
    });
  }
  /** Turned about a level axis when thrown, about an upright one when it spins on its edge. */
  private coin(x: number, y: number, z: number, a: number, A: string, B: string, upright = false, heat = 0) {
    const s = this.s, g = s.g, c = cos(a), k = Math.max(0.03, abs(c)), th = Math.max(1, Math.round(abs(sin(a)) * 9 * z)), face = this.face(c >= 0 ? A : B), n = R * z, dir = sin(a) * c > 0 ? 1 : -1;
    for (let i = th; i > 0; i--) { const q = Math.max(1, n * k), col = i % 2 ? "#7a4210" : "#b87420", dx = upright ? i * dir : 0, dy = upright ? 0 : i * dir; if (upright) s.g.fillStyle = col; g.fillStyle = i === th ? "#2a1204" : col; for (let j = -Math.round(n); j <= n; j++) { const w = Math.sqrt(Math.max(0, 1 - (j / n) ** 2)) * (upright ? q : n), r = Math.floor(j * 0.7) % 2; if (r) g.fillStyle = i === th ? "#2a1204" : col; else g.fillStyle = i === th ? "#2a1204" : "#e0a030"; if (upright) g.fillRect(Math.round(x + dx - w), Math.round(y + j), Math.max(1, Math.round(w * 2)), 1); else g.fillRect(Math.round(x - Math.sqrt(Math.max(0, 1 - (j / n) ** 2)) * n), Math.round(y + dy + j * k), Math.round(Math.sqrt(Math.max(0, 1 - (j / n) ** 2)) * n * 2), 1); } }
    const w = Math.round((upright ? n * k : n) * 2), h = Math.round((upright ? n : n * k) * 2); g.drawImage(face, Math.round(x - w / 2), Math.round(y - h / 2), w, h);
    if (k > 0.9) s.glow(x, y, n * 1.5, "#ffd75e", (k - 0.9) * 5); if (heat > 0) { s.glow(x, y, n * 1.9, "#ff8a2a", heat); s.add(() => s.disc(x, y, n, "#ffb060", heat * 0.8)); }
    const gl = (s.now * 1.3) % 1; if (k > 0.5) s.star(x - w * 0.32, y - h * 0.34, hump(gl) * 7, "#ffffff");
  }
  /** The picks fly in and are struck into a single coin. */
  private mint(o: TableState) {
    const s = this.s, { H, cx, g } = s, t = o.t, y = H * 0.46, k = inC(seg(t, 0, 0.5)), f = 1 / this.scale; s.fill("#04041a", 0.45 * seg(t, 0, 0.4));
    if (t < 0.5) o.pool.forEach((id, i) => { const c = this.covers.get(id), p = o.from[i]; if (!c || !p) return; const w = lerp(p.w * f, 92, k), h = w * 88 / 150, x = lerp(p.x * f, cx + (o.pool.length > 1 ? (i % 2 ? 1 : -1) * 22 * (1 - k) : 0), k), Y = lerp(p.y * f, y, k) - hump(k) * 22; g.save(); g.translate(Math.round(x), Math.round(Y)); g.rotate((i % 2 ? 1 : -1) * k * PI * (o.pool.length > 1 ? 1 : 2)); g.fillStyle = "#ffdf78"; g.fillRect(-w / 2 - 3, -h / 2 - 3, w + 6, h + 6); g.drawImage(c, -w / 2, -h / 2, w, h); g.restore(); for (let q = 0; q < 8; q++) s.rect(x + (rnd(q, i) - 0.5) * w, Y + rnd(q, 5) * 24, 2, 2, o.tones[i], 1 - rnd(q, 7) * 0.6); });
    else { const u = t - 0.5; if (o.pool.length > 1) { this.coin(cx, y + sin(u * 40) * 3 * (1 - seg(u, 0, 0.3)), 1 + hump(seg(u, 0, 0.2)) * 0.3, 0, o.pool[0], o.pool[1], false, 1 - seg(u, 0.05, 0.45)); s.shock(t, 0.5, 0.6, cx, y, 200, "#ffd75e", 6); s.shock(t, 0.56, 0.6, cx, y, 140, "#ffffff", 4); s.spray(t, 0.5, 90, 3, { x: cx, y, v: [80, 330], g: 420, life: [0.3, 0.9] }, (x, Y, q, i) => s.rect(x, Y, q < 0.4 ? 3 : 2, q < 0.4 ? 3 : 2, ["#ffffff", "#ffd75e", "#ff8a2a"][Math.min(2, Math.floor(q * 3 + (i % 2) * 0.4))])); s.flash("#ffe9b0", 1 - seg(t, 0.5, 0.7)); }
      else { const c = this.covers.get(o.pool[0]), w = 92 - 32 * inC(seg(u, 0, 0.45)), h = w * 0.587; if (c) { g.fillStyle = "#ffdf78"; g.fillRect(Math.round(cx - w / 2 - 3), Math.round(y - h / 2 - 3), Math.round(w + 6), Math.round(h + 6)); g.drawImage(c, Math.round(cx - w / 2), Math.round(y - h / 2), Math.round(w), Math.round(h)); } s.gather(t, 0.45, 1, 50, 6, cx, y, [60, 150], (x, Y, q, i) => s.rect(x, Y, 2, 2, i % 2 ? o.tone : "#ffffff")); } }
  }
  private toss(o: TableState) {
    const s = this.s, { W, H, cx } = s, t = o.t, rest = H * 0.84 - 40, slow = seg(t, 1.5, 1.7) * (1 - seg(t, 2.2, 2.4)), n = o.pool.length, a = (i: number) => o.pool[((i % n) + n) % n];
    s.fill("#04041a", 0.45 * (1 - this.climb(o)) * (t < 1 ? 1 : 0.5));
    if (t < COIN.slam) {
      // six turns up, one long one at the top, six down
      const turns = t < 1.5 ? 6 * (1 - (1 - t / 1.5) ** 1.5) : t < 2.4 ? 6 + ((t - 1.5) / 0.9) : 7 + 6 * ((t - 2.4) / 0.7) ** 1.4, half = Math.floor(turns * 2 + 0.5), y = t < 0.3 ? lerp(H * 0.46, H * 0.4, outC(t / 0.3)) + 14 * hump(t / 0.12) : t < 2.45 ? H * 0.42 + sin(t * 2) * 4 : lerp(H * 0.42, rest, inC(seg(t, 2.45, COIN.slam))), z = 1 + slow * 0.32;
      for (let q = 1; q < 5; q++) if (!slow) s.disc(cx, y + (t < 1.5 ? 1 : -1) * q * 15, R * (0.9 - q * 0.15), "#ffd75e", 0.16);
      this.coin(cx, y, z, turns * TAU, a(half - (half % 2)), a(half - (half % 2) + 1)); if (slow > 0) { s.ring(cx, y, 84, 84, "#fff0b0", { dash: 40, a: slow }); for (let i = 0; i < 10; i++) { const q = (s.now * 0.5 + rnd(i, 1)) % 1, d = rnd(i, 2) * TAU; s.star(cx + cos(d) * (66 + q * 50), y + sin(d) * (66 + q * 50), 4 * hump(q), i % 2 ? "#ffffff" : "#ffe08a"); } }
      s.shock(t, 0, 0.5, cx, H * 0.46, 150, "#ffd75e", 5); s.spray(t, 0, 40, 8, { x: cx, y: H * 0.5, dir: PI / 2, wide: 1.4, v: [90, 260], life: [0.3, 0.7] }, (x, Y, k, i) => s.rect(x, Y, 2, 2, i % 2 ? "#ffd75e" : "#ffffff"));
    } else {
      const A = o.pool[o.win], B = o.pool[(o.win + 1) % n], hop = seg(t, COIN.slam, COIN.edge), q = seg(t, COIN.edge, COIN.clack), fall = seg(t, COIN.clack, COIN.clack + 0.09); let x = cx, y = rest;
      if (t < COIN.edge) { x = cx - sin(hop * PI) * 10; y = rest - 44 * hump(hop); this.coin(x, y, 1, (3 + hop * 3) * PI, B, A); }
      // it slows until the wrong face is almost settled, then drops over onto the other
      else { const turn = 11 * (1 - (1 - q) ** 2.1), ang = turn * PI + PI + (q < 1 ? sin(q * 60) * 0.03 : 0); x = cx + sin(q * 9) * 15 * (1 - q); this.coin(x, y + fall * 0, 1 + hump(fall) * 0.14, fall > 0 ? 0 : ang + (q > 0.93 ? (q - 0.93) * 3 : 0), A, B, true); s.g.globalAlpha = 0.45; s.g.fillStyle = "#1a0804"; s.g.fillRect(Math.round(x - 24), Math.round(rest + 51), 48, 3); s.g.globalAlpha = 1; }
      s.shock(t, COIN.slam, 0.6, cx, rest + 42, W * 0.55, "#ffffff", 6, 0.28); s.shock(t, COIN.slam + 0.08, 0.6, cx, rest + 42, W * 0.42, "#ffd75e", 5, 0.28); s.spray(t, COIN.slam, 60, 4, { x: cx, y: rest + 40, wide: 2.6, v: [90, 300], g: 520, life: [0.4, 0.9] }, (X, Y, k, i) => (i % 4 ? s.rect(X, Y, 2, 2, ["#d08a44", "#ffd24a", "#ffffff"][i % 3]) : s.coin(X, Y, k * 14 + i))); s.flash("#fff0c0", 1 - seg(t, COIN.slam, COIN.slam + 0.16));
      if (fall > 0) { s.shock(t, COIN.clack, 0.5, cx, rest, 130, o.tone, 5); s.flash(o.tone, 0.5 - seg(t, COIN.clack, COIN.clack + 0.2)); }
    }
  }
  /** The chosen battle, nailed up for both ships to see. */
  private poster(o: TableState) {
    const s = this.s, { W, H, cx, g } = s, t = o.t, id = o.pool[o.win], c = this.covers.get(id), wide = W > H, z0 = Math.min(wide ? 2 : 1.16, (W - 24) / 150, (H * (wide ? 0.62 : 0.5)) / 88), k = outBack(seg(t, 0.2, 0.55)), y = H * (wide ? 0.4 : 0.38), many = o.pool.length > 1, y1 = many ? H * 0.84 - 40 : H * 0.46;
    s.fill("#04041a", 0.55); s.rays(cx, y, 18, s.now * 0.22, Math.max(W, H), o.tone, 0.42 * seg(t, 0.24, 0.5)); s.rays(cx, y, 11, -s.now * 0.13, Math.max(W, H), "#ffffff", 0.12 * seg(t, 0.24, 0.5));
    if (t < 0.24) { const q = inC(t / 0.24); if (many) this.coin(cx, lerp(y1, y, q), lerp(1, 1.7, q), q * TAU, id, id, true); else { if (c) { const w = lerp(60, 40, q); g.drawImage(c, cx - w / 2, y1 - w * 0.29, w, w * 0.587); } } }
    else if (c) { const w = 150 * z0 * k, h = 88 * z0 * k, bob = sin(s.now * 2) * 1.5, X = Math.round(cx - w / 2), Y = Math.round(y - h / 2 + bob); s.glow(cx, y, 150 * k, o.tone, 0.8); for (const [m, col] of [[9, "#02040a"], [8, "#7a4210"], [6, "#ffdf78"], [3, "#c28430"], [1, "#02040a"]] as const) s.rect(X - m, Y - m, w + m * 2, h + m * 2, col); g.drawImage(c, X, Y, Math.round(w), Math.round(h));
      for (const [dx, dy] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) { const x = cx + dx * (w / 2 + 4), Q = y + bob + dy * (h / 2 + 4); s.poly([[x, Q - 9], [x + 9, Q], [x, Q + 9], [x - 9, Q]] as P[], "#02040a"); s.poly([[x, Q - 7], [x + 7, Q], [x, Q + 7], [x - 7, Q]] as P[], "#ffdf78"); s.poly([[x, Q - 4], [x + 4, Q], [x, Q + 4], [x - 4, Q]] as P[], o.tone); s.rect(x - 1, Q - 2, 1, 1, "#ffffff"); }
      const sh = seg((s.now * 0.5) % 1, 0, 0.35); if (sh > 0 && sh < 1) { g.save(); g.beginPath(); g.rect(X, Y, w, h); g.clip(); s.add(() => s.poly([[X + sh * (w + 60) - 50, Y], [X + sh * (w + 60) - 34, Y], [X + sh * (w + 60) - 54, Y + h], [X + sh * (w + 60) - 70, Y + h]], "#ffffff", 0.3)); g.restore(); }
      s.shock(t, 0.26, 0.7, cx, y, Math.max(W, H) * 0.7, "#ffffff", 7); s.shock(t, 0.36, 0.7, cx, y, Math.max(W, H) * 0.7, o.tone, 6);
      for (let b = 0; b < 5; b++) { const at = 0.6 + b * 0.32, x = W * (0.12 + rnd(b, 3) * 0.76), Y2 = H * (0.1 + rnd(b, 4) * 0.3); s.spray(t, at, 30, b + 20, { x, y: Y2, v: [30, 110], g: 70, life: [0.5, 1.1], drag: 1.6 }, (X2, Y3, q, i) => s.rect(X2, Y3, q < 0.5 ? 2 : 1, q < 0.5 ? 2 : 1, i % 3 ? o.tone : "#ffffff")); } }
    s.flash("#ffffff", 1 - abs(t - 0.25) / 0.16);
  }
}
const REDS = ["#0a0410", "#1c0818", "#3a0e22", "#6a1a2c", "#a83034", "#e0604a", "#ffb07a"].map(rgb), BLUES = ["#04061a", "#081236", "#0e2460", "#1a4090", "#2f6cc4", "#62a8ec", "#c0e4ff"].map(rgb), MOON = ["#b89a5a", "#dcc07a", "#f4e0a0", "#fff3cc", "#fffdf0"].map(rgb), GOLD = ["#3a1a06", "#7a4210", "#b87420", "#e8a52c", "#ffd24a", "#fff3b0"].map(rgb), SEAR = ["#7a2438", "#5a1a34", "#48142e", "#380f28", "#2a0a20"], SEAB = ["#24589c", "#1a4488", "#123470", "#0c265a", "#081a48"];

