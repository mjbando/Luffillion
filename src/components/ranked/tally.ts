import type { ParsedEntry } from "@/lib/daily";
/** What somebody typed in one battle, for the report at the end of it. */
export interface Typed { epic?: number; gold?: number; jack?: boolean }
export function tally(s: Typed, e: ParsedEntry) { if (e.tier === "epic" || e.tier === "luffillion") s.epic = (s.epic ?? 0) + 1; if (e.tier === "luffillion") s.gold = (s.gold ?? 0) + 1; if (e.name === "Jack") s.jack = true; }
export const typed = (s: Typed): Typed => ({ ...(s.epic ? { epic: s.epic } : {}), ...(s.gold ? { gold: s.gold } : {}), ...(s.jack ? { jack: true } : {}) });
