import CLIPS from "./flame.json";
import type { Ctx } from "../raid/fx";

/** The Flame Fruit's fire, filmed from a small fluid simulation (scripts/art/roulette/fire.py) and played back frame by frame. */
type Clip = keyof typeof CLIPS;
let img: HTMLImageElement | null = null;
export function loadFire(): Promise<void> { if (img) return Promise.resolve(); const i = new Image(); i.src = "/arena/art/roulette/flame.webp"; return i.decode().then(() => { img = i; }, () => undefined); }
export const frames = (n: Clip) => CLIPS[n][6];
/** Draws one frame, held by the clip's own point. */
export function fire(c: Ctx, n: Clip, frame: number, x: number, y: number, o: { z?: number; a?: number; add?: number } = {}) {
  if (!img) return; const [sx, sy, w, h, ax, ay, count, across] = CLIPS[n], f = Math.floor(frame); if (f < 0 || f >= count) return; const z = o.z ?? 1, px = sx + (f % across) * (w + 1), py = sy + Math.floor(f / across) * (h + 1);
  c.save(); c.globalAlpha *= o.a ?? 1; c.translate(x, y); c.scale(z, z); c.imageSmoothingEnabled = false; c.globalCompositeOperation = "source-over"; c.drawImage(img, px, py, w, h, -ax, -ay, w, h); if (o.add) { c.globalCompositeOperation = "lighter"; c.globalAlpha *= o.add; c.drawImage(img, px, py, w, h, -ax, -ay, w, h); } c.restore();
}
/** A line of burning ground from `x0` to `x1`. `tall` says how high it stands at each place, 0 to 1. */
export function burning(c: Ctx, t: number, x0: number, x1: number, y: number, size: number, tall: (x: number) => number) {
  if (!img) return; const [sx, sy, w, h, , ay, count, across] = CLIPS.floor, f = Math.floor(t * 18) % count, px = sx + (f % across) * (w + 1), py = sy + Math.floor(f / across) * (h + 1); c.save(); c.imageSmoothingEnabled = false;
  for (let x = x0; x < x1; x += 2) { const k = tall(x); if (k <= 0.02) continue; const u = ((Math.round(x / size) % w) + w) % w; c.drawImage(img, px + Math.min(w - 2, u), py, 2, ay, x, y - ay * size * k, 2.3, ay * size * k); } c.restore();
}
