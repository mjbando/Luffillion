"use client";

export type ChinjaoTargetSide = "left" | "right";

/**
 * Stage backdrop for Prime Don Chinjao's Mythic match victory animation ("Black Drill Meteor"):
 * - Jewel Ice Continent (Happo Navy's legendary frozen treasure vault) under a crimson-black
 *   Conqueror's Haki storm sky (`z-index: 2`, behind both fighters).
 * - Busoshoku Koka dark ground ring + metallic drill-tip glint (`0.18s – 1.12s`).
 * - Supersonic vertical launch shock-pillar (`1.08s – 1.72s`).
 * - Stratosphere Conqueror's apex star high in the storm clouds (`1.66s – 2.18s`).
 * - Diagonal meteor comet wake (`2.00s – 2.86s`, drawn behind Chinjao with animated
 *   `stroke-dashoffset` so the crimson-black plasma wake trails behind his boots!).
 * - Perspective continent-splitting Jewel Ice Canyon (`3.00s – 4.80s`) carved from the
 *   horizon (`y=194`) to the foreground (`y=300`), revealing the golden Happo treasure vault!
 */
export function ChinjaoDrillStageBack({ side }: { side: ChinjaoTargetSide }) {
  return (
    <div className={`rk-chinjao-arena is-target-${side}`} aria-hidden>
      <div className="rk-chinjao-mirror">
        <svg
          className="rk-chinjao-arena-svg"
          viewBox="0 0 960 300"
          preserveAspectRatio="none"
        >
          <defs>
            <linearGradient id="cjSkyGrad" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#04020a" />
              <stop offset="48%" stopColor="#160518" />
              <stop offset="100%" stopColor="#2c0922" />
            </linearGradient>
            <radialGradient id="cjStormCore" cx="0.43" cy="0.08" r="0.55">
              <stop offset="0%" stopColor="#ff2e63" stopOpacity="0.58" />
              <stop offset="45%" stopColor="#881337" stopOpacity="0.28" />
              <stop offset="100%" stopColor="#04020a" stopOpacity="0" />
            </radialGradient>
            <linearGradient id="cjIceSheet" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#bae6fd" />
              <stop offset="22%" stopColor="#38bdf8" />
              <stop offset="62%" stopColor="#0369a1" />
              <stop offset="100%" stopColor="#082f49" />
            </linearGradient>
            <linearGradient id="cjGlacierL" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#e0f2fe" stopOpacity="0.6" />
              <stop offset="100%" stopColor="#0c4a6e" stopOpacity="0.82" />
            </linearGradient>
            <linearGradient id="cjGlacierR" x1="1" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#7dd3fc" stopOpacity="0.45" />
              <stop offset="100%" stopColor="#082f49" stopOpacity="0.88" />
            </linearGradient>
            <linearGradient id="cjLaunchBeam" x1="0" y1="1" x2="0" y2="0">
              <stop offset="0%" stopColor="#ffffff" stopOpacity="0.95" />
              <stop offset="30%" stopColor="#ff2e63" stopOpacity="0.85" />
              <stop offset="75%" stopColor="#881337" stopOpacity="0.45" />
              <stop offset="100%" stopColor="#881337" stopOpacity="0" />
            </linearGradient>
            <linearGradient id="cjTreasureGlow" x1="0" y1="1" x2="0" y2="0">
              <stop offset="0%" stopColor="#fef08a" stopOpacity="0.95" />
              <stop offset="45%" stopColor="#f59e0b" stopOpacity="0.55" />
              <stop offset="100%" stopColor="#38bdf8" stopOpacity="0" />
            </linearGradient>
          </defs>

          {/* Crimson-black Conqueror's storm sky */}
          <rect x="0" y="0" width="960" height="202" fill="url(#cjSkyGrad)" />
          <rect x="0" y="0" width="960" height="202" fill="url(#cjStormCore)" />

          {/* Distant Jewel Ice Continent crystalline glacier peaks */}
          <g className="rk-chinjao-glaciers">
            <polygon points="20,198 62,108 106,198" fill="url(#cjGlacierR)" />
            <polygon points="62,108 106,198 80,198" fill="url(#cjGlacierL)" />
            <polygon points="74,198 128,82 186,198" fill="url(#cjGlacierL)" />
            <polygon points="128,82 186,198 148,198" fill="url(#cjGlacierR)" />
            <polygon points="246,198 292,122 344,198" fill="url(#cjGlacierL)" />
            <polygon points="592,198 648,112 706,198" fill="url(#cjGlacierR)" />
            <polygon points="648,112 706,198 672,198" fill="url(#cjGlacierL)" />
            <polygon points="776,198 836,74 904,198" fill="url(#cjGlacierL)" />
            <polygon points="836,74 904,198 864,198" fill="url(#cjGlacierR)" />
            <polygon points="878,198 922,116 960,198" fill="url(#cjGlacierR)" />
          </g>

          {/* Swirling dark storm cloud shelf */}
          <g className="rk-chinjao-clouds">
            <path
              d="M0,0 L960,0 L960,46 Q830,68 700,42 Q560,72 412,48 Q260,74 130,44 Q55,62 0,46 Z"
              fill="#05020b"
              opacity="0.9"
            />
            <path
              d="M40,34 Q200,66 412,40 Q620,68 910,32"
              fill="none"
              stroke="#ff2e63"
              strokeWidth="2"
              opacity="0.38"
            />
          </g>

          {/* Gleaming Jewel Ice Vault floor */}
          <rect x="0" y="194" width="960" height="106" fill="url(#cjIceSheet)" />
          <line x1="0" y1="195" x2="960" y2="195" stroke="#f0f9ff" strokeWidth="2.5" opacity="0.92" />
          <g opacity="0.28" stroke="#e0f2fe" strokeWidth="1.5">
            <line x1="160" y1="195" x2="40" y2="300" />
            <line x1="340" y1="195" x2="270" y2="300" />
            <line x1="510" y1="195" x2="520" y2="300" />
            <line x1="680" y1="195" x2="755" y2="300" />
            <line x1="830" y1="195" x2="940" y2="300" />
          </g>

          {/* ACT IV-B: Continent-Splitting Jewel Ice Canyon carved into the ice sheet (3.00s – 4.80s) */}
          <g className="rk-chinjao-ice-chasm">
            {/* Golden Happo Treasure Vault light shaft rising out of the split continent */}
            <polygon
              points="768,195 790,195 852,300 692,300"
              fill="url(#cjTreasureGlow)"
              opacity="0.42"
            />
            <polygon
              points="742,195 812,195 796,96 756,96"
              fill="url(#cjTreasureGlow)"
              opacity="0.34"
            />
            {/* Deep abyssal split fissure from horizon (y=195) to foreground (y=300) */}
            <polygon
              points="774,195 760,214 748,228 726,252 714,274 686,300 860,300 834,272 824,250 802,228 790,212"
              fill="#020617"
            />
            {/* Stepped cyan ice cliff walls inside the chasm */}
            <polygon
              points="774,195 760,214 748,228 726,252 714,274 686,300 718,300 738,274 748,252 764,228 774,210"
              fill="#0c4a6e"
            />
            <polygon
              points="774,195 790,212 802,228 824,250 834,272 860,300 828,300 810,272 800,250 784,228 776,210"
              fill="#075985"
            />
            {/* Buried Happo Navy golden treasure hoard glinting deep at the bottom of the rift! */}
            <polygon
              points="734,300 752,276 774,264 796,276 816,300"
              fill="#f59e0b"
            />
            <polygon
              points="748,300 764,280 775,272 788,282 802,300"
              fill="#fef08a"
            />
            <circle cx="762" cy="288" r="3" fill="#ffffff" />
            <circle cx="784" cy="285" r="2.5" fill="#ffffff" />
            <circle cx="774" cy="277" r="3" fill="#ffffff" />
            {/* Razor-sharp white-cyan fractured ice rims & secondary spiderweb cracks */}
            <polyline
              points="686,300 714,274 726,252 748,228 760,214 774,195 790,212 802,228 824,250 834,272 860,300"
              fill="none"
              stroke="#f0f9ff"
              strokeWidth="3.2"
            />
            <polyline points="726,252 678,262 648,278" fill="none" stroke="#bae6fd" strokeWidth="2" />
            <polyline points="824,250 874,260 908,276" fill="none" stroke="#bae6fd" strokeWidth="2" />
          </g>

          {/* ACT I: Busoshoku Koka dark ground ring + metallic black-Haki drill-tip glint */}
          <g className="rk-chinjao-haki-charge">
            <ellipse cx="188" cy="236" rx="64" ry="14" fill="#090312" opacity="0.88" />
            <ellipse
              cx="188"
              cy="236"
              rx="74"
              ry="17"
              fill="none"
              stroke="#ff2e63"
              strokeWidth="3"
              strokeDasharray="18 10"
            />
            <circle cx="188" cy="176" r="68" fill="none" stroke="#ff2e63" strokeWidth="3.5" opacity="0.85" />
            <circle cx="188" cy="176" r="52" fill="none" stroke="#090312" strokeWidth="4.5" opacity="0.9" />
            {/* Crisp 4-point metallic KOKA star glint right at Chinjao's blackened drill apex */}
            <g className="rk-chinjao-koka-glint">
              <polygon
                points="188,100 193,121 218,125 193,129 188,150 183,129 158,125 183,121"
                fill="#ff2e63"
              />
              <polygon
                points="188,108 191,122 208,125 191,128 188,142 185,128 168,125 185,122"
                fill="#ffffff"
              />
            </g>
          </g>

          {/* ACT II: Supersonic vertical sky-launch shock-pillar (1.08s – 1.72s) */}
          <g className="rk-chinjao-launch-column">
            <polygon points="140,242 236,242 212,0 164,0" fill="url(#cjLaunchBeam)" opacity="0.82" />
            <rect x="180" y="0" width="16" height="242" fill="#ffffff" opacity="0.92" />
            <ellipse cx="188" cy="240" rx="88" ry="18" fill="none" stroke="#ffffff" strokeWidth="4" />
            <ellipse cx="188" cy="240" rx="58" ry="11" fill="none" stroke="#ff2e63" strokeWidth="4" />
            <ellipse cx="188" cy="170" rx="46" ry="10" fill="none" stroke="#fecdd3" strokeWidth="3" />
            <ellipse cx="188" cy="96" rx="36" ry="8" fill="none" stroke="#ff2e63" strokeWidth="3" />
          </g>

          {/* ACT II-B: Stratosphere Conqueror's Apex Glint high in the storm clouds + target lock */}
          <g className="rk-chinjao-sky-star">
            <circle cx="412" cy="24" r="34" fill="#ff2e63" opacity="0.36" />
            <polygon
              points="412,-8 420,16 474,24 420,32 412,62 404,32 350,24 404,16"
              fill="#ffffff"
              stroke="#ff2e63"
              strokeWidth="3"
            />
            <circle cx="412" cy="24" r="9" fill="#090312" />
            <polyline
              points="412,24 352,48 372,62 296,88"
              fill="none"
              stroke="#090312"
              strokeWidth="6"
            />
            <polyline
              points="412,24 352,48 372,62 296,88"
              fill="none"
              stroke="#ff2e63"
              strokeWidth="2.5"
            />
            <polyline
              points="412,24 494,44 476,60 568,86"
              fill="none"
              stroke="#090312"
              strokeWidth="6"
            />
            <polyline
              points="412,24 494,44 476,60 568,86"
              fill="none"
              stroke="#ff2e63"
              strokeWidth="2.5"
            />
            <polyline
              points="412,24 398,74 416,88 380,132"
              fill="none"
              stroke="#ff2e63"
              strokeWidth="2.5"
            />
            <ellipse
              cx="772"
              cy="240"
              rx="52"
              ry="12"
              fill="none"
              stroke="#ff2e63"
              strokeWidth="3"
              strokeDasharray="12 8"
            />
          </g>

          {/* ACT III: Diagonal Meteor Comet Wake BEHIND Chinjao (draws progressively along his flight!) */}
          <g className="rk-chinjao-comet-wake">
            <line
              className="rk-chinjao-comet-beam"
              x1="398"
              y1="-18"
              x2="758"
              y2="206"
              stroke="#ff2e63"
              strokeWidth="28"
              strokeLinecap="round"
              opacity="0.45"
            />
            <line
              className="rk-chinjao-comet-beam"
              x1="398"
              y1="-18"
              x2="758"
              y2="206"
              stroke="#090312"
              strokeWidth="15"
              strokeLinecap="round"
            />
            <line
              className="rk-chinjao-comet-beam"
              x1="398"
              y1="-18"
              x2="758"
              y2="206"
              stroke="#ffffff"
              strokeWidth="5"
              strokeLinecap="round"
            />
          </g>
        </svg>
      </div>
    </div>
  );
}

