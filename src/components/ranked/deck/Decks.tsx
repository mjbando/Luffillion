"use client";
import dynamic from "next/dynamic";
import { useState, type CSSProperties } from "react";
import type { Captain } from "@/lib/voyage";
import { EDGE, JOBS, PIRATES, RARITIES, type Rarity, type Role } from "@/data/davy-roster";
import { bestDeck, DECK_SLOTS, STARTER_PACKS, TOP, type DeckState, type LockerView, type Plunder } from "@/lib/davy-deck";
import { playClick, playChestReveal } from "@/lib/sound";
import VoidWindow, { Notice, useNow, RARITY, RoomHead, Section, SubTabs } from "../void/VoidWindow";
import { SignIn } from "../void/VoidMenu";
import PirateCard, { ART, Badge, bonus, capital, cardLabel, JOB_COLOR, JOB_DOES, JOB_NAME } from "./PirateCard";
import { useDecks } from "./useDecks";

const PackOpening = dynamic(() => import("./PackOpening"), { ssr: false }), Steal = dynamic(() => import("./Steal"), { ssr: false }), Locker = dynamic(() => import("./Locker"), { ssr: false });
const PackShop = dynamic(() => import("./PackShop"), { ssr: false }), Forge = dynamic(() => import("./Forge"), { ssr: false });
const worth = (id: string) => RARITIES.indexOf(PIRATES.get(id)!.rarity);
const ago = (at: number) => { const h = Math.floor((Date.now() - at) / 36e5); return h < 1 ? "just now" : h < 24 ? `${h}h ago` : `${Math.floor(h / 24)}d ago`; };

/** Davy Back Fight's own corner of the menu: open the packs, build decks, see who was won and lost. */
export default function Decks({ captain, onSignIn, onClose }: { captain: Captain | null; onSignIn: () => void; onClose: () => void }) {
  const { state, error, reload, act } = useDecks(captain?.id ?? null), [opening, setOpening] = useState(false), [take, setTake] = useState<Plunder | null>(null), [tab, setTab] = useState<"deck" | "crew" | "shop" | "forge" | "news">("deck"), [deep, setDeep] = useState<LockerView | null>(null), day = state?.locker ?? null, now = useNow();
  return <VoidWindow label="Davy Back decks" room="decks" onClose={onClose}>
    <RoomHead room="decks" title="Davy Back Decks" sub="Five pirates. One for every role." />
    <div className="vr-pad dk-room">
      {!captain ? <SignIn text="Sign in to open your packs and build a deck." onSignIn={() => { onClose(); onSignIn(); }} /> : <>
        <Notice error={error} onRetry={() => void reload()} />
        {!state ? !error && <p className="vr-fine" role="status">Loading your crew…</p> : <>
          {state.plunder.map((p) => <button key={p.match} type="button" className="dk-loot" onClick={() => { playClick(); setTake(p); }}><span aria-hidden="true">{p.cards.slice(0, 3).map((id) => <PirateCard key={id} id={id} size={52} />)}</span><span><b>You beat {p.from}!</b><small>Take one of their pirates</small></span><i className="vr-btn is-gold">CHOOSE</i></button>)}
          {state.starting ? <Start state={state} open={() => { playClick(); setOpening(true); }} /> : <>
            {day && <Daily day={day} now={now} resets={state.shop.resets} open={() => { playClick(); setDeep(day); }} />}
            {state.packs.length > 0 && <button type="button" className="dk-loot" onClick={() => { playClick(); setOpening(true); }}><span aria-hidden="true"><i className="dk-mini" style={{ backgroundImage: `url(${ART}pack-${state.packs[0]}.png)` }} /></span><span><b>{state.shop.bought.includes(state.packs[0] as never) ? `Your ${capital(state.packs[0])} pack is waiting` : "A free pack is waiting"}</b><small>{state.packs.length > 1 ? `${state.packs.length} packs to open` : "Three pirates inside. You keep one."}</small></span><i className="vr-btn is-gold">OPEN</i></button>}
            <SubTabs className="dk-tabs" label="Deck sections" value={tab} onChange={setTab} items={[["deck", "DECKS"], ["crew", `CREW · ${state.crew.reduce((n, c) => n + c.n, 0)}`], ["shop", "PACKS"], ["forge", "FORGE"], ["news", "STOLEN"]]} />
            {tab === "deck" ? <Builder state={state} act={act} /> : tab === "crew" ? <Crew state={state} /> : tab === "shop" ? <PackShop state={state} act={act} now={now} onBought={() => setOpening(true)} /> : tab === "forge" ? <Forge state={state} act={act} /> : <News state={state} />}
          </>}
        </>}
      </>}
    </div>
    {opening && state && <PackOpening state={state} act={act} onClose={() => setOpening(false)} />}
    {deep && <Locker locker={deep} act={act} owned={new Set(state?.crew.map((c) => c.id))} onClose={() => { setDeep(null); void reload(); }} />}
    {take && <Steal rival={take.from} cards={take.cards} hidden={take.hidden} owned={new Set(state?.crew.map((c) => c.id))} onTake={async (pirate) => { await act({ action: "steal", match: take.match, pirate }); }} onClose={() => { setTake(null); void reload(); }} />}
  </VoidWindow>;
}

