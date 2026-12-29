"use client";
import { useEffect, useState } from "react";
import { playClick } from "@/lib/sound";
import FruitIcon from "../roulette/FruitIcon";
import { best } from "./best";
import { useTree } from "./useTree";
import "../deck/deck.css";
import "./fruits.css";

/** Picking Devil Fruit Roulette in the vote shows whose fruits are on the wheel: this captain's own, or eight on loan. */
export function FruitAsk({ accountId }: { accountId: string | null }) {
  const { state } = useTree(accountId), [shut, setShut] = useState(false), ready = !!state && !state.waiting.length;
  useEffect(() => { if (!ready) return; const id = window.setTimeout(() => setShut(true), 4200); return () => window.clearTimeout(id); }, [ready]);
  if (!state || shut) return null; const close = () => { playClick(); setShut(true); };
  return ready ? <section className="mv-deck ft-ask" role="status" onClick={() => setShut(true)}><b>Your {state.book.length} fruits are on the wheel</b><p>The weaker ones come up far more.</p><ul>{best(state.book).slice(0, 8).map((id) => <li key={id}><FruitIcon id={id} size={36} /></li>)}</ul></section>
    : <section className="mv-deck ft-ask" role="alertdialog" aria-label="Fruits are waiting on your tree"><b>{state.waiting.length === 8 ? "You don't have any fruits yet" : `${state.waiting.length} of your fruits are still asleep`}</b><p>Wake all eight on your Devil Fruit Tree to spin your own. For this match you can borrow eight.</p><div><button type="button" onClick={close}>BORROW EIGHT</button><button type="button" onClick={close}>PICK ANOTHER</button></div></section>;
}
