"use client";
import { useEffect, useRef, useState, type CSSProperties, type KeyboardEvent, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { X } from "lucide-react";
import PixelChest from "../../PixelChest";
import RoomScene from "./rooms/RoomScene";
import type { RoomId } from "./rooms/scenes";
import { playClick } from "@/lib/sound";

export const num = (n: number) => n.toLocaleString("en-US");
export const cap = (s: string) => s[0].toUpperCase() + s.slice(1);
export const RARITY: Record<string, string> = { creator: "#ffe27a", celestial: "#8ce8ff", mythic: "#ff7186", legendary: "#ffc94a", epic: "#c98aff", rare: "#6cb4ff", uncommon: "#5fe08c", common: "#c0cede" };
export const RARITY_ORDER = ["celestial", "mythic", "legendary", "epic", "rare", "uncommon", "common"] as const;

/** Keeps focus inside an open window, closes it on Escape and stops the page behind from scrolling. */
export function useWindow(onClose: () => void) {
  const ref = useRef<HTMLDivElement>(null), close = useRef(onClose);
  useEffect(() => { close.current = onClose; });
  useEffect(() => {
    const el = ref.current, before = document.activeElement as HTMLElement | null, was = document.body.style.overflow;
    document.body.style.overflow = "hidden"; document.body.dataset.windows = String(Number(document.body.dataset.windows ?? 0) + 1);
    (el?.querySelector<HTMLElement>('[role="tab"][aria-selected="true"]') ?? el?.querySelector<HTMLElement>("[data-close]"))?.focus({ preventScroll: true });
    const key = (e: globalThis.KeyboardEvent) => {
      const all = document.querySelectorAll("[data-void-window]");
      if (!el || all[all.length - 1] !== el) return; // only the top window listens
      if (e.key === "Escape") { e.preventDefault(); playClick(); close.current(); return; }
      if (e.key !== "Tab") return;
      const f = [...el.querySelectorAll<HTMLElement>('button:not(:disabled):not([tabindex="-1"]), a[href], input, summary, [tabindex="0"]')].filter((n) => n.offsetParent);
      if (!f.length) return;
      const first = f[0], last = f[f.length - 1], at = document.activeElement;
      if (e.shiftKey ? at === first || !el.contains(at) : at === last || !el.contains(at)) { e.preventDefault(); (e.shiftKey ? last : first).focus(); }
    };
    window.addEventListener("keydown", key);
    return () => { window.removeEventListener("keydown", key); document.body.style.overflow = was; const n = Number(document.body.dataset.windows ?? 1) - 1; if (n > 0) document.body.dataset.windows = String(n); else delete document.body.dataset.windows; before?.focus?.({ preventScroll: true }); };
  }, []);
  return ref;
}

export interface WindowTab<T extends string> { id: T; label: string; badge?: number; icon?: ReactNode }

/** The carved, gold-keyed window every ranked room opens in. */
export default function VoidWindow<T extends string>({ label, room, tabs, active, onTab, onClose, foot, children }: {
  label: string; room: RoomId | "grove" | "corrida"; tabs?: readonly WindowTab<T>[]; active?: T; onTab?: (id: T) => void; onClose: () => void; foot?: ReactNode; children: ReactNode;
}) {
  const ref = useWindow(onClose), body = useRef<HTMLDivElement>(null);
  useEffect(() => { body.current?.scrollTo(0, 0); const t = ref.current?.querySelector<HTMLElement>('[role="tab"][aria-selected="true"]'), bar = t?.parentElement; if (t && bar) bar.scrollLeft = t.offsetLeft - (bar.clientWidth - t.offsetWidth) / 2; }, [active, ref]);
  function step(e: KeyboardEvent<HTMLButtonElement>, i: number) {
    if (!tabs || (e.key !== "ArrowRight" && e.key !== "ArrowLeft")) return;
    e.preventDefault();
    const n = (i + (e.key === "ArrowRight" ? 1 : tabs.length - 1)) % tabs.length;
    playClick(); onTab?.(tabs[n].id);
    ref.current?.querySelectorAll<HTMLButtonElement>('[role="tab"]')[n]?.focus();
  }
  // Lives at the top of the page so nothing around it changes its size.
  return createPortal(
    <div className="vr-back" onMouseDown={(e) => { if (e.target === e.currentTarget) { playClick(); onClose(); } }}>
      <div ref={ref} role="dialog" aria-modal="true" aria-label={label} data-void-window={room} className={`vr-win is-${room}`}>
        <div className="vr-bar">
          {tabs ? <div role="tablist" aria-label="Ranked menu sections" className="vr-tabs">
            {tabs.map((t, i) => <button key={t.id} type="button" role="tab" aria-selected={active === t.id} tabIndex={active === t.id ? 0 : -1} onKeyDown={(e) => step(e, i)} onClick={() => { playClick(); onTab?.(t.id); }}>
              <span className="vr-tab-art" style={{ backgroundImage: `var(--a-m_${t.id})` }} aria-hidden="true">{t.icon}</span><span>{t.label}</span>
              {!!t.badge && <b className="vr-tab-dot" aria-label={`${t.badge} waiting`}>{t.badge}</b>}
            </button>)}
          </div> : <p className="vr-crumb">{label}</p>}
          <button type="button" data-close className="vr-x" aria-label={`Close ${label}`} onClick={() => { playClick(); onClose(); }}><X size={20} /></button>
        </div>
        <div ref={body} className="vr-body" tabIndex={-1}>{children}</div>
        {foot && <p className="vr-foot">{foot}</p>}
      </div>
    </div>, document.querySelector(".rk-ab") ?? document.body,
  );
}

/** Scene, engraved title and whatever belongs in the corner of the room. */
export function RoomHead({ room, title, sub, children, tall = false, step }: { room: RoomId; title: string; sub: string; children?: ReactNode; tall?: boolean; step?: number }) {
  return <header className={`vr-head ${tall ? "is-tall" : ""}`}>
    <RoomScene room={room} step={step} />
    <div className="vr-title"><h2 data-text={title}>{title}</h2><p>{sub}</p></div>
    {children && <div className="vr-corner">{children}</div>}
  </header>;
}

export function Purse({ label, value, art = "berries1" }: { label: string; value: ReactNode; art?: string }) {
  return <p className="vr-purse"><i style={{ backgroundImage: `var(--a-${art})` }} aria-hidden="true" /><span><small>{label}</small><b>{value}</b></span></p>;
}
export function Section({ title, note, right, children, id }: { title: string; note?: ReactNode; right?: ReactNode; children: ReactNode; id?: string }) {
  return <section className="vr-sec" id={id}><div className="vr-sec-top"><h3>{title}</h3><span className="vr-sec-line" aria-hidden="true" />{right}</div>{note && <p className="vr-sec-note">{note}</p>}{children}</section>;
}
/** The game's own pixel chest. `open`: already emptied. */
export function ChestArt({ tier, size = 136, open = false }: { tier: string; size?: number; open?: boolean }) {
  return <span className="vr-chest" aria-hidden="true" data-open={open || undefined} style={{ width: size, height: Math.round((size * 112) / 136) }}><PixelChest chest={tier as "common"} /></span>;
}
export function Bar({ value, max, label, tone = "gold" }: { value: number; max: number; label: string; tone?: string }) {
  const v = Math.min(value, max);
  return <span className={`vr-meter is-${tone}`} role="progressbar" aria-label={label} aria-valuemin={0} aria-valuemax={max} aria-valuenow={v}><i style={{ width: `${max ? (v / max) * 100 : 100}%` }} /></span>;
}
export const Pill = ({ rarity, children }: { rarity: string; children?: ReactNode }) => <span className="vr-pill" style={{ "--tone": RARITY[rarity] ?? RARITY.common } as CSSProperties}>{children ?? cap(rarity)}</span>;
export function Notice({ error, ok, onRetry }: { error?: string; ok?: string; onRetry?: () => void }) {
  return <>{error && <p role="alert" className="vr-note is-bad">{error} {onRetry && <button type="button" onClick={() => { playClick(); onRetry(); }}>Try again</button>}</p>}{ok && <p role="status" key={ok} className="vr-note is-ok">{ok}</p>}</>;
}
export function useNow(ms = 1000) {
  const [now, set] = useState(() => Date.now());
  useEffect(() => { const id = window.setInterval(() => set(Date.now()), ms); return () => window.clearInterval(id); }, [ms]);
  return now;
}
export const clock = (ms: number) => { const s = Math.max(0, Math.floor(ms / 1000)), p = (n: number) => String(n).padStart(2, "0"); return `${p(Math.floor(s / 3600))}:${p(Math.floor((s % 3600) / 60))}:${p(s % 60)}`; };

/** Small tabs that split a long room (or page column) into parts, so only one part shows at a time. */
export function SubTabs<T extends string>({ items, value, onChange, label, className = "" }: { items: readonly (readonly [T, string, number?])[]; value: T; onChange: (v: T) => void; label: string; className?: string }) {
  return <div className={`vr-sub ${className}`} role="group" aria-label={label}>{items.map(([id, text, n]) => <button key={id} type="button" data-sub={id} aria-pressed={value === id} onClick={() => { playClick(); onChange(id); }}>{text}{!!n && <b>{n}</b>}</button>)}</div>;
}
