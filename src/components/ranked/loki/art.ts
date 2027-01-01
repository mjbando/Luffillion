/**
 * Everything the Loki raid draws with. Loki is his own celestial sprite, drawn over at three times the detail and given
 * new armour for each form. The World Tree gate, its guardians, the hammer, the squirrel and the dragon are original
 * art after the Norse myths. All of it is painted at two pixels to one unit, the size it is shown at.
 */
import { solid, tone } from "../raid/imu-art";

export type Img = HTMLCanvasElement;
export { solid, tone };
/** His measures: he stands on (CX, FOOT); every picture of him is PW by PH and starts OX to the left of and OY above that count. Then his shoulders, the hands that hold things, and the neck his head turns on. */
export const LK = { PW: 104, PH: 104, OX: 6, OY: 12, CX: 44, FOOT: 88, sl: [25.5, 45], hl: [14.5, 37], sr: [63.5, 45], hr: [72, 66], neck: [44.5, 38], eye: [44.5, 25.6] } as const;
const { round, min, max } = Math;
const blank = document.createElement("canvas"); blank.width = blank.height = 1;
/** What he is made of, from the back to the front. The shoulder plates come with the armour. */
export const limbs = (f: number) => (f ? ["cape", "body", "armR", "top", "armL", "head"] : ["cape", "body", "armR", "armL", "head"]) as readonly ("cape" | "body" | "armR" | "top" | "armL" | "head")[];
const set = (f: number) => limbs(f).flatMap((p) => [`loki${f}-${p}`, `loki${f}-${p}-glow`]);
const FIRST = ["gate", "gate-glow", "leaves", "statue", "statue-glow", "statue-crack", "shore", "isle0", "isle1", "isle1-glow", ...set(0), "hammer", "hammer-glow", "link0", "link1", "boom", "dust", "crack", "spikes", "fire", "icicle"];
const LATER = [...set(1), ...set(2), "halo1", "halo1-glow", "halo2", "halo2-glow", "squirrel", "squirrel-glow", "bough", "bough-glow", "dragon-head", "dragon-head-glow", "dragon-jaw", "dragon-ring", "dragon-body", "dragon-body-glow", "dragon-claw", "dragon-wing", "dragon-wing-glow"];
const store = new Map<string, Img>(), made = new Map<string, Img>();
const where = () => (globalThis as { LOKI_ART?: string }).LOKI_ART ?? "/arena/art/loki/";
const fetchOne = async (n: string) => { if (store.has(n)) return; const i = new Image(); i.src = n.startsWith("cor/") ? `${(globalThis as { CORRIDA_ART?: string }).CORRIDA_ART ?? "/arena/art/corrida/"}${n.slice(4)}.webp` : `${where()}${n}.webp`; await i.decode(); const c = document.createElement("canvas"); c.width = i.width; c.height = i.height; c.getContext("2d")!.drawImage(i, 0, 0); store.set(n, c); };
let first: Promise<void> | null = null, rest: Promise<void> | null = null;
const again = async (n: string) => { for (let k = 0; k < 3; k++) try { await fetchOne(n); return; } catch { await new Promise((r) => setTimeout(r, 400 * (k + 1))); } };
/** What the first form needs, then everything else behind it. */
export const loadArt = () => (first ??= Promise.all(FIRST.map(again)).then(() => { void loadRest(); }));
export const loadRest = () => (rest ??= loadArt().then(() => Promise.all(LATER.map(again))).then(() => undefined));
/** Any other pictures by name; the Colosseum's own begin with "cor/". */
export const loadSet = (names: readonly string[]) => Promise.all(names.map(again)).then(() => undefined);
export const art = (n: string): Img => store.get(n) ?? blank;
export const has = (n: string) => store.has(n);
const keep = (k: string, n: string, f: (i: Img) => Img) => { let c = made.get(k); if (!c) { if (!store.has(n)) return blank; c = f(art(n)); made.set(k, c); } return c; };
export const flat = (n: string, col: string) => keep(n + col, n, (i) => solid(i, col));
export const toned = (n: string, id: string, R: number[][], a: number) => keep(n + id, n, (i) => tone(i, R, a));
export const ICY = [[10, 40, 90], [40, 110, 190], [120, 200, 245], [225, 250, 255]];
export const CHAR = [[3, 1, 4], [14, 5, 9], [38, 12, 12], [92, 30, 16], [190, 84, 30], [255, 190, 90]];
const px = (h: string) => { const n = parseInt(h.slice(1), 16); return [n >> 16, (n >> 8) & 255, n & 255]; };
/** The same picture further away: sunk into the colour of the air. */
export const deep = (n: string, col: string, a: number) => keep(`${n}${col}${a}`, n, (i) => { const c = document.createElement("canvas"); c.width = i.width; c.height = i.height; const g = c.getContext("2d")!; g.drawImage(i, 0, 0); g.globalCompositeOperation = "source-atop"; g.globalAlpha = a; g.fillStyle = col; g.fillRect(0, 0, c.width, c.height); return c; });
/** Grey pictures given a colour: `cols` runs from darkest to brightest. */
export const tint = (n: string, cols: readonly string[]) => keep(n + cols.join(), n, (i) => {
  const c = document.createElement("canvas"); c.width = i.width; c.height = i.height; const g = c.getContext("2d")!; g.drawImage(i, 0, 0); const d = g.getImageData(0, 0, c.width, c.height), a = d.data, R = cols.map(px), L = R.length - 1;
  const T = Array.from({ length: 256 }, (_, v) => R[min(L, max(0, round((v / 255) * L)))]); for (let k = 0; k < a.length; k += 4) if (a[k + 3]) { const q = T[a[k]]; a[k] = q[0]; a[k + 1] = q[1]; a[k + 2] = q[2]; } g.putImageData(d, 0, 0); return c;
});
export const LEAF = [["#03141c", "#06303a", "#0a5458", "#128476", "#2cb894", "#7ae8b8", "#d8ffe4", "#ffffff"], ["#0a0a2a", "#171a55", "#2a2f8c", "#4a52c8", "#7a86f0", "#b4c2ff", "#eef2ff", "#ffffff"], ["#1c0420", "#460a3c", "#7a1258", "#b8247a", "#ea4e9c", "#ff94c4", "#ffe0ee", "#ffffff"], ["#0c0406", "#2a0a08", "#5c1608", "#a03008", "#e06010", "#ffa42c", "#ffe28a", "#fffbe0"]] as const;
const RUNES = [[0, 0, 0, 8, 0, 0, 4, 3, 4, 3, 0, 5], [2, 0, 2, 8, 2, 0, 5, 3, 2, 0, -1, 3], [0, 0, 4, 8, 4, 0, 0, 8], [0, 0, 0, 8, 4, 0, 4, 8, 0, 3, 4, 5], [1, 0, 1, 8, 1, 3, 4, 0, 1, 6, 4, 3], [0, 0, 0, 8, 0, 0, 4, 2, 4, 2, 0, 4, 0, 4, 4, 8], [2, 0, 2, 8, 0, 2, 4, 6]];
export function rune(c: CanvasRenderingContext2D, i: number, x: number, y: number, s: number, col: string, w = 1.4) { const r = RUNES[((i % 7) + 7) % 7]; c.strokeStyle = col; c.lineWidth = w; c.beginPath(); for (let j = 0; j < r.length; j += 4) { c.moveTo(x + (r[j] - 2) * s, y + (r[j + 1] - 4) * s); c.lineTo(x + (r[j + 2] - 2) * s, y + (r[j + 3] - 4) * s); } c.stroke(); }

let face: Promise<string> | null = null;
/** His portrait for the raid's cards. */
export const lokiPicture = () => (face ??= loadArt().then(() => { const c = document.createElement("canvas"); c.width = 312; c.height = 304; const g = c.getContext("2d")!; for (const [x, y] of [[-3, -10], [3, -10], [0, -13], [0, -7]]) for (const k of limbs(0)) g.drawImage(flat(`loki0-${k}`, "#c54cff"), x, y); for (const k of limbs(0)) g.drawImage(art(`loki0-${k}`), 0, -10); return c.toDataURL(); }));
