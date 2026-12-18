"use client";

import type { Season2TargetSide } from "./EmetHakiKnotFinisherFx";

const BONFIRE_EMBERS: ReadonlyArray<{ dx: number; dy: number; r: number; delay: number; c: string }> = [
  { dx: -52, dy: -124, r: 3.0, delay: 3.46, c: "#fef08a" },
  { dx: -24, dy: -148, r: 2.6, delay: 3.50, c: "#fb923c" },
  { dx: 8, dy: -156, r: 3.2, delay: 3.48, c: "#fde047" },
  { dx: 36, dy: -138, r: 2.8, delay: 3.54, c: "#f97316" },
  { dx: 62, dy: -116, r: 2.5, delay: 3.58, c: "#fef08a" },
  { dx: -68, dy: -92, r: 2.4, delay: 3.62, c: "#cbd5e1" },
  { dx: 48, dy: -162, r: 2.2, delay: 3.66, c: "#fde047" },
  { dx: -16, dy: -118, r: 3.1, delay: 3.70, c: "#fbbf24" },
  { dx: 22, dy: -128, r: 2.9, delay: 3.74, c: "#94a3b8" },
  { dx: -38, dy: -168, r: 2.1, delay: 3.78, c: "#fef08a" },
  { dx: 14, dy: -176, r: 2.3, delay: 3.82, c: "#fb923c" },
  { dx: 74, dy: -86, r: 2.4, delay: 3.86, c: "#fde047" },
];

