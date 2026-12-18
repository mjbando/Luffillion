"use client";

import { memo, useCallback, useEffect, useRef, useState, type CSSProperties, type FormEvent, type ReactNode } from "react";
import { Anchor, Flag, Swords, Volume2, VolumeX, X } from "lucide-react";
import CharacterPortrait from "../CharacterPortrait";
import ColosseumScene from "./ColosseumScene";
import { ColosseumChampionMedallion } from "./ColosseumChampionBadge";
import {
  BEAST_LUFFY_FINISHER,
  CHINJAO_DRILL_FINISHER,
  effectiveDeathAnimation,
  effectiveVictoryAnimation,
  EMET_FINISHER,
  isSeason2Finisher,
  NIKA_FINISHER,
  type Season2FinisherId,
} from "@/lib/colosseum";
import { isNewColosseumBossFinisher, type NewColosseumBossFinisherId } from "@/data/colosseum-gladiators";
import { BoxingArenaBack, BoxingArenaFront, BoxingImpactFx } from "./BoxingFinisherFx";
import { ChinjaoDrillImpactFx, ChinjaoDrillStageBack } from "./ChinjaoDrillFinisherFx";
import { ColosseumBossImpactFx, ColosseumBossStageBack } from "./ColosseumBossFinisherFx";
import { EmetHakiKnotImpactFx, EmetHakiKnotStageBack } from "./EmetHakiKnotFinisherFx";
import { BeastStormImpactFx, BeastStormStageBack } from "./BeastStormWrathFinisherFx";
import { NikaBonfireImpactFx, NikaBonfireStageBack } from "./NikaBonfireFinisherFx";
import RankedUsername from "./RankedUsername";
import StreakFlame from "./StreakFlame";
import PixelChest from "../PixelChest";
import HintTokenButton from "../HintTokenButton";
import { voyageRequest } from "@/lib/voyage-client";
import { RANKED_ACHIEVEMENTS, RANKED_BERRY_ACHIEVEMENTS } from "@/lib/ranked-achievements";
import BerryMark from "../BerryMark";
import { TREASURE_RARITY_COLORS } from "@/lib/treasure";
import { TIER_CONFIG, type Tier } from "@/data/tiers";
import {
  BOUNTY_FLAWLESS_BONUS, BOUNTY_PER_WIN, BOUNTY_UPSET_ONE, BOUNTY_UPSET_TWO,
  RANKED_MAX_ROUNDS, RANKED_SECONDS, RANKED_SHOWDOWN_STREAK, RANKED_STARTING_LIVES, RANKED_TIER_BONUS_SECONDS, rankIndexFor, rankTierFor, titleClass,
} from "@/lib/ranked";
import type { RankedLobbyResponse, RankedMatchView, RankedPlayerCard, RankedRoundPick } from "@/lib/ranked-types";
import {
  duckBattleMusic, playBeam, playBeastStormWrathFinish, playBoxingFinish, playCannonFinish, playChinjaoDrillFinish, playClash, playClick, playColosseumBossFinish, playDefeat, playDrownFinish, playEmetHakiKnotFinish, playFight, playHit, playKO,
  playKrakenFinish, playLunge, playNikaBonfireDanceFinish, playPlankFinish, playPull, playRankUp, playRoundCall,
  playShowdown, playSuggest, playTick, playVersus, playVictory, playWrong, setBattleMusicIntensity, startBattleMusic,
} from "@/lib/sound";

const RANKED_TIER_COLORS: Record<Tier, string> = {
  common: "#cbd5e1",
  uncommon: "#34d399",
  rare: "#60a5fa",
  epic: "#e879f9",
  luffillion: "#fbbf24",
  "fake-luffillion": "#fbbf24",
};
const TIER_SHOUT: Record<Tier, string> = {
  common: "COMMON",
  uncommon: "UNCOMMON",
  rare: "RARE!",
  epic: "EPIC!!",
  luffillion: "LUFFILLION!!!",
  "fake-luffillion": "FAKE LUFFILLION!",
};

type Pose = "enter" | "idle" | "charged" | "attack" | "hit" | "clash" | "ko" | "winner" | "drown" | "plank" | "plank-enforcer" | "boxing-attacker" | "chinjao-attacker" | "colboss-attacker" | "emet-attacker" | "beast-attacker" | "nika-attacker" | "cannon" | "colosseum-boxing" | "chinjao-drill-victim" | "colboss-victim" | "emet-victim" | "beast-victim" | "nika-victim" | "devoured";

const SPARK_VECTORS: readonly [number, number][] = [
  [0, -92], [64, -68], [94, -8], [70, 62], [0, 88], [-70, 62], [-94, -8], [-64, -68],
  [36, -84], [86, 30], [-36, 84], [-86, -30],
];

function RankShield({ points, size = 48 }: { points: number; size?: number }) {
  const t = rankTierFor(points);
  return (
    <span
      className={`rk-emblem is-${t.id}`}
      style={{ "--tier": t.color, width: size, height: Math.round(size * 1.14), fontSize: Math.round(size * 0.5) } as CSSProperties}
      aria-label={`${t.name} rank`}
      role="img"
    >
      <span>{t.name[0]}</span>
    </span>
  );
}

/** Fighting-game life bar: one segment per life, the newest loss shatters. */
const HudSide = memo(function HudSide({ player, side, breakingKey }: { player: RankedPlayerCard; side: "left" | "right"; breakingKey: string | null }) {
  const tier = rankTierFor(player.rankPoints);
  return (
    <div className={`rk-hud-side is-${side}`}>
      <div className="rk-hud-name">
        <span className="rk-hud-tag">{side === "left" ? "1P" : "2P"}</span>
        <span className="min-w-0 leading-tight"><RankedUsername username={player.username} cosmetics={player.cosmetics} inGame /></span>
      </div>
      <div className="rk-lifebar" role="img" aria-label={`${player.username}: ${player.lives} of ${RANKED_STARTING_LIVES} lives`}>
        {Array.from({ length: RANKED_STARTING_LIVES }, (_, i) => {
          const alive = i < player.lives;
          const breaking = breakingKey && i === player.lives;
          return <span key={breaking ? `${i}:${breakingKey}` : i} className={`rk-life ${alive ? "is-alive" : ""} ${breaking ? "is-breaking" : ""}`} />;
        })}
      </div>
      <div className="rk-hud-meta">
        <span style={{ color: tier.color }}>{tier.name} · {player.rankPoints} RP</span>
        {player.winStreak > 1 && <StreakFlame streak={player.winStreak} size={26} />}
      </div>
    </div>
  );
});

/**
 * Level 4 (Common) Drown — Sea layer (z-index 2, rendered after Fighter so it laps over the submerged
 * fighter inside .rk-sea while staying behind .rk-deck at z-index 3). Uses the battle screen's own .rk-sea!
 */
const DrownSeaFx = memo(function DrownSeaFx({ side }: { side: "left" | "right" }) {
  return (
    <div className={`rk-drown-sea is-${side}`} aria-hidden="true">
      {/* Sea-matched rolling surface crest blending seamlessly into .rk-sea */}
      <div className="rk-sea-submerge-band">
        <div className="rk-sea-submerge-crest" />
        <div className="rk-drown-bubbles">
          <b /><b /><b /><b /><b /><b /><b /><b /><b /><b />
        </div>
      </div>
      {/* Ocean crown splash erupting directly out of .rk-sea */}
      <div className="rk-drown-splash">
        <svg className="rk-drown-crown-svg" viewBox="0 0 220 120" preserveAspectRatio="none">
          <path
            d="M18 116 Q34 62 22 28 Q50 58 64 92 Q78 44 72 10 Q96 48 110 82 Q124 44 146 12 Q142 52 156 90 Q174 54 198 30 Q186 68 202 116 Z"
            fill="url(#drownCrownGrad)"
            stroke="#e0f2fe"
            strokeWidth="2"
          />
          <defs>
            <linearGradient id="drownCrownGrad" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#ffffff" />
              <stop offset="38%" stopColor="#bae6fd" />
              <stop offset="78%" stopColor="#0284c7" stopOpacity="0.92" />
              <stop offset="100%" stopColor="#0369a1" stopOpacity="0" />
            </linearGradient>
          </defs>
        </svg>
        <i /><i /><i /><i /><i /><i /><i /><i />
      </div>
      <div className="rk-drown-thrash-spray" />
      <div className="rk-drown-ripples" />
    </div>
  );
});

/**
 * Level 18 (Rare) Walk the Plank — Back layer (z-index 2, before Fighter):
 * weathered oak gangplank bolted to the ship's back rail jutting out over .rk-sea + sharks patrolling in .rk-sea!
 */
const PlankBoardFx = memo(function PlankBoardFx({ side }: { side: "left" | "right" }) {
  return (
    <div className={`rk-plank-sea rk-plank-back is-${side}`} aria-hidden="true">
      {/* Shark dorsal fins slicing directly through the existing .rk-sea water */}
      <div className="rk-plank-sharks">
        <svg className="rk-shark-fin sf1" viewBox="0 0 44 26">
          <path d="M8 23 C14 12 22 4 33 2 C29 10 29 17 34 23 Z" fill="#1e293b" stroke="#050a14" strokeWidth="1.8" />
          <path d="M13 22 C18 13 24 7 31 4" stroke="#64748b" strokeWidth="1.4" fill="none" />
          <path d="M3 24 Q20 21 40 24" stroke="#e0f2fe" strokeWidth="2.2" strokeLinecap="round" fill="none" />
        </svg>
        <svg className="rk-shark-fin sf2" viewBox="0 0 44 26">
          <path d="M8 23 C14 12 22 4 33 2 C29 10 29 17 34 23 Z" fill="#0f172a" stroke="#050a14" strokeWidth="1.8" />
          <path d="M3 24 Q20 21 40 24" stroke="#bae6fd" strokeWidth="2" strokeLinecap="round" fill="none" />
        </svg>
      </div>
      {/* Oak gangplank anchored to .rk-rail and jutting out over .rk-sea */}
      <div className="rk-plank-mount" />
      <div className="rk-plank-board">
        <span className="rk-plank-rope" />
      </div>
    </div>
  );
});

/**
 * Level 18 (Rare) Walk the Plank — Sea splash layer:
 * splash/waves/bubbles/converging shark erupt directly in .rk-sea (z-index 1, behind .rk-deck),
 * while the round winner personally holds a Pirate Captain's Cutlass (<EnforcerCutlass />) on deck!
 */
const PlankSeaSplashFx = memo(function PlankSeaSplashFx({ side }: { side: "left" | "right" }) {
  return (
    <div className={`rk-plank-sea rk-plank-sea-fg is-${side}`} aria-hidden="true">
      <div className="rk-plank-submerge-band">
        <div className="rk-sea-submerge-crest" />
        <svg className="rk-shark-fin sf-attack" viewBox="0 0 44 26">
          <path d="M8 23 C14 12 22 4 33 2 C29 10 29 17 34 23 Z" fill="#0f172a" stroke="#050a14" strokeWidth="1.8" />
          <path d="M2 24 Q20 20 42 24" stroke="#f0f9ff" strokeWidth="2.4" strokeLinecap="round" fill="none" />
        </svg>
        <div className="rk-plank-bubbles">
          <b /><b /><b /><b /><b /><b /><b />
        </div>
      </div>
      <div className="rk-plank-splash">
        <svg className="rk-plank-geyser-svg" viewBox="0 0 180 150" preserveAspectRatio="none">
          <path
            d="M24 148 Q42 86 18 42 Q54 74 68 108 Q82 40 76 4 Q96 42 106 88 Q120 38 142 18 Q132 72 156 148 Z"
            fill="url(#plankGeyserGrad)"
            stroke="#f0f9ff"
            strokeWidth="2"
          />
          <defs>
            <linearGradient id="plankGeyserGrad" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#ffffff" />
              <stop offset="42%" stopColor="#bae6fd" />
              <stop offset="82%" stopColor="#0284c7" stopOpacity="0.92" />
              <stop offset="100%" stopColor="#0369a1" stopOpacity="0" />
            </linearGradient>
          </defs>
        </svg>
        <i /><i /><i /><i /><i /><i /><i /><i />
        <span className="rk-plank-foam-ring" />
      </div>
    </div>
  );
});

/**
 * Gleaming cel-shaded Pirate Captain's Cutlass held directly in the round winner's hand
 * as they march across the deck and prod the round loser step-by-step off the gangplank!
 */
const EnforcerCutlass = memo(function EnforcerCutlass() {
  return (
    <div className="rk-enforcer-cutlass-wrap" aria-hidden="true">
      <svg className="rk-enforcer-cutlass" viewBox="0 0 132 48" overflow="visible">
        {/* Swept wide-bellied steel pirate saber blade */}
        <path
          d="M30 22 Q78 21 122 10 Q114 30 78 33 L30 30 Z"
          fill="#cbd5e1"
          stroke="#050a14"
          strokeWidth="2.8"
          strokeLinejoin="round"
        />
        {/* Crisp upper specular edge */}
        <path d="M32 23.5 Q76 22.5 117 13" stroke="#ffffff" strokeWidth="2.6" strokeLinecap="round" fill="none" />
        {/* Lower fuller cel shadow */}
        <path d="M32 28.5 Q74 30 108 21" stroke="#64748b" strokeWidth="2.2" strokeLinecap="round" fill="none" />

        {/* Leather-wrapped grip + crimson pommel jewel */}
        <rect x="10" y="22" width="18" height="8" rx="2" fill="#7c2d12" stroke="#050a14" strokeWidth="2.4" />
        <circle cx="8" cy="26" r="4.5" fill="#fbbf24" stroke="#050a14" strokeWidth="2.2" />
        <circle cx="8" cy="26" r="1.8" fill="#f43f5e" />

        {/* Ornate golden brass pirate knuckle-bow D-guard */}
        <path
          d="M27 14 L33 14 L32 36 L26 36 Z"
          fill="#f59e0b"
          stroke="#050a14"
          strokeWidth="2.4"
          strokeLinejoin="round"
        />
        <path
          d="M28 16 C12 13 8 36 28 35"
          fill="none"
          stroke="#050a14"
          strokeWidth="5.4"
          strokeLinecap="round"
        />
        <path
          d="M28 16 C12 13 8 36 28 35"
          fill="none"
          stroke="#fbbf24"
          strokeWidth="2.8"
          strokeLinecap="round"
        />

        {/* Crisp anime sword-point glint flashing on each jab */}
        <g className="rk-cutlass-tip-glint">
          <path
            d="M123 2 L125.2 8.2 L131.5 10.5 L125.2 12.8 L123 19 L120.8 12.8 L114.5 10.5 L120.8 8.2 Z"
            fill="#ffffff"
            stroke="#fbbf24"
            strokeWidth="1.2"
          />
        </g>
      </svg>
    </div>
  );
});

