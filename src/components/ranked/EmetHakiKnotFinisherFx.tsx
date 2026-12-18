"use client";

export type Season2TargetSide = "left" | "right";

const DUST_MOTES: ReadonlyArray<{ dx: number; dy: number; r: number; delay: number; c: string }> = [
  { dx: -42, dy: -68, r: 3.2, delay: 6.82, c: "#fb7185" },
  { dx: -18, dy: -94, r: 2.6, delay: 6.88, c: "#fda4af" },
  { dx: 12, dy: -86, r: 3.4, delay: 6.85, c: "#f43f5e" },
  { dx: 38, dy: -74, r: 2.8, delay: 6.92, c: "#1f0910" },
  { dx: 64, dy: -52, r: 3.0, delay: 6.96, c: "#fb7185" },
  { dx: -56, dy: -36, r: 2.4, delay: 7.02, c: "#33101c" },
  { dx: 52, dy: -98, r: 2.5, delay: 7.06, c: "#fda4af" },
  { dx: -26, dy: -54, r: 3.1, delay: 7.10, c: "#fb7185" },
  { dx: 24, dy: -62, r: 2.9, delay: 7.14, c: "#1f0910" },
  { dx: 74, dy: -30, r: 2.2, delay: 7.18, c: "#fda4af" },
  { dx: -10, dy: -112, r: 2.4, delay: 7.22, c: "#f43f5e" },
  { dx: 30, dy: -118, r: 2.0, delay: 7.26, c: "#fb7185" },
  { dx: -34, dy: -22, r: 2.8, delay: 7.30, c: "#4c1d2e" },
  { dx: 44, dy: -18, r: 2.6, delay: 7.34, c: "#fb7185" },
  { dx: -8, dy: -44, r: 3.0, delay: 7.38, c: "#fda4af" },
  { dx: 18, dy: -34, r: 2.5, delay: 7.42, c: "#1f0910" },
];

/**
 * Stage backdrop for Emet's Legendary match victory cinematic ("Joy Boy's Haki Knot" · 10.20s).
 * Renders behind both fighters (`z-index: 2`).
 */
export function EmetHakiKnotStageBack({ side }: { side: Season2TargetSide }) {
  return (
    <div className={`rk-emet-arena is-target-${side}`} aria-hidden="true">
      <div className="rk-s2-mirror">
        <svg className="rk-s2-svg" viewBox="0 0 960 300" preserveAspectRatio="none">
          <defs>
            <linearGradient id="emetSky" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#07050d" />
              <stop offset="52%" stopColor="#170c1c" />
              <stop offset="100%" stopColor="#2c1224" />
            </linearGradient>
            <radialGradient id="emetFurnaceGlow" cx="0.22" cy="0.64" r="0.34">
              <stop offset="0%" stopColor="#fb7185" stopOpacity="0.62" />
              <stop offset="45%" stopColor="#9f1239" stopOpacity="0.26" />
              <stop offset="100%" stopColor="#07050d" stopOpacity="0" />
            </radialGradient>
            <linearGradient id="emetFloor" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#27202b" />
              <stop offset="40%" stopColor="#1b1620" />
              <stop offset="100%" stopColor="#0d0a12" />
            </linearGradient>
          </defs>

          <rect width="960" height="212" fill="url(#emetSky)" />

          {/* Distant Void Century cyclopean stone ruins & rusted ancient cogs */}
          <g fill="#120b18" stroke="#2d1d33" strokeWidth="1.5">
            <polygon points="48,212 64,126 112,126 126,212" />
            <polygon points="146,212 158,154 198,148 206,212" />
            <polygon points="682,212 702,134 752,140 766,212" />
            <polygon points="818,212 834,118 892,124 912,212" />
            <circle cx="332" cy="198" r="38" fill="#100915" />
            <circle cx="332" cy="198" r="18" fill="#1b0f22" />
            <circle cx="614" cy="204" r="30" fill="#100915" />
          </g>

          {/* Cracked ancient stone arena floor */}
          <rect y="212" width="960" height="88" fill="url(#emetFloor)" />
          <line x1="0" y1="212" x2="960" y2="212" stroke="#584359" strokeWidth="2.5" />

          {/* Warm crimson-gold ancient core glow radiating as Emet's chest hatch opens */}
          <rect width="960" height="300" fill="url(#emetFurnaceGlow)" className="rk-emet-core-glow" />

          {/* Pressurized boiler steam plumes venting from Emet's unlatched chest (1.80s – 3.30s) */}
          <g className="rk-emet-steam">
            <ellipse cx="164" cy="186" rx="28" ry="12" fill="#e2e8f0" opacity="0.45" />
            <ellipse cx="142" cy="174" rx="22" ry="14" fill="#cbd5e1" opacity="0.32" />
            <ellipse cx="260" cy="186" rx="28" ry="12" fill="#e2e8f0" opacity="0.45" />
            <ellipse cx="282" cy="174" rx="22" ry="14" fill="#cbd5e1" opacity="0.32" />
          </g>

          {/* Obsidian-crimson Conqueror's Haki ground fissure carved from Emet to opponent (6.42s – 10.20s) */}
          <g className="rk-emet-ground-fissure">
            <polygon
              points="206,254 342,246 498,258 648,248 796,258 764,268 628,260 486,270 336,258 202,264"
              fill="#120308"
              stroke="#fb7185"
              strokeWidth="2"
            />
            <polyline
              points="212,258 340,252 492,263 640,253 778,262"
              fill="none"
              stroke="#fecdd3"
              strokeWidth="1.6"
            />
          </g>
        </svg>
      </div>
    </div>
  );
}

