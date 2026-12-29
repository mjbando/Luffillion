"use client";
import { useCallback, useEffect, useState } from "react";
import { voyageRequest } from "@/lib/voyage-client";
import type { DeckState } from "@/lib/davy-deck";

/** One captain's crew, shared by the menu, the vote and the room, so they never disagree. */
let kept: { id: string; state: DeckState } | null = null;
const CHANGED = "luffillion:decks";
const keep = (id: string, state: DeckState) => { kept = { id, state }; window.dispatchEvent(new Event(CHANGED)); return state; };
/** The equipped deck, if everybody in it is still aboard. */
export const deckOf = (s: DeckState | null) => s?.decks.find((d) => d.slot === s.equipped && d.pirates.every((id) => s.crew.some((c) => c.id === id))) ?? null;

export function useDecks(id: string | null) {
  const [state, set] = useState<DeckState | null>(() => (kept && kept.id === id ? kept.state : null)), [error, setError] = useState("");
  const reload = useCallback(async () => { if (!id) return; try { keep(id, await voyageRequest<DeckState>("/api/ranked/deck")); setError(""); } catch (e) { setError(e instanceof Error ? e.message : "Couldn't load your crew."); } }, [id]);
  useEffect(() => { const on = () => set(kept && kept.id === id ? kept.state : null); on(); window.addEventListener(CHANGED, on); return () => window.removeEventListener(CHANGED, on); }, [id]);
  useEffect(() => { const t = window.setTimeout(() => void reload(), 0); return () => window.clearTimeout(t); }, [reload]);
  /** Asks the server and keeps what it says. Throws with something worth showing. */
  const act = useCallback(async (body: Record<string, unknown>) => { if (!id) throw new Error("Sign in first."); return keep(id, await voyageRequest<DeckState>("/api/ranked/deck", "POST", { ...body, accountId: id })); }, [id]);
  return { state: id ? state : null, error, reload, act };
}
