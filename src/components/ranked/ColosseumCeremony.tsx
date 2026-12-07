"use client";

import { useEffect, useMemo, useRef, useState, type CSSProperties } from "react";
import { Award, Crown, RotateCcw, Sparkles, Swords, Trophy, X } from "lucide-react";
import CharacterPortrait from "../CharacterPortrait";
import BerryMark from "../BerryMark";
import PixelChest from "../PixelChest";
import { ColosseumChampionMedallion } from "./ColosseumChampionBadge";
import { BoxingArenaBack, BoxingArenaFront, BoxingImpactFx } from "./BoxingFinisherFx";
import {
  colosseumRewardForPlace,
  type ColosseumEntry,
  type ColosseumPlaceReward,
  type ColosseumViewerResult,
} from "@/lib/colosseum";
import {
  playBoxingFinish,
  playClick,
  playColosseumPlacementReveal,
  playColosseumPrizeReveal,
} from "@/lib/sound";

type CeremonyStage = "placement" | "boxing" | "prizes";

const CONFETTI_PIECES = Array.from({ length: 28 }, (_, i) => ({
  left: `${(i * 37) % 100}%`,
  delay: `${((i * 19) % 24) * 0.1}s`,
  dur: `${2.8 + (i % 5) * 0.45}s`,
  color: i % 3 === 0 ? "#fbbf24" : i % 3 === 1 ? "#f43f5e" : "#fef08a",
  rot: `${(i * 53) % 360}deg`,
}));

