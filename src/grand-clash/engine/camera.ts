import { getStageDef } from "../data/stages";
import type { MatchState } from "../types";

export interface CameraState {
  cx: number;
  cy: number;
  zoom: number;
  shakeMag: number;
}

export function createInitialCamera(): CameraState {
  return { cx: 0, cy: 20, zoom: 1.0, shakeMag: 0 };
}

export function stepCamera(cam: CameraState, state: MatchState, reducedMotion = false): void {
  const stage = getStageDef(state.stageId);

  if (state.phase === "cinematic" && state.cinematic) {
    const targetX = state.cinematic.originX;
    const targetY = state.cinematic.originY - 35;
    cam.cx += (targetX - cam.cx) * 0.22;
    cam.cy += (targetY - cam.cy) * 0.22;
    cam.zoom += (1.35 - cam.zoom) * 0.18;
    cam.shakeMag *= 0.85;
    return;
  }

  // Trigger camera impact shake from combat events
  for (const ev of state.events) {
    if (reducedMotion) break;
    if (ev.kind === "ko" || ev.kind === "shield-break") {
      cam.shakeMag = Math.max(cam.shakeMag, 14);
    } else if (ev.kind === "explosion" || ev.kind === "lightning" || ev.kind === "tremor") {
      cam.shakeMag = Math.max(cam.shakeMag, 9);
    } else if (ev.kind === "hit" && (ev.power ?? 0) >= 10) {
      cam.shakeMag = Math.max(cam.shakeMag, Math.min(11, (ev.power ?? 10) * 0.65));
    }
  }
  cam.shakeMag *= 0.82;
  if (cam.shakeMag < 0.2) cam.shakeMag = 0;

  const active = state.fighters.filter((f) => !f.eliminated);
  if (active.length === 0) return;

  let minX = Infinity;
  let maxX = -Infinity;
  let minY = Infinity;
  let maxY = -Infinity;

  for (const f of active) {
    // Clamp outlier off-screen fighters slightly so one deep blast-zone launch doesn't make stage microscopic
    const fx = Math.max(stage.cameraBounds.left, Math.min(stage.cameraBounds.right, f.x + f.vx * 5));
    const fy = Math.max(stage.cameraBounds.top, Math.min(stage.cameraBounds.bottom, f.y - 34 + f.vy * 4));
    if (fx < minX) minX = fx;
    if (fx > maxX) maxX = fx;
    if (fy < minY) minY = fy;
    if (fy > maxY) maxY = fy;
  }

  // Keep stage ledge lip context visible when fighters are near edges
  minX = Math.min(minX, -150);
  maxX = Math.max(maxX, 150);
  minY = Math.min(minY, -60);
  maxY = Math.max(maxY, 135);

  const targetCx = (minX + maxX) * 0.5;
  const targetCy = (minY + maxY) * 0.5;

  const spanX = Math.max(420, maxX - minX + 280);
  const spanY = Math.max(280, maxY - minY + 230);

  // Reference virtual viewport = 1280 x 720
  const zoomX = 1280 / spanX;
  const zoomY = 720 / spanY;
  const targetZoom = Math.max(0.72, Math.min(1.24, Math.min(zoomX, zoomY)));

  const lerp = reducedMotion ? 0.16 : 0.11;
  cam.cx += (targetCx - cam.cx) * lerp;
  cam.cy += (targetCy - cam.cy) * lerp;
  cam.zoom += (targetZoom - cam.zoom) * (lerp * 0.85);
}
