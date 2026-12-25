"use client";
import { useEffect, useState } from "react";
import VoidWindow, { RoomHead } from "../VoidWindow";
import { LEGENDARY_MOMENTS } from "@/lib/ranked-moments";
import { voyageRequest } from "@/lib/voyage-client";
import { playClick } from "@/lib/sound";

/** The captain's log: the legendary moments, each one stamped in when it happens. */
export default function Log({ onClose }: { onClose: () => void }) {
  const [got, setGot] = useState<Map<string, string | null>>(new Map());
  useEffect(() => { let live = true; voyageRequest<{ moments: { id: string; at: string | null }[] }>("/api/ranked/moments").then((d) => { if (live) setGot(new Map(d.moments.map((m) => [m.id, m.at]))); }).catch(() => undefined); return () => { live = false; }; }, []);
  const page = (from: number) => <ul className="vl-moments">{LEGENDARY_MOMENTS.slice(from, from + 3).map((m, i) => { const at = got.get(m.id); return <li key={m.id} data-got={got.has(m.id) || undefined}><i style={{ backgroundImage: `var(--a-mo_${from + i + 1})` }} aria-hidden="true" /><div><strong>{m.name}</strong><p>{m.how}</p>{got.has(m.id) && <small>Unlocked{at ? ` ${new Date(at).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" })}` : ""}</small>}</div></li>; })}</ul>;
  return <VoidWindow label="Captain’s log" room="log" onClose={onClose}>
    <RoomHead room="log" title="Captain’s Log" sub="Your legendary moments" />
    <div className="vl-desk"><div className="vl-book is-moments">
      <section><h3>Legendary moments <small>{got.size}/{LEGENDARY_MOMENTS.length}</small></h3>{page(0)}</section>
      <section><p className="vl-lead">They unlock in Ranked battles, against captains and bots.</p>{page(3)}<button type="button" className="vr-btn is-gold" onClick={() => { playClick(); onClose(); }}>RETURN TO HARBOR</button></section>
    </div></div>
  </VoidWindow>;
}
