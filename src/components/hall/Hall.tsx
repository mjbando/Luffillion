"use client";
import { useEffect, useState, type CSSProperties } from "react";
import CharacterPortrait from "../CharacterPortrait";
import { CorridaMedallion } from "../ranked/CorridaBadge";
import { ColosseumChampionMedallion } from "../ranked/ColosseumChampionBadge";
import Clock from "../ranked/corrida/Clock";
import { BlockCrest } from "../ranked/corrida/Parts";
import { useNow } from "../ranked/corrida/useCorrida";
import { When } from "../LocalTime";
import { BLOCKS } from "@/lib/colosseum";
import type { HallEntry, HallRoom } from "@/lib/hall";
import { voyageRequest } from "@/lib/voyage-client";
import "./hall.css";

const ORDER = [2, 1, 3], WORD = ["", "CHAMPION", "SECOND", "THIRD"];
const held = (r: HallRoom) => { const f = (iso: string, o: Intl.DateTimeFormatOptions) => new Date(iso).toLocaleDateString("en-US", { timeZone: "America/New_York", ...o }), a = f(r.from, { month: "long" }), b = f(r.to, { month: "long" }); return `${a} ${f(r.from, { day: "numeric" })} to ${a === b ? "" : `${b} `}${f(r.to, { day: "numeric" })}, ${f(r.to, { year: "numeric" })}`; };
function Left({ to, label }: { to: string; label: string }) { const now = useNow(), ms = Date.parse(to) - now; return ms > 0 ? <div className="hc-soon"><small>{label}</small><Clock ms={ms} /></div> : null; }

/** One tournament: its three captains on their plinths, and what each of them did to get there. */
function Room({ r, heading: H }: { r: HallRoom; heading: "h2" | "h3" }) {
  const at = (p: number): HallEntry | undefined => r.top.find((e) => e.place === p), open = r.status !== "finished", medal = (s: number) => (r.id === "corrida" ? <CorridaMedallion size={s} /> : <ColosseumChampionMedallion size={s} />);
  return <article className="hc-room" data-room={r.id} data-open={open || undefined} aria-label={r.name}>
    <div className="hc-title"><small>TOURNAMENT {r.number}</small><H>{r.name}</H><p>{open ? <When at={r.from} /> : held(r)} · {r.format}</p></div>
    <div className="hc-view"><div className="hc-set" style={{ backgroundImage: `url(/art/hall/${r.id}.png)` }}>
      <i className="hc-beam" aria-hidden="true" />{Array.from({ length: 12 }, (_, i) => <i key={i} className="hc-mote" aria-hidden="true" style={{ "--x": `${27 + ((i * 37) % 46)}%`, "--w": `${(i * 1.7) % 9}s`, "--d": `${7 + (i % 4) * 1.6}s` } as CSSProperties} />)}
      {ORDER.map((p) => { const e = at(p); return <figure key={p} className={`hc-on is-${p}`}>{p === 1 && <span className="hc-halo" aria-hidden="true" />}{e ? <CharacterPortrait characterId={e.characterId ?? "luffy"} size={p === 1 ? 176 : 150} /> : <span className="hc-who" aria-hidden="true">?</span>}</figure>; })}
    </div>{open && <Left to={r.status === "waiting" ? r.from : r.to} label={r.status === "waiting" ? "THE GATE OPENS IN" : "A CROWN IS WON IN"} />}</div>
    <ol className="hc-names">{ORDER.map((p) => { const e = at(p); return <li key={p} value={p} className={`is-${p}`}>{medal(p === 1 ? 92 : 72)}<small>{WORD[p]}</small><b title={e?.username}>{e?.username ?? "Open spot"}</b>{e ? <p><strong>{e.score.toLocaleString("en-US")}</strong> {r.unit === "wins" && e.score === 1 ? "win" : r.unit}{r.unit === "points" && <><br />{e.wins} {e.wins === 1 ? "win" : "wins"}</>}{e.block !== undefined && <span><BlockCrest block={e.block} size={20} /> Block {BLOCKS[e.block].name}</span>}</p> : <p>Could be you</p>}</li>; })}</ol>
  </article>;
}
/** Every tournament so far, newest first. */
export default function Hall({ heading = "h3", rooms: given }: { heading?: "h2" | "h3"; /** The preview hands its own in. */ rooms?: HallRoom[] }) {
  const [rooms, setRooms] = useState<HallRoom[] | null>(given ?? null), [failed, setFailed] = useState(false), [go, again] = useState(0);
  useEffect(() => { if (given) return; let live = true; voyageRequest<{ rooms: HallRoom[] }>("/api/champions").then((d) => { if (live) { setRooms(d.rooms); setFailed(false); } }, () => { if (live) setFailed(true); }); return () => { live = false; }; }, [given, go]);
  if (failed) return <p className="hc-note" role="alert">The hall didn&apos;t open. <button type="button" onClick={() => again((n) => n + 1)}>Try again</button></p>;
  if (!rooms) return <p className="hc-note" role="status">Lighting the torches…</p>;
  return <div className="hc">{rooms.map((r) => <Room key={r.id} r={r} heading={heading} />)}{!rooms.length && <p className="hc-note">No tournament has been held yet.</p>}</div>;
}
