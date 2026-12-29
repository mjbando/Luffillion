"use client";
import { useCallback, useEffect, useState } from "react";
import type { RankedMatchView } from "@/lib/ranked-types";
import { PIRATES } from "@/data/davy-roster";
import type { LockerView, PlunderView } from "@/lib/davy-deck";
import { voyageRequest } from "@/lib/voyage-client";
import { playClick } from "@/lib/sound";
import PirateCard from "./PirateCard";
import dynamic from "next/dynamic";
import Steal from "./Steal";
import { useDecks } from "./useDecks";

const Locker = dynamic(() => import("./Locker"), { ssr: false });

/** Once a ranked Davy Back Fight is over: the loser hides somebody, the winner takes one of the rest, and the loser sees who it was. */
export default function AfterFight(props: { match: RankedMatchView; accountId: string }) {
  const { state, act, reload } = useDecks(props.accountId), [open, setOpen] = useState<LockerView | null>(null), [off, setOff] = useState(false), l = state?.locker, up = l && l.match === props.match.id && l.stage !== "sunk" ? l : null, stealing = state?.plunder.some((p) => p.match === props.match.id);
  if (open) return <Locker locker={open} act={act} owned={new Set(state?.crew.map((c) => c.id))} onClose={() => { setOpen(null); setOff(true); void reload(); }} />;
  return <><Crews {...props} />{up && !off && !stealing && <aside className="dk-after is-locker" role="status"><i className="dk-mini" style={{ backgroundImage: "url(/art/deck/locker-lock.png)" }} aria-hidden="true" /><p><b>Davy Jones&apos; Locker has risen!</b> One question between you and a Mythic.</p><button type="button" className="vr-btn is-gold" onClick={() => { playClick(); setOpen(up); }}>FACE IT</button></aside>}</>;
}
function Crews({ match, accountId }: { match: RankedMatchView; accountId: string }) {
  const real = match.mode === "ranked" && match.result?.outcome !== "draw", mine = match.decks?.you.borrowed, theirs = match.decks?.foe.borrowed, both = real && !!match.decks && !mine && !theirs;
  const { state, act, reload } = useDecks(accountId), [loot, setLoot] = useState<PlunderView | null | undefined>(undefined), [open, setOpen] = useState(true), [shut, setShut] = useState(false), id = match.id;
  const look = useCallback(async () => { const d = await voyageRequest<{ plunder: PlunderView | null }>(`/api/ranked/deck?match=${id}`).catch(() => null); if (d) setLoot(d.plunder); }, [id]);
  // The beaten captain waits for the news; it stops once there is some.
  const pending = !loot?.hidden, waiting = both && loot !== null && (pending || (!loot!.won && !loot!.taken));
  useEffect(() => { if (!waiting) return; const a = window.setTimeout(() => void look(), 0), b = window.setInterval(() => { if (!document.hidden) void look(); }, pending ? 1500 : 4000), c = window.setTimeout(() => window.clearInterval(b), 120000); return () => { window.clearTimeout(a); window.clearInterval(b); window.clearTimeout(c); }; }, [waiting, pending, look]);
  if (!real || shut || !match.decks) return null;
  const won = match.result?.outcome === "win", X = <button type="button" className="dk-shut" aria-label="Hide" onClick={() => { playClick(); setShut(true); }}>×</button>;
  if (!both) return <aside className="dk-after"><p>{mine ? "You sailed with a borrowed crew, so nobody changes ships. Build your own deck in the menu to start stealing." : won ? "They sailed with a borrowed crew, so there was nobody to take." : "Your crew is safe this time."}</p>{X}</aside>;
  if (loot === undefined) return null;
  if (!loot) return <aside className="dk-after"><p>{won ? `You already raided ${match.opponent.username}'s crew today. Come back for them tomorrow.` : `${match.opponent.username} already raided your crew today, so it is safe from them until tomorrow.`}</p>{X}</aside>;
  if (loot.won) { const some = loot.cards.some((c) => c !== loot.hidden); if (open && !loot.taken && some) return <Steal rival={loot.rival} cards={loot.cards} hidden={loot.hidden} left={loot.left} owned={new Set(state?.crew.map((c) => c.id))} onTake={async (pirate) => { await act({ action: "steal", match: id, pirate }); }} onClose={() => { setOpen(false); void look(); void reload(); }} />;
    return loot.taken ? <aside className="dk-after"><PirateCard id={loot.taken} size={52} /><p><b>{PIRATES.get(loot.taken)?.name}</b> joined your crew.</p>{X}</aside> : some ? <aside className="dk-after"><p>You can still take one of {loot.rival}&apos;s pirates. You have two days.</p><button type="button" className="vr-btn is-gold" onClick={() => { playClick(); setOpen(true); }}>CHOOSE</button></aside> : null; }
  if (!loot.hidden && !loot.taken && loot.left > 0 && loot.cards.length > 1 && open) return <Steal hiding rival={loot.rival} cards={loot.cards} hidden={null} left={loot.left} onTake={async (pirate) => { await act({ action: "hide", match: id, pirate }); }} onClose={() => { setOpen(false); void look(); }} />;
  return <aside className="dk-after is-lost" role="status">{loot.taken ? <><PirateCard id={loot.taken} size={52} /><p><b>{loot.rival} took {PIRATES.get(loot.taken)?.name}.</b> Beat another captain to take somebody back.</p></> : <p>{loot.rival} is choosing one of your pirates…{loot.hidden ? ` ${PIRATES.get(loot.hidden)?.name} is hidden.` : ""}</p>}{X}</aside>;
}
