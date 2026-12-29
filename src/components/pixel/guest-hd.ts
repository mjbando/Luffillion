import type { Look } from "./chest-looks";
import { figureFromLook, trimTop } from "./generated";
import { Detail, S, autoShade, selOut, upscale } from "./mythic-hd";
import { ink, shade, type Pixels, type Pose, type RunnerSprite } from "./kit";

// One-of-one skins for real creators who played Luffillion. Same high-detail pipeline as the mythics, so they stand
// next to the crew as if they had always been in it, inside a clean aura of solid gold that no other rarity has.

type Px = [number, number];
const M = 12, HEADROOM = 10, PAD = 9;
const HAIR = "#5a392a", HAIR_L = "#80543c", HAIR_LL = "#a4714f", HAIR_D = "#3a231c", BAND = "#fdfbf5", BAND_D = "#cfcadb", BAND_DD = "#a7a1bd";
const NAVY = "#2b3768", NAVY_L = "#4a5a9a", NAVY_D = "#1a2246", TEE = "#f6f3ee", TEE_D = "#d3cddb", CUP = "#23222b", CUP_L = "#4c4a58", STACHE = "#6e4632";
const G = { hi: "#fff9d2", lt: "#ffe683", mid: "#ffc832", dk: "#c98a14", dd: "#7c4c0a" };

const LOOK: Look = { h: HAIR, hs: "short", sk: "#f6cdb2", t: NAVY, sl: NAVY, l: "#2a2c3a", sh: "#f1efe9", fx: G.mid };