const left = (ms: number) => { const m = Math.max(0, Math.floor(ms / 6e4)), h = Math.floor(m / 60); return h ? `${h}h ${m % 60}m` : `${m}m`; };
/** Davy Jones' Locker for today: what it holds, and how it went. */
function Daily({ day, now, resets, open }: { day: LockerView; now: number; resets: number; open: () => void }) {
  const over = day.stage === "done" || day.stage === "sunk";
  return <button type="button" className="dk-daily" data-rarity={day.rarity} data-over={over || undefined} disabled={over} onClick={open} style={{ "--tone": RARITY[day.rarity] } as CSSProperties}>
    <i className="dk-daily-art" aria-hidden="true" style={{ backgroundImage: `url(${ART}locker-sea.png)` }}><i style={{ backgroundImage: `url(${ART}locker-stone-${day.rarity}.png), url(${ART}locker-wheel.png), url(${ART}locker-frame.png), url(${ART}locker-door.png)` }} /></i>
    <span><small>DAILY · {capital(day.rarity).toUpperCase()}</small><b>Davy Jones&apos; Locker</b><em>{day.stage === "done" ? `You freed ${PIRATES.get(day.freed!)?.name ?? "somebody"} today.` : day.stage === "sunk" ? "It sank with today's prize." : day.stage === "open" ? "It is open. Choose who to free." : `Answer one question to free a ${capital(day.rarity)} pirate.`.replace("a Epic", "an Epic")}</em>{over && <em>{capital(day.next)} in {left(resets - now)}</em>}</span>
    {!over && <i className="vr-btn is-gold">{day.stage === "open" ? "CHOOSE" : "FACE IT"}</i>}
  </button>;
}

function Start({ state, open }: { state: DeckState; open: () => void }) {
  const done = STARTER_PACKS.length - state.packs.length;
  return <section className="dk-start"><button type="button" className="dk-fan" onClick={open} aria-label="Open your packs">{state.packs.slice(0, 5).concat().reverse().map((r, i, L) => <i key={i} style={{ backgroundImage: `url(${ART}pack-${r}.png)`, "--i": i - (L.length - 1) / 2 } as CSSProperties} />)}</button>
    <h3>{done ? `${state.packs.length} ${state.packs.length === 1 ? "pack" : "packs"} to go` : "Your first crew is in these packs"}</h3>
    <p>Every pack holds three pirates and you keep one. By the last pack you&apos;ll have somebody for every role, so you can build your deck.</p>
    <ul className="dk-count">{(["common", "uncommon", "rare", "epic", "legendary"] as Rarity[]).map((r) => { const n = state.packs.filter((x) => x === r).length; return <li key={r} data-none={!n || undefined} style={{ "--tone": RARITY[r] } as CSSProperties}><b>{n}</b>{capital(r)}</li>; })}</ul>
    <button type="button" className="vr-btn is-gold is-big" onClick={open}>{done ? "KEEP OPENING" : "OPEN YOUR PACKS"}</button>
    <ol className="dk-rules"><li><b>Build a deck.</b> Five pirates, one for every role.</li><li><b>Bring it to Davy Back Fight.</b> The game mode uses the deck you have equipped.</li><li><b>Win and steal.</b> Beat another captain in Ranked and take one of their pirates for good. Lose, and you hide one of your five before they choose.</li><li><b>Get stronger.</b> Answer Davy Jones&apos; Locker every day, buy packs, and melt spare pirates together in the Forge.</li></ol></section>;
}

