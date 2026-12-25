"use client";
import { useCallback, useEffect, useState } from "react";
import RoomScene from "./RoomScene";
import VoidPortrait from "../VoidPortrait";
import { Notice } from "../VoidWindow";
import { voyageRequest } from "@/lib/voyage-client";

interface Prisoner { characterId: string; bannedAt: string | null }

/** Impel Down, Level 6. Cheaters lose their names; only the character they used is left behind the bars. */
export default function Banned() {
  const [bans, setBans] = useState<Prisoner[] | null>(null), [error, setError] = useState("");
  const load = useCallback(async () => { try { setBans((await voyageRequest<{ bans: Prisoner[] }>("/api/ranked/bans")).bans ?? []); setError(""); } catch (e) { setError(e instanceof Error ? e.message : "Could not open Impel Down Level 6."); } }, []);
  useEffect(() => {
    const first = window.setTimeout(() => void load(), 0), id = window.setInterval(() => { if (document.visibilityState === "visible") void load(); }, 15_000), hear = () => void load();
    window.addEventListener("luffillion:moderation-changed", hear);
    return () => { window.clearTimeout(first); window.clearInterval(id); window.removeEventListener("luffillion:moderation-changed", hear); };
  }, [load]);
  const cells: Prisoner[][] = []; for (let i = 0; i < Math.max(1, bans?.length ?? 0); i += 6) cells.push((bans ?? []).slice(i, i + 6));
  return <>
    <div className="vj-top"><div className="vr-title is-flat"><h2 data-text="Impel Down">Impel Down</h2><p>Level 6 · Eternal Hell</p></div>{bans && <p className="vj-count"><b data-banned-count={bans.length}>{bans.length}</b><small>LOCKED UP</small></p>}</div>
    <Notice error={error} onRetry={() => void load()} />
    {!bans && !error && <p className="vr-load" role="status">Descending to Level 6…</p>}
    {bans && cells.map((cell, i) => <div key={i} className="vj-cell">
      <RoomScene room="bans" />
      <div className="vj-row" data-n={cell.length}>{cell.map((p, k) => <span key={k} className={cell.length > 3 && k % 2 ? "is-back" : ""}><VoidPortrait characterId={p.characterId} size={168} /></span>)}{!cell.length && <p>The cells are empty.</p>}</div>
      <div className="vj-bars" aria-hidden="true"><i /><i /></div>
      <p className="vj-no">CELL VI-{String(i + 1).padStart(2, "0")}</p>
    </div>)}
    <div className="vr-pad vj-copy"><h3>Erased from ranked history</h3><p>Cheaters caught in Ranked have their names erased and their equipped characters locked away in Level 6. All RP, streaks and bounty are permanently wiped.</p></div>
  </>;
}
