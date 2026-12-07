import { memo, type CSSProperties } from "react";

const PAPARAZZI_FLASHES: Array<[number, number, number, number]> = [
  [7, 34, 0.08, 1.1], [14, 48, 0.42, 1.3], [21, 39, 0.19, 0.95], [28, 53, 0.66, 1.2],
  [35, 36, 0.31, 1.05], [42, 46, 0.84, 1.15], [49, 33, 0.14, 1.25], [56, 51, 0.53, 1.0],
  [63, 38, 0.27, 1.2], [70, 49, 0.73, 0.95], [77, 35, 0.38, 1.1], [84, 52, 0.61, 1.3],
  [91, 40, 0.12, 1.05], [11, 57, 0.92, 1.15], [25, 31, 0.48, 1.25], [52, 56, 0.22, 1.1],
  [74, 31, 0.79, 1.2], [88, 56, 0.35, 0.98],
];

const CROWD_SILHOUETTES = Array.from({ length: 46 }, (_, i) => {
  const x = 22 + i * 20;
  const h = 14 + ((i * 7) % 11);
  const armsUp = i % 3 === 0;
  return { x, h, armsUp, tier2Offset: (i * 11) % 9 };
});

/** Back layer (z-index 2, behind both fighters): full stadium arena, lighting rig, crowd, canvas mat, back posts & back/side ropes. */
export const BoxingArenaBack = memo(function BoxingArenaBack() {
  return (
    <div className="rk-boxing-arena-back" data-boxing-arena="back" aria-hidden="true">
      <div className="rk-boxing-spawn-flash" />
      <svg className="rk-boxing-arena-svg" viewBox="0 0 960 300" preserveAspectRatio="none">
        <defs>
          <linearGradient id="bx-dome" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#05030a" />
            <stop offset="42%" stopColor="#120920" />
            <stop offset="78%" stopColor="#231034" />
            <stop offset="100%" stopColor="#12081c" />
          </linearGradient>
          <linearGradient id="bx-spot-gold" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#fff7cc" stopOpacity="0.52" />
            <stop offset="45%" stopColor="#fde68a" stopOpacity="0.20" />
            <stop offset="100%" stopColor="#fbbf24" stopOpacity="0" />
          </linearGradient>
          <linearGradient id="bx-spot-cool" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#f8fafc" stopOpacity="0.42" />
            <stop offset="50%" stopColor="#bae6fd" stopOpacity="0.14" />
            <stop offset="100%" stopColor="#38bdf8" stopOpacity="0" />
          </linearGradient>
          <linearGradient id="bx-canvas" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#f6ecda" />
            <stop offset="55%" stopColor="#ead8b9" />
            <stop offset="100%" stopColor="#d5bc93" />
          </linearGradient>
          <linearGradient id="bx-skirt" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#7f1228" />
            <stop offset="45%" stopColor="#4c0818" />
            <stop offset="100%" stopColor="#16060f" />
          </linearGradient>
        </defs>

        {/* Darkened indoor championship dome & tiered bowl */}
        <rect width="960" height="300" fill="url(#bx-dome)" />
        <path d="M0 74 Q480 44 960 74 L960 196 L0 196 Z" fill="#160b26" />
        {/* Luxury suite warm lights */}
        {Array.from({ length: 16 }, (_, i) => (
          <rect key={`vip-${i}`} x={34 + i * 57} y={78 - Math.sin((i / 15) * Math.PI) * 12} width="32" height="6" rx="1" fill="#fbbf24" opacity="0.34" />
        ))}

        {/* Upper-deck crowd tier */}
        <g className="rk-boxing-crowd tier-upper" fill="#1d0f30">
          {CROWD_SILHOUETTES.map((c, i) => (
            <g key={`cu-${i}`}>
              <circle cx={c.x + 5} cy={104 - c.tier2Offset * 0.5} r="4.2" />
              <rect x={c.x} y={108 - c.tier2Offset * 0.5} width="10" height="12" rx="2" />
            </g>
          ))}
        </g>

        {/* Glowing LED championship fascia ribbon around the arena */}
        <rect x="0" y="117" width="960" height="6" fill="#3b0819" />
        <rect x="0" y="117" width="960" height="1.6" fill="#fbbf24" opacity="0.85" />
        <rect x="0" y="121.4" width="960" height="1.6" fill="#fb7185" opacity="0.75" />
        {Array.from({ length: 24 }, (_, i) => (
          <rect key={`led-${i}`} x={12 + i * 40} y="118.6" width="18" height="2.6" fill={i % 2 === 0 ? "#fde047" : "#f43f5e"} opacity="0.8" />
        ))}

        {/* Lower ringside cheering crowd */}
        <rect x="0" y="123" width="960" height="72" fill="#12081e" />
        <g className="rk-boxing-crowd tier-lower" fill="#29153f">
          {CROWD_SILHOUETTES.map((c, i) => (
            <g key={`cl-${i}`}>
              <circle cx={c.x} cy={148 - (c.h - 14) * 0.6} r="5.2" />
              <rect x={c.x - 6} y={153 - (c.h - 14) * 0.6} width="12" height={c.h} rx="3" />
              {c.armsUp && (
                <>
                  <path d={`M${c.x - 5} ${156 - (c.h - 14) * 0.6} L${c.x - 9} ${143 - (c.h - 14) * 0.6}`} stroke="#29153f" strokeWidth="3" strokeLinecap="round" />
                  <path d={`M${c.x + 5} ${156 - (c.h - 14) * 0.6} L${c.x + 9} ${143 - (c.h - 14) * 0.6}`} stroke="#29153f" strokeWidth="3" strokeLinecap="round" />
                </>
              )}
            </g>
          ))}
        </g>
        <g className="rk-boxing-crowd tier-ringside" fill="#190c29">
          {CROWD_SILHOUETTES.map((c, i) => (
            <g key={`cr-${i}`}>
              <circle cx={c.x + 10} cy={170 - (i % 4) * 2} r="5.8" />
              <rect x={c.x + 3} y={176 - (i % 4) * 2} width="14" height="18" rx="3" />
            </g>
          ))}
        </g>

        {/* Overhead steel lighting truss & cables */}
        <g className="rk-boxing-truss">
          <line x1="150" y1="0" x2="150" y2="14" stroke="#64748b" strokeWidth="3" />
          <line x1="310" y1="0" x2="310" y2="14" stroke="#64748b" strokeWidth="3" />
          <line x1="650" y1="0" x2="650" y2="14" stroke="#64748b" strokeWidth="3" />
          <line x1="810" y1="0" x2="810" y2="14" stroke="#64748b" strokeWidth="3" />
          <rect x="108" y="8" width="744" height="12" fill="#1e293b" stroke="#64748b" strokeWidth="1.5" />
          <path d="M112 8 L142 20 L172 8 L202 20 L232 8 L262 20 L292 8 L322 20 L352 8 M608 8 L638 20 L668 8 L698 20 L728 8 L758 20 L788 8 L818 20 L848 8" fill="none" stroke="#94a3b8" strokeWidth="1.4" opacity="0.7" />
        </g>

        {/* Volumetric championship spotlight cones */}
        <polygon className="rk-boxing-beam b1" points="160,22 184,22 390,262 76,262" fill="url(#bx-spot-cool)" />
        <polygon className="rk-boxing-beam b2" points="282,22 308,22 560,262 190,262" fill="url(#bx-spot-gold)" />
        <polygon className="rk-boxing-beam b3" points="652,22 678,22 770,262 400,262" fill="url(#bx-spot-gold)" />
        <polygon className="rk-boxing-beam b4" points="776,22 800,22 884,262 570,262" fill="url(#bx-spot-cool)" />

        {/* Blazing stadium floodlight housings */}
        {[172, 295, 665, 788].map((lx, i) => (
          <g key={`lamp-${i}`}>
            <rect x={lx - 14} y="15" width="28" height="9" rx="2" fill="#0f172a" stroke="#94a3b8" strokeWidth="1.2" />
            <ellipse cx={lx} cy="24" rx="11" ry="3.5" fill="#fffbeb" />
            <ellipse cx={lx} cy="24" rx="18" ry="6" fill="#fde68a" opacity="0.38" />
          </g>
        ))}

        {/* Elevated Championship Boxing Ring (canvas, skirt, back posts & back/side ropes) */}
        <g className="rk-boxing-ring-group">
          {/* Outer padded apron rim */}
          <polygon points="56,190 904,190 956,268 4,268" fill="#1b1326" stroke="#fbbf24" strokeWidth="2.2" />
          {/* Stretched cream fight canvas */}
          <polygon points="76,194 884,194 940,263 20,263" fill="url(#bx-canvas)" stroke="#854d0e" strokeWidth="1.5" />

          {/* Red Corner & Blue Corner painted wedges on the canvas */}
          <polygon points="76,194 188,194 146,263 20,263" fill="#e11d48" opacity="0.22" />
          <polygon points="772,194 884,194 940,263 814,263" fill="#2563eb" opacity="0.22" />
          <line x1="188" y1="194" x2="146" y2="263" stroke="#be123c" strokeWidth="2.5" opacity="0.65" />
          <line x1="772" y1="194" x2="814" y2="263" stroke="#1d4ed8" strokeWidth="2.5" opacity="0.65" />

          {/* Perspective canvas panel lines & inner bout border */}
          <polygon points="104,199 856,199 904,257 56,257" fill="none" stroke="#92400e" strokeWidth="1.2" opacity="0.38" />
          <line x1="340" y1="194" x2="316" y2="263" stroke="#b45309" strokeWidth="1" opacity="0.18" />
          <line x1="480" y1="194" x2="480" y2="263" stroke="#b45309" strokeWidth="1" opacity="0.18" />
          <line x1="620" y1="194" x2="644" y2="263" stroke="#b45309" strokeWidth="1" opacity="0.18" />

          {/* Center-ring Championship Crest */}
          <g transform="translate(480 227)">
            <ellipse cx="0" cy="0" rx="88" ry="17" fill="#7f1228" opacity="0.22" />
            <ellipse cx="0" cy="0" rx="82" ry="15.5" fill="none" stroke="#b45309" strokeWidth="2.2" opacity="0.55" />
            <ellipse cx="0" cy="0" rx="64" ry="12" fill="#9f1239" opacity="0.26" stroke="#fbbf24" strokeWidth="1.6" />
            <polygon points="0,-9 7,-3 26,-3 11,2 17,9 0,4 -17,9 -11,2 -26,-3 -7,-3" fill="#b45309" opacity="0.45" />
          </g>

          {/* Rope shadows across the back of the canvas */}
          <line x1="82" y1="200" x2="878" y2="200" stroke="#78350f" strokeWidth="2" opacity="0.18" />
          <line x1="80" y1="205" x2="880" y2="205" stroke="#78350f" strokeWidth="2" opacity="0.14" />

          {/* Draped crimson & gold championship ring skirt */}
          <rect x="4" y="268" width="952" height="32" fill="url(#bx-skirt)" />
          <rect x="4" y="267" width="952" height="4" fill="#fbbf24" />
          <rect x="4" y="271" width="952" height="2" fill="#92400e" />
          {Array.from({ length: 19 }, (_, i) => (
            <line key={`pleat-${i}`} x1={28 + i * 50} y1="272" x2={28 + i * 50} y2="300" stroke="#2a040e" strokeWidth="2" opacity="0.7" />
          ))}
          {/* Center steel ring steps */}
          <polygon points="444,271 516,271 526,300 434,300" fill="#1e293b" stroke="#64748b" strokeWidth="1.5" />
          <line x1="440" y1="280" x2="520" y2="280" stroke="#94a3b8" strokeWidth="2" />
          <line x1="437" y1="290" x2="523" y2="290" stroke="#94a3b8" strokeWidth="2" />

          {/* Ringside brass timekeeper bell at the left post */}
          <g className="rk-boxing-post-bell">
            <rect x="52" y="168" width="16" height="4" fill="#64748b" />
            <ellipse cx="58" cy="178" rx="9" ry="7" fill="#fbbf24" stroke="#92400e" strokeWidth="1.5" />
            <circle cx="58" cy="176" r="2.5" fill="#fef08a" />
          </g>

          {/* Back-Left Post & Red Corner Turnbuckles */}
          <g className="rk-boxing-post back-left">
            <rect x="70" y="106" width="12" height="90" rx="2" fill="#1e293b" stroke="#0f172a" strokeWidth="1.5" />
            <rect x="72" y="108" width="3" height="86" fill="#94a3b8" opacity="0.65" />
            <ellipse cx="76" cy="106" rx="8" ry="3.5" fill="#fbbf24" stroke="#92400e" strokeWidth="1.2" />
            {/* Turnbuckle rods & cushioned Red/White/Red pads */}
            {[118, 144, 170].map((ry, idx) => (
              <g key={`tbl-${idx}`}>
                <rect x="81" y={ry - 2} width="10" height="4" fill="#cbd5e1" />
                <rect x="87" y={ry - 6} width="18" height="12" rx="3" fill={idx === 1 ? "#f8fafc" : "#e11d48"} stroke="#0f172a" strokeWidth="1.2" />
              </g>
            ))}
          </g>

          {/* Back-Right Post & Blue Corner Turnbuckles */}
          <g className="rk-boxing-post back-right">
            <rect x="878" y="106" width="12" height="90" rx="2" fill="#1e293b" stroke="#0f172a" strokeWidth="1.5" />
            <rect x="880" y="108" width="3" height="86" fill="#94a3b8" opacity="0.65" />
            <ellipse cx="884" cy="106" rx="8" ry="3.5" fill="#fbbf24" stroke="#92400e" strokeWidth="1.2" />
            {/* Turnbuckle rods & cushioned Blue/White/Blue pads */}
            {[118, 144, 170].map((ry, idx) => (
              <g key={`tbr-${idx}`}>
                <rect x="869" y={ry - 2} width="10" height="4" fill="#cbd5e1" />
                <rect x="855" y={ry - 6} width="18" height="12" rx="3" fill={idx === 1 ? "#f8fafc" : "#2563eb"} stroke="#0f172a" strokeWidth="1.2" />
              </g>
            ))}
          </g>

          {/* 3 Taut Back & Side Ring Ropes (behind both fighters) */}
          <g className="rk-boxing-ropes">
            {/* Vertical white spacer ties on back ropes */}
            {[276, 480, 684].map((sx) => (
              <rect key={`sp-${sx}`} x={sx - 2} y="116" width="4" height="56" rx="1" fill="#e2e8f0" stroke="#475569" strokeWidth="0.8" />
            ))}
            {/* Top Rope — Championship Crimson */}
            <line x1="104" y1="118" x2="856" y2="118" stroke="#881337" strokeWidth="5.5" />
            <line x1="104" y1="117" x2="856" y2="117" stroke="#e11d48" strokeWidth="3.8" />
            <line x1="104" y1="115.8" x2="856" y2="115.8" stroke="#fda4af" strokeWidth="1.2" />
            {/* Middle Rope — Crisp Ivory */}
            <line x1="104" y1="144" x2="856" y2="144" stroke="#64748b" strokeWidth="5.5" />
            <line x1="104" y1="143" x2="856" y2="143" stroke="#f8fafc" strokeWidth="3.8" />
            <line x1="104" y1="141.8" x2="856" y2="141.8" stroke="#ffffff" strokeWidth="1.2" />
            {/* Bottom Rope — Royal Cobalt Blue */}
            <line x1="104" y1="170" x2="856" y2="170" stroke="#1e3a8a" strokeWidth="5.5" />
            <line x1="104" y1="169" x2="856" y2="169" stroke="#2563eb" strokeWidth="3.8" />
            <line x1="104" y1="167.8" x2="856" y2="167.8" stroke="#93c5fd" strokeWidth="1.2" />

            {/* Perspective Side Ropes: Back-Left -> Front-Left */}
            <line x1="74" y1="118" x2="18" y2="152" stroke="#e11d48" strokeWidth="4.5" />
            <line x1="74" y1="116.8" x2="18" y2="150.8" stroke="#fda4af" strokeWidth="1.2" />
            <line x1="74" y1="144" x2="18" y2="184" stroke="#f8fafc" strokeWidth="4.5" />
            <line x1="74" y1="170" x2="18" y2="216" stroke="#2563eb" strokeWidth="4.5" />
            <line x1="74" y1="168.8" x2="18" y2="214.8" stroke="#93c5fd" strokeWidth="1.2" />

            {/* Perspective Side Ropes: Back-Right -> Front-Right */}
            <line x1="886" y1="118" x2="942" y2="152" stroke="#e11d48" strokeWidth="4.5" />
            <line x1="886" y1="116.8" x2="942" y2="150.8" stroke="#fda4af" strokeWidth="1.2" />
            <line x1="886" y1="144" x2="942" y2="184" stroke="#f8fafc" strokeWidth="4.5" />
            <line x1="886" y1="170" x2="942" y2="216" stroke="#2563eb" strokeWidth="4.5" />
            <line x1="886" y1="168.8" x2="942" y2="214.8" stroke="#93c5fd" strokeWidth="1.2" />
          </g>
        </g>
      </svg>

      {/* Hanging center scoreboard / jumbotron */}
      <div className="rk-boxing-jumbotron">
        <i className="is-red" />
        <span>★ CHAMPIONSHIP RING · MAIN EVENT ★</span>
        <i className="is-blue" />
      </div>

      {/* Cheering stadium camera flashes */}
      <div className="rk-boxing-paparazzi">
        {PAPARAZZI_FLASHES.map(([x, y, delay, dur], idx) => (
          <i
            key={idx}
            style={{ "--fx-x": `${x}%`, "--fx-y": `${y}%`, "--fx-delay": `${delay}s`, "--fx-dur": `${dur}s` } as CSSProperties}
          />
        ))}
      </div>
    </div>
  );
});