/** The headband captain: brown waves, a white headband, big headphones, a moustache, and a blazer over a plain white tee. */
function paint(d: Detail, frame: number) {
  const { hx, hy, hw, cx, tx, ty, tw, th, tc, sk } = d, r = hx + hw, sway = frame % 2;
  // ---------- Face ----------
  d.eyes("stern", "#5f8fb8", HAIR_D);
  d.f(d.L - 1, d.ey - 4, d.R - d.L + 5, 3, sk); d.f(d.L - 1, d.ey - 2, 4, 1, HAIR_D).f(d.R, d.ey - 2, 4, 1, HAIR_D).f(d.L, d.ey - 3, 2, 1, HAIR).f(d.R + 1, d.ey - 3, 2, 1, HAIR);
  d.f(cx - 2, hy + 12, 4, 2, sk).f(cx - 3, hy + 11, 6, 1, STACHE).f(cx - 4, hy + 12, 2, 1, STACHE).f(cx + 2, hy + 12, 2, 1, STACHE).f(cx - 1, hy + 11, 2, 1, shade(STACHE, 0.2)).f(cx - 1, hy + 13, 3, 1, "#b8646a");
  d.f(d.L - 1, d.ey + 3, 2, 1, "#efae98").f(d.R + 2, d.ey + 3, 2, 1, "#efae98");
  // ---------- The headband, with its two tails caught by the wind ----------
  d.asBody(() => {
    // Two ribbons from the knot, each a clean shape with one outline around the pair.
    const tails = new Map<string, string>(), strip = (L: number[]) => L.forEach((y, x) => { for (let k = 0; k < 3; k++) tails.set(`${r + 4 + x},${hy + y + k}`, k === 2 ? BAND_D : BAND); });
    strip([6, 7, 8 + sway, 10 + sway, 11 + sway]); strip([2, 2, 3, 4 - sway, 4 - sway, 3, 3]);
    for (const k of tails.keys()) { const [x, y] = k.split(",").map(Number); for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) if (!tails.has(`${x + a},${y + b}`)) d.r(x + a, y + b, 1, 1, "#4a4568"); }
    for (const [k, c] of tails) { const [x, y] = k.split(",").map(Number); d.d(x, y, c); }
    d.r(hx - 1, hy + 1, hw + 2, 4, BAND).r(hx - 1, hy + 4, hw + 2, 1, BAND_D).r(hx + 4, hy + 3, 3, 1, "#e6e1ee").r(cx + 3, hy + 2, 3, 1, "#e6e1ee").d(cx, hy + 3, "#e6e1ee");
  });
  // ---------- Hair: parted waves piled over the band ----------
  const cells = new Map<string, string>(), blob = (x0: number, y0: number, rx: number, ry: number, c: string) => { for (let y = Math.floor(y0 - ry); y <= y0 + ry; y++) for (let x = Math.floor(x0 - rx); x <= x0 + rx; x++) if (((x - x0) / rx) ** 2 + ((y - y0) / ry) ** 2 <= 1) cells.set(`${x},${y}`, c); };
  blob(cx - 0.5, hy - 3, 9.4, 5.2, HAIR); blob(cx - 6, hy - 3.5, 5.6, 5, HAIR); blob(cx + 5.2, hy - 4, 6.2, 5.2, HAIR); blob(hx - 1, hy + 1, 3.2, 4.2, HAIR); blob(r, hy + 0.6, 3.4, 4.4, HAIR);
  for (let x = hx + 2; x < r - 2; x++) for (let y = hy + 1; y < hy + 5; y++) cells.delete(`${x},${y}`);
  const curl = (x0: number, y0: number, rows: string[]) => rows.forEach((row, y) => [...row].forEach((k, x) => { const c = ({ a: HAIR_LL, b: HAIR_L, c: HAIR, d: HAIR_D } as Record<string, string>)[k]; if (c) cells.set(`${x0 + x},${y0 + y}`, c); }));
  blob(cx - 3, hy - 7.5, 5, 2.6, HAIR); blob(cx + 6, hy - 8, 4.6, 2.8, HAIR); blob(cx + 9.5, hy - 5, 2.4, 3, HAIR); blob(cx - 10, hy - 4.5, 2.2, 3, HAIR);
  // Loose waves, each with a lit crest and a dark fold under it, tumbling away from an off-centre parting.
  curl(hx - 4, hy - 8, ["....baaab...", "...baabbbcd.", "..baabccccd.", ".baabcccddb.", ".babcccdbab.", ".bbcccdbabcd", ".bbccdbabccd", ".bcccdbbccd.", "..cccdbccd..", "..bccdccd...", "..bccd.d....", "...cd......."]);
  curl(cx - 3, hy - 10, [".baab..........", "baabb.....baab.", "abb.....baabbb."]); curl(cx - 1, hy - 9, ["...baaaab....", "..baabbbbcd..", ".dbabcccccbd.", "dbabccddbabcd", "dbbcdbbaabbcd", "dbccdbabbccbd", "dbcdbabcccdbc", ".dcdbbccccdbc", "..ddbcccd.dbc", "...dccd...dbc", "...........cc", "...........cd"]);
  d.asBody(() => { for (const [k, c] of cells) { const [x, y] = k.split(",").map(Number); d.r(x, y, 1, 1, c); }
    for (const k of cells.keys()) { const [x, y] = k.split(",").map(Number); for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) if (!cells.has(`${x + a},${y + b}`)) d.u(x + a, y + b, 1, 1, "#21130f"); }
  });
  // ---------- Headphones ----------
  d.asBody(() => { for (const k of [0, 1]) { const x = k ? r - 1 : hx - 4, inner = k ? x : x + 4, outer = k ? x + 4 : x;
    d.r(k ? r + 1 : hx - 2, hy, 1, 5, CUP).d(k ? r + 1 : hx - 2, hy + 1, CUP_L);
    d.r(x + 1, hy + 4, 3, 1, ink).r(x, hy + 5, 5, 7, ink).r(x + 1, hy + 12, 3, 1, ink).r(x + 1, hy + 5, 3, 7, CUP).r(inner, hy + 6, 1, 5, "#15141b").r(outer, hy + 6, 1, 5, CUP).d(k ? x + 2 : x + 1, hy + 5, CUP_L).r(k ? x + 3 : x + 1, hy + 6, 1, 3, CUP_L).r(x + 2, hy + 7, 1, 3, G.mid).d(x + 2, hy + 7, G.hi); } });
  // ---------- White tee under an open navy blazer, piped in gold ----------
  d.r(tc - 3, ty + 1, 6, th - 3, TEE).r(tc - 3, ty + 1, 1, th - 3, TEE_D).r(tc + 2, ty + 3, 1, th - 5, "#e6e1e8").r(tc - 2, ty + 1, 4, 1, sk).r(tc - 2, ty + 2, 4, 1, TEE_D).d(tc, ty + 8, TEE_D).d(tc - 1, ty + 12, TEE_D).d(tc + 1, ty + 13, TEE_D);
  for (let i = 0; i < 9; i++) { const o = i < 5 ? 4 + (i >> 1) : 6 - ((i - 5) >> 1), e = i < 5 ? 1 : 0; for (const k of [-1, 1]) { const x = k < 0 ? tc - o - 1 + e : tc + o - e; d.r(Math.min(x, k < 0 ? tc - 4 : tc + 3), ty + 1 + i, Math.max(1, o - 3), 1, NAVY_L).d(x, ty + 1 + i, G.mid); } }
  for (let y = ty + 10; y < ty + th - 1; y++) d.d(tc - 4, y, G.mid).d(tc + 3, y, G.mid);
  d.r(tx + 2, ty + th - 6, 2, 1, NAVY_D).r(tx + tw - 4, ty + th - 6, 2, 1, NAVY_D).d(tc - 5, ty + 12, G.lt).d(tc - 5, ty + 15, G.lt).r(tx + tw - 4, ty + 8, 2, 1, BAND).d(tx + tw - 4, ty + 7, BAND);
  d.asBody(() => { for (const k of [0, 1]) for (let y = ty + th - 3; y < ty + th + 5; y++) { const w = 2 + ((y - ty - th + 3) >> 2); d.u(k ? tx + tw - 1 : tx - w + 1, y, w, 1, y > ty + th + 3 ? G.mid : k ? NAVY : NAVY_D); } });
  for (const [x, y] of [[d.lx, d.lhy], [d.rx, d.rhy]] as Px[]) d.r(x, y - 2, d.aw, 1, G.mid).d(x + 1, y - 2, G.hi).r(x, y - 1, d.aw, 1, TEE);
  for (const [x, y] of [[d.lx, d.lhy], [d.rx, d.rhy]] as Px[]) d.r(x + 1, ty + 3, d.aw - 2, y - ty - 6, NAVY).r(x + 1, ty + 3, 1, y - ty - 7, NAVY_L).d(x + d.aw - 2, ty + 8, NAVY_D);
  // ---------- His weapon of choice ----------
  d.asBody(() => { const x = d.rx + d.aw - 2, y = d.rhy - 5; d.r(x, y, 5, 1, ink).r(x - 1, y + 1, 7, 6, ink).r(x, y + 7, 5, 1, ink).r(x, y + 1, 5, 6, "#5d6577").r(x, y + 1, 1, 5, "#98a2b8").r(x + 2, y + 1, 1, 3, ink).d(x + 2, y + 2, G.lt).r(x + 1, y + 5, 3, 1, G.mid).d(x + 1, y + 1, "#c2cadb"); d.r(x, y + 7, 2, 2, sk).d(x - 1, y + 4, sk).d(x - 1, y + 5, shade(sk, -0.18)); });
}

