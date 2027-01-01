"use client";
import { useEffect, useRef, useState } from "react";
import { Eye } from "lucide-react";
import CharacterPortrait from "../CharacterPortrait";
import { crest } from "../ranked/result/RankUp";
import { BlockCrest } from "../ranked/corrida/Parts";
import { playClick } from "@/lib/sound";
import { MODE_NAME, type WatchCard, type WatchSide } from "@/lib/watch";
import "./list.css";

const ART = { classic: "md_classic-01c7b0c5", showdown: "md_exec-0a6512b2", davyback: "md_davy-6a20d8fc", roulette: "md_fruit-f4a5aae2", vote: "md_vote-cf2c1549" } as const;
/** The battles going on right now, asked for again every few seconds while somebody is looking. */
export function useBattles(every = 6000, given?: WatchCard[]): WatchCard[] | null {
  const [L, set] = useState<WatchCard[] | null>(given ?? null), on = useRef(true);
  useEffect(() => { if (given) return; on.current = true; let t = 0; const ask = async () => { if (!document.hidden) try { const r = await fetch("/api/ranked/watch"); if (r.ok && on.current) set(((await r.json()) as { live: WatchCard[] }).live); else if (!r.ok && on.current) set((was) => was ?? []); } catch { if (on.current) set((was) => was ?? []); } if (on.current) t = window.setTimeout(() => void ask(), every); }; t = window.setTimeout(() => void ask(), 50); return () => { on.current = false; window.clearTimeout(t); }; }, [every, given]);
  return L;
}
function Half({ s, lives, flip }: { s: WatchSide; lives: number | null; flip?: boolean }) {
  return <div className="wl-half" data-flip={flip || undefined}><span className="wl-who"><CharacterPortrait characterId={s.characterId} size={92} /></span><b title={s.username}>{s.username}</b><small>{s.block !== undefined ? <><BlockCrest block={s.block} size={17} /> #{s.place} · {s.points} pts</> : <><i style={{ backgroundImage: `url(${crest(s.rank)})` }} /> {s.rankName}</>}</small>{lives !== null && <span className="wl-hearts">{[0, 1, 2].map((i) => <i key={i} data-on={i < lives || undefined} />)}</span>}</div>;
}
export default function BattleList({ cards, open, most = 24 }: { cards: readonly WatchCard[]; open: (c: WatchCard) => void; most?: number }) {
  return <ul className="wl">{cards.slice(0, most).map((c) => <li key={c.id}><button type="button" className="wl-card" data-final={c.final || undefined} onClick={() => { playClick(); open(c); }} aria-label={`Watch ${c.p1.username} against ${c.p2.username}`}>
    <span className="wl-art" style={{ backgroundImage: `url(/art/${ART[c.mode ?? "vote"]}.png)` }} aria-hidden="true" /><span className="wl-top"><em><i />{c.final ? "FINAL 100" : "LIVE"}</em><span>{c.mode ? MODE_NAME[c.mode] : "Choosing a battle"}</span>{c.watching > 0 && <span className="wl-eyes"><Eye size={15} aria-hidden="true" /> {c.watching}</span>}</span>
    <span className="wl-fight"><Half s={c.p1} lives={c.lives?.[0] ?? null} /><b className="wl-vs" aria-hidden="true">VS</b><Half s={c.p2} lives={c.lives?.[1] ?? null} flip /></span><span className="wl-go">▶ WATCH</span></button></li>)}</ul>;
}