/** Front layer (z-index 5, in front of both fighters): foreground outer corner posts, turnbuckles & low front ring rope enclosing both fighters inside the ring. */
export const BoxingArenaFront = memo(function BoxingArenaFront() {
  return (
    <div className="rk-boxing-arena-front" data-boxing-arena="front" aria-hidden="true">
      <svg className="rk-boxing-arena-svg" viewBox="0 0 960 300" preserveAspectRatio="none">
        <g className="rk-boxing-ring-group">
          {/* Foreground low bottom rope & corner rope stubs enclosing both fighters inside the ring */}
          <line x1="24" y1="248" x2="936" y2="248" stroke="#1e3a8a" strokeWidth="4.2" opacity="0.46" />
          <line x1="24" y1="247" x2="936" y2="247" stroke="#93c5fd" strokeWidth="1.6" opacity="0.48" />
          {/* Foreground outer turnbuckle rope leads (tapered at the outer corners so center fight stays 100% clear) */}
          <line x1="22" y1="154" x2="64" y2="154" stroke="#e11d48" strokeWidth="4" opacity="0.82" />
          <line x1="22" y1="186" x2="58" y2="186" stroke="#f8fafc" strokeWidth="4" opacity="0.82" />
          <line x1="22" y1="218" x2="54" y2="218" stroke="#2563eb" strokeWidth="4" opacity="0.82" />
          <line x1="938" y1="154" x2="896" y2="154" stroke="#e11d48" strokeWidth="4" opacity="0.82" />
          <line x1="938" y1="186" x2="902" y2="186" stroke="#f8fafc" strokeWidth="4" opacity="0.82" />
          <line x1="938" y1="218" x2="906" y2="218" stroke="#2563eb" strokeWidth="4" opacity="0.82" />

          {/* Front-Left Foreground Corner Post (Red Corner) */}
          <g className="rk-boxing-post front-left">
            <rect x="6" y="138" width="16" height="134" rx="2" fill="#0f172a" stroke="#020617" strokeWidth="1.5" />
            <rect x="9" y="140" width="4" height="130" fill="#64748b" opacity="0.7" />
            <ellipse cx="14" cy="138" rx="10" ry="4" fill="#fbbf24" stroke="#92400e" strokeWidth="1.3" />
            {[154, 186, 218].map((ry, idx) => (
              <rect key={`fbl-${idx}`} x="18" y={ry - 7} width="16" height="14" rx="3" fill={idx === 1 ? "#f8fafc" : "#e11d48"} stroke="#0f172a" strokeWidth="1.3" />
            ))}
          </g>

          {/* Front-Right Foreground Corner Post (Blue Corner) */}
          <g className="rk-boxing-post front-right">
            <rect x="938" y="138" width="16" height="134" rx="2" fill="#0f172a" stroke="#020617" strokeWidth="1.5" />
            <rect x="941" y="140" width="4" height="130" fill="#64748b" opacity="0.7" />
            <ellipse cx="946" cy="138" rx="10" ry="4" fill="#fbbf24" stroke="#92400e" strokeWidth="1.3" />
            {[154, 186, 218].map((ry, idx) => (
              <rect key={`fbr-${idx}`} x="926" y={ry - 7} width="16" height="14" rx="3" fill={idx === 1 ? "#f8fafc" : "#2563eb"} stroke="#0f172a" strokeWidth="1.3" />
            ))}
          </g>
        </g>
      </svg>
    </div>
  );
});