function Builder({ state, act }: { state: DeckState; act: (b: Record<string, unknown>) => Promise<DeckState> }) {
  const [slot, setSlot] = useState(state.equipped ?? 0), [job, setJob] = useState<Role | null>(null), [busy, setBusy] = useState(false), [error, setError] = useState(""), [ok, setOk] = useState("");
  const saved = state.decks.find((d) => d.slot === slot), byJob = (j: Role) => state.crew.filter((c) => PIRATES.get(c.id)!.job === j).sort((a, b) => worth(b.id) - worth(a.id)), have = new Set(state.crew.map((c) => c.id)), whole = !!bestDeck(have);
  const deck = JOBS.map((j) => saved?.pirates.find((id) => PIRATES.get(id)!.job === j && have.has(id)) ?? null), on = state.equipped === slot && !!saved, mean = deck.reduce((n, id) => n + (id ? EDGE[PIRATES.get(id)!.rarity] : 0), 0) / JOBS.length;
  async function run(body: Record<string, unknown>, said: string) { if (busy) return; setBusy(true); setError(""); setOk(""); try { await act(body); setOk(said); playChestReveal(1); } catch (e) { setError(e instanceof Error ? e.message : "Couldn't save your deck."); } finally { setBusy(false); } }
  const put = (id: string) => { playClick(); const j = PIRATES.get(id)!.job, to = JOBS.map((x, i) => (x === j ? id : deck[i])); if (!to.every(Boolean)) return;
    // One Mythic and one Celestial to a deck: whoever held that place steps down for the best of the rest.
    const r = PIRATES.get(id)!.rarity, i = TOP.includes(r) ? to.findIndex((x) => x !== id && PIRATES.get(x!)!.rarity === r) : -1, out = i < 0 ? null : to[i]!; if (i >= 0) { const sub = byJob(JOBS[i]).find((c) => !TOP.includes(PIRATES.get(c.id)!.rarity)); if (!sub) { setOk(""); setError(`A deck can only bring one ${capital(r)}, and you have no other ${JOB_NAME[JOBS[i]].toLowerCase()}.`); return; } to[i] = sub.id; }
    void run({ action: "save", slot, name: saved?.name ?? "", pirates: to }, out ? `${PIRATES.get(id)!.name} is in. ${PIRATES.get(out)!.name} stepped down: a deck brings one ${capital(r)}.` : `${PIRATES.get(id)!.name} is in.`); };
  return <>
    <div className="dk-slots" role="group" aria-label="Your decks">{Array.from({ length: DECK_SLOTS }, (_, i) => { const d = state.decks.find((x) => x.slot === i); return <button key={i} type="button" aria-pressed={slot === i} onClick={() => { playClick(); setSlot(i); setJob(null); setOk(""); setError(""); }}><b>{d?.name ?? `Deck ${i + 1}`}</b><small>{state.equipped === i && d ? "✓ Equipped" : d ? "Ready" : "Empty"}</small></button>; })}</div>
    {!saved ? <div className="dk-empty"><p>{whole ? "Start with your strongest five, then swap anybody you like." : "You need a pirate for every role before you can build a deck."}</p>{whole && <button type="button" className="vr-btn is-gold is-big" disabled={busy} onClick={() => { playClick(); void run({ action: "save", slot, name: "", pirates: bestDeck(have) }, "Deck built."); }}>BUILD THIS DECK</button>}</div> : <>
      <div className="dk-five">{JOBS.map((j, i) => <button key={j} type="button" aria-pressed={job === j} aria-label={deck[i] ? `${JOB_NAME[j]}: ${cardLabel(deck[i]!)}. Change` : `${JOB_NAME[j]}: nobody`} onClick={() => { playClick(); setJob(job === j ? null : j); setOk(""); }} style={{ "--tone": JOB_COLOR[j] } as CSSProperties}>{deck[i] ? <PirateCard key={deck[i]} id={deck[i]!} /> : <span className="dk-gap"><Badge job={j} size={34} /><small>Nobody</small></span>}</button>)}</div>
      <p className="dk-power"><span>Rope strength</span><i><u style={{ width: `${Math.min(100, (mean / 0.12) * 100)}%` }} /></i><b>+{(mean * 100).toFixed(1).replace(/\.0$/, "")}%</b></p>
      <Notice error={error} ok={ok} />
      <div className="dk-acts"><form onSubmit={(e) => { e.preventDefault(); const n = String(new FormData(e.currentTarget).get("name") ?? "").trim(); if (n && n !== saved.name) void run({ action: "save", slot, name: n, pirates: saved.pirates }, "Name saved."); (document.activeElement as HTMLElement | null)?.blur(); }}><input key={`${slot}${saved.name}`} name="name" defaultValue={saved.name} maxLength={18} aria-label="Deck name" autoComplete="off" enterKeyHint="done" /><button type="submit" className="vr-btn" disabled={busy}>RENAME</button></form>
        <button type="button" className={`vr-btn is-big ${on ? "" : "is-gold"}`} disabled={on || busy} onClick={() => { playClick(); void run({ action: "equip", slot }, `${saved.name} is equipped.`); }}>{on ? "✓ EQUIPPED" : "EQUIP THIS DECK"}</button></div>
      {job ? <Section title={`${JOB_NAME[job]}s`} note={JOB_DOES[job]}><div className="dk-grid">{byJob(job).map((c) => <button key={c.id} type="button" className="dk-pick" aria-pressed={deck.includes(c.id)} disabled={busy || deck.includes(c.id)} aria-label={cardLabel(c.id)} onClick={() => put(c.id)}><PirateCard id={c.id}>{c.n > 1 && <em className="dk-n">x{c.n}</em>}</PirateCard><small>{deck.includes(c.id) ? "In this deck" : bonus(PIRATES.get(c.id)!.rarity).replace(" in every event", "")}</small></button>)}</div></Section> : <p className="vr-fine">Tap a card to swap them for somebody else with the same role.</p>}
    </>}
  </>;
}

