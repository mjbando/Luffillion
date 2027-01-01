/** Pictures for the arena: fetched once, tinted and lit on demand, drawn at two pixels to one unit. */
import { solid, tone } from "../../raid/imu-art";

export type Img = HTMLCanvasElement;
export { solid, tone };
const { round, min, max } = Math;
const blank = document.createElement("canvas"); blank.width = blank.height = 1;
const store = new Map<string, Img>(), made = new Map<string, Img>();
const SHARED = "boom dust crack fire".split(" ");
const where = () => (globalThis as { CORRIDA_ART?: string }).CORRIDA_ART ?? "/arena/art/corrida/";
const fetchOne = async (n: string) => { if (store.has(n)) return; const i = new Image(); i.src = `${where()}${SHARED.includes(n) ? `fx-${n}` : n.replace("cor/", "")}.webp`; await i.decode(); const c = document.createElement("canvas"); c.width = i.width; c.height = i.height; c.getContext("2d")!.drawImage(i, 0, 0); store.set(n, c); };
const again = async (n: string) => { for (let k = 0; k < 3; k++) try { await fetchOne(n); return; } catch { await new Promise((r) => setTimeout(r, 400 * (k + 1))); } };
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
