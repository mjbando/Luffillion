"use client";

import { useCallback, useEffect, useId, useState, type CSSProperties } from "react";
import CharacterPortrait from "../CharacterPortrait";
import type { CharacterId } from "@/data/playable-characters";
import { voyageRequest } from "@/lib/voyage-client";

interface BannedEntry {
  characterId: CharacterId;
  bannedAt: string | null;
}

interface PrisonerSlot {
  xPct: number;
  xSvg: number;
  bottomPct: number;
  widthPct: number;
  row: "back" | "front";
}

const ARCH_PATH = "M 145 314 V 134 A 175 112 0 0 1 495 134 V 314 Z";
const OUTER_WALL_MASK = `M 0 0 H 640 V 320 H 0 Z ${ARCH_PATH}`;
const V_BARS = [215, 285, 355, 425] as const;
const H_BARS = [76, 128, 180, 232, 284] as const;

const MOTES: ReadonlyArray<{ cx: number; cy: number; r: number; dur: string; delay: string }> = [
  { cx: 236, cy: 68, r: 1.4, dur: "7.4s", delay: "-1.1s" },
  { cx: 312, cy: 96, r: 1.8, dur: "8.8s", delay: "-3.4s" },
  { cx: 398, cy: 78, r: 1.4, dur: "7.9s", delay: "-2.2s" },
  { cx: 278, cy: 192, r: 1.4, dur: "9.2s", delay: "-4.7s" },
  { cx: 364, cy: 158, r: 1.7, dur: "8.1s", delay: "-0.8s" },
  { cx: 326, cy: 344, r: 1.5, dur: "7.2s", delay: "-2.9s" },
];

function slotsForCell(count: number): PrisonerSlot[] {
  const front = (xSvg: number): PrisonerSlot => ({
    xPct: (xSvg / 640) * 100,
    xSvg,
    bottomPct: 26.0,
    widthPct: 17.5,
    row: "front",
  });
  const back = (xSvg: number): PrisonerSlot => ({
    xPct: (xSvg / 640) * 100,
    xSvg,
    bottomPct: 50.7,
    widthPct: 16.0,
    row: "back",
  });

  switch (count) {
    case 0:
      return [];
    case 1:
      return [front(320)];
    case 2:
      return [front(250), front(390)];
    case 3:
      return [front(180), front(320), front(460)];
    case 4:
      return [back(250), back(390), front(180), front(460)];
    case 5:
      return [back(250), back(390), front(180), front(320), front(460)];
    default:
      return [back(250), back(320), back(390), front(180), front(320), front(460)];
  }
}

function chunkPrisoners<T>(items: readonly T[], size: number): T[][] {
  if (items.length === 0) return [[]];
  const out: T[][] = [];
  for (let i = 0; i < items.length; i += size) {
    out.push(items.slice(i, i + size));
  }
  return out;
}

/** Point along the elliptical upper arch from left springline to right springline. */
function archPoint(t: number, inset = 0): { x: number; y: number } {
  const angle = Math.PI * (1 - t);
  const rx = 175 + inset;
  const ry = 112 + inset;
  return {
    x: 320 + Math.cos(angle) * rx,
    y: 134 - Math.sin(angle) * ry,
  };
}

const VOUSSOIRS = Array.from({ length: 15 }, (_, i) => {
  const t0 = i / 15;
  const t1 = (i + 1) / 15;
  const p0In = archPoint(t0, 2);
  const p1In = archPoint(t1, 2);
  const p1Out = archPoint(t1, 24);
  const p0Out = archPoint(t0, 24);
  const tones = ["#131b26", "#182230", "#0f1620", "#1a2534"];
  return {
    d: `M ${p0In.x.toFixed(1)} ${p0In.y.toFixed(1)} L ${p1In.x.toFixed(1)} ${p1In.y.toFixed(1)} L ${p1Out.x.toFixed(1)} ${p1Out.y.toFixed(1)} L ${p0Out.x.toFixed(1)} ${p0Out.y.toFixed(1)} Z`,
    topEdge: `M ${p0Out.x.toFixed(1)} ${p0Out.y.toFixed(1)} L ${p1Out.x.toFixed(1)} ${p1Out.y.toFixed(1)}`,
    fill: tones[i % tones.length],
  };
});