function Crew({ state }: { state: DeckState }) {
  const [job, setJob] = useState<Role | "all">("all"), L = state.crew.filter((c) => job === "all" || PIRATES.get(c.id)!.job === job).sort((a, b) => worth(b.id) - worth(a.id) || a.id.localeCompare(b.id)), top = [...PIRATES.values()].filter((p) => ["mythic", "celestial"].includes(p.rarity) && (job === "all" || p.job === job) && !state.crew.some((c) => c.id === p.id)).sort((a, b) => worth(b.id) - worth(a.id));
  return <>
    <div className="dk-filter" role="group" aria-label="Filter by role"><button type="button" aria-pressed={job === "all"} onClick={() => { playClick(); setJob("all"); }}>All</button>{JOBS.map((j) => <button key={j} type="button" aria-pressed={job === j} aria-label={JOB_NAME[j]} onClick={() => { playClick(); setJob(j); }}><Badge job={j} size={34} /></button>)}</div>
    {L.length ? <div className="dk-grid">{L.map((c) => <div key={c.id} className="dk-pick" role="img" aria-label={`${cardLabel(c.id)}${c.n > 1 ? `, ${c.n} of them` : ""}`}><PirateCard id={c.id}>{c.n > 1 && <em className="dk-n">x{c.n}</em>}</PirateCard><small>{c.from ? c.from === "the Forge" ? "Forged" : `From ${c.from}` : "From a pack"}</small></div>)}</div> : <p className="vr-fine">Nobody with this role right now.</p>}
    {top.length > 0 && <Section title="Mythics and Celestials" note="They never come out of a pack. Melt 4 Legendaries in the Forge to make a Mythic, and 5 Mythics to make a Celestial. A deck can bring one of each."><div className="dk-grid is-locked">{top.map((p) => <div key={p.id} className="dk-pick" role="img" aria-label={`A ${p.rarity} ${JOB_NAME[p.job]} you haven't found`}><PirateCard id={p.id} hidden /><small>{capital(p.rarity)}</small></div>)}</div></Section>}
  </>;
}

function News({ state }: { state: DeckState }) {
  return state.news.length ? <ul className="dk-news">{state.news.map((n) => <li key={`${n.pirate}${n.at}`} data-gained={n.gained || undefined}><PirateCard id={n.pirate} size={64} /><p><b>{PIRATES.get(n.pirate)!.name}</b>{n.gained ? `You took them from ${n.by}` : `${n.by} took them from you`}<small>{ago(n.at)}</small></p></li>)}</ul>
    : <p className="vr-fine">Nobody has changed ships yet. Win a ranked Davy Back Fight against another captain to steal your first pirate.</p>;
}
