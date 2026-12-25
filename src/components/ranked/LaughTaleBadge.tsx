import { useId } from "react";
import { LAUGH_TALE_ACHIEVEMENT } from "@/lib/laugh-tale";

const INK = "#14070c";
const useUid = () => `lt${useId().replace(/[^a-zA-Z0-9]/g, "")}`;

/** The crowned skull on its own, sized to match the Colosseum trophy beside a name. */
function Skull({ size }: { size: number }) {
  const uid = useUid();
  return (
    <svg viewBox="5 0 36 44" width={size * 0.82} height={size} aria-hidden="true" className="shrink-0 select-none">
        <defs>
        <linearGradient id={`${uid}g`} x1="0" y1="0" x2="1" y2="1">
        <stop offset="0" stopColor="#fffbeb"/>
        <stop offset=".38" stopColor="#fbbf24"/>
        <stop offset=".8" stopColor="#b45309"/>
        <stop offset="1" stopColor="#fcd34d"/>
        </linearGradient>
        <linearGradient id={`${uid}b`} x1=".2" y1="0" x2=".8" y2="1">
        <stop offset="0" stopColor="#ffffff"/>
        <stop offset=".55" stopColor="#f1e4c8"/>
        <stop offset="1" stopColor="#b08d62"/>
        </linearGradient>
        </defs>
        <g transform="translate(23 17.7) scale(.9)">
        <g strokeLinejoin="round">
        <path d="M-12.6 -1 L-13.4 6.4 L-11.2 12 L-12 14.6 L-7.6 17.4 L-6.6 24.4 L-3.4 26.6 L3.4 26.6 L6.6 24.4 L7.6 17.4 L12 14.6 L11.2 12 L13.4 6.4 L12.6 -1 Z" fill={`url(#${uid}b)`} stroke={INK} strokeWidth="2"/>
        <path d="M3 -1 L12.6 -1 L13.4 6.4 L11.2 12 L12 14.6 L7.6 17.4 L6.6 24.4 L3.4 26.6 L1.4 26.6 L3 17 L8.6 14 L9.6 5 Z" fill="#6b3f5e" opacity=".42"/>
        <path d="M-11.2 2.6 L-7 1.4 L-2.6 3.6 M11.2 2.6 L7 1.4 L2.6 3.6" stroke="#fff" strokeWidth="1" fill="none" opacity=".75"/>
        <path d="M-11 5.6 L-2.4 9.4 L-3.4 13.2 L-8 13.8 L-10.8 11 Z M11 5.6 L2.4 9.4 L3.4 13.2 L8 13.8 L10.8 11 Z M0 13 L2.2 17.4 L0 16.4 L-2.2 17.4 Z" fill={INK}/>
        <g className="laugh-tale-eyes">
        <path d="M-9.4 8 L-4 10.4 L-6.6 12 L-9.2 10.6 Z M9.4 8 L4 10.4 L6.6 12 L9.2 10.6 Z" fill="#ff2d3f"/>
        <path d="M-8 9.3 L-5.6 10.4 L-7.2 11 Z M8 9.3 L5.6 10.4 L7.2 11 Z" fill="#ffe08a"/>
        </g>
        <path d="M-6.2 19.6 L6.2 19.6 M-3.8 19.6 V24.8 M-1.3 19.6 V25.6 M1.3 19.6 V25.6 M3.8 19.6 V24.8" stroke={INK} strokeWidth="1.25" fill="none"/>
        </g>
        <g strokeLinejoin="round">
        <path d="M-13.6 1.6 L-17.4 -11 L-11 -6.4 L-8.6 -14.4 L-4 -7.6 L0 -18 L4 -7.6 L8.6 -14.4 L11 -6.4 L17.4 -11 L13.6 1.6 L0 4.2 Z" fill={`url(#${uid}g)`} stroke={INK} strokeWidth="1.9"/>
        <path d="M0 -18 L4 -7.6 L8.6 -14.4 L11 -6.4 L17.4 -11 L13.6 1.6 L0 4.2 Z" fill="#7c2d12" opacity=".3"/>
        <path d="M-13.9 -1.8 L0 .7 L13.9 -1.8" stroke={INK} strokeWidth="1" fill="none" opacity=".75"/>
        <path d="M-13 .1 L0 2.5" stroke="#fffbeb" strokeWidth="1" opacity=".9"/>
        <path d="M0 -10 L2.6 -5.6 L0 -1.4 L-2.6 -5.6 Z" fill="#ff2d3f" stroke={INK} strokeWidth=".9"/>
        <path d="M0 -8.6 L0 -5.6 L-1.6 -5.6 Z" fill="#ffd0d4"/>
        </g>
        </g>
    </svg>
  );
}

