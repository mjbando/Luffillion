"use client";
import "@/app/ranked/void-sprites.css";
import "@/app/ranked/void-celestials.css";
import Link from "next/link";
import { useEffect, useState } from "react";
import { ArrowLeft } from "lucide-react";
import { playClick } from "@/lib/sound";
import type { WatchCard } from "@/lib/watch";
import BattleList, { useBattles } from "./BattleList";
import Viewer from "./Viewer";

const address = (c: WatchCard | null) => window.history.replaceState(null, "", c ? `/watch?m=${c.id}` : "/watch");
/** Every live battle, and the one you picked. */
export default function WatchPage() {
  const L = useBattles(), [on, setOn] = useState<WatchCard | null>(null), [asked, setAsked] = useState<string | null>(null);
  const pick = (c: WatchCard | null) => { setOn(c); address(c); };
  useEffect(() => { const t = window.setTimeout(() => setAsked(new URLSearchParams(window.location.search).get("m")), 0); return () => window.clearTimeout(t); }, []);
  // A link straight to one battle opens it as soon as the list is in.
  useEffect(() => { if (!asked || !L) return; const t = window.setTimeout(() => { setAsked(null); const c = L.find((x) => x.id === asked); if (c) { setOn(c); address(c); } }, 0); return () => window.clearTimeout(t); }, [asked, L]);
  const others = (L ?? []).filter((c) => c.id !== on?.id), next = others.length ? () => pick(others[0]) : null;
  if (on) return <Viewer key={on.id} card={on} onClose={() => pick(null)} onNext={next} />;
  return <main className="wp"><nav><Link href="/ranked" onClick={playClick}><ArrowLeft size={18} aria-hidden="true" /> Ranked</Link></nav><header><p>FROM THE STANDS</p><h1>LIVE BATTLES</h1><span>Pick a battle and watch it happen. The highest in the tournament come first.</span></header>
    {!L ? <p className="wp-note" role="status">Looking for battles…</p> : L.length ? <BattleList cards={L} open={pick} /> : <div className="wp-none"><span aria-hidden="true" /><h2>The arena is quiet</h2><p>Nobody is fighting a ranked battle right now. This page fills up by itself when someone does.</p><Link href="/ranked" onClick={playClick}>START ONE YOURSELF</Link></div>}</main>;
}
