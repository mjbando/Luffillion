"use client";
import { useEffect, useState } from "react";
import { colosseumAct, COLOSSEUM_SCHEDULED_START_ISO } from "@/lib/colosseum";

/** Server time, ticking once a second (or slower). */
export function useNow(offset = 0, every = 1000) { const [now, set] = useState(() => Date.now() + offset); useEffect(() => { const id = window.setInterval(() => set(Date.now() + offset), every), f = requestAnimationFrame(() => set(Date.now() + offset)); return () => { window.clearInterval(id); cancelAnimationFrame(f); }; }, [offset, every]); return now; }
export const useAct = (startsAt: string | null | undefined, offset = 0) => { const now = useNow(offset, 5000); return colosseumAct(Date.parse(startsAt ?? COLOSSEUM_SCHEDULED_START_ISO), now); };
export const clock = (ms: number) => { const s = Math.max(0, Math.ceil(ms / 1000)), d = Math.floor(s / 86400), p = (n: number) => String(n).padStart(2, "0"); return { d, h: p(Math.floor((s % 86400) / 3600)), m: p(Math.floor(s / 60) % 60), s: p(s % 60) }; };
export const saved = (k: string) => { try { return localStorage.getItem(k); } catch { return null; } };
export const save = (k: string, v: string) => { try { localStorage.setItem(k, v); } catch { /* private mode */ } };
/** The browser remembers these once for each tournament. */
export const KEY = { door: "corrida-2-door", draw: "corrida-2-draw", finals: "corrida-2-finals", end: "corrida-2-end", last: "corrida-2-last" } as const;
