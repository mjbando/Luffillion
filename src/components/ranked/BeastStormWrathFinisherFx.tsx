"use client";

import type { Season2TargetSide } from "./EmetHakiKnotFinisherFx";

const STORM_ASH_MOTES: ReadonlyArray<{ dx: number; dy: number; r: number; delay: number; c: string }> = [
  { dx: -48, dy: -82, r: 3.2, delay: 7.86, c: "#fde047" },
  { dx: -22, dy: -108, r: 2.8, delay: 7.90, c: "#94a3b8" },
  { dx: 8, dy: -96, r: 3.4, delay: 7.88, c: "#facc15" },
  { dx: 34, dy: -88, r: 2.6, delay: 7.94, c: "#64748b" },
  { dx: 58, dy: -64, r: 3.0, delay: 7.98, c: "#fef08a" },
  { dx: -62, dy: -46, r: 2.5, delay: 8.02, c: "#475569" },
  { dx: 46, dy: -114, r: 2.4, delay: 8.06, c: "#fde047" },
  { dx: -16, dy: -66, r: 3.1, delay: 8.10, c: "#cbd5e1" },
  { dx: 22, dy: -58, r: 2.9, delay: 8.14, c: "#facc15" },
  { dx: 68, dy: -38, r: 2.3, delay: 8.18, c: "#94a3b8" },
  { dx: -32, dy: -124, r: 2.2, delay: 8.22, c: "#fef08a" },
  { dx: 14, dy: -130, r: 2.1, delay: 8.26, c: "#fde047" },
  { dx: -40, dy: -26, r: 2.8, delay: 8.30, c: "#64748b" },
  { dx: 38, dy: -24, r: 2.6, delay: 8.34, c: "#facc15" },
];

/**
 * Stage backdrop for Beast Luffy's Mythic match victory cinematic ("Wrath of the Storm" · 10.80s).
 * Renders behind both fighters (`z-index: 2`).
 */
export function BeastStormStageBack({ side }: { side: Season2TargetSide }) {
  return (
    <div className={`rk-beast-arena is-target-${side}`} aria-hidden="true">
      <div className="rk-s2-mirror">
        <svg className="rk-s2-svg" viewBox="0 0 960 300" preserveAspectRatio="none">
          <defs>
            <linearGradient id="beastSky" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#040714" />
              <stop offset="48%" stopColor="#0e1633" />
              <stop offset="100%" stopColor="#1b2448" />
            </linearGradient>
            <radialGradient id="beastVortex" cx="0.26" cy="0.14" r="0.45">
              <stop offset="0%" stopColor="#fef08a" stopOpacity="0.48" />
              <stop offset="45%" stopColor="#7c3aed" stopOpacity="0.28" />
              <stop offset="100%" stopColor="#040714" stopOpacity="0" />
            </radialGradient>
            <linearGradient id="beastGround" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#1d2438" />
              <stop offset="45%" stopColor="#121826" />
              <stop offset="100%" stopColor="#080b14" />
            </linearGradient>
          </defs>

          <rect width="960" height="212" fill="url(#beastSky)" />
          <rect width="960" height="212" fill="url(#beastVortex)" className="rk-beast-vortex-glow" />

          {/* Churning Void-Storm thunderhead canopy overhead */}
          <g className="rk-beast-thunderheads">
            <path
              d="M0,0 H960 V58 Q870,84 760,56 Q650,86 520,58 Q390,88 260,60 Q130,86 0,54 Z"
              fill="#0a0f22"
            />
            <path
              d="M0,0 H960 V38 Q840,64 700,40 Q560,66 420,42 Q280,68 140,40 Q60,56 0,36 Z"
              fill="#161f3d"
            />
            <polyline
              points="180,26 226,44 212,56 264,72"
              fill="none"
              stroke="#fde047"
              strokeWidth="2"
              opacity="0.55"
            />
            <polyline
              points="640,22 692,42 676,54 736,70"
              fill="none"
              stroke="#a78bfa"
              strokeWidth="2"
              opacity="0.5"
            />
          </g>

          {/* Basalt storm arena floor */}
          <rect y="212" width="960" height="88" fill="url(#beastGround)" />
          <line x1="0" y1="212" x2="960" y2="212" stroke="#3b4d75" strokeWidth="2.5" />

          {/* Cracked launch ring under Beast Luffy's pedestal when vaulting skyward at 1.25s */}
          <g className="rk-beast-launch-ring">
            <ellipse cx="212" cy="260" rx="58" ry="12" fill="none" stroke="#fef08a" strokeWidth="3" />
            <polygon points="200,260 212,92 224,260" fill="#fde047" opacity="0.32" />
          </g>

          {/* Scorched molten-gold & obsidian impact crater on opponent pedestal (7.85s – 10.80s) */}
          <g className="rk-beast-crater">
            <ellipse cx="748" cy="262" rx="68" ry="14" fill="#06080f" stroke="#facc15" strokeWidth="2.2" />
            <ellipse cx="748" cy="262" rx="40" ry="7.5" fill="#ca8a04" opacity="0.72" />
            <ellipse cx="748" cy="262" rx="18" ry="3.5" fill="#fef9c3" opacity="0.88" />
          </g>
        </svg>
      </div>
    </div>
  );
}

