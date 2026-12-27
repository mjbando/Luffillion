import { portraitSprite } from "../../pixel/runners";
import type { RunnerSprite } from "../../pixel/kit";
import { IMU, dWing, makeDI, makeIM, makeTRI, makeTRI2, solid, tone } from "./imu-art";
import { makeDais, makeDevourer, makeHall, makeOmen, makeSun, toCanvas } from "./sculpt";
import { makeStage } from "./stage";
import { EZ, HUES, Motes, PI, TAU, TIER_HUE, abs, beam, bolt, clip, cos, floor, glint, glow, go, hexShield, hypot, max, min, mix, moth, neon, path, pulse, rand, random, ring, round, seal, sin, slash, type Ctx, type Ease, type Hue } from "./fx";
import type { Form, Move, Tier } from "./rules";

type Img = HTMLCanvasElement;
const { PX, PY, QX, QY } = IMU;
export interface Actor {
  img: Img; dark: Img; white: Img; frames: number; fw: number; h: number; name: string; color: string; you: boolean; thrall: boolean; gone: boolean;
  hx: number; hy: number; x: number; y: number; lift: number; rot: number; sx: number; sy: number; flash: number; alpha: number; guard: number; ghost: number; sink: number; mark: number; charge: number; phase: number;
}
interface Fx { t0: number; d: number; z: number; add: boolean; f: (c: Ctx, k: number, p: number) => void }
interface Tw { o: Record<string, number>; to: Record<string, number>; from: Record<string, number> | null; t0: number; d: number; e: Ease }
export type Reaction = { ok: boolean; move: Move | null; perfect?: boolean; ward?: boolean };

