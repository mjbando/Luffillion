"use client";

import { memo, useContext } from "react";
import { Season2ArtReviewContext } from "./season2/Season2ArtReviewContext";
import { portraitAuraFrames, portraitSprite, type RunnerSprite } from "./pixel/runners";
import { spriteDataUrl } from "./pixel/sprite-image";
import { afroBoxingAuraFrames, afroBoxingFrames } from "./pixel/luffy-forms";
import { CHINJAO_FINISHER_POSES, chinjaoFinisherAuraFrames, chinjaoFinisherFrames } from "./pixel/chinjao-drill-hd";
import { COLOSSEUM_BOSS_POSES, colosseumBossFinisherAuraFrames, colosseumBossFinisherFrames, gladiatorFinisherForCharacter } from "./pixel/colosseum-gladiators-hd";
import { EMET_FINISHER_POSES, emetFinisherAuraFrames, emetFinisherFrames } from "./pixel/emet-hd";
import { BEAST_FINISHER_POSES, beastLuffyFinisherAuraFrames, beastLuffyFinisherFrames } from "./pixel/beast-luffy-hd";
import { NIKA_FINISHER_POSES, nikaFinisherAuraFrames, nikaFinisherFrames } from "./pixel/nika-hd";
import { isLegendaryArt } from "./pixel/legendary-hd";
import { chestCharacterById } from "@/data/chest-characters";
import { colosseumGladiatorById, isColosseumGladiatorId, type NewColosseumBossFinisherId } from "@/data/colosseum-gladiators";
import type { Season2FinisherId } from "@/lib/colosseum";
import { UPDATE_LIVE } from "@/lib/release";
import type { BattleCharacterId } from "@/data/playable-characters";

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

