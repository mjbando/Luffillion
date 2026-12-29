"use client";
import { playClick } from "@/lib/sound";
import { deckOf, useDecks } from "./useDecks";
import "./deck.css";

/** The way into the deck room, beside the weekly raid. It says when something is waiting. */
export default function DeckBanner({ accountId, open }: { accountId: string | null; open: () => void }) {
  const { state } = useDecks(accountId), deck = deckOf(state), L = state?.locker, up = !!L && ["sealed", "asked", "open"].includes(L.stage), n = (state?.packs.length ?? 0) + (state?.plunder.length ?? 0) + (up ? 1 : 0);
  return <button type="button" className="dk-banner" aria-haspopup="dialog" data-room="decks" onClick={() => { playClick(); open(); }}>
    <span className="vc-mode-art" aria-hidden="true" /><span className="vc-mode-copy"><strong>DAVY BACK DECKS</strong><small>{state?.plunder.length ? "You have a pirate to steal!" : state?.packs.length ? `${state.packs.length} ${state.packs.length === 1 ? "pack" : "packs"} waiting for you` : up ? `Today's Locker holds ${L!.rarity === "epic" ? "an Epic" : L!.rarity === "rare" ? "a Rare" : "a Legendary"}` : deck ? `${deck.name} is equipped` : "Open packs and build your crew"}</small></span>
    {n > 0 && <b className="dk-dot" aria-label={`${n} waiting`}>{n}</b>}
  </button>;
}
