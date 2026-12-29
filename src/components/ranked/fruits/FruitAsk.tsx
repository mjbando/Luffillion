"use client";
import { useEffect, useState } from "react";
import { ROULETTE_MIN_FRUITS } from "@/lib/ranked-vote";
import FruitIcon from "../roulette/FruitIcon";
import { best } from "./best";
import { useTree } from "./useTree";
import "../deck/deck.css";
import "./fruits.css";

export function FruitAsk({ accountId }: { accountId: string | null }) {
  const { state } = useTree(accountId), [shut, setShut] = useState(false), ready = !!state && state.book.length >= ROULETTE_MIN_FRUITS;
  useEffect(() => { if (!ready) return; const id = window.setTimeout(() => setShut(true), 4200); return () => window.clearTimeout(id); }, [ready]);
  if (!state || !ready || shut) return null;
  return <section className="mv-deck ft-ask" role="status" onClick={() => setShut(true)}><b>Your {state.book.length} fruits are on the wheel</b><p>The weaker ones come up far more.</p><ul>{best(state.book).slice(0, 8).map((id) => <li key={id}><FruitIcon id={id} size={36} /></li>)}</ul></section>;
}
