import { useId, type ReactNode } from "react";
import { CORRIDA_ACHIEVEMENT } from "@/lib/colosseum";
import "./corrida-badge.css";

const INK = "#14070c";
const useUid = () => `co${useId().replace(/[^a-zA-Z0-9]/g, "")}`;
const Metals = ({ uid }: { uid: string }) => <>
  <linearGradient id={`${uid}g`} x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#fff7d6" /><stop offset=".34" stopColor="#fbbf24" /><stop offset=".74" stopColor="#b9570a" /><stop offset="1" stopColor="#fde08a" /></linearGradient>
  <linearGradient id={`${uid}s`} x1=".15" y1="0" x2=".7" y2="1"><stop offset="0" stopColor="#ffffff" /><stop offset=".3" stopColor="#b9c6e4" /><stop offset=".66" stopColor="#5a688f" /><stop offset="1" stopColor="#1f2744" /></linearGradient>
  <linearGradient id={`${uid}h`} x1="0" y1="1" x2=".7" y2="0"><stop offset="0" stopColor="#6b4632" /><stop offset=".4" stopColor="#d9bd92" /><stop offset="1" stopColor="#fffaf0" /></linearGradient>
  <linearGradient id={`${uid}r`} x1=".5" y1="0" x2=".5" y2="1"><stop offset="0" stopColor="#ff6a5c" /><stop offset=".5" stopColor="#dc1f42" /><stop offset="1" stopColor="#5c0718" /></linearGradient>
  <clipPath id={`${uid}m`}><path d="M0 -16.5 C9 -16.5 14.4 -10.5 14.4 -1 L14.8 6 L12.6 13.4 L7.4 20.6 L3.2 16.8 L-3.2 16.8 L-7.4 20.6 L-12.6 13.4 L-14.8 6 L-14.4 -1 C-14.4 -10.5 -9 -16.5 0 -16.5 Z" /></clipPath>
