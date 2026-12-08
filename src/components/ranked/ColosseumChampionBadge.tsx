"use client";

import { useId } from "react";

export function ColosseumChampionMedallion({
  size = 48,
  dim = false,
  className = "",
}: {
  size?: number;
  dim?: boolean;
  className?: string;
}) {
  const uid = useId().replace(/:/g, "");
  const goldGrad = `cc-gold-${uid}`;
  const rubyGrad = `cc-ruby-${uid}`;
  const haloGrad = `cc-halo-${uid}`;

  return (
    <svg
      viewBox="0 0 64 64"
      width={size}
      height={size}
      aria-hidden="true"
      className={`shrink-0 select-none ${dim ? "grayscale opacity-55" : ""} ${className}`}
    >
      <defs>
        <radialGradient id={haloGrad} cx="50%" cy="48%" r="50%">
          <stop offset="0%" stopColor="#fde68a" stopOpacity="0.55" />
          <stop offset="52%" stopColor="#ef385a" stopOpacity="0.32" />
          <stop offset="100%" stopColor="#ef385a" stopOpacity="0" />
        </radialGradient>
        <linearGradient id={goldGrad} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#fff7d6" />
          <stop offset="32%" stopColor="#fbbf24" />
          <stop offset="68%" stopColor="#d97706" />
          <stop offset="100%" stopColor="#fef08a" />
        </linearGradient>
        <linearGradient id={rubyGrad} x1="15%" y1="0%" x2="85%" y2="100%">
          <stop offset="0%" stopColor="#ff5c77" />
          <stop offset="45%" stopColor="#dc1f42" />
          <stop offset="100%" stopColor="#580819" />
        </linearGradient>
      </defs>

      {!dim && <circle cx="32" cy="31" r="30" fill={`url(#${haloGrad})`} />}

      {/* Left & right sculpted golden gladiator laurel wreaths */}
      <g fill={`url(#${goldGrad})`} stroke="#241018" strokeWidth="1.2" strokeLinejoin="round">
        <path d="M15 47 C9 42 7 35 9 28 C12 31 14 35 14 40 Z" />
        <path d="M12 39 C6 33 6 25 10 19 C13 23 14 27 13 33 Z" />
        <path d="M13 30 C9 23 11 16 16 12 C18 16 17 21 15 26 Z" />
        <path d="M17 21 C15 15 18 10 23 8 C23 12 21 16 19 20 Z" />

        <path d="M49 47 C55 42 57 35 55 28 C52 31 50 35 50 40 Z" />
        <path d="M52 39 C58 33 58 25 54 19 C51 23 50 27 51 33 Z" />
        <path d="M51 30 C55 23 53 16 48 12 C46 16 47 21 49 26 Z" />
        <path d="M47 21 C49 15 46 10 41 8 C41 12 43 16 45 20 Z" />
      </g>

      {/* Octagonal burnished-gold championship shield + Dressrosa crimson core */}
      <polygon
        points="22,11 42,11 50,20 50,38 32,51 14,38 14,20"
        fill={`url(#${goldGrad})`}
        stroke="#1b0b12"
        strokeWidth="2"
        strokeLinejoin="round"
      />
      <polygon
        points="24,14 40,14 47,21.5 47,36.5 32,47.5 17,36.5 17,21.5"
        fill={`url(#${rubyGrad})`}
        stroke="#4a0917"
        strokeWidth="1.2"
        strokeLinejoin="round"
      />

      {/* Top 3-spire gladiator champion crown */}
      <path
        d="M22 15 L24 7 L29 12 L32 5 L35 12 L40 7 L42 15 Z"
        fill={`url(#${goldGrad})`}
        stroke="#1b0b12"
        strokeWidth="1.5"
        strokeLinejoin="round"
      />
      <circle cx="32" cy="11" r="1.7" fill="#ef385a" />

      {/* Championship boxing glove / gladiator emblem inside ruby shield */}
      <g stroke="#240811" strokeWidth="1.4" strokeLinejoin="round">
        {/* Left & right crossed golden wrists */}
        <rect x="23" y="33" width="7" height="5" rx="1" transform="rotate(-24 26.5 35.5)" fill={`url(#${goldGrad})`} />
        <rect x="34" y="33" width="7" height="5" rx="1" transform="rotate(24 37.5 35.5)" fill={`url(#${goldGrad})`} />
        {/* Twin crimson-gold championship gloves */}
        <path
          d="M20 27 C19 22 24 19 29 21 C32 22 33 26 30 30 L23 32 C21 31 20 29 20 27 Z"
          fill="#ff4769"
        />
        <path
          d="M44 27 C45 22 40 19 35 21 C32 22 31 26 34 30 L41 32 C43 31 44 29 44 27 Z"
          fill="#e11d48"
        />
        {/* Specular glove highlights */}
        <path d="M22.5 23.5 C24.5 21.8 27.5 22 28.8 23.5" stroke="#ffe4e6" strokeWidth="1.3" strokeLinecap="round" fill="none" />
        <path d="M35.5 23.5 C37 22 40 21.8 41.5 23.5" stroke="#fecdd3" strokeWidth="1.3" strokeLinecap="round" fill="none" />
      </g>

      {/* Center 4-point mythic champion star */}
      <path
        d="M32 19 L34 25 L40 27 L34 29 L32 35 L30 29 L24 27 L30 25 Z"
        fill="#fffbeb"
        stroke="#b45309"
        strokeWidth="1"
      />

      {/* Bottom champion ribbon */}
      <path
        d="M15 48 L49 48 L46 57 L32 59.5 L18 57 Z"
        fill={`url(#${goldGrad})`}
        stroke="#1b0b12"
        strokeWidth="1.6"
        strokeLinejoin="round"
      />
      <path d="M18 50.2 L46 50.2" stroke="#fffbeb" strokeWidth="0.9" opacity="0.8" />
      {/* Crisp vector "TOP 3" glyph strokes */}
      <g stroke="#2a0a12" strokeWidth="1.55" strokeLinecap="square" fill="none">
        {/* T */}
        <path d="M22.5 52 H26.5 M24.5 52 V56.2" />
        {/* O */}
        <rect x="28.2" y="52" width="3.4" height="4.2" />
        {/* P */}
        <path d="M33.4 56.2 V52 H36.4 V54.1 H33.4" />
        {/* 3 */}
        <path d="M39 52 H42 V54.1 H39.6 M42 54.1 V56.2 H39" />
      </g>
    </svg>
  );
}