/** Solid gold light: a white-hot outline, two bands of gold, tongues of flame and a few drifting stars. */
function goldAura(p: Pixels, body: boolean[][], frame: number) {
  const w = p.width + PAD * 2, h = p.height + PAD * 2, isBody = (x: number, y: number) => !!body[y - PAD]?.[x - PAD];
  p.cells = Array.from({ length: h }, (_, y) => Array.from({ length: w }, (_, x) => p.cells[y - PAD]?.[x - PAD] ?? ".")); p.width = w; p.height = h;
  const ring = Array.from({ length: h }, () => Array<number>(w).fill(0)); let edge: Px[] = [];
  const near: Px[] = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]], free = (x: number, y: number) => x >= 0 && y >= 0 && x < w && y < h && !isBody(x, y) && p.cells[y][x] === ".", put = (x: number, y: number, c: string) => { if (free(x, y)) p.cells[y][x] = p.key(c); };
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (free(x, y) && near.slice(0, 4).some(([a, b]) => isBody(x + a, y + b))) { ring[y][x] = 1; edge.push([x, y]); }
  for (let k = 2; k <= 5; k++) { const next: Px[] = []; for (const [x, y] of edge) for (const [a, b] of near) if (free(x + a, y + b) && !ring[y + b][x + a]) { ring[y + b][x + a] = k; next.push([x + a, y + b]); } edge = next; }
  const roll = (n: number) => { const v = Math.sin(n * 127.1 + 11.7) * 43758.5; return v - Math.floor(v); };
  for (let x = 3, last = -9; x < w - 3; x++) for (let y = 1; y < h; y++) if (ring[y][x] === 1 && isBody(x, y + 1) && !isBody(x, y - 1)) { if (x - last < 3 || roll(x) < 0.3) break; last = x; const L = 5 + Math.floor(roll(x + 3) * 6) + ((x + frame * 2) % 3), lean = roll(x + 7) > 0.5 ? 1 : -1; for (let i = 1; i <= L; i++) { const t = i / L, X = x + (t > 0.55 ? lean : 0) + (t > 0.85 ? lean * (frame % 2) : 0), c = t < 0.3 ? G.hi : t < 0.6 ? G.lt : t < 0.85 ? G.mid : G.dk; if (y - i < 0 || isBody(X, y - i)) break; put(X, y - i, c); if (t < 0.75) put(X + 1, y - i, t < 0.4 ? G.lt : G.mid); if (t < 0.45) put(X - 1, y - i, G.mid); } break; }
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const k = ring[y][x]; if (k === 1) put(x, y, G.hi); else if (k === 2) put(x, y, G.mid); else if (k === 3) put(x, y, `${G.mid}b8`); else if (k === 4) put(x, y, (x + y + frame) % 2 ? `${G.dk}90` : `${G.mid}60`); else if (k === 5 && (x + y + frame) % 2 === 0) put(x, y, `${G.mid}3c`); }
  for (let i = 0; i < 7; i++) { const a = i * 0.9 + frame * 0.5, x = Math.round(w / 2 + Math.cos(a) * (w / 2 - 6)), y = Math.round(h * 0.42 + Math.sin(a * 1.7 + i) * h * 0.34); if (![[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1]].every(([p1, q1]) => free(x + p1, y + q1) || ring[y + q1]?.[x + p1] > 2)) continue; put(x, y, "#ffffff"); put(x + 1, y, G.lt); put(x - 1, y, G.lt); put(x, y + 1, G.lt); put(x, y - 1, G.lt); }
}

