"use client";

import { memo, useId, type CSSProperties } from "react";

/** Hand-drawn, layered pixel-vector scenery shared by the lobby and the battle arena.
 * No raster backdrop: banners, clouds, spectators, torches and confetti animate independently. */
const SPECTATOR_COLORS = ["#e9c89b", "#ea8a78", "#f4d884", "#77b4ae", "#eec4b1", "#c97e75", "#83a3c4", "#f4e6b1", "#dc9d62"];
const crowd = Array.from({ length: 440 }, (_, i) => {
  const column = i % 110;
  const row = Math.floor(i / 110);
  const n = (i * 73 + row * 19) % 113;
  const delay = (n % 8) * -.24;
  return {
    x: 74 + column * 7.8 + (row % 2) * 3,
    y: 232 + row * 5 + n % 3,
    color: SPECTATOR_COLORS[n % SPECTATOR_COLORS.length],
    style: { "--crowd-delay": `${delay}s` } as CSSProperties,
  };
});
const flags = [115, 250, 375, 625, 750, 885];
const stonework = Array.from({ length: 126 }, (_, i) => ({
  x: 80 + (i * 137 % 840), y: 168 + (i * 37 % 151), w: 7 + (i * 7 % 19),
}));
const confetti = Array.from({ length: 19 }, (_, i) => ({
  style: {
    "--x": `${5 + (i * 47) % 90}%`,
    "--delay": `${-(i * .63)}s`,
    "--duration": `${7 + i % 5}s`,
    "--color": ["#f9d77e", "#f78786", "#e7f6dd", "#75bdb8"][i % 4],
  } as CSSProperties,
}));

function Arcade({ y, width, height, count, x = 65 }: { y: number; width: number; height: number; count: number; x?: number }) {
  const gap = width / count;
  return <g>
    {Array.from({ length: count }, (_, i) => {
      const left = x + i * gap + 4;
      const w = gap - 13;
      const top = y + 5;
      const bottom = y + height;
      return <g key={i}>
        <path d={`M${left} ${bottom} V${top + w / 2} Q${left} ${top} ${left + w / 2} ${top} Q${left + w} ${top} ${left + w} ${top + w / 2} V${bottom} Z`} fill="#7c4a42" stroke="#f1c285" strokeWidth="4" />
        <path d={`M${left + 5} ${bottom} V${top + w / 2 + 2} Q${left + 5} ${top + 6} ${left + w / 2} ${top + 6} Q${left + w - 5} ${top + 6} ${left + w - 5} ${top + w / 2 + 2} V${bottom} Z`} fill={i % 2 ? "#402e38" : "#58383d"} />
        <path d={`M${left + 6} ${bottom - 1} V${top + w / 2 + 5} Q${left + 6} ${top + 11} ${left + w / 2} ${top + 11}`} fill="none" stroke="#d78f68" strokeWidth="2" />
        <rect x={left + w + 4} y={top - 2} width="4" height={height} fill="#ad7758" />
        <rect x={left + w + 8} y={top - 2} width="3" height={height} fill="#f4c990" opacity=".7" />
      </g>;
    })}
  </g>;
}

