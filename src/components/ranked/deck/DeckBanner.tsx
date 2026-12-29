"use client";
import { PIRATES } from "@/data/davy-roster";
import { playClick } from "@/lib/sound";
import { deckOf, useDecks } from "./useDecks";
import "./deck.css";

/** The way into the deck room, beside the weekly raid. It says when something is waiting. */
export default function DeckBanner({ accountId, open }: { accountId: string | null; open: () => void }) {
  const { state } = useDecks(accountId), deck = deckOf(state), up = !!state?.locker && state.locker.stage !== "sunk", n = (state?.packs.length ?? 0) + (state?.plunder.length ?? 0) + (up ? 1 : 0), boss = state && !state.starting && !state.boss.won && state.boss.left ? PIRATES.get(state.boss.id)?.name : null;
  return <button type="button" className="dk-banner" aria-haspopup="dialog" data-room="decks" onClick={() => { playClick(); open(); }}>
    <span className="vc-mode-art" aria-hidden="true" /><span className="vc-mode-copy"><strong>DAVY BACK DECKS</strong><small>{up ? "Davy Jones' Locker has risen!" : state?.plunder.length ? "You have a pirate to steal!" : state?.packs.length ? `${state.packs.length} ${state.packs.length === 1 ? "pack" : "packs"} waiting for you` : deck && boss ? `${boss}'s crew is waiting` : deck ? `${deck.name} is equipped` : "Open packs and build your crew"}</small></span>
    {n > 0 && <b className="dk-dot" aria-label={`${n} waiting`}>{n}</b>}
  </button>;
}
