"use client";
import { useEffect, useState } from "react";
import { playClick } from "@/lib/sound";
import PirateCard, { cardLabel } from "./PirateCard";
import { deckOf, useDecks } from "./useDecks";
import "./deck.css";

/** Picking Davy Back Fight in the vote asks one thing: is there a deck? With one, it shows who is coming. Without one, there is a crew to borrow. */
export function DeckAsk({ accountId }: { accountId: string | null }) {
  const { state } = useDecks(accountId), [shut, setShut] = useState(false), deck = deckOf(state), ready = !!deck;
  useEffect(() => { if (!ready) return; const id = window.setTimeout(() => setShut(true), 4200); return () => window.clearTimeout(id); }, [ready]);
  if (!state || shut) return null; const close = () => { playClick(); setShut(true); };
  return deck ? <section className="mv-deck is-ready" role="status" onClick={() => setShut(true)}><b>{deck.name} is ready to sail</b><ul>{deck.pirates.map((id) => <li key={id} aria-label={cardLabel(id)}><PirateCard id={id} /></li>)}</ul></section>
    : <section className="mv-deck" role="alertdialog" aria-label="No deck equipped"><b>You don&apos;t have a deck equipped</b><p>{state.packs.length ? `You have ${state.packs.length} ${state.packs.length === 1 ? "pack" : "packs"} to open under Davy Back Decks.` : "Build one under Davy Back Decks."} For now you can borrow a crew. Nobody can be stolen in this match.</p><div><button type="button" onClick={close}>BORROW A CREW</button><button type="button" onClick={close}>PICK ANOTHER</button></div></section>;
}