</>;
/** Draws one half, then its reflection. */
const Both = ({ children }: { children: ReactNode }) => <>{children}<g transform="scale(-1 1)">{children}</g></>;
/** The champion: a war helm of black and bright steel, bull's horns, a tall crimson crest, and nothing behind the slits but two burning eyes. Centred on (0, 0). */
const Champion = ({ uid }: { uid: string }) => <g strokeLinejoin="round">
  <g stroke={INK} strokeWidth="1.5">
    <Both><path d="M5 -13 C9.5 -16 11.6 -20 11.4 -25.4 C7.8 -23.6 5.6 -21.4 4 -18 Z" fill="#8f1029" /><path d="M2.6 -14 C6.6 -18 7.8 -22.4 6.6 -28.2 C3.6 -25.6 2 -22.6 1 -18.4 Z" fill={`url(#${uid}r)`} /></Both>
    <path d="M0 -32.4 C3.4 -27 4 -21.4 2.8 -14 L-2.8 -14 C-4 -21.4 -3.4 -27 0 -32.4 Z" fill={`url(#${uid}r)`} />
  </g>
  <path d="M-.9 -28 C-2 -24 -2 -20 -1.4 -16.6 M5.4 -24.6 C5.4 -21.6 4.6 -19.4 3.4 -17.2 M-5.6 -24.6 C-5.6 -21.6 -4.8 -19.4 -3.6 -17.2" stroke="#ffb1a0" strokeWidth=".9" fill="none" strokeLinecap="round" opacity=".85" />
  <Both>
    <path d="M11.6 -2.2 C18 -.8 23.4 -3.8 25 -10.4 C26.2 -15.6 24.4 -20.6 20.6 -25.6 C21 -20.4 20.2 -16.6 17.8 -13.8 C15.8 -11.4 13.6 -10.6 10.4 -10.4 Z" fill={`url(#${uid}h)`} stroke={INK} strokeWidth="1.9" />
    <path d="M17.2 -2.2 C19 -5 19 -8.6 17.3 -12.8 M20.8 -4.2 C21.9 -7.4 21.6 -11.6 19.6 -15.6" stroke="#7c4f33" strokeWidth="1.05" fill="none" opacity=".8" />
    <path d="M20.6 -25.6 C24.4 -20.6 26 -15.8 25 -10.6 L21.4 -15.4 C20.6 -15.2 20 -14.8 19.2 -15.4 C20.4 -18 21 -21 20.6 -25.6 Z" fill={`url(#${uid}g)`} stroke={INK} strokeWidth="1.3" />
    <path d="M11.8 -1.4 L10 -11.4 L14.4 -11.8 C16 -8.4 16.2 -4.6 15.2 -1 Z" fill={`url(#${uid}g)`} stroke={INK} strokeWidth="1.4" />
  </Both>
  <path d="M0 -16.5 C9 -16.5 14.4 -10.5 14.4 -1 L14.8 6 L12.6 13.4 L7.4 20.6 L3.2 16.8 L-3.2 16.8 L-7.4 20.6 L-12.6 13.4 L-14.8 6 L-14.4 -1 C-14.4 -10.5 -9 -16.5 0 -16.5 Z" fill={`url(#${uid}s)`} stroke={INK} strokeWidth="2.1" />
  <path d="M0 -16.5 C9 -16.5 14.4 -10.5 14.4 -1 L14.8 6 L12.6 13.4 L7.4 20.6 L3.2 16.8 L0 16.8 Z" fill="#070b1e" opacity=".36" />
  <path d="M-11.4 -6 C-10 -10.6 -7.2 -13.2 -4 -14.2" stroke="#fff" strokeWidth="1.5" fill="none" strokeLinecap="round" opacity=".9" />
  {/* what is inside */}
  <path d="M-12.4 -1.4 L-3 3.4 L3 3.4 L12.4 -1.4 L11.6 5 L5.2 8.2 L4.2 17 L0 15.4 L-4.2 17 L-5.2 8.2 L-11.6 5 Z" fill="#0a0308" stroke={INK} strokeWidth="1" />
  <g className="laugh-tale-eyes"><Both><path d="M11.2 .6 L3.9 4.4 L5.6 6.6 L10.6 4.3 Z" fill="#ff2638" /><path d="M9.8 2.2 L5.6 4.5 L6.5 5.4 L9.5 3.9 Z" fill="#fff0d8" /></Both></g>
  {/* brow, nose guard and the edges of the cheeks, all in gold */}
  <g fill={`url(#${uid}g)`} stroke={INK} strokeWidth="1.25">
    <path d="M-2.3 1 L2.3 1 L2.9 10 L0 14.2 L-2.9 10 Z" />
    <path d="M-14.9 -5.4 L-3.6 -1.6 L0 -5.6 L3.6 -1.6 L14.9 -5.4 L14.6 -1.2 L3.4 3.4 L0 1 L-3.4 3.4 L-14.6 -1.2 Z" />
    <Both><path d="M14.7 5.4 L12.6 13.4 L7.4 20.6 L5 18.4 L9.6 12 L11.5 5.6 Z" /></Both>
  </g>
  <path d="M-1.7 -16.4 L1.7 -16.4 L1.9 -5 L0 -3.2 L-1.9 -5 Z" fill={`url(#${uid}g)`} stroke={INK} strokeWidth="1.1" />
  <Both><circle cx="9" cy="-2.9" r=".95" fill="#5c2306" /><path d="M8 -12.6 C10 -11 11.4 -8.8 12 -6.2" stroke="#dfe8ff" strokeWidth=".8" fill="none" opacity=".4" /></Both>
  <path d="M0 -8 L3.3 -3.6 L0 1.2 L-3.3 -3.6 Z" fill="#ef1f45" stroke={INK} strokeWidth="1.2" /><path d="M0 -6.6 L-2.1 -3.7 L0 -3.2 Z" fill="#ffc2cb" />
  <g clipPath={`url(#${uid}m)`}><g className="ck-sheen"><path d="M-7 -22 L0 -22 L-8 26 L-15 26 Z" fill="#fff" opacity=".42" /></g></g>
</g>;
/** Seven leaves of gold, the way the first tournament's champions wore them, with more of them. */
const LEAVES: readonly [number, number, number, number][] = [[15.4, 50.2, 76, .84], [10.4, 45.6, 52, .95], [7, 39.4, 32, 1], [5.4, 32.4, 14, 1], [5.8, 25.2, -6, .96], [8.4, 18.6, -26, .86]];
const Laurel = ({ uid }: { uid: string }) => <g stroke="#241018" strokeWidth="1.25" strokeLinejoin="round">{LEAVES.map(([x, y, a, z]) => <g key={y} transform={`translate(${x} ${y}) rotate(${a}) scale(${z})`}><path d="M6.4 4 C6.8 -.4 5.4 -3.6 2.2 -5.6 C1.4 -1.8 2.6 1.6 6.4 4 Z" fill="#b9650c" /><path d="M0 5.6 C-4.2 1.4 -4 -4.4 .4 -9 C4 -4.2 4 1.2 0 5.6 Z" fill={`url(#${uid}g)`} /><path d="M0 3 C-.5 -.6 -.2 -3.4 .3 -6" stroke="#8a4408" strokeWidth=".8" fill="none" /></g>)}</g>;