/**
 * Level 24 (Legendary) Cannon Shot — Crisp sky launch puffs & distant horizon 4-point star glint ("TING!").
 */
const CannonBackFx = memo(function CannonBackFx({ side }: { side: "left" | "right" }) {
  return (
    <div className={`rk-cannon-sky is-${side}`} aria-hidden="true">
      {/* Sequential crisp sky smoke-ring puffs trailing along the human-cannonball flight arc */}
      <span className="rk-cannon-sky-puff p1" />
      <span className="rk-cannon-sky-puff p2" />
      <span className="rk-cannon-sky-puff p3" />

      {/* Distant horizon 4-point anime star twinkle ("TING!") where the blasted foe vanishes */}
      <div className="rk-cannon-star">
        <span className="rk-cannon-star-ring" />
        <svg className="rk-cannon-star-svg" viewBox="0 0 64 64">
          <path
            d="M32 10 L35 29 L54 32 L35 35 L32 54 L29 35 L10 32 L29 29 Z"
            fill="#fde047"
            transform="rotate(45 32 32)"
          />
          <path
            d="M32 2 L36.2 26.5 L62 32 L36.2 37.5 L32 62 L27.8 37.5 L2 32 L27.8 26.5 Z"
            fill="#ffffff"
            stroke="#f59e0b"
            strokeWidth="2"
          />
          <circle cx="32" cy="32" r="5.5" fill="#ffffff" />
        </svg>
      </div>
    </div>
  );
});

/**
 * Level 24 (Legendary) Cannon Shot — Crisp Cel-Shaded Pirate Broadside Cannon on Deck:
 * rolls onto deck -> foe crammed headfirst into muzzle -> burning fuse shortens -> crisp broadside blast & recoil!
 */
const CannonFrontFx = memo(function CannonFrontFx({ side }: { side: "left" | "right" }) {
  return (
    <div className={`rk-cannon-stage is-${side}`} aria-hidden="true">
      <div className="rk-cannon-flash" />
      <div className="rk-cannon-rig">
        <svg className="rk-cannon-svg" viewBox="0 0 240 180" overflow="visible">
          {/* Grounded shadow on the wooden ship deck */}
          <ellipse cx="136" cy="166" rx="64" ry="8" fill="#040812" fillOpacity="0.55" />

          {/* Burning gunpowder fuse cord (literally shortens as the spark races to the breech!) */}
          <g className="rk-cannon-fuse-group">
            <path
              className="rk-cannon-fuse-cord"
              d="M180 116 Q204 108 210 86 Q214 70 202 60"
              fill="none"
              stroke="#050a14"
              strokeWidth="6"
              strokeLinecap="round"
              strokeDasharray="1 1"
              pathLength="1"
            />
            <path
              className="rk-cannon-fuse-cord"
              d="M180 116 Q204 108 210 86 Q214 70 202 60"
              fill="none"
              stroke="#e7c58a"
              strokeWidth="3.2"
              strokeLinecap="round"
              strokeDasharray="1 1"
              pathLength="1"
            />
            <g className="rk-cannon-fuse-spark">
              <circle cx="202" cy="60" r="9" fill="#f97316" fillOpacity="0.5" />
              <path d="M202 47 L205.5 56.5 L215 60 L205.5 63.5 L202 73 L198.5 63.5 L189 60 L198.5 56.5 Z" fill="#fde047" stroke="#ea580c" strokeWidth="1" />
              <circle cx="202" cy="60" r="3.5" fill="#ffffff" />
            </g>
          </g>

          {/* Heavy Cel-Shaded Naval Barrel aimed 30deg skyward */}
          <g className="rk-cannon-barrel-pivot">
            <g className="rk-cannon-barrel-charge">
              {/* Golden cascabel breech knob */}
              <circle cx="182" cy="122" r="10" fill="#eab308" stroke="#050a14" strokeWidth="3.4" />
              <circle cx="180" cy="119" r="3" fill="#fef08a" />

              {/* Tapered dark-iron broadside barrel with crisp cel shading */}
              <path
                d="M172 136 L54 70 L72 36 L188 104 C196 112 188 134 172 136 Z"
                fill="#1e293b"
                stroke="#050a14"
                strokeWidth="3.8"
                strokeLinejoin="round"
              />
              {/* Cel shadow along lower barrel */}
              <path d="M172 134 L57 69 L62 60 L179 126 Z" fill="#0f172a" />
              {/* Crisp upper steel specular band */}
              <path d="M178 106 L72 44" stroke="#94a3b8" strokeWidth="4" strokeLinecap="round" />

              {/* Bold golden-brass reinforcing rings */}
              <path d="M152 126 L169 95" stroke="#050a14" strokeWidth="8.5" strokeLinecap="round" />
              <path d="M152 126 L169 95" stroke="#fbbf24" strokeWidth="5" strokeLinecap="round" />
              <path d="M112 103 L130 72" stroke="#050a14" strokeWidth="8.5" strokeLinecap="round" />
              <path d="M112 103 L130 72" stroke="#fbbf24" strokeWidth="5" strokeLinecap="round" />
              <path d="M70 79 L89 46" stroke="#050a14" strokeWidth="9" strokeLinecap="round" />
              <path d="M70 79 L89 46" stroke="#fbbf24" strokeWidth="5.4" strokeLinecap="round" />

              {/* Flared cannon muzzle lip & dark bore */}
              <ellipse cx="62" cy="53" rx="11" ry="22" transform="rotate(30 62 53)" fill="#334155" stroke="#050a14" strokeWidth="3.6" />
              <ellipse cx="60" cy="52" rx="6.5" ry="15" transform="rotate(30 60 52)" fill="#020617" stroke="#fbbf24" strokeWidth="1.8" />

              {/* Frantically kicking boots sticking out of the muzzle right as the foe gets crammed inside! */}
              <g className="rk-cannon-stuffed-feet">
                <rect x="34" y="34" width="14" height="6" rx="2" transform="rotate(24 41 37)" fill="#1e293b" stroke="#050a14" strokeWidth="2" />
                <rect x="28" y="30" width="7" height="10" rx="2" transform="rotate(24 31 35)" fill="#f8fafc" stroke="#050a14" strokeWidth="2" />
                <rect x="40" y="46" width="14" height="6" rx="2" transform="rotate(38 47 49)" fill="#1e293b" stroke="#050a14" strokeWidth="2" />
                <rect x="34" y="43" width="7" height="10" rx="2" transform="rotate(38 37 48)" fill="#f8fafc" stroke="#050a14" strokeWidth="2" />
              </g>

              {/* Crisp Pirate Jolly Roger emblem on the barrel */}
              <g transform="translate(133 95) rotate(30)">
                <path d="M-9 -5 L9 5 M-9 5 L9 -5" stroke="#f8fafc" strokeWidth="2.4" strokeLinecap="round" />
                <circle cx="0" cy="-1" r="5.5" fill="#f8fafc" stroke="#050a14" strokeWidth="2" />
                <rect x="-3" y="2.5" width="6" height="3.5" rx="1" fill="#f8fafc" stroke="#050a14" strokeWidth="1.5" />
                <circle cx="-2" cy="-1.5" r="1.3" fill="#050a14" />
                <circle cx="2" cy="-1.5" r="1.3" fill="#050a14" />
              </g>
            </g>

            {/* Crisp Cel-Shaded Broadside Muzzle Starburst + Twin Shockwave Rings at 1.08s */}
            <g className="rk-cannon-muzzle-blast">
              <ellipse cx="44" cy="42" rx="13" ry="32" transform="rotate(30 44 42)" fill="none" stroke="#fde047" strokeWidth="3.5" className="rk-cannon-mach-ring r2" />
              <ellipse cx="36" cy="37" rx="16" ry="38" transform="rotate(30 36 37)" fill="none" stroke="#ffffff" strokeWidth="4.5" className="rk-cannon-mach-ring r1" />
              <path
                d="M58 50 L16 2 L38 26 L-12 14 L26 40 L-10 54 L30 56 L14 80 L52 58 Z"
                fill="#f97316"
                stroke="#050a14"
                strokeWidth="3"
                strokeLinejoin="round"
              />
              <path
                d="M55 50 L26 16 L40 33 L6 27 L32 44 L14 54 L46 53 Z"
                fill="#fde047"
              />
              <path
                d="M53 49 L35 28 L43 39 L22 36 L39 46 L48 50 Z"
                fill="#ffffff"
              />
            </g>

            {/* Crisp Cel-Outlined Scalloped Anime Gunpowder Cloud (replaces messy floating circles!) */}
            <g className="rk-cannon-cloud-puff">
              <path
                d="M48 58 C34 62 22 52 24 38 C12 34 10 18 22 12 C26 -2 46 -2 52 10 C66 8 74 22 66 34 C72 46 60 60 48 58 Z"
                fill="#f1f5f9"
                stroke="#0f172a"
                strokeWidth="3"
                strokeLinejoin="round"
              />
              <path
                d="M30 48 C24 44 24 34 30 30 M44 18 C50 16 58 20 58 28"
                fill="none"
                stroke="#cbd5e1"
                strokeWidth="2.5"
                strokeLinecap="round"
              />
            </g>
          </g>

          {/* Stepped Heavy Oak Naval Gun Carriage resting cleanly on .rk-deck */}
          <g className="rk-cannon-carriage">
            <path
              d="M90 154 L100 108 L140 108 L148 122 L168 122 L176 135 L188 135 L188 156 Z"
              fill="#8c4a1c"
              stroke="#050a14"
              strokeWidth="3.6"
              strokeLinejoin="round"
            />
            <path d="M101 112 H138" stroke="#c27838" strokeWidth="3" strokeLinecap="round" />
            <path d="M93 147 H185" stroke="#52270b" strokeWidth="4" />
            <circle cx="128" cy="110" r="6.5" fill="#334155" stroke="#050a14" strokeWidth="2.8" />
            <circle cx="108" cy="122" r="2.5" fill="#fbbf24" stroke="#050a14" strokeWidth="1.2" />
            <circle cx="136" cy="122" r="2.5" fill="#fbbf24" stroke="#050a14" strokeWidth="1.2" />
            <circle cx="158" cy="134" r="2.5" fill="#fbbf24" stroke="#050a14" strokeWidth="1.2" />

            {/* Spoked Iron-Rimmed Naval Carriage Wheels */}
            <g className="rk-cannon-wheel w1">
              <circle cx="110" cy="156" r="17" fill="#451a03" stroke="#050a14" strokeWidth="3.6" />
              <circle cx="110" cy="156" r="13" fill="none" stroke="#94a3b8" strokeWidth="2.6" />
              <path d="M110 143 V169 M97 156 H123 M101 147 L119 165 M119 147 L101 165" stroke="#9a5220" strokeWidth="2.4" />
              <circle cx="110" cy="156" r="5" fill="#fbbf24" stroke="#050a14" strokeWidth="2.2" />
            </g>
            <g className="rk-cannon-wheel w2">
              <circle cx="168" cy="158" r="14.5" fill="#451a03" stroke="#050a14" strokeWidth="3.6" />
              <circle cx="168" cy="158" r="11" fill="none" stroke="#94a3b8" strokeWidth="2.4" />
              <path d="M168 147 V169 M157 158 H179 M160 150 L176 166 M176 150 L160 166" stroke="#9a5220" strokeWidth="2.2" />
              <circle cx="168" cy="158" r="4.5" fill="#fbbf24" stroke="#050a14" strokeWidth="2" />
            </g>
          </g>
        </svg>
      </div>
    </div>
  );
});

/**
 * Level 27 Summon the Kraken — Ocean Background Layer (z-index 1, strictly BEHIND .rk-deck!):
 * Forked storm lightning, churning sea whirlpool, ocean breach spray, Colossal Abyssal Kraken emerging
 * directly out of .rk-sea behind the ship railing, and monumental sea geyser on submersion!
 */
