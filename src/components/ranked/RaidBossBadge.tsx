import { useId } from "react";
import { RAID_BOSS_ACHIEVEMENT } from "@/lib/raid-boss";

const INK = "#14070c";
const useUid = () => `rb${useId().replace(/[^a-zA-Z0-9]/g, "")}`;

/** The slain demon on its own, sized to match the other honors beside a name. */
function Demon({ size }: { size: number }) {
  const uid = useUid();
  return (
    <svg viewBox="1 0 44 46" width={size} height={size} aria-hidden="true" className="shrink-0 select-none">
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
        <linearGradient id={`${uid}s`} x1="0" y1="0" x2="1" y2="1">
        <stop offset="0" stopColor="#9cc3f5"/>
        <stop offset=".42" stopColor="#3a63ab"/>
        <stop offset="1" stopColor="#142450"/>
        </linearGradient>
        </defs>
        <g transform="translate(23 21.2) scale(.9)">
        <g strokeLinejoin="round">
        <path d="M-8 -1 L-13.6 -5 L-15.4 -12 L-12.6 -18.4 L-20.4 -12.6 L-20.8 -4 L-16.6 3.4 L-11.4 6 Z" fill={`url(#${uid}b)`} stroke={INK} strokeWidth="2.1"/>
        <path d="M-14.8 -2.4 L-18.6 -.2 M-16.2 -7 L-20 -5.8" stroke="#8a5a3c" strokeWidth="1.2" fill="none"/>
        <path d="M8 -1 L13.6 -5 L15.4 -12 L12.6 -18.4 L20.4 -12.6 L20.8 -4 L16.6 3.4 L11.4 6 Z" fill={`url(#${uid}b)`} stroke={INK} strokeWidth="2.1"/>
        <path d="M14.8 -2.4 L18.6 -.2 M16.2 -7 L20 -5.8" stroke="#8a5a3c" strokeWidth="1.2" fill="none"/>
        <path d="M-12.4 -.6 L-6 -4.4 L0 -2 L6 -4.4 L12.4 -.6 L13.4 7.4 L16 12 L10.6 15 L9 21.6 L4.4 26.4 L0 24.4 L-4.4 26.4 L-9 21.6 L-10.6 15 L-16 12 L-13.4 7.4 Z" fill={`url(#${uid}s)`} stroke={INK} strokeWidth="2.1"/>
        <path d="M0 -2 L6 -4.4 L12.4 -.6 L13.4 7.4 L16 12 L10.6 15 L9 21.6 L4.4 26.4 L0 24.4 Z" fill="#050914" opacity=".34"/>
        <path d="M-11.6 .4 L-6 -2.8 L-2.6 -1.4 M-14 11.6 L-9.8 13.6" stroke="#bfe3ff" strokeWidth="1.1" fill="none" opacity=".85"/>
        <path d="M-12.6 5 L-3 9.6 L-4 13.4 L-9 13.4 Z M12.6 5 L3 9.6 L4 13.4 L9 13.4 Z" fill={INK}/>
        <g className="laugh-tale-eyes">
        <path d="M-10.6 7.2 L-4.6 10.2 L-6.6 12.2 L-8.8 12 Z M10.6 7.2 L4.6 10.2 L6.6 12.2 L8.8 12 Z" fill="#22e6ff"/>
        <path d="M-8.8 9 L-6.4 10.4 L-7.8 11.2 Z M8.8 9 L6.4 10.4 L7.8 11.2 Z" fill="#fff"/>
        </g>
        <path d="M-8 16.4 L8 16.4 L6.6 21.4 L3.8 23.8 L-3.8 23.8 L-6.6 21.4 Z" fill={INK}/>
        <path d="M-7 16.8 L-5.6 21.6 L-4 16.8 Z M7 16.8 L5.6 21.6 L4 16.8 Z M-3.4 16.8 L-2.2 19.4 L-1 16.8 Z M3.4 16.8 L2.2 19.4 L1 16.8 Z M-3.4 23.6 L-2.2 21.2 L-1 23.6 Z M3.4 23.6 L2.2 21.2 L1 23.6 Z" fill="#fff7e0"/>
        <path d="M-2.4 2.6 L-5.6 4.4 M2.6 1.4 L6.4 1 L8.4 3 M2.2 5 L4.6 6.6" stroke="#8af6ff" strokeWidth="1.2" fill="none" strokeLinecap="round"/>
        </g>
        <g stroke={INK} strokeWidth="1.8" strokeLinejoin="round">
        <path d="M-2.7 -9 L2.7 -9 L2.7 8.6 L0 13.4 L-2.7 8.6 Z" fill="#f2f8ff"/>
        <path d="M0 -8.4 L1.8 -8.4 L1.8 8.4 L0 11.6 Z" fill="#8296bd" stroke="none"/>
        <path d="M-7.4 -13 L-6.2 -9.2 L6.2 -9.2 L7.4 -13 L3 -11.8 L-3 -11.8 Z" fill={`url(#${uid}g)`}/>
        <rect x="-1.8" y="-18.4" width="3.6" height="6.8" fill="#b91c1c"/>
        <circle cy="-19.4" r="2.6" fill={`url(#${uid}g)`}/>
        </g>
        </g>
    </svg>
  );
}