function ChainRun({ x1, y1, x2, y2, sag = 18 }: { x1: number; y1: number; x2: number; y2: number; sag?: number }) {
  const mx = (x1 + x2) / 2;
  const my = (y1 + y2) / 2 + sag;
  return (
    <g>
      <path
        d={`M ${x1} ${y1} Q ${mx} ${my} ${x2} ${y2}`}
        fill="none"
        stroke="#03050a"
        strokeWidth="5.5"
        strokeLinecap="round"
      />
      <path
        d={`M ${x1} ${y1} Q ${mx} ${my} ${x2} ${y2}`}
        fill="none"
        stroke="#1f2b3a"
        strokeWidth="3.2"
        strokeDasharray="6 4"
        strokeLinecap="round"
      />
      <path
        d={`M ${x1} ${y1} Q ${mx} ${my - 1} ${x2} ${y2}`}
        fill="none"
        stroke="#3b4f66"
        strokeWidth="1.1"
        strokeDasharray="4 6"
        strokeLinecap="round"
      />
    </g>
  );
}

function Rivet({ cx, cy, r = 3.2 }: { cx: number; cy: number; r?: number }) {
  return (
    <g>
      <circle cx={cx} cy={cy + 1} r={r} fill="#030305" />
      <circle cx={cx} cy={cy} r={r} fill="#211b19" stroke="#0c0909" strokeWidth="1" />
      <rect x={cx - 1.1} y={cy - 1.4} width="1.8" height="1.4" fill="#4d433e" />
    </g>
  );
}