const KrakenBackFx = memo(function KrakenBackFx({ side }: { side: "left" | "right" }) {
  return (
    <div className={`rk-kraken-back is-${side}`} aria-hidden="true">
      {/* Sky forked storm lightning bolts */}
      <div className="rk-kraken-bolt kb1" />
      <div className="rk-kraken-bolt kb2" />
      <div className="rk-kraken-bolt kb3" />

      {/* Strictly clipped at the mid-sea waterline (bottom: 27.5%) so the Kraken rises OUT OF .rk-sea and sinks 100% beneath it! */}
      <div className="rk-kraken-sea-clip">
        <div className="rk-kraken-lair">
          {/* Bioluminescent abyssal whirlpool churning directly on the .rk-sea surface behind the ship rail */}
          <div className="rk-kraken-vortex" />

          {/* Initial ocean breach spray as the Kraken bursts up out of .rk-sea */}
          <svg className="rk-kraken-breach-spray" viewBox="0 0 340 120" preserveAspectRatio="none">
            <path
              d="M16 118 Q48 64 34 28 Q78 68 98 94 Q126 32 122 8 Q154 54 170 86 Q192 26 220 6 Q212 58 242 92 Q268 54 304 24 Q288 74 324 118 Z"
              fill="#99f6e4"
              fillOpacity="0.82"
              stroke="#f0fdfa"
              strokeWidth="2"
            />
          </svg>

          {/* Colossal Abyssal Leviathan rising out of the background sea */}
          <svg className="rk-kraken-svg" viewBox="0 0 440 290" overflow="visible">
            <defs>
              <linearGradient id="krHide" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#265966" />
                <stop offset="42%" stopColor="#12303b" />
                <stop offset="82%" stopColor="#081821" />
                <stop offset="100%" stopColor="#040c12" />
              </linearGradient>
              <linearGradient id="krTentacleBg" x1="0" y1="0" x2="1" y2="0">
                <stop offset="0%" stopColor="#2dd4bf" stopOpacity="0.45" />
                <stop offset="25%" stopColor="#1b4954" />
                <stop offset="75%" stopColor="#0c2229" />
                <stop offset="100%" stopColor="#2d1324" />
              </linearGradient>
              <linearGradient id="krGum" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#7f1d3a" />
                <stop offset="100%" stopColor="#320716" />
              </linearGradient>
              <radialGradient id="krGullet" cx="50%" cy="50%" r="52%">
                <stop offset="0%" stopColor="#020005" />
                <stop offset="58%" stopColor="#1c040d" />
                <stop offset="92%" stopColor="#580e26" />
                <stop offset="100%" stopColor="#240510" />
              </radialGradient>
            </defs>

            {/* 6 Writhing Background Sea Tentacles towering above the ocean horizon */}
            <g className="rk-kt-bg rk-kt-1">
              <path
                d="M66 290 C20 228 6 158 34 98 C52 58 28 24 12 6 C46 12 76 48 62 96 C46 154 68 220 104 290 Z"
                fill="url(#krTentacleBg)"
                stroke="#030810"
                strokeWidth="3.6"
              />
              <circle cx="54" cy="72" r="4.5" fill="#99f6e4" stroke="#082f49" strokeWidth="1.5" />
              <circle cx="56" cy="98" r="5.2" fill="#5eead4" stroke="#082f49" strokeWidth="1.5" />
              <circle cx="50" cy="126" r="5.8" fill="#2dd4bf" stroke="#082f49" strokeWidth="1.5" />
              <circle cx="56" cy="156" r="6.2" fill="#5eead4" stroke="#082f49" strokeWidth="1.5" />
            </g>

            <g className="rk-kt-bg rk-kt-2">
              <path
                d="M374 290 C420 228 434 158 406 98 C388 58 412 24 428 6 C394 12 364 48 378 96 C394 154 372 220 336 290 Z"
                fill="url(#krTentacleBg)"
                stroke="#030810"
                strokeWidth="3.6"
              />
              <circle cx="386" cy="72" r="4.5" fill="#99f6e4" stroke="#082f49" strokeWidth="1.5" />
              <circle cx="384" cy="98" r="5.2" fill="#5eead4" stroke="#082f49" strokeWidth="1.5" />
              <circle cx="390" cy="126" r="5.8" fill="#2dd4bf" stroke="#082f49" strokeWidth="1.5" />
              <circle cx="384" cy="156" r="6.2" fill="#5eead4" stroke="#082f49" strokeWidth="1.5" />
            </g>

            <g className="rk-kt-bg rk-kt-3">
              <path
                d="M118 288 C88 218 78 136 108 68 C122 36 106 12 92 0 C124 8 144 38 132 76 C114 132 122 212 150 288 Z"
                fill="url(#krHide)"
                stroke="#030810"
                strokeWidth="3.4"
              />
              <circle cx="122" cy="54" r="4.2" fill="#ccfbf1" stroke="#082f49" strokeWidth="1.3" />
              <circle cx="116" cy="82" r="5" fill="#99f6e4" stroke="#082f49" strokeWidth="1.3" />
              <circle cx="114" cy="112" r="5.5" fill="#5eead4" stroke="#082f49" strokeWidth="1.3" />
            </g>

            <g className="rk-kt-bg rk-kt-4">
              <path
                d="M322 288 C352 218 362 136 332 68 C318 36 334 12 348 0 C316 8 296 38 308 76 C326 132 318 212 290 288 Z"
                fill="url(#krHide)"
                stroke="#030810"
                strokeWidth="3.4"
              />
              <circle cx="318" cy="54" r="4.2" fill="#ccfbf1" stroke="#082f49" strokeWidth="1.3" />
              <circle cx="324" cy="82" r="5" fill="#99f6e4" stroke="#082f49" strokeWidth="1.3" />
              <circle cx="326" cy="112" r="5.5" fill="#5eead4" stroke="#082f49" strokeWidth="1.3" />
            </g>

            {/* Horned, Bioluminescent Abyssal Kraken Head & Gaping Fanged Beak above the waterline */}
            <g className="rk-kraken-head-group">
              {/* Jagged Leviathan lateral crown fins */}
              <path d="M142 74 L94 46 L128 24 L148 34 L138 14 L166 36 Z" fill="#153844" stroke="#030810" strokeWidth="3.4" strokeLinejoin="round" />
              <path d="M298 74 L346 46 L312 24 L292 34 L302 14 L274 36 Z" fill="#153844" stroke="#030810" strokeWidth="3.4" strokeLinejoin="round" />

              {/* Massive armored cephalopod mantle emerging from the deep sea */}
              <path
                d="M124 292 C108 220 112 132 144 68 C166 26 196 6 220 2 C244 6 274 26 296 68 C328 132 332 220 316 292 Z"
                fill="url(#krHide)"
                stroke="#030810"
                strokeWidth="4.2"
              />
              {/* Glowing bioluminescent abyssal runes & battle scars on crown */}
              <path d="M150 74 C172 34 198 16 220 10 C242 16 268 34 290 74" fill="none" stroke="#5eead4" strokeWidth="2.8" strokeOpacity="0.7" />
              <path d="M220 18 L212 42 L226 52 L218 74" fill="none" stroke="#2dd4bf" strokeWidth="2.4" strokeLinecap="round" strokeOpacity="0.75" />
              <path d="M164 52 L186 68 M172 44 L178 70 M276 50 L254 66" stroke="#99f6e4" strokeWidth="2" strokeOpacity="0.5" fill="none" />

              {/* 6 Piercing Abyssal Predator Eyes (2 primary blazing amber slit eyes + 4 upper hunter eyes) */}
              <g className="rk-kraken-eyes">
                <path d="M152 76 Q166 68 178 78 Q166 86 152 76 Z" fill="#f97316" stroke="#030810" strokeWidth="2" />
                <path d="M288 76 Q274 68 262 78 Q274 86 288 76 Z" fill="#f97316" stroke="#030810" strokeWidth="2" />

                <path d="M138 100 Q162 82 188 102 Q162 118 138 100 Z" fill="#fbbf24" stroke="#030810" strokeWidth="3" />
                <ellipse cx="164" cy="100" rx="3.5" ry="8.5" fill="#050a14" />
                <circle cx="159" cy="96" r="2.6" fill="#ffffff" />

                <path d="M302 100 Q278 82 252 102 Q278 118 302 100 Z" fill="#fbbf24" stroke="#030810" strokeWidth="3" />
                <ellipse cx="276" cy="100" rx="3.5" ry="8.5" fill="#050a14" />
                <circle cx="271" cy="96" r="2.6" fill="#ffffff" />

                <path d="M134 90 Q164 76 192 96 M306 90 Q276 76 248 96" stroke="#030810" strokeWidth="4.5" fill="none" strokeLinecap="round" />
              </g>

              {/* Cavernous Circular Fanged Kraken Maw positioned cleanly above the ship railing */}
              <g className="rk-kraken-maw">
                <ellipse cx="220" cy="188" rx="66" ry="64" fill="url(#krGullet)" stroke="#030810" strokeWidth="4.2" />
                <ellipse cx="220" cy="188" rx="46" ry="44" fill="none" stroke="#4c0519" strokeWidth="3.5" />

                <g className="rk-beak-top">
                  <path d="M154 176 Q220 112 286 176 Q220 154 154 176 Z" fill="url(#krGum)" stroke="#030810" strokeWidth="2.8" />
                  <polygon points="162,170 170,192 178,165" fill="#f8fafc" stroke="#0f172a" strokeWidth="1.5" />
                  <polygon points="180,163 189,190 198,159" fill="#ffffff" stroke="#0f172a" strokeWidth="1.5" />
                  <polygon points="200,158 210,194 219,156" fill="#ffffff" stroke="#0f172a" strokeWidth="1.5" />
                  <polygon points="221,156 230,194 240,158" fill="#ffffff" stroke="#0f172a" strokeWidth="1.5" />
                  <polygon points="242,159 251,190 260,163" fill="#ffffff" stroke="#0f172a" strokeWidth="1.5" />
                  <polygon points="262,165 270,192 278,170" fill="#f8fafc" stroke="#0f172a" strokeWidth="1.5" />
                </g>

                <g className="rk-beak-bot">
                  <path d="M154 204 Q220 268 286 204 Q220 226 154 204 Z" fill="url(#krGum)" stroke="#030810" strokeWidth="2.8" />
                  <polygon points="164,208 172,186 180,213" fill="#e2e8f0" stroke="#0f172a" strokeWidth="1.5" />
                  <polygon points="184,215 193,188 202,219" fill="#f8fafc" stroke="#0f172a" strokeWidth="1.5" />
                  <polygon points="205,220 215,186 224,221" fill="#ffffff" stroke="#0f172a" strokeWidth="1.5" />
                  <polygon points="226,220 235,188 244,217" fill="#f8fafc" stroke="#0f172a" strokeWidth="1.5" />
                  <polygon points="247,215 256,188 266,208" fill="#e2e8f0" stroke="#0f172a" strokeWidth="1.5" />
                </g>
              </g>
            </g>
          </svg>

          {/* Monumental Ocean Geyser erupting out of .rk-sea BEHIND .rk-deck when the Kraken drags its prey under! */}
          <div className="rk-kraken-splash">
            <svg className="rk-kraken-tidal-svg" viewBox="0 0 340 190" preserveAspectRatio="none">
              <defs>
                <linearGradient id="krakenTidalGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#ffffff" />
                  <stop offset="32%" stopColor="#99f6e4" stopOpacity="0.96" />
                  <stop offset="72%" stopColor="#0d9488" stopOpacity="0.9" />
                  <stop offset="100%" stopColor="#042f2e" stopOpacity="0.25" />
                </linearGradient>
              </defs>
              <path
                d="M8 188 Q42 98 20 42 Q76 88 96 128 Q122 38 114 4 Q154 58 170 108 Q190 32 224 6 Q214 70 242 124 Q272 74 314 34 Q292 104 332 188 Z"
                fill="url(#krakenTidalGrad)"
                stroke="#f0fdfa"
                strokeWidth="2.6"
              />
            </svg>
            <i /><i /><i /><i /><i /><i /><i /><i /><i /><i />
          </div>
        </div>
      </div>
    </div>
  );
});

/**
 * Level 27 Summon the Kraken — Over-the-Rail Foreground Layer (z-index 4):
 * Hurricane rain, lightning flash, and two grappling tentacles vaulting OVER the ship's back railing
 * (bottom: 20.5%) onto .rk-deck to snatch the victim UP and drag them backward into the sea!
 */
const KrakenDevourFx = memo(function KrakenDevourFx({ side }: { side: "left" | "right" }) {
  return (
    <div className={`rk-kraken-fx is-${side}`} aria-hidden="true">
      <div className="rk-kraken-rain r1" />
      <div className="rk-kraken-rain r2" />
      <div className="rk-kraken-flash" />

      {/* Tentacles enter strictly at the ship's back railing (bottom: 20.5%), NEVER through the wooden deck floor! */}
      <div className="rk-kraken-fg-anchor">
        <svg className="rk-kraken-coils-svg" viewBox="0 0 340 240" overflow="visible">
          {/* Left grappling tentacle hooking OVER the ship rail (y=232) and coiling upward around the lifted prey */}
          <g className="rk-fg-coil c1">
            <path
              d="M46 234 C38 186 76 150 140 132 C188 118 228 98 236 68 C242 48 222 38 208 48 C220 50 222 64 210 78 C192 98 148 110 112 122 C58 140 22 182 18 234 Z"
              fill="#164e58"
              stroke="#030810"
              strokeWidth="3.6"
              strokeLinejoin="round"
            />
            <circle cx="114" cy="132" r="4.6" fill="#99f6e4" stroke="#042f2e" strokeWidth="1.4" />
            <circle cx="146" cy="122" r="5" fill="#99f6e4" stroke="#042f2e" strokeWidth="1.4" />
            <circle cx="178" cy="110" r="4.8" fill="#5eead4" stroke="#042f2e" strokeWidth="1.4" />
            <circle cx="206" cy="94" r="4.2" fill="#ccfbf1" stroke="#042f2e" strokeWidth="1.4" />
          </g>

          {/* Right grappling tentacle hooking OVER the ship rail (y=232) from the opposite flank */}
          <g className="rk-fg-coil c2">
            <path
              d="M294 234 C294 190 256 164 196 154 C146 146 110 136 102 112 C96 96 112 86 124 94 C114 96 112 108 124 118 C142 132 184 138 222 146 C272 156 310 186 320 234 Z"
              fill="#0f3b44"
              stroke="#030810"
              strokeWidth="3.6"
              strokeLinejoin="round"
            />
            <circle cx="224" cy="154" r="4.6" fill="#99f6e4" stroke="#042f2e" strokeWidth="1.4" />
            <circle cx="190" cy="148" r="5" fill="#5eead4" stroke="#042f2e" strokeWidth="1.4" />
            <circle cx="156" cy="141" r="4.6" fill="#99f6e4" stroke="#042f2e" strokeWidth="1.4" />
            <circle cx="126" cy="128" r="3.8" fill="#ccfbf1" stroke="#042f2e" strokeWidth="1.4" />
          </g>
        </svg>
      </div>
    </div>
  );
});