const PODIUM_PALETTE: Record<
  1 | 2 | 3,
  {
    hi: string;
    mid: string;
    lo: string;
    rim: string;
    text: string;
    flameOuter: string;
    flameInner: string;
    plateTop: string;
    plateBot: string;
    label: string;
  }
> = {
  1: {
    hi: "#fffbeb",
    mid: "#fbbf24",
    lo: "#b45309",
    rim: "#fde047",
    text: "#fef08a",
    flameOuter: "#ff3b5c",
    flameInner: "#fde047",
    plateTop: "#4c0519",
    plateBot: "#1c040d",
    label: "Colosseum Tournament #1 Champion",
  },
  2: {
    hi: "#ffffff",
    mid: "#cbd5e1",
    lo: "#475569",
    rim: "#e2e8f0",
    text: "#f8fafc",
    flameOuter: "#fb7185",
    flameInner: "#ffe4e6",
    plateTop: "#31102f",
    plateBot: "#130719",
    label: "Colosseum Tournament #2 Runner-Up",
  },
  3: {
    hi: "#ffedd5",
    mid: "#ea580c",
    lo: "#7c2d12",
    rim: "#fdba74",
    text: "#ffedd5",
    flameOuter: "#f97316",
    flameInner: "#fef08a",
    plateTop: "#3b110b",
    plateBot: "#180605",
    label: "Colosseum Tournament #3 Finalist",
  },
};

