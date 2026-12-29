"use client";
import { useCallback, useEffect, useState } from "react";
import { voyageRequest } from "@/lib/voyage-client";
import type { TreeState } from "@/lib/fruit-tree";

/** One captain's fruits, shared by the menu, the vote and the room, so they never disagree. */
let kept: { id: string; state: TreeState } | null = null;
const CHANGED = "luffillion:fruits";
const keep = (id: string, state: TreeState) => { kept = { id, state }; window.dispatchEvent(new Event(CHANGED)); return state; };

export function useTree(id: string | null) {
  const [state, set] = useState<TreeState | null>(() => (kept && kept.id === id ? kept.state : null)), [error, setError] = useState("");
  const reload = useCallback(async () => { if (!id) return; try { keep(id, await voyageRequest<TreeState>("/api/ranked/fruits")); setError(""); } catch (e) { setError(e instanceof Error ? e.message : "Couldn't load your tree."); } }, [id]);
  useEffect(() => { const on = () => set(kept && kept.id === id ? kept.state : null); on(); window.addEventListener(CHANGED, on); return () => window.removeEventListener(CHANGED, on); }, [id]);
  useEffect(() => { const t = window.setTimeout(() => void reload(), 0); return () => window.clearTimeout(t); }, [reload]);
  /** Asks the server and keeps what it says. Throws with something worth showing. */
  const act = useCallback(async (body: Record<string, unknown>) => { if (!id) throw new Error("Sign in first."); return keep(id, await voyageRequest<TreeState>("/api/ranked/fruits", "POST", { ...body, accountId: id })); }, [id]);
  return { state: id ? state : null, error, reload, act };
}