/** `drawn` keeps the glow apart from the body, so only the glow moves. */
function build(pose: Pose, frame: number): RunnerSprite {
  const { f } = figureFromLook(LOOK, G.mid, pose, true), face = new Set([f.sk, shade(f.sk, -0.2), shade(f.sk, -0.25)]);
  const mask = f.p.cells.map((row, y) => row.map((k, x) => k !== "." && (face.has(f.p.palette[k]) || (f.p.palette[k] === ink && x > f.hx && x < f.hx + f.hw - 1 && y > f.hy && y < f.hy + f.hh))));
  const p = upscale(f.p), wide = (row: boolean[]) => [...Array<boolean>(M).fill(false), ...row, ...Array<boolean>(M).fill(false)], solid = p.cells.map((row) => row.map((k) => k !== "."));
  p.cells = [...Array.from({ length: HEADROOM }, () => Array<string>(p.width + M * 2).fill(".")), ...p.cells.map((row) => [...Array<string>(M).fill("."), ...row, ...Array<string>(M).fill(".")])]; p.width += M * 2; p.height += HEADROOM;
  const body = [...Array.from({ length: HEADROOM }, () => Array<boolean>(p.width).fill(false)), ...solid.map(wide)], o = HEADROOM / S;
  autoShade(p); selOut(p);
  const d = new Detail(p, { ...f, hy: f.hy + o, ty: f.ty + o, lhy: f.lhy + o, rhy: f.rhy + o, bottom: f.bottom + o, g: { ...f.g, legY: f.g.legY + o } }, LOOK, G.mid, pose, [...Array.from({ length: o }, () => Array<boolean>(f.p.width).fill(false)), ...mask], body, M);
  paint(d, frame); const top = trimTop(p); body.splice(0, top);
  const still = p.cells.map((r) => [...r]); goldAura(p, body, frame);
  const blank = ".".repeat(p.width), side = ".".repeat(PAD), only = [...Array<string>(PAD).fill(blank), ...still.map((r) => side + r.join("") + side), ...Array<string>(PAD).fill(blank)], glow = p.cells.map((r, y) => r.map((k, x) => (only[y][x] === "." ? k : ".")).join(""));
  return { ...p.finish(d.hx - 6 + PAD, Math.max(0, d.hy - 6 - top + PAD)), scale: S, bleed: PAD, layers: { body: only, aura: glow } };
}
const hd = new Map<string, RunnerSprite>();
export function guestHd(running = false, time = 0, frame = 0): RunnerSprite { const pose: Pose = running ? (Math.floor(time / 110) % 2 ? 1 : 0) : -1, k = `${pose}/${frame}`; let s = hd.get(k); if (!s) hd.set(k, (s = build(pose, running ? pose + 1 : frame))); return s; }

