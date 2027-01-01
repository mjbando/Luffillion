"use client";
import Link from "next/link";
import { playClick } from "@/lib/sound";
import type { WatchCard } from "@/lib/watch";
import BattleList, { useBattles } from "./BattleList";

/** The best battles going on right now, in the lobby. Nothing at all while there are none. */
export default function LiveStrip({ most = 3, given, open }: { most?: number; /** The preview brings its own. */ given?: WatchCard[]; open?: (c: WatchCard) => void }) {
  const L = useBattles(10_000, given); if (!L?.length) return null;
  return <section className="ws" aria-label="Live battles"><header><h2><i />LIVE NOW</h2><Link href="/watch" onClick={playClick}>{L.length > most ? `All ${L.length} battles` : "Watch page"} ▸</Link></header><BattleList cards={L} most={most} open={open ?? ((c) => window.location.assign(`/watch?m=${c.id}`))} /></section>;
}
