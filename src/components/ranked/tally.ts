import type { ParsedEntry } from "@/lib/daily";
/** What somebody typed in one battle, for the report at the end of it. The server checks every answer again and does its own counting. */
export interface Typed { said?: [string, string][] }
const KEEP = 40, big = (e: ParsedEntry) => e.tier === "epic" || e.tier === "luffillion" || e.name === "Jack";
/** The rare ones always go in. The everyday ones only while there is room. */
export function tally(s: Typed, e: ParsedEntry, question: string) { const L = (s.said ??= []); if (big(e) ? L.length < KEEP : L.length < 12) L.push([question, e.name]); }
/** Kept well inside what one request may carry: a report that is too long would lose the whole battle. */
export const typed = (s: Typed): Typed => { const L = [...(s.said ?? [])]; while (L.length && new TextEncoder().encode(JSON.stringify(L)).length > 2800) L.pop(); return L.length ? { said: L } : {}; };
