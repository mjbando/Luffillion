"use client";
import { useEffect, useRef, type ReactNode } from "react";
import { createPortal } from "react-dom";

export const still = () => { try { return window.matchMedia("(prefers-reduced-motion: reduce)").matches; } catch { return false; } };
/** The whole screen, whatever the page behind it is doing. */
export function Full({ label, children, onSkip, skip }: { label: string; children: ReactNode; onSkip: () => void; skip: string | null }) {
  const box = useRef<HTMLDivElement>(null); useEffect(() => { const was = document.body.style.overflow, from = document.activeElement as HTMLElement | null; document.body.style.overflow = "hidden"; box.current?.focus(); return () => { document.body.style.overflow = was; from?.focus?.(); }; }, []);
  return createPortal(<div ref={box} className="cd-full" role="dialog" aria-modal="true" aria-label={label} tabIndex={-1} onKeyDown={(e) => { if (e.key === "Escape") onSkip(); }}>{children}{skip && <button type="button" className="cd-skip" onClick={onSkip}>{skip}</button>}</div>, document.body);
}
