"use client";
import { playClick } from "@/lib/sound";
import { useTree } from "./useTree";
import "../deck/deck.css";
import "./fruits.css";

/** The way to the tree, beside the raid and the decks. It says when a fruit is waiting. */
export default function TreeBanner({ accountId, open }: { accountId: string | null; open: () => void }) {
  const { state: s } = useTree(accountId), n = s ? s.waiting.length + (s.ripe ? 1 : 0) : 0;
  return <button type="button" className="dk-banner ft-banner" aria-haspopup="dialog" data-room="grove" onClick={() => { playClick(); open(); }}>
    <span className="vc-mode-art" aria-hidden="true" /><span className="vc-mode-copy"><strong>DEVIL FRUIT TREE</strong><small>{s?.waiting.length ? `${s.waiting.length} ${s.waiting.length === 1 ? "fruit" : "fruits"} waiting for you` : s?.ripe ? "A fruit is ripe!" : s?.next.length ? `${s.book.length} fruits · Next: ${s.sun}/${s.need} sunlight` : s ? "Your book is full" : "Grow the fruits on your wheel"}</small></span>
    {n > 0 && <b className="dk-dot" aria-label={`${n} waiting`}>{n}</b>}
  </button>;
}