/** The full crest: the champion on the ruby shield and laurels of the first Colosseum. */
export function CorridaMedallion({ size = 48, dim = false, className = "" }: { size?: number; dim?: boolean; className?: string }) {
  const uid = useUid();
  return (
    <svg viewBox="0 0 64 64" width={size} height={size} aria-hidden="true" data-corrida-badge="" className={`shrink-0 select-none overflow-visible ${dim ? "is-dim grayscale opacity-55" : ""} ${className}`}>
      <defs><Metals uid={uid} /><radialGradient id={`${uid}a`}><stop offset="0" stopColor="#ffd27a" stopOpacity=".7" /><stop offset=".5" stopColor="#ff2f3c" stopOpacity=".42" /><stop offset="1" stopColor="#ff1f34" stopOpacity="0" /></radialGradient><linearGradient id={`${uid}c`} x1=".15" y1="0" x2=".85" y2="1"><stop offset="0" stopColor="#ff5c77" /><stop offset=".45" stopColor="#c8173a" /><stop offset="1" stopColor="#42050f" /></linearGradient><clipPath id={`${uid}p`}><path d="M13.4 49.4 L50.6 49.4 L48.4 60 L32 63 L15.6 60 Z" /></clipPath></defs>
      {!dim && <circle cx="32" cy="31" r="32" fill={`url(#${uid}a)`} />}
      <Laurel uid={uid} /><g transform="translate(64 0) scale(-1 1)"><Laurel uid={uid} /></g>
      <g strokeLinejoin="round"><path d="M21 12 L43 12 L51.6 21 L51.6 39.6 L32 54 L12.4 39.6 L12.4 21 Z" fill={`url(#${uid}g)`} stroke={INK} strokeWidth="2" /><path d="M22.8 15 L41.2 15 L48.6 22.6 L48.6 38 L32 50.2 L15.4 38 L15.4 22.6 Z" fill={`url(#${uid}c)`} stroke="#4a0917" strokeWidth="1.3" /><path d="M22.8 15 L32 30 L15.4 22.6 Z M41.2 15 L32 30 L48.6 22.6 Z" fill="#fff" opacity=".13" /><path d="M15.4 38 L32 30 L32 50.2 Z M48.6 38 L32 30 L48.6 22.6 Z" fill="#1a0208" opacity=".3" /></g>
      <g transform="translate(32 31.4) scale(.94)"><Champion uid={uid} /></g>
      <g stroke={INK} strokeWidth="1.6" strokeLinejoin="round"><path d="M15 51.4 L6.6 52.6 L10.2 56.4 L7.4 61 L18.4 61 Z M49 51.4 L57.4 52.6 L53.8 56.4 L56.6 61 L45.6 61 Z" fill={`url(#${uid}r)`} /><path d="M13.4 49.4 L50.6 49.4 L48.4 60 L32 63 L15.6 60 Z" fill={`url(#${uid}g)`} /></g>
      <path d="M16 51.2 H48" stroke="#fffbeb" strokeWidth="1" opacity=".85" /><path d="M17.6 58.7 L32 61.1 L46.4 58.7" stroke="#6b2c05" strokeWidth=".8" fill="none" opacity=".75" />
      <g stroke="#2a0a12" strokeWidth="1.75" strokeLinecap="square" fill="none"><path d="M20.6 53.4 H25.4 M23 53.4 V58.2" /><rect x="27.6" y="53.4" width="3.9" height="4.9" /><path d="M33.8 58.6 V53.4 H37.2 V56 H33.8" /><path d="M41 53.4 H44.4 V55.8 H42 M44.4 55.8 V58.2 H41" /></g>
      <g clipPath={`url(#${uid}p)`}><g className="ck-sheen" ><path d="M30 46 L37 46 L30 66 L23 66 Z" fill="#fff" opacity=".5" /></g></g>
    </svg>
  );
}
/** The small one that sits next to a captain's name. */
export function CorridaTag({ size = 25, className = "" }: { size?: number; className?: string }) {
  const uid = useUid(); return <span data-corrida-tag="true" title={`${CORRIDA_ACHIEVEMENT.title}: top 3 of The Grand Corrida`} className={`laugh-tale-tag ${className}`}><svg viewBox="-27 -34 54 56" width={size * 1.1} height={size * 1.14} aria-hidden="true" className="shrink-0 select-none"><defs><Metals uid={uid} /></defs><Champion uid={uid} /></svg></span>;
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
