// Deterministic motion shared by the voyage renderer and its regression tests.
/** Stable per-voyage selection: roughly two in five voyages get a Sea King. */
export function seaKingForVoyage(key: string): boolean {
  let hash = 2166136261;
  for (let i = 0; i < key.length; i++) hash = Math.imul(hash ^ key.charCodeAt(i), 16777619);
  hash ^= hash >>> 16;
  hash = Math.imul(hash, 0x7feb352d);
  hash ^= hash >>> 15;
  hash = Math.imul(hash, 0x846ca68b);
  hash ^= hash >>> 16;
  return (hash >>> 0) % 100 < 40;
}

/** Forward flight, with the entire dragon offscreen before the cycle wraps. */
export function wanoDragonX(width: number, t: number): number {
  const span = width + 235;
  return -38 + (((t * 0.022 + width * 0.55) % span) + span) % span;
}

export const METEOR_PERIOD = 12000;
export const METEOR_FALL_MS = 3600;
export const METEOR_IMPACT_MS = 1400;

/** tiles() subtracts its offset, so decreasing it sends right-facing swimmers right. */
export function rightwardSwimOffset(cam: number, t: number, parallax: number, speed: number) {
  return cam * parallax - t * speed;
}

export type MeteorState =
  | { phase: "fall"; x: number; y: number; impactX: number; waterY: number }
  | { phase: "impact"; x: number; y: number; progress: number }
  | { phase: "idle" };

/** One meteor falls into the visible bay, splashes, then pauses before the next. */
export function marineMeteor(t: number, width: number, groundY: number): MeteorState {
  const cycle = Math.floor(Math.max(0, t) / METEOR_PERIOD);
  const elapsed = Math.max(0, t) % METEOR_PERIOD;
  const impactX = width * (cycle % 2 === 0 ? 0.28 : 0.72);
  const waterY = groundY - 25; // inside Marineford's gy - 30 to gy - 18 bay
  if (elapsed < METEOR_FALL_MS) {
    const p = elapsed / METEOR_FALL_MS;
    return { phase: "fall", x: impactX + 28 * (1 - p), y: -8 + (waterY + 8) * p, impactX, waterY };
  }
  if (elapsed < METEOR_FALL_MS + METEOR_IMPACT_MS) {
    return { phase: "impact", x: impactX, y: waterY, progress: (elapsed - METEOR_FALL_MS) / METEOR_IMPACT_MS };
  }
  return { phase: "idle" };
}