const Fighter = memo(function Fighter({
  player, side, pose, poseKey, aura, bubble, shout, damage, burning, deathFx, krakenPrey, boxingPrey, chinjaoPrey, colBossPrey, colBossFinisher, s2Prey, season2Finisher, matchWinner,
}: {
  player: RankedPlayerCard;
  side: "left" | "right";
  pose: Pose;
  poseKey: string;
  aura?: string;
  bubble?: "thinking" | "locked" | null;
  shout?: { text: string; color: string; key: string } | null;
  damage?: string | null;
  burning?: boolean;
  deathFx?: "drown" | "plank" | "cannon" | null;
  krakenPrey?: boolean;
  boxingPrey?: boolean;
  chinjaoPrey?: boolean;
  colBossPrey?: boolean;
  colBossFinisher?: NewColosseumBossFinisherId | null;
  s2Prey?: Season2FinisherId | null;
  season2Finisher?: Season2FinisherId | null;
  matchWinner?: boolean;
}) {
  return (
    <div
      className={`rk-fighter-slot is-${side} ${deathFx ? `has-death-${deathFx}` : ""} ${pose === "plank-enforcer" ? "is-plank-enforcer" : ""} ${krakenPrey ? "has-kraken-devour" : ""} ${boxingPrey ? "has-boxing-prey" : ""} ${chinjaoPrey ? "has-chinjao-prey" : ""} ${colBossPrey ? "has-colboss-prey" : ""} ${s2Prey ? `has-s2-prey has-prey-${s2Prey}` : ""}`}
      style={{ "--aura": aura ?? "#e2e8f0" } as CSSProperties}
    >
      {bubble && (
        <div className={`rk-bubble is-${bubble}`} aria-hidden="true">
          {bubble === "locked" ? "!" : <><i /><i /><i /></>}
        </div>
      )}
      {shout && <div key={shout.key} className="rk-shout" style={{ color: shout.color }}>{shout.text}</div>}
      {damage && <div key={damage} className="rk-damage" aria-hidden="true">-1 ♥</div>}
      <div className="rk-flip">
        <div key={poseKey} data-finisher={pose === "colboss-attacker" && colBossFinisher ? colBossFinisher : season2Finisher ?? undefined} className={`rk-body pose-${pose} ${matchWinner ? "is-match-winner" : ""}`}>
          {(pose === "charged" || burning) && <span className={`rk-aura ${burning ? "is-burning" : ""}`} aria-hidden="true" />}
          {pose === "plank" && (
            <span className="rk-plank-sweat" aria-hidden="true">
              <i /><i /><i />
            </span>
          )}
          {pose === "boxing-attacker" && <span className="rk-afro-charge" aria-hidden="true"><i /><i /><i /><i /></span>}
          {(pose === "chinjao-attacker" || pose === "colboss-attacker") && <span className="rk-chinjao-haki-pulse" aria-hidden="true"><i /><i /><i /><i /></span>}
          <CharacterPortrait characterId={player.characterId} size={150} frame={player.cosmetics?.frame} boxing={pose === "boxing-attacker"} chinjaoFinisher={pose === "chinjao-attacker"} bossFinisher={pose === "colboss-attacker" ? colBossFinisher : null} season2Finisher={season2Finisher} />
          {pose === "plank-enforcer" && <EnforcerCutlass />}
        </div>
        <div className="rk-shadow" />
      </div>
      {pose === "hit" && !deathFx && <div key={`spark:${poseKey}`} className="rk-impact" aria-hidden="true" />}
    </div>
  );
});

const PullCard = memo(function PullCard({ who, pick, side, won }: { who: ReactNode; pick: RankedRoundPick | null; side: "left" | "right"; won: boolean | null }) {
  const color = pick ? RANKED_TIER_COLORS[pick.tier] : "#fb7185";
  return (
    <div className={`rk-pull is-${side} ${won ? "is-winner" : won === false ? "is-loser" : ""}`} style={{ "--pull": color } as CSSProperties}>
      <p className="rk-pull-who">{who}</p>
      {pick ? (
        <>
          <p className="rk-pull-answer">{pick.answer}</p>
          <p className="rk-pull-tier">{TIER_SHOUT[pick.tier]} · +{RANKED_TIER_BONUS_SECONDS[pick.tier]}s next round</p>
        </>
      ) : (
        <p className="rk-pull-answer text-rose-300">No answer</p>
      )}
    </div>
  );
});

/** Seconds from the round opening to a correct answer, e.g. "3.4". */
function answerSeconds(pick: RankedRoundPick, startedAt: number) {
  return (Math.max(0, pick.answeredAt - startedAt) / 1000).toFixed(1);
}

/** Fills one flame per round where both players answer; full = Showdown. */
const ShowdownMeter = memo(function ShowdownMeter({ filled, live, suddenDeath, overtime }: { filled: number; live: boolean; suddenDeath: boolean; overtime: boolean }) {
  return (
    <div className={`rk-meter ${live ? "is-live" : ""} ${filled >= RANKED_SHOWDOWN_STREAK - 1 && !live ? "is-close" : ""}`}
      aria-label={live ? "Showdown round" : `Showdown meter ${filled} of ${RANKED_SHOWDOWN_STREAK}`}>
      <span className="rk-meter-label">{live ? (overtime ? "⚡ OVERTIME ⚡" : suddenDeath ? "⚡ SUDDEN DEATH ⚡" : "⚡ SHOWDOWN ⚡") : "SHOWDOWN"}</span>
      <span className="rk-meter-cells">
        {Array.from({ length: RANKED_SHOWDOWN_STREAK }, (_, i) => (
          <i key={i} className={live || i < filled ? "is-on" : ""} />
        ))}
      </span>
    </div>
  );
});

/** GPU-composited countdown bar updated directly via rAF without re-rendering RankedBattle. */
const BattleFuseBar = memo(function BattleFuseBar({
  endsAt,
  durationMs,
  serverOffset,
  danger,
}: {
  endsAt: number;
  durationMs: number;
  serverOffset: number;
  danger: boolean;
}) {
  const fillRef = useRef<HTMLDivElement>(null);
  const sparkRef = useRef<HTMLSpanElement>(null);
  useEffect(() => {
    let raf = 0;
    const tick = () => {
      const rem = Math.max(0, endsAt - (Date.now() + serverOffset));
      const pct = Math.max(0, Math.min(1, rem / Math.max(1, durationMs)));
      if (fillRef.current) fillRef.current.style.transform = `scaleX(${pct})`;
      if (sparkRef.current) sparkRef.current.style.left = `${pct * 100}%`;
      if (rem > 0) raf = requestAnimationFrame(tick);
    };
    tick();
    return () => cancelAnimationFrame(raf);
  }, [endsAt, durationMs, serverOffset]);
  return (
    <div className={`rk-fuse ${danger ? "is-danger" : ""}`}>
      <div ref={fillRef} className="rk-fuse-fill" />
      <span ref={sparkRef} className="rk-fuse-spark" />
    </div>
  );
});

/** Isolated answer input box so typing at 120 WPM never re-renders the battle stage or HUD. */
const BattleAnswerBox = memo(function BattleAnswerBox({
  matchId,
  roundNumber,
  phase,
  expired,
  yourPick,
  busy,
  tokens,
  feedback,
  onConsumed,
  onGuess,
}: {
  matchId: string;
  roundNumber: number;
  phase: "intro" | "reveal" | "answering" | "finished";
  expired: boolean;
  yourPick: boolean;
  busy: boolean;
  tokens: number;
  feedback: RankedLobbyResponse["feedback"];
  onConsumed: (remaining: number) => void;
  onGuess: (guess: string) => Promise<boolean>;
}) {
  const [guess, setGuess] = useState("");
  const inputRef = useRef<HTMLInputElement>(null);
  const lastRoundRef = useRef(-1);

  useEffect(() => {
    if (phase !== "answering") return;
    if (lastRoundRef.current !== roundNumber) {
      lastRoundRef.current = roundNumber;
      setGuess("");
      inputRef.current?.focus();
    }
  }, [roundNumber, phase]);

  function submit(e: FormEvent) {
    e.preventDefault();
    const trimmed = guess.trim();
    if (!trimmed || busy || phase !== "answering" || yourPick) return;
    playClick();
    void onGuess(trimmed).then((ok) => {
      if (ok) {
        setGuess((current) => current.trim() === trimmed ? "" : current);
        requestAnimationFrame(() => inputRef.current?.focus());
      }
    });
  }

  return (
    <div className="mt-4">
      {/* 1 Hint Token per whole match — sits right above the attack input so suggested answers stay in view. */}
      <div className="mb-3 flex justify-center">
        <HintTokenButton
          key={`${matchId}:${roundNumber}`}
          mode="ranked"
          questionIndex={roundNumber - 1}
          tokens={tokens}
          onConsumed={onConsumed}
          onUseAnswer={(answer) => {
            playClick();
            if (busy || expired || phase !== "answering" || yourPick) return;
            setGuess(answer);
            void onGuess(answer).then((ok) => {
              if (ok) setGuess((current) => current === answer ? "" : current);
            });
          }}
          matchId={matchId}
          disabled={busy || expired}
          fillDisabled={busy || expired}
        />
      </div>
      {!busy && feedback?.kind === "wrong" && (
        <div className="rk-miss mb-3 text-center text-base text-rose-300">
          {feedback.suggestion ? (
            <button
              type="button"
              disabled={busy}
              onClick={() => {
                playSuggest();
                const suggestion = feedback.suggestion!;
                void onGuess(suggestion).then((ok) => {
                  if (ok) setGuess((current) => current === suggestion ? "" : current);
                });
              }}
              className="border border-amber-300/70 bg-[#1a2540] px-3 py-1 text-amber-200 hover:bg-[#24335a]"
            >
              Did you mean <strong>{feedback.suggestion}</strong>? Use this ▸
            </button>
          ) : (
            "Missed! Keep swinging!"
          )}
        </div>
      )}
      <form onSubmit={submit} className="flex gap-2">
        <input
          ref={inputRef}
          autoFocus
          value={guess}
          onChange={(e) => setGuess(e.target.value)}
          onPaste={(e) => e.preventDefault()}
          maxLength={80}
          enterKeyHint="send"
          autoComplete="off"
          autoCorrect="off"
          autoCapitalize="off"
          spellCheck={false}
          placeholder="Type an answer to attack…"
          aria-label="Ranked answer"
          className={`rk-answer-input h-12 flex-1 px-3 text-xl ${feedback?.kind === "wrong" ? "is-miss" : ""}`}
        />
        <button type="submit" disabled={busy || !guess.trim()} className="rk-btn-gold rk-attack-btn h-12 px-6">
          {busy ? "CHECKING…" : "ATTACK ▸"}
        </button>
      </form>
      {busy && <p role="status" className="mt-2 text-sm text-slate-300">Checking your answer…</p>}
    </div>
  );
});