/** The full crest: the crowned skull on a gold shield, crossed swords behind it, and the 100 levels it took. */
export function LaughTaleMedallion({ size = 48, dim = false, className = "" }: { size?: number; dim?: boolean; className?: string }) {
  const uid = useUid();
  return (
    <svg viewBox="0 0 64 64" width={size} height={size} aria-hidden="true" className={`shrink-0 select-none ${dim ? "is-dim grayscale opacity-55" : ""} ${className}`}>
        <defs>
        <linearGradient id={`${uid}g`} x1="0" y1="0" x2="1" y2="1">
        <stop offset="0" stopColor="#fffbeb"/>
        <stop offset=".38" stopColor="#fbbf24"/>
        <stop offset=".8" stopColor="#b45309"/>
        <stop offset="1" stopColor="#fcd34d"/>
        </linearGradient>
        <linearGradient id={`${uid}v`} x1=".15" y1="0" x2=".85" y2="1">
        <stop offset="0" stopColor="#8b5cf6"/>
        <stop offset=".45" stopColor="#4c1d95"/>
        <stop offset="1" stopColor="#14062e"/>
        </linearGradient>
        <linearGradient id={`${uid}b`} x1=".2" y1="0" x2=".8" y2="1">
        <stop offset="0" stopColor="#ffffff"/>
        <stop offset=".55" stopColor="#f1e4c8"/>
        <stop offset="1" stopColor="#b08d62"/>
        </linearGradient>
        <radialGradient id={`${uid}h`}>
        <stop offset="0" stopColor="#fde68a" stopOpacity=".5"/>
        <stop offset=".55" stopColor="#8b5cf6" stopOpacity=".34"/>
        <stop offset="1" stopColor="#8b5cf6" stopOpacity="0"/>
        </radialGradient>
        </defs>
        <circle cx="32" cy="31" r="31" fill={`url(#${uid}h)`}/>
        <g transform="translate(32 33) scale(.98)">
        <g transform="rotate(-44)" stroke={INK} strokeLinejoin="round" strokeWidth="1.5">
        <path d="M-2.5 11 L-2.5 -28 L0 -33 L2.5 -28 L2.5 11 Z" fill="#e8f1ff"/>
        <path d="M0 -31.4 L1.7 -27.6 L1.7 11 L0 11 Z" fill="#7f93b8" stroke="none"/>
        <path d="M-7 10.4 L7 10.4 L5.6 14 L-5.6 14 Z" fill={`url(#${uid}g)`}/>
        <rect x="-1.7" y="14" width="3.4" height="7" fill="#7f1d1d"/>
        <circle cy="22.6" r="2.5" fill={`url(#${uid}g)`}/>
        </g>
        <g transform="rotate(44)" stroke={INK} strokeLinejoin="round" strokeWidth="1.5">
        <path d="M-2.5 11 L-2.5 -28 L0 -33 L2.5 -28 L2.5 11 Z" fill="#e8f1ff"/>
        <path d="M0 -31.4 L1.7 -27.6 L1.7 11 L0 11 Z" fill="#7f93b8" stroke="none"/>
        <path d="M-7 10.4 L7 10.4 L5.6 14 L-5.6 14 Z" fill={`url(#${uid}g)`}/>
        <rect x="-1.7" y="14" width="3.4" height="7" fill="#7f1d1d"/>
        <circle cy="22.6" r="2.5" fill={`url(#${uid}g)`}/>
        </g>
        </g>
        <path d="M32 9 L52 17 L50 38 L32 55 L14 38 L12 17 Z" fill={`url(#${uid}g)`} stroke={INK} strokeWidth="2" strokeLinejoin="round"/>
        <path d="M32 13 L48 19.4 L46.4 36.4 L32 50 L17.6 36.4 L16 19.4 Z" fill={`url(#${uid}v)`} stroke={INK} strokeWidth="1.3" strokeLinejoin="round"/>
        <g transform="translate(32 21.6) scale(.98)">
        <g strokeLinejoin="round">
        <path d="M-12.6 -1 L-13.4 6.4 L-11.2 12 L-12 14.6 L-7.6 17.4 L-6.6 24.4 L-3.4 26.6 L3.4 26.6 L6.6 24.4 L7.6 17.4 L12 14.6 L11.2 12 L13.4 6.4 L12.6 -1 Z" fill={`url(#${uid}b)`} stroke={INK} strokeWidth="2"/>
        <path d="M3 -1 L12.6 -1 L13.4 6.4 L11.2 12 L12 14.6 L7.6 17.4 L6.6 24.4 L3.4 26.6 L1.4 26.6 L3 17 L8.6 14 L9.6 5 Z" fill="#6b3f5e" opacity=".42"/>
        <path d="M-11.2 2.6 L-7 1.4 L-2.6 3.6 M11.2 2.6 L7 1.4 L2.6 3.6" stroke="#fff" strokeWidth="1" fill="none" opacity=".75"/>
        <path d="M-11 5.6 L-2.4 9.4 L-3.4 13.2 L-8 13.8 L-10.8 11 Z M11 5.6 L2.4 9.4 L3.4 13.2 L8 13.8 L10.8 11 Z M0 13 L2.2 17.4 L0 16.4 L-2.2 17.4 Z" fill={INK}/>
        <g className="laugh-tale-eyes">
        <path d="M-9.4 8 L-4 10.4 L-6.6 12 L-9.2 10.6 Z M9.4 8 L4 10.4 L6.6 12 L9.2 10.6 Z" fill="#ff2d3f"/>
        <path d="M-8 9.3 L-5.6 10.4 L-7.2 11 Z M8 9.3 L5.6 10.4 L7.2 11 Z" fill="#ffe08a"/>
        </g>
        <path d="M-6.2 19.6 L6.2 19.6 M-3.8 19.6 V24.8 M-1.3 19.6 V25.6 M1.3 19.6 V25.6 M3.8 19.6 V24.8" stroke={INK} strokeWidth="1.25" fill="none"/>
        </g>
        <g strokeLinejoin="round">
        <path d="M-13.6 1.6 L-17.4 -11 L-11 -6.4 L-8.6 -14.4 L-4 -7.6 L0 -18 L4 -7.6 L8.6 -14.4 L11 -6.4 L17.4 -11 L13.6 1.6 L0 4.2 Z" fill={`url(#${uid}g)`} stroke={INK} strokeWidth="1.7"/>
        <path d="M0 -18 L4 -7.6 L8.6 -14.4 L11 -6.4 L17.4 -11 L13.6 1.6 L0 4.2 Z" fill="#7c2d12" opacity=".3"/>
        <path d="M-13.9 -1.8 L0 .7 L13.9 -1.8" stroke={INK} strokeWidth="1" fill="none" opacity=".75"/>
        <path d="M-13 .1 L0 2.5" stroke="#fffbeb" strokeWidth="1" opacity=".9"/>
        <path d="M0 -10 L2.6 -5.6 L0 -1.4 L-2.6 -5.6 Z" fill="#ff2d3f" stroke={INK} strokeWidth=".9"/>
        <path d="M0 -8.6 L0 -5.6 L-1.6 -5.6 Z" fill="#ffd0d4"/>
        </g>
        </g>
        <g stroke={INK} strokeWidth="1.5" strokeLinejoin="round">
        <path d="M14.6 51 L8 52 L11.4 56 L8.6 60 L18 60 Z M49.4 51 L56 52 L52.6 56 L55.4 60 L46 60 Z" fill="#92400e"/>
        <path d="M13.6 50 L50.4 50 L48.6 59.4 L32 62 L15.4 59.4 Z" fill={`url(#${uid}g)`}/>
        </g>
        <path d="M16 51.6 H48" stroke="#fffbeb" opacity=".85"/>
        <g stroke="#2a0a12" strokeWidth="1.7" fill="none" strokeLinejoin="miter">
        <path d="M24.2 54.6 L26 53.4 V58.8"/>
        <rect x="29.4" y="53.7" width="4" height="4.9"/>
        <rect x="36.4" y="53.7" width="4" height="4.9"/>
        </g>
    </svg>
  );
}

