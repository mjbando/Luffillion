import type { Fb } from "../ranked/abyss/engine";
type Ctx = CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D;
/** Draws a scene again and again until stopped. A slow device gets fewer frames, never a stuck page. */
export function paintScene(ctx: Ctx, w: number, h: number, make: (w: number, h: number) => { fb: Fb; draw: (t: number) => void }, fps: number, still: boolean, first?: () => void): () => void {
  const s = make(w, h), img = new ImageData(new Uint8ClampedArray(s.fb.d.buffer as ArrayBuffer), w, h); let on = true, id: ReturnType<typeof setTimeout> | undefined, told = false; const from = performance.now() - 4000;
  const step = () => { if (!on) return; const a = performance.now(); s.draw((a - from) / 1000); ctx.putImageData(img, 0, 0); if (!told) { told = true; first?.(); } if (still) return; const took = performance.now() - a; id = setTimeout(step, Math.max(1000 / fps - took, took * 0.6, 4)); };
  step(); return () => { on = false; clearTimeout(id); };
}
