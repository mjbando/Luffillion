import SHEETS from "./sheets.json";
import type { Ctx } from "../raid/fx";
import type { FruitId } from "./data";

/** The painted pictures behind each special. One sheet to a fruit, fetched when somebody eats it. */
type Box = [number, number, number, number, number, number];
const BOOK = SHEETS as unknown as Partial<Record<FruitId, Record<string, Box>>>;
interface Sheet { img: HTMLImageElement; pale: HTMLCanvasElement | null; tint: HTMLCanvasElement | null; hue: string }
const got = new Map<FruitId, Sheet>();
const inked = (img: HTMLImageElement, col: string) => { const e = document.createElement("canvas"); e.width = img.width; e.height = img.height; const c = e.getContext("2d")!; c.drawImage(img, 0, 0); c.globalCompositeOperation = "source-in"; c.fillStyle = col; c.fillRect(0, 0, e.width, e.height); return e; };
/** A picture that never arrives is simply not drawn: the light, the blow and the damage still happen. */
export function loadSheet(id: FruitId, hue: string): Promise<void> {
  if (!BOOK[id] || got.has(id)) return Promise.resolve(); const img = new Image(), s: Sheet = { img, pale: null, tint: null, hue }; got.set(id, s); img.src = `/arena/art/roulette/${id}.webp`;
  return img.decode().then(() => { s.pale = inked(img, "#ffffff"); s.tint = inked(img, hue); }, () => { got.delete(id); });
}
export interface Pose { rot?: number; z?: number; sx?: number; sy?: number; a?: number; /** 0 to 1: how white it is. */ flash?: number; /** Light around the edge. */ glow?: number; /** Only its colour, for the shadow it leaves behind. */ ghost?: boolean }
/** Draws one picture by the point it is held at. */
export function sprite(c: Ctx, id: FruitId, name: string, x: number, y: number, o: Pose = {}) {
  const s = got.get(id), b = BOOK[id]?.[name]; if (!s?.pale || !s.tint || !b) return; const [sx, sy, w, h, ax, ay] = b, z = o.z ?? 1, a0 = c.globalAlpha, op = c.globalCompositeOperation; if ((o.a ?? 1) <= 0.01 || z <= 0) return;
  c.save(); c.translate(x, y); if (o.rot) c.rotate(o.rot); c.scale(z * (o.sx ?? 1), z * (o.sy ?? 1)); c.imageSmoothingEnabled = false; const put = (i: CanvasImageSource, dx = 0, dy = 0) => c.drawImage(i, sx, sy, w, h, dx - ax, dy - ay, w, h);
  if (o.ghost) { c.globalAlpha = a0 * (o.a ?? 1); c.globalCompositeOperation = "lighter"; put(s.tint); c.restore(); return; }
  if (o.glow) { c.globalCompositeOperation = "lighter"; const r = 2.2 / z; for (const [k, m] of [[1, 0.5], [2.3, 0.22]] as const) { c.globalAlpha = a0 * (o.a ?? 1) * o.glow * m; for (const [dx, dy] of [[r, 0], [-r, 0], [0, r], [0, -r]]) put(s.tint, dx * k, dy * k); } c.globalCompositeOperation = op; }
  c.globalAlpha = a0 * (o.a ?? 1); put(s.img); if (o.flash) { c.globalAlpha = a0 * (o.a ?? 1) * o.flash; put(s.pale); } c.restore();
}
/** A long body: one plate stamped over and over along a curve, from the tail up. */
export function chain(c: Ctx, id: FruitId, name: string, at: (u: number) => readonly [number, number], n: number, z0: number, z1: number, o: Pose = {}) { for (let i = 0; i <= n; i++) { const u = i / n, [x, y] = at(u), [x2, y2] = at(Math.min(1, u + 0.02)), [x1, y1] = at(Math.max(0, u - 0.02)); sprite(c, id, name, x, y, { ...o, rot: Math.atan2(y2 - y1, x2 - x1), z: z0 + (z1 - z0) * u }); } }