/** Small, hollow hit sparks leave the boxer's glove visible at contact. */
function PunchSpark({ hit }: { hit: string }) {
  return <div className={`rk-boxing-spark ${hit}`}><svg viewBox="0 0 100 100">
    <circle cx="50" cy="50" r="24" fill="none" stroke="#fff4bf" strokeWidth="5" />
    <path d="M50 5v18M50 77v18M5 50h18M77 50h18M17 17l12 12M71 71l12 12M83 17L71 29M29 71L17 83" fill="none" stroke="#ffb846" strokeWidth="6" strokeLinecap="square" />
  </svg></div>;
}

/** Target-side punches, knockout burst, dust, and full-stage speed lines. */
export const BoxingImpactFx = memo(function BoxingImpactFx({ side }: { side: "left" | "right" }) {
  return <div className={`rk-boxing-fx is-${side}`} aria-hidden="true">
    <div className="rk-boxing-bell"><span>MAIN EVENT</span><b>DING!</b><b>DING!</b><b>DING!</b></div>
    <div className="rk-boxing-cinema" /><div className="rk-boxing-flurry-field" />
    <div className="rk-boxing-tension" /><div className="rk-boxing-flash" />
    <div className="rk-boxing-speedlines"><i /><i /><i /><i /><i /><i /><i /><i /></div>
    <div className="rk-boxing-target">
      <div className="rk-boxing-streaks"><i /><i /><i /><i /><i /><i /></div>
      {["one", "two", "three", "four", "five", "six"].map(hit => <PunchSpark key={hit} hit={`punch-${hit}`} />)}
      <div className="rk-boxing-punch-rings"><i /><i /><i /><i /><i /><i /></div>
      <svg className="rk-boxing-sonic-cone" viewBox="0 0 180 140" preserveAspectRatio="none">
        <ellipse cx="48" cy="70" rx="18" ry="54" fill="none" stroke="#fff5b8" strokeWidth="6" />
        <ellipse cx="72" cy="70" rx="14" ry="38" fill="none" stroke="#ff9442" strokeWidth="5" />
        <path d="M8 70 L166 70 M22 48 L152 30 M22 92 L152 110" fill="none" stroke="#fffdf0" strokeWidth="5" strokeLinecap="round" />
      </svg>
      <svg className="rk-boxing-lightning" viewBox="0 0 240 200" preserveAspectRatio="none">
        <path d="M18 30l46 20-14 12 40 18M222 26l-45 27 12 9-32 17M8 153l46-18-10-12 40-15M230 165l-48-28 13-9-32-18" />
      </svg>
      <div className="rk-boxing-shockwave"><i /><i /><i /></div>
      <div className="rk-boxing-burst-rays"><i /><i /><i /><i /><i /><i /><i /><i /></div>
      <div className="rk-boxing-final-impact"><svg viewBox="0 0 200 200"><path d="M100 0l15 64 42-43-19 58 62 21-62 18 32 50-55-31-15 63-17-63-53 31 31-50L0 100l62-21-31-50 52 35z" fill="#ffcb5c" stroke="#9b1b36" strokeWidth="7"/><path d="M100 21l10 56 37-25-21 38 53 10-53 11 21 37-37-23-10 55-11-55-37 23 20-37-51-11 51-10-20-38 37 25z" fill="#fff7ce"/><circle cx="100" cy="100" r="20" fill="white"/></svg></div>
      <div className="rk-boxing-dust"><i /><i /><i /><i /><i /></div>
      <div className="rk-boxing-stars"><b>✦</b><b>✦</b><b>✦</b></div>
    </div>
    <div className="rk-boxing-combo"><small>CHAMPIONSHIP COMBO</small><strong className="hit-one">1 HIT!</strong><strong className="hit-two">2 HIT!</strong><strong className="hit-three">3 HIT!</strong><strong className="hit-four">4 HIT!</strong><strong className="hit-five">5 HIT!</strong><strong className="hit-six">6 HIT!</strong></div>
    <div className="rk-boxing-ko"><span>K.O.</span><small>CHAMPION&apos;S KNOCKOUT</small></div>
  </div>;
});