/** The full crest: a horned demon run through with a sword, on a gold and sea-blue shield. */
export function RaidBossMedallion({ size = 48, dim = false, className = "" }: { size?: number; dim?: boolean; className?: string }) {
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
        <stop offset="0" stopColor="#67e8f9"/>
        <stop offset=".42" stopColor="#0e7490"/>
        <stop offset="1" stopColor="#04202e"/>
        </linearGradient>
        <linearGradient id={`${uid}b`} x1=".2" y1="0" x2=".8" y2="1">
        <stop offset="0" stopColor="#ffffff"/>
        <stop offset=".55" stopColor="#f1e4c8"/>
        <stop offset="1" stopColor="#b08d62"/>
        </linearGradient>
        <linearGradient id={`${uid}s`} x1="0" y1="0" x2="1" y2="1">
        <stop offset="0" stopColor="#9cc3f5"/>
        <stop offset=".42" stopColor="#3a63ab"/>
        <stop offset="1" stopColor="#142450"/>
        </linearGradient>
        <radialGradient id={`${uid}h`}>
        <stop offset="0" stopColor="#fde68a" stopOpacity=".45"/>
        <stop offset=".55" stopColor="#22d3ee" stopOpacity=".34"/>
        <stop offset="1" stopColor="#22d3ee" stopOpacity="0"/>
        </radialGradient>
        </defs>
        <circle cx="32" cy="31" r="31" fill={`url(#${uid}h)`}/>
        <path d="M32 7.6 L45 11 L54 20 L51.4 37 L32 54 L12.6 37 L10 20 L19 11 Z" fill={`url(#${uid}g)`} stroke={INK} strokeWidth="2" strokeLinejoin="round"/>
        <path d="M32 11.8 L43.2 14.8 L49.8 21.6 L47.8 35.4 L32 49.2 L16.2 35.4 L14.2 21.6 L20.8 14.8 Z" fill={`url(#${uid}v)`} stroke={INK} strokeWidth="1.3" strokeLinejoin="round"/>
        <g transform="translate(32 25) scale(.97)">
        <g strokeLinejoin="round">
        <path d="M-8 -1 L-13.6 -5 L-15.4 -12 L-12.6 -18.4 L-20.4 -12.6 L-20.8 -4 L-16.6 3.4 L-11.4 6 Z" fill={`url(#${uid}b)`} stroke={INK} strokeWidth="2"/>
        <path d="M-14.8 -2.4 L-18.6 -.2 M-16.2 -7 L-20 -5.8" stroke="#8a5a3c" strokeWidth="1.2" fill="none"/>
        <path d="M8 -1 L13.6 -5 L15.4 -12 L12.6 -18.4 L20.4 -12.6 L20.8 -4 L16.6 3.4 L11.4 6 Z" fill={`url(#${uid}b)`} stroke={INK} strokeWidth="2"/>
        <path d="M14.8 -2.4 L18.6 -.2 M16.2 -7 L20 -5.8" stroke="#8a5a3c" strokeWidth="1.2" fill="none"/>
        <path d="M-12.4 -.6 L-6 -4.4 L0 -2 L6 -4.4 L12.4 -.6 L13.4 7.4 L16 12 L10.6 15 L9 21.6 L4.4 26.4 L0 24.4 L-4.4 26.4 L-9 21.6 L-10.6 15 L-16 12 L-13.4 7.4 Z" fill={`url(#${uid}s)`} stroke={INK} strokeWidth="2"/>
        <path d="M0 -2 L6 -4.4 L12.4 -.6 L13.4 7.4 L16 12 L10.6 15 L9 21.6 L4.4 26.4 L0 24.4 Z" fill="#050914" opacity=".34"/>
        <path d="M-11.6 .4 L-6 -2.8 L-2.6 -1.4 M-14 11.6 L-9.8 13.6" stroke="#bfe3ff" strokeWidth="1.1" fill="none" opacity=".85"/>
        <path d="M-12.6 5 L-3 9.6 L-4 13.4 L-9 13.4 Z M12.6 5 L3 9.6 L4 13.4 L9 13.4 Z" fill={INK}/>
        <g className="laugh-tale-eyes">
        <path d="M-10.6 7.2 L-4.6 10.2 L-6.6 12.2 L-8.8 12 Z M10.6 7.2 L4.6 10.2 L6.6 12.2 L8.8 12 Z" fill="#22e6ff"/>
        <path d="M-8.8 9 L-6.4 10.4 L-7.8 11.2 Z M8.8 9 L6.4 10.4 L7.8 11.2 Z" fill="#fff"/>
        </g>
        <path d="M-8 16.4 L8 16.4 L6.6 21.4 L3.8 23.8 L-3.8 23.8 L-6.6 21.4 Z" fill={INK}/>
        <path d="M-7 16.8 L-5.6 21.6 L-4 16.8 Z M7 16.8 L5.6 21.6 L4 16.8 Z M-3.4 16.8 L-2.2 19.4 L-1 16.8 Z M3.4 16.8 L2.2 19.4 L1 16.8 Z M-3.4 23.6 L-2.2 21.2 L-1 23.6 Z M3.4 23.6 L2.2 21.2 L1 23.6 Z" fill="#fff7e0"/>
        <path d="M-2.4 2.6 L-5.6 4.4 M2.6 1.4 L6.4 1 L8.4 3 M2.2 5 L4.6 6.6" stroke="#8af6ff" strokeWidth="1.2" fill="none" strokeLinecap="round"/>
        </g>
        <g stroke={INK} strokeWidth="1.7" strokeLinejoin="round">
        <path d="M-2.7 -9 L2.7 -9 L2.7 8.6 L0 13.4 L-2.7 8.6 Z" fill="#f2f8ff"/>
        <path d="M0 -8.4 L1.8 -8.4 L1.8 8.4 L0 11.6 Z" fill="#8296bd" stroke="none"/>
        <path d="M-7.4 -13 L-6.2 -9.2 L6.2 -9.2 L7.4 -13 L3 -11.8 L-3 -11.8 Z" fill={`url(#${uid}g)`}/>
        <rect x="-1.8" y="-18.4" width="3.6" height="6.8" fill="#b91c1c"/>
        <circle cy="-19.4" r="2.6" fill={`url(#${uid}g)`}/>
        </g>
        </g>
        <g stroke={INK} strokeWidth="1.5" strokeLinejoin="round">
        <path d="M14.6 51 L8 52 L11.4 56 L8.6 60 L18 60 Z M49.4 51 L56 52 L52.6 56 L55.4 60 L46 60 Z" fill="#92400e"/>
        <path d="M13.6 50 L50.4 50 L48.6 59.4 L32 62 L15.4 59.4 Z" fill={`url(#${uid}g)`}/>
        </g>
        <path d="M16 51.6 H48" stroke="#fffbeb" opacity=".85"/>
        <g stroke="#2a0a12" strokeWidth="1.6" fill="none" strokeLinejoin="miter" strokeLinecap="square">
        <path d="M20.4 58.6 V53.8 H23.6 V56.2 H20.6 M22.2 56.4 L23.8 58.6"/>
        <path d="M26.6 58.6 V55 L28.3 53.8 L30 55 V58.6 M26.8 57 H29.8"/>
        <path d="M33.4 53.8 V58.6"/>
        <path d="M37 53.8 V58.6 H38.8 L40.6 57.2 V55.2 L38.8 53.8 Z"/>
        </g>
    </svg>
  );
}