/**
 * Foreground cataclysm overlay for Prime Don Chinjao's "Black Drill Meteor" finisher (`z-index: 7`):
 * - Act I Haki Awakening callout (`"BUSOSHOKU KOKA · BLACK DRILL AWAKENED"`)
 * - Act III/IV anime speedlines
 * - Act IV Direct Drill-Pierce impact starburst, supersonic Hasshoken Mach cones,
 *   continent-splitting `Kokusen` black-crimson Haki lightning bolts, and flying Jewel Ice shards
 * - `"KIRI KUGI!!"` signature impact callout banner!
 */
export function ChinjaoDrillImpactFx({ side }: { side: ChinjaoTargetSide }) {
  return (
    <div className={`rk-chinjao-fx is-target-${side}`} aria-hidden>
      <div className="rk-chinjao-flash" />
      <div className="rk-chinjao-speedlines" />

      <div className="rk-chinjao-mirror">
        <svg
          className="rk-chinjao-svg"
          viewBox="0 0 960 300"
          preserveAspectRatio="none"
        >
          {/* ACT I: Floating black-crimson Haki sparks rising off Chinjao */}
          <g className="rk-chinjao-haki-sparks">
            <polygon points="118,176 92,164 102,158 64,142 106,150 98,158" fill="#ff2e63" />
            <polygon points="264,168 292,152 280,146 322,128 278,138 286,146" fill="#ff2e63" />
            <polygon points="184,96 176,62 188,58 178,24 198,54 186,60" fill="#ffffff" />
          </g>

          {/* ACT IV: Direct Drill-Pierce Impact Starburst, Hasshoken Shockwaves & Kokusen Lightning */}
          <g className="rk-chinjao-pierce-burst">
            {/* Dual supersonic Hasshoken pressure cones blasting past the pierced opponent! */}
            <ellipse
              cx="776"
              cy="196"
              rx="26"
              ry="74"
              transform="rotate(27 776 196)"
              fill="none"
              stroke="#ffffff"
              strokeWidth="6"
            />
            <ellipse
              cx="776"
              cy="196"
              rx="32"
              ry="84"
              transform="rotate(27 776 196)"
              fill="none"
              stroke="#ff2e63"
              strokeWidth="4"
            />
            <ellipse
              cx="848"
              cy="236"
              rx="36"
              ry="96"
              transform="rotate(27 848 236)"
              fill="none"
              stroke="#090312"
              strokeWidth="7"
            />
            <ellipse
              cx="848"
              cy="236"
              rx="36"
              ry="96"
              transform="rotate(27 848 236)"
              fill="none"
              stroke="#ff2e63"
              strokeWidth="3"
            />
            <line
              x1="762"
              y1="194"
              x2="960"
              y2="294"
              stroke="#ffffff"
              strokeWidth="12"
              strokeLinecap="round"
            />
            <line
              x1="762"
              y1="194"
              x2="960"
              y2="294"
              stroke="#ff2e63"
              strokeWidth="5"
              strokeLinecap="round"
            />

            {/* Blinding black-and-crimson Armament Haki starburst right on the drill-pierce point */}
            <polygon
              points="768,196 720,130 762,172 778,96 786,170 848,120 798,184 878,182 802,202 868,248 788,214 780,286 766,216 700,260 752,202 678,192"
              fill="#090312"
              stroke="#ff2e63"
              strokeWidth="4"
            />
            <circle cx="768" cy="196" r="16" fill="#ffffff" />

            {/* Thick jagged KOKUSEN (Black-Crimson Haki Lightning) ripping across the whole arena! */}
            <g className="rk-chinjao-kokusen">
              <polyline
                points="768,196 710,136 734,114 662,48 682,26 604,-12"
                fill="none"
                stroke="#090312"
                strokeWidth="11"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
              <polyline
                points="768,196 710,136 734,114 662,48 682,26 604,-12"
                fill="none"
                stroke="#ff2e63"
                strokeWidth="4"
                strokeLinecap="round"
                strokeLinejoin="round"
              />

              <polyline
                points="768,196 788,122 764,96 804,34 784,12 816,-14"
                fill="none"
                stroke="#090312"
                strokeWidth="10"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
              <polyline
                points="768,196 788,122 764,96 804,34 784,12 816,-14"
                fill="none"
                stroke="#ff2e63"
                strokeWidth="3.5"
                strokeLinecap="round"
                strokeLinejoin="round"
              />

              <polyline
                points="768,196 838,142 824,118 902,64 888,42 964,4"
                fill="none"
                stroke="#090312"
                strokeWidth="10"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
              <polyline
                points="768,196 838,142 824,118 902,64 888,42 964,4"
                fill="none"
                stroke="#ff2e63"
                strokeWidth="3.5"
                strokeLinecap="round"
                strokeLinejoin="round"
              />

              <polyline
                points="768,196 664,178 680,198 552,184 440,148"
                fill="none"
                stroke="#090312"
                strokeWidth="9"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
              <polyline
                points="768,196 664,178 680,198 552,184 440,148"
                fill="none"
                stroke="#ff2e63"
                strokeWidth="3"
                strokeLinecap="round"
                strokeLinejoin="round"
              />

              <polyline
                points="768,196 694,232 710,248 622,268 556,288"
                fill="none"
                stroke="#090312"
                strokeWidth="8"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
              <polyline
                points="768,196 694,232 710,248 622,268 556,288"
                fill="none"
                stroke="#ff2e63"
                strokeWidth="3"
                strokeLinecap="round"
                strokeLinejoin="round"
              />

              <polyline
                points="768,196 854,228 842,246 936,274 968,286"
                fill="none"
                stroke="#090312"
                strokeWidth="8"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
              <polyline
                points="768,196 854,228 842,246 936,274 968,286"
                fill="none"
                stroke="#ff2e63"
                strokeWidth="3"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </g>
          </g>

          {/* Shattered crystalline Jewel Ice boulders blasting outward on continent split */}
          <g className="rk-chinjao-shards">
            <polygon className="rk-cj-shard s1" points="730,224 714,198 732,190 742,214" fill="#e0f2fe" stroke="#0284c7" strokeWidth="2" />
            <polygon className="rk-cj-shard s2" points="812,222 826,194 844,204 828,228" fill="#bae6fd" stroke="#0369a1" strokeWidth="2" />
            <polygon className="rk-cj-shard s3" points="754,208 744,174 762,168 768,198" fill="#f0f9ff" stroke="#0284c7" strokeWidth="2" />
            <polygon className="rk-cj-shard s4" points="794,210 808,176 824,184 806,214" fill="#7dd3fc" stroke="#0c4a6e" strokeWidth="2" />
            <polygon className="rk-cj-shard s5" points="704,238 680,222 692,208 714,226" fill="#bae6fd" stroke="#0284c7" strokeWidth="2" />
            <polygon className="rk-cj-shard s6" points="844,238 872,220 860,206 836,226" fill="#e0f2fe" stroke="#0369a1" strokeWidth="2" />
          </g>
        </svg>
      </div>

      {/* Un-mirrored dramatic anime callouts */}
      <div className="rk-chinjao-charge-callout">
        <span className="rk-chinjao-charge-sub">★ HAPPO NAVY SECRET ART · BUSOSHOKU KOKA ★</span>
        <span className="rk-chinjao-charge-main">BLACK DRILL AWAKENED</span>
      </div>

      <div className={`rk-chinjao-callout is-${side}`}>
        <span className="rk-chinjao-callout-kanji">★ DRILL DRAGON · DRILL NAIL ★</span>
        <span className="rk-chinjao-callout-main">KIRI KUGI!!</span>
        <span className="rk-chinjao-callout-sub">ARMAMENT HAKI · BLACK DRILL METEOR</span>
      </div>
    </div>
  );
}
