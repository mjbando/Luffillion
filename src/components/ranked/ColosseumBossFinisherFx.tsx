"use client";

import {
  COLOSSEUM_BARRIER_FINISHER,
  COLOSSEUM_HADOU_FINISHER,
  COLOSSEUM_HAKUBA_FINISHER,
  COLOSSEUM_KING_PUNCH_FINISHER,
  COLOSSEUM_THOR_FINISHER,
  type NewColosseumBossFinisherId,
} from "@/data/colosseum-gladiators";

export type ColosseumFinisherSide = "left" | "right";

interface FinisherTheme {
  slug: "thor" | "king" | "barrier" | "hakuba" | "hadou";
  skyTop: string;
  skyMid: string;
  skyBot: string;
  coreGlow: string;
  ringFloorTop: string;
  ringFloorBot: string;
  primary: string;
  secondary: string;
  accent: string;
  chargeSub: string;
  chargeMain: string;
  koTop: string;
  koMain: string;
  koSub: string;
}

const THEMES: Record<NewColosseumBossFinisherId, FinisherTheme> = {
  [COLOSSEUM_THOR_FINISHER]: {
    slug: "thor",
    skyTop: "#020617",
    skyMid: "#0c1938",
    skyBot: "#3b0a2a",
    coreGlow: "#38bdf8",
    ringFloorTop: "#e7d3b0",
    ringFloorBot: "#6b482b",
    primary: "#38bdf8",
    secondary: "#f43f5e",
    accent: "#fef08a",
    chargeSub: "★ GLADIATOR #0556 · GEAR THIRD + BUSOSHOKU KOKA ★",
    chargeMain: "BONE BALLOON · UPPER-ATMOS THUNDER",
    koTop: "★ CORRIDA COLOSSEUM CHAMPION · GOMU GOMU NO ★",
    koMain: "THOR ELEPHANT GUN!!",
    koSub: "ARENA-SPLITTING SKY THUNDER GIANT HAKI FIST",
  },
  [COLOSSEUM_KING_PUNCH_FINISHER]: {
    slug: "king",
    skyTop: "#0c0204",
    skyMid: "#450a0a",
    skyBot: "#9a3412",
    coreGlow: "#fbbf24",
    ringFloorTop: "#fde68a",
    ringFloorBot: "#7c2d12",
    primary: "#facc15",
    secondary: "#ef4444",
    accent: "#ffffff",
    chargeSub: "★ PRODENCE FIGHTING KING · FULL 1-HOUR WARM-UP ★",
    chargeMain: "YONKO-FELLING SOVEREIGN PRESSURE",
    koTop: "★ BLOCK B ROYAL SOVEREIGN · FULL POWER ★",
    koMain: "KING PUNCH!!",
    koSub: "STADIUM-OBLITERATING GOLDEN SHOCKWAVE CANNON",
  },
  [COLOSSEUM_BARRIER_FINISHER]: {
    slug: "barrier",
    skyTop: "#021410",
    skyMid: "#064e3b",
    skyBot: "#0f3d3e",
    coreGlow: "#34d399",
    ringFloorTop: "#d1fae5",
    ringFloorBot: "#115e59",
    primary: "#34d399",
    secondary: "#22d3ee",
    accent: "#ecfeff",
    chargeSub: "★ BARTO CLUB CAPTAIN · BARI BARI NO MI ★",
    chargeMain: "FINGERS CROSSED · UNBREAKABLE FORTRESS",
    koTop: "★ HOMAGE GOD FIST · BARI BARI NO PISTOL ★",
    koMain: "BARRIER CRASH!!",
    koSub: "SUPERSONIC EMERALD HONEYCOMB BULLDOZER",
  },
  [COLOSSEUM_HAKUBA_FINISHER]: {
    slug: "hakuba",
    skyTop: "#03020d",
    skyMid: "#171238",
    skyBot: "#3b0764",
    coreGlow: "#7dd3fc",
    ringFloorTop: "#cbd5e1",
    ringFloorBot: "#1e1b4b",
    primary: "#7dd3fc",
    secondary: "#c084fc",
    accent: "#f43f5e",
    chargeSub: "★ CAVENDISH FALLS ASLEEP · WIND OF ROMMEL ★",
    chargeMain: "DEMONIC HAKUBA AWAKENS",
    koTop: "★ MEITO DURANDAL · SUPERSONIC WHIRLWIND ★",
    koMain: "KAMAITACHI!!",
    koSub: "SIXTEEN DELAYED VACUUM BLADES OF ROMMEL",
  },
  [COLOSSEUM_HADOU_FINISHER]: {
    slug: "hadou",
    skyTop: "#06010f",
    skyMid: "#2e1065",
    skyBot: "#4a044e",
    coreGlow: "#c084fc",
    ringFloorTop: "#e9d5ff",
    ringFloorBot: "#3b0764",
    primary: "#c084fc",
    secondary: "#fb7185",
    accent: "#fef08a",
    chargeSub: "★ BLACKBEARD 1ST SHIP CAPTAIN · BLOCK A WINNER ★",
    chargeMain: "WIIIIHAHAHA · SURGE ELBOW TURBINE",
    koTop: "★ CHAMPION JESUS BURGESS · BUSOSHOKU VORTEX ★",
    koMain: "HADOU ELBOW!!",
    koSub: "STADIUM-PIERCING HELICAL HAKI SHOCK CANNON",
  },
};

