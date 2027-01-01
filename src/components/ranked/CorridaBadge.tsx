import { useId } from "react";
import { CORRIDA_ACHIEVEMENT } from "@/lib/colosseum";

const INK = "#14070c";
const useUid = () => `co${useId().replace(/[^a-zA-Z0-9]/g, "")}`;
const Metals = ({ uid }: { uid: string }) => <>
  <linearGradient id={`${uid}g`} x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#fffbeb" /><stop offset=".36" stopColor="#ffc93c" /><stop offset=".8" stopColor="#b45309" /><stop offset="1" stopColor="#fde08a" /></linearGradient>
  <linearGradient id={`${uid}h`} x1=".2" y1="0" x2=".8" y2="1"><stop offset="0" stopColor="#ffffff" /><stop offset=".45" stopColor="#c9d4ea" /><stop offset="1" stopColor="#566384" /></linearGradient>
  <linearGradient id={`${uid}f`} x1=".5" y1="0" x2=".5" y2="1"><stop offset="0" stopColor="#ff3b2f" /><stop offset=".55" stopColor="#ff8a1e" /><stop offset="1" stopColor="#ffe27a" /></linearGradient>
</>;
/** A horned gladiator helmet with a burning crest, centred on (0, 0), about 40 wide and 40 tall. */
const Helmet = ({ uid }: { uid: string }) => <g strokeLinejoin="round">
  <path d="M0 -25 C3 -20 2 -18 5 -16 C6 -19 5 -21 7 -23 C10 -18 9 -14 8 -9 L-8 -9 C-10 -13 -10 -17 -6 -21 C-6 -18 -5 -17 -3 -16 C-3 -20 -2 -22 0 -25 Z" fill={`url(#${uid}f)`} stroke={INK} strokeWidth="1.7" />
  <path d="M0 -19 C2 -15 4 -14 3 -9 L-3 -9 C-4 -13 -1 -15 0 -19 Z" fill="#fff3b8" />
  <path d="M-10 -5 C-17 -5 -20 -10 -19 -18 C-15 -14 -13 -12 -8 -11 Z M10 -5 C17 -5 20 -10 19 -18 C15 -14 13 -12 8 -11 Z" fill={`url(#${uid}g)`} stroke={INK} strokeWidth="1.7" />
  <path d="M-11 3 C-12 -8 -7 -12.5 0 -12.5 C7 -12.5 12 -8 11 3 L11.5 11 L6 17 L3.4 13.6 L2.6 4 L-2.6 4 L-3.4 13.6 L-6 17 L-11.5 11 Z" fill={`url(#${uid}h)`} stroke={INK} strokeWidth="1.9" />
  <path d="M0 -12.5 C7 -12.5 12 -8 11 3 L11.5 11 L6 17 L3.4 13.6 L2.6 4 L0 4 Z" fill="#26304e" opacity=".32" />
  <path d="M-11.3 -1.6 L0 -4.4 L11.3 -1.6 L11.1 1.8 L0 -.8 L-11.1 1.8 Z" fill={`url(#${uid}g)`} stroke={INK} strokeWidth="1.1" />
  <path d="M-9 3.6 L-3.4 2.4 L-4 7 L-7.6 7.2 Z M9 3.6 L3.4 2.4 L4 7 L7.6 7.2 Z" fill={INK} />
  <path className="laugh-tale-eyes" d="M-7.6 4.3 L-4.4 3.8 L-4.7 5.8 L-6.9 5.9 Z M7.6 4.3 L4.4 3.8 L4.7 5.8 L6.9 5.9 Z" fill="#ffb02e" />
  <path d="M-8 -7.6 C-6 -10 -3.6 -10.8 -1.4 -11" stroke="#fff" strokeWidth="1.1" fill="none" opacity=".85" />
</g>;

