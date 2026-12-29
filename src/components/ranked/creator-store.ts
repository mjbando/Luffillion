import { useSyncExternalStore } from "react";
import type { CreatorPart, CreatorQuest } from "@/lib/creator-quest";
import { voyageRequest } from "@/lib/voyage-client";
export interface CreatorDrop { skin: string; accountId: string; part: CreatorPart; earned: CreatorPart[] }
interface State { quest: CreatorQuest | null; chest: CreatorDrop | null }
const NONE: State = { quest: null, chest: null };
let now = NONE; const ears = new Set<() => void>();
export function setCreator(s: State) { now = s.quest || s.chest ? s : NONE; for (const f of ears) f(); }
export const useCreator = () => useSyncExternalStore((f) => { ears.add(f); return () => { ears.delete(f); }; }, () => now, () => NONE);
export async function reloadCreator() { try { const d = await voyageRequest<{ creatorChest?: CreatorDrop | null; creatorQuest?: CreatorQuest | null }>("/api/notices"); setCreator({ quest: d.creatorQuest ?? null, chest: d.creatorChest ?? null }); } catch { /* asked again later */ } }
export const sawCreator = (kind: string) => voyageRequest("/api/notices", "POST", { seen: kind }).catch(() => undefined);