export function ColosseumInlineTrophyIcon({
  place = 1,
  size = 25,
  className = "",
}: {
  place?: 1 | 2 | 3;
  size?: number;
  className?: string;
}) {
  const uid = useId().replace(/:/g, "");
  const tier: 1 | 2 | 3 = place === 2 || place === 3 ? place : 1;
  const pal = PODIUM_PALETTE[tier];
  const metalGrad = `cct-metal-${uid}`;
  const plateGrad = `cct-plate-${uid}`;

  return (
    <svg
      viewBox="0 0 46 44"
      width={size}
      height={size}
      aria-hidden="true"
      className={`shrink-0 select-none ${className}`}
    >
      <defs>
        <linearGradient id={metalGrad} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor={pal.hi} />
          <stop offset="40%" stopColor={pal.mid} />
          <stop offset="82%" stopColor={pal.lo} />
          <stop offset="100%" stopColor={pal.mid} />
        </linearGradient>
        <linearGradient id={plateGrad} x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor={pal.plateTop} />
          <stop offset="100%" stopColor={pal.plateBot} />
        </linearGradient>
      </defs>

      {/* Roaring Dressrosa Arena Flame rising from the chalice */}
      <path
        d="M15.5 11 C15 6.2 18.2 3.8 19.6 6.6 C20.4 3.2 23 0.8 23 0.8 C23 0.8 25.6 3.2 26.4 6.6 C27.8 3.8 31 6.2 30.5 11 Z"
        fill={pal.flameOuter}
        stroke="#16060c"
        strokeWidth="1.5"
        strokeLinejoin="round"
      />
      <path
        d="M19.2 10.6 C19.4 7.5 21.4 5.4 23 3.8 C24.6 5.4 26.6 7.5 26.8 10.6 Z"
        fill={pal.flameInner}
      />

      {/* Sculpted twin Gladiator C-scroll Trophy Handles */}
      <path
        d="M11.5 12.5 C4.2 12.5 3.2 22.8 10.8 25.4 L13.2 22.8 C7.8 21.2 8.2 15.5 12.2 15.5 Z"
        fill={`url(#${metalGrad})`}
        stroke="#14070c"
        strokeWidth="1.6"
        strokeLinejoin="round"
      />
      <path
        d="M34.5 12.5 C41.8 12.5 42.8 22.8 35.2 25.4 L32.8 22.8 C38.2 21.2 37.8 15.5 33.8 15.5 Z"
        fill={`url(#${metalGrad})`}
        stroke="#14070c"
        strokeWidth="1.6"
        strokeLinejoin="round"
      />

      {/* Tapered Championship Chalice Bowl, Stem & Stepped Pedestal Base */}
      <polygon
        points="9.5,9.5 36.5,9.5 33.2,29.5 26.8,31.5 26.8,35.5 33.5,37 34.5,41.5 11.5,41.5 12.5,37 19.2,35.5 19.2,31.5 12.8,29.5"
        fill={`url(#${metalGrad})`}
        stroke="#14070c"
        strokeWidth="1.8"
        strokeLinejoin="round"
      />
      {/* Top rim highlight & dark pedestal plaque trim */}
      <line x1="11.5" y1="11.2" x2="34.5" y2="11.2" stroke={pal.hi} strokeWidth="1.1" opacity="0.9" />
      <rect x="14" y="38" width="18" height="2.2" rx="0.8" fill="#1a0710" opacity="0.8" />

      {/* Center Dark-Crimson Gladiator Faceplate */}
      <rect
        x="11.5"
        y="13"
        width="23"
        height="15"
        rx="3"
        fill={`url(#${plateGrad})`}
        stroke="#12040a"
        strokeWidth="1.8"
      />
      <rect
        x="12.2"
        y="13.7"
        width="21.6"
        height="13.6"
        rx="2.4"
        fill="none"
        stroke={pal.rim}
        strokeWidth="1"
        opacity="0.85"
      />

      {/* Crisp "#1", "#2", or "#3" Placement Numbering */}
      <g stroke="#090206" strokeWidth="3.1" strokeLinecap="square" strokeLinejoin="miter" fill="none">
        {/* '#' glyph */}
        <path d="M16.2 16.5 V24.5 M19.6 16.5 V24.5 M14.6 19.1 H21.2 M14.6 21.9 H21.2" />
        {tier === 1 && <path d="M24.8 18.0 L27.0 16.6 V24.4 M24.6 24.4 H29.4" />}
        {tier === 2 && <path d="M24.0 16.7 H29.8 V20.5 H24.0 V24.4 H30.0" />}
        {tier === 3 && <path d="M24.0 16.7 H29.8 V20.5 H25.0 M29.8 20.5 V24.4 H24.0" />}
      </g>
      <g stroke={pal.text} strokeWidth="1.95" strokeLinecap="square" strokeLinejoin="miter" fill="none">
        {/* '#' glyph */}
        <path d="M16.2 16.5 V24.5 M19.6 16.5 V24.5 M14.6 19.1 H21.2 M14.6 21.9 H21.2" />
        {tier === 1 && <path d="M24.8 18.0 L27.0 16.6 V24.4 M24.6 24.4 H29.4" />}
        {tier === 2 && <path d="M24.0 16.7 H29.8 V20.5 H24.0 V24.4 H30.0" />}
        {tier === 3 && <path d="M24.0 16.7 H29.8 V20.5 H25.0 M29.8 20.5 V24.4 H24.0" />}
      </g>
    </svg>
  );
}