function CharacterPortrait({ characterId, size = 64, dim = false, className = "", boxing = false, chinjaoFinisher = false, bossFinisher = null, season2Finisher = null }: {
  characterId: BattleCharacterId;
  size?: number;
  dim?: boolean;
  className?: string;
  /** Use Afro Luffy’s hand-drawn fighting poses for the boxing finisher. */
  boxing?: boolean;
  /** Use Don Chinjao’s hand-drawn Armament Haki Black Drill Meteor poses for his Mythic finisher. */
  chinjaoFinisher?: boolean;
  /** Use Corrida Colosseum Diamond/Champion boss tournament special-attack poses. */
  bossFinisher?: NewColosseumBossFinisherId | null;
  /** Use Season Two Void Century multi-pose finisher rigs (Emet, Beast Luffy, Sun God Nika). */
  season2Finisher?: Season2FinisherId | null;
  /** Legacy frame value, retained for compatibility; frames are no longer displayed. */
  frame?: string;
}) {
  const review = useContext(Season2ArtReviewContext);
  // A native-grid Beast study, provided only by the isolated Ranked review.
  if (review && typeof review === "object" && review.kind === "beast-study" && characterId === "afro-luffy") {
    const sprite = review.sprite;
    const k = sprite.scale ?? 1, bleed = sprite.bleed ?? 0;
    const box = Math.max(32 * k, sprite.width - bleed * 2, sprite.height - bleed * 2 + k);
    const left = Math.floor((box - sprite.width) / 2), top = box - k - sprite.height + bleed;
    return <svg viewBox={`0 0 ${box} ${box}`} width={size} height={size} shapeRendering="crispEdges" aria-hidden="true"
      overflow={bleed ? "visible" : undefined} data-portrait="season2-beast-study" className={className}>
      <image href={spriteDataUrl(sprite)} x={left} y={top} width={sprite.width} height={sprite.height}
        opacity={dim ? 0.5 : 1} style={{ imageRendering: "pixelated" }} />
    </svg>;
  }
  // Generated concept is available only through the isolated development review provider.
  if (review && typeof review === "object" && review.kind === "beast-image-study" && characterId === "afro-luffy") {
    return <svg viewBox="0 0 256 256" width={size} height={size} aria-hidden="true" data-portrait="season2-beast-study" className={className}>
      <image href={review.src} width="256" height="256" preserveAspectRatio="xMidYMax meet" opacity={dim ? 0.5 : 1} style={{ imageRendering: "pixelated" }} />
    </svg>;
  }
  // Review-only override: it is provided exclusively by the isolated dev harness.
  if (review === "emet" && characterId === "afro-luffy") {
    return <svg viewBox="0 0 128 128" width={size} height={size} shapeRendering="crispEdges" aria-hidden="true" data-portrait="season2-emet-study" data-tier="legendary" className={className}>
      <image href="/season2/characters/emet.png" width="128" height="128" opacity={dim ? 0.5 : 1} style={{ imageRendering: "pixelated" }} />
    </svg>;
  }
  const framed = (node: React.ReactNode) => node;
  const creator = UPDATE_LIVE && characterId === "gear-6";
  const sprite = portraitSprite(characterId);
  const k = sprite.scale ?? 1;
  const bleed = sprite.bleed ?? 0;
  const box = Math.max(32 * k, sprite.width - bleed * 2, sprite.height - bleed * 2 + k);
  const left = Math.floor((box - sprite.width) / 2), top = box - k - sprite.height + bleed;
  const tier = creator
    ? "creator"
    : characterId === "davy-jones" || characterId === "nika" || characterId === "beast-luffy"
      ? "mythic"
      : characterId === "koleniko" || characterId === "zunesha"
        ? "epic"
        : characterId === "maccus" || characterId === "emet"
          ? "legendary"
          : colosseumGladiatorById(characterId)?.rarity ?? chestCharacterById(characterId)?.rarity;
  const auraTier = tier ?? (!isColosseumGladiatorId(characterId) && isLegendaryArt(characterId) ? "legendary" : undefined);
  // Small list icons (<= 40px) use the single composite PNG so 50-row leaderboards stay lightweight.
  const layered = size > 40 && auraTier && MOVING_AURA.has(auraTier) ? split(sprite) : undefined;
  const boxingRig = boxing && characterId === "afro-luffy" ? afroBoxingFrames() : null;
  const boxingAura = boxingRig ? afroBoxingAuraFrames() : null;
  const chinjaoRig = chinjaoFinisher && characterId === "chinjao-drill" ? chinjaoFinisherFrames() : null;
  const chinjaoAura = chinjaoRig ? chinjaoFinisherAuraFrames() : null;
  const matchedBoss = bossFinisher && gladiatorFinisherForCharacter(characterId) === bossFinisher ? bossFinisher : null;
  const bossRig = matchedBoss ? colosseumBossFinisherFrames(matchedBoss) : null;
  const bossAura = matchedBoss ? colosseumBossFinisherAuraFrames(matchedBoss) : null;
  const emetRig = season2Finisher === "emet-haki-knot" && characterId === "emet" ? emetFinisherFrames() : null;
  const emetAura = emetRig ? emetFinisherAuraFrames() : null;
  const beastRig = season2Finisher === "beast-storm-wrath" && characterId === "beast-luffy" ? beastLuffyFinisherFrames() : null;
  const beastAura = beastRig ? beastLuffyFinisherAuraFrames() : null;
  const nikaRig = season2Finisher === "nika-bonfire-dance" && characterId === "nika" ? nikaFinisherFrames() : null;
  const nikaAura = nikaRig ? nikaFinisherAuraFrames() : null;
  const s2RigActive = Boolean(emetRig || beastRig || nikaRig);
  const extra = layered ? portraitAuraFrames(characterId).filter((f) => f.width === sprite.width && f.height === sprite.height)
    .map((f) => split(f)?.aura).filter((f): f is RunnerSprite => !!f) : [];
  const rigAuraClass = boxingRig
    ? "rk-afro-rig-aura"
    : chinjaoRig
      ? "rk-chinjao-rig-aura"
      : bossRig
        ? "rk-colboss-rig-aura"
        : emetRig
          ? "rk-emet-rig-aura"
          : beastRig
            ? "rk-beast-rig-aura"
            : nikaRig
              ? "rk-nika-rig-aura"
              : undefined;
  const rigFrontClass = boxingRig
    ? "rk-afro-fight-front"
    : chinjaoRig
      ? "rk-chinjao-fight-front"
      : bossRig
        ? "rk-colboss-fight-front"
        : emetRig
          ? "rk-emet-fight-front"
          : beastRig
            ? "rk-beast-fight-front"
            : nikaRig
              ? "rk-nika-fight-front"
              : undefined;
  return framed(<svg viewBox={`0 0 ${box} ${box}`} width={size} height={size} shapeRendering="crispEdges" aria-hidden="true"
    overflow={bleed || boxingRig || chinjaoRig || bossRig || s2RigActive ? "visible" : undefined}
    className={`${className}${tier ? ` portrait-${tier}` : ""}`} data-portrait={characterId} data-tier={tier}>
    <g opacity={dim ? 0.5 : 1}>
      {layered
        ? <>
          <g className={rigAuraClass}>
            {(auraTier === "mythic" ? ["aura-layer", "aura-layer aura-boost"] : ["aura-layer"]).map((cls) =>
              <g key={cls} className={`${cls} aura-${auraTier}`}>
                {[layered.aura, ...extra].map((frame, i, all) =>
                  <image key={i} href={spriteDataUrl(frame)} x={left} y={top} width={sprite.width} height={sprite.height}
                    className={all.length > 1 ? `aura-frame aura-frame-${all.length}` : undefined}
                    opacity={i ? 0 : undefined} style={{ imageRendering: "pixelated", animationDelay: i ? `calc(var(--aura-step) * -${all.length - i})` : undefined }} />)}
              </g>)}
          </g>
          <image className={rigFrontClass} href={spriteDataUrl(layered.body)} x={left} y={top} width={sprite.width} height={sprite.height} style={{ imageRendering: "pixelated" }} />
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
          {chinjaoRig && <g className="rk-chinjao-fight-body">
            {chinjaoAura && ["aura-layer", "aura-layer aura-boost"].map((cls) =>
              <g key={cls} className={`${cls} aura-mythic`}>
                {CHINJAO_FINISHER_POSES.map(pose =>
                  <image key={pose} className={`rk-chinjao-fight-aura is-${pose}`}
                    href={spriteDataUrl(chinjaoAura[pose])} x={left - 7} y={top - 4} width={chinjaoAura[pose].width} height={chinjaoAura[pose].height}
                    style={{ imageRendering: "pixelated" }} />)}
              </g>)}
            {CHINJAO_FINISHER_POSES.map(pose =>
              <image key={pose} data-chinjao-frame={pose} className={`rk-chinjao-fight-frame is-${pose}`}
                href={spriteDataUrl(chinjaoRig[pose])} x={left - 7} y={top - 4} width={chinjaoRig[pose].width} height={chinjaoRig[pose].height}
                style={{ imageRendering: "pixelated" }} />)}
          </g>}
          {bossRig && <g className="rk-colboss-fight-body">
            {bossAura && ["aura-layer", "aura-layer aura-boost"].map((cls) =>
              <g key={cls} className={`${cls} aura-mythic`}>
                {COLOSSEUM_BOSS_POSES.map(pose =>
                  <image key={pose} className={`rk-colboss-fight-aura is-${pose}`}
                    href={spriteDataUrl(bossAura[pose])} x={left - 16} y={top - 14} width={bossAura[pose].width} height={bossAura[pose].height}
                    style={{ imageRendering: "pixelated" }} />)}
              </g>)}
            {COLOSSEUM_BOSS_POSES.map(pose =>
              <image key={pose} data-colboss-frame={pose} className={`rk-colboss-fight-frame is-${pose}`}
                href={spriteDataUrl(bossRig[pose])} x={left - 16} y={top - 14} width={bossRig[pose].width} height={bossRig[pose].height}
                style={{ imageRendering: "pixelated" }} />)}
          </g>}
          {emetRig && <g className="rk-emet-fight-body">
            {emetAura && ["aura-layer"].map((cls) =>
              <g key={cls} className={`${cls} aura-legendary`}>
                {EMET_FINISHER_POSES.map(pose => {
                  const ps = emetAura[pose];
                  const fx = Math.floor((box - ps.width) / 2);
                  const fy = box - (ps.scale ?? 1) - ps.height + (ps.bleed ?? 0);
                  return (
                    <image key={pose} className={`rk-emet-fight-aura is-${pose}`}
                      href={spriteDataUrl(ps)} x={fx} y={fy} width={ps.width} height={ps.height}
                      style={{ imageRendering: "pixelated" }} />
                  );
                })}
              </g>)}
            {EMET_FINISHER_POSES.map(pose => {
              const ps = emetRig[pose];
              const fx = Math.floor((box - ps.width) / 2);
              const fy = box - (ps.scale ?? 1) - ps.height + (ps.bleed ?? 0);
              return (
                <image key={pose} data-emet-frame={pose} className={`rk-emet-fight-frame is-${pose}`}
                  href={spriteDataUrl(ps)} x={fx} y={fy} width={ps.width} height={ps.height}
                  style={{ imageRendering: "pixelated" }} />
              );
            })}
          </g>}
          {beastRig && <g className="rk-beast-fight-body">
            {beastAura && ["aura-layer", "aura-layer aura-boost"].map((cls) =>
              <g key={cls} className={`${cls} aura-mythic`}>
                {BEAST_FINISHER_POSES.map(pose => {
                  const ps = beastAura[pose];
                  const fx = Math.floor((box - ps.width) / 2);
                  const fy = box - (ps.scale ?? 1) - ps.height + (ps.bleed ?? 0);
                  return (
                    <image key={pose} className={`rk-beast-fight-aura is-${pose}`}
                      href={spriteDataUrl(ps)} x={fx} y={fy} width={ps.width} height={ps.height}
                      style={{ imageRendering: "pixelated" }} />
                  );
                })}
              </g>)}
            {BEAST_FINISHER_POSES.map(pose => {
              const ps = beastRig[pose];
              const fx = Math.floor((box - ps.width) / 2);
              const fy = box - (ps.scale ?? 1) - ps.height + (ps.bleed ?? 0);
              return (
                <image key={pose} data-beast-frame={pose} className={`rk-beast-fight-frame is-${pose}`}
                  href={spriteDataUrl(ps)} x={fx} y={fy} width={ps.width} height={ps.height}
                  style={{ imageRendering: "pixelated" }} />
              );
            })}
          </g>}
          {nikaRig && <g className="rk-nika-fight-body">
            {nikaAura && ["aura-layer", "aura-layer aura-boost"].map((cls) =>
              <g key={cls} className={`${cls} aura-mythic`}>
                {NIKA_FINISHER_POSES.map(pose => {
                  const ps = nikaAura[pose];
                  const fx = Math.floor((box - ps.width) / 2);
                  const fy = box - (ps.scale ?? 1) - ps.height + (ps.bleed ?? 0);
                  return (
                    <image key={pose} className={`rk-nika-fight-aura is-${pose}`}
                      href={spriteDataUrl(ps)} x={fx} y={fy} width={ps.width} height={ps.height}
                      style={{ imageRendering: "pixelated" }} />
                  );
                })}
              </g>)}
            {NIKA_FINISHER_POSES.map(pose => {
              const ps = nikaRig[pose];
              const fx = Math.floor((box - ps.width) / 2);
              const fy = box - (ps.scale ?? 1) - ps.height + (ps.bleed ?? 0);
              return (
                <image key={pose} data-nika-frame={pose} className={`rk-nika-fight-frame is-${pose}`}
                  href={spriteDataUrl(ps)} x={fx} y={fy} width={ps.width} height={ps.height}
                  style={{ imageRendering: "pixelated" }} />
              );
            })}
          </g>}
        </>
        : <image href={spriteDataUrl(sprite)} x={left} y={top} width={sprite.width} height={sprite.height} style={{ imageRendering: "pixelated" }} />}
    </g>
  </svg>);
}
export default memo(CharacterPortrait);