function SilhouetteDancer({
  x,
  y,
  scale,
  kind,
  phaseOffset = 0,
  shadowDx = 0,
}: {
  x: number;
  y: number;
  scale: number;
  kind: "warrior" | "wolf" | "chopper";
  phaseOffset?: 0 | 1;
  shadowDx?: number;
}) {
  return (
    <g transform={`translate(${x},${y}) scale(${scale})`} className="rk-nika-dancer-slot">
      {/* Long radial ground shadow cast outward away from the central bonfire */}
      {shadowDx !== 0 && (
        <ellipse
          cx={shadowDx}
          cy={26}
          rx={24}
          ry={4.5}
          fill="#07050c"
          opacity="0.58"
        />
      )}

      {/* Beat Pose A: Left high-knee 90-deg skank + arms pumped right */}
      <g className={`rk-nika-dancer-pose ${phaseOffset === 0 ? "is-beat-a" : "is-beat-b"}`}>
        {kind === "wolf" && (
          <>
            {/* Pointed upright sky-wolf ears, snout & bushy tail */}
            <polygon points="-5,-26 -8,-36 -1,-28" fill="#08060e" />
            <polygon points="3,-26 7,-36 6,-27" fill="#08060e" />
            <polygon points="-10,-21 -18,-19 -10,-16" fill="#08060e" />
            <path d="M5,4 Q18,0 21,-11 Q15,-2 8,8 Z" fill="#08060e" />
          </>
        )}
        {kind === "chopper" && (
          <>
            <ellipse cx="0" cy="-21" rx="8" ry="5" fill="#08060e" />
            <path d="M-7,-24 L-11,-30 M7,-24 L11,-30" stroke="#08060e" strokeWidth="2.4" />
          </>
        )}
        <circle cx="0" cy="-20" r={kind === "chopper" ? 6.5 : 6} fill="#08060e" />
        {/* Torso */}
        <line x1="0" y1="-14" x2="0" y2="5" stroke="#08060e" strokeWidth={kind === "wolf" ? 7 : 6} strokeLinecap="round" />
        {/* High-knee lifted front leg (90-degree Skypiea dance step!) + planted back leg */}
        <polyline points="0,4 -12,1 -12,13" fill="none" stroke="#08060e" strokeWidth="4.5" strokeLinecap="round" strokeLinejoin="round" />
        <polyline points="0,5 8,15 11,25" fill="none" stroke="#08060e" strokeWidth="4.5" strokeLinecap="round" strokeLinejoin="round" />
        {/* Rhythmic bent arms + festival sticks */}
        <polyline points="0,-10 -12,-14 -15,-22" fill="none" stroke="#08060e" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" />
        <polyline points="0,-10 11,-6 16,-14" fill="none" stroke="#08060e" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" />
        <line x1="-15" y1="-22" x2="-19" y2="-30" stroke="#08060e" strokeWidth="2" />
        <line x1="16" y1="-14" x2="21" y2="-22" stroke="#08060e" strokeWidth="2" />
      </g>

      {/* Beat Pose B: Right high-knee 90-deg skank + arms pumped left */}
      <g className={`rk-nika-dancer-pose ${phaseOffset === 0 ? "is-beat-b" : "is-beat-a"}`}>
        {kind === "wolf" && (
          <>
            <polygon points="-5,-28 -8,-38 -1,-30" fill="#08060e" />
            <polygon points="3,-28 7,-38 6,-29" fill="#08060e" />
            <polygon points="10,-23 18,-21 10,-18" fill="#08060e" />
            <path d="M-5,2 Q-18,-2 -21,-13 Q-15,-4 -8,6 Z" fill="#08060e" />
          </>
        )}
        {kind === "chopper" && (
          <>
            <ellipse cx="0" cy="-23" rx="8" ry="5" fill="#08060e" />
            <path d="M-7,-26 L-11,-32 M7,-26 L11,-32" stroke="#08060e" strokeWidth="2.4" />
          </>
        )}
        <circle cx="0" cy="-22" r={kind === "chopper" ? 6.5 : 6} fill="#08060e" />
        <line x1="0" y1="-16" x2="0" y2="3" stroke="#08060e" strokeWidth={kind === "wolf" ? 7 : 6} strokeLinecap="round" />
        <polyline points="0,2 12,-1 12,11" fill="none" stroke="#08060e" strokeWidth="4.5" strokeLinecap="round" strokeLinejoin="round" />
        <polyline points="0,3 -8,14 -11,24" fill="none" stroke="#08060e" strokeWidth="4.5" strokeLinecap="round" strokeLinejoin="round" />
        <polyline points="0,-12 12,-16 15,-24" fill="none" stroke="#08060e" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" />
        <polyline points="0,-12 -11,-8 -16,-16" fill="none" stroke="#08060e" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" />
        <line x1="15" y1="-24" x2="19" y2="-32" stroke="#08060e" strokeWidth="2" />
        <line x1="-16" y1="-16" x2="-21" y2="-24" stroke="#08060e" strokeWidth="2" />
      </g>
    </g>
  );
}

/**
 * Stage backdrop for Sun God Nika's Mythic match victory cinematic ("Bonfire Dance of Liberation" · 10.40s).
 * Renders behind both fighters (`z-index: 2`), containing the Skypiea starlit glade, back-half
 * silhouette dancers, stacked horizontal log-crib bonfire, roaring flame column, & towering smoke column.
 */
