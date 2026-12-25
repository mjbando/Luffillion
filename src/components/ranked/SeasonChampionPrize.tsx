"use client";
import { useEffect, useState } from "react";
import { voyageRequest } from "@/lib/voyage-client";
import { playClick } from "@/lib/sound";
import { OPEN_CHAMPION, type SeasonPrize } from "./ChampionPopup";

/** Season 1's champion, on the leaderboard. The champion can reopen their skin request from here. */
export default function SeasonChampionPrize() {
  const [prize, setPrize] = useState<SeasonPrize | null>(null);
  useEffect(() => { let live = true; voyageRequest<SeasonPrize>("/api/ranked/season-prize").then((d) => { if (live) setPrize(d); }).catch(() => undefined); return () => { live = false; }; }, []);
  if (!prize) return null;
  return <section className="mt-3 border border-amber-400/30 bg-amber-950/20 p-3 text-sm text-amber-100" aria-label="Season champion prize">
    <strong className="block text-amber-300">SEASON 1 CHAMPION</strong>
    <p>{!prize.ended ? "Finish Season 1 at #1 to have a skin of your choosing added to the game." : prize.winner ? `${prize.winner} finished Season 1 at #1. Their own skin is coming to the game.` : "Season 1 ended without a champion."}</p>
    {prize.isWinner && <button type="button" className="rk-btn-gold mt-2 px-3 py-1.5" onClick={() => { playClick(); window.dispatchEvent(new Event(OPEN_CHAMPION)); }}>{prize.request ? "CHANGE MY SKIN" : "CHOOSE MY SKIN"}</button>}
  </section>;
}