export function ColosseumBossStageBack({
  finisher,
  side,
}: {
  finisher: NewColosseumBossFinisherId;
  side: ColosseumFinisherSide;
}) {
  const t = THEMES[finisher];
  const uid = `cb-${t.slug}-${side}`;
  return (
    <div className={`rk-colboss-arena is-${t.slug} is-target-${side}`} aria-hidden>
      <div className="rk-colboss-mirror">
        <svg className="rk-colboss-arena-svg" viewBox="0 0 960 300" preserveAspectRatio="none">
          <defs>
            <linearGradient id={`${uid}-sky`} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor={t.skyTop} />
              <stop offset="55%" stopColor={t.skyMid} />
              <stop offset="100%" stopColor={t.skyBot} />
            </linearGradient>
            <radialGradient id={`${uid}-glow`} cx="0.54" cy="0.28" r="0.62">
              <stop offset="0%" stopColor={t.coreGlow} stopOpacity="0.62" />
              <stop offset="52%" stopColor={t.secondary} stopOpacity="0.26" />
              <stop offset="100%" stopColor={t.skyTop} stopOpacity="0" />
            </radialGradient>
            <linearGradient id={`${uid}-ring`} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor={t.ringFloorTop} />
              <stop offset="38%" stopColor={t.ringFloorBot} />
              <stop offset="100%" stopColor="#07040e" />
            </linearGradient>
            <linearGradient id={`${uid}-beam`} x1="0" y1="0" x2="1" y2="0">
              <stop offset="0%" stopColor="#ffffff" stopOpacity="0.98" />
              <stop offset="28%" stopColor={t.primary} stopOpacity="0.95" />
              <stop offset="72%" stopColor={t.secondary} stopOpacity="0.88" />
              <stop offset="100%" stopColor={t.secondary} stopOpacity="0.15" />
            </linearGradient>
            <radialGradient id={`${uid}-fist`} cx="0.35" cy="0.32" r="0.68">
              <stop offset="0%" stopColor="#ffffff" />
              <stop offset="22%" stopColor="#fb7185" />
              <stop offset="55%" stopColor="#31102f" />
              <stop offset="100%" stopColor="#09040f" />
            </radialGradient>
          </defs>

          {/* Cataclysmic Dressrosa Corrida Colosseum Sky */}
          <rect x="0" y="0" width="960" height="202" fill={`url(#${uid}-sky)`} />
          <rect x="0" y="0" width="960" height="202" fill={`url(#${uid}-glow)`} />

          {/* Multi-Tiered Roman Corrida Colosseum Arched Stands & Banners */}
          <g opacity="0.82">
            <rect x="0" y="88" width="960" height="106" fill="#170d21" />
            <rect x="0" y="88" width="960" height="8" fill="#2a173b" />
            {Array.from({ length: 12 }, (_, i) => {
              const ax = 14 + i * 79;
              return (
                <g key={i}>
                  <path
                    d={`M${ax},188 L${ax},128 Q${ax + 28},100 ${ax + 56},128 L${ax + 56},188 Z`}
                    fill="#08040f"
                    stroke={t.primary}
                    strokeOpacity="0.34"
                    strokeWidth="1.6"
                  />
                  <path
                    d={`M${ax + 10},88 L${ax + 10},68 Q${ax + 28},54 ${ax + 46},68 L${ax + 46},88 Z`}
                    fill="#0c0616"
                    stroke={t.secondary}
                    strokeOpacity="0.24"
                    strokeWidth="1.2"
                  />
                </g>
              );
            })}
            <line x1="0" y1="88" x2="960" y2="88" stroke={t.primary} strokeOpacity="0.55" strokeWidth="2.5" />
          </g>

          {/* Fighting Fish Moat & Paved Stone Colosseum Ring */}
          <rect x="0" y="185" width="960" height="15" fill="#0369a1" opacity="0.85" />
          <line x1="0" y1="188" x2="960" y2="188" stroke="#7dd3fc" strokeOpacity="0.55" strokeWidth="1.5" />
          <polygon points="34,196 926,196 960,300 0,300" fill={`url(#${uid}-ring)`} />
          <line x1="26" y1="196" x2="934" y2="196" stroke="#ffffff" strokeOpacity="0.88" strokeWidth="2.8" />
          <g opacity="0.28" stroke="#ffffff" strokeWidth="1.5">
            <line x1="175" y1="196" x2="64" y2="300" />
            <line x1="335" y1="196" x2="282" y2="300" />
            <line x1="480" y1="196" x2="480" y2="300" />
            <line x1="625" y1="196" x2="678" y2="300" />
            <line x1="785" y1="196" x2="896" y2="300" />
            <line x1="18" y1="232" x2="942" y2="232" strokeOpacity="0.45" />
            <line x1="6" y1="268" x2="954" y2="268" strokeOpacity="0.45" />
          </g>

          {/* ACT I: Attacker Ground Shockwave & Levitating Stone Pebbles */}
          <g className="rk-colboss-charge-ring">
            <ellipse cx="188" cy="240" rx="108" ry="26" fill="none" stroke={t.secondary} strokeWidth="3.5" strokeDasharray="18 8" />
            <ellipse cx="188" cy="240" rx="82" ry="19" fill="none" stroke={t.primary} strokeWidth="5" />
            <ellipse cx="188" cy="240" rx="50" ry="11" fill="none" stroke="#ffffff" strokeWidth="3" />
          </g>
          <g className="rk-cb-pebbles" fill={t.accent} stroke="#090514" strokeWidth="1.5">
            <polygon points="118,226 126,218 132,226 124,231" />
            <polygon points="148,236 155,229 160,237" />
            <polygon points="224,232 234,224 238,233 228,237" />
            <polygon points="256,222 264,215 269,223" />
          </g>

          {/* ==============================================================
              1. CHAMPION LUCY — GOMU GOMU NO THOR ELEPHANT GUN!
             ============================================================== */}
          {finisher === COLOSSEUM_THOR_FINISHER && (
            <>
              {/* Boiling Storm Supercell + Flickering Upper-Atmosphere Lightning */}
              <g className="rk-cb-storm-canopy">
                <path
                  d="M0,0 L960,0 L960,64 Q830,98 700,56 Q560,104 420,58 Q280,96 140,54 Q60,82 0,56 Z"
                  fill="#020617"
                  opacity="0.95"
                />
                <ellipse cx="420" cy="34" rx="155" ry="30" fill="#0ea5e9" opacity="0.28" />
                <ellipse cx="420" cy="30" rx="84" ry="16" fill="#e0f2fe" opacity="0.42" />
                <polyline points="220,16 268,48 248,62 316,92" fill="none" stroke="#38bdf8" strokeWidth="3.5" />
                <polyline points="580,14 532,46 558,62 496,96" fill="none" stroke="#f43f5e" strokeWidth="3.5" />
              </g>
              {/* Blinding Sky-Launch Thunder Pillar */}
              <g className="rk-colboss-launch-pillar">
                <rect x="156" y="0" width="64" height="242" fill="#0284c7" opacity="0.42" />
                <rect x="170" y="0" width="36" height="242" fill="#38bdf8" opacity="0.78" />
                <rect x="180" y="0" width="16" height="242" fill="#ffffff" opacity="0.96" />
                <polyline points="164,236 198,176 172,126 206,66 178,6" fill="none" stroke="#fef08a" strokeWidth="4" />
              </g>
              {/* Progressive Sky-Splitting Thunder-Haki Meteor Wake Behind Lucy! */}
              <g className="rk-colboss-wake">
                <line className="rk-colboss-wake-line" x1="380" y1="-28" x2="772" y2="206" stroke="#e11d48" strokeWidth="58" strokeLinecap="round" opacity="0.46" />
                <line className="rk-colboss-wake-line" x1="380" y1="-28" x2="772" y2="206" stroke="#38bdf8" strokeWidth="32" strokeLinecap="round" opacity="0.88" />
                <line className="rk-colboss-wake-line" x1="380" y1="-28" x2="772" y2="206" stroke="#ffffff" strokeWidth="12" strokeLinecap="round" />
                <path className="rk-colboss-wake-line" d="M392,-16 Q510,18 548,96 T772,206" fill="none" stroke="#fef08a" strokeWidth="6" />
                <path className="rk-colboss-wake-line" d="M372,-10 Q462,88 612,102 T772,206" fill="none" stroke="#fb7185" strokeWidth="6" />
              </g>
              {/* Split Corrida Colosseum Chasm Flooded by Fighting Fish Waters! */}
              <g className="rk-colboss-aftermath">
                <polygon points="712,196 828,196 908,300 638,300" fill="#041e30" stroke="#38bdf8" strokeWidth="4" />
                <polygon points="742,196 798,196 848,300 698,300" fill="#0ea5e9" opacity="0.58" />
                <polygon points="758,196 782,196 808,300 738,300" fill="#e0f2fe" opacity="0.75" />
                {/* Twin high-pressure water geysers */}
                <polygon points="718,196 694,88 732,126 740,196" fill="#bae6fd" opacity="0.78" />
                <polygon points="818,196 846,84 804,124 796,196" fill="#bae6fd" opacity="0.78" />
              </g>
            </>
          )}

          {/* ==============================================================
              2. DIAMOND BOSS ELIZABELLO II — FULL-POWER KING PUNCH!
             ============================================================== */}
          {finisher === COLOSSEUM_KING_PUNCH_FINISHER && (
            <>
              {/* ACT II: 1-Hour Warm-Up Golden Vacuum Singularity Imploding Into His Fist! */}
              <g className="rk-cb-implode-ring">
                <circle cx="196" cy="188" r="118" fill="none" stroke="#ef4444" strokeWidth="4" strokeDasharray="16 10" />
                <circle cx="196" cy="188" r="86" fill="none" stroke="#facc15" strokeWidth="6" />
                <circle cx="196" cy="188" r="52" fill="#fde047" fillOpacity="0.38" stroke="#ffffff" strokeWidth="4" />
                <line x1="68" y1="120" x2="176" y2="178" stroke="#fef08a" strokeWidth="3.5" />
                <line x1="82" y1="252" x2="176" y2="198" stroke="#ef4444" strokeWidth="3.5" />
                <line x1="312" y1="118" x2="216" y2="176" stroke="#fef08a" strokeWidth="3.5" />
                <line x1="316" y1="254" x2="216" y2="198" stroke="#ef4444" strokeWidth="3.5" />
              </g>
              {/* ACT III: Triple Mach Vapor Cones + Stadium-Obliterating Sovereign Plasma Beam! */}
              <g className="rk-colboss-beam-corridor">
                <polygon points="214,174 960,46 960,300 214,224" fill="#dc2626" opacity="0.62" />
                <polygon points="218,182 960,84 960,292 218,216" fill={`url(#${uid}-beam)`} />
                <polygon points="222,190 960,134 960,248 222,208" fill="#ffffff" opacity="0.96" />
                {/* Triple Supersonic Mach Shock-Rings */}
                <ellipse cx="292" cy="198" rx="18" ry="56" fill="none" stroke="#ffffff" strokeWidth="6" />
                <ellipse cx="458" cy="196" rx="26" ry="82" fill="none" stroke="#fef08a" strokeWidth="6" />
                <ellipse cx="636" cy="194" rx="34" ry="108" fill="none" stroke="#ef4444" strokeWidth="6" />
                {/* Spiraling Black-Red Sovereign Lightning */}
                <path d="M230,196 Q380,108 520,214 T820,148 L960,192" fill="none" stroke="#090208" strokeWidth="9" />
                <path d="M230,196 Q380,108 520,214 T820,148 L960,192" fill="none" stroke="#fde047" strokeWidth="3.5" />
                <path d="M236,202 Q390,276 548,162 T844,238 L960,186" fill="none" stroke="#ef4444" strokeWidth="5" />
              </g>
              {/* Scorched Molten Sovereign Trench + Collapsed Stadium Wall */}
              <g className="rk-colboss-aftermath">
                <polygon points="228,214 960,192 960,294 228,252" fill="#2c0505" stroke="#facc15" strokeWidth="3.5" />
                <polygon points="250,224 960,210 960,272 250,242" fill="#f97316" opacity="0.62" />
                <polygon points="270,230 960,224 960,254 270,236" fill="#fef08a" opacity="0.82" />
              </g>
            </>
          )}

          {/* ==============================================================
              3. DIAMOND BOSS BARTOLOMEO — BARI BARI NO PISTOL: BARRIER CRASH!
             ============================================================== */}
          {finisher === COLOSSEUM_BARRIER_FINISHER && (
            <>
              {/* ACT II: Interlocking Emerald Honeycomb Matrix Materializing */}
              <g className="rk-colboss-launch-pillar">
                {[
                  [268, 92], [298, 74], [298, 110], [268, 128], [298, 146], [268, 164], [298, 182], [268, 200],
                ].map(([hx, hy], idx) => (
                  <polygon
                    key={idx}
                    points={`${hx},${hy - 18} ${hx + 20},${hy - 9} ${hx + 20},${hy + 9} ${hx},${hy + 18} ${hx - 20},${hy + 9} ${hx - 20},${hy - 9}`}
                    fill="#34d399"
                    fillOpacity="0.46"
                    stroke="#ecfeff"
                    strokeWidth="2.8"
                  />
                ))}
              </g>
              {/* ACT III: Towering 3D Crystalline Emerald Fortress Wall Physically Bulldozing Stage! */}
              <g className="rk-colboss-beam-corridor">
                <polygon points="256,82 790,62 806,258 256,248" fill={`url(#${uid}-beam)`} opacity="0.68" />
                <line x1="256" y1="96" x2="790" y2="78" stroke="#ecfeff" strokeWidth="4" />
                <line x1="256" y1="168" x2="796" y2="164" stroke="#67e8f9" strokeWidth="3.5" />
                <line x1="256" y1="242" x2="804" y2="252" stroke="#ecfeff" strokeWidth="4" />
              </g>
              <g className="rk-cb-bulldoze-wall">
                {/* 3D Emerald Honeycomb Monolith */}
                <polygon points="256,56 306,40 324,250 268,264" fill="#10b981" fillOpacity="0.72" stroke="#ffffff" strokeWidth="4.5" />
                <polygon points="306,40 330,52 346,240 324,250" fill="#67e8f9" fillOpacity="0.82" stroke="#ffffff" strokeWidth="3.5" />
                {/* Internal Honeycomb Lattice + Specular Glints */}
                <polyline points="264,92 296,80 318,96 294,116 266,108" fill="none" stroke="#ecfeff" strokeWidth="2.5" />
                <polyline points="268,148 302,136 324,152 300,172 270,164" fill="none" stroke="#ecfeff" strokeWidth="2.5" />
                <polyline points="272,204 306,192 328,208 304,228 274,220" fill="none" stroke="#ecfeff" strokeWidth="2.5" />
                <line x1="266" y1="64" x2="314" y2="236" stroke="#ffffff" strokeOpacity="0.75" strokeWidth="5" />
              </g>
              {/* Glowing Stamped Emerald Hexagonal Seal & Crushed Floor */}
              <g className="rk-colboss-aftermath">
                <ellipse cx="776" cy="238" rx="112" ry="30" fill="#022c22" stroke="#6ee7b7" strokeWidth="4" />
                <polygon points="704,238 740,218 812,218 848,238 812,258 740,258" fill="#10b981" fillOpacity="0.38" stroke="#ecfeff" strokeWidth="3" />
                <polygon points="752,96 804,82 820,248 760,258" fill="#34d399" fillOpacity="0.35" stroke="#a7f3d0" strokeWidth="3" />
              </g>
            </>
          )}

          {/* ==============================================================
              4. DIAMOND BOSS CAVENDISH / HAKUBA — KAMAITACHI OF ROMMEL!
             ============================================================== */}
          {finisher === COLOSSEUM_HAKUBA_FINISHER && (
            <>
              {/* Blood-Ringed Rommel Crescent Moon + Giant Demonic Hakuba Split-Eye Silhouette! */}
              <circle cx="776" cy="48" r="29" fill="#f43f5e" opacity="0.45" />
              <circle cx="776" cy="48" r="24" fill="#e0f2fe" opacity="0.92" />
              <circle cx="787" cy="41" r="21" fill={t.skyTop} />
              <g className="rk-colboss-launch-pillar">
                {/* Giant ghostly Hakuba split-eye glare in the darkened sky */}
                <ellipse cx="480" cy="84" rx="190" ry="44" fill="#090418" opacity="0.78" />
                <polygon points="368,78 446,92 432,68" fill="#ff1e4d" />
                <polygon points="592,78 514,92 528,68" fill="#67e8f9" />
                <path d="M408,110 Q480,132 552,110" fill="none" stroke="#ffffff" strokeWidth="4.5" strokeDasharray="8 5" />
              </g>
              {/* 10 Staggered Full-Stadium Supersonic Kamaitachi Vacuum Slashes! */}
              <g className="rk-cb-hakuba-web" fill="none" strokeLinecap="round">
                <path className="rk-cb-hslash h1" d="M84,238 Q460,36 912,118" stroke="#7dd3fc" strokeWidth="8" />
                <path className="rk-cb-hslash h1" d="M84,238 Q460,36 912,118" stroke="#ffffff" strokeWidth="3" />
                <path className="rk-cb-hslash h2" d="M140,72 Q520,256 928,168" stroke="#c084fc" strokeWidth="8" />
                <path className="rk-cb-hslash h2" d="M140,72 Q520,256 928,168" stroke="#ffffff" strokeWidth="3" />
                <path className="rk-cb-hslash h3" d="M220,268 Q580,44 886,246" stroke="#f43f5e" strokeWidth="7" />
                <path className="rk-cb-hslash h4" d="M96,144 Q510,122 940,68" stroke="#ffffff" strokeWidth="6" />
                <path className="rk-cb-hslash h5" d="M290,26 Q680,190 834,292" stroke="#38bdf8" strokeWidth="8" />
                <path className="rk-cb-hslash h6" d="M864,28 Q670,188 492,292" stroke="#e879f9" strokeWidth="7" />
                <path className="rk-cb-hslash h7" d="M560,84 Q776,184 944,132" stroke="#ffffff" strokeWidth="7" />
                <path className="rk-cb-hslash h8" d="M548,248 Q776,158 946,238" stroke="#7dd3fc" strokeWidth="7" />
              </g>
              {/* Etched Glowing Durandal Sword-Scars Across Stone Ring & Colosseum Arches */}
              <g className="rk-colboss-aftermath" strokeLinecap="round">
                <line x1="618" y1="198" x2="904" y2="286" stroke="#bae6fd" strokeWidth="3.5" />
                <line x1="642" y1="292" x2="916" y2="202" stroke="#ffffff" strokeWidth="3.5" />
                <line x1="704" y1="196" x2="836" y2="298" stroke="#f43f5e" strokeWidth="3.5" />
                <line x1="680" y1="108" x2="884" y2="182" stroke="#7dd3fc" strokeWidth="2.5" />
              </g>
            </>
          )}

          {/* ==============================================================
              5. DIAMOND BOSS JESUS BURGESS — CHAMPION HADOU ELBOW!
             ============================================================== */}
          {finisher === COLOSSEUM_HADOU_FINISHER && (
            <>
              {/* ACT II: Spinning Dark-Purple Busoshoku Gravity Turbine Around Surge Elbow! */}
              <g className="rk-cb-turbine">
                <circle cx="198" cy="190" r="76" fill="none" stroke="#9333ea" strokeWidth="6" strokeDasharray="24 14" />
                <circle cx="198" cy="190" r="52" fill="#3b0764" fillOpacity="0.62" stroke="#e879f9" strokeWidth="4" strokeDasharray="16 10" />
                <circle cx="198" cy="190" r="24" fill="#090312" stroke="#fef08a" strokeWidth="3.5" />
              </g>
              {/* ACT III: Massive 8-Ring Helical Busoshoku Sonic Vortex Tunnel! */}
              <g className="rk-colboss-beam-corridor">
                <polygon points="236,178 960,76 960,296 236,218" fill={`url(#${uid}-beam)`} opacity="0.88" />
                <polygon points="240,190 960,142 960,236 240,206" fill="#090314" opacity="0.82" />
                <line x1="240" y1="198" x2="960" y2="190" stroke="#ffffff" strokeWidth="8" />
                {[300, 382, 472, 568, 668, 772, 876].map((rx, idx) => (
                  <ellipse
                    key={rx}
                    cx={rx}
                    cy="194"
                    rx={14 + idx * 4}
                    ry={28 + idx * 12}
                    fill="none"
                    stroke={idx % 3 === 0 ? "#ffffff" : idx % 3 === 1 ? "#e879f9" : "#fb7185"}
                    strokeWidth="5"
                  />
                ))}
                <path d="M244,196 Q388,92 524,242 T812,118 L960,206" fill="none" stroke="#fef08a" strokeWidth="4.5" />
              </g>
              {/* Blown-Out Smoking Colosseum Stadium Wall Crater & Gouged Ring! */}
              <g className="rk-colboss-aftermath">
                <circle cx="848" cy="144" r="58" fill="#04010a" stroke="#e879f9" strokeWidth="4.5" />
                <circle cx="848" cy="144" r="36" fill="#2e1065" opacity="0.65" />
                <polygon points="668,212 960,196 960,292 668,262" fill="#1a0430" stroke="#c084fc" strokeWidth="3.5" />
                <line x1="686" y1="236" x2="956" y2="238" stroke="#fb7185" strokeWidth="3" />
              </g>
            </>
          )}
        </svg>
      </div>
    </div>
  );
}

