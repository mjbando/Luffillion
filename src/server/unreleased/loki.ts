// Unreleased artwork for developer use. Keep this module out of all app routes,
// client imports, public asset directories and gameplay/reward registries.
import { Buffer } from "node:buffer";
import type { RunnerSprite } from "@/components/pixel/kit";
import { spriteDataUrl } from "@/components/pixel/sprite-image";
import frames from "./loki-sprites.json";

export const unreleasedLoki = Object.freeze({
  id: "celestial-loki",
  name: "Loki",
  grade: "Celestial",
  epithet: "The Accursed Prince",
  color: "#c54cff",
  release: "unreleased",
  unlock: null,
} as const);

/** These frames already include the game's Celestial aura. No public route uses them. */
export function unreleasedLokiSprite(frame: "portrait" | 0 | 1 | 2): RunnerSprite {
  return structuredClone((frames as unknown as readonly RunnerSprite[])[frame === "portrait" ? 0 : frame + 1]);
}

/** Export a PNG for offline developer review; never expose it through an HTTP handler. */
export function unreleasedLokiPng(frame: "portrait" | 0 | 1 | 2): Buffer {
  return Buffer.from(spriteDataUrl(unreleasedLokiSprite(frame)).split(",")[1], "base64");
}