/** The small one that sits next to a captain's name. */
export function LaughTaleTag({ size = 25, className = "" }: { size?: number; className?: string }) {
  return (
    <span data-laugh-tale-tag="true" title="Reached Laugh Tale: cleared all 100 Adventure levels" className={`laugh-tale-tag ${className}`}>
      <Skull size={size} />
    </span>
  );
}

/** The banner on a captain's card and profile. */
export default function LaughTaleBadge({ compact = false, className = "" }: { compact?: boolean; className?: string }) {
  return (
    <div
      data-laugh-tale-badge="true"
      className={`laugh-tale-showcase relative flex items-center overflow-hidden border border-amber-300/70 ${
        compact ? "mt-2.5 gap-2.5 px-2.5 py-1.5" : "mt-3 gap-3.5 px-3.5 py-2.5"
      } ${className}`}
    >
      <LaughTaleMedallion size={compact ? 38 : 56} />
      <div className="min-w-0 flex-1 text-left">
        <p className="font-pixel-display text-[10px] tracking-[0.18em] text-red-300">✦ END OF THE GRAND LINE ✦</p>
        <p className={`truncate font-pixel-display text-amber-50 ${compact ? "text-[13px] leading-tight" : "text-lg leading-snug"}`}>
          {LAUGH_TALE_ACHIEVEMENT.title.toUpperCase()}
        </p>
        <p className="truncate text-xs tracking-wider text-amber-200/90">All 100 Adventure levels cleared</p>
      </div>
    </div>
  );
}