export function NikaBonfireStageBack({ side }: { side: Season2TargetSide }) {
  return (
    <div className={`rk-nika-arena is-target-${side}`} aria-hidden="true">
      <div className="rk-s2-mirror">
        <svg className="rk-s2-svg" viewBox="0 0 960 300" preserveAspectRatio="none">
          <defs>
            <linearGradient id="nikaNightSky" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#090817" />
              <stop offset="58%" stopColor="#17122b" />
              <stop offset="100%" stopColor="#2c1c29" />
            </linearGradient>
            <radialGradient id="nikaFirePool" cx="0.5" cy="0.72" r="0.48">
              <stop offset="0%" stopColor="#fde047" stopOpacity="0.76" />
              <stop offset="38%" stopColor="#f97316" stopOpacity="0.42" />
              <stop offset="75%" stopColor="#7c2d12" stopOpacity="0.18" />
              <stop offset="100%" stopColor="#090817" stopOpacity="0" />
            </radialGradient>
            <linearGradient id="nikaEarth" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#4a2e18" />
              <stop offset="45%" stopColor="#2e1c10" />
              <stop offset="100%" stopColor="#160d08" />
            </linearGradient>
            <linearGradient id="nikaSmokeGrad" x1="0" y1="1" x2="0" y2="0">
              <stop offset="0%" stopColor="#fed7aa" stopOpacity="0.62" />
              <stop offset="45%" stopColor="#cbd5e1" stopOpacity="0.46" />
              <stop offset="100%" stopColor="#94a3b8" stopOpacity="0.22" />
            </linearGradient>
          </defs>

          <rect width="960" height="208" fill="url(#nikaNightSky)" />

          {/* Starlit Skypiea night sky & giant Upper Yard vine silhouettes */}
          <g fill="#fef9c3" opacity="0.65">
            <circle cx="96" cy="34" r="1.5" />
            <circle cx="218" cy="22" r="1.8" />
            <circle cx="342" cy="44" r="1.3" />
            <circle cx="618" cy="28" r="1.6" />
            <circle cx="754" cy="40" r="1.4" />
            <circle cx="876" cy="24" r="1.8" />
          </g>
          <path d="M0,208 L0,64 Q48,92 64,208 Z M960,208 L960,54 Q908,88 892,208 Z" fill="#0d0b1a" />

          {/* Warm firelit clearing earth */}
          <rect y="208" width="960" height="92" fill="url(#nikaEarth)" />
          <rect width="960" height="300" fill="url(#nikaFirePool)" className="rk-nika-fire-glow" />

          {/* Back-half elliptical ring of pitch-black silhouette dancers BEHIND the bonfire (4.32s – 10.40s) */}
          <g className="rk-nika-back-dancers">
            <SilhouetteDancer x={364} y={196} scale={0.78} kind="warrior" phaseOffset={0} />
            <SilhouetteDancer x={422} y={202} scale={0.62} kind="chopper" phaseOffset={1} />
            <SilhouetteDancer x={538} y={197} scale={0.80} kind="wolf" phaseOffset={0} />
            <SilhouetteDancer x={598} y={196} scale={0.78} kind="warrior" phaseOffset={1} />
          </g>

          {/* Central Skypiea Stacked Timber Log-Crib Pyre + Roaring Flame + Towering Smoke Column */}
          <g className="rk-nika-bonfire">
            {/* Towering curling smoke column rising to top of frame */}
            <path
              d="M462,108 Q442,68 458,34 Q472,8 464,0 H504 Q494,20 508,48 Q518,78 498,108 Z"
              fill="url(#nikaSmokeGrad)"
              className="rk-nika-smoke"
            />
            {/* Outer roaring vermilion-orange flame tongues */}
            <path
              d="M432,208 Q418,164 446,134 Q448,158 466,108 Q480,78 492,114 Q504,92 514,132 Q538,156 528,208 Z"
              fill="#ea580c"
              className="rk-nika-flame-outer"
            />
            {/* Mid golden-amber flame body */}
            <path
              d="M442,208 Q434,172 456,148 Q464,166 476,122 Q488,102 496,136 Q508,124 516,208 Z"
              fill="#f59e0b"
              className="rk-nika-flame-mid"
            />
            {/* Incandescent cream-yellow inner heart */}
            <path
              d="M452,208 Q450,180 468,158 Q478,138 488,162 Q502,152 506,208 Z"
              fill="#fef08a"
              className="rk-nika-flame-core"
            />

            {/* Stacked horizontal log-crib pyre with glowing fire gaps between logs */}
            <rect x="438" y="206" width="84" height="38" fill="#fde047" opacity="0.88" />
            {[206, 215, 224, 233, 241].map((ly, idx) => (
              <g key={ly}>
                <rect
                  x={434 - (idx % 2) * 3}
                  y={ly}
                  width={92 + (idx % 2) * 6}
                  height="6.5"
                  rx="2"
                  fill={idx % 2 === 0 ? "#241208" : "#3b1d0c"}
                  stroke="#090605"
                  strokeWidth="1.4"
                />
                {/* Cross-stacked log ends */}
                <circle cx={438} cy={ly + 3.2} r="3.2" fill="#7c2d12" stroke="#090605" strokeWidth="1" />
                <circle cx={522} cy={ly + 3.2} r="3.2" fill="#7c2d12" stroke="#090605" strokeWidth="1" />
              </g>
            ))}
          </g>
        </svg>
      </div>
    </div>
  );
}