/** The same captain at the size of the daily voyage. */
const small = new Map<Pose, RunnerSprite>();
export function guestRunner(pose: Pose): RunnerSprite {
  let s = small.get(pose); if (s) return s;
  const { f } = figureFromLook(LOOK, G.mid, pose), { p, hx, hy, hw, cx, tx, ty, tw, th } = f, r = hx + hw;
  p.r(hx - 1, hy - 2, hw + 2, 3, HAIR).r(hx + 1, hy - 3, 3, 1, HAIR).r(cx, hy - 3, 4, 1, HAIR).r(hx + 1, hy - 2, 2, 1, HAIR_LL).r(cx + 1, hy - 2, 2, 1, HAIR_LL).r(cx - 1, hy - 2, 1, 2, HAIR_D).r(hx - 1, hy + 1, 1, 2, HAIR).r(r, hy + 1, 1, 2, HAIR);
  p.r(hx, hy + 1, hw, 2, BAND).r(hx, hy + 2, hw, 1, "#e4e0ea").r(r + 1, hy + 1, 2, 1, BAND).r(r + 2, hy + 2, 2, 1, BAND_D);
  p.r(hx - 2, hy + 3, 2, 4, CUP).r(r, hy + 3, 2, 4, CUP).r(hx - 2, hy + 4, 1, 1, G.mid).r(r + 1, hy + 4, 1, 1, G.mid).r(cx - 2, hy + 6, 4, 1, STACHE);
  p.r(cx - 1, ty + 1, 2, th - 2, TEE).r(cx - 2, ty + 1, 1, 3, NAVY_L).r(cx + 1, ty + 1, 1, 3, NAVY_L).r(tx + 1, ty + th - 2, 2, 1, G.mid).r(tx + tw - 3, ty + th - 2, 2, 1, G.mid);
  const top = trimTop(p), pad = p.aura(G.lt, G.mid, 2); s = p.finish(Math.max(0, hx - 3 + pad), Math.max(0, hy - 3 - top + pad)); small.set(pose, s); return s;
}