function ColosseumScene({ variant }: { variant: "lobby" | "battle" }) {
  const unique = useId().replace(/[^a-z0-9]/gi, "");
  const sky = `crSky${unique}`, light = `crLight${unique}`, stone = `crStone${unique}`, sand = `crSand${unique}`;
  return <div className={`cr-scene cr-scene-${variant}`} aria-hidden="true" data-colosseum-scene={variant}>
    <svg viewBox="0 0 1000 400" preserveAspectRatio="none" className="cr-scene-svg">
      <defs>
        <linearGradient id={sky} x1="0" y1="0" x2="0" y2="1"><stop stopColor="#3487b8" /><stop offset=".54" stopColor="#84cee4" /><stop offset="1" stopColor="#f9d7a0" /></linearGradient>
        <radialGradient id={light}><stop stopColor="#fff2ad" stopOpacity=".85" /><stop offset="1" stopColor="#fff4bb" stopOpacity="0" /></radialGradient>
        <linearGradient id={stone} x1="0" y1="0" x2="0" y2="1"><stop stopColor="#f2c58e" /><stop offset=".5" stopColor="#d79b72" /><stop offset="1" stopColor="#9a5a4d" /></linearGradient>
        <linearGradient id={sand} x1="0" y1="0" x2="0" y2="1"><stop stopColor="#f9d998" /><stop offset="1" stopColor="#bc8759" /></linearGradient>
      </defs>
      <rect width="1000" height="400" fill={`url(#${sky})`} />
      <circle cx="720" cy="72" r="110" fill={`url(#${light})`} className="cr-scene-halo" />
      <circle cx="720" cy="72" r="29" fill="#fff1bb" opacity=".95" />
      <g className="cr-scene-cloud cloud-one" fill="#fff5da" opacity=".86"><path d="M64 76h20V65h17V54h21v10h22v9h20v10H64z" /><path d="M78 84h74v4H78z" fill="#d6e7df" /></g>
      <g className="cr-scene-cloud cloud-two" fill="#fff7df" opacity=".8"><path d="M480 50h18V39h16V28h19v10h21v10h20v10h-94z" /><path d="M493 59h68v4h-68z" fill="#daeae2" /></g>
      <g className="cr-scene-cloud cloud-three" fill="#fff5df" opacity=".75"><path d="M825 102h18V91h18V80h18v10h18v9h17v10h-89z" /></g>
      {/* Dressrosa's terraced city, flower-shaped palace and green hills in the distance. */}
      <path d="M0 174 L95 144 160 155 220 126 300 151 365 132 430 158 520 126 610 148 688 120 768 155 840 131 920 149 1000 122 V222 H0Z" fill="#72a795" />
      <path d="M0 183 L73 162 130 168 198 145 265 166 337 149 405 177 481 143 548 166 635 145 720 166 797 145 885 169 948 145 1000 156 V224 H0Z" fill="#5b927e" />
      <g fill="#f6d8af" stroke="#af7863" strokeWidth="2">
        {[90,128,172,213,254,298,342,650,690,735,782,824,864,904].map((x, i) => <g key={x}><rect x={x} y={147 + i % 3 * 5} width="32" height="43" /><path d={`M${x - 3} ${147 + i % 3 * 5} l19 -15 19 15z`} fill={i % 2 ? "#e68072" : "#cf625e"} /><rect x={x + 12} y={159 + i % 3 * 5} width="7" height="11" fill="#79b9b6" stroke="none" /></g>)}
      </g>
      <g className="cr-palace">
        <path d="M405 173v-28h16v-18h14v-21h16v21h17v-37h19V74h25v16h19v37h17v-21h16v21h14v18h16v28z" fill="#f6dcb7" stroke="#b66d67" strokeWidth="3" />
        <path d="M430 107l13 -20 13 20z M543 107l13 -20 13 20z" fill="#ed8391" stroke="#a24d59" strokeWidth="3" />
        <path d="M465 92q35 -47 70 0z" fill="#e98392" stroke="#ac5663" strokeWidth="4" /><path d="M471 91q29 -35 58 0" fill="none" stroke="#f8c9b1" strokeWidth="3" />
        <path d="M498 61h4v13h-4z M493 57h14v5h-14z" fill="#dbb66b" /><circle cx="500" cy="55" r="4" fill="#f5d685" />
        <g fill="#81bbba"><rect x="440" y="136" width="8" height="12"/><rect x="552" y="136" width="8" height="12"/><rect x="482" y="109" width="9" height="15"/><rect x="509" y="109" width="9" height="15"/></g>
      </g>
      {/* Two stacked rings of the Corrida Colosseum. */}
      <rect x="0" y="165" width="1000" height="148" fill={`url(#${stone})`} />
      <path d="M0 165h1000v7H0z" fill="#ffe1aa" /><path d="M0 174h1000v5H0z M0 223h1000v7H0z M0 271h1000v8H0z" fill="#ae6c57" />
      <path d="M0 179h1000v3H0z M0 229h1000v3H0z M0 280h1000v3H0z" fill="#f5c993" />
      <g opacity=".24" stroke="#a66c55" strokeWidth="1.2">
        {stonework.map((brick, i) => <path key={i} d={`M${brick.x} ${brick.y}h${brick.w} M${brick.x + brick.w / 2} ${brick.y}v3`} />)}
      </g>
      <Arcade x={28} y={181} width={944} height={40} count={14} />
      <Arcade x={28} y={236} width={944} height={34} count={14} />
      {/* A tiny, individually colored crowd, not a texture: sections pulse like cheering spectators. */}
      <rect x="20" y="226" width="960" height="18" fill="#713e3a" />
      <g className="cr-scene-crowd">{crowd.map((p, i) => <rect key={i} x={p.x} y={p.y} width={i % 4 === 0 ? 4 : 3} height={i % 7 === 0 ? 4 : 3} fill={p.color} style={p.style} />)}</g>
      <path d="M0 250h1000v5H0z M0 278h1000v8H0z" fill="#eec18d" /><path d="M0 285h1000v9H0z" fill="#8d5146" />
      {/* Ornate center gate and royal crest. */}
      <g className="cr-center-gate">
        <path d="M428 282v-70l13-13h118l13 13v70z" fill="#e0a57d" stroke="#87534a" strokeWidth="4" />
        <path d="M455 282v-39q0-38 45-38t45 38v39z" fill="#56383b" stroke="#f4d19c" strokeWidth="5" />
        <path d="M464 282v-39q0-28 36-28t36 28v39z" fill="#382a30" stroke="#bd856d" strokeWidth="3" />
        <path d="M500 216v66 M475 229v53 M488 218v64 M512 218v64 M525 229v53 M464 252h72 M464 267h72" stroke="#a4755c" strokeWidth="2" />
        <rect x="421" y="194" width="158" height="8" fill="#f5d5a2" /><rect x="438" y="186" width="124" height="8" fill="#ae5c52" />
        <path d="M478 185l4-12 10 7 8-12 8 12 10-7 4 12z" fill="#f7d386" stroke="#9f6147" strokeWidth="2" /><circle cx="500" cy="184" r="5" fill="#b63b4c" />
      </g>
      {/* Warm, sunlit stone towers framing the arena. */}
      {[0, 920].map((x, i) => <g key={x}>
        <rect x={x} y="125" width="80" height="194" fill="#bd805f" stroke="#805344" strokeWidth="4" />
        <rect x={x + 7} y="132" width="66" height="14" fill="#f6d3a0" /><rect x={x + 4} y="151" width="72" height="7" fill="#a96050" />
        <path d={`M${x + 16} 266v-72q0-28 24-28t24 28v72z`} fill="#604043" stroke="#f3c58e" strokeWidth="6" />
        <path d={`M${x + 24} 266v-70q0-19 16-19t16 19v70z`} fill="#372d36" />
        <rect x={x + 5} y="274" width="70" height="11" fill="#ebba85" /><rect x={x + 1} y="289" width="78" height="12" fill="#91584a" />
        <path d={`M${x} 121h80v8h-80z M${x + 6} 112h68v9h-68z`} fill="#efc394" />
        <g stroke="#9d6a53" strokeWidth="2" opacity=".7">
          {[162, 184, 206, 228, 250].map((y, index) => <g key={y}><path d={`M${x + 2} ${y}h12 M${x + 66} ${y}h12`} /><path d={`M${x + (index % 2 ? 7 : 11)} ${y - 6}v6 M${x + (index % 2 ? 71 : 67)} ${y - 6}v6`} /></g>)}
        </g>
        <path d={`M${x + (i ? 10 : 70)} 133v140`} stroke="#ffd6a0" strokeWidth="3" opacity=".55" />
      </g>)}
      {/* Hanging maroon-and-gold tournament banners. */}
      {flags.map((x, i) => <g key={x} transform={`translate(${x} 154)`}>
        <rect x="-2" y="-45" width="4" height="50" fill="#754d3d" /><circle cy="-48" r="4" fill="#fce093" />
        <g className={`cr-scene-flag flag-${i % 3}`}><path d="M0 -42h29l-4 8 4 8H0z" fill="#a51f3d" stroke="#f7c676" strokeWidth="2" /><circle cx="14" cy="-34" r="4" fill="#ffd682" /><path d="M14 -41v14 M7 -34h14 M9 -39l10 10 M19 -39L9 -29" stroke="#ffd682" strokeWidth="1" /></g>
      </g>)}
      {[106, 276, 724, 894].map(x => <g key={x} transform={`translate(${x} 184)`}>
        <g className="cr-hanging-flag"><path d="M-12 0h24v49L0 58l-12-9z" fill="#a02741" stroke="#f3bd71" strokeWidth="3" /><circle cx="0" cy="20" r="5" fill="#f6d08a" /><path d="M0 10v20 M-10 20h20 M-7 13l14 14 M7 13L-7 27" stroke="#f6d08a" strokeWidth="2" /><path d="M-6 37l12 8 M6 37l-12 8" stroke="#f6d08a" strokeWidth="2" /></g>
      </g>)}
      {/* Sand, stone rings and scattered flagstones. */}
      <path d="M0 294h1000v106H0z" fill={`url(#${sand})`} /><path d="M0 294h1000v8H0z" fill="#9e6853" /><path d="M0 303h1000v5H0z" fill="#f9d8a3" />
      <path d="M-40 394 Q500 245 1040 394 M88 400 Q500 292 912 400" fill="none" stroke="#d3a273" strokeWidth="5" opacity=".75" />
      <g fill="#cc9b6d" opacity=".65"><path d="M82 345h33v3H82z M168 382h42v3h-42z M316 329h25v3h-25z M673 344h31v3h-31z M800 379h48v3h-48z M918 326h23v3h-23z" /></g>
      {/* Two flame braziers glow and flicker at the arena's edges. */}
      {[77, 923].map(x => <g key={x} transform={`translate(${x} 286)`}>
        <ellipse cx="0" cy="-17" rx="25" ry="21" fill="#ffc96b" opacity=".18" className="cr-flame-glow" />
        <path d="M-11 -5h22l-3 8H-8z M-3 3h6v14h-6z M-8 17H8v4H-8z" fill="#75483a" stroke="#e4ae6e" strokeWidth="2" />
        <g className="cr-flame"><path d="M0 -26l6 9 2 8-8 5-8-5 2-8z" fill="#f5803e" /><path d="M0 -19l4 8-4 5-4-5z" fill="#ffe391" /></g>
      </g>)}
    </svg>
    <div className="cr-confetti" aria-hidden="true">{confetti.map((p, i) => <i key={i} style={p.style} />)}</div>
    {variant === "lobby" && <div className="cr-scene-shade" />}
  </div>;
}

export default memo(ColosseumScene);