/** The small one that sits next to a captain's name. */
export function RaidBossTag({ size = 25, className = "" }: { size?: number; className?: string }) {
  return (
    <span data-raid-boss-tag="true" title="Raid Boss Slayer: defeated a Weekly Raid boss" className={`laugh-tale-tag ${className}`}>
      <Demon size={size} />
    </span>
  );
}

/** The banner on a captain's card and profile. */
export default function RaidBossBadge({ compact = false, className = "" }: { compact?: boolean; className?: string }) {
  return (
    <div
      data-raid-boss-badge="true"
      className={`raid-boss-showcase relative flex items-center overflow-hidden border border-amber-300/70 ${
        compact ? "mt-2.5 gap-2.5 px-2.5 py-1.5" : "mt-3 gap-3.5 px-3.5 py-2.5"
      } ${className}`}
    >
      <RaidBossMedallion size={compact ? 38 : 56} />
      <div className="min-w-0 flex-1 text-left">
        <p className="font-pixel-display text-[10px] tracking-[0.18em] text-cyan-200">✦ WEEKLY RAID HONOR ✦</p>
        <p className={`truncate font-pixel-display text-amber-50 ${compact ? "text-[13px] leading-tight" : "text-lg leading-snug"}`}>
          {RAID_BOSS_ACHIEVEMENT.title.toUpperCase()}
        </p>
        <p className="truncate text-xs tracking-wider text-amber-200/90">Defeated a Weekly Raid boss</p>
      </div>
    </div>
  );
}