/**
 * Foreground 3x Sky-Bolt Catch/Coil/Throw sequences, synchronized opponent shock cages,
 * Two-Handed Colossal Void-Thunder Great-Lance, ash shatter, & 3-point hero landing (`z-index: 7`).
 */
export function BeastStormImpactFx({ side }: { side: Season2TargetSide }) {
  return (
    <div className={`rk-beast-fx is-target-${side}`} aria-hidden="true">
      <div className="rk-beast-tint" />
      <div className="rk-s2-mirror">
        <svg className="rk-s2-svg" viewBox="0 0 960 300" preserveAspectRatio="none">
          {/* ========= BOLT #1 (2.05s – 3.45s) ========= */}
          <g className="rk-beast-skybolt b1-catch">
            <polyline points="246,0 232,26 248,42 236,68" fill="none" stroke="#facc15" strokeWidth="8" />
            <polyline points="246,0 232,26 248,42 236,68" fill="none" stroke="#ffffff" strokeWidth="3" />
            <circle cx="236" cy="68" r="10" fill="#fef08a" />
          </g>
          <g className="rk-beast-skybolt b1-coil">
            <polyline points="164,74 196,64 212,72 248,58" fill="none" stroke="#facc15" strokeWidth="7" />
            <polyline points="164,74 196,64 212,72 248,58" fill="none" stroke="#ffffff" strokeWidth="2.5" />
          </g>
          <g className="rk-beast-skybolt b1-throw">
            <polyline points="244,72 388,112 452,98 608,154 748,196" fill="none" stroke="#eab308" strokeWidth="9" />
            <polyline points="244,72 388,112 452,98 608,154 748,196" fill="none" stroke="#ffffff" strokeWidth="3.5" />
          </g>
          <g className="rk-beast-shock s1">
            <polyline points="722,148 764,170 730,194 772,216 738,246" fill="none" stroke="#fef08a" strokeWidth="5" />
            <polyline points="770,152 732,178 766,204 726,232" fill="none" stroke="#a78bfa" strokeWidth="4" />
            <circle cx="748" cy="196" r="34" fill="none" stroke="#facc15" strokeWidth="3" />
          </g>

          {/* ========= BOLT #2 (3.45s – 4.85s) ========= */}
          <g className="rk-beast-skybolt b2-catch">
            <polyline points="274,0 258,24 276,40 262,64" fill="none" stroke="#facc15" strokeWidth="9" />
            <polyline points="274,0 258,24 276,40 262,64" fill="none" stroke="#ffffff" strokeWidth="3.5" />
            <circle cx="262" cy="64" r="11" fill="#fef08a" />
          </g>
          <g className="rk-beast-skybolt b2-coil">
            <polyline points="184,70 220,58 238,68 278,52" fill="none" stroke="#facc15" strokeWidth="8" />
            <polyline points="184,70 220,58 238,68 278,52" fill="none" stroke="#ffffff" strokeWidth="3" />
          </g>
          <g className="rk-beast-skybolt b2-throw">
            <polyline points="268,68 410,104 478,128 624,148 748,194" fill="none" stroke="#facc15" strokeWidth="10" />
            <polyline points="268,68 410,104 478,128 624,148 748,194" fill="none" stroke="#ffffff" strokeWidth="4" />
            <polyline points="478,128 548,96 604,108" fill="none" stroke="#fde047" strokeWidth="3.5" />
          </g>
          <g className="rk-beast-shock s2">
            <polyline points="714,140 774,166 724,196 778,220 732,252" fill="none" stroke="#fef08a" strokeWidth="6" />
            <polyline points="776,144 722,176 772,208 720,240" fill="none" stroke="#c084fc" strokeWidth="4.5" />
            <circle cx="748" cy="196" r="44" fill="none" stroke="#fde047" strokeWidth="3.5" />
          </g>

          {/* ========= BOLT #3 (4.85s – 6.25s) ========= */}
          <g className="rk-beast-skybolt b3-catch">
            <polyline points="234,0 248,22 228,38 242,58" fill="none" stroke="#facc15" strokeWidth="10" />
            <polyline points="234,0 248,22 228,38 242,58" fill="none" stroke="#ffffff" strokeWidth="4" />
            <circle cx="242" cy="58" r="12" fill="#ffffff" />
          </g>
          <g className="rk-beast-skybolt b3-coil">
            <polyline points="156,64 198,52 220,62 268,46" fill="none" stroke="#facc15" strokeWidth="9" />
            <polyline points="156,64 198,52 220,62 268,46" fill="none" stroke="#ffffff" strokeWidth="3.5" />
          </g>
          <g className="rk-beast-skybolt b3-throw">
            <polyline points="252,62 394,96 468,84 612,146 748,198" fill="none" stroke="#facc15" strokeWidth="12" />
            <polyline points="252,62 394,96 468,84 612,146 748,198" fill="none" stroke="#ffffff" strokeWidth="4.5" />
            <polyline points="394,96 452,62 522,68" fill="none" stroke="#fef08a" strokeWidth="3.5" />
            <polyline points="612,146 668,118 724,132" fill="none" stroke="#c084fc" strokeWidth="3.5" />
          </g>
          <g className="rk-beast-shock s3">
            <polyline points="708,134 780,164 718,198 784,226 726,256" fill="none" stroke="#ffffff" strokeWidth="6.5" />
            <polyline points="782,138 716,174 778,210 714,246" fill="none" stroke="#facc15" strokeWidth="5" />
            <circle cx="748" cy="198" r="52" fill="none" stroke="#fef08a" strokeWidth="4" />
          </g>

          {/* ========= COLOSSAL TWO-HANDED VOID-THUNDER GREAT-LANCE (6.25s – 7.65s) ========= */}
          <g className="rk-beast-great-lance-hoist">
            {/* Outer crimson-violet storm plasma sheath */}
            <line x1="68" y1="48" x2="438" y2="24" stroke="#7c3aed" strokeWidth="16" strokeLinecap="round" opacity="0.65" />
            {/* Jagged golden thunder shaft gripped directly across Beast Luffy's two raised fists */}
            <polyline
              points="64,49 138,42 198,44 256,34 324,36 388,26 448,22"
              fill="none"
              stroke="#facc15"
              strokeWidth="10"
              strokeLinecap="round"
            />
            <polyline
              points="64,49 138,42 198,44 256,34 324,36 388,26 448,22"
              fill="none"
              stroke="#ffffff"
              strokeWidth="4"
              strokeLinecap="round"
            />
            {/* Multi-pronged trident lightning forks at tip */}
            <polyline points="388,26 434,8 472,6" fill="none" stroke="#fef08a" strokeWidth="4.5" />
            <polyline points="388,26 438,40 476,44" fill="none" stroke="#fef08a" strokeWidth="4.5" />
          </g>

          {/* ========= CATACLYSMIC GREAT-LANCE STRIKE & ASH PILLAR (7.65s – 10.80s) ========= */}
          <g className="rk-beast-great-lance-strike">
            <polygon points="716,0 780,0 792,262 704,262" fill="#facc15" opacity="0.28" />
            <polyline
              points="286,92 432,134 504,118 636,188 748,260"
              fill="none"
              stroke="#7c3aed"
              strokeWidth="22"
              opacity="0.72"
            />
            <polyline
              points="286,92 432,134 504,118 636,188 748,260"
              fill="none"
              stroke="#facc15"
              strokeWidth="13"
            />
            <polyline
              points="286,92 432,134 504,118 636,188 748,260"
              fill="none"
              stroke="#ffffff"
              strokeWidth="5"
            />
            <ellipse cx="748" cy="260" rx="96" ry="20" fill="none" stroke="#fef08a" strokeWidth="5" />
          </g>

          {/* Opponent Storm-Ash Dissolution Cloud (7.85s – 10.80s) */}
          <g className="rk-beast-ash-cloud">
            {STORM_ASH_MOTES.map((m, idx) => (
              <circle
                key={idx}
                cx={748 + m.dx * 0.35}
                cy={224 + m.dy * 0.2}
                r={m.r}
                fill={m.c}
                className="rk-beast-mote"
                style={
                  {
                    "--mdx": `${m.dx}px`,
                    "--mdy": `${m.dy}px`,
                    animationDelay: `${m.delay}s`,
                  } as React.CSSProperties
                }
              />
            ))}
          </g>

          {/* Three-Point Scorched-Earth Hero Landing Shock Ring at x=212 (9.08s – 10.80s) */}
          <g className="rk-beast-landing-ring">
            <ellipse cx="212" cy="262" rx="74" ry="14" fill="none" stroke="#fde047" strokeWidth="4" />
            <polyline points="168,258 144,238 126,244" fill="none" stroke="#fef08a" strokeWidth="3" />
            <polyline points="256,258 282,238 300,244" fill="none" stroke="#fef08a" strokeWidth="3" />
          </g>
        </svg>
      </div>

      <div className="rk-s2-callout is-beast-intro">
        <span className="rk-s2-callout-sub">PRIMAL MYTHIC · BEAST LUFFY</span>
        <span className="rk-s2-callout-main">STORM SOVEREIGN ASCENDS</span>
      </div>
      <div className="rk-s2-callout is-beast-burst">
        <span className="rk-s2-callout-sub">VOID-THUNDER GREAT-LANCE</span>
        <span className="rk-s2-callout-main">WRATH OF THE STORM!</span>
      </div>
    </div>
  );
}
