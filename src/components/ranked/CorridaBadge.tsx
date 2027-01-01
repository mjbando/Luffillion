import { CORRIDA_ACHIEVEMENT } from "@/lib/colosseum";
import "./corrida-badge.css";

/** The full crest: the horned helmet with its crest alight, on a shield in the four blocks' colours, in gold laurels. */
export function CorridaMedallion({ size = 48, dim = false, className = "" }: { size?: number; dim?: boolean; className?: string }) {
  return <span aria-hidden="true" className={`ck-medal ${className}`} data-dim={dim || undefined} data-big={size >= 120 || undefined} style={{ width: size, height: size }} />;
}
/** The small one that sits next to a captain's name. */
export function CorridaTag({ size = 25, className = "" }: { size?: number; className?: string }) {
  return <span data-corrida-tag="true" title={`${CORRIDA_ACHIEVEMENT.title}: top 3 of The Grand Corrida`} className={`laugh-tale-tag ${className}`}><span aria-hidden="true" className="ck-tag" style={{ width: Math.round(size * 1.12), height: Math.round(size * 1.2) }} /></span>;
}
/** The banner on a captain's card and profile. */
export default function CorridaBadge({ compact = false, className = "" }: { compact?: boolean; className?: string }) {
  return (
    <div data-corrida-badge="true" className={`corrida-showcase relative flex items-center overflow-hidden border border-amber-300/70 ${compact ? "mt-2.5 gap-2.5 px-2.5 py-1.5" : "mt-3 gap-3.5 px-3.5 py-2.5"} ${className}`}>
      <CorridaMedallion size={compact ? 52 : 78} />
      <div className="min-w-0 flex-1 text-left">
        <p className="font-pixel-display text-[10px] tracking-[0.18em] text-orange-200">✦ THE GRAND CORRIDA ✦</p>
        <p className={`truncate font-pixel-display text-amber-50 ${compact ? "text-[13px] leading-tight" : "text-lg leading-snug"}`}>{CORRIDA_ACHIEVEMENT.title.toUpperCase()}</p>
        <p className="truncate text-xs tracking-wider text-amber-200/90">Top 3 after 48 hours</p>
      </div>
    </div>
  );
}
