"use client";
import { useEffect, useId, useRef } from "react";
import { usePathname } from "next/navigation";
import { hideLoading, showLoading, warmLoading, type Place } from "./loading";

const PLACES: Record<string, Place> = { "/": "home", "/ranked": "ranked", "/adventure": "voyage" };
/** Keeps the loading screen up while `on`. `now` takes it away without the short stay. */
export function useLoading(on: boolean, place: Place, now = false) {
  const id = useId(), key = `use${id}`;
  useEffect(() => { if (!on) return; showLoading(place, key); return () => hideLoading(key, now); }, [on, place, key, now]);
}
/** Raises the loading screen the moment someone heads for another part of the game, and lowers it once that page has taken over. */
export default function LoadingGate() {
  const path = usePathname(), was = useRef(path);
  useEffect(() => { const idle = window.setTimeout(warmLoading, 2500); return () => window.clearTimeout(idle); }, []);
  useEffect(() => {
    let late = 0; const go = (e: MouseEvent) => { if (e.defaultPrevented && e.type !== "click") return; if (e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return; const a = (e.target as Element | null)?.closest?.("a"); if (!a || a.target === "_blank" || a.origin !== window.location.origin) return; const place = PLACES[a.pathname]; if (!place || a.pathname === window.location.pathname) return; showLoading(place, "travel"); window.clearTimeout(late); late = window.setTimeout(() => hideLoading("travel"), 15_000); };
    document.addEventListener("click", go, true); return () => { document.removeEventListener("click", go, true); window.clearTimeout(late); };
  }, []);
  useEffect(() => { if (was.current === path) return; was.current = path; const id = window.setTimeout(() => hideLoading("travel"), 120); return () => window.clearTimeout(id); }, [path]);
  return null;
}