/** How bright a mythic glow burns, 0 to 1 through the strip: the page's haki-surge, with its two beats meeting once a strip. */
const beat = (t: number, keys: readonly (readonly [number, number])[]) => { const n = keys.findIndex(([at]) => at > t), [a, u] = keys[n - 1], [b, v] = keys[n], q = (t - a) / (b - a); return u + (v - u) * q * q * (3 - 2 * q); };
const surge = (t: number) => { const a = beat((t * 2) % 1, [[0, 1], [0.2, 0.55], [0.45, 1], [0.7, 0.65], [0.85, 1], [1, 1]]), b = beat((t * 3 + 0.7) % 1, [[0, 0], [0.35, 0.95], [0.6, 0.4], [0.75, 0.9], [1, 0]]); return Math.min(1, 0.5 * (1 - (1 - a) * (1 - b)) + (a + b) / 3.9); };
/** Tells whoever is listening that something on this screen went wrong but the fight carries on. */
const note = (what: string) => { try { window.dispatchEvent(new CustomEvent("arena-note", { detail: what })); } catch { /* nobody listens */ } };
/** The same picture, fetched as a small script. A phone that turns pictures away still loads the battle's own code. */
function asScript(url: string): Promise<string> {
  return new Promise((ok, no) => {
    const name = /([^/]+)\.\w+$/.exec(url)?.[1], el = document.createElement("script"), late = window.setTimeout(() => no(new Error("slow script")), 9000); if (!name) { no(new Error("no name")); return; }
    el.src = `/arena/pic-${name}.js`; el.onerror = () => { window.clearTimeout(late); el.remove(); no(new Error("script blocked")); };
    el.onload = () => { window.clearTimeout(late); el.remove(); const d = (window as unknown as { arenaPics?: Record<string, string> }).arenaPics?.[url]; if (d) ok(d); else no(new Error("empty script")); }; document.head.append(el);
  });
}
/** A picture's address out of the stylesheet. Some versions of Safari hand it back with a backslash before every slash and dot (\/art\/c-imu\.png), which leads nowhere until they are taken out. */
export function artAddress(name: string): string | undefined {
  const raw = /url\(\s*["']?(.*?)["']?\s*\)/.exec(getComputedStyle(document.documentElement).getPropertyValue(name))?.[1];
  return raw?.replace(/\\(?:([0-9a-f]{1,6})\s?|(.))/gi, (_, hex: string | undefined, ch: string | undefined) => (hex ? String.fromCodePoint(parseInt(hex, 16)) : ch ?? ""));
}
/** Opens a picture whichever way works on this phone: as it is, as a fresh copy, or carried in by a script. */
export async function openPicture(url: string): Promise<HTMLImageElement> {
  const why: string[] = [], ways: (() => string | Promise<string>)[] = [() => url, () => `${url}?fresh=1`, () => asScript(url)], says = (e: unknown) => (e instanceof Error ? `${e.name} ${e.message}` : String(e));
  for (const [n, way] of ways.entries()) {
    let late = 0; try {
      const src = await way(), i = new Image(), here = new Promise<void>((ok, no) => { i.onload = () => ok(); i.onerror = () => no(new Error("load")); }), slow = new Promise<never>((_, no) => { late = window.setTimeout(() => no(new Error("slow")), 7000); }); i.src = src; here.catch(() => undefined);
      await Promise.race([i.decode().catch(() => here), here, slow]); if (!i.naturalWidth) throw new Error("empty"); if (n) note(`rescued ${/[^/]+$/.exec(url)?.[0]} way ${n + 1} after ${why.join("; ")}`); return i;
    } catch (e) { why.push(says(e)); } finally { window.clearTimeout(late); }
  }
  throw new Error(why.join("; "));
}
const spriteCache = new Map<string, Promise<{ img: Img; frames: number; scale: number; /** How much taller the picture is than the captain in it, haki included. */ grow: number }>>();
/** A captain drawn from the pixel art in the code itself, which needs no picture. It also stands in when a picture will not open, so a fight never waits for one. */
function plain(id: string) {
  const s = portraitSprite(id as never) as RunnerSprite, c = document.createElement("canvas"); c.width = s.width; c.height = s.height; const g = c.getContext("2d")!;
  for (const rows of s.layers ? [s.layers.aura, s.layers.body] : [s.rows]) rows.forEach((r, y) => [...r].forEach((k, x) => { const q = s.palette[k]; if (q) { g.fillStyle = q; g.fillRect(x, y, 1, 1); } }));
  const hd = (s.scale ?? 1) > 1; return { img: c, frames: 1, scale: hd ? min(1.05, 68 / s.height) : s.height < 19 ? 3 : 2.5, grow: 1 };
}
/** A captain's own game sprite as a canvas; the animated celestial strips come from the page's art sheet. */
export function loadSprite(id: string) {
  let p = spriteCache.get(id);
  if (!p) {
    p = (async () => {
      const sky = id.startsWith("celestial-"), art = artAddress, url = art(sky ? `--a-c-${id.slice(10)}` : `--a-s-${id}`), haki = url && art(`--a-h-${sky ? id.slice(10) : id}`), sign = url && sky ? art(`--a-d-${id.slice(10)}`) : undefined;
      if (url) { const open = openPicture, [i, k, own] = await Promise.all([open(url), haki ? open(haki).catch(() => null) : null, sign ? open(sign).catch(() => null) : null]), c = document.createElement("canvas"), g = c.getContext("2d")!, w = i.width / 32;
        if (!k) { c.width = i.width; c.height = i.height; g.drawImage(i, 0, 0); return { img: c, frames: 32, scale: 0.86, grow: 1 }; }
        // Haki reaches past the captain at the sides and top. The feet stay on the last row, so everyone still stands on the ground. What a celestial carries takes two strips of the body to play once.
        const kw = k.width / 32, side = (kw - w) / 2, top = side, n = own ? 64 : 32; c.width = kw * n; c.height = i.height + top; for (let F = 0; F < n; F++) { const f = F % 32, at = F * kw; g.globalAlpha = 1; g.drawImage(i, f * w, 0, w, i.height, at + side, top, w, i.height); g.globalAlpha = id === "zunesha" ? 1 : surge(f / 32); g.drawImage(k, f * kw, 0, kw, c.height, at, 0, kw, c.height); g.globalAlpha = 1; if (own) g.drawImage(own, at, 0, kw, c.height, at, 0, kw, c.height); }
        return { img: c, frames: n, scale: 0.86, grow: c.height / i.height }; }
      return plain(id);
    })().catch((e: unknown) => { note(`sprite ${id}: ${e instanceof Error ? `${e.name} ${e.message}` : e}`); return plain("luffy"); }); spriteCache.set(id, p);
  }
  return p;
}
const NIGHT = [[12, 4, 20], [48, 8, 44], [120, 14, 54], [214, 34, 58], [255, 120, 76], [255, 226, 170]];
let art: ReturnType<typeof makeArt> | null = null;
function makeArt() {
  const IM = makeIM(), DI = makeDI(IM), TRI = makeTRI(), inkOf = (col: string) => { const f = (i: Img) => solid(i, col); return { corona: f(IM.corona), wing: IM.wing.map(f), cape: f(IM.cape), tail: f(IM.tail), skirt: f(IM.skirt), torso: f(IM.torso), arm: IM.arm.map(f), cuff: f(IM.cuff), head: IM.head.map(f), scythe: f(IM.scythe) }; };
  const hall = toCanvas(makeHall()), dais = toCanvas(makeDais());
  // the hall is cut into rough blocks once, so it can come apart later
  const cut = (src: Img, n: number, seed: number) => {
    const { width: W, height: H } = src, S = [...Array(n)].map((_, i) => [rand(i * 3 + seed) * W, rand(i * 7 + seed) * H]), d = src.getContext("2d")!.getImageData(0, 0, W, H), own = new Uint8Array(W * H), box = S.map(() => [1e9, 1e9, -1, -1]);
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { let b = 0, q = 1e9; const jx = x + sin(y * 0.4 + seed) * 3, jy = y + sin(x * 0.33) * 3; for (let i = 0; i < n; i++) { const e = (jx - S[i][0]) ** 2 + (jy - S[i][1]) ** 2; if (e < q) { q = e; b = i; } } own[y * W + x] = b; if (d.data[(y * W + x) * 4 + 3]) { const o = box[b]; o[0] = min(o[0], x); o[1] = min(o[1], y); o[2] = max(o[2], x); o[3] = max(o[3], y); } }
    return box.flatMap((o, i) => { if (o[2] < 0) return []; const w = o[2] - o[0] + 1, h = o[3] - o[1] + 1, c = document.createElement("canvas"); c.width = w; c.height = h; const g = c.getContext("2d")!, im = g.createImageData(w, h); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const q = (y + o[1]) * W + x + o[0]; if (own[q] === i) for (let k = 0; k < 4; k++) im.data[(y * w + x) * 4 + k] = d.data[q * 4 + k]; } g.putImageData(im, 0, 0); return [{ c, x: o[0] + w / 2 - W / 2, y: o[1] + h / 2 - H, r: rand(i * 11 + seed), s: rand(i * 5 + seed) }]; });
  };
  const D = makeDevourer();
  return { IM, INK: inkOf("#05040e"), RIM: inkOf("#5aa4ff"), DI, TRI, TRI2: makeTRI2(TRI), TRIW: solid(TRI, "#ffffff"), hall, dais, hallBits: cut(hall, 74, 3), daisBits: cut(dais, 34, 11), D, DW: { head: solid(D.head, "#fff"), jaw: solid(D.jaw, "#fff"), hand: solid(D.hand, "#fff") }, DB: { head: solid(D.head, "#07020a"), jaw: solid(D.jaw, "#07020a"), hand: solid(D.hand, "#07020a") }, omen: [0, 1].map((o) => makeOmen(o)), sun: makeSun() };
}

export class Scene {
  t = 0; vw = 300; vh = 330; hz = 238; s = 1; Q = 2; inset = 0; /** Room kept free at the bottom while a cinematic plays. */ cineInset = 0;
  stage: ReturnType<typeof makeStage>; c: Ctx; motes = new Motes();
  fx: Fx[] = []; tw: Tw[] = []; actors: Actor[] = [];
  /** Imu herself. `ink` 1 is the crowned shadow, 0 is her true colours. */
  imu = { x: 0, y: -34, rot: 0, sp: 0.55, aR: 0, aL: 0, s: 1, a: 1, ink: 1, white: 0, eyes: 1, scythe: 1, demon: 0, w: 1, tri: 0, triA: 0, heart: 0, sink: 0, look: 0 };
  dev = { up: 0, jaw: 0, hl: 0, hr: 0, hlx: -112, hrx: 112, hly: 6, hry: 6, hla: 0, hra: 0, white: 0, black: 0, shake: 0, gold: 0 };
  st = { f: 0, beat: 0, eye: 0, sun: 0, crack: 0, dark: 0, rush: 0, seal: 0, fr: 0, fg: 0, fb: 0, fa: 0, hall: 0, dais: 0, hallA: 1, moths: 1 };
  cam = { x: 0, y: 0, z: 1, r: 0 }; shakeA = 0; slow = 1; bars = 0; form: Form = 0; bpm = 100; musicAt = -1; perf = 0; frames = 0;
  A = (art ??= makeArt());
  constructor(public wrap: HTMLElement, public bg: HTMLCanvasElement, public fg: HTMLCanvasElement) { this.stage = makeStage(bg); this.c = fg.getContext("2d")!; this.size(); }
  size() {
    const w = this.wrap.clientWidth, h = this.wrap.clientHeight; if (w < 40 || h < 40) return; const room = max(150, h - this.inset);
    this.s = max(0.55, min(w / 300, room / 318)); this.vw = Math.ceil(w / this.s); this.vh = Math.ceil(h / this.s); this.hz = round(room / this.s - 88);
    this.bg.width = this.vw; this.bg.height = this.vh; this.fg.width = this.vw * this.Q; this.fg.height = this.vh * this.Q;
  }
  private due: { t: number; f: () => void }[] = [];
  /** Runs `f` once, `d` seconds from now on the fight's own clock. */
  later(d: number, f: () => void) { this.due.push({ t: this.t + d, f }); }
  // ---------- timeline helpers ----------
  tween<T extends object>(o: T, to: Partial<Record<keyof T, number>>, d: number, e: Ease = "io", delay = 0) {
    const O = o as unknown as Record<string, number>, keys = Object.keys(to); for (const q of this.tw) if (q.o === O && !delay) for (const k of keys) delete q.to[k];
    this.tw.push({ o: O, to: { ...(to as Record<string, number>) }, from: null, t0: this.t + delay, d: max(d, 0.001), e });
  }
  play(d: number, f: Fx["f"], o: { z?: number; add?: boolean; delay?: number } = {}) { this.fx.push({ t0: this.t + (o.delay ?? 0), d, z: o.z ?? 3, add: o.add ?? true, f }); }
  shake(a: number) { this.shakeA = min(16, max(this.shakeA, a)); }
  flash(h: string, a: number, d = 0.35) { const n = parseInt(h.slice(1), 16); Object.assign(this.st, { fr: (n >> 16) / 255, fg: ((n >> 8) & 255) / 255, fb: (n & 255) / 255 }); this.tw = this.tw.filter((q) => !(q.o === (this.st as unknown) && "fa" in q.to)); this.st.fa = a; this.tween(this.st, { fa: 0 }, d, "out"); }
  hold(k: number, d: number) { this.slow = k; window.setTimeout(() => { this.slow = 1; }, d * 1000); }
  async addActor(id: string, name: string, color: string, you: boolean, slot: number, n: number) {
    const { img, frames, scale } = await loadSprite(id), fw = img.width / frames, h = img.height * scale;
    const a: Actor = { img, frames, fw, h, dark: tone(img, NIGHT), white: solid(img, "#ffffff"), name, color, you, thrall: false, gone: false, hx: 0, hy: 0, x: 0, y: 0, lift: 0, rot: 0, sx: 1, sy: 1, flash: 0, alpha: 1, guard: 0, ghost: 0, sink: 0, mark: 0, charge: 0, phase: random() * 9 };
    this.actors.push(a); this.place(a, slot, n); a.x = a.hx; a.y = a.hy; return a;
  }
  place(a: Actor, slot: number, n: number) { const gap = n > 3 ? 70 : 82; a.hx = (slot - (n - 1) / 2) * gap; a.hy = 66 - abs(slot - (n - 1) / 2) * 7 + (n > 2 && slot % 2 ? 4 : 0); }
  regroup() { const L = this.actors.filter((a) => !a.thrall && !a.gone && !a.mark); L.forEach((a, i) => { this.place(a, i, L.length); this.tween(a, { x: a.hx, y: a.hy }, 0.6); }); }
  /** Where blows land on her. */
  heart(): [number, number] { return this.form === 3 ? [0, -128] : [this.imu.x, this.imu.y - (this.form === 2 ? 56 : 48) * this.imu.s]; }
  mid(a: Actor): [number, number] { return [a.x, a.y - a.lift - a.h * 0.5]; }

  // ---------- drawing ----------
  frame(dt0: number, now: number) {
    const dt = min(0.1, dt0) * this.slow; this.t += dt; const { t, c, st } = this;
    if (dt0 > 0.001 && dt0 < 0.25) { this.perf = this.perf * 0.95 + dt0 * 0.05; if (++this.frames > 150 && this.perf > 0.027 && this.Q > 1) { this.Q = this.Q > 1.5 ? 1.5 : 1; this.frames = 0; this.size(); } }
    for (const q of this.tw) { if (t < q.t0) continue; q.from ??= Object.fromEntries(Object.keys(q.to).map((k) => [k, q.o[k]])); const k = EZ[q.e](clip((t - q.t0) / q.d)); for (const n in q.to) q.o[n] = mix(q.from[n], q.to[n], k); }
    this.tw = this.tw.filter((q) => t < q.t0 + q.d);
    if (this.due.length) { const now2 = this.due.filter((q) => q.t <= t); this.due = this.due.filter((q) => q.t > t); for (const q of now2) q.f(); }
    const b = this.musicAt >= 0 ? ((now - this.musicAt) * this.bpm) / 60 : t * 1.4; st.beat = Math.exp(-(b - floor(b)) * 4) * (this.musicAt >= 0 ? 1 : 0.4);
    this.shakeA *= Math.exp(-dt0 * 7); const sh = this.shakeA, sx = (rand(floor(now * 60)) - 0.5) * sh, sy = (rand(floor(now * 60) + 9) - 0.5) * sh;
    this.wrap.style.transform = `translate(${((this.cam.x + sx) * this.s).toFixed(1)}px,${((this.cam.y + sy) * this.s).toFixed(1)}px) rotate(${(this.cam.r + (rand(floor(now * 60) + 4) - 0.5) * sh * 0.05).toFixed(3)}deg) scale(${(this.cam.z * 1.02 + sh * 0.004).toFixed(4)})`;
    this.stage?.draw({ t, f: st.f, beat: st.beat, eye: st.eye, sun: st.sun, crack: st.crack, hz: this.hz, dark: st.dark, rush: st.rush, cx: 0, seal: st.seal, flash: [st.fr, st.fg, st.fb, st.fa], look: [sin(t * 0.7) * 1.4 + this.imu.look, sin(t * 0.43) * 0.6], moon: [0, 178, 64] });
    this.motes.step(dt); this.ambient(dt);
    c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, this.fg.width, this.fg.height); c.setTransform(this.Q, 0, 0, this.Q, (this.vw / 2) * this.Q, this.hz * this.Q); c.imageSmoothingEnabled = false; c.lineCap = "round";
    this.drawHall(c); this.layer(c, 0);
    if (this.form === 3 || this.dev.up > 0) this.drawDevourer(c);
    for (const a of this.actors) if (a.thrall) this.drawActor(c, a);
    this.layer(c, 1); if (this.imu.a > 0 && this.imu.sink < 1) this.drawImu(c); this.layer(c, 2);
    this.motes.draw(c, false);
    for (const a of [...this.actors].sort((p, q) => p.y - q.y)) if (!a.thrall) this.drawActor(c, a);
    c.globalCompositeOperation = "lighter"; this.motes.draw(c, true); c.globalCompositeOperation = "source-over"; this.layer(c, 3); this.layer(c, 4);
    this.fx = this.fx.filter((q) => t < q.t0 + q.d);
    if (st.dark > 0) { /* the page's lights are out: only what draws on layer 5 shows */ c.globalAlpha = st.dark; c.fillStyle = "#000"; c.fillRect(-this.vw, -this.vh * 2, this.vw * 2, this.vh * 4); c.globalAlpha = 1; }
    this.layer(c, 5);
  }
  layer(c: Ctx, z: number) { for (const q of this.fx) { if (q.z !== z || this.t < q.t0) continue; const p = this.t - q.t0; if (p > q.d) continue; c.save(); c.globalCompositeOperation = q.add ? "lighter" : "source-over"; q.f(c, clip(p / q.d), p); c.restore(); } }
  ambient(dt: number) {
    const { st, t } = this, W = this.vw / 2; if (random() < dt * 16 * (0.4 + st.f)) { const h = st.f < 0.6 ? HUES.blue : st.f < 2.5 ? HUES.red : HUES.fire; this.motes.add({ x: (random() - 0.5) * W * 2.2, y: 70 - random() * 40, vx: (random() - 0.5) * 14, vy: -14 - random() * 34 * (1 + st.f * 0.5), life: 2.4, s: 1 + random() * 1.4, col: random() < 0.3 ? h.hi : h.mid, drag: 0.1 }); }
    void t;
  }
  drawHall(c: Ctx) {
    const { st, t, A } = this, H = st.hall; if (st.hallA <= 0) return;
    if (H <= 0) c.drawImage(A.hall, -A.hall.width / 2, 22 - A.hall.height); else this.bits(c, A.hallBits, H, 22, 1);
    if (st.dais <= 0) { const off = 14; c.drawImage(A.dais, -A.dais.width / 2, off - A.dais.height); } else this.bits(c, A.daisBits, st.dais, 14, 2);
    // blue flames on the columns, and the light they throw
    if (H < 0.3) { c.globalCompositeOperation = "lighter"; const hu = st.f < 0.5 ? HUES.blue : HUES.red; for (const k of [-1, 1]) for (const d of [112, 214]) { const x = k * d, y = -92; for (let i = 0; i < 9; i++) { const q = (t * 1.5 + rand(i + d)) % 1, w = (1 - q) * 5; c.globalAlpha = (1 - q) * (1 - H * 3); c.fillStyle = q < 0.3 ? hu.hi : q < 0.6 ? hu.mid : hu.lo; c.fillRect(round(x + sin(t * 6 + i * 2) * 3 * q - w / 2), round(y - q * 26), round(w), round(w + 1)); } glow(c, x, y - 8, 40 + sin(t * 9 + d) * 3, hu.mid, 0.26 * (1 - H * 3)); } c.globalAlpha = 1; c.globalCompositeOperation = "source-over"; }
    if (st.moths > 0.02) for (let i = 0; i < 14; i++) { const q = t * (0.16 + rand(i) * 0.12) + i, x = sin(q * 1.7 + i) * (70 + rand(i + 4) * 90), y = -40 - rand(i + 8) * 130 + sin(q * 3 + i * 2) * 14; moth(c, x, y, 0.8 + rand(i + 2) * 0.6, t + i, st.f < 0.7 ? HUES.blue : HUES.red, st.moths * 0.9); }
  }
  /** Broken stone drifting up into the hole in the sky. */
  bits(c: Ctx, B: { c: Img; x: number; y: number; r: number; s: number }[], k: number, y0: number, kind: number) {
    const t = this.t; for (const b of B) { const e = EZ.out(clip(k * 1.25 - b.s * 0.25)), out = hypot(b.x, b.y + 130) || 1, dx = b.x / out, dy = kind === 2 ? min(-0.3, (b.y + 130) / out) : (b.y + 130) / out, far = e * (70 + b.r * 120) * kind, al = kind === 2 ? 1 - go(e, 0.55, 0.45) * 0.55 : 1 - e * 0.25; c.save(); c.globalAlpha = al; c.translate(round(b.x + dx * far + sin(t * 0.5 + b.r * 9) * 5 * e), round(b.y + y0 + dy * far * 0.7 - e * 34 * b.s + sin(t * 0.7 + b.s * 9) * 6 * e)); c.rotate(e * (b.r - 0.5) * 2.2 + sin(t * 0.2 + b.r * 7) * 0.12 * e); const q = 1 - e * 0.32 * b.r; c.scale(q, q); c.drawImage(b.c, -b.c.width / 2, -b.c.height / 2); c.restore(); }
  }
  drawImu(c: Ctx) { const o = this.imu; c.save(); c.globalAlpha = o.a; if (o.sink > 0) { c.beginPath(); c.rect(-400, -600, 800, 600 + 6); c.clip(); } if (o.demon) this.drawDemon(c); else this.drawCelestial(c); c.restore(); if (o.tri > 0) this.drawTri(c); if (o.heart > 0) { const [x, y] = this.heart(); c.save(); c.globalCompositeOperation = "lighter"; glint(c, x, y, 22 * o.heart, this.t); c.restore(); } }
  drawCelestial(c: Ctx) {
    const o = this.imu, t = this.t, hov = sin(t * 2.1) * 2.2; c.translate(round(o.x), round(o.y + hov + o.sink * 130)); c.rotate(o.rot); c.scale(o.s, o.s);
    const one = (S: Scene["A"]["INK"]) => {
      const D = (i: Img) => c.drawImage(i, -PX, -PY - 88); D(S.corona);
      for (const k of [0, 1]) { const s = k ? 1 : -1; c.save(); c.translate(s * 12, 38 - 88); c.rotate(s * (-sin(t * 4.4) * 0.07 + (1 - min(1, o.sp)) * 0.55)); c.scale(max(0.2, o.sp), 1); c.translate(-s * 12, -38 + 88); D(S.wing[k]); c.restore(); }
      D(S.cape); c.save(); c.translate(14, 52 - 88); c.rotate(sin(t * 3.1) * 0.12); c.translate(-14, -52 + 88); D(S.tail); c.restore(); D(S.skirt); D(S.torso);
      for (const k of [0, 1]) { const s = k ? 1 : -1; c.save(); c.translate(s * 11, 33 - 88); c.rotate(k ? -o.aR : o.aL); c.translate(-s * 11, -33 + 88); D(S.arm[k]); if (!k && o.scythe > 0) D(S.scythe); c.restore(); }
      D(S.cuff); D(S.head[round(sin(t * 3.4) * 1.2) + 1]);
    };
    if (o.ink < 1) one(this.A.IM);
    if (o.ink > 0) { c.globalAlpha *= o.ink; for (const [x, y] of [[-1, -1], [1, -1]]) { c.save(); c.translate(x, y); one(this.A.RIM); c.restore(); } one(this.A.INK); c.globalAlpha /= o.ink; }
    if (o.white > 0) { c.globalAlpha *= o.white; c.globalCompositeOperation = "lighter"; one(this.A.RIM); one(this.A.RIM); c.globalCompositeOperation = "source-over"; c.globalAlpha /= o.white; }
    // the crown of eyes, awake
    for (let j = 0; j < 11; j++) { const a = j * 0.44 - 3.8, x = round(cos(a) * 23), y = 24 - 88 + round(sin(a) * 20), open = sin(t * 2.3 + j * 2.7) < 0.965 && o.eyes > rand(j) * 0.98; if (open) { c.fillStyle = "#fffaf0"; c.fillRect(x - 2, y - 1, 5, 3); c.fillStyle = "#ec4151"; c.fillRect(x - 1, y - 1, 3, 3); c.fillStyle = "#100e21"; c.fillRect(x, y, 1, 1); } else { c.fillStyle = "#762239"; c.fillRect(x - 2, y, 5, 1); } }
    if (o.ink > 0.4) { c.globalCompositeOperation = "lighter"; for (const k of [-1, 1]) { glow(c, k * 4 - 1, 25 - 88, 11, "#ff1c3c", 0.7 * o.eyes); ring(c, k * 4 - 1, 25 - 88, 3, 2.1 * o.eyes, "#ff4a5c", 0.8); ring(c, k * 4 - 1, 25 - 88, 1.1, 0.8, "#ffe0d0", 0.8); } }
    c.globalCompositeOperation = "lighter"; for (let j = 0; j < 11; j++) { const a = j * 0.44 - 3.8; glow(c, cos(a) * 23, 24 - 88 + sin(a) * 20, 6, "#ff1c3c", 0.3 * o.eyes); } c.globalCompositeOperation = "source-over";
  }
  drawDemon(c: Ctx) {
    const o = this.imu, t = this.t, { DI } = this.A; c.translate(round(o.x), round(o.y + sin(t * 2.1) * 2.4 + o.sink * 220)); c.rotate(o.rot); c.scale(o.s * 0.8, o.s * 0.8);
    c.globalCompositeOperation = "lighter"; glow(c, 0, -60, 150, "#a00022", 0.35 + 0.15 * this.st.beat); c.globalCompositeOperation = "source-over";
    const D = (i: Img) => c.drawImage(i, -QX, -QY - 88);
    for (const [sc, an, dy, q] of [[0.62, 0.85, 22, o.w * 0.9], [1, 0, 0, o.w]]) for (const k of [1, -1]) { c.save(); c.scale(k, 1); c.translate(12, 34 - 88 + dy); c.rotate(an - sin(t * 3.6 - an) * 0.06); c.scale(sc, sc); c.translate(-12, -34 + 88); D(dWing(clip(q + sin(t * 3.6) * 0.05))); c.restore(); }
    D(DI.tail[floor(t * 6) % 4]); c.save(); c.translate(0, 16 - 88); c.rotate(t * 0.22); c.translate(0, -16 + 88); D(DI.halo); c.restore(); D(DI.cloak); D(DI.hair[floor(t * 7) % 4]); D(DI.skirt); D(DI.torso);
    for (const k of [1, 0]) { const s = k ? 1 : -1; c.save(); c.translate(s * 17, 34 - 88); c.rotate(k ? -o.aR : o.aL); c.translate(-s * 17, -34 + 88); D(DI.arm[k]); c.restore(); }
    D(DI.pauldron); D(DI.head[round(sin(t * 4) * 1.2) + 1]);
    for (let j = 0; j < 12; j++) { const a = (j / 12) * TAU + t * 0.22 + 0.13, x = round(cos(a) * 35), y = 16 + round(sin(a) * 35) - 88; c.fillStyle = "#fff0dc"; c.fillRect(x - 2, y - 1, 5, 3); c.fillStyle = "#ff2446"; c.fillRect(x - 1, y - 1, 3, 3); c.fillStyle = "#07010a"; c.fillRect(x, y - 1, 1, 3); }
    if (o.white > 0) { c.globalCompositeOperation = "lighter"; glow(c, 0, -50, 120, "#ff5a4c", o.white); c.globalCompositeOperation = "source-over"; }
  }
  drawTri(c: Ctx) { const o = this.imu, i = o.demon ? this.A.TRI2 : this.A.TRI, s = o.demon ? 1.05 : 0.8, hx = o.x + (o.demon ? 40 : 24) * o.s, hy = o.y - (o.demon ? 50 : 44) * o.s; c.save(); c.translate(hx, hy); c.rotate(o.triA); c.globalAlpha = clip(o.tri * 2); c.scale(s, s * o.tri); c.drawImage(i, -20, -64); c.globalCompositeOperation = "lighter"; glow(c, 0, -40, 30, o.demon ? "#ff6a1c" : "#38bcff", 0.6); c.restore(); }
  drawDevourer(c: Ctx) {
    const d = this.dev, t = this.t, { D, DW, DB } = this.A, up = EZ.out(clip(d.up)); if (up <= 0) return; const y = 64 + (1 - up) * 300 + sin(t * 1.1) * 3, jx = (random() - 0.5) * d.shake;
    c.save(); c.beginPath(); c.rect(-600, -700, 1200, 700 + 16); c.clip();
    for (const k of [1, -1]) { c.save(); c.scale(k, 1); c.translate(60, y - 118); c.rotate(-sin(t * 1.4) * 0.05); c.scale(1.7, 1.7); c.globalAlpha = 0.95; c.drawImage(dWing(clip(0.9 + sin(t * 1.4) * 0.1)), -QX, -QY - 40); c.restore(); }
    c.globalCompositeOperation = "lighter"; glow(c, 0, y - 130, 190, "#ff5a14", 0.34 + 0.2 * this.st.beat); c.globalCompositeOperation = "source-over";
    const drop = 6 + d.jaw * 26 + sin(t * 1.7) * 1.4, img = (i: Img, w: Img, b: Img, x: number, yy: number) => { c.drawImage(i, x, yy); if (d.black > 0) { const g = c.globalAlpha; c.globalAlpha = g * d.black; c.drawImage(b, x, yy); c.globalAlpha = g; } if (d.white > 0) { const g = c.globalAlpha; c.globalAlpha = g * d.white; c.globalCompositeOperation = "lighter"; c.drawImage(w, x, yy); c.globalCompositeOperation = "source-over"; c.globalAlpha = g; } };
    // the furnace behind her teeth
    const my = y - 250 + 168; c.fillStyle = "#050106"; c.beginPath(); c.ellipse(jx, my + drop * 0.6, 40, 10 + drop, 0, 0, TAU); c.fill(); c.globalCompositeOperation = "lighter"; glow(c, jx, my + drop * 0.7, 44, "#ff5a14", 0.5 + d.jaw * 0.5, 14 + drop); glow(c, jx, my + drop * 0.7, 20, "#fff0b8", 0.3 + d.jaw * 0.7, 6 + drop * 0.6); c.globalCompositeOperation = "source-over";
    img(D.head, DW.head, DB.head, round(-165 + jx), round(y - 250)); img(D.jaw, DW.jaw, DB.jaw, round(-60 + jx), round(my - 12 + drop));
    c.globalCompositeOperation = "lighter"; for (const k of [-1, 1]) { glow(c, k * 29 + jx, y - 137, 20 + this.st.beat * 8, "#ff2030", 0.55); glow(c, k * 38 + jx, y - 104, 10, "#ff2030", 0.45); } if (d.gold > 0) glint(c, jx, y - 164, 26 * d.gold, t); else glow(c, jx, y - 164, 12, "#ffb020", 0.5); c.globalCompositeOperation = "source-over"; c.restore();
    for (const k of [-1, 1]) { const x = k < 0 ? d.hlx : d.hrx, hy = k < 0 ? d.hly : d.hry, a = k < 0 ? d.hla : d.hra, s = k < 0 ? d.hl : d.hr; if (s <= 0) continue; c.save(); if (abs(a) < 1) { c.beginPath(); c.rect(-600, -700, 1200, 726); c.clip(); } c.translate(round(x), round(hy + (1 - s) * 160 + sin(t * 1.3 + k) * 2)); c.scale(k < 0 ? 1 : -1, 1); c.rotate(a); img(D.hand, DW.hand, DB.hand, -60, -110); c.restore(); }
  }
  drawActor(c: Ctx, a: Actor) {
    if (a.gone || a.alpha <= 0) return; const t = this.t, f = a.frames > 1 ? floor((t * 11 + a.phase * 3) % a.frames) : 0, idle = a.lift > 2 ? 0 : sin(t * 3 + a.phase) * 1.3, w = a.fw * (a.h / a.img.height), face = a.x > 2 ? -1 : 1;
    c.save(); c.globalAlpha = 0.5 * a.alpha * clip(1 - a.lift / 130) * (1 - a.sink); c.fillStyle = "#02020a"; c.beginPath(); c.ellipse(a.x, a.y + 1, w * 0.4 * (1 - clip(a.lift / 200) * 0.4), 4.5, 0, 0, TAU); c.fill(); c.restore();
    if (a.you && !a.thrall) { c.save(); c.globalCompositeOperation = "lighter"; ring(c, a.x, a.y + 1, w * 0.46, 6, a.color, 1.2); glow(c, a.x, a.y, w * 0.6, a.color, 0.22, 10); c.restore(); }
    const put = (img: Img, x: number, y: number, al: number) => { c.save(); if (a.sink > 0) { c.beginPath(); c.rect(-600, -700, 1200, 700 + a.y + 2); c.clip(); } c.globalAlpha = al * a.alpha; c.translate(round(x * 2) / 2, round((y - a.h / 2 + a.sink * a.h * 1.2) * 2) / 2); c.rotate(a.rot); c.scale(a.sx * face, a.sy * (1 + idle * 0.008)); c.drawImage(img, f * a.fw, 0, a.fw, a.img.height, -w / 2, -a.h / 2, w, a.h); c.restore(); };
    if (a.ghost > 0) for (let i = 3; i; i--) put(a.white, mix(a.x, a.hx, i * 0.06 * a.ghost), mix(a.y - a.lift, a.hy, i * 0.06 * a.ghost), 0.12 * a.ghost);
    if (a.charge > 0) { c.save(); c.globalCompositeOperation = "lighter"; const [mx, my] = this.mid(a); glow(c, mx, my, a.h * (0.7 + 0.12 * sin(t * 18)), a.color, 0.6 * a.charge); for (let i = 0; i < 7; i++) { const q = (t * 1.7 + rand(i + a.phase)) % 1, x = a.x + (rand(i * 3) - 0.5) * w * 1.3; path(c, [[x, a.y - q * a.h * 1.2], [x, a.y - q * a.h * 1.2 - 12]], a.color, 1.2 * (1 - q) * a.charge); } c.restore(); }
    put(a.thrall || a.mark > 0.5 ? a.dark : a.img, a.x, a.y - a.lift + idle * 0.4, 1); if (a.mark > 0 && a.mark <= 0.5) put(a.dark, a.x, a.y - a.lift, a.mark * 2); if (a.flash > 0) { c.globalCompositeOperation = "lighter"; put(a.white, a.x, a.y - a.lift, a.flash); c.globalCompositeOperation = "source-over"; }
    if (a.thrall) { const y = a.y - a.lift - a.h; c.save(); c.translate(a.x, y - 4); c.fillStyle = "#07020a"; for (let i = 0; i < 14; i++) { const q = (i / 14) * TAU + t; c.fillRect(round(cos(q) * 13 - 1), round(sin(q) * 4 - 2 - rand(floor(t * 9) + i) * 4), 3, 4); } c.globalCompositeOperation = "lighter"; ring(c, 0, 0, 13, 4, "#ff2446", 0.8); glow(c, 0, a.h * 0.32, 12, "#ff2446", 0.5); c.restore(); }
    if (a.guard > 0) { c.save(); c.globalCompositeOperation = "lighter"; hexShield(c, a.x, a.y - a.lift - a.h / 2, a.h * 0.68, a.guard, HUES.blue, t, a.flash); c.restore(); }
  }

  // ---------- her attacks: the tell, then the blow ----------
  private under(m: Move, L: Actor[], d: number) { // the shared language: low red, violet from above, white all round
    if (m === "jump") this.play(d, (c, k) => { const a = 0.35 + 0.65 * k; c.globalAlpha = a * (0.7 + 0.3 * sin(this.t * 22)); const x = mix(-150, 150, (this.t * 1.6) % 1); neon(c, () => { c.beginPath(); c.moveTo(-170, 62); c.lineTo(170, 62); }, HUES.red, 1 + k * 1.6); glow(c, x, 62, 40, "#ff2446", 0.8, 8); }, { z: 3 });
    if (m === "dodge") for (const a of L) this.play(d, (c, k) => { const w = 15 * (1.3 - 0.4 * k); c.globalAlpha = 0.4 + 0.6 * k; for (const s of [-1, 1]) path(c, [[a.hx + s * w, -260], [a.hx + s * w, a.hy]], "#b45cff", 0.8 + k); const g = c.createLinearGradient(0, -200, 0, a.hy); g.addColorStop(0, "#b45cff00"); g.addColorStop(1, "#b45cff66"); c.fillStyle = g; c.fillRect(a.hx - w, -200, w * 2, a.hy + 200); ring(c, a.hx, a.hy, w * 1.5, 5, "#f4dcff", 1.5); ring(c, a.hx, a.hy, w * 1.5 * (2 - k), 5 * (2 - k), "#b45cff", 1); }, { z: 3 });
    if (m === "guard") this.play(d, (c, k) => { const W = min(150, this.vw / 2 - 5), T = -this.hz + 8, B = 80, q = 14 * k; c.globalAlpha = 0.35 + 0.5 * k + 0.15 * sin(this.t * 20); neon(c, () => { c.beginPath(); c.rect(-W + q, T + q, (W - q) * 2, B - T - q * 2); }, HUES.white, 0.8 + k * 1.2); }, { z: 3 });
  }
  /** Shows what is coming for `d` seconds. */
  tell(id: string, L: Actor[], d: number, move: Move) {
    const o = this.imu, dv = this.dev, big = this.form === 3; this.under(move, L, d);
    if (move === "strike") this.play(d, (c, k) => { const [x, y] = this.strikeAt(id); glint(c, x, y, 13 + 9 * k, this.t, clip(k * 4)); }, { z: 4 });
    const seals = (a: Actor[], f: (q: Actor) => [number, number], R: number, flat: number, h: Hue) => { for (const q of a) this.play(d + 0.15, (c, k) => { const [x, y] = f(q); seal(c, x, y, R * (1.25 - 0.25 * k), flat, this.t * 1.4, EZ.out(clip(k * 2.2)), h, 1, clip(k * 2 - 1)); }, { z: 1 }); };
    if (id === "crescent") { this.tween(o, { rot: -0.16, aL: -0.5, x: -26, y: -20 }, 0.5, "back"); this.play(d, (c, k) => { for (let i = 0; i < 3; i++) this.motes.add({ x: o.x - 46, y: 24, vx: -60 * random(), vy: -70 * random(), g: 260, col: "#ff8a5c", life: 0.4 }); slash(c, o.x - 40, 10, 34, 2.4, 1.6, 0.35 + 0.1 * sin(k * 20), HUES.red, 7); }, { z: 2 }); }
    if (id === "snare") { this.tween(o, { aR: 1.2, aL: 1.2, y: -52 }, 0.4, "back"); seals(L, (q) => [q.hx, q.hy], 30, 0.24, HUES.red); this.play(d, (c, k) => { for (const q of L) for (let i = 0; i < 5; i++) { const a = (i / 5) * TAU + this.t * 2; path(c, [[q.hx + cos(a) * 26, q.hy + sin(a) * 6], [q.hx + cos(a) * 26, q.hy + sin(a) * 6 - 14 * k]], "#ff5a4c", 1.4); } }); }
    if (id === "tail") { if (!big) this.tween(o, { y: -58, rot: 0.1 }, 0.4); this.play(d, (c) => { const x = sin(this.t * 5) * 130; c.globalCompositeOperation = "source-over"; c.fillStyle = "#0a0110"; c.globalAlpha = 0.85; c.beginPath(); c.ellipse(x, 62, 46, 7, 0, 0, TAU); c.fill(); c.globalCompositeOperation = "lighter"; ring(c, x, 62, 46, 7, "#ff2446", 1.4); }, { z: 2 }); }
    if (id === "trident") { this.tween(o, { aR: 2.4, aL: 0.4, y: -56 }, 0.4, "back"); for (const q of L) this.play(d, (c, k) => { const y = -this.hz + 30 + (1 - EZ.back(clip(k * 3))) * -90 + sin(this.t * 40) * k * 1.5; c.globalCompositeOperation = "source-over"; c.save(); c.translate(q.hx, y); c.rotate(PI); c.scale(0.62, 0.62); c.drawImage(this.form > 1 ? this.A.TRI2 : this.A.TRI, -20, -64); c.restore(); c.globalCompositeOperation = "lighter"; glow(c, q.hx, y + 26, 26, "#b45cff", 0.6 + 0.4 * k); seal(c, q.hx, y - 24, 20, 0.3, this.t * 3, clip(k * 3), HUES.violet); }, { z: 3 }); }
    if (id === "maki") { this.tween(o, { aR: 2.2, aL: 2.2, y: -58, sp: 1.2 }, 0.4, "back"); this.play(d, (c, k) => { c.globalCompositeOperation = "source-over"; const T = -this.hz; c.fillStyle = "#09020f"; c.beginPath(); c.moveTo(-200, T - 10); for (let i = 0; i <= 130; i++) { const x = -200 + i * 3.1; let y = T + 14 + 22 * k + 7 * sin(x * 0.09 + this.t * 3) + 4 * sin(x * 0.23 - this.t * 5) + 3 * abs(sin(x * 0.17 + this.t * 7)); for (const q of L) y += Math.exp(-(((x - q.hx) / 13) ** 2)) * (16 + 46 * k); c.lineTo(x, y); } c.lineTo(200, T - 10); c.fill(); c.strokeStyle = "#b45cff"; c.lineWidth = 1.4; c.stroke(); }, { z: 3, add: false }); }
    if (id === "claw") { this.tween(dv, { hly: -150, hry: -150, hlx: -70, hrx: 70, hla: PI, hra: PI, jaw: 0.4 }, 0.5, "back"); }
    if (id === "arsenal") { this.tween(o, { aR: 1.5, aL: 1.5, y: -50 }, 0.4, "back"); for (let i = 0; i < 18; i++) this.play(d - i * 0.02, (c, k) => { const a = (i / 18) * TAU, W = min(146, this.vw / 2 - 12), x = cos(a) * W, y = -70 + sin(a) * 140, q = EZ.back(clip(k * 2.5)), an = Math.atan2(40 - y, -x); seal(c, x, y, 13 * q, 0.9, this.t * 3 + i, 1, HUES.white, 0.8); c.save(); c.translate(x, y); c.rotate(an); c.fillStyle = "#eaf6ff"; c.fillRect(-2, -1.3, 20 * q, 2.6); c.fillStyle = "#6fb8ff"; c.fillRect(-2, 0.5, 20 * q, 1); c.fillStyle = "#ffd24a"; c.fillRect(-3, -4, 2, 8); c.restore(); }, { delay: i * 0.02, z: 3 }); }
    if (id === "gaze") { this.tween(o, { eyes: 1, y: -52, sp: 1.25 }, 0.3); this.play(d, (c, k, p) => { for (let i = 0; i < 16; i++) { const x = (rand(i * 3 + 1) - 0.5) * min(290, this.vw - 20), y = -24 - rand(i * 7) * 180, q = EZ.back(clip((p - i * 0.04) * 5)), w = 11 * q, h = 5.5 * q; c.globalAlpha = 1; c.beginPath(); c.moveTo(x - w, y); c.quadraticCurveTo(x, y - h * 2, x + w, y); c.quadraticCurveTo(x, y + h * 2, x - w, y); c.fillStyle = "#ffe2cc"; c.fill(); c.globalCompositeOperation = "source-over"; c.fillStyle = "#e01030"; c.beginPath(); c.arc(x, y, h * 0.95, 0, TAU); c.fill(); c.fillStyle = "#08010a"; c.fillRect(x - 0.7, y - h * 0.9, 1.4, h * 1.8); c.globalCompositeOperation = "lighter"; glow(c, x, y, 18, "#ff2446", 0.4); } const [hx, hy] = this.heart(); ring(c, hx, hy, 160 * (1 - k) + 8, 160 * (1 - k) + 8, "#ffffff", 2); ring(c, hx, hy, 240 * (1 - k) + 8, 240 * (1 - k) + 8, "#ff5a6e", 1.4); }, { z: 3 }); }
    if (id === "mother") { this.tween(this.st, { sun: 1, dark: 0 }, d, "in"); this.tween(dv, { hly: -90, hry: -90, hla: 0.3, hra: 0.3, jaw: 0.8 }, 0.6, "back"); this.play(d, (c, k) => { const s = 0.2 + 1.2 * EZ.out(k), y = -this.hz + 46; glow(c, 0, y, 120 * s, "#ff8a24", 0.8); c.globalCompositeOperation = "source-over"; c.save(); c.translate(0, y); c.rotate(this.t * 0.7); c.scale(s, s); c.drawImage(this.A.sun, -48, -48); c.restore(); c.globalCompositeOperation = "lighter"; for (let i = 0; i < 3; i++) { c.save(); c.translate(0, y); c.rotate(this.t * (0.6 + i * 0.3) + i); ring(c, 0, 0, 58 * s, 14 * s, "#ffe08a", 1.6); c.restore(); } }, { z: 3 }); }
    if (id === "omen") { this.tween(o, { aR: 0.9, y: -50 }, 0.4); this.play(d, (c, k) => { const r = EZ.back(clip(k * 3)), [x, y] = this.strikeAt("omen"); seal(c, x - 18, 22, 34, 0.26, this.t * 2, clip(k * 4), HUES.red); c.globalCompositeOperation = "source-over"; c.save(); c.beginPath(); c.rect(-300, -300, 600, 326); c.clip(); c.translate(x - 62 + sin(this.t * 26) * k, y - 27 + (1 - r) * 90); c.drawImage(this.A.omen[k > 0.35 ? 1 : 0], 0, 0); c.restore(); }, { z: 2 }); }
    if (id === "swarm") { this.tween(o, { aR: 1.9, y: -48 }, 0.4, "back"); this.play(d, (c, k) => { const [x, y] = this.strikeAt("swarm"); glow(c, x, y, 34 * k + 8, "#38bcff", 0.7); c.globalCompositeOperation = "source-over"; for (let i = 0; i < 34; i++) { const a = this.t * (2 + rand(i)) + i, r = mix(150, 16 + rand(i + 3) * 14, EZ.io(clip(k * 1.3 - rand(i) * 0.3))); moth(c, x + cos(a) * r, y + sin(a) * r * 0.6, 0.9, this.t + i, HUES.blue, clip(k * 5)); } }, { z: 2 }); }
    if (id === "heart") { if (big) { this.tween(dv, { gold: 1, jaw: 0.7 }, 0.4); this.play(d, (c, k) => { if (k < 1) this.motes.add({ x: (random() - 0.5) * 160, y: -130 + (random() - 0.5) * 140, vx: 0, vy: 0, col: "#ffc02e", life: 0.3 }); }); } else { this.tween(o, { heart: 1, aR: 1.1, aL: 1.1, y: -52 }, 0.35, "back"); } }
  }
  strikeAt(id: string): [number, number] { if (id === "omen") return [min(92, this.vw / 2 - 54), -34]; if (id === "swarm") return [this.imu.x + 34, this.imu.y - 84]; return this.form === 3 ? [0, -100] : [this.imu.x, this.imu.y - 40]; }
  /** Her tell drops away; used when a feint turns into the real thing. */
  dropTell() { this.fx = this.fx.filter((q) => q.d < 0.9 && q.t0 + q.d < this.t + 0.4); this.poseHome(0.12); this.play(0.3, (c, k) => { const [x, y] = this.heart(); ring(c, x, y, 90 * k, 90 * k, "#ffffff", 3 * (1 - k)); }); this.flash("#2a0030", 0.5, 0.2); }
  poseHome(d = 0.5) { const o = this.imu, two = this.form === 2; this.tween(o, { x: 0, y: this.form ? (two ? -14 : -30) : -34, rot: 0, aR: two ? 0.7 : 0.1, aL: two ? 0.7 : 0.1, sp: this.form ? 1 : 0.55, heart: 0 }, d); this.tween(this.dev, { hlx: -112, hrx: 112, hly: 6, hry: 6, hla: 0, hra: 0, jaw: 0, gold: 0 }, d); this.tween(this.st, { sun: 0 }, d); }
  /** The blow lands; each player's answer plays out. Returns how long it takes. */
  release(id: string, L: Actor[], R: Reaction[], hitAt: (i: number) => void) {
    const at = 0.24, o = this.imu, dv = this.dev; let T = 0.95; const after = (d: number, f: () => void) => this.later(d, f);
    L.forEach((a, i) => { const r = R[i], s = i % 2 ? 1 : -1; if (r.move === "jump") { this.tween(a, { lift: 74, sy: 1.08 }, 0.2, "out"); this.tween(a, { lift: 0, sy: 1 }, 0.36, "in", 0.42); } if (r.move === "dodge") { this.tween(a, { x: a.hx + s * 34, rot: s * TAU, ghost: 1 }, 0.28, "out"); this.tween(a, { x: a.hx, ghost: 0 }, 0.35, "io", 0.6); this.later(0.6, () => { a.rot = 0; }); } if (r.move === "guard") { this.tween(a, { guard: 1 }, 0.12, "out"); this.tween(a, { guard: 0 }, 0.3, "in", 0.75); } if (r.move === "strike") this.dash(a, this.strikeAt(id), 0.2); });
    const boom = (h: Hue, sh = 7) => { this.shake(sh); this.flash(h.mid, 0.35, 0.3); };
    if (id === "crescent") { this.tween(o, { rot: 0.3, aL: 1.3, x: 30 }, 0.22, "in"); this.play(0.5, (c, k) => { slash(c, 0, 30, 190, PI * 1.02, -PI * 1.04, k, HUES.red, 34, 0.24); slash(c, 0, 26, 175, PI * 1.02, -PI * 1.04, clip(k - 0.05), HUES.white, 12, 0.24); }, { z: 4, delay: 0.1 }); after(at, () => { boom(HUES.red); for (let x = -140; x < 150; x += 20) this.motes.rubble(x, 66, 2, 90); }); }
    if (id === "snare") after(at, () => { boom(HUES.red, 6); for (const a of L) this.play(0.55, (c, k) => { for (let i = 0; i < 11; i++) { const q = (i / 11) * TAU, x = a.hx + cos(q) * 24, y = a.hy + sin(q) * 6, h = 46 * EZ.back(clip(k * 3)) * (1 - go(k, 0.65, 0.35)); c.fillStyle = i % 2 ? "#ff2446" : "#ffb0a0"; c.beginPath(); c.moveTo(x - 3, y); c.lineTo(x + cos(q) * -6, y - h); c.lineTo(x + 3, y); c.fill(); } glow(c, a.hx, a.hy - 10, 44, "#ff2446", 1 - k); }, { z: 4 }); });
    if (id === "tail") { const dir = random() < 0.5 ? 1 : -1; this.play(0.6, (c, k) => { const x = mix(-dir * 240, dir * 260, EZ.io(k)); c.globalCompositeOperation = "source-over"; for (let i = 0; i < 26; i++) { const X = x - dir * i * 9, y = 54 - sin(i * 0.35 + k * 9) * 6 - i * 0.6, r = 6 + i * 0.28; c.fillStyle = i % 3 ? "#1c0720" : "#4d0d36"; c.fillRect(X - r, y - r * 0.8, r * 2, r * 1.6); c.fillStyle = "#ff6a72"; c.fillRect(X - r, y - r * 0.8, r * 2, 1); } c.fillStyle = "#c3224f"; c.beginPath(); c.moveTo(x + dir * 34, 54); c.lineTo(x - dir * 4, 38); c.lineTo(x + dir * 6, 54); c.lineTo(x - dir * 4, 70); c.fill(); }, { z: 4, add: false, delay: 0.02 }); after(at, () => { boom(HUES.red, 8); for (let x = -140; x < 150; x += 24) this.motes.rubble(x, 66, 3, 120); }); }
    if (id === "trident" || id === "maki") { const fl = id === "maki"; if (!fl) this.tween(o, { aR: 0.2 }, 0.16, "in"); for (const a of L) { const x = a.hx; if (fl) this.play(0.75, (c, k) => { const q = EZ.in(clip(k * 3.2)), T0 = -this.hz - 10, y = mix(T0, a.hy, q), w = 17 * (1 - go(k, 0.55, 0.45)); c.globalCompositeOperation = "source-over"; const edge = (i: number, s: number) => w * (0.8 + 0.3 * sin(i * 0.42 - this.t * 24 + s) + 0.18 * sin(i * 1.1 + this.t * 31 + s * 2)); c.fillStyle = "#0a0212"; c.beginPath(); for (let i = 0; i <= 60; i++) c.lineTo(x - edge(i, 1), mix(T0, y, i / 60)); for (let i = 60; i >= 0; i--) c.lineTo(x + edge(i, -1), mix(T0, y, i / 60)); c.fill(); c.globalCompositeOperation = "lighter"; for (const s of [-1, 1]) path(c, [...Array(61)].map((_, i) => [x + s * edge(i, -s), mix(T0, y, i / 60)]), "#b45cff", 1.6); if (q >= 1) glow(c, x, a.hy, 54 * (1 - k * 0.5), "#8a30ff", 1 - k, 26); }, { z: 4 }); else this.play(0.9, (c, k) => { const q = EZ.in(clip(k * 4)), y = mix(-this.hz + 30, a.hy - 30, q); c.globalCompositeOperation = "source-over"; c.globalAlpha = 1 - go(k, 0.75, 0.25); c.save(); c.translate(x, y); c.rotate(PI + sin(k * 60) * 0.05 * (1 - k)); c.scale(0.62, 0.62); c.drawImage(this.form > 1 ? this.A.TRI2 : this.A.TRI, -20, -64); c.restore(); c.globalCompositeOperation = "lighter"; if (q < 1) path(c, [[x, y - 90], [x, y]], "#f4dcff", 5); else { glow(c, x, a.hy - 6, 60 * (1 - k), "#b45cff", 1, 30); ring(c, x, a.hy, 70 * k, 14 * k, "#f4dcff", 3 * (1 - k)); } }, { z: 4 }); } after(at, () => { boom(HUES.violet, 9); for (const a of L) { this.motes.rubble(a.hx, a.hy, 10, 150); this.motes.burst(a.hx, a.hy - 4, 16, 170, HUES.violet, { g: 200 }); } }); }
    if (id === "claw") { this.tween(dv, { hly: -42, hry: -42, hla: PI, hra: PI }, 0.2, "in"); after(at, () => { boom(HUES.fire, 15); for (const x of [-70, 0, 70]) { this.motes.rubble(x, 62, 14, 190, ["#2a1206", "#7e2c48", "#ff8a24"]); this.motes.smoke(x, 60, 6, 120, "#3a1734"); } this.play(0.5, (c, k) => { for (const x of [-70, 70]) { ring(c, x, 62, 130 * EZ.out(k), 26 * EZ.out(k), "#ffb060", 5 * (1 - k)); } }, { z: 4 }); }); T = 1.05; }
    if (id === "arsenal") { this.tween(o, { aR: 0.5, aL: 0.5 }, 0.15, "in"); for (let i = 0; i < 40; i++) this.play(0.22, (c, k) => { const a = L[i % L.length]; if (!a) return; const q = (i / 18) * TAU, W = min(146, this.vw / 2 - 12), x0 = cos(q) * W, y0 = -70 + sin(q) * 140, x = mix(x0, a.x, k), y = mix(y0, a.y - a.h / 2, k), an = Math.atan2(a.y - a.h / 2 - y0, a.x - x0); c.save(); c.translate(x, y); c.rotate(an); c.fillStyle = "#eaf6ff"; c.fillRect(-16, -1.4, 20, 2.8); c.fillStyle = "#38bcff"; c.globalAlpha = 0.5; c.fillRect(-60, -0.8, 48, 1.6); c.restore(); if (k > 0.85 && random() < 0.5) this.motes.burst(x, y, 3, 120, HUES.blue); }, { z: 4, delay: 0.06 + i * 0.011 }); after(at, () => boom(HUES.white, 6)); }
    if (id === "gaze") { after(at - 0.04, () => { boom(HUES.red, 9); this.st.rush += 0; const [x, y] = this.heart(); this.play(0.7, (c, k) => { for (let i = 0; i < 3; i++) { const q = EZ.out(clip(k * 1.3 - i * 0.12)) * 300; ring(c, x, y, q, q * 0.9, i ? "#ff5a6e" : "#ffffff", 9 * (1 - k)); } glow(c, x, y, 200 * (1 - k), "#ff2446", 0.8); }, { z: 4 }); }); }
    if (id === "mother") { T = 1.5; this.play(0.4, (c, k) => { const y = mix(-this.hz + 46, 30, EZ.in(k)); glow(c, 0, y, 190, "#ff8a24", 1); c.globalCompositeOperation = "source-over"; c.save(); c.translate(0, y); c.rotate(this.t * 3); c.scale(1.4, 1.4); c.drawImage(this.A.sun, -48, -48); c.restore(); }, { z: 4 }); after(0.36, () => { this.flash("#fff0c0", 1.6, 1.1); this.shake(16); this.play(1, (c, k) => { for (let i = 0; i < 4; i++) ring(c, 0, 40, 340 * EZ.out(clip(k * 1.2 - i * 0.08)), 90 * EZ.out(clip(k * 1.2 - i * 0.08)), i % 2 ? "#ffb040" : "#fff6d0", 10 * (1 - k)); }, { z: 4 }); for (let x = -140; x < 150; x += 20) { this.motes.rubble(x, 60, 4, 240, ["#5a0a04", "#f0601a", "#ffe08a"]); } }); }
    if (id === "omen" || id === "swarm" || id === "heart") {
      const hit = R.some((r) => r.move === "strike"), p = this.strikeAt(id); after(at, () => { if (hit) { boom(HUES.gold, 9); this.motes.burst(p[0], p[1], 46, 240, HUES.gold); this.play(0.5, (c, k) => { for (let i = 0; i < 9; i++) { const a = (i / 9) * TAU + 0.3; path(c, [[p[0] + cos(a) * 120 * k, p[1] + sin(a) * 120 * k], [p[0] + cos(a) * 170 * EZ.out(k), p[1] + sin(a) * 170 * EZ.out(k)]], "#fff0b0", 4 * (1 - k)); } glow(c, p[0], p[1], 90 * (1 - k), "#ffc02e", 1); }, { z: 4 }); if (id === "omen") for (let i = 0; i < 16; i++) this.motes.add({ x: p[0] - 20 + random() * 50, y: p[1] + random() * 40, vx: (random() - 0.5) * 160, vy: -random() * 120, col: "#1c0418", add: false, s: 7, life: 0.8, drag: 2 }); if (id === "swarm") for (let i = 0; i < 24; i++) { const a = random() * TAU, v = 90 + random() * 120, h0 = i; this.play(0.9, (c, k) => moth(c, p[0] + cos(a) * v * k, p[1] + sin(a) * v * k - 30 * k, 1, this.t + h0, HUES.blue, 1 - k), { z: 4, add: false }); } } });
      L.forEach((a, i) => { if (R[i].ok) return; const [x, y] = this.mid(a); if (id === "omen") this.play(0.42, (c, k) => { c.globalCompositeOperation = "source-over"; const q = EZ.in(clip(k * 1.8)); c.save(); c.translate(mix(p[0], x, q), mix(p[1], y, q)); c.scale(x < p[0] ? -1 : 1, 1); c.globalAlpha = 1 - go(k, 0.7, 0.3); c.drawImage(this.A.omen[k > 0.5 ? 0 : 1], -70, -34); c.restore(); }, { z: 4, add: false }); else this.play(0.45, (c, k) => beam(c, p[0], p[1], x, y, 7 * (1 - k), this.t, id === "swarm" ? HUES.blue : HUES.gold, 1), { z: 4 }); });
    }
    L.forEach((a, i) => { const r = R[i]; after(at + 0.02, () => { if (!r.ok) { if (r.ward) { this.tween(a, { guard: 1, flash: 0.8 }, 0.05); this.tween(a, { guard: 0, flash: 0 }, 0.5, "out", 0.3); } else this.hurt(a); hitAt(i); } else { if (r.move === "guard") { a.flash = 0.7; this.tween(a, { flash: 0 }, 0.3); this.motes.burst(...this.mid(a), 14, 150, HUES.blue); } hitAt(i); } }); });
    this.later(T, () => this.poseHome(0.4)); return T;
  }
  hurt(a: Actor) { const [x, y] = this.mid(a), s = a.hx > 0 ? 1 : -1; a.flash = 1; this.tween(a, { flash: 0 }, 0.4, "out"); this.tween(a, { x: a.hx + s * 14, rot: s * 0.35, lift: 9 }, 0.12, "out"); this.tween(a, { x: a.hx, rot: 0, lift: 0 }, 0.4, "io", 0.16); this.motes.burst(x, y, 24, 190, HUES.red, { g: 160 }); this.shake(9); this.play(0.3, (c, k) => { slash(c, x, y, 34, -2.4, 2.6, k, HUES.red, 9); slash(c, x, y, 30, -0.4, 2.6, clip(k * 1.1 - 0.1), HUES.red, 7); }, { z: 4 }); }
  dash(a: Actor, to: [number, number], d: number) { this.tween(a, { ghost: 1 }, 0.05); this.tween(a, { x: to[0] - (to[0] > a.hx ? 12 : -12) * 0.6, lift: a.hy - to[1] - a.h * 0.4 }, d, "in"); this.tween(a, { x: a.hx, lift: 0, ghost: 0 }, 0.4, "io", d + 0.12); }

  /** A captain's answer becomes a blow; rarer answers are a different kind of attack, not just a bigger number. */
  attack(a: Actor, tier: Tier, special: boolean, onHit: () => void) {
    const h = TIER_HUE[tier], [hx, hy] = this.heart(), sp = special ? 1 : 0; let at = 0.26, len = 0.62;
    const land = (n: number, sh: number, fl: number) => { this.shake(sh); if (fl) this.flash(h.mid, fl, 0.3); this.motes.burst(hx, hy, n, 200 + n * 2, h); this.imu.white = max(this.imu.white, 0.4 + fl); this.tween(this.imu, { white: 0 }, 0.3); this.dev.white = 0.35; this.dev.shake = sh; this.tween(this.dev, { white: 0, shake: 0 }, 0.35); this.tween(this.imu, { rot: (hx - a.hx > 0 ? 1 : -1) * 0.1 }, 0.06); this.tween(this.imu, { rot: 0 }, 0.4, "io", 0.08); onHit(); };
    const when = (d: number, f: () => void) => this.later(d, f);
    this.motes.burst(a.x, a.y, 8, 70, h, {}, -PI / 2, 2);
    if (tier === "common" || tier === "uncommon") { this.dash(a, [hx, hy], 0.24); const n = tier === "common" ? 1 : 2; for (let i = 0; i < n; i++) this.play(0.34, (c, k) => slash(c, hx, hy, 46 + i * 8, i ? 0.6 : -2.5, i ? -3 : 3, k, h, 15), { z: 3, delay: 0.2 + i * 0.1 }); when(at, () => land(14 + n * 8, 3 + n * 1.5, 0)); }
    if (tier === "rare") { at = 0.42; len = 0.8; this.tween(a, { charge: 1, sx: 1.12, sy: 0.9 }, 0.18); this.tween(a, { charge: 0, sx: 1, sy: 1 }, 0.2, "out", 0.24); this.play(0.3, (c, k) => { const x = mix(a.x, hx, EZ.in(k)), y = mix(a.y - a.h * 0.6, hy, EZ.in(k)), an = Math.atan2(hy - a.y, hx - a.x); slash(c, x, y, 34 + 20 * k, an - 1.5, 3, 0.42, h, 16); glow(c, x, y, 50, h.mid, 0.6); }, { delay: 0.2 }); when(0.48, () => { land(34, 7, 0.16); this.play(0.45, (c, k) => { ring(c, hx, hy, 100 * EZ.out(k), 100 * EZ.out(k), h.hi, 5 * (1 - k)); for (let i = 0; i < 4; i++) slash(c, hx, hy, 50 + i * 12, i * 1.7, 2.4, clip(k * 1.4 - i * 0.1), h, 10); }); }); }
    if (tier === "epic") { at = 0.6; len = 1; this.tween(a, { charge: 1, lift: 150 }, 0.3, "out"); this.tween(a, { charge: 0.6 }, 0.1, "io", 0.3); this.tween(a, { x: hx, lift: a.hy - hy - a.h * 0.3, ghost: 1 }, 0.16, "in", 0.42); this.tween(a, { x: a.hx, lift: 0, charge: 0, ghost: 0 }, 0.45, "io", 0.72); this.play(0.58, (c) => { const [x, y] = this.mid(a); for (let i = 0; i < 3; i++) bolt(c, x, y, x + (random() - 0.5) * 120, y + (random() - 0.5) * 90, floor(this.t * 16) * 7 + i, h, 1, 1); }); when(0.58, () => { land(60, 11, 0.4); this.play(0.6, (c, k) => { c.globalAlpha = 1 - k; for (let i = 0; i < 7; i++) { const q = (i / 7) * TAU + rand(floor(this.t * 14) + i); bolt(c, hx, hy, hx + cos(q) * 130, hy + sin(q) * 110, floor(this.t * 14) * 5 + i * 11, h, 1.5, 2); } ring(c, hx, hy, 150 * EZ.out(k), 150 * EZ.out(k), h.hi, 8 * (1 - k)); }); }); }
    if (tier === "luffillion") { at = 1.15; len = 1.75; this.tween(this.st, { dark: 0.72 }, 0.25); this.tween(this.st, { dark: 0 }, 0.3, "out", 1.15); this.tween(a, { charge: 1, lift: 26 }, 0.6, "out"); this.tween(a, { charge: 0, lift: 0 }, 0.5, "io", 1.3); this.play(1.12, (c, k, p) => { const [x, y] = this.mid(a), q = EZ.io(clip(p / 0.9)); glow(c, x, y, 80 * q, "#ffc02e", 1); for (let i = 0; i < 18; i++) { const an = (i / 18) * TAU + this.t * 0.6, r = mix(190, 30, (p * 1.6 + rand(i)) % 1); path(c, [[x + cos(an) * r, y + sin(an) * r], [x + cos(an) * (r + 24), y + sin(an) * (r + 24)]], "#ffe9a0", 1.6); } seal(c, x, y - 60, 52 * q, 0.34, -this.t * 2, q, HUES.gold); if (p > 0.9) glow(c, x, y - 60, 60, "#ffffff", 1); }, { z: 5 }); this.play(0.62, (c, k, p) => { const [x, y] = this.mid(a), e = 1 - go(k, 0.55, 0.45); beam(c, x, y - 60, hx, hy, 24 * e * (1 + sp * 0.4), this.t, HUES.gold); glow(c, hx, hy, 150 * e, "#ffd24a", 1); if (p < 0.1) this.shake(16); }, { z: 5, delay: 1.1 }); when(1.16, () => { this.flash("#fff0b0", 1.1, 0.6); land(110, 16, 0.6); for (let i = 0; i < 4; i++) this.play(0.8, (c, k) => ring(c, hx, hy, 230 * EZ.out(k), 230 * EZ.out(k), i % 2 ? "#ffc02e" : "#ffffff", 9 * (1 - k)), { z: 4, delay: i * 0.07 }); }); }
    if (special && tier !== "luffillion") { this.play(at + 0.3, (c, k) => { const [x, y] = this.mid(a); glow(c, x, y, 70 * k, a.color, 1); ring(c, x, y, 90 * (1 - k), 90 * (1 - k), a.color, 3); }, { z: 4 }); when(at + 0.05, () => { this.play(0.7, (c, k) => { for (let i = 0; i < 6; i++) slash(c, hx, hy, 60 + i * 13, i * 1.05, 2.7, clip(k * 1.5 - i * 0.09), h, 18); glow(c, hx, hy, 160 * (1 - k), h.mid, 0.9); }, { z: 4 }); this.shake(14); }); len += 0.25; }
    return { at, len };
  }
  /** Words and numbers that jump out of a hit. */
  pop(x: number, y: number, text: string, col: string, size = 17, d = 1.1) { const dx = (random() - 0.5) * 10; this.play(d, (c, k) => { const e = EZ.back(clip(k * 6)), a = 1 - go(k, 0.7, 0.3); c.globalAlpha = a; c.font = `700 ${size * (0.5 + 0.5 * e)}px "Pixelify Sans", monospace`; c.textAlign = "center"; c.lineJoin = "round"; const X = x + dx, Y = y - 26 * EZ.out(k); c.strokeStyle = "#04020a"; c.lineWidth = 4.5; c.strokeText(text, X, Y); c.fillStyle = col; c.fillText(text, X, Y); }, { z: 5, add: false }); }
  /** A missed answer: she only has to look at you. */
  punish(a: Actor) { const [hx, hy] = this.heart(); this.tween(this.imu, { aR: 1.5 }, 0.12); this.tween(this.imu, { aR: this.form === 2 ? 0.7 : 0.1 }, 0.4, "io", 0.3); this.play(0.4, (c, k) => { const [x, y] = this.mid(a); beam(c, hx, hy, x, y, 7 * (1 - k), this.t, this.form === 3 ? HUES.fire : HUES.red); }, { z: 4 }); this.later(0.08, () => this.hurt(a)); }
  /** A turned ally leaps at one of you. */
  lunge(a: Actor, to: Actor) { this.tween(a, { ghost: 1, x: to.hx, y: to.hy, lift: 60 }, 0.22, "in"); this.later(0.24, () => { this.shake(7); this.motes.rubble(to.hx, to.hy, 8, 130); this.play(0.32, (c, k) => slash(c, to.hx, to.hy - 26, 44, -2.6, 3.2, k, HUES.red, 14), { z: 4 }); }); this.tween(a, { x: a.hx, y: a.hy, lift: 0, ghost: 0 }, 0.5, "io", 0.5); }
  /** Healing light, a freed soul, or a ward over everyone. */
  blessing(kind: "sanctuary" | "liberate" | "ward", who: Actor[]) { const h = kind === "sanctuary" ? HUES.green : kind === "ward" ? HUES.blue : HUES.gold; this.flash(h.mid, 0.3, 0.6); for (const a of who) { this.play(1.1, (c, k) => { const [x, y] = this.mid(a), e = pulse(k, 0, 1, 0.25); c.globalAlpha = e; const g = c.createLinearGradient(0, a.y - 150, 0, a.y); g.addColorStop(0, h.mid + "00"); g.addColorStop(1, h.mid + "aa"); c.fillStyle = g; c.fillRect(x - 20, a.y - 150, 40, 150); seal(c, x, a.y, 30, 0.24, this.t * 2, clip(k * 3), h); glow(c, x, y, 50, h.mid, 0.6); }, { z: 4 }); for (let i = 0; i < 16; i++) this.motes.add({ x: a.x + (random() - 0.5) * 34, y: a.y - random() * 20, vy: -40 - random() * 70, col: h.hi, life: 1, drag: 0.2 }); if (kind === "ward") { this.tween(a, { guard: 1 }, 0.3, "back"); this.tween(a, { guard: 0 }, 0.4, "in", 1.3); } } }

  /** Domi Reversi: the seal takes a fallen captain and turns them upside down, and they rise at her side. */
  freed(a: Actor) { this.flash("#ffd24a", 0.6, 0.6); this.shake(10); this.motes.burst(...this.mid(a), 60, 220, HUES.gold); this.play(0.9, (c, k) => { const [x, y] = this.mid(a); for (let i = 0; i < 12; i++) { const q = (i / 12) * TAU; path(c, [[x + cos(q) * 20 * (1 + k * 4), y + sin(q) * 20 * (1 + k * 4)], [x + cos(q) * 30 * (1 + k * 5), y + sin(q) * 30 * (1 + k * 5)]], "#fff0b0", 4 * (1 - k)); } }, { z: 4 }); a.thrall = false; a.mark = 0; this.regroup(); }

  // ---------- great moments ----------
  lights(from: Form) { // set the arena for a form with no transition
    this.form = from; const o = this.imu; Object.assign(this.st, { f: [0, 1, 2, 3][from], hall: from > 1 ? 1 : 0, dais: from > 1 ? 1 : 0, crack: [0, 0.3, 0.6, 1][from], eye: from === 3 ? 1 : 0, moths: from > 1 ? 0 : 1, dark: 0, seal: 0, sun: 0 });
    Object.assign(o, { ink: from ? 0 : 1, demon: from === 2 ? 1 : 0, a: from === 3 ? 0 : 1, scythe: from < 2 ? 1 : 0, tri: from === 2 ? 1 : 0, triA: 0.12, s: 1, sink: 0, eyes: 1, white: 0 }); Object.assign(this.dev, { up: from === 3 ? 1 : 0, hl: from === 3 ? 1 : 0, hr: from === 3 ? 1 : 0, black: 0, white: 0 }); this.poseHome(0.01);
  }
  intro() { // 7.5s: only her eyes, then the throne, then the moon
    this.lights(0); this.st.dark = 1; this.imu.eyes = 0; this.imu.sp = 0.2; this.cam.z = 2.1; this.cam.y = 150; for (const a of this.actors) a.alpha = 0;
    this.play(3.2, (c, k, p) => { for (let j = 0; j < 11; j++) { const a = j * 0.44 - 3.8, q = EZ.back(clip((p - 0.9 - ((j * 7) % 11) * 0.07) * 6)), x = this.imu.x + cos(a) * 23, y = this.imu.y - 64 + sin(a) * 20; if (q <= 0) continue; const f = 1 - go(p, 2.8, 0.4); c.globalAlpha = f; c.beginPath(); c.moveTo(x - 3.4, y); c.quadraticCurveTo(x, y - 3.4 * q, x + 3.4, y); c.quadraticCurveTo(x, y + 3.4 * q, x - 3.4, y); c.fillStyle = "#ffe8d8"; c.fill(); c.globalCompositeOperation = "source-over"; c.fillStyle = "#e01030"; c.fillRect(x - 1, y - 1.2 * q, 2, 2.4 * q); c.globalCompositeOperation = "lighter"; glow(c, x, y, 9, "#ff1030", 0.6); } const b = go(p, 1.9, 0.15); if (b > 0) for (const s of [-1, 1]) { glow(c, s * 4 - 1, this.imu.y - 63, 16, "#ff1030", b * 0.9); ring(c, s * 4 - 1, this.imu.y - 63, 3, 2 * b, "#ffd0c0", 1); } }, { z: 5 });
    this.tween(this.st, { dark: 0 }, 1.4, "io", 2.7); this.tween(this.imu, { eyes: 1 }, 0.2, "lin", 2.6); this.tween(this.cam, { z: 1.55, y: 96 }, 2.4, "io", 1.2); this.tween(this.cam, { z: 1, y: 0 }, 1.6, "io", 4.4); this.tween(this.imu, { sp: 1.2 }, 0.5, "back", 4.2); this.tween(this.imu, { sp: 0.55 }, 0.9, "io", 5.2);
    this.play(0.9, (c, k) => { const [x, y] = this.heart(); for (let i = 0; i < 3; i++) ring(c, x, y, 260 * EZ.out(clip(k * 1.2 - i * 0.1)), 200 * EZ.out(clip(k * 1.2 - i * 0.1)), "#9cd4ff", 5 * (1 - k)); }, { delay: 4.25 }); this.later(4.3, () => { {this.shake(12); this.flash("#6fb8ff", 0.6, 0.6); this.st.seal = 1.4; this.tween(this.st, { seal: 0 }, 1.6); } });
    this.actors.forEach((a, i) => { const s = a.hx > 0 ? 1 : -1; a.x = a.hx + s * 130; this.tween(a, { alpha: 1 }, 0.1, "lin", 5 + i * 0.14); this.tween(a, { x: a.hx }, 0.4, "out", 5 + i * 0.14); }); return 6.6;
  }
  toCrowned() { // I to II: the shadow cracks, the moon dies
    const o = this.imu; this.form = 1; this.tween(this.cam, { z: 1.45, y: 74 }, 0.7); this.tween(o, { y: -52, aR: 0.9, aL: 0.9, sp: 0.4 }, 0.9);
    this.play(2.0, (c, k, p) => { const [x, y] = this.heart(); for (let i = 0; i < 9; i++) { const q = go(p, i * 0.13, 0.35), a = rand(i * 3) * TAU; if (q > 0) bolt(c, x, y, x + cos(a) * 52 * q, y + sin(a) * 60 * q, i * 17 + floor(this.t * 8), HUES.white, 1.2, 1); } glow(c, x, y, 90 * k, "#dff2ff", k * k); }, { z: 2 });
    this.tween(this.st, { f: 1 }, 2.2, "io", 0.6); this.tween(this.st, { rush: this.st.rush + 1.6 }, 3, "io");
    this.later(2.05, () => { {o.ink = 0; this.flash("#ffffff", 1.4, 0.8); this.shake(15); this.motes.burst(o.x, o.y - 48, 120, 300, HUES.white); for (let i = 0; i < 40; i++) this.motes.add({ x: o.x + (random() - 0.5) * 60, y: o.y - random() * 90, vx: (random() - 0.5) * 260, vy: (random() - 0.7) * 260, g: 200, col: "#05040e", add: false, s: 3 + random() * 5, life: 1.1 }); this.tween(o, { sp: 1.35, aR: 1.5, aL: 1.5 }, 0.3, "back"); this.st.crack = 0.3; this.play(1, (c, q) => { for (let i = 0; i < 4; i++) ring(c, o.x, o.y - 48, 300 * EZ.out(clip(q * 1.2 - i * 0.08)), 260 * EZ.out(clip(q * 1.2 - i * 0.08)), i % 2 ? "#ff5a6e" : "#ffffff", 7 * (1 - q)); }); } });
    this.tween(this.cam, { z: 1, y: 0 }, 0.9, "io", 2.7); this.later(3.7, () => this.poseHome(0.4)); return 4;
  }
  toDemon() { // II to III: she turns the seal on herself and the hall comes down
    const o = this.imu; this.form = 2; this.tween(this.cam, { z: 1.5, y: 82 }, 0.6); this.tween(o, { y: -56, aR: 1.95, aL: 0.2 }, 0.4, "back"); this.tween(o, { aR: -0.3, aL: -0.3, sp: 0.3 }, 0.3, "in", 1.5);
    this.play(1.9, (c, k, p) => { const R = mix(74, 14, EZ.in(go(p, 1.4, 0.45))), y = o.y - 46; seal(c, 0, y, R, 1, -p * (1 + 5 * go(p, 1.2, 0.6)), EZ.io(clip(p / 0.8)), HUES.red, 1, go(p, 0.8, 0.3)); for (let i = 0; i < 4; i++) bolt(c, cos(i * 1.7 + p * 9) * R * 1.4, y + sin(i * 1.7 + p * 9) * R * 1.4, 0, y, floor(this.t * 12) * 3 + i, HUES.red, 0.9, 1); }, { z: 3 });
    this.tween(this.st, { dark: 1 }, 0.12, "in", 1.88); this.tween(this.st, { dark: 0 }, 0.05, "lin", 2.86);
    this.play(0.98, (c, k, p) => { for (let j = 0; j < 13; j++) { const q = EZ.back(clip((p - 0.08 - ((j * 7) % 13) * 0.035) * 9)), a = (j / 13) * TAU, x = cos(a) * 62, y = -100 + sin(a) * 50; if (q <= 0) continue; const w = 7 * q, h = 3.4 * q; c.beginPath(); c.moveTo(x - w, y); c.quadraticCurveTo(x, y - h * 2, x + w, y); c.quadraticCurveTo(x, y + h * 2, x - w, y); c.fillStyle = "#ffd8c8"; c.fill(); c.globalCompositeOperation = "source-over"; c.fillStyle = "#e01030"; c.fillRect(x - 2, y - h, 4, h * 2); c.fillStyle = "#050005"; c.fillRect(x - 0.6, y - h, 1.2, h * 2); c.globalCompositeOperation = "lighter"; glow(c, x, y, 14, "#c00020", 0.5); } const b = go(p, 0.62, 0.1); for (const s of [-1, 1]) { ring(c, s * 17, -104, 10 * b, 3 * b, "#ffc9b8", 2); glow(c, s * 17, -104, 26 * b, "#ff1030", 0.8 * b); } }, { z: 5, delay: 1.9 });
    this.later(2.88, () => { {Object.assign(o, { demon: 1, scythe: 0, sp: 1, y: -30, w: 0.05, s: 0.8, aR: -0.2, aL: -0.2 }); this.st.moths = 0; this.st.crack = 0.6; this.flash("#ff4a3c", 1.5, 0.9); this.shake(16); this.motes.burst(0, -80, 150, 380, HUES.red); this.tween(o, { w: 1, s: 1.12, y: -34, aR: 1.3, aL: 1.3 }, 0.3, "back"); this.tween(o, { s: 1 }, 0.8, "io", 0.5); this.tween(this.st, { hall: 1, dais: 1 }, 3.4, "out"); this.tween(this.st, { f: 2 }, 1.8, "out"); for (let x = -140; x < 150; x += 18) this.motes.rubble(x, 20, 5, 260); this.play(1.2, (c, q) => { for (let i = 0; i < 5; i++) ring(c, 0, -80, 340 * EZ.out(clip(q * 1.2 - i * 0.07)), 300 * EZ.out(clip(q * 1.2 - i * 0.07)), i % 2 ? "#ff2446" : "#ffd6cc", 10 * (1 - q)); for (let i = 0; i < 5; i++) bolt(c, (i - 2) * 60, -260, (rand(i + floor(this.t * 9)) - 0.5) * 240, 40, floor(this.t * 12) + i * 7, HUES.red, 1.6, 2); }, { z: 4 }); this.tween(o, { tri: 1 }, 0.3, "back", 1.1); o.triA = 0.12; } });
    this.tween(this.cam, { z: 1, y: 0 }, 0.4, "out", 2.9); this.later(4.8, () => this.poseHome(0.4)); return 5.2;
  }
  toDevourer() { // III to IV: she sinks, silence, the sky opens its eye
    const o = this.imu; this.tween(o, { aR: 2.2, aL: 2.2, y: -24 }, 0.5, "back"); this.tween(o, { sink: 1, tri: 0 }, 1.1, "in", 0.7); this.play(2, (c, k, p) => seal(c, 0, 8, 120 * EZ.out(clip(p * 1.6)) * (1 - go(p, 1.75, 0.2)), 0.24, p * 2, clip(p * 1.5), HUES.red, 1, 1), { z: 0 }); this.tween(this.st, { seal: 1.5 }, 1.4); this.tween(this.st, { seal: 0 }, 0.3, "in", 1.7);
    this.tween(this.st, { dark: 0.85 }, 0.4, "io", 1.8); this.tween(this.st, { dark: 0 }, 0.5, "io", 2.9); this.tween(this.st, { f: 3 }, 1.2, "io", 1.9); this.tween(this.st, { eye: 1 }, 0.5, "back", 2.85); this.dev.up = 0; this.dev.black = 0;
    const once = (at: number, f: () => void) => this.later(at, f);
    once(1.8, () => { this.form = 3; o.a = 0; }); once(2.9, () => { this.shake(10); this.flash("#ff8a24", 0.7, 0.6); });
    once(3.6, () => { this.dev.hlx = -118; this.dev.hly = 6; this.tween(this.dev, { hl: 1 }, 0.22, "out"); }); once(3.8, () => { this.shake(14); this.motes.rubble(-118, 20, 26, 260); this.st.crack = 0.8; }); once(4.1, () => { this.dev.hrx = 118; this.tween(this.dev, { hr: 1 }, 0.22, "out"); }); once(4.3, () => { this.shake(15); this.motes.rubble(118, 20, 26, 260); this.st.crack = 1; });
    once(4.5, () => { this.tween(this.dev, { up: 1 }, 1.0, "out"); this.shake(8); }); once(5.5, () => { this.tween(this.dev, { jaw: 1 }, 0.15, "out"); this.tween(this.dev, { jaw: 0 }, 0.6, "io", 1); this.shake(16); this.dev.shake = 5; this.tween(this.dev, { shake: 0 }, 1.1); this.flash("#ff6a14", 0.8, 0.8); this.play(1.1, (c, k) => { for (let i = 0; i < 6; i++) ring(c, 0, -80, 360 * EZ.out(clip(k * 1.3 - i * 0.09)), 320 * EZ.out(clip(k * 1.3 - i * 0.09)), i % 2 ? "#ff8a24" : "#fff0b8", 9 * (1 - k)); }, { z: 4 }); });
    this.tween(this.cam, { z: 1.12, y: 20 }, 1.6, "io", 0.1); this.tween(this.cam, { z: 1, y: 0 }, 0.8, "io", 4.3); return 7;
  }
  /** Two wills meeting: `p` runs from 0 (hers) to 1 (yours). */
  clash(getP: () => number, L: Actor[], d: number) {
    this.tween(this.cam, { z: 1.1, y: 8 }, 0.4); this.tween(this.cam, { z: 1, y: 0 }, 0.5, "io", d); this.tween(this.st, { dark: 0.25 }, 0.3); this.tween(this.st, { dark: 0 }, 0.3, "io", d); for (const a of L) { this.tween(a, { charge: 1 }, 0.3); this.tween(a, { charge: 0 }, 0.4, "io", d); }
    this.play(d, (c) => { const [hx, hy] = this.heart(), q = getP(), mx = 0, my = mix(48, hy + 26, q), hue = this.form === 3 ? HUES.fire : HUES.red; beam(c, hx, hy, mx, my, 13, this.t, hue); for (const a of L) { const [x, y] = this.mid(a); beam(c, x, y - 8, mx, my, 6.5, this.t + a.phase, { lo: "#1a2cff", mid: a.color, hi: "#ffffff" }); } glow(c, mx, my, 70 + 14 * sin(this.t * 30), "#ffffff", 0.9); for (let i = 0; i < 4; i++) { const an = rand(floor(this.t * 14) + i) * TAU; bolt(c, mx, my, mx + cos(an) * 90, my + sin(an) * 60, floor(this.t * 14) * 3 + i, i % 2 ? hue : HUES.blue, 1.2, 1); } if (random() < 0.7) this.motes.burst(mx, my, 3, 240, random() < 0.5 ? hue : HUES.blue); this.shake(4); }, { z: 5 });
  }
  victory() { // she comes apart into light and butterflies, and morning reaches the hall
    const once = (at: number, f: () => void) => this.later(at, f); this.tween(this.dev, { jaw: 1, shake: 7 }, 0.2); this.dev.white = 0.4; this.tween(this.cam, { z: 1.25, y: 34 }, 1.8);
    this.play(2.6, (c, k, p) => { for (let i = 0; i < 14; i++) { const q = go(p, i * 0.15, 0.3), a = rand(i * 5) * TAU; if (q <= 0) continue; const w = (0.05 + 0.05 * rand(i)) * q; c.globalAlpha = 0.8; c.fillStyle = i % 2 ? "#ffe9a0" : "#ffffff"; c.beginPath(); c.moveTo(0, -110); c.lineTo(cos(a - w) * 420, -110 + sin(a - w) * 420); c.lineTo(cos(a + w) * 420, -110 + sin(a + w) * 420); c.fill(); } glow(c, 0, -110, 170 * k, "#fff6d8", k); }, { z: 4 }); this.tween(this.dev, { white: 1 }, 2.4, "in"); this.play(2.5, () => this.shake(6), { z: 0 });
    once(2.6, () => { this.flash("#ffffff", 3, 1.8); this.shake(16); Object.assign(this.dev, { up: 0, hl: 0, hr: 0 }); this.st.eye = 0; this.st.f = 0; this.st.crack = 0.15; this.st.hall = 1; this.tween(this.st, { hall: 0, dais: 0 }, 3.6, "io"); this.st.moths = 1; this.form = 0; this.imu.a = 0; this.tween(this.cam, { z: 1, y: 0 }, 1.6); for (let i = 0; i < 70; i++) { const a = random() * TAU, v = 80 + random() * 260; this.play(3.4, (c, k) => moth(c, cos(a) * v * EZ.out(k), -110 + sin(a) * v * 0.8 * EZ.out(k) - 60 * k, 1 + rand(i), this.t + i, i % 3 ? HUES.blue : HUES.gold, 1 - k * k), { z: 4, add: false }); } }); for (const a of this.actors) if (!a.thrall) this.tween(a, { charge: 0 }, 0.3); once(3.2, () => { for (const a of this.actors) { a.thrall = false; a.mark = 0; } this.regroup(); }); return 4.6;
  }
  stop() { this.stage?.stop(); }
}