/** The full crest: the helmet on a shield quartered in the four blocks' colours, with the two halves' swords behind it. */
export function CorridaMedallion({ size = 48, dim = false, className = "" }: { size?: number; dim?: boolean; className?: string }) {
  const uid = useUid(), sword = (a: number) => <g key={a} transform={`rotate(${a})`} stroke={INK} strokeLinejoin="round" strokeWidth="1.5"><path d="M-2.6 12 L-2.6 -27 L0 -33 L2.6 -27 L2.6 12 Z" fill="#eef4ff" /><path d="M0 -31.4 L1.8 -26.6 L1.8 12 L0 12 Z" fill="#8494b8" stroke="none" /><path d="M-7 11.4 L7 11.4 L5.6 15 L-5.6 15 Z" fill={`url(#${uid}g)`} /><circle cy="22" r="2.6" fill={`url(#${uid}g)`} /></g>;
  return (
    <svg viewBox="0 0 64 64" width={size} height={size} aria-hidden="true" className={`shrink-0 select-none ${dim ? "is-dim grayscale opacity-55" : ""} ${className}`}>
      <defs><Metals uid={uid} /><radialGradient id={`${uid}a`}><stop offset="0" stopColor="#ffdf8a" stopOpacity=".6" /><stop offset=".55" stopColor="#ff5a1e" stopOpacity=".34" /><stop offset="1" stopColor="#ff5a1e" stopOpacity="0" /></radialGradient><clipPath id={`${uid}c`}><path d="M32 12 L49 18 L47.4 37 L32 51 L16.6 37 L15 18 Z" /></clipPath></defs>
      <circle cx="32" cy="31" r="31" fill={`url(#${uid}a)`} />
      <g transform="translate(32 33)">{[-46, 46].map(sword)}</g>
      <path d="M32 7.6 L53 15.4 L51 38.6 L32 56 L13 38.6 L11 15.4 Z" fill={`url(#${uid}g)`} stroke={INK} strokeWidth="2" strokeLinejoin="round" />
      <g clipPath={`url(#${uid}c)`}><path d="M10 8 H32 V31 H10 Z" fill="#c81e3a" /><path d="M32 8 H54 V31 H32 Z" fill="#1f5fd0" /><path d="M10 31 H32 V56 H10 Z" fill="#0f8a66" /><path d="M32 31 H54 V56 H32 Z" fill="#d97a06" /><path d="M10 8 H54 L10 52 Z" fill="#fff" opacity=".13" /></g>
      <path d="M32 12 L49 18 L47.4 37 L32 51 L16.6 37 L15 18 Z M32 12 V51 M15 31 H49" fill="none" stroke={INK} strokeWidth="1.5" strokeLinejoin="round" />
      <g transform="translate(32 33) scale(.96)"><Helmet uid={uid} /></g>
      <g stroke={INK} strokeWidth="1.5" strokeLinejoin="round"><path d="M14.6 51 L8 52 L11.4 56 L8.6 60 L18 60 Z M49.4 51 L56 52 L52.6 56 L55.4 60 L46 60 Z" fill="#8a1020" /><path d="M13.6 50.4 L50.4 50.4 L48.6 59.4 L32 62 L15.4 59.4 Z" fill={`url(#${uid}g)`} /></g>
      <path d="M16 52 H48" stroke="#fffbeb" opacity=".85" />
      <path d="M32 52.6 L33.5 55 L36.4 55.3 L34.2 57.1 L34.9 59.8 L32 58.4 L29.1 59.8 L29.8 57.1 L27.6 55.3 L30.5 55 Z M21 53.8 L22 55.4 L23.8 55.6 L22.4 56.8 L22.8 58.5 L21 57.6 L19.2 58.5 L19.6 56.8 L18.2 55.6 L20 55.4 Z M43 53.8 L44 55.4 L45.8 55.6 L44.4 56.8 L44.8 58.5 L43 57.6 L41.2 58.5 L41.6 56.8 L40.2 55.6 L42 55.4 Z" fill="#8a1020" />
    </svg>
  );
}
/** The small one that sits next to a captain's name. */
export function CorridaTag({ size = 25, className = "" }: { size?: number; className?: string }) {
  const uid = useUid(); return <span data-corrida-tag="true" title={`${CORRIDA_ACHIEVEMENT.title}: top 3 of The Grand Corrida`} className={`laugh-tale-tag ${className}`}><svg viewBox="-21 -27 42 46" width={size * 0.92} height={size} aria-hidden="true" className="shrink-0 select-none"><defs><Metals uid={uid} /></defs><Helmet uid={uid} /></svg></span>;
}
/** The banner on a captain's card and profile. */
export default function CorridaBadge({ compact = false, className = "" }: { compact?: boolean; className?: string }) {
  return (
    <div data-corrida-badge="true" className={`corrida-showcase relative flex items-center overflow-hidden border border-amber-300/70 ${compact ? "mt-2.5 gap-2.5 px-2.5 py-1.5" : "mt-3 gap-3.5 px-3.5 py-2.5"} ${className}`}>
      <CorridaMedallion size={compact ? 38 : 56} />
      <div className="min-w-0 flex-1 text-left">
        <p className="font-pixel-display text-[10px] tracking-[0.18em] text-orange-200">✦ THE GRAND CORRIDA ✦</p>
        <p className={`truncate font-pixel-display text-amber-50 ${compact ? "text-[13px] leading-tight" : "text-lg leading-snug"}`}>{CORRIDA_ACHIEVEMENT.title.toUpperCase()}</p>
        <p className="truncate text-xs tracking-wider text-amber-200/90">Top 3 after 48 hours in the arena</p>
      </div>
    </div>
  );
}