/**
 * Foreground Haki Knot prop, multi-ring Conqueror's Haki shockwaves, black-crimson Kokusen
 * lightning, and opponent energy-dust dissolution (`z-index: 7`).
 */
export function EmetHakiKnotImpactFx({ side }: { side: Season2TargetSide }) {
  return (
    <div className={`rk-emet-fx is-target-${side}`} aria-hidden="true">
      <div className="rk-emet-tint" />
      <div className="rk-s2-mirror">
        <svg className="rk-s2-svg" viewBox="0 0 960 300" preserveAspectRatio="none">
          {/* Physical Joy Boy Braided Rope & Knot prop synchronized to Emet's gauntlets (3.70s – 6.40s) */}
          <g className="rk-emet-knot-intact">
            {/* Braided rope ends gripped between Emet's two giant bell gauntlets */}
            <line x1="172" y1="198" x2="252" y2="198" stroke="#0c0a09" strokeWidth="8" strokeLinecap="round" />
            <line x1="174" y1="198" x2="250" y2="198" stroke="#f8fafc" strokeWidth="4.5" strokeLinecap="round" strokeDasharray="6 3" />
            {/* Sacred central braided Joy Boy knot */}
            <rect x="202" y="190" width="20" height="16" rx="4" fill="#0c0a09" />
            <rect x="204" y="192" width="16" height="12" rx="3" fill="#fffbeb" />
            <line x1="208" y1="192" x2="210" y2="204" stroke="#cbd5e1" strokeWidth="2" />
            <line x1="214" y1="192" x2="216" y2="204" stroke="#cbd5e1" strokeWidth="2" />
          </g>

          {/* Preliminary leaking Haki sparks as the rope pulls taut (5.60s – 6.40s) */}
          <g className="rk-emet-knot-sparks">
            <polyline points="212,198 194,174 204,162 184,144" fill="none" stroke="#140308" strokeWidth="5" />
            <polyline points="212,198 194,174 204,162 184,144" fill="none" stroke="#fb7185" strokeWidth="2" />
            <polyline points="212,198 232,176 224,164 244,146" fill="none" stroke="#140308" strokeWidth="5" />
            <polyline points="212,198 232,176 224,164 244,146" fill="none" stroke="#fb7185" strokeWidth="2" />
          </g>

          {/* Snapped twin rope halves whipping outward when the knot breaks at 6.40s! */}
          <g className="rk-emet-knot-snapped">
            <path d="M150,196 Q172,186 194,198" fill="none" stroke="#0c0a09" strokeWidth="7" strokeLinecap="round" />
            <path d="M152,196 Q172,186 194,198" fill="none" stroke="#f8fafc" strokeWidth="4" strokeLinecap="round" />
            <path d="M230,198 Q252,186 274,196" fill="none" stroke="#0c0a09" strokeWidth="7" strokeLinecap="round" />
            <path d="M230,198 Q252,186 272,196" fill="none" stroke="#f8fafc" strokeWidth="4" strokeLinecap="round" />
          </g>

          {/* Expanding 800-Year Joy Boy Conqueror's Haki Radial Rings (6.40s – 8.80s) */}
          <g className="rk-emet-haki-rings">
            <circle cx="212" cy="196" r="620" fill="none" stroke="#140308" strokeWidth="18" className="rk-emet-ring r1" />
            <circle cx="212" cy="196" r="620" fill="none" stroke="#f43f5e" strokeWidth="6" className="rk-emet-ring r1" />
            <circle cx="212" cy="196" r="620" fill="none" stroke="#140308" strokeWidth="14" className="rk-emet-ring r2" />
            <circle cx="212" cy="196" r="620" fill="none" stroke="#fb7185" strokeWidth="4.5" className="rk-emet-ring r2" />
            <circle cx="212" cy="196" r="620" fill="none" stroke="#fecdd3" strokeWidth="3" className="rk-emet-ring r3" />
          </g>

          {/* Sweeping Black-Cored Crimson Kokusen Lightning Bolts tearing across the stage */}
          <g className="rk-emet-kokusen">
            <polyline
              points="212,196 312,148 386,174 494,118 592,158 688,112 758,188"
              fill="none"
              stroke="#090205"
              strokeWidth="12"
              strokeLinejoin="miter"
            />
            <polyline
              points="212,196 312,148 386,174 494,118 592,158 688,112 758,188"
              fill="none"
              stroke="#fb7185"
              strokeWidth="4.5"
              strokeLinejoin="miter"
            />
            <polyline
              points="212,196 334,218 442,188 564,226 668,182 752,208"
              fill="none"
              stroke="#090205"
              strokeWidth="10"
            />
            <polyline
              points="212,196 334,218 442,188 564,226 668,182 752,208"
              fill="none"
              stroke="#fda4af"
              strokeWidth="3.5"
            />
            <polyline
              points="494,118 542,64 612,42"
              fill="none"
              stroke="#fb7185"
              strokeWidth="3"
            />
          </g>

          {/* Opponent Energy-Dust Dissolution & Settling Ash Mound at x=748 */}
          <g className="rk-emet-ash-pile">
            <ellipse cx="748" cy="262" rx="38" ry="8" fill="#170d14" />
            <ellipse cx="748" cy="261" rx="24" ry="5" fill="#3f2432" />
            <ellipse cx="748" cy="260" rx="12" ry="2.5" fill="#fb7185" opacity="0.55" />
          </g>
          <g className="rk-emet-dust-cloud">
            {DUST_MOTES.map((m, idx) => (
              <circle
                key={idx}
                cx={748 + m.dx * 0.35}
                cy={218 + m.dy * 0.25}
                r={m.r}
                fill={m.c}
                className="rk-emet-mote"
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
        </svg>
      </div>

      {/* Un-mirrored crisp typography callouts */}
      <div className="rk-s2-callout is-emet-intro">
        <span className="rk-s2-callout-sub">ANCIENT IRON GIANT · EMET</span>
        <span className="rk-s2-callout-main">800-YEAR SEAL UNLATCHED</span>
      </div>
      <div className="rk-s2-callout is-emet-burst">
        <span className="rk-s2-callout-sub">SUPREME KING HAKI UNLEASHED</span>
        <span className="rk-s2-callout-main">JOY BOY&apos;S HAKI KNOT!</span>
      </div>
    </div>
  );
}