/**
 * Foreground parabolic toss wake, central bonfire plunge eruption, front-half silhouette dancers
 * with outward radial shadows, & 125 BPM "DON-DO-TO-TO" liberation glyphs (`z-index: 7`).
 */
export function NikaBonfireImpactFx({ side }: { side: Season2TargetSide }) {
  return (
    <div className={`rk-nika-fx is-target-${side}`} aria-hidden="true">
      <div className="rk-s2-mirror">
        <svg className="rk-s2-svg" viewBox="0 0 960 300" preserveAspectRatio="none">
          {/* Playful parabolic rubber toss arc from opponent pedestal into central bonfire (2.68s – 3.55s) */}
          <path
            d="M748,136 Q618,22 480,184"
            fill="none"
            stroke="#fef08a"
            strokeWidth="4"
            strokeDasharray="10 8"
            className="rk-nika-toss-arc"
          />

          {/* Central Bonfire Plunge Fireball & Spark Eruption at 3.45s */}
          <g className="rk-nika-plunge-burst">
            <circle cx="480" cy="176" r="68" fill="#fb923c" opacity="0.55" />
            <circle cx="480" cy="176" r="44" fill="#fef08a" opacity="0.85" />
            <ellipse cx="480" cy="134" rx="76" ry="18" fill="none" stroke="#fed7aa" strokeWidth="5" />
          </g>
          <g className="rk-nika-ember-spiral">
            {BONFIRE_EMBERS.map((m, idx) => (
              <circle
                key={idx}
                cx={480 + m.dx * 0.25}
                cy={192 + m.dy * 0.15}
                r={m.r}
                fill={m.c}
                className="rk-nika-mote"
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

          {/* Front-half silhouette dancers in front of bonfire casting radial outward shadows (4.32s – 10.40s) */}
          <g className="rk-nika-front-dancers">
            <SilhouetteDancer x={236} y={232} scale={1.12} kind="warrior" phaseOffset={1} shadowDx={-22} />
            <SilhouetteDancer x={318} y={238} scale={1.08} kind="wolf" phaseOffset={0} shadowDx={-16} />
            <SilhouetteDancer x={642} y={238} scale={1.08} kind="warrior" phaseOffset={1} shadowDx={16} />
            <SilhouetteDancer x={724} y={232} scale={1.14} kind="wolf" phaseOffset={0} shadowDx={22} />
          </g>
        </svg>
      </div>

      {/* Diegetic 125 BPM "DON-DO-TO-TO" Drums of Liberation rhythmic pulse badges */}
      <div className="rk-nika-drums" aria-hidden="true">
        <span className="rk-nika-drum d1">DON!</span>
        <span className="rk-nika-drum d2">DO!</span>
        <span className="rk-nika-drum d3">TO!</span>
        <span className="rk-nika-drum d4">TO!</span>
      </div>

      <div className="rk-s2-callout is-nika-intro">
        <span className="rk-s2-callout-sub">WARRIOR OF LIBERATION · SUN GOD NIKA</span>
        <span className="rk-s2-callout-main">LIGHT THE FESTIVAL PYRE!</span>
      </div>
      <div className="rk-s2-callout is-nika-dance">
        <span className="rk-s2-callout-sub">DRUMS OF LIBERATION · DON-DO-TO-TO</span>
        <span className="rk-s2-callout-main">BONFIRE OF LIBERATION!</span>
      </div>
    </div>
  );
}