export function ColosseumBossImpactFx({
  finisher,
  side,
}: {
  finisher: NewColosseumBossFinisherId;
  side: ColosseumFinisherSide;
}) {
  const t = THEMES[finisher];
  return (
    <div className={`rk-colboss-fx is-${t.slug} is-target-${side}`} aria-hidden>
      <div className="rk-colboss-impact-frame" />
      <div className="rk-colboss-flash" />
      <div className="rk-colboss-speedlines" />

      <div className="rk-colboss-mirror">
        <svg className="rk-colboss-svg" viewBox="0 0 960 300" preserveAspectRatio="none">
          {/* ACT I: Rising Haki / Devil Fruit Charge Lightning Around Attacker */}
          <g className="rk-colboss-sparks">
            <polygon points="122,186 90,164 106,154 66,132 114,146 102,158" fill={t.primary} />
            <polygon points="258,176 292,154 278,144 322,124 272,136 284,148" fill={t.secondary} />
            <polygon points="188,96 176,58 190,50 178,14 202,48 188,58" fill="#ffffff" />
            <polyline points="142,228 126,184 148,162 132,118" fill="none" stroke={t.accent} strokeWidth="3" />
            <polyline points="234,228 252,182 228,160 246,114" fill="none" stroke="#ffffff" strokeWidth="3" />
          </g>

          {/* Hakuba's Signature Calm Durandal Hilt Sheathe Star-Glint at Attacker Hip! */}
          {finisher === COLOSSEUM_HAKUBA_FINISHER && (
            <g className="rk-cb-sheathe-star">
              <line x1="168" y1="196" x2="264" y2="196" stroke="#ffffff" strokeWidth="5" />
              <line x1="216" y1="148" x2="216" y2="244" stroke="#7dd3fc" strokeWidth="5" />
              <line x1="190" y1="170" x2="242" y2="222" stroke="#f43f5e" strokeWidth="3" />
              <line x1="242" y1="170" x2="190" y2="222" stroke="#f43f5e" strokeWidth="3" />
              <circle cx="216" cy="196" r="11" fill="#ffffff" />
            </g>
          )}

          {/* ACT IV: Boss-Specific Cataclysmic Detonation Centered on Target (772, 192) */}
          <g className="rk-colboss-impact-burst">
            {/* Supersonic shockwave ellipses */}
            <ellipse cx="772" cy="192" rx="40" ry="98" fill="none" stroke="#ffffff" strokeWidth="7" />
            <ellipse cx="772" cy="192" rx="64" ry="118" fill="none" stroke={t.primary} strokeWidth="6" />
            <ellipse cx="816" cy="192" rx="86" ry="132" fill="none" stroke={t.secondary} strokeWidth="5" />

            {/* Multi-spike anime explosion core */}
            <polygon
              points="772,88 794,162 872,128 812,184 892,208 806,212 854,282 782,228 752,294 756,222 676,258 738,198 672,162 748,172"
              fill={t.secondary}
              opacity="0.92"
            />
            <polygon
              points="772,118 788,172 844,152 800,188 856,204 796,208 826,256 778,218 758,266 760,212 708,236 748,196 704,172 756,180"
              fill="#ffffff"
            />

            {/* 1. THOR ELEPHANT: Sky-to-Ground 42px Thunder Pillar + Black-Crimson Haki Bolts! */}
            {finisher === COLOSSEUM_THOR_FINISHER && (
              <g strokeLinecap="round" strokeLinejoin="round" fill="none">
                <rect x="752" y="0" width="40" height="244" fill="#38bdf8" opacity="0.48" />
                <polyline points="756,0 798,58 742,108 792,158 772,208" stroke="#38bdf8" strokeWidth="20" opacity="0.85" />
                <polyline points="756,0 798,58 742,108 792,158 772,208" stroke="#ffffff" strokeWidth="8" />
                {/* Black-cored crimson Haki lightning */}
                <polyline points="772,192 694,114 718,84 634,16" stroke="#090312" strokeWidth="10" />
                <polyline points="772,192 694,114 718,84 634,16" stroke="#f43f5e" strokeWidth="4.5" />
                <polyline points="772,192 858,112 836,80 928,18" stroke="#090312" strokeWidth="9" />
                <polyline points="772,192 858,112 836,80 928,18" stroke="#fef08a" strokeWidth="4.5" />
                <polyline points="772,196 668,214 686,244 606,274" stroke="#38bdf8" strokeWidth="5" />
              </g>
            )}

            {/* 2. KING PUNCH: Expanding Sovereign Atomic Dome + Conqueror-Grade Black-Red Bolts! */}
            {finisher === COLOSSEUM_KING_PUNCH_FINISHER && (
              <g fill="none" strokeLinecap="round">
                <circle cx="772" cy="192" r="78" fill="#fef08a" fillOpacity="0.45" stroke="#ffffff" strokeWidth="8" />
                <circle cx="772" cy="192" r="118" stroke="#facc15" strokeWidth="8" />
                <circle cx="772" cy="192" r="158" stroke="#ef4444" strokeWidth="5" />
                <polyline points="772,192 680,98 706,70 612,6" stroke="#090208" strokeWidth="11" />
                <polyline points="772,192 680,98 706,70 612,6" stroke="#ef4444" strokeWidth="4.5" />
                <polyline points="772,192 874,104 852,74 948,14" stroke="#090208" strokeWidth="10" />
                <polyline points="772,192 874,104 852,74 948,14" stroke="#facc15" strokeWidth="4.5" />
                <polyline points="772,192 648,176 666,148 566,132" stroke="#fef08a" strokeWidth="5" />
              </g>
            )}

            {/* 3. BARRIER CRASH: Concentric Emerald Shock-Hexagons + Shattering Prism Nova! */}
            {finisher === COLOSSEUM_BARRIER_FINISHER && (
              <g>
                <polygon points="772,56 864,112 864,236 772,292 680,236 680,112" fill="none" stroke="#22d3ee" strokeWidth="6" />
                <polygon points="772,88 836,128 836,220 772,260 708,220 708,128" fill="#34d399" fillOpacity="0.48" stroke="#ffffff" strokeWidth="6" />
                <line x1="708" y1="128" x2="836" y2="220" stroke="#ffffff" strokeWidth="4" />
                <line x1="836" y1="128" x2="708" y2="220" stroke="#67e8f9" strokeWidth="4" />
                <line x1="772" y1="56" x2="772" y2="292" stroke="#ecfeff" strokeWidth="3.5" />
              </g>
            )}

            {/* 4. HAKUBA KAMAITACHI: 16-Blade Vacuum Whirlwind Cage + Exploding Crimson Rose Petals! */}
            {finisher === COLOSSEUM_HAKUBA_FINISHER && (
              <g fill="none" strokeLinecap="round">
                <path d="M636,108 Q778,184 918,88" stroke="#ffffff" strokeWidth="7" />
                <path d="M632,262 Q774,168 924,268" stroke="#7dd3fc" strokeWidth="7" />
                <path d="M696,52 Q788,188 858,296" stroke="#c084fc" strokeWidth="6" />
                <path d="M862,48 Q760,188 684,296" stroke="#ffffff" strokeWidth="6" />
                <path d="M622,186 Q776,142 934,196" stroke="#f43f5e" strokeWidth="5.5" />
                <ellipse cx="772" cy="184" rx="128" ry="48" transform="rotate(-24 772 184)" stroke="#bae6fd" strokeWidth="5" />
                <ellipse cx="772" cy="184" rx="128" ry="48" transform="rotate(28 772 184)" stroke="#ffffff" strokeWidth="4.5" />
                <ellipse cx="772" cy="184" rx="92" ry="118" stroke="#e879f9" strokeWidth="4" />
                {/* Crimson Rose Petals Scattering in the Whirlwind */}
                {[
                  [712, 118], [834, 108], [688, 224], [856, 232], [754, 88], [798, 268],
                ].map(([px, py], i) => (
                  <ellipse key={i} cx={px} cy={py} rx="7" ry="4" transform={`rotate(${i * 37} ${px} ${py})`} fill="#f43f5e" stroke="#ffe4e6" strokeWidth="1" />
                ))}
              </g>
            )}

            {/* 5. HADOU ELBOW: Counter-Rotating Busoshoku Vortex Rings + Obsidian Haki Bolts! */}
            {finisher === COLOSSEUM_HADOU_FINISHER && (
              <g fill="none" strokeLinecap="round">
                <ellipse cx="772" cy="192" rx="52" ry="112" transform="rotate(16 772 192)" stroke="#e879f9" strokeWidth="8" />
                <ellipse cx="828" cy="192" rx="68" ry="132" transform="rotate(-16 828 192)" stroke="#9333ea" strokeWidth="7" />
                <ellipse cx="772" cy="192" rx="124" ry="46" stroke="#fef08a" strokeWidth="5" />
                <polyline points="772,192 688,102 712,74 628,12" stroke="#090312" strokeWidth="10" />
                <polyline points="772,192 688,102 712,74 628,12" stroke="#e879f9" strokeWidth="4.5" />
                <polyline points="772,192 872,114 852,82 946,22" stroke="#090312" strokeWidth="9" />
                <polyline points="772,192 872,114 852,82 946,22" stroke="#fb7185" strokeWidth="4.5" />
              </g>
            )}
          </g>

          {/* 8 High-Velocity Arena Stone / Emerald-Prism Shards */}
          <g className="rk-colboss-shards">
            <polygon className="rk-cb-shard s1" points="726,226 706,196 728,186 742,214" fill={t.accent} stroke={t.primary} strokeWidth="2" />
            <polygon className="rk-cb-shard s2" points="814,224 832,192 852,204 832,230" fill="#ffffff" stroke={t.secondary} strokeWidth="2" />
            <polygon className="rk-cb-shard s3" points="752,208 740,170 762,162 770,198" fill={t.primary} stroke="#090514" strokeWidth="2" />
            <polygon className="rk-cb-shard s4" points="794,210 810,172 830,182 808,216" fill={t.secondary} stroke="#ffffff" strokeWidth="2" />
            <polygon className="rk-cb-shard s5" points="702,174 682,152 700,142 714,164" fill="#ffffff" stroke={t.primary} strokeWidth="2" />
            <polygon className="rk-cb-shard s6" points="842,172 864,148 878,162 856,182" fill={t.accent} stroke="#090514" strokeWidth="2" />
          </g>
        </svg>
      </div>

      {/* Un-mirrored crisp Pixelify Sans dramatic anime banners */}
      <div className="rk-colboss-charge-callout">
        <span className="rk-colboss-charge-sub">{t.chargeSub}</span>
        <span className="rk-colboss-charge-main">{t.chargeMain}</span>
      </div>

      <div className={`rk-colboss-callout is-${t.slug}`}>
        <span className="rk-colboss-callout-top">{t.koTop}</span>
        <span className="rk-colboss-callout-main">{t.koMain}</span>
        <span className="rk-colboss-callout-sub">{t.koSub}</span>
      </div>
    </div>
  );
}
