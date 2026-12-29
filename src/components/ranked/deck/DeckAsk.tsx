"use client";
import { useEffect, useState } from "react";
import PirateCard, { cardLabel } from "./PirateCard";
import { deckOf, useDecks } from "./useDecks";
import "./deck.css";

export function DeckAsk({ accountId }: { accountId: string | null }) {
  const { state } = useDecks(accountId), [shut, setShut] = useState(false), deck = deckOf(state), ready = !!deck;
  useEffect(() => { if (!ready) return; const id = window.setTimeout(() => setShut(true), 4200); return () => window.clearTimeout(id); }, [ready]);
  if (!deck || shut) return null;
  return <section className="mv-deck is-ready" role="status" onClick={() => setShut(true)}><b>{deck.name} is ready to sail</b><ul>{deck.pirates.map((id) => <li key={id} aria-label={cardLabel(id)}><PirateCard id={id} /></li>)}</ul></section>;
}
