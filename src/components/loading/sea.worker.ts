import { seaScene, type Place } from "./sea";
import { paintScene } from "./paint";

/** Paints the voyage on a thread of its own, so it keeps moving while the page is busy loading. */
let stop: (() => void) | null = null;
self.onmessage = (e: MessageEvent<{ canvas?: OffscreenCanvas; place?: Place; still?: boolean }>) => {
  stop?.(); stop = null; const { canvas, place, still } = e.data; if (!canvas || !place) return;
  stop = paintScene(canvas.getContext("2d") as OffscreenCanvasRenderingContext2D, canvas.width, canvas.height, (w, h) => seaScene(w, h, place), 24, !!still, () => self.postMessage("up"));
};
