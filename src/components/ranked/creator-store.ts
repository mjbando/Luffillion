import { useSyncExternalStore } from "react";
import type { CreatorQuest } from "@/lib/creator-quest";
import { voyageRequest } from "@/lib/voyage-client";
let now: CreatorQuest | null = null; const ears = new Set<() => void>();
export function setQuest(q: CreatorQuest | null) { if (q === now || (q && now && JSON.stringify(q) === JSON.stringify(now))) return; now = q; for (const f of ears) f(); }
/** The creator's road, or null for everybody else. */
export const useQuest = () => useSyncExternalStore((f) => { ears.add(f); return () => { ears.delete(f); }; }, () => now, () => null);
export async function reloadQuest() { try { setQuest((await voyageRequest<{ quest: CreatorQuest }>("/api/creator")).quest); } catch { /* asked again later */ } }