export default function RankedBattle({
  match,
  colosseum,
  feedback,
  serverOffset,
  busy,
  error,
  muted,
  onMute,
  onGuess,
  onForfeit,
  onDone,
  onPlayAgain,
}: {
  match: RankedMatchView;
  colosseum: boolean;
  feedback?: RankedLobbyResponse["feedback"];
  serverOffset: number;
  busy: boolean;
  error: string;
  muted: boolean;
  onMute: () => void;
  onGuess: (guess: string) => Promise<boolean>;
  onForfeit: () => void;
  onDone: () => void;
  onPlayAgain: () => void;
}) {
  const [hintBalance, setHintBalance] = useState<number | null>(null);
  const initialHintTokens = match.you.hintTokens;
  useEffect(() => {
    let alive = true;
    let version = 0;
    const refresh = () => {
      const current = ++version;
      void voyageRequest<{ hintTokens?: number }>("/api/battle-pass")
        .then((state) => {
          if (alive && current === version && typeof state.hintTokens === "number") {
            setHintBalance(state.hintTokens);
          }
        })
        .catch(() => undefined);
    };
    if (typeof initialHintTokens !== "number") refresh();
    window.addEventListener("luffillion:pass-updated", refresh);
    return () => { alive = false; window.removeEventListener("luffillion:pass-updated", refresh); };
  }, [match.id, initialHintTokens]);

  const onGuessRef = useRef(onGuess);
  useEffect(() => {
    onGuessRef.current = onGuess;
  }, [onGuess]);
  const handleGuess = useCallback((value: string) => onGuessRef.current(value), []);

  const [clientNow, setClientNow] = useState(() => Date.now());
  const [fx, setFx] = useState<{ id: number; tier: Tier; round: number } | null>(null);
  const lastTickRef = useRef("");
  const lastRevealRef = useRef(-1);
  const finishedSoundRef = useRef("");
  const showdownSoundRef = useRef(-1);
  const roundNumRef = useRef(0);
  const introSoundRef = useRef(new Set<string>());
  const roundCallRef = useRef("");

  const roundStartsAt = match.round?.startsAt ?? 0;
  const roundEndsAt = match.round?.endsAt ?? 0;
  const isFinished = match.status === "finished" || !match.round;
  const lastBucketRef = useRef("");

  // Only trigger a React state update when the displayed second or phase actually changes (~1x/sec),
  // plus exact boundary timeouts at roundStartsAt and roundEndsAt so reveal->question and round-end
  // transitions occur at the exact millisecond without up to 100ms interval jitter.
  useEffect(() => {
    if (isFinished) return;
    const check = (force = false) => {
      const nowMs = Date.now();
      const srv = nowMs + serverOffset;
      const bucket = srv < roundStartsAt
        ? `p:${Math.max(1, Math.ceil((roundStartsAt - srv) / 1000))}`
        : `a:${Math.ceil(Math.max(0, roundEndsAt - srv) / 1000)}`;
      if (force || bucket !== lastBucketRef.current) {
        lastBucketRef.current = bucket;
        setClientNow(nowMs);
      }
    };
    check(true);
    const id = setInterval(() => check(), 100);
    const srvNow = Date.now() + serverOffset;
    const startTimer = roundStartsAt > srvNow
      ? setTimeout(() => check(true), Math.max(0, roundStartsAt - srvNow + 2))
      : undefined;
    const endTimer = roundEndsAt > srvNow
      ? setTimeout(() => check(true), Math.max(0, roundEndsAt - srvNow + 2))
      : undefined;
    return () => {
      clearInterval(id);
      if (startTimer) clearTimeout(startTimer);
      if (endTimer) clearTimeout(endTimer);
    };
  }, [isFinished, roundStartsAt, roundEndsAt, serverOffset]);

  const currentServerMs = clientNow + serverOffset;
  const round = match.round;
  const phase = !round
    ? "finished"
    : currentServerMs < round.startsAt || !round.prompt
      ? round.roundNumber === 1
        ? "intro"
        : "reveal"
      : "answering";

  const remainingMs =
    round && phase === "answering"
      ? Math.max(0, round.endsAt - currentServerMs)
      : (RANKED_SECONDS + (round?.bonusSeconds ?? 0)) * 1000;
  const roundDurationMs = (RANKED_SECONDS + (round?.bonusSeconds ?? 0)) * 1000;
  const remainingSec = Math.ceil(remainingMs / 1000);
  const prepSec = round && phase !== "answering" ? Math.max(1, Math.ceil((round.startsAt - currentServerMs) / 1000)) : 0;
  const danger = phase === "answering" && !round?.yourPick && remainingSec <= 3;

  // Intro stingers, in time with the splash: "VS" slam, "ROUND 1" bell, "FIGHT!" boom.
  const introCue = phase === "intro" ? (prepSec >= 3 ? "vs" : prepSec === 2 ? "round" : "fight") : null;
  useEffect(() => {
    if (!introCue) return;
    const key = `${match.id}:${introCue}`;
    if (introSoundRef.current.has(key)) return;
    introSoundRef.current.add(key);
    if (introCue === "vs") playVersus();
    else if (introCue === "round") playRoundCall(true);
    else playFight();
  }, [introCue, match.id]);

  useEffect(() => {
    roundNumRef.current = round?.roundNumber ?? 0;
  }, [round?.roundNumber]);

  // Countdown tick in the final 4 seconds
  useEffect(() => {
    if (!round || phase !== "answering" || round.yourPick || remainingSec > 4 || remainingSec < 1) return;
    const key = `${round.roundNumber}:${remainingSec}`;
    if (lastTickRef.current === key) return;
    lastTickRef.current = key;
    playTick(remainingSec <= 2);
  }, [round, phase, remainingSec]);

  // Correct answer: tier sound + floating bonus over your fighter.
  useEffect(() => {
    if (feedback?.kind === "correct" && feedback.pick) {
      const tier = feedback.pick.tier;
      const roundNumber = phase === "reveal" || phase === "finished"
        ? match.lastReveal?.roundNumber ?? roundNumRef.current
        : roundNumRef.current;
      playPull(tier);
      const frame = requestAnimationFrame(() => setFx({ id: Date.now(), tier, round: roundNumber }));
      return () => cancelAnimationFrame(frame);
    } else if (feedback?.kind === "wrong") {
      playWrong();
    }
  // Only new feedback triggers the effect; round/poll updates must not replay it.
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [feedback]);

  const youDeathChoice = effectiveDeathAnimation(match.you.cosmetics?.death ?? match.you.equipped?.death, match.you.characterId);
  const oppDeathChoice = effectiveDeathAnimation(match.opponent.cosmetics?.death ?? match.opponent.equipped?.death, match.opponent.characterId);
  const youVictoryChoice = effectiveVictoryAnimation(match.you.cosmetics?.victory ?? match.you.equipped?.victory, match.you.characterId);
  const oppVictoryChoice = effectiveVictoryAnimation(match.opponent.cosmetics?.victory ?? match.opponent.equipped?.victory, match.opponent.characterId);

  // Reveal: the punch lands a beat after the lunge starts, or custom stage finishers play their own audio.
  useEffect(() => {
    const rev = match.lastReveal;
    if (!rev || lastRevealRef.current === rev.roundNumber) return;
    lastRevealRef.current = rev.roundNumber;
    if (match.status === "finished" && match.result?.reason === "forfeit") return;
    const youDown = (rev.loser === "you" || rev.loser === "both") && match.you.lives === 0;
    const oppDown = (rev.loser === "opponent" || rev.loser === "both") && match.opponent.lives === 0;
    const matchEnding = youDown || oppDown;
    const krakenEnding =
      matchEnding &&
      ((oppDown && !youDown && youVictoryChoice === "summon-kraken") ||
        (youDown && !oppDown && oppVictoryChoice === "summon-kraken"));
    if (krakenEnding) {
      duckBattleMusic(5.2);
      playKrakenFinish();
      return;
    }
    const boxingEnding =
      matchEnding &&
      ((oppDown && !youDown && youVictoryChoice === "colosseum-boxing") ||
        (youDown && !oppDown && oppVictoryChoice === "colosseum-boxing"));
    if (boxingEnding) {
      duckBattleMusic(4.8);
      playBoxingFinish();
      return;
    }
    const chinjaoEnding =
      matchEnding &&
      ((oppDown && !youDown && youVictoryChoice === CHINJAO_DRILL_FINISHER) ||
        (youDown && !oppDown && oppVictoryChoice === CHINJAO_DRILL_FINISHER));
    if (chinjaoEnding) {
      duckBattleMusic(5.0);
      playChinjaoDrillFinish(oppDown && !youDown ? "right" : "left");
      return;
    }
    const colBossEnding = matchEnding
      ? oppDown && !youDown && isNewColosseumBossFinisher(youVictoryChoice)
        ? youVictoryChoice
        : youDown && !oppDown && isNewColosseumBossFinisher(oppVictoryChoice)
          ? oppVictoryChoice
          : null
      : null;
    if (colBossEnding) {
      duckBattleMusic(5.0);
      playColosseumBossFinish(colBossEnding, oppDown && !youDown ? "right" : "left");
      return;
    }
    const s2Ending: Season2FinisherId | null = matchEnding
      ? oppDown && !youDown && isSeason2Finisher(youVictoryChoice)
        ? youVictoryChoice
        : youDown && !oppDown && isSeason2Finisher(oppVictoryChoice)
          ? oppVictoryChoice
          : null
      : null;
    if (s2Ending) {
      const targetSide = oppDown && !youDown ? "right" : "left";
      duckBattleMusic(s2Ending === BEAST_LUFFY_FINISHER ? 11.0 : s2Ending === NIKA_FINISHER ? 10.6 : 10.4);
      if (s2Ending === EMET_FINISHER) playEmetHakiKnotFinish(targetSide);
      else if (s2Ending === BEAST_LUFFY_FINISHER) playBeastStormWrathFinish(targetSide);
      else playNikaBonfireDanceFinish(targetSide);
      return;
    }
    const attackerDeath =
      rev.loser === "opponent"
        ? youDeathChoice
        : rev.loser === "you"
          ? oppDeathChoice
          : "default";
    if (attackerDeath === "drown") {
      duckBattleMusic(2.4);
      playDrownFinish();
      return;
    }
    if (attackerDeath === "plank") {
      duckBattleMusic(2.5);
      playPlankFinish();
      return;
    }
    if (attackerDeath === "cannon") {
      duckBattleMusic(2.7);
      playCannonFinish();
      return;
    }
    const beam = rev.showdown && (rev.loser === "you" || rev.loser === "opponent");
    if (beam) { playBeam(); duckBattleMusic(1.2); }
    else playLunge();
    const id = setTimeout(() => {
      if (!rev.loser) playClash();
      else if (youDown || oppDown) { duckBattleMusic(3); playKO(); }
      else if (!beam) playHit(rev.loser !== "you");
    }, beam ? 380 : 280);
    return () => clearTimeout(id);
  }, [match.lastReveal, match.status, match.result?.reason, match.you.lives, match.opponent.lives, youDeathChoice, oppDeathChoice, youVictoryChoice, oppVictoryChoice]);

  // Showdown announcement: thunder and war drums before the round opens.
  const announcingShowdown = Boolean(round?.showdown) && phase === "reveal" && prepSec <= 2;
  useEffect(() => {
    if (!announcingShowdown || !round || showdownSoundRef.current === round.roundNumber) return;
    showdownSoundRef.current = round.roundNumber;
    duckBattleMusic(1.6);
    playShowdown();
  }, [announcingShowdown, round]);

  // "ROUND N" callout before every later round (Showdowns get their own announcement instead).
  const roundCallout = round && match.lastReveal && !round.showdown && phase === "reveal" && prepSec <= 1 ? round.roundNumber : 0;
  useEffect(() => {
    if (!roundCallout) return;
    const key = `${match.id}:${roundCallout}`;
    if (roundCallRef.current === key) return;
    roundCallRef.current = key;
    playRoundCall(false);
  }, [roundCallout, match.id]);

  // Fight music: starts when round 1 goes live and plays until the match ends (restarts after unmuting).
  const fighting = match.status === "active" && Boolean(round) && phase !== "intro";
  useEffect(() => {
    if (!fighting || muted) return;
    return startBattleMusic();
  }, [fighting, muted]);
  // Showdown rounds kick the theme into a higher gear.
  const showdownMusic = fighting && Boolean(round?.showdown);
  useEffect(() => {
    setBattleMusicIntensity(showdownMusic ? 1 : 0);
  }, [showdownMusic]);

  // Victory fanfare (or defeat toll) after the dust settles. The timer lives in a ref so the
  // lobby's polling (a fresh match.result every second) can't cancel it before it plays;
  // it's only cancelled if you leave the battle screen.
  const outcomeSoundTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const rankUpTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const wasActiveRef = useRef(match.status === "active");
  const rankUpShownRef = useRef("");
  const [rankUpOpen, setRankUpOpen] = useState(false);
  const [rankUpRun, setRankUpRun] = useState(0);
  useEffect(() => {
    if (match.status === "active") wasActiveRef.current = true;
  }, [match.status]);
  useEffect(() => () => {
    if (outcomeSoundTimer.current) clearTimeout(outcomeSoundTimer.current);
    if (rankUpTimer.current) clearTimeout(rankUpTimer.current);
  }, []);
  const finishedOutcome = match.status === "finished" ? match.result?.outcome : undefined;
  const finishedReason = match.status === "finished" ? match.result?.reason : undefined;
  const isForfeit = finishedReason === "forfeit";
  const krakenSide: "left" | "right" | null =
    match.status === "finished" && finishedReason && !isForfeit
      ? finishedOutcome === "win" && youVictoryChoice === "summon-kraken"
        ? "right"
        : finishedOutcome === "loss" && oppVictoryChoice === "summon-kraken"
          ? "left"
          : null
      : null;
  const boxingSide: "left" | "right" | null =
    match.status === "finished" && finishedReason && !isForfeit && finishedOutcome !== "draw"
      ? finishedOutcome === "win" && youVictoryChoice === "colosseum-boxing"
        ? "right"
        : finishedOutcome === "loss" && oppVictoryChoice === "colosseum-boxing"
          ? "left"
          : null
      : null;
  const chinjaoSide: "left" | "right" | null =
    match.status === "finished" && finishedReason && !isForfeit && finishedOutcome !== "draw"
      ? finishedOutcome === "win" && youVictoryChoice === CHINJAO_DRILL_FINISHER
        ? "right"
        : finishedOutcome === "loss" && oppVictoryChoice === CHINJAO_DRILL_FINISHER
          ? "left"
          : null
      : null;
  const colBossFinisher: NewColosseumBossFinisherId | null =
    match.status === "finished" && finishedReason && !isForfeit && finishedOutcome !== "draw"
      ? finishedOutcome === "win" && isNewColosseumBossFinisher(youVictoryChoice)
        ? youVictoryChoice
        : finishedOutcome === "loss" && isNewColosseumBossFinisher(oppVictoryChoice)
          ? oppVictoryChoice
          : null
      : null;
  const colBossSide: "left" | "right" | null = colBossFinisher
    ? finishedOutcome === "win"
      ? "right"
      : "left"
    : null;
  const s2Finisher: Season2FinisherId | null =
    match.status === "finished" && finishedReason && !isForfeit && finishedOutcome !== "draw"
      ? finishedOutcome === "win" && isSeason2Finisher(youVictoryChoice)
        ? youVictoryChoice
        : finishedOutcome === "loss" && isSeason2Finisher(oppVictoryChoice)
          ? oppVictoryChoice
          : null
      : null;
  const s2Side: "left" | "right" | null = s2Finisher ? (finishedOutcome === "win" ? "right" : "left") : null;
  const emetSide: "left" | "right" | null = s2Finisher === EMET_FINISHER ? s2Side : null;
  const beastSide: "left" | "right" | null = s2Finisher === BEAST_LUFFY_FINISHER ? s2Side : null;
  const nikaSide: "left" | "right" | null = s2Finisher === NIKA_FINISHER ? s2Side : null;

  // ---------- Stage choreography ----------
  const reveal = match.lastReveal;
  const showReveal = !isForfeit && (phase === "reveal" || phase === "finished") && reveal;
  const revealKey = showReveal ? `r${reveal.roundNumber}` : null;
  const loser = showReveal ? reveal.loser : undefined;
  const result = match.status === "finished" ? match.result : null;
  const finalBlow = result?.reason === "knockout";
  const youHurt = loser === "you" || loser === "both";
  const oppHurt = loser === "opponent" || loser === "both";
  const revealIsShowdown = Boolean(showReveal && reveal.showdown);
  const showdownTie = revealIsShowdown && loser === null;
  const showdownLive = Boolean(round?.showdown) && (phase === "answering" || announcingShowdown);
  const overtime = Boolean(round && round.roundNumber > RANKED_MAX_ROUNDS);
  const stormy = !krakenSide && !boxingSide && !chinjaoSide && !colBossSide && !s2Side && (showdownLive || (phase === "reveal" && revealIsShowdown) || (phase === "finished" && revealIsShowdown));

  // Level 4 (Drown · Common), Level 18 (Walk the Plank · Rare), & Level 24 (Cannon Shot · Legendary) round death animations.
  const oppRoundDeath: "drown" | "plank" | "cannon" | null =
    !krakenSide &&
    !boxingSide &&
    !chinjaoSide &&
    !colBossSide &&
    !s2Side &&
    showReveal &&
    loser === "opponent" &&
    (phase !== "finished" || finishedOutcome === "win") &&
    (youDeathChoice === "drown" || youDeathChoice === "plank" || youDeathChoice === "cannon")
      ? youDeathChoice
      : null;
  const youRoundDeath: "drown" | "plank" | "cannon" | null =
    !krakenSide &&
    !boxingSide &&
    !chinjaoSide &&
    !colBossSide &&
    !s2Side &&
    showReveal &&
    loser === "you" &&
    (phase !== "finished" || finishedOutcome === "loss") &&
    (oppDeathChoice === "drown" || oppDeathChoice === "plank" || oppDeathChoice === "cannon")
      ? oppDeathChoice
      : null;
  const drownSide: "left" | "right" | null = oppRoundDeath === "drown" ? "right" : youRoundDeath === "drown" ? "left" : null;
  const plankSide: "left" | "right" | null = oppRoundDeath === "plank" ? "right" : youRoundDeath === "plank" ? "left" : null;
  const cannonSide: "left" | "right" | null = oppRoundDeath === "cannon" ? "right" : youRoundDeath === "cannon" ? "left" : null;
  const hasCustomEndDeath = Boolean(oppRoundDeath || youRoundDeath);
  const hasCustomFinisher = Boolean(krakenSide || boxingSide || chinjaoSide || colBossSide || s2Side || hasCustomEndDeath);

  const oldRankIdx = match.result ? rankIndexFor(match.result.you.oldPoints) : 0;
  const newRankIdx = match.result ? rankIndexFor(match.result.you.newPoints) : 0;
  const promoted = Boolean(match.status === "finished" && match.result && match.mode !== "friendly" && newRankIdx > oldRankIdx);
  useEffect(() => {
    if (!finishedOutcome || finishedSoundRef.current === match.id) return;
    finishedSoundRef.current = match.id;
    if (finishedOutcome !== "win" && finishedOutcome !== "loss") return;
    const reduced = typeof window !== "undefined" && Boolean(window.matchMedia?.("(prefers-reduced-motion: reduce)").matches);
    const s2Delay = reduced
      ? 350
      : s2Finisher === BEAST_LUFFY_FINISHER
        ? 10200
        : s2Finisher === NIKA_FINISHER
          ? 9900
          : 9700;
    const delay = s2Side ? s2Delay : krakenSide ? 3800 : boxingSide || chinjaoSide || colBossSide ? 4450 : hasCustomEndDeath ? 2650 : 900;
    outcomeSoundTimer.current = setTimeout(() => {
      outcomeSoundTimer.current = null;
      if (finishedOutcome === "win") playVictory(); else playDefeat();
    }, delay);
  }, [finishedOutcome, s2Side, s2Finisher, krakenSide, boxingSide, chinjaoSide, colBossSide, hasCustomEndDeath, match.id]);

  // Rank-up ceremony: launches automatically right after a live match promotes you to a higher tier.
  useEffect(() => {
    if (!promoted || rankUpShownRef.current === match.id) return;
    const seenKey = `luffillion:rankup:${match.id}`;
    let alreadySeen = false;
    try { alreadySeen = sessionStorage.getItem(seenKey) === "1"; } catch { /* ignore */ }
    if (!wasActiveRef.current || alreadySeen) return;
    rankUpShownRef.current = match.id;
    try { sessionStorage.setItem(seenKey, "1"); } catch { /* ignore */ }
    const reduced = typeof window !== "undefined" && Boolean(window.matchMedia?.("(prefers-reduced-motion: reduce)").matches);
    const s2RankDelay = reduced
      ? 900
      : s2Finisher === BEAST_LUFFY_FINISHER
        ? 11100
        : s2Finisher === NIKA_FINISHER
          ? 10800
          : 10600;
    const delay = s2Side ? s2RankDelay : krakenSide ? 5600 : boxingSide || chinjaoSide || colBossSide ? 5200 : hasCustomEndDeath ? 3300 : 1550;
    rankUpTimer.current = setTimeout(() => {
      rankUpTimer.current = null;
      setRankUpRun((n) => n + 1);
      setRankUpOpen(true);
      playRankUp(newRankIdx);
    }, delay);
  }, [promoted, s2Side, s2Finisher, krakenSide, boxingSide, chinjaoSide, colBossSide, hasCustomEndDeath, match.id, newRankIdx]);

  function replayRankUp() {
    setRankUpRun((n) => n + 1);
    setRankUpOpen(true);
    playRankUp(newRankIdx);
  }

  const beamFrom =
    !hasCustomFinisher && revealIsShowdown && loser === "opponent"
      ? "left"
      : !hasCustomFinisher && revealIsShowdown && loser === "you"
        ? "right"
        : null;
  const beamPick = beamFrom === "left" ? reveal?.yourPick : beamFrom === "right" ? reveal?.opponentPick : null;

  function poseFor(who: "you" | "opponent"): Pose {
    const other = who === "you" ? "opponent" : "you";
    const side = who === "you" ? "left" : "right";
    const otherSide = side === "left" ? "right" : "left";
    const customRoundDeath = who === "you" ? youRoundDeath : oppRoundDeath;
    if (result) {
      if (result.outcome === "draw") return "idle";
      const won = (result.outcome === "win") === (who === "you");
      if (result.reason === "forfeit") return won ? "winner" : "idle";
      if (won) {
        if (boxingSide === otherSide) return "boxing-attacker";
        if (chinjaoSide === otherSide) return "chinjao-attacker";
        if (colBossSide === otherSide) return "colboss-attacker";
        if (emetSide === otherSide) return "emet-attacker";
        if (beastSide === otherSide) return "beast-attacker";
        if (nikaSide === otherSide) return "nika-attacker";
        if (plankSide === otherSide) return "plank-enforcer";
        return "winner";
      }
      if (krakenSide === side) return "devoured";
      if (boxingSide === side) return "colosseum-boxing";
      if (chinjaoSide === side) return "chinjao-drill-victim";
      if (colBossSide === side) return "colboss-victim";
      if (emetSide === side) return "emet-victim";
      if (beastSide === side) return "beast-victim";
      if (nikaSide === side) return "nika-victim";
      if (customRoundDeath) return customRoundDeath;
      return "ko";
    }
    if (phase === "intro") return "enter";
    if (announcingShowdown) return "idle";
    if (phase === "reveal" && showReveal) {
      if (customRoundDeath) return customRoundDeath;
      if (loser === who || loser === "both") return "hit";
      if (loser === other) return plankSide === otherSide ? "plank-enforcer" : "attack";
      return "clash";
    }
    if (phase === "answering") {
      const locked = who === "you" ? Boolean(round?.yourPick) : Boolean(round?.opponentLocked);
      return locked ? "charged" : "idle";
    }
    return "idle";
  }
  const youPose = poseFor("you");
  const oppPose = poseFor("opponent");
  const yourTierColor = round?.yourPick ? RANKED_TIER_COLORS[round.yourPick.tier] : undefined;

  let callout: { text: string; kind: string } | null = null;
  if (result) {
    callout = krakenSide || boxingSide || chinjaoSide || colBossSide || s2Side
      ? null
      : cannonSide
        ? { text: "FIRE IN THE HOLE!", kind: "cannon" }
        : result.reason === "knockout"
          ? { text: "K.O.!", kind: "ko" }
          : result.reason === "forfeit"
            ? { text: "FORFEIT", kind: "time" }
            : { text: "TIME!", kind: "time" };
  } else if (phase === "intro") {
    callout = prepSec >= 3 ? null : prepSec === 2 ? { text: "ROUND 1", kind: "round" } : { text: "FIGHT!", kind: "fight" };
  } else if (phase === "reveal" && showReveal && round) {
    if (announcingShowdown) callout = null;
    else if (prepSec <= 1) callout = { text: `ROUND ${round.roundNumber}`, kind: "round" };
    else if (loser === "both") callout = { text: "DOUBLE HIT!", kind: "ouch" };
    else if (cannonSide) callout = { text: "FIRE IN THE HOLE!", kind: "cannon" };
    else if (revealIsShowdown) {
      const initiative = reveal?.decidedBy === "speed";
      callout = loser === "opponent"
        ? { text: initiative ? "FIRST STRIKE!" : "SHOWDOWN WON!", kind: "hit" }
        : loser === "you"
          ? { text: initiative ? "TOO SLOW!" : "SHOWDOWN LOST!", kind: "ouch" }
          : { text: "STANDOFF!", kind: "clash" };
    } else {
      callout = loser === "opponent" ? { text: "DIRECT HIT!", kind: "hit" } : loser === "you" ? { text: "OUCH!", kind: "ouch" } : { text: "CLASH!", kind: "clash" };
    }
  }

  const timerText = phase === "answering" ? String(remainingSec) : phase === "finished" ? "END" : String(prepSec);
  const finishedTitle = result ? (result.outcome === "win" ? "VICTORY!" : result.outcome === "loss" ? "DEFEAT" : "DRAW!") : "";
  return (
    <main className={`ranked-shell rk-battle ${match.mode === "friendly" ? "is-friendly" : ""}`}>
      <header className="rk-topbar">
        <div className="flex items-center gap-3">
          {match.status === "active" ? (
            <button type="button" onClick={onForfeit} disabled={busy} className="rk-btn-muted h-8 px-3 text-sm text-rose-200">
              <Flag size={14} className="mr-1 inline" /> Forfeit
            </button>
          ) : (
            <button type="button" onClick={onDone} className="rk-link">
              ← Back to Ranked Lobby
            </button>
          )}
        </div>
        <div className="rk-brand">
          <Swords size={20} />
          <span>
            {match.mode === "friendly" ? "FRIENDLY BATTLE" : match.mode === "bot" ? "BOT BATTLE" : "RANKED DUEL"} <small>{round ? `ROUND ${round.roundNumber}` : "FINISHED"}</small>
          </span>
        </div>
        <button type="button" onClick={onMute} aria-label={muted ? "Unmute sound effects" : "Mute sound effects"} className="rk-icon-btn">
          {muted ? <VolumeX size={17} /> : <Volume2 size={17} />}
        </button>
      </header>

      <div className="rk-battle-page">
        {/* ---------- HUD ---------- */}
        <section className="rk-hud" aria-label="Battle status">
          <HudSide player={match.you} side="left" breakingKey={youHurt ? revealKey : null} />
          <div className={`rk-medallion ${danger ? "is-danger" : ""} ${phase === "answering" ? "is-live" : ""} ${showdownLive ? "is-showdown" : ""}`} aria-live="off">
            <small>{showdownLive ? (overtime ? "OVERTIME" : "SHOWDOWN") : round ? `RND ${round.roundNumber}` : "MATCH"}</small>
            <strong>{timerText}</strong>
          </div>
          <HudSide player={match.opponent} side="right" breakingKey={oppHurt ? revealKey : null} />
        </section>
        <div className="rk-track" aria-label="Round results">
          {Array.from({ length: Math.max(match.history.length + (round ? 1 : 0), 1) }, (_, i) => {
            const h = match.history.find((x) => x.roundNumber === i + 1);
            const cls = h
              ? h.loser === "opponent" ? "is-won" : h.loser === "you" ? "is-lost" : h.loser === "both" ? "is-double" : "is-tie"
              : round?.roundNumber === i + 1 ? "is-current" : "";
            const sd = h ? h.showdown : round?.roundNumber === i + 1 && round.showdown;
            return <span key={i} className={`rk-pip ${cls} ${sd ? "is-sd" : ""} ${i >= RANKED_MAX_ROUNDS ? "is-ot" : ""}`} title={h ? `Round ${i + 1}${h.showdown ? " · Showdown" : ""}` : undefined} />;
          })}
        </div>
        {match.status === "active" && (
          <ShowdownMeter filled={match.showdownMeter} live={showdownLive} suddenDeath={showdownLive && Boolean(reveal?.showdown) && reveal?.loser === null} overtime={overtime} />
        )}

        {/* ---------- Stage ---------- */}
        <section
          className={`rk-stage ${colosseum ? "is-colosseum" : ""} ${danger ? "is-danger" : ""} ${result ? "is-over" : ""} ${stormy ? "is-showdown" : ""} ${hasCustomFinisher ? "has-custom-finisher" : ""} ${boxingSide ? `has-boxing-finisher is-boxing-arena is-boxing-${boxingSide}` : ""} ${chinjaoSide ? `has-chinjao-finisher is-chinjao-arena is-chinjao-${chinjaoSide}` : ""} ${colBossSide ? `has-colboss-finisher is-colboss-arena is-colboss-${colBossSide}` : ""} ${emetSide ? `has-s2-finisher has-emet-finisher is-emet-arena is-emet-${emetSide}` : ""} ${beastSide ? `has-s2-finisher has-beast-finisher is-beast-arena is-beast-${beastSide}` : ""} ${nikaSide ? `has-s2-finisher has-nika-finisher is-nika-arena is-nika-${nikaSide}` : ""} ${krakenSide ? `is-kraken-storm is-kraken-${krakenSide}` : ""}`}
          aria-hidden="true"
        >
          <div
            key={revealKey && loser ? `shake:${revealKey}` : "still"}
            className={`rk-stage-inner ${
              krakenSide
                ? "is-kraken-quake"
                : boxingSide
                  ? `is-boxing-impact is-boxing-target-${boxingSide}`
                : chinjaoSide
                  ? `is-chinjao-impact is-chinjao-target-${chinjaoSide}`
                : colBossSide
                  ? `is-colboss-impact is-colboss-target-${colBossSide}`
                : emetSide
                  ? `is-emet-impact is-emet-target-${emetSide}`
                : beastSide
                  ? `is-beast-impact is-beast-target-${beastSide}`
                : nikaSide
                  ? `is-nika-impact is-nika-target-${nikaSide}`
                : cannonSide
                  ? "is-cannon-blast"
                  : revealKey && loser
                    ? finalBlow && result
                      ? "is-quake"
                      : "is-shake"
                    : ""
            }`}
          >
            <div className="rk-sky" />
            <div className="rk-sun" />
            <div className="rk-cloud c1" /><div className="rk-cloud c2" /><div className="rk-cloud c3" />
            {colosseum && <ColosseumScene variant="battle" />}
            <div className="rk-sea" />
            {/* Ocean background layer (z-index 1, strictly BEHIND .rk-deck so Kraken breaches out of .rk-sea!) */}
            {krakenSide && <KrakenBackFx key={`kraken-b:${match.id}`} side={krakenSide} />}
            <div className="rk-deck" />

            {stormy && <><div className="rk-bolt b1" /><div className="rk-bolt b2" /><div className="rk-flash" /></>}
            {/* Back layers (z-index 2, behind the fighters) */}
            {boxingSide && <BoxingArenaBack key={`boxing-b:${match.id}`} />}
            {chinjaoSide && <ChinjaoDrillStageBack key={`chinjao-b:${match.id}`} side={chinjaoSide} />}
            {colBossSide && colBossFinisher && <ColosseumBossStageBack key={`colboss-b:${match.id}`} finisher={colBossFinisher} side={colBossSide} />}
            {emetSide && <EmetHakiKnotStageBack key={`emet-b:${match.id}`} side={emetSide} />}
            {beastSide && <BeastStormStageBack key={`beast-b:${match.id}`} side={beastSide} />}
            {nikaSide && <NikaBonfireStageBack key={`nika-b:${match.id}`} side={nikaSide} />}
            {plankSide && <PlankBoardFx key={`plank-b:${revealKey ?? "end"}`} side={plankSide} />}
            {cannonSide && <CannonBackFx key={`cannon-b:${revealKey ?? "end"}`} side={cannonSide} />}
            {phase === "reveal" && loser === null && !announcingShowdown && <div key={`clash:${revealKey}`} className="rk-clash-spark" />}
            {beamFrom && (phase === "reveal" || phase === "finished") && (
              <div key={`beam:${revealKey}`} className={`rk-beam from-${beamFrom}`} style={{ "--beam": beamPick ? RANKED_TIER_COLORS[beamPick.tier] : "#fbbf24" } as CSSProperties} />
            )}
            <Fighter
              player={match.you}
              side="left"
              pose={youPose}
              poseKey={`${youPose}:${revealKey ?? round?.roundNumber ?? "end"}`}
              aura={yourTierColor}
              shout={fx && ((phase === "answering" && fx.round === round?.roundNumber) || ((phase === "reveal" || phase === "finished") && fx.round === reveal?.roundNumber)) ? { text: `${TIER_SHOUT[fx.tier]} +${RANKED_TIER_BONUS_SECONDS[fx.tier]}s`, color: RANKED_TIER_COLORS[fx.tier], key: String(fx.id) } : null}
              damage={youHurt && phase === "reveal" ? revealKey : null}
              burning={showdownLive && !round?.yourPick}
              deathFx={youRoundDeath}
              krakenPrey={krakenSide === "left"}
              boxingPrey={boxingSide === "left"}
              chinjaoPrey={chinjaoSide === "left"}
              colBossPrey={colBossSide === "left"}
              colBossFinisher={colBossSide === "right" ? colBossFinisher : null}
              s2Prey={s2Side === "left" ? s2Finisher : null}
              season2Finisher={s2Side === "right" ? s2Finisher : null}
              matchWinner={Boolean(result && result.outcome === "win")}
            />
            <Fighter
              player={match.opponent}
              side="right"
              pose={oppPose}
              poseKey={`${oppPose}:${revealKey ?? round?.roundNumber ?? "end"}`}
              bubble={phase === "answering" ? (round?.opponentLocked ? "locked" : "thinking") : null}
              damage={oppHurt && phase === "reveal" ? revealKey : null}
              aura={showdownLive ? "#f43f5e" : undefined}
              burning={showdownLive}
              deathFx={oppRoundDeath}
              krakenPrey={krakenSide === "right"}
              boxingPrey={boxingSide === "right"}
              chinjaoPrey={chinjaoSide === "right"}
              colBossPrey={colBossSide === "right"}
              colBossFinisher={colBossSide === "left" ? colBossFinisher : null}
              s2Prey={s2Side === "right" ? s2Finisher : null}
              season2Finisher={s2Side === "left" ? s2Finisher : null}
              matchWinner={Boolean(result && result.outcome === "loss")}
            />
            {boxingSide && <BoxingArenaFront key={`boxing-f:${match.id}`} />}
            {boxingSide && <BoxingImpactFx key={`boxing:${revealKey ?? "end"}`} side={boxingSide} />}
            {chinjaoSide && <ChinjaoDrillImpactFx key={`chinjao-f:${revealKey ?? "end"}`} side={chinjaoSide} />}
            {colBossSide && colBossFinisher && <ColosseumBossImpactFx key={`colboss-f:${revealKey ?? "end"}`} finisher={colBossFinisher} side={colBossSide} />}
            {emetSide && <EmetHakiKnotImpactFx key={`emet-f:${revealKey ?? "end"}`} side={emetSide} />}
            {beastSide && <BeastStormImpactFx key={`beast-f:${revealKey ?? "end"}`} side={beastSide} />}
            {nikaSide && <NikaBonfireImpactFx key={`nika-f:${revealKey ?? "end"}`} side={nikaSide} />}
            {/* Sea & foreground finisher layers */}
            {drownSide && <DrownSeaFx key={`drown-s:${revealKey ?? "end"}`} side={drownSide} />}
            {plankSide && <PlankSeaSplashFx key={`plank-s:${revealKey ?? "end"}`} side={plankSide} />}
            {cannonSide && <CannonFrontFx key={`cannon-f:${revealKey ?? "end"}`} side={cannonSide} />}
            {krakenSide && <KrakenDevourFx key={`kraken:${match.id}`} side={krakenSide} />}
            {phase === "intro" && prepSec >= 3 && (
              <div className="rk-vs-splash">
                <div className="rk-vs-plate is-left"><RankedUsername username={match.you.username} cosmetics={match.you.cosmetics} inGame /><small className={titleClass(match.you.title)}>{match.you.title}</small></div>
                <div className="rk-vs-big">VS</div>
                <div className="rk-vs-plate is-right"><RankedUsername username={match.opponent.username} cosmetics={match.opponent.cosmetics} inGame /><small className={titleClass(match.opponent.title)}>{match.opponent.title}</small></div>
              </div>
            )}
            {announcingShowdown && round && (
              <div key={`sd:${round.roundNumber}`} className="rk-showdown-splash">
                <div className="rk-showdown-title">
                  {round.roundNumber === RANKED_MAX_ROUNDS + 1 ? "OVERTIME" : showdownTie ? "SUDDEN DEATH" : overtime ? "OVERTIME" : "SHOWDOWN"}
                </div>
                <div className="rk-showdown-sub">{overtime ? "Every round is a Showdown" : "Less niche pull loses a life"}</div>
                <div className="rk-showdown-sub rk-showdown-sub2">Same rarity? First to answer wins</div>
              </div>
            )}
            {callout && <div key={`${callout.text}:${revealKey ?? ""}`} className={`rk-callout is-${callout.kind}`}>{callout.text}</div>}
            {result && <div className={`rk-result-banner is-${result.outcome}`}><span>{finishedTitle}</span></div>}
          </div>
        </section>

        {error && (
          <p role="alert" className="rk-error mx-auto max-w-2xl">
            {error}
          </p>
        )}

        {/* ---------- Panel under the stage ---------- */}
        <section className="rk-arena px-box px-scan">
          {result ? (
            <div className="text-center">
              <p className="rk-eyebrow">
                {match.mode === "friendly"
                  ? "FRIENDLY BATTLE · NO RANK POINTS"
                  : match.mode === "bot"
                  ? "BOT BATTLE · HALF RP"
                  : result.reason === "forfeit"
                    ? "MATCH FORFEITED"
                    : result.reason === "knockout"
                      ? "KNOCKOUT"
                      : "FINAL DECISION"}
              </p>
              <h1 className={`rk-final-title is-${result.outcome}`}>{finishedTitle}</h1>

              {promoted && (
                <div
                  className="rk-rankup-inline mx-auto mt-4 max-w-md"
                  style={{ "--new-tier": rankTierFor(result.you.newPoints).color } as CSSProperties}
                >
                  <div className="flex items-center gap-2.5 text-left">
                    <RankShield points={result.you.oldPoints} size={30} />
                    <span className="font-pixel-display text-lg text-amber-200">▸</span>
                    <RankShield points={result.you.newPoints} size={38} />
                    <div className="ml-1 min-w-0">
                      <p className="rk-eyebrow">PROMOTED · RANK UP!</p>
                      <p className="font-pixel-display text-xl text-white">
                        <span style={{ color: rankTierFor(result.you.oldPoints).color }}>{rankTierFor(result.you.oldPoints).name}</span>
                        {" ▸ "}
                        <span style={{ color: rankTierFor(result.you.newPoints).color }}>{rankTierFor(result.you.newPoints).name}</span>
                      </p>
                    </div>
                  </div>
                  <button type="button" onClick={replayRankUp} className="rk-btn-gold shrink-0 px-3 py-1.5 text-sm">
                    REPLAY ▸
                  </button>
                </div>
              )}

              {match.mode !== "friendly" && result.you.colosseumWin && (
                <div className="rk-colosseum-win-crest mx-auto mt-4 max-w-md" role="status">
                  <span className="rk-colosseum-win-gleam" aria-hidden="true" />
                  <ColosseumChampionMedallion size={40} className="shrink-0" />
                  <div className="min-w-0 flex-1 text-left">
                    <p className="rk-colosseum-win-eyebrow">⚔ DRESSROSA 24H TOURNAMENT ⚔</p>
                    <p className="rk-colosseum-win-title">+1 COLOSSEUM WIN</p>
                    <p className="rk-colosseum-win-sub">Counted toward Top 25 Colosseum prize standings</p>
                  </div>
                  <span className="rk-colosseum-win-pill">+1 WIN</span>
                </div>
              )}

              {match.mode !== "friendly" && (
                <div className="mx-auto mt-4 max-w-md border border-white/15 bg-white/[.04] p-4">
                  <p className="text-sm tracking-[0.25em] text-slate-400">{match.mode === "bot" ? "RANKED POINTS · HALF (BOT)" : "RANKED POINTS"}</p>
                  <p className={`rk-rp-delta font-pixel-display text-4xl font-bold ${result.you.delta > 0 ? "text-emerald-300" : result.you.delta < 0 ? "text-rose-300" : "text-slate-200"}`}>
                    {result.you.delta >= 0 ? `+${result.you.delta}` : result.you.delta} RP
                  </p>
                  <p className="mt-1 text-base text-slate-300">
                    {result.you.oldPoints} RP → <strong className="font-normal text-white">{result.you.newPoints} RP</strong> (
                    <span style={{ color: rankTierFor(result.you.newPoints).color }}>{rankTierFor(result.you.newPoints).name}</span>)
                  </p>
                  <div className="mt-2 flex flex-wrap justify-center gap-3 text-sm text-slate-400">
                    <span>Base: {result.you.baseDelta >= 0 ? `+${result.you.baseDelta}` : result.you.baseDelta}</span>
                    {result.you.streakBonus > 0 && (
                      <span className="inline-flex items-center gap-1 text-amber-300"><StreakFlame streak={result.you.newStreak} size={22} /> {result.you.newStreak}-Win Streak: +{result.you.streakBonus}</span>
                    )}
                    {(result.you.topRankBonus ?? 0) > 0 && (
                      <span className="text-amber-300">Beat the #1 captain: ×2 (+{result.you.topRankBonus})</span>
                    )}
                    {(result.you.rpBoostBonus ?? 0) > 0 && <span className="text-cyan-300">2× RP boost: +{result.you.rpBoostBonus}</span>}
                    {result.outcome === "loss" && (result.you.rankProtected || (result.you.newPoints === 0 && result.you.oldPoints === 0)) && (
                      <span className="text-cyan-200">{rankTierFor(result.you.newPoints).name} rank protected ({rankTierFor(result.you.newPoints).min} RP floor)</span>
                    )}
                    {result.outcome === "loss" && result.you.streakProtected && (
                      <span className="inline-flex items-center gap-1 border border-amber-300/40 bg-amber-400/10 px-2 py-0.5 font-pixel-display text-amber-200">
                        STREAK PROTECTED · {result.you.newStreak}-WIN STREAK SAVED
                      </span>
                    )}
                  </div>
                  {(result.you.bountyGain ?? 0) > 0 && (
                    <p className="rk-bounty-gain mt-3 border-t border-white/10 pt-2 text-lg text-amber-200">
                      BOUNTY <strong className="font-normal tabular-nums text-amber-100">+฿{result.you.bountyGain!.toLocaleString()}</strong>
                      <span className="block text-sm text-slate-400">
                        {result.you.bountyGain! >= BOUNTY_UPSET_TWO ? "Giant upset: beat a captain 2+ ranks above you" : result.you.bountyGain! >= BOUNTY_UPSET_ONE ? "Upset: beat a captain a rank above you" : "Ranked win"}
                        {result.you.bountyGain! % BOUNTY_PER_WIN === BOUNTY_FLAWLESS_BONUS ? ` · +฿${BOUNTY_FLAWLESS_BONUS.toLocaleString()} for keeping every life` : ""}
                      </span>
                    </p>
                  )}
                </div>
              )}

              {match.mode !== "friendly" && result.rewards.length > 0 && (
                <div className="rk-reward-list mx-auto mt-3 max-w-md">
                  {result.rewards.map((id) => {
                    const berry = RANKED_BERRY_ACHIEVEMENTS.find((a) => a.id === id);
                    if (berry) return (
                      <div key={id} className="rk-reward" style={{ "--rk-reward": "#fcd34d" } as CSSProperties}>
                        <span className="grid h-12 w-12 shrink-0 place-items-center"><BerryMark size={34} /></span>
                        <div className="min-w-0 flex-1 text-left">
                          <p className="rk-eyebrow">ACHIEVEMENT UNLOCKED · {berry.title.toUpperCase()}</p>
                          <p className="text-base text-white">Reward: <span className="text-amber-200">฿{berry.berries.toLocaleString()} berries</span> ready to claim.</p>
                          <p className="text-sm text-slate-400">Claim it from the Ranked menu › Achievements.</p>
                        </div>
                      </div>
                    );
                    const def = RANKED_ACHIEVEMENTS.find((a) => a.id === id);
                    if (!def) return null;
                    return (
                      <div key={id} className="rk-reward" style={{ "--rk-reward": TREASURE_RARITY_COLORS[def.chest] } as CSSProperties}>
                        <PixelChest chest={def.chest} size={48} className="shrink-0" />
                        <div className="min-w-0 flex-1 text-left">
                          <p className="rk-eyebrow">{def.tier === "bronze" ? "WELCOME GIFT" : "RANK REACHED"} · {def.title.toUpperCase()}</p>
                          <p className="text-base text-white">
                            <span style={{ color: TREASURE_RARITY_COLORS[def.chest] }} className="capitalize">{def.chest} Chest</span> added to your unopened chests.
                          </p>
                          <p className="text-sm text-slate-400">Open it from the Ranked menu › Shop or Achievements.</p>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}

              {(result.xpEarned ?? 0) > 0 && (
                <p className="mt-4 inline-block rounded-full border border-amber-300/60 bg-amber-950/50 px-4 py-1.5 text-lg text-amber-200">
                  <Anchor size={12} className="inline-block align-[-2px]" aria-hidden /> CAPTAIN XP <strong className="text-amber-100">+{result.xpEarned}</strong>
                </p>
              )}

              <div className="mt-5 flex flex-wrap justify-center gap-3">
                <button type="button" onClick={onPlayAgain} className="rk-btn-gold h-11 px-6">FIND NEW MATCH ▸</button>
                <button type="button" onClick={onDone} className="rk-btn-muted h-11 px-5">BACK TO LOBBY</button>
              </div>

              {match.history.length > 0 && (
                <div className="mt-6 border-t border-white/10 pt-4 text-left">
                  <p className="rk-eyebrow mb-2">ROUND BREAKDOWN</p>
                  <div className="max-h-60 space-y-2 overflow-y-auto pr-1">
                    {match.history.map((h) => (
                      <div key={h.roundNumber} className={`rk-history-row ${h.loser === "opponent" ? "is-won" : h.loser === "you" || h.loser === "both" ? "is-lost" : ""} ${h.showdown ? "is-sd" : ""}`}>
                        <p className="text-slate-400">
                          {h.showdown && <span className="rk-sd-tag">⚡ SHOWDOWN</span>}R{h.roundNumber} · {h.prompt}
                        </p>
                        <div className="mt-1 flex flex-wrap justify-between gap-2 text-base">
                          <span>
                            You:{" "}
                            {h.yourPick ? (
                              <span className={TIER_CONFIG[h.yourPick.tier].text}>{h.yourPick.answer} (+{RANKED_TIER_BONUS_SECONDS[h.yourPick.tier]}s){h.decidedBy === "speed" && <span className="text-slate-400"> · {answerSeconds(h.yourPick, h.startedAt)}s</span>}</span>
                            ) : (
                              <span className="text-rose-300">No answer</span>
                            )}
                          </span>
                          <span>
                            <RankedUsername username={match.opponent.username} plain />:{" "}
                            {h.opponentPick ? (
                              <span className={TIER_CONFIG[h.opponentPick.tier].text}>{h.opponentPick.answer} (+{RANKED_TIER_BONUS_SECONDS[h.opponentPick.tier]}s){h.decidedBy === "speed" && <span className="text-slate-400"> · {answerSeconds(h.opponentPick, h.startedAt)}s</span>}</span>
                            ) : (
                              <span className="text-rose-300">No answer</span>
                            )}
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          ) : phase === "intro" ? (
            <div className="py-2 text-center">
              <p className="rk-eyebrow">{match.mode === "bot" ? "PLAYER VS BOT · HALF RP" : `PLAYER VS PLAYER · ${match.mode === "friendly" ? "FRIENDLY" : "RANKED"}`}</p>
              <p className="mt-2 font-pixel-display text-2xl text-white">Get ready to battle!</p>
              <p className="mt-2 text-base text-slate-300">
                {RANKED_SECONDS} seconds per question. Rarer answers add bonus time to your next round. Only a missed question costs a life.
              </p>
              <p className="rk-intro-sd">
                ⚡ Both answer {RANKED_SHOWDOWN_STREAK} in a row → <strong>SHOWDOWN</strong>: the less niche pull loses a life. Same rarity? The faster answer wins.
                {" "}Last captain standing wins. After round {RANKED_MAX_ROUNDS}, it&apos;s <strong>OVERTIME</strong>: every round is a Showdown.
              </p>
              {match.mode === "bot" && (
                <p className="mt-2 text-sm text-amber-200/90">
                  🤖 Bots get <strong>increasingly more difficult</strong> according to your win streak.
                </p>
              )}
            </div>
          ) : phase === "reveal" && reveal ? (
            <div className="text-center">
              <p className="rk-eyebrow">{reveal.showdown ? "⚡ SHOWDOWN" : `ROUND ${reveal.roundNumber}`} RESULT</p>
              <h2 className={`rk-reveal-title ${loser === "opponent" ? "is-good" : loser === "you" || loser === "both" ? "is-bad" : ""}`}>
                {loser === "both"
                  ? "Nobody answered. Double hit!"
                  : reveal.showdown
                    ? loser === "opponent"
                      ? !reveal.opponentPick ? <><RankedUsername username={match.opponent.username} plain /> froze in the Showdown!</>
                        : reveal.decidedBy === "speed" ? "Showdown won! Same rarity, but you answered first." : "Showdown won! Your pull was rarer."
                      : loser === "you"
                        ? !reveal.yourPick ? "You froze in the Showdown!"
                          : reveal.decidedBy === "speed" ? <>Showdown lost! Same rarity, but <RankedUsername username={match.opponent.username} plain /> answered first.</>
                          : <>Showdown lost! <RankedUsername username={match.opponent.username} plain />&apos;s pull was rarer.</>
                        : "Standoff! Same rarity, same instant."
                    : loser === "opponent"
                      ? <><RankedUsername username={match.opponent.username} plain /> didn&apos;t answer. Takes a hit!</>
                      : loser === "you"
                        ? "No answer. You took a hit!"
                        : "Both landed! No life lost."}
              </h2>
              <div key={revealKey} className="rk-pulls">
                <PullCard who="YOUR ATTACK" pick={reveal.yourPick} side="left" won={loser === "opponent" ? true : loser === "you" ? false : null} />
                <span className="rk-pulls-vs">VS</span>
                <PullCard who={<><RankedUsername username={match.opponent.username.toUpperCase()} plain />&apos;S ATTACK</>} pick={reveal.opponentPick} side="right" won={loser === "you" ? true : loser === "opponent" ? false : null} />
              </div>
              {reveal.decidedBy === "speed" && reveal.yourPick && reveal.opponentPick && (
                <p className="rk-initiative">
                  ⚡ INITIATIVE · You {answerSeconds(reveal.yourPick, reveal.startedAt)}s vs {answerSeconds(reveal.opponentPick, reveal.startedAt)}s
                </p>
              )}
              {round?.showdown ? (
                <p className="rk-sd-next">⚡ {showdownTie ? "SUDDEN DEATH SHOWDOWN" : overtime ? "OVERTIME SHOWDOWN" : "SHOWDOWN"} NEXT · LESS NICHE PULL LOSES A LIFE · SAME RARITY: FASTEST WINS ⚡</p>
              ) : !loser && !reveal.showdown ? (
                <p className="mt-3 text-base text-amber-200">Showdown meter {match.showdownMeter}/{RANKED_SHOWDOWN_STREAK}</p>
              ) : null}
              <p className="mt-2 text-base text-cyan-200">Next round in {prepSec}…</p>
            </div>
          ) : round ? (
            <div className={round.showdown ? "rk-sd-panel" : undefined}>
              {round.showdown && <p className="rk-sd-rule">⚡ {overtime ? "OVERTIME" : "SHOWDOWN"} · Rarest pull wins. Less niche pull loses a life. Same rarity: first to answer wins.</p>}
              <div className="flex items-center justify-between gap-4">
                <span className="rk-eyebrow">ROUND {round.roundNumber} · {RANKED_SECONDS}{round.bonusSeconds ? ` + ${round.bonusSeconds}` : ""}S {round.showdown ? "SHOWDOWN" : "BLITZ"}</span>
                {round.opponentLocked && !round.yourPick && <span className="rk-pressure">⚡ OPPONENT LOCKED IN</span>}
              </div>
              <BattleFuseBar endsAt={round.endsAt} durationMs={roundDurationMs} serverOffset={serverOffset} danger={danger} />
              <h1 key={round.roundNumber} className="rk-prompt">{round.prompt}</h1>
              <p className="mt-1 text-base text-slate-400">{round.hint}</p>

              {round.yourPick ? (
                <div className="rk-locked" style={{ "--pull": RANKED_TIER_COLORS[round.yourPick.tier] } as CSSProperties}>
                  <p className="text-sm tracking-widest text-emerald-300">LOCKED IN! POWERING UP…</p>
                  <p className="mt-1 text-2xl text-white">
                    {round.yourPick.answer}{" "}
                    <span className={TIER_CONFIG[round.yourPick.tier].text}>(+{RANKED_TIER_BONUS_SECONDS[round.yourPick.tier]}s next round)</span>
                  </p>
                  <p className="mt-1 text-base text-slate-300">
                    {round.opponentLocked ? "Both locked. Here it comes…" : <>Waiting for <RankedUsername username={match.opponent.username} plain />…</>}
                  </p>
                </div>
              ) : (
                <BattleAnswerBox
                  matchId={match.id}
                  roundNumber={round.roundNumber}
                  phase={phase}
                  expired={remainingMs <= 0}
                  yourPick={Boolean(round.yourPick)}
                  busy={busy}
                  tokens={hintBalance ?? match.you.hintTokens ?? 0}
                  feedback={feedback}
                  onConsumed={setHintBalance}
                  onGuess={handleGuess}
                />
              )}
            </div>
          ) : null}
        </section>
      </div>

      {promoted && result && rankUpOpen && (() => {
        const oldT = rankTierFor(result.you.oldPoints);
        const newT = rankTierFor(result.you.newPoints);
        const isImmortal = newT.id === "immortal";
        const isLegend = !isImmortal && newT.min >= 5000;
        const rankChest = result.rewards
          .map((id) => RANKED_ACHIEVEMENTS.find((a) => a.id === id))
          .find((a) => a && a.tier !== "bronze");
        return (
          <div
            key={rankUpRun}
            className={`rk-rankup-backdrop ${isImmortal ? "is-immortal" : isLegend ? "is-legend" : ""}`}
            style={{ "--old-tier": oldT.color, "--new-tier": newT.color } as CSSProperties}
            role="dialog"
            aria-modal="true"
            aria-labelledby="rk-rankup-title"
            onKeyDown={(e) => { if (e.key === "Escape") { playClick(); setRankUpOpen(false); } }}
            onMouseDown={(e) => { if (e.target === e.currentTarget) { playClick(); setRankUpOpen(false); } }}
          >
            <div className="rk-rankup-rays" aria-hidden="true" />
            <div className="rk-rankup-flash" aria-hidden="true" />
            <div className="rk-rankup-card px-scan">
              <button
                type="button"
                aria-label="Close rank up celebration"
                onClick={() => { playClick(); setRankUpOpen(false); }}
                className="rk-icon-btn absolute right-3 top-3"
              >
                <X size={17} />
              </button>
              <p className="rk-rankup-eyebrow">{isImmortal ? "♛ IMMORTAL ASCENSION ♛" : isLegend ? "✦ LEGEND ASCENSION ✦" : "⚡ GRAND LINE PROMOTION ⚡"}</p>
              <h2 id="rk-rankup-title" className="rk-rankup-headline">{isImmortal ? "IMMORTAL!" : isLegend ? "LEGEND!" : "RANK UP!"}</h2>

              <div className="rk-rankup-stage" aria-hidden="true">
                <div className="rk-rankup-halo" />
                <div className="rk-rankup-ring" />
                {SPARK_VECTORS.map(([dx, dy], i) => (
                  <span
                    key={i}
                    className="rk-rankup-spark"
                    style={{ "--dx": `${dx}px`, "--dy": `${dy}px` } as CSSProperties}
                  />
                ))}
                <div className="rk-rankup-old">
                  <RankShield points={result.you.oldPoints} size={74} />
                </div>
                <div className="rk-rankup-new">
                  <RankShield points={result.you.newPoints} size={92} />
                </div>
              </div>

              <p className="rk-rankup-tier-name">{newT.name.toUpperCase()} TIER</p>
              <div className="rk-rankup-shift">
                <span style={{ color: oldT.color }}>{oldT.name}</span>
                <span className="text-amber-300">▸</span>
                <strong className="font-normal" style={{ color: newT.color }}>{newT.name}</strong>
                <span className="text-slate-400">·</span>
                <span className="tabular-nums text-white">{result.you.newPoints} RP</span>
              </div>

              <div className="rk-rankup-bar" aria-hidden="true">
                {Array.from({ length: 10 }, (_, i) => (
                  <i key={i} style={{ animationDelay: `${i * 55}ms` }} />
                ))}
              </div>

              <p className="rk-rankup-meta">
                Rank protected at <strong className="font-normal text-white">{newT.min} RP</strong> — you can&apos;t drop out of <span style={{ color: newT.color }}>{newT.name}</span>!
              </p>

              {rankChest && (
                <div
                  className="rk-reward mx-auto mt-3 max-w-sm"
                  style={{ "--rk-reward": TREASURE_RARITY_COLORS[rankChest.chest], animationDelay: "1.05s" } as CSSProperties}
                >
                  <PixelChest chest={rankChest.chest} size={42} className="shrink-0" />
                  <div className="min-w-0 flex-1 text-left">
                    <p className="rk-eyebrow">RANK CHEST UNLOCKED</p>
                    <p className="text-base text-white">
                      <span style={{ color: TREASURE_RARITY_COLORS[rankChest.chest] }} className="capitalize">{rankChest.chest} Chest</span> added to your unopened chests!
                    </p>
                  </div>
                </div>
              )}

              <div className="mt-5 flex justify-center">
                <button
                  type="button"
                  autoFocus
                  onClick={() => { playClick(); setRankUpOpen(false); }}
                  className="rk-btn-gold h-11 px-8"
                >
                  CONTINUE ▸
                </button>
              </div>
            </div>
          </div>
        );
      })()}
    </main>
  );
}