function ImpelDownCell({ prisoners, sectorIndex, totalSectors }: {
  prisoners: readonly BannedEntry[];
  sectorIndex: number;
  totalSectors: number;
}) {
  const uid = useId().replace(/[^a-z0-9]/gi, "");
  const cellBg = `impCellBg${uid}`;
  const wallGrad = `impWall${uid}`;
  const floorGrad = `impFloor${uid}`;
  const shaftGlow = `impShaft${uid}`;
  const cellShade = `impShade${uid}`;
  const cellVignette = `impCellVig${uid}`;
  const outerVignette = `impOuterVig${uid}`;
  const archClip = `impArchClip${uid}`;
  const leftCellClip = `impLeftClip${uid}`;
  const rightCellClip = `impRightClip${uid}`;

  const slots = slotsForCell(prisoners.length);
  const frontSlots = slots.filter((_, idx) => idx < prisoners.length && slots[idx].row === "front");

  return (
    <div className="relative w-full overflow-hidden border-2 border-[#151e2b] bg-[#020307] shadow-[0_18px_44px_rgba(0,0,0,0.92)] aspect-[640/420]">
      {/* LAYER 1: Pitch-Black Impel Down Level 6 Abyssal Cell Interior (behind characters) */}
      <svg viewBox="0 0 640 420" className="absolute inset-0 h-full w-full" shapeRendering="crispEdges" aria-hidden="true">
        <defs>
          <linearGradient id={cellBg} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#010204" />
            <stop offset="0.55" stopColor="#03060c" />
            <stop offset="0.86" stopColor="#060b14" />
            <stop offset="1" stopColor="#09111d" />
          </linearGradient>
          <clipPath id={archClip}>
            <path d={ARCH_PATH} />
          </clipPath>
        </defs>

        <g clipPath={`url(#${archClip})`}>
          <rect x="140" y="18" width="360" height="300" fill={`url(#${cellBg})`} />

          {/* Barely perceptible rear dungeon stone courses & damp black-mildew streaks */}
          <g stroke="#08101c" strokeWidth="1.5" opacity="0.7">
            {[66, 98, 130, 162, 194, 236, 268].map((y, row) => (
              <g key={y}>
                <line x1="145" y1={y} x2="495" y2={y} />
                {[188, 244, 302, 358, 416, 468].map((bx) => (
                  <line
                    key={bx}
                    x1={bx + (row % 2 ? 24 : 0)}
                    y1={y - 32}
                    x2={bx + (row % 2 ? 24 : 0)}
                    y2={y}
                  />
                ))}
              </g>
            ))}
          </g>
          <g fill="#060d18" opacity="0.7">
            <path d="M198 48h6v126h-4V96h-2zM276 34h5v150h-3V88h-2zM388 40h6v134h-4V92h-2zM444 62h5v112h-3z" />
          </g>

          {/* Hanging rear Kairoseki (Sea-Prism Stone) wall shackles & chains */}
          {[192, 320, 448].map((rx, idx) => (
            <g key={rx}>
              <rect x={rx - 5} y={idx === 1 ? 50 : 72} width="10" height="8" fill="#101824" stroke="#04070d" strokeWidth="1.5" />
              <circle cx={rx} cy={idx === 1 ? 61 : 83} r="5" fill="none" stroke="#28384c" strokeWidth="2.2" />
            </g>
          ))}
          <ChainRun x1={192} y1={86} x2={272} y2={162} sag={20} />
          <ChainRun x1={320} y1={64} x2={252} y2={148} sag={16} />
          <ChainRun x1={320} y1={64} x2={388} y2={148} sag={16} />
          <ChainRun x1={448} y1={86} x2={368} y2={162} sag={20} />

          {/* Raised inner stone cell bench for back-row prisoners */}
          <rect x="148" y="207" width="344" height="6" fill="#101926" />
          <rect x="148" y="207" width="344" height="1.5" fill="#1d2c40" />
          <rect x="148" y="213" width="344" height="19" fill="#03060c" />

          {/* Deep cell stone floor & heavy prisoner floor shadows */}
          <rect x="145" y="294" width="350" height="22" fill="#070e18" />
          <rect x="145" y="294" width="350" height="1.5" fill="#152233" />
          {slots.slice(0, prisoners.length).map((slot, idx) => (
            <ellipse
              key={idx}
              cx={slot.xSvg}
              cy={slot.row === "back" ? 209 : 307}
              rx={slot.row === "back" ? 26 : 32}
              ry={slot.row === "back" ? 5 : 6.5}
              fill="#000000"
              opacity="0.9"
            />
          ))}
        </g>
      </svg>

      {/* LAYER 2: Banned Players' Equipped Characters Locked in the Gloomy Cell */}
      <div className="pointer-events-none absolute inset-0" aria-label="Imprisoned captains behind bars">
        {prisoners.map((entry, idx) => {
          const slot = slots[idx];
          if (!slot) return null;
          return (
            <div
              key={`${entry.characterId}-${idx}`}
              data-jailed-character={entry.characterId}
              className={`impel-prisoner absolute aspect-square -translate-x-1/2 ${slot.row === "back" ? "z-[1] opacity-75" : "z-[2] opacity-90"}`}
              style={{
                left: `${slot.xPct}%`,
                bottom: `${slot.bottomPct}%`,
                width: `${slot.widthPct}%`,
              }}
            >
              <CharacterPortrait characterId={entry.characterId} size={116} className="h-full w-full" />
            </div>
          );
        })}
      </div>

      {/* LAYER 3: Heavy Gloom Shadows, Blackened Iron Lattice Grate, Side Cells & Eternal Hell Corridor */}
      <svg viewBox="0 0 640 420" className="pointer-events-none absolute inset-0 z-10 h-full w-full" aria-hidden="true">
        <defs>
          <linearGradient id={cellShade} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#010206" stopOpacity="0.88" />
            <stop offset="0.32" stopColor="#030710" stopOpacity="0.46" />
            <stop offset="0.74" stopColor="#040914" stopOpacity="0.34" />
            <stop offset="1" stopColor="#010205" stopOpacity="0.72" />
          </linearGradient>
          <radialGradient id={cellVignette} cx="0.5" cy="0.58" r="0.58">
            <stop offset="0" stopColor="#000000" stopOpacity="0" />
            <stop offset="0.68" stopColor="#010308" stopOpacity="0.32" />
            <stop offset="1" stopColor="#010205" stopOpacity="0.78" />
          </radialGradient>
          <linearGradient id={wallGrad} x1="0.5" y1="0" x2="0.5" y2="1">
            <stop offset="0" stopColor="#1c2736" />
            <stop offset="0.48" stopColor="#111924" />
            <stop offset="1" stopColor="#070b12" />
          </linearGradient>
          <radialGradient id={floorGrad} cx="0.5" cy="0.04" r="0.74">
            <stop offset="0" stopColor="#263649" />
            <stop offset="0.36" stopColor="#151f2c" />
            <stop offset="0.72" stopColor="#0a0f17" />
            <stop offset="1" stopColor="#030509" />
          </radialGradient>
          <linearGradient id={shaftGlow} x1="0.55" y1="0" x2="0.45" y2="1">
            <stop offset="0" stopColor="#64829e" stopOpacity="0.09" />
            <stop offset="0.58" stopColor="#3b526b" stopOpacity="0.03" />
            <stop offset="1" stopColor="#1e293b" stopOpacity="0" />
          </linearGradient>
          <radialGradient id={outerVignette} cx="0.5" cy="0.52" r="0.72">
            <stop offset="0" stopColor="#000000" stopOpacity="0" />
            <stop offset="0.62" stopColor="#010206" stopOpacity="0.28" />
            <stop offset="1" stopColor="#000103" stopOpacity="0.82" />
          </radialGradient>
          <clipPath id={leftCellClip}>
            <polygon points="10,208 118,228 118,324 10,350" />
          </clipPath>
          <clipPath id={rightCellClip}>
            <polygon points="522,216 630,192 630,336 522,318" />
          </clipPath>
        </defs>

        {/* Oppressive Eternal Hell shadow + shackles + Heavy Blackened 5x6 Iron Grate */}
        <g clipPath={`url(#${archClip})`}>
          {/* Deep gloom cast across the cell interior & prisoners */}
          <rect x="140" y="20" width="360" height="298" fill={`url(#${cellShade})`} />
          <rect x="140" y="20" width="360" height="298" fill={`url(#${cellVignette})`} />

          {/* Kairoseki floor rings, leg shackles & slack iron chains at front prisoners' feet */}
          {frontSlots.map((slot, idx) => (
            <g key={idx}>
              <ChainRun x1={slot.xSvg - 26} y1={304} x2={slot.xSvg + 26} y2={304} sag={7} />
              <rect x={slot.xSvg - 22} y="298" width="11" height="6" rx="1" fill="#17202c" stroke="#05080e" strokeWidth="1.4" />
              <rect x={slot.xSvg + 11} y="298" width="11" height="6" rx="1" fill="#17202c" stroke="#05080e" strokeWidth="1.4" />
              <circle cx={slot.xSvg} cy="310" r="3.5" fill="#0f151f" stroke="#34465a" strokeWidth="1.3" />
            </g>
          ))}

          {/* Heavy diagonal Sea-Prism chains slung across the cell */}
          <ChainRun x1={148} y1={174} x2={292} y2={224} sag={14} />
          <ChainRun x1={492} y1={176} x2={352} y2={224} sag={14} />

          {/* Cobwebs clinging to upper arch corners */}
          <g stroke="#293647" strokeWidth="1" fill="none" opacity="0.45">
            <path d="M150 118 Q174 96 196 62 M152 100 Q170 88 184 72 M162 114 Q176 98 192 84" />
            <path d="M490 118 Q466 96 444 62 M488 100 Q470 88 456 72 M478 114 Q464 98 448 84" />
          </g>

          {/* Empty-cell prompt if 0 prisoners */}
          {prisoners.length === 0 && (
            <text x="320" y="198" textAnchor="middle" fill="#47596e" fontSize="18" fontFamily="VT323, monospace" letterSpacing="2">
              LEVEL 6 CELLS AWAIT THE NEXT CHEATER…
            </text>
          )}

          {/* Horizontal blackened iron crossbars (in front of characters!) */}
          {H_BARS.map((y) => (
            <g key={y}>
              <rect x="142" y={y + 4} width="356" height="3.5" fill="#020306" opacity="0.94" />
              <rect x="142" y={y - 4} width="356" height="8" fill="#10151e" />
              <rect x="142" y={y - 4} width="356" height="1.6" fill="#2e3d4f" />
              <rect x="142" y={y - 2} width="356" height="2" fill="#1b2432" />
            </g>
          ))}

          {/* Vertical blackened iron bars (in front of characters!) */}
          {[149, ...V_BARS, 491].map((x) => (
            <g key={x}>
              <rect x={x + 3} y="20" width="3.5" height="296" fill="#020306" opacity="0.94" />
              <rect x={x - 4} y="20" width="8" height="296" fill="#0f141d" />
              <rect x={x - 4} y="20" width="1.6" height="296" fill="#2f3f52" />
              <rect x={x - 2} y="20" width="2" height="296" fill="#1a2330" />
            </g>
          ))}

          {/* Forged dark-iron intersection collars & dull steel rivets */}
          {V_BARS.flatMap((x) =>
            H_BARS.map((y) => (
              <g key={`${x}-${y}`}>
                <rect x={x - 6} y={y - 6} width="12" height="12" fill="#0b0f17" stroke="#030509" strokeWidth="1.2" />
                <rect x={x - 5} y={y - 5} width="10" height="1.6" fill="#2b3a4d" />
                <rect x={x - 2} y={y - 2} width="4" height="4" fill="#1e2938" />
                <rect x={x - 1.5} y={y - 1.5} width="1.8" height="1.8" fill="#4f657d" />
              </g>
            )),
          )}

          {/* Heavy bottom iron sill plate */}
          <rect x="142" y="307" width="356" height="8" fill="#0b1018" />
          <rect x="142" y="307" width="356" height="1.6" fill="#2b3a4d" />
        </g>

        {/* Outer Impel Down Level 6 Castle Wall (dark, water-rotted abyssal stone) */}
        <path d={OUTER_WALL_MASK} fillRule="evenodd" fill={`url(#${wallGrad})`} />

        {/* Ashlar castle stone masonry joints & cracks on upper corridor wall */}
        <g stroke="#080d14" strokeWidth="2" opacity="0.9">
          {[28, 58, 90, 122, 156].map((y, idx) => (
            <g key={y}>
              <line x1="0" y1={y} x2="170" y2={y} />
              <line x1="470" y1={y} x2="640" y2={y} />
              {[44, 96, 144, 512, 566, 614].map((bx) => (
                <line key={bx} x1={bx + (idx % 2 ? 18 : 0)} y1={y - 32} x2={bx + (idx % 2 ? 18 : 0)} y2={y} />
              ))}
            </g>
          ))}
        </g>
        {/* Dark damp seepage stains & deep stone cracks */}
        <path d="M22 0h46v68l-16 24H18z" fill="#06090f" opacity="0.52" />
        <path d="M524 0h116v84l-42 22-46-14z" fill="#273649" opacity="0.18" />
        <path d="M548 18l8 14-5 13 7 11" fill="none" stroke="#05080e" strokeWidth="2" />
        <path d="M112 24l-6 15 4 12-5 10" fill="none" stroke="#05080e" strokeWidth="2" />

        {/* Deep recessed inner stone arch jamb + dark carved stone voussoirs */}
        <path d={ARCH_PATH} fill="none" stroke="#04070c" strokeWidth="11" />
        <path d={ARCH_PATH} fill="none" stroke="#0e1622" strokeWidth="4" />
        <g>
          {VOUSSOIRS.map((v, i) => (
            <g key={i}>
              <path d={v.d} fill={v.fill} stroke="#060a11" strokeWidth="2" />
              <path d={v.topEdge} fill="none" stroke="#314459" strokeWidth="1.5" opacity="0.48" />
            </g>
          ))}
          {/* Vertical stone jamb blocks below the arch springline */}
          {[140, 174, 208, 242, 276].map((y, i) => (
            <g key={y}>
              <rect x="123" y={y} width="21" height="33" fill={i % 2 ? "#111924" : "#16202e"} stroke="#060a11" strokeWidth="2" />
              <rect x="124" y={y + 1} width="19" height="1.5" fill="#2b3c50" opacity="0.4" />
              <rect x="496" y={y} width="21" height="33" fill={i % 2 ? "#151f2c" : "#101823"} stroke="#060a11" strokeWidth="2" />
              <rect x="497" y={y + 1} width="19" height="1.5" fill="#2f4157" opacity="0.45" />
            </g>
          ))}
        </g>

        {/* ---------------- LEFT JUTTING STONE BASTION & RIVETED SIDE CELL ---------------- */}
        <g>
          <polygon points="0,126 78,136 136,184 0,164" fill="#1b2636" stroke="#060a11" strokeWidth="2" />
          <polygon points="0,126 78,136 78,143 0,133" fill="#2f4156" opacity="0.45" />
          <polygon points="0,164 136,184 136,330 0,364" fill="#0d141f" stroke="#05080e" strokeWidth="2" />
          <line x1="0" y1="202" x2="136" y2="216" stroke="#060a11" strokeWidth="2" />
          <line x1="56" y1="172" x2="56" y2="208" stroke="#060a11" strokeWidth="2" />
          <line x1="104" y1="179" x2="104" y2="213" stroke="#060a11" strokeWidth="2" />

          {/* Heavy Riveted Corroded-Iron Side Cell Frame */}
          <polygon points="0,184 128,212 128,332 0,362" fill="#171313" stroke="#050405" strokeWidth="2.5" />
          <polygon points="4,189 124,215 124,220 4,195" fill="#2e2724" opacity="0.55" />

          <g clipPath={`url(#${leftCellClip})`}>
            <polygon points="10,208 118,228 118,324 10,350" fill="#020306" />
            {/* Faint shadowy Level 6 inmates peering from the dark */}
            <g opacity="0.34">
              <ellipse cx="44" cy="252" rx="9" ry="10" fill="#3e4756" />
              <rect x="40" y="249" width="3" height="2" fill="#94a3b8" />
              <rect x="46" y="249" width="3" height="2" fill="#94a3b8" />
              {[0, 1, 2, 3, 4, 5].map((stripe) => (
                <rect
                  key={stripe}
                  x="31"
                  y={264 + stripe * 11}
                  width="26"
                  height="6"
                  fill={stripe % 2 === 0 ? "#64748b" : "#0f172a"}
                />
              ))}
            </g>
            <g opacity="0.26">
              <ellipse cx="82" cy="266" rx="8" ry="9" fill="#334155" />
              <rect x="79" y="264" width="2.5" height="2" fill="#94a3b8" />
              <rect x="84" y="264" width="2.5" height="2" fill="#94a3b8" />
              {[0, 1, 2, 3, 4].map((stripe) => (
                <rect
                  key={stripe}
                  x="71"
                  y={276 + stripe * 10}
                  width="22"
                  height="5"
                  fill={stripe % 2 === 0 ? "#64748b" : "#0f172a"}
                />
              ))}
            </g>
            {[28, 48, 68, 86, 103].map((lx) => (
              <line key={lx} x1={lx} y1="208" x2={lx} y2="350" stroke="#0d0b0c" strokeWidth="3.6" />
            ))}
            {[234, 258, 282, 306, 328].map((ly, i) => (
              <line key={ly} x1="8" y1={ly + 8} x2="120" y2={ly - 10 + i * 2} stroke="#120f10" strokeWidth="3.3" />
            ))}
          </g>
          <polygon points="10,208 118,228 118,324 10,350" fill="none" stroke="#040304" strokeWidth="2.5" />

          {[210, 238, 266, 294, 322, 348].map((ry) => (
            <Rivet key={`l1-${ry}`} cx={5} cy={ry} r={2.8} />
          ))}
          {[220, 246, 272, 298, 324].map((ry) => (
            <Rivet key={`l2-${ry}`} cx={123} cy={ry} r={2.6} />
          ))}
          {[24, 52, 80, 106].map((rx, i) => (
            <Rivet key={`lt-${rx}`} cx={rx} cy={196 + i * 5} r={2.6} />
          ))}
          <rect x="88" y="213" width="6" height="8" rx="1" fill="#100d0d" stroke="#362e2b" strokeWidth="1" />
          <circle cx="91" cy="227" r="8" fill="none" stroke="#040304" strokeWidth="4.5" />
          <circle cx="91" cy="226" r="8" fill="none" stroke="#362f2c" strokeWidth="2.4" />
        </g>

        {/* ---------------- RIGHT JUTTING STONE BASTION & RIVETED SIDE CELL ---------------- */}
        <g>
          <polygon points="640,94 504,168 504,196 640,132" fill="#202d3f" stroke="#060a11" strokeWidth="2" />
          <polygon points="640,94 504,168 512,175 640,108" fill="#364b63" opacity="0.45" />
          {[528, 558, 592, 622].map((sx, i) => (
            <line key={sx} x1={sx} y1={155 - i * 16} x2={sx} y2={183 - i * 15} stroke="#0a111b" strokeWidth="2" />
          ))}
          <polygon points="504,196 640,132 640,354 504,326" fill="#0f1723" stroke="#05080e" strokeWidth="2" />

          <polygon points="512,198 640,166 640,352 512,324" fill="#161212" stroke="#050405" strokeWidth="2.5" />
          <polygon points="515,202 636,172 636,178 515,207" fill="#2f2825" opacity="0.55" />

          <g clipPath={`url(#${rightCellClip})`}>
            <polygon points="522,216 630,192 630,336 522,318" fill="#020306" />
            {[538, 556, 576, 598, 618].map((rx) => (
              <line key={rx} x1={rx} y1="190" x2={rx} y2="338" stroke="#0d0b0c" strokeWidth="3.6" />
            ))}
            {[218, 242, 266, 290, 314].map((ry) => (
              <line key={ry} x1="520" y1={ry + 6} x2="632" y2={ry - 12} stroke="#120f10" strokeWidth="3.3" />
            ))}
          </g>
          <polygon points="522,216 630,192 630,336 522,318" fill="none" stroke="#040304" strokeWidth="2.5" />

          {[212, 238, 264, 290, 316].map((ry) => (
            <Rivet key={`r1-${ry}`} cx={517} cy={ry} r={2.6} />
          ))}
          {[184, 214, 244, 274, 304, 334].map((ry) => (
            <Rivet key={`r2-${ry}`} cx={635} cy={ry} r={2.8} />
          ))}
          {[536, 564, 594, 622].map((rx, i) => (
            <Rivet key={`rt-${rx}`} cx={rx} cy={196 - i * 6} r={2.6} />
          ))}
          <rect x="553" y="198" width="6" height="8" rx="1" fill="#100d0d" stroke="#362e2b" strokeWidth="1" />
          <circle cx="556" cy="212" r="8" fill="none" stroke="#040304" strokeWidth="4.5" />
          <circle cx="556" cy="211" r="8" fill="none" stroke="#362f2c" strokeWidth="2.4" />
        </g>

        {/* Surveillance Den Den Mushi watching Level 6 from upper-right stone bracket */}
        <g transform="translate(566 56)">
          <rect x="-12" y="14" width="26" height="5" fill="#162130" stroke="#060a11" strokeWidth="1.5" />
          <path d="M-9 14 h18 l3 -5 h-7 l-3 2 h-11 z" fill="#526071" stroke="#060a11" strokeWidth="1.4" />
          <circle cx="-1" cy="7" r="8" fill="#122136" stroke="#060a11" strokeWidth="1.5" />
          <path d="M-5 2 h8 v4 h-8 z" fill="#7f1d32" />
          <circle cx="-1" cy="8" r="3" fill="#3b4757" />
          <line x1="-7" y1="9" x2="-11" y2="3" stroke="#526071" strokeWidth="1.8" />
          <line x1="-4" y1="9" x2="-6" y2="2" stroke="#526071" strokeWidth="1.8" />
          <circle cx="-11" cy="3" r="2.5" fill="#cbd5e1" stroke="#060a11" strokeWidth="1" />
          <circle cx="-6" cy="2" r="2.5" fill="#cbd5e1" stroke="#060a11" strokeWidth="1" />
          <circle cx="-11.5" cy="3.4" r="1.4" fill="#e11d48" className="impel-snail-eye" />
          <circle cx="-6.5" cy="2.4" r="1.4" fill="#e11d48" className="impel-snail-eye" />
        </g>

        {/* ---------------- PERSPECTIVE CRACKED DUNGEON FLAGSTONE FLOOR (y = 314..420) ---------------- */}
        <g>
          <polygon points="136,314 504,314 640,352 640,420 0,420 0,362" fill={`url(#${floorGrad})`} />
          <polygon points="136,314 504,314 514,323 126,323" fill="#1d2a3b" stroke="#060a11" strokeWidth="1.6" />
          <line x1="140" y1="316" x2="500" y2="316" stroke="#3c526b" strokeWidth="1.2" opacity="0.45" />

          {/* Perspective flagstone slab courses & radiating joints */}
          <g stroke="#05080f" strokeWidth="2.2" opacity="0.92">
            <line x1="88" y1="338" x2="556" y2="336" />
            <line x1="36" y1="366" x2="612" y2="363" />
            <line x1="0" y1="398" x2="640" y2="395" />
            <line x1="196" y1="323" x2="72" y2="420" />
            <line x1="264" y1="323" x2="208" y2="420" />
            <line x1="328" y1="323" x2="336" y2="420" />
            <line x1="396" y1="323" x2="468" y2="420" />
            <line x1="458" y1="323" x2="588" y2="420" />
          </g>

          {/* Faint damp reflection glints + jagged stone cracks */}
          <g stroke="#3b5169" strokeWidth="1.1" opacity="0.32">
            <line x1="218" y1="339" x2="432" y2="338" />
            <line x1="204" y1="367" x2="446" y2="366" />
          </g>
          <g fill="none" stroke="#03050a" strokeWidth="1.8" opacity="0.92">
            <path d="M276 346 l14 8 -6 11 18 7" />
            <path d="M412 372 l-16 9 8 12 -11 8" />
            <path d="M164 380 l19 -5 9 9" />
          </g>

          {/* Heavy shadow pools on left & right foreground floor */}
          <polygon points="0,362 140,328 76,420 0,420" fill="#010205" opacity="0.76" />
          <polygon points="640,352 500,328 564,420 640,420" fill="#010205" opacity="0.72" />
        </g>

        {/* Faint stagnant abyssal shaft haze + drifting dust motes + Full-Frame Eternal Hell Vignette */}
        <polygon points="245,0 435,0 495,420 175,420" fill={`url(#${shaftGlow})`} />
        <g fill="#7c93ab">
          {MOTES.map((m, idx) => (
            <circle
              key={idx}
              cx={m.cx}
              cy={m.cy}
              r={m.r}
              className="impel-mote"
              style={{ "--mote-dur": m.dur, "--mote-delay": m.delay } as CSSProperties}
            />
          ))}
        </g>
        <rect x="0" y="0" width="640" height="420" fill={`url(#${outerVignette})`} />

        {/* Forged sector plate if multiple cells exist */}
        {totalSectors > 1 && (
          <g transform="translate(320 16)">
            <rect x="-54" y="-10" width="108" height="16" fill="#070b12" stroke="#263445" strokeWidth="1.5" />
            <text x="0" y="2" textAnchor="middle" fill="#94a3b8" fontSize="11" fontFamily="Pixelify Sans, VT323, monospace" letterSpacing="2">
              {`CELL VI-${String(sectorIndex + 1).padStart(2, "0")}`}
            </text>
          </g>
        )}
      </svg>
    </div>
  );
}