/** Custom SVG championship boxing belt + crossed crimson-gold gloves crest for Top 3 winners. */
function ChampionshipBoxingBeltCrest({ place }: { place: number }) {
  const plateColor = place === 1 ? "#fbbf24" : place === 2 ? "#e2e8f0" : "#f59e0b";
  const rimColor = place === 1 ? "#b45309" : place === 2 ? "#64748b" : "#92400e";
  return (
    <svg viewBox="0 0 260 88" className="cc-belt-svg" aria-hidden="true">
      <defs>
        <linearGradient id="cc-strap" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stopColor="#2a0712" />
          <stop offset="22%" stopColor="#6d0f28" />
          <stop offset="50%" stopColor="#881337" />
          <stop offset="78%" stopColor="#6d0f28" />
          <stop offset="100%" stopColor="#2a0712" />
        </linearGradient>
        <linearGradient id={`cc-plate-${place}`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#fffbeb" />
          <stop offset="40%" stopColor={plateColor} />
          <stop offset="85%" stopColor={rimColor} />
          <stop offset="100%" stopColor="#fef08a" />
        </linearGradient>
      </defs>
      {/* Crimson leather championship belt strap with gold studs */}
      <path d="M10 30 Q68 20 130 20 Q192 20 250 30 L244 58 Q192 68 130 68 Q68 68 16 58 Z" fill="url(#cc-strap)" stroke="#fbbf24" strokeWidth="2" />
      {[28, 44, 216, 232].map((cx) => (
        <circle key={cx} cx={cx} cy="44" r="3.2" fill="#fde68a" stroke="#78350f" strokeWidth="1" />
      ))}
      {/* Side plates */}
      <rect x="56" y="27" width="24" height="34" rx="5" fill={`url(#cc-plate-${place})`} stroke="#451a03" strokeWidth="1.6" />
      <rect x="180" y="27" width="24" height="34" rx="5" fill={`url(#cc-plate-${place})`} stroke="#451a03" strokeWidth="1.6" />
      {/* Center octagonal championship plate */}
      <polygon
        points="102,10 158,10 174,26 174,62 158,78 102,78 86,62 86,26"
        fill={`url(#cc-plate-${place})`}
        stroke="#451a03"
        strokeWidth="2.4"
      />
      <polygon
        points="106,15 154,15 168,29 168,59 154,73 106,73 92,59 92,29"
        fill="#7f1228"
        stroke="#fde68a"
        strokeWidth="1.3"
      />
      {/* Twin crossed boxing gloves in center plate */}
      <g stroke="#240811" strokeWidth="1.6" strokeLinejoin="round">
        <rect x="114" y="47" width="11" height="7" rx="1.5" transform="rotate(-24 119 50)" fill="#fbbf24" />
        <rect x="135" y="47" width="11" height="7" rx="1.5" transform="rotate(24 141 50)" fill="#fbbf24" />
        <path d="M108 38 C106 30 115 25 123 28 C128 30 130 36 125 43 L113 46 C110 44 108 41 108 38 Z" fill="#ff4769" />
        <path d="M152 38 C154 30 145 25 137 28 C132 30 130 36 135 43 L147 46 C150 44 152 41 152 38 Z" fill="#e11d48" />
      </g>
      <polygon points="130,19 133,27 141,27 135,32 137,40 130,35 123,40 125,32 119,27 127,27" fill="#fffbeb" stroke="#b45309" strokeWidth="0.9" />
    </svg>
  );
}

/** Animated colliding boxing gloves icon for the Updated Colosseum Boxing finisher prize card. */
function AnimatedBoxingGlovesPrize() {
  return (
    <svg viewBox="0 0 120 96" className="cc-prize-gloves-svg" aria-hidden="true">
      <defs>
        <radialGradient id="cc-glove-burst" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="#fffbeb" stopOpacity="0.95" />
          <stop offset="45%" stopColor="#fbbf24" stopOpacity="0.65" />
          <stop offset="100%" stopColor="#f43f5e" stopOpacity="0" />
        </radialGradient>
      </defs>
      <circle className="cc-glove-impact-flash" cx="60" cy="48" r="38" fill="url(#cc-glove-burst)" />
      <polygon
        className="cc-glove-impact-star"
        points="60,10 66,34 90,22 74,43 98,50 73,56 86,78 64,63 58,86 53,62 31,75 45,54 21,47 46,41 33,20 54,34"
        fill="#fef08a"
        stroke="#b45309"
        strokeWidth="1.8"
      />
      <g className="cc-glove-left" stroke="#1f0710" strokeWidth="2.2" strokeLinejoin="round">
        <rect x="14" y="46" width="16" height="14" rx="3" transform="rotate(-18 22 53)" fill="#fbbf24" />
        <path d="M24 34 C24 22 38 18 48 24 C56 28 58 40 50 50 L32 56 C26 53 23 44 24 34 Z" fill="#ff3b61" />
        <path d="M31 27 C36 24 43 25 46 29" stroke="#ffe4e6" strokeWidth="2" strokeLinecap="round" fill="none" />
      </g>
      <g className="cc-glove-right" stroke="#1f0710" strokeWidth="2.2" strokeLinejoin="round">
        <rect x="90" y="46" width="16" height="14" rx="3" transform="rotate(18 98 53)" fill="#fbbf24" />
        <path d="M96 34 C96 22 82 18 72 24 C64 28 62 40 70 50 L88 56 C94 53 97 44 96 34 Z" fill="#e11d48" />
        <path d="M89 27 C84 24 77 25 74 29" stroke="#fecdd3" strokeWidth="2" strokeLinecap="round" fill="none" />
      </g>
    </svg>
  );
}

/** Smoothly counts up berries when the prize vault opens. */
function RollingBerries({ target }: { target: number }) {
  const [val, setVal] = useState(0);
  useEffect(() => {
    let raf = 0;
    const start = performance.now();
    const dur = 950;
    const step = (now: number) => {
      const p = Math.min(1, (now - start) / dur);
      const eased = 1 - Math.pow(1 - p, 3);
      setVal(Math.round(target * eased));
      if (p < 1) raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [target]);
  return <>{val.toLocaleString()}</>;
}

function tierVisuals(place: number | null, reward: ColosseumPlaceReward | null) {
  if (place === 1) {
    return {
      theme: "is-gold",
      accent: "#fbbf24",
      glow: "rgba(251, 191, 36, 0.52)",
      kicker: "★ UNDISPUTED COLOSSEUM CHAMPION ★",
      rankLabel: "1ST PLACE · GRAND CHAMPION",
      subtitle: "You conquered the 24-hour Dressrosa Colosseum above every gladiator in the arena!",
    };
  }
  if (place === 2) {
    return {
      theme: "is-silver",
      accent: "#e2e8f0",
      glow: "rgba(226, 232, 240, 0.45)",
      kicker: "★ TOP 3 COLOSSEUM CHAMPION ★",
      rankLabel: "2ND PLACE · SILVER CHAMPION",
      subtitle: "An unstoppable Top 3 finish in the Dressrosa 24-hour Colosseum!",
    };
  }
  if (place === 3) {
    return {
      theme: "is-bronze",
      accent: "#f59e0b",
      glow: "rgba(245, 158, 11, 0.45)",
      kicker: "★ TOP 3 COLOSSEUM CHAMPION ★",
      rankLabel: "3RD PLACE · BRONZE CHAMPION",
      subtitle: "You claimed a podium spot among the Top 3 Champions of Dressrosa!",
    };
  }
  if (reward?.tier === "top10") {
    return {
      theme: "is-legendary",
      accent: "#fbbf24",
      glow: "rgba(245, 158, 11, 0.42)",
      kicker: "✦ DRESSROSA TOP 10 FINALIST ✦",
      rankLabel: `PLACE #${place} · TOP 10 GLADIATOR`,
      subtitle: "Elite Top 10 finish! Your Legendary Chest & Berry purse have been delivered.",
    };
  }
  if (reward?.tier === "top25") {
    return {
      theme: "is-epic",
      accent: "#c084fc",
      glow: "rgba(192, 132, 252, 0.42)",
      kicker: "✦ DRESSROSA TOP 25 FINALIST ✦",
      rankLabel: `PLACE #${place} · TOP 25 GLADIATOR`,
      subtitle: "Top 25 tournament finish! Your Epic Chest & Berry purse have been delivered.",
    };
  }
  if (place && place > 25) {
    return {
      theme: "is-contender",
      accent: "#38bdf8",
      glow: "rgba(56, 189, 248, 0.32)",
      kicker: "⚔ DRESSROSA COLOSSEUM CONTENDER ⚔",
      rankLabel: `PLACE #${place} · ARENA GLADIATOR`,
      subtitle: "You fought bravely in the 24-hour Dressrosa Colosseum! Top 25 places take home tournament chests & Mythic honors.",
    };
  }
  return {
    theme: "is-gold",
    accent: "#fbbf24",
    glow: "rgba(251, 191, 36, 0.4)",
    kicker: "⚔ DRESSROSA 24-HOUR TOURNAMENT ⚔",
    rankLabel: "FINAL TOURNAMENT PODIUM",
    subtitle: "The 24-hour Corrida Colosseum has concluded and all placement prizes have been awarded!",
  };
}

export default function ColosseumCeremony({
  entries,
  yourResult,
  onClose,
}: {
  entries: ColosseumEntry[];
  yourResult: ColosseumViewerResult | null;
  onClose: () => void;
}) {
  const place = yourResult?.place ?? null;
  const reward = useMemo(
    () => (yourResult ? yourResult.reward ?? colosseumRewardForPlace(yourResult.place) : null),
    [yourResult],
  );
  const isTop3 = place !== null && place >= 1 && place <= 3;
  const visuals = tierVisuals(place, reward);

  const [stage, setStage] = useState<CeremonyStage>("placement");
  const [boxingRunKey, setBoxingRunKey] = useState(0);
  const [prizeRunKey, setPrizeRunKey] = useState(0);
  const [rollingPlace, setRollingPlace] = useState<number>(() => (place ? Math.min(99, Math.max(place + 24, 38)) : 1));
  const [slammed, setSlammed] = useState(() => place === null);
  const [beltVisible, setBeltVisible] = useState(false);
  const autoTimersRef = useRef<Array<ReturnType<typeof setTimeout>>>([]);

  const clearAutoTimers = () => {
    for (const id of autoTimersRef.current) clearTimeout(id);
    autoTimersRef.current = [];
  };

  // Run the choreographed sequence when opened or replayed.
  const startPlacementSequence = (autoAdvance = true) => {
    clearAutoTimers();
    setStage("placement");
    setBeltVisible(false);
    if (place === null) {
      setSlammed(true);
      playColosseumPlacementReveal(false);
      return;
    }
    setSlammed(false);
    const startFrom = Math.min(99, Math.max(place + 28, 42));
    setRollingPlace(startFrom);
    playColosseumPlacementReveal(isTop3);

    const steps = 11;
    for (let i = 1; i <= steps; i++) {
      const id = setTimeout(() => {
        if (i === steps) {
          setRollingPlace(place);
          setSlammed(true);
        } else {
          const ratio = 1 - i / steps;
          const nextVal = Math.max(place, Math.round(place + (startFrom - place) * ratio * ratio));
          setRollingPlace(nextVal);
        }
      }, i * 84);
      autoTimersRef.current.push(id);
    }

    if (autoAdvance) {
      if (isTop3) {
        autoTimersRef.current.push(
          setTimeout(() => {
            triggerBoxingStage(true);
          }, 2350),
        );
      } else {
        autoTimersRef.current.push(
          setTimeout(() => {
            triggerPrizeStage();
          }, 2300),
        );
      }
    }
  };

  const triggerBoxingStage = (autoAdvanceToPrizes: boolean) => {
    clearAutoTimers();
    setStage("boxing");
    setBeltVisible(false);
    setBoxingRunKey((k) => k + 1);
    playBoxingFinish();
    autoTimersRef.current.push(
      setTimeout(() => {
        setBeltVisible(true);
      }, 2340),
    );
    if (autoAdvanceToPrizes) {
      autoTimersRef.current.push(
        setTimeout(() => {
          triggerPrizeStage();
        }, 4650),
      );
    }
  };

  const triggerPrizeStage = () => {
    clearAutoTimers();
    setStage("prizes");
    setPrizeRunKey((k) => k + 1);
    playColosseumPrizeReveal(reward?.tier ?? "contender");
  };

  useEffect(() => {
    const frame = requestAnimationFrame(() => startPlacementSequence(true));
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => {
      cancelAnimationFrame(frame);
      clearAutoTimers();
      window.removeEventListener("keydown", onKey);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const podium = [2, 1, 3].map((p) => ({
    place: p,
    entry: entries.find((e) => e.place === p) ?? null,
  }));

  return (
    <div
      className={`cc-ceremony-backdrop ${visuals.theme}`}
      style={{ "--cc-accent": visuals.accent, "--cc-glow": visuals.glow } as CSSProperties}
      role="dialog"
      aria-modal="true"
      aria-label="Dressrosa Colosseum tournament results and prize ceremony"
      data-colosseum-ceremony={stage}
      data-ceremony-place={place ?? "spectator"}
    >
      {/* Sweeping stadium spotlights & confetti */}
      <div className="cc-ceremony-lights" aria-hidden="true">
        <i className="beam-left" />
        <i className="beam-center" />
        <i className="beam-right" />
      </div>
      {(isTop3 || stage === "prizes") && (
        <div className="cc-ceremony-confetti" aria-hidden="true">
          {CONFETTI_PIECES.map((c, idx) => (
            <i
              key={idx}
              style={{
                left: c.left,
                animationDelay: c.delay,
                animationDuration: c.dur,
                background: c.color,
                "--cc-rot": c.rot,
              } as CSSProperties}
            />
          ))}
        </div>
      )}

      <div className="cc-ceremony-card">
        <button
          type="button"
          onClick={() => {
            playClick();
            onClose();
          }}
          className="cc-ceremony-close"
          aria-label="Close ceremony"
        >
          <X size={18} />
        </button>

        {/* Stage navigation pills */}
        <div className="cc-stage-tabs" role="tablist" aria-label="Ceremony chapters">
          <button
            type="button"
            role="tab"
            aria-selected={stage === "placement"}
            className={`cc-stage-pill ${stage === "placement" ? "is-active" : ""}`}
            onClick={() => {
              playClick();
              startPlacementSequence(false);
            }}
          >
            <Trophy size={13} /> 1. PLACEMENT
          </button>
          {isTop3 && (
            <button
              type="button"
              role="tab"
              aria-selected={stage === "boxing"}
              className={`cc-stage-pill is-boxing ${stage === "boxing" ? "is-active" : ""}`}
              onClick={() => {
                playClick();
                triggerBoxingStage(false);
              }}
            >
              <Swords size={13} /> 2. CHAMPION BOXING
            </button>
          )}
          <button
            type="button"
            role="tab"
            aria-selected={stage === "prizes"}
            className={`cc-stage-pill ${stage === "prizes" ? "is-active" : ""}`}
            onClick={() => {
              playClick();
              triggerPrizeStage();
            }}
          >
            <Sparkles size={13} /> {isTop3 ? "3. YOUR PRIZES" : "2. YOUR PRIZES"}
          </button>
        </div>

        {/* ==================== ACT 1: PLACEMENT SHOWCASE ==================== */}
        {stage === "placement" && (
          <div className="cc-stage-body is-placement" data-ceremony-panel="placement">
            <p className="cc-kicker">{visuals.kicker}</p>

            {yourResult ? (
              <div className={`cc-rank-showcase ${slammed ? "is-slammed" : "is-rolling"}`}>
                <div className="cc-rank-shockwave" aria-hidden="true" />
                <div className="cc-rank-rays" aria-hidden="true" />
                <div className="cc-rank-emblem-wrap">
                  <svg viewBox="0 0 260 160" className="cc-rank-laurels" aria-hidden="true">
                    <g fill="var(--cc-accent)" opacity="0.88" stroke="#1c0912" strokeWidth="1.4">
                      <path d="M58 130 C34 114 24 88 30 60 C42 72 48 88 50 108 Z" />
                      <path d="M46 102 C24 84 22 56 36 34 C46 48 50 64 48 84 Z" />
                      <path d="M50 72 C36 50 42 26 60 14 C66 28 64 46 56 62 Z" />
                      <path d="M202 130 C226 114 236 88 230 60 C218 72 212 88 210 108 Z" />
                      <path d="M214 102 C236 84 238 56 224 34 C214 48 210 64 212 84 Z" />
                      <path d="M210 72 C224 50 218 26 200 14 C194 28 196 46 204 62 Z" />
                    </g>
                  </svg>
                  <div className="cc-rank-shield">
                    {place === 1 && <Crown size={30} className="cc-rank-crown" />}
                    <span className="cc-rank-hash">#</span>
                    <strong className="cc-rank-digits" data-ceremony-rank-number>
                      {rollingPlace}
                    </strong>
                    <small className="cc-rank-wins">{yourResult.wins} {yourResult.wins === 1 ? "WIN" : "WINS"}</small>
                  </div>
                </div>
                <h2 className="cc-rank-heading">{slammed ? visuals.rankLabel : "TALLYING TOURNAMENT WINS…"}</h2>
                <p className="cc-rank-captain">
                  GLADIATOR <strong>{yourResult.username}</strong>
                </p>
                <p className="cc-rank-sub">{visuals.subtitle}</p>
              </div>
            ) : (
              <div className="cc-rank-showcase is-slammed">
                <h2 className="cc-rank-heading">{visuals.rankLabel}</h2>
                <p className="cc-rank-sub">{visuals.subtitle}</p>
              </div>
            )}

            {/* Top 3 Champions Podium */}
            <div className="cc-mini-podium" aria-label="Top 3 Colosseum Champions">
              {podium.map(({ place: p, entry }) => (
                <div
                  key={p}
                  className={`cc-podium-slot is-p${p} ${entry?.isYou ? "is-you" : ""}`}
                >
                  <span className="cc-podium-crown">
                    {p === 1 ? <Crown size={16} /> : `#${p}`}
                  </span>
                  <strong>{entry?.username ?? "—"}</strong>
                  <small>{entry ? `${entry.wins}W` : "—"}</small>
                  {entry?.isYou && <em className="cc-you-pill">YOU</em>}
                </div>
              ))}
            </div>

            <div className="cc-footer-actions">
              {isTop3 ? (
                <button
                  type="button"
                  className="cc-primary-btn"
                  onClick={() => {
                    playClick();
                    triggerBoxingStage(true);
                  }}
                >
                  ENTER CHAMPIONSHIP RING ▸
                </button>
              ) : (
                <button
                  type="button"
                  className="cc-primary-btn"
                  onClick={() => {
                    playClick();
                    triggerPrizeStage();
                  }}
                >
                  REVEAL YOUR PRIZES ▸
                </button>
              )}
            </div>
          </div>
        )}

        {/* ==================== ACT 2: TOP 3 CHAMPIONSHIP BOXING SHOWCASE ==================== */}
        {stage === "boxing" && isTop3 && (
          <div key={boxingRunKey} className="cc-stage-body is-boxing" data-ceremony-panel="boxing">
            <div className="cc-boxing-header">
              <span className="cc-kicker">★ TOP 3 EXCLUSIVE · CHAMPIONSHIP MAIN EVENT ★</span>
              <h2 className="cc-boxing-title">
                #{place} {yourResult?.username.toUpperCase()} · <span>AFRO BOXING CHAMPION!</span>
              </h2>
            </div>

            {/* Live 3D Championship Boxing Ring + 15-Pose Afro Luffy Knockout Combo */}
            <div className="rk-stage is-boxing-arena cc-boxing-stage" data-ceremony-boxing="true">
              <BoxingArenaBack />
              <div className="cc-jumbotron-override" aria-hidden="true">
                ★ #{place} COLOSSEUM CHAMPION · {yourResult?.username.toUpperCase()} ★
              </div>

              <div className="rk-fighter-slot is-left">
                <div className="rk-fighter is-left is-boxing-attacker">
                  <div className="rk-body pose-boxing-attacker">
                    <CharacterPortrait characterId="afro-luffy" size={116} boxing />
                  </div>
                </div>
              </div>

              <div className="rk-fighter-slot is-right">
                <div className="rk-fighter is-right is-boxing-victim">
                  <div className="rk-body pose-colosseum-boxing">
                    <CharacterPortrait characterId="sabo" size={116} />
                  </div>
                </div>
              </div>

              <BoxingArenaFront />
              <BoxingImpactFx side="right" />
            </div>

            {/* Championship Belt slam at knockout climax */}
            <div className={`cc-belt-banner ${beltVisible ? "is-visible" : ""}`} data-ceremony-belt={beltVisible ? "visible" : "pending"}>
              <ChampionshipBoxingBeltCrest place={place ?? 1} />
              <div className="cc-belt-copy">
                <span>{beltVisible ? "★ UNDISPUTED TOP 3 HONOR ★" : "CHAMPIONSHIP BOUT IN PROGRESS…"}</span>
                <strong>
                  {beltVisible
                    ? "AFRO LUFFY + K.O. VICTORY ANIMATION UNLOCKED!"
                    : "WATCH AFRO LUFFY UNLEASH THE CONQUEROR'S K.O.!"}
                </strong>
              </div>
            </div>

            <div className="cc-footer-actions">
              <button
                type="button"
                className="cc-secondary-btn"
                onClick={() => {
                  playClick();
                  triggerBoxingStage(false);
                }}
              >
                <RotateCcw size={15} /> REPLAY K.O.
              </button>
              <button
                type="button"
                className="cc-primary-btn"
                onClick={() => {
                  playClick();
                  triggerPrizeStage();
                }}
              >
                OPEN CHAMPION&apos;S PURSE ▸
              </button>
            </div>
          </div>
        )}

        {/* ==================== ACT 3: ANIMATED PRIZE VAULT REVEAL ==================== */}
        {stage === "prizes" && (
          <div key={prizeRunKey} className="cc-stage-body is-prizes" data-ceremony-panel="prizes">
            <p className="cc-kicker">
              {reward ? "✦ TOURNAMENT REWARDS DELIVERED TO YOUR ACCOUNT ✦" : "⚔ OFFICIAL TOURNAMENT SUMMARY ⚔"}
            </p>
            <h2 className="cc-prize-heading">
              {isTop3
                ? `#${place} CHAMPION'S MYTHIC PURSE`
                : reward?.tier === "top10"
                  ? `PLACE #${place} · LEGENDARY PRIZE DROP`
                  : reward?.tier === "top25"
                    ? `PLACE #${place} · EPIC PRIZE DROP`
                    : place
                      ? `PLACE #${place} · ${yourResult?.wins ?? 0} TOURNAMENT WINS`
                      : "DRESSROSA TOURNAMENT CHAMPIONS"}
            </h2>

            {reward?.tier === "top3" && (
              <div className="cc-prize-grid is-top3" data-ceremony-prize-tier="top3">
                <div className="cc-prize-card is-mythic delay-1" data-prize-item="afro-luffy">
                  <div className="cc-prize-sunburst" aria-hidden="true" />
                  <span className="cc-prize-tag">✦ MYTHIC · LIMITED SKIN</span>
                  <div className="cc-prize-visual">
                    <CharacterPortrait characterId="afro-luffy" size={104} />
                  </div>
                  <strong>AFRO LUFFY</strong>
                  <small>Tournament-exclusive playable character unlocked in your Locker</small>
                </div>

                <div className="cc-prize-card is-mythic delay-2" data-prize-item="colosseum-boxing">
                  <div className="cc-prize-sunburst" aria-hidden="true" />
                  <span className="cc-prize-tag">✦ MYTHIC · FINISHER</span>
                  <div className="cc-prize-visual">
                    <AnimatedBoxingGlovesPrize />
                  </div>
                  <strong>K.O.</strong>
                  <small>Championship ring + 15-pose K.O. victory animation unlocked</small>
                </div>

                <div className="cc-prize-card is-mythic delay-3" data-prize-item="colosseum-champion">
                  <div className="cc-prize-sunburst" aria-hidden="true" />
                  <span className="cc-prize-tag">✦ TOP 3 EXCLUSIVE</span>
                  <div className="cc-prize-visual">
                    <ColosseumChampionMedallion size={74} className="cc-medallion-float" />
                  </div>
                  <strong>CHAMPION BADGE</strong>
                  <small>Displayed on your Captain Card, Leaderboard &amp; Achievements</small>
                </div>

                <div className="cc-prize-card is-berries delay-4" data-prize-item="berries-1000">
                  <div className="cc-prize-sunburst" aria-hidden="true" />
                  <span className="cc-prize-tag">✦ CHAMPION&apos;S PURSE</span>
                  <div className="cc-prize-visual cc-berry-burst">
                    <BerryMark size={54} />
                    <b className="cc-berry-amount">+<RollingBerries target={reward.berries} /></b>
                  </div>
                  <strong>1,000 BERRIES</strong>
                  <small>Credited directly to your Berry wallet</small>
                </div>
              </div>
            )}

            {(reward?.tier === "top10" || reward?.tier === "top25") && reward.chestRarity && (
              <div className="cc-prize-grid is-duo" data-ceremony-prize-tier={reward.tier}>
                <div
                  className={`cc-prize-card ${reward.chestRarity === "legendary" ? "is-legendary" : "is-epic"} delay-1`}
                  data-prize-item={`${reward.chestRarity}-chest`}
                >
                  <div className="cc-prize-sunburst" aria-hidden="true" />
                  <span className="cc-prize-tag">
                    ✦ {reward.chestRarity === "legendary" ? "PLACES 4–10 · LEGENDARY" : "PLACES 11–25 · EPIC"}
                  </span>
                  <div className="cc-prize-visual cc-chest-slam">
                    <PixelChest chest={reward.chestRarity} size={92} />
                  </div>
                  <strong>1× {reward.chestRarity.toUpperCase()} CHEST</strong>
                  <small>Colosseum Tournament · #{place} — waiting in Unopened Chests!</small>
                </div>

                <div className="cc-prize-card is-berries delay-2" data-prize-item="berries-500">
                  <div className="cc-prize-sunburst" aria-hidden="true" />
                  <span className="cc-prize-tag">✦ GLADIATOR&apos;S PURSE</span>
                  <div className="cc-prize-visual cc-berry-burst">
                    <BerryMark size={56} />
                    <b className="cc-berry-amount">+<RollingBerries target={reward.berries} /></b>
                  </div>
                  <strong>{reward.berries.toLocaleString()} BERRIES</strong>
                  <small>Credited directly to your Berry wallet</small>
                </div>
              </div>
            )}

            {!reward && (
              <div className="cc-contender-summary" data-ceremony-prize-tier="none">
                <Award size={42} className="mx-auto text-sky-300" />
                <p>
                  {place
                    ? `You finished #${place} with ${yourResult?.wins ?? 0} Ranked win${yourResult?.wins === 1 ? "" : "s"} in the 24-hour Dressrosa Colosseum.`
                    : "All Top 25 Dressrosa Colosseum rewards have been automatically credited to winning captains."}
                </p>
                <div className="cc-mini-podium mt-4">
                  {podium.map(({ place: p, entry }) => (
                    <div key={p} className={`cc-podium-slot is-p${p}`}>
                      <span className="cc-podium-crown">{p === 1 ? <Crown size={16} /> : `#${p}`}</span>
                      <strong>{entry?.username ?? "—"}</strong>
                      <small>{entry ? `${entry.wins}W` : "—"}</small>
                    </div>
                  ))}
                </div>
              </div>
            )}

            <div className="cc-footer-actions">
              <button
                type="button"
                className="cc-secondary-btn"
                onClick={() => {
                  playClick();
                  startPlacementSequence(true);
                }}
              >
                <RotateCcw size={15} /> REPLAY CEREMONY
              </button>
              {isTop3 && (
                <button
                  type="button"
                  className="cc-secondary-btn"
                  onClick={() => {
                    playClick();
                    triggerBoxingStage(false);
                  }}
                >
                  <Swords size={15} /> REPLAY BOXING
                </button>
              )}
              <button
                type="button"
                className="cc-primary-btn"
                onClick={() => {
                  playClick();
                  onClose();
                }}
              >
                {reward ? "AWESOME · CONTINUE ▸" : "CONTINUE TO LOBBY ▸"}
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