export function ColosseumChampionTag({
  place = 1,
  className = "",
  size = 25,
}: {
  place?: 1 | 2 | 3;
  className?: string;
  size?: number;
}) {
  const tier: 1 | 2 | 3 = place === 2 || place === 3 ? place : 1;
  return (
    <span
      data-colosseum-winner-tag="true"
      data-colosseum-place={String(tier)}
      title={PODIUM_PALETTE[tier].label}
      className={`rk-colosseum-tag ${className}`}
    >
      <ColosseumInlineTrophyIcon place={tier} size={size} />
    </span>
  );
}

export default function ColosseumChampionBadge({
  variant = "showcase",
  compact = false,
  size,
  dim = false,
  className = "",
}: {
  variant?: "showcase" | "medallion" | "tag";
  compact?: boolean;
  size?: number;
  dim?: boolean;
  className?: string;
}) {
  if (variant === "tag") return <ColosseumChampionTag className={className} />;
  if (variant === "medallion") return <ColosseumChampionMedallion size={size ?? 48} dim={dim} className={className} />;

  return (
    <div
      data-colosseum-winner-badge="true"
      className={`rk-colosseum-showcase relative overflow-hidden border border-amber-300/75 bg-gradient-to-r from-[#2c0914] via-[#4a1020] to-[#2b1708] shadow-[0_0_22px_rgba(239,56,90,0.28),inset_0_0_18px_rgba(251,191,36,0.14)] ${
        compact ? "mt-2.5 flex items-center gap-2.5 px-2.5 py-1.5" : "mt-3 flex items-center gap-3.5 px-3.5 py-2.5"
      } ${className}`}
    >
      <span
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 h-[2px] bg-gradient-to-r from-transparent via-amber-200/90 to-transparent"
      />
      <ColosseumChampionMedallion size={size ?? (compact ? 38 : 56)} />
      <div className="min-w-0 flex-1 text-left">
        <p className="font-pixel-display text-[10px] tracking-[0.18em] text-amber-300">
          ✦ DRESSROSA ARENA HONOR ✦
        </p>
        <p className={`truncate font-pixel-display text-amber-50 ${compact ? "text-[13px] leading-tight" : "text-lg leading-snug"}`}>
          {compact ? "COLOSSEUM CHAMPION" : "COLOSSEUM TOURNAMENT WINNER"}
        </p>
        <p className="truncate text-xs tracking-wider text-rose-200/90">
          {compact ? "Top 3 Winner · 1 of 3 Exclusive" : "Top 3 Gladiator · 1 of 3 Exclusive Champion Badge"}
        </p>
      </div>
    </div>
  );
}
