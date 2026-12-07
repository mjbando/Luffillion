"use client";

import { memo } from "react";
import { portraitAuraFrames, portraitSprite, type RunnerSprite } from "./pixel/runners";
import { spriteDataUrl } from "./pixel/sprite-image";
import { afroBoxingAuraFrames, afroBoxingFrames } from "./pixel/luffy-forms";
import { isLegendaryArt } from "./pixel/legendary-hd";
import { chestCharacterById } from "@/data/chest-characters";
import { UPDATE_LIVE } from "@/lib/release";
import type { CharacterId } from "@/data/playable-characters";

/** The body and glow halves of high-detail art as sprites of their own (cached per sprite). */
const halves = new WeakMap<RunnerSprite, { body: RunnerSprite; aura: RunnerSprite }>();
function split(sprite: RunnerSprite) {
  let h = halves.get(sprite);
  if (!h && sprite.layers) {
    h = { body: { ...sprite, rows: sprite.layers.body }, aura: { ...sprite, rows: sprite.layers.aura } };
    halves.set(sprite, h);
  }
  return h;
}

/** Tiers whose glow moves: Epics barely breathe, Legendaries pulse and flicker, Mythics surge. */
const MOVING_AURA = new Set(["epic", "legendary", "mythic"]);

function CharacterPortrait({ characterId, size = 64, dim = false, className = "", boxing = false }: {
  characterId: CharacterId;
  size?: number;
  dim?: boolean;
  className?: string;
  /** Use Afro Luffy’s hand-drawn fighting poses for the boxing finisher. */
  boxing?: boolean;
  /** Legacy frame value, retained for compatibility; frames are no longer displayed. */
  frame?: string;
}) {
  const framed = (node: React.ReactNode) => node;
  const creator = UPDATE_LIVE && characterId === "gear-6";
  const sprite = portraitSprite(characterId);
  const k = sprite.scale ?? 1;
  const bleed = sprite.bleed ?? 0;
  const box = Math.max(32 * k, sprite.width - bleed * 2, sprite.height - bleed * 2 + k);
  const left = Math.floor((box - sprite.width) / 2), top = box - k - sprite.height + bleed;
  const tier = creator ? "creator" : characterId === "davy-jones" ? "mythic" : characterId === "koleniko" ? "epic" : characterId === "maccus" ? "legendary" : chestCharacterById(characterId)?.rarity;
  const auraTier = tier ?? (isLegendaryArt(characterId) ? "legendary" : undefined);
  // Small list icons (<= 40px) use the single composite PNG so 50-row leaderboards stay lightweight.
  const layered = size > 40 && auraTier && MOVING_AURA.has(auraTier) ? split(sprite) : undefined;
  const boxingRig = boxing && characterId === "afro-luffy" ? afroBoxingFrames() : null;
  const boxingAura = boxingRig ? afroBoxingAuraFrames() : null;
  const extra = layered ? portraitAuraFrames(characterId).filter((f) => f.width === sprite.width && f.height === sprite.height)
    .map((f) => split(f)?.aura).filter((f): f is RunnerSprite => !!f) : [];
  return framed(<svg viewBox={`0 0 ${box} ${box}`} width={size} height={size} shapeRendering="crispEdges" aria-hidden="true"
    overflow={bleed || boxingRig ? "visible" : undefined}
    className={`${className}${tier ? ` portrait-${tier}` : ""}`} data-portrait={characterId} data-tier={tier}>
    <g opacity={dim ? 0.5 : 1}>
      {layered
        ? <>
          <g className={boxingRig ? "rk-afro-rig-aura" : undefined}>
            {(auraTier === "mythic" ? ["aura-layer", "aura-layer aura-boost"] : ["aura-layer"]).map((cls) =>
              <g key={cls} className={`${cls} aura-${auraTier}`}>
                {[layered.aura, ...extra].map((frame, i, all) =>
                  <image key={i} href={spriteDataUrl(frame)} x={left} y={top} width={sprite.width} height={sprite.height}
                    className={all.length > 1 ? `aura-frame aura-frame-${all.length}` : undefined}
                    opacity={i ? 0 : undefined} style={{ imageRendering: "pixelated", animationDelay: i ? `calc(var(--aura-step) * -${all.length - i})` : undefined }} />)}
              </g>)}
          </g>
          <image className={boxingRig ? "rk-afro-fight-front" : undefined} href={spriteDataUrl(layered.body)} x={left} y={top} width={sprite.width} height={sprite.height} style={{ imageRendering: "pixelated" }} />
          {boxingRig && <g className="rk-afro-fight-body">
            {boxingAura && ["aura-layer", "aura-layer aura-boost"].map((cls) =>
              <g key={cls} className={`${cls} aura-mythic`}>
                {(["turn", "step", "guard", "slip", "jab-prep", "jab", "jab-retract", "body-shot", "cross-prep", "cross", "hook", "windup", "upper-rise", "uppercut", "upper-follow"] as const).map(pose =>
                  <image key={pose} className={`rk-afro-fight-aura is-${pose}`}
                    href={spriteDataUrl(boxingAura[pose])} x={left} y={top} width={boxingAura[pose].width} height={boxingAura[pose].height}
                    style={{ imageRendering: "pixelated" }} />)}
              </g>)}
            {(["turn", "step", "guard", "slip", "jab-prep", "jab", "jab-retract", "body-shot", "cross-prep", "cross", "hook", "windup", "upper-rise", "uppercut", "upper-follow"] as const).map(pose =>
              <image key={pose} data-boxing-frame={pose} className={`rk-afro-fight-frame is-${pose}`}
                href={spriteDataUrl(boxingRig[pose])} x={left + 5} y={top + 5} width={boxingRig[pose].width} height={boxingRig[pose].height}
                style={{ imageRendering: "pixelated" }} />)}
          </g>}
        </>
        : <image href={spriteDataUrl(sprite)} x={left} y={top} width={sprite.width} height={sprite.height} style={{ imageRendering: "pixelated" }} />}
    </g>
  </svg>);
}
export default memo(CharacterPortrait);
