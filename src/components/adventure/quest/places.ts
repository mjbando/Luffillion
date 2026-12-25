import { solid } from "@/components/ranked/raid/imu-art";
/** The twenty stops of the Lost Voyage. Every one is a real place in One Piece, painted for this game. */
export type PlaceId = "foosha" | "shimotsuki" | "reverse" | "capes" | "weatheria" | "kuraigana" | "momoiro" | "baltigo" | "karaibari" | "hachinosu" | "redport" | "marygeoise" | "ohara" | "buster" | "godvalley" | "incident" | "fairyvearth" | "birka" | "seaforest" | "ancient";
export type Img = HTMLCanvasElement;
/** Where a picture lives: `m-` islands on the chart, `b-` scenes behind a battle, `r-` relics, `ship`. */
export type ArtSource = (name: string) => string;
/** The island pictures, and the row of a battle scene the enemy's feet stand on. */
export const IW = 212, IH = 196, BW = 800, BH = 640, FEET = 452;
async function load(url: string): Promise<Img> { const i = new Image(); i.src = url; await i.decode(); const c = document.createElement("canvas"); c.width = i.width; c.height = i.height; c.getContext("2d")!.drawImage(i, 0, 0); return c; }
export class Art {
  private got = new Map<string, Img>(); private wait = new Map<string, Promise<Img | null>>();
  constructor(public from: ArtSource) {}
  /** A picture, if it is here yet. Asking for it is enough to fetch it. */
  now(name: string): Img | undefined { if (!this.got.has(name)) void this.load(name); return this.got.get(name); }
  load(name: string): Promise<Img | null> { let p = this.wait.get(name); if (!p) { p = load(this.from(name)).then((i) => { this.got.set(name, i); return i; }, () => null); this.wait.set(name, p); } return p; }
  /** An island you have not reached yet, seen through sea mist. */
  misty(name: string, col: string): Img | undefined { const key = `${name}~`, had = this.got.get(key); if (had) return had; const a = this.now(name); if (!a) return; const c = document.createElement("canvas"); c.width = a.width; c.height = a.height; const g = c.getContext("2d")!; g.drawImage(a, 0, 0); g.globalAlpha = 0.52; g.drawImage(solid(a, col), 0, 0); this.got.set(key, c); return c; }
}
/** A small pixel cloud, three sizes of puff on a flat base. */
export function puff(seed: number): Img {
  const W = 84, H = 34, c = document.createElement("canvas"); c.width = W; c.height = H; const g = c.getContext("2d")!, im = g.createImageData(W, H), B = Array.from({ length: 6 }, (_, i) => { const r = 7 + ((seed * 7 + i * 5) % 6) + (i > 0 && i < 5 ? 3 : 0); return [14 + i * 11, H - 5 - r * 0.7, r]; });
  for (let y = 0; y < H - 3; y++) for (let x = 0; x < W; x++) { const q = B.filter(([X, Y, r]) => Math.hypot(x - X, y - Y) < r); if (!q.length) continue; const lit = q.some(([X, Y, r]) => Math.hypot(x - X + 2, y - Y + 3) < r * 0.82), k = (y * W + x) * 4, C = lit ? [255, 255, 255] : y > H - 9 ? [160, 190, 226] : [208, 226, 246]; im.data.set([...C, 255], k); }
  g.putImageData(im, 0, 0); return c;
}
