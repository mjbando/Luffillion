"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { voyageRequest } from "@/lib/voyage-client";
import { playClick } from "@/lib/sound";

/** How far this captain is on The Lost Voyage. */
export default function AdventureLog({ accountId, revision }: { accountId: string; revision: string }) {
  const [d, set] = useState<{ cleared: number; voyage: number; count: number } | null>(null), [error, setError] = useState(""), [retry, setRetry] = useState(0);
  useEffect(() => {
    const ctrl = new AbortController();
    voyageRequest<{ signedIn: boolean; cleared: number; voyage: number; count: number }>("/api/voyage?log=1", "GET", undefined, ctrl.signal).then((r) => { if (!ctrl.signal.aborted && r.signedIn) { setError(""); set(r); } }).catch((e) => { if (!ctrl.signal.aborted) setError(e instanceof Error ? e.message : "Could not read your Adventure log."); });
    return () => ctrl.abort();
  }, [accountId, revision, retry]);
  return <section className="adventure-log" aria-labelledby="adventure-log-title">
    <div className="flex items-center justify-between gap-2"><h3 id="adventure-log-title" className="text-sm tracking-[.22em] text-amber-200">THE LOST VOYAGE</h3><Link href="/adventure" onClick={playClick} className="text-sm text-cyan-200 hover:underline">Open map ▸</Link></div>
    {error ? <p role="alert" className="text-base text-rose-200">{error} <button type="button" onClick={() => { playClick(); setRetry((n) => n + 1); }} className="underline">Retry</button></p> : !d ? <p className="py-3 text-slate-400">Reading your sea chart…</p> : <>
      <p className="mt-2 font-pixel-display text-xl text-white">{d.cleared}/{d.count} levels</p><p className="text-sm text-slate-400">{d.voyage > 1 ? `Voyage ${d.voyage} · ` : ""}{Math.floor(d.cleared / 6)}/10 arcs cleared</p>
      <div className="my-3 h-1 bg-white/10"><div className="h-full bg-amber-300" style={{ width: `${(d.cleared / d.count) * 100}%` }} /></div></>}
  </section>;
}
