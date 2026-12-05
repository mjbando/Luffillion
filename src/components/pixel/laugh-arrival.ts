import type { Ctx } from "./sagas";

export const LAUGH_ARRIVAL_MS = 5000;

/** Gentle fade in and out: no camera flash, and no lingering overlay. */
export function laughArrivalOpacity(elapsed: number): number {
  if (elapsed <= 0 || elapsed >= LAUGH_ARRIVAL_MS) return 0;
  return Math.min(1, elapsed / 700, (LAUGH_ARRIVAL_MS - elapsed) / 1700);
}

/** A short, non-blocking golden welcome, always drawn behind the runner. */
export function drawLaughArrival(c: Ctx, W: number, gy: number, elapsed: number) {
  const opacity = laughArrivalOpacity(elapsed);
  if (opacity === 0) return;
  const cx = W * 0.5, cy = gy * 0.28;
  const radius = Math.max(65, W * 0.4);
  c.save();
  c.globalAlpha = opacity;
  c.globalCompositeOperation = "screen";
  // Soft light rather than a full-screen flash.
  const glow = c.createRadialGradient(cx, cy, 1, cx, cy, radius);
  glow.addColorStop(0, "rgba(255,215,143,0.24)");
  glow.addColorStop(0.55, "rgba(255,203,120,0.08)");
  glow.addColorStop(1, "rgba(255,203,120,0)");
  c.fillStyle = glow;
  c.fillRect(cx - radius, cy - radius, radius * 2, radius * 2);
  // Slow moving, pixel-sized stars drift across the sky; the loop ends before
  // they repeat, so reaching the island feels like a moment, not weather.
  for (let i = 0; i < 32; i++) {
    const spread = ((i * 73) % 101) / 100;
    const x = Math.round(W * (0.04 + spread * 0.92) + Math.sin(elapsed / 1400 + i) * 2);
    const y0 = gy * (0.12 + ((i * 37) % 71) / 100);
    const y = Math.round(y0 - elapsed * (0.003 + (i % 3) * 0.001));
    const size = i % 5 === 0 ? 2 : 1;
    c.fillStyle = i % 3 === 0 ? "#ffe3a1" : i % 3 === 1 ? "#fff5d6" : "#aee4df";
    c.fillRect(x, y, size, size);
    if (i % 5 === 0) {
      c.fillRect(x - 2, y, 5, 1);
      c.fillRect(x, y - 2, 1, 5);
    }
  }
  c.restore();
}