export default function BannedPlayersPanel() {
  const [bans, setBans] = useState<BannedEntry[] | null>(null);
  const [error, setError] = useState("");

  const load = useCallback((signal?: AbortSignal) => {
    return voyageRequest<{ bans: BannedEntry[] }>("/api/ranked/bans", "GET", undefined, signal)
      .then((res) => {
        if (!signal?.aborted) {
          setError("");
          setBans(res.bans ?? []);
        }
      })
      .catch((err) => {
        if (!signal?.aborted) {
          setError(err instanceof Error ? err.message : "Could not open Impel Down Level 6.");
        }
      });
  }, []);

  useEffect(() => {
    const ctrl = new AbortController();
    void load(ctrl.signal);
    const interval = window.setInterval(() => {
      if (document.visibilityState === "visible") void load(ctrl.signal);
    }, 15_000);
    const onModChanged = () => void load(ctrl.signal);
    window.addEventListener("luffillion:moderation-changed", onModChanged);
    return () => {
      ctrl.abort();
      window.clearInterval(interval);
      window.removeEventListener("luffillion:moderation-changed", onModChanged);
    };
  }, [load]);

  const cells = bans ? chunkPrisoners(bans, 6) : [];

  return (
    <section className="bg-[#03050a] p-3.5 sm:p-4" aria-labelledby="impel-down-title" data-banned-panel="true">
      <div className="mb-3 border-b border-slate-700/40 pb-2.5">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <p className="text-xs tracking-[.22em] text-slate-400">✦ IMPEL DOWN · LEVEL 6 — ETERNAL HELL</p>
            <h2 id="impel-down-title" className="mt-0.5 font-pixel-display text-xl text-slate-100">
              Erased from Ranked History
            </h2>
          </div>
          {bans && (
            <div className="shrink-0 border border-slate-600/50 bg-[#070b13] px-2.5 py-1 text-center shadow-inner">
              <span className="block font-pixel-display text-lg leading-none text-slate-200" data-banned-count={bans.length}>
                {bans.length}
              </span>
              <span className="text-[10px] tracking-[.15em] text-slate-400">LOCKED UP</span>
            </div>
          )}
        </div>
        <p className="mt-1 max-w-xl text-base leading-snug text-slate-400">
          Cheaters caught in Ranked have their names erased and their equipped characters locked away in Level 6 — all RP, streaks, and bounty permanently wiped.
        </p>
      </div>

      {error && (
        <div className="mb-3 border border-rose-400/50 bg-rose-950/40 p-3 text-base text-rose-200">
          <p>{error}</p>
          <button
            type="button"
            onClick={() => void load()}
            className="px-btn mt-2 h-8 bg-rose-700 px-4 text-sm text-white hover:bg-rose-600"
          >
            RETRY ▸
          </button>
        </div>
      )}

      {!bans && !error && (
        <div className="grid aspect-[640/420] w-full place-items-center border-2 border-[#151e2b] bg-[#020307] text-base text-slate-400">
          Descending to Impel Down Level 6…
        </div>
      )}

      {bans && (
        <div className="flex flex-col gap-4">
          {cells.map((cellPrisoners, idx) => (
            <ImpelDownCell
              key={idx}
              prisoners={cellPrisoners}
              sectorIndex={idx}
              totalSectors={cells.length}
            />
          ))}
        </div>
      )}
    </section>
  );
}
