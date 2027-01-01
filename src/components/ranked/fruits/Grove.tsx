"use client";
import dynamic from "next/dynamic";
import { useEffect, useRef, useState, type CSSProperties } from "react";
import type { Captain } from "@/lib/voyage";
import { RARITIES } from "@/data/davy-roster";
import { BOOK, ownedIn, STARTERS, SUN, type TreeState } from "@/lib/fruit-tree";
import { playClick } from "@/lib/sound";
import { FRUITS, RANKS, spinsFor, type FruitId } from "../roulette/data";
import FruitIcon from "../roulette/FruitIcon";
import VoidWindow, { Notice, Section, SubTabs } from "../void/VoidWindow";
import { SignIn } from "../void/VoidMenu";
import { DeckFx } from "../deck/fx";
import FruitPage, { FART, pageLabel, tone } from "./FruitPage";
import { best } from "./best";
import { plainFor } from "./Rebirth";
import { useTree } from "./useTree";

const Rebirth = dynamic(() => import("./Rebirth"), { ssr: false });
/** Where fruits hang in the painting, from its middle and top. The same places as in scripts/art/fruit-tree.py. */
const HANG = [[-72, 104], [-46, 128], [-22, 98], [0, 136], [24, 104], [48, 130], [74, 102], [0, 76]] as const, GROWS_AT = 3;

/** Devil Fruit Roulette's own corner of the menu: the tree every fruit comes from and the book they go in. */
export default function Grove({ captain, onSignIn, onClose }: { captain: Captain | null; onSignIn: () => void; onClose: () => void }) {
  const { state, error, reload, act } = useTree(captain?.id ?? null), [wake, setWake] = useState<{ slot: number | null; n: number } | null>(null), [tab, setTab] = useState<"tree" | "book">("tree");
  // One that was woken but not chosen from always comes first.
  const open = (slot: number | null) => { if (!state) return; playClick(); setWake((w) => ({ slot: state.offer ? state.offer.slot : slot, n: (w?.n ?? 0) + 1 })); }, next = () => { if (!state) return; if (state.waiting.length) open(state.waiting[0]); else if (state.ripe) open(null); else setWake(null); };
  return <VoidWindow label="Devil Fruit Tree" room="grove" onClose={onClose}>
    <Tree state={state} open={open} />
    <div className="vr-pad ft-room">
      {!captain ? <SignIn text="Sign in to wake your first devil fruits." onSignIn={() => { onClose(); onSignIn(); }} /> : <>
        <Notice error={error} onRetry={() => void reload()} />
        {!state ? !error && <p className="vr-fine" role="status">Walking up to the tree…</p> : <>
          {state.waiting.length > 0 ? <section className="ft-first"><h3>{state.waiting.length === 8 ? "Eight fruits are waiting for you" : `${state.waiting.length} more to wake`}</h3><p>They look ordinary, but a devil&apos;s power is asleep in each one. Wake it, and keep one of three.</p><button type="button" className="vr-btn is-gold is-big" onClick={next}>{state.waiting.length === 8 ? "WAKE THE FIRST ONE" : "WAKE THE NEXT ONE"}</button></section> : <Grow state={state} open={() => open(null)} />}
          <SubTabs className="dk-tabs" label="Tree sections" value={tab} onChange={setTab} items={[["tree", "HOW IT WORKS"], ["book", `FRUIT BOOK · ${ownedIn(state).size}/${BOOK.length}`]]} />
          {tab === "tree" ? <ol className="dk-rules"><li><b>Your fruits, your wheel.</b> In Devil Fruit Roulette you can only spin fruits that are in your book.</li><li><b>Fill a rarity, raise its odds.</b> The more fruits you own of a rarity, the likelier it is to come up on your wheel. The strongest ones always stay rare.</li><li><b>Win sunlight.</b> A ranked Roulette win gives {SUN.win}, a loss gives {SUN.loss} and beating a bot gives {SUN.bot}. Leaving early gives none.</li><li><b>Wake what grows.</b> When a fruit is ripe you see three, and keep one. Rarer fruits need more sunlight.</li><li><b>Nobody can take them.</b> Every fruit in your book is yours for good.</li></ol> : <Book state={state} />}
        </>}
      </>}
    </div>
    {wake && state && <Rebirth key={wake.n} state={state} slot={wake.slot} act={act} onNext={next} onClose={() => setWake(null)} />}
  </VoidWindow>;
}

function Tree({ state, open }: { state: TreeState | null; open: (slot: number | null) => void }) {
  const ref = useRef<HTMLCanvasElement>(null); useEffect(() => { const f = new DeckFx(ref.current!, 2), fit = () => f.size(); f.drift = 0.3; f.tone = "#c8ffb0"; window.addEventListener("resize", fit); return () => { f.stop(); window.removeEventListener("resize", fit); }; }, []);
  const starting = !state || state.waiting.length > 0, show = state && !starting ? best(state.book) : [], at = (i: number) => ({ "--x": HANG[i][0], "--y": HANG[i][1], "--i": i }) as CSSProperties;
  return <header className="ft-tree"><canvas ref={ref} aria-hidden="true" /><div className="vr-title"><h2 data-text="Devil Fruit Tree">Devil Fruit Tree</h2><p>Every fruit on your wheel grew here.</p></div>
    {HANG.map((_, i) => { const mine = state?.book.find((b) => b.slot === i)?.id;
      if (starting) return mine ? <span key={i} className="ft-hang is-mine" style={at(i)}><FruitIcon id={mine} size={44} /></span> : <button key={i} type="button" className="ft-hang" disabled={!state} style={{ ...at(i), "--tone": tone(STARTERS[i]) } as CSSProperties} aria-label={`Wake the ${plainFor(i)}. It holds a ${STARTERS[i]} devil fruit`} onClick={() => open(i)}><i style={{ backgroundImage: `url(${FART}plain-${plainFor(i)}.png)` }} /></button>;
      if (i === GROWS_AT && state!.next.length) return <button key={i} type="button" className="ft-hang is-growing" data-ripe={state!.ripe || undefined} disabled={!state!.ripe} style={{ ...at(i), "--tone": tone(state!.next[0]) } as CSSProperties} aria-label={state!.ripe ? "A fruit is ripe. Wake it" : `Growing: ${state!.next[0]}`} onClick={() => open(null)}><i style={{ backgroundImage: `url(${FART}${state!.ripe ? `plain-${plainFor(null, state!.grown)}` : `bud-${state!.next[0]}`}.png)` }} />{state!.ripe && <em>RIPE!</em>}</button>;
      const id = show[i > GROWS_AT && state!.next.length ? i - 1 : i]; return id ? <span key={i} className="ft-hang is-mine" style={at(i)}><FruitIcon id={id} size={44} /></span> : null; })}
  </header>;
}

function Grow({ state, open }: { state: TreeState; open: () => void }) {
  if (!state.next.length) return <section className="ft-first"><h3>Your tree is fully grown</h3><p>The tree has nothing left to teach you. Every fruit it can grow is yours.</p></section>;
  const left = state.need - state.sun, wins = Math.ceil(left / SUN.win), [now, ...soon] = state.next;
  return <section className="ft-grow" style={{ "--tone": tone(now) } as CSSProperties}><div className="ft-now"><i className="ft-bud" data-ripe={state.ripe || undefined} style={{ backgroundImage: `url(${FART}bud-${now}.png)` }} aria-hidden="true" /><div><h3>{state.ripe ? "A fruit is ripe!" : <>Growing: <b>{RANKS[now as "common"].name}</b></>}</h3><span className="ft-sun" role="progressbar" aria-label="Sunlight" aria-valuemax={state.need} aria-valuenow={Math.min(state.sun, state.need)}><i style={{ width: `${Math.min(100, (state.sun / state.need) * 100)}%` }} /><em>{Math.min(state.sun, state.need)} / {state.need} sunlight</em></span><p>{state.ripe ? now === "celestial" ? "Something very old is awake in there." : "Wake it to see which three it holds." : `${wins} more ranked Roulette ${wins === 1 ? "win" : "wins"}, and losses count for half.`}</p></div>{state.ripe && <button type="button" className="vr-btn is-gold is-big" onClick={open}>WAKE IT</button>}</div>
    {soon.length > 0 && <div className="ft-soon"><small>After that</small><ul>{soon.map((r, i) => <li key={i} style={{ "--tone": tone(r) } as CSSProperties}><i className="ft-bud" style={{ backgroundImage: `url(${FART}bud-${r}.png)` }} aria-hidden="true" />{RANKS[r as "common"].name}</li>)}</ul></div>}</section>;
}

function Book({ state }: { state: TreeState }) {
  const have = ownedIn(state), [on, setOn] = useState<FruitId | null>(null), f = on ? FRUITS[on] : null;
  return <>{RARITIES.map((r) => { const L = BOOK.filter((i) => FRUITS[i].rank === r), spins = r === "common" || r === "uncommon" ? null : spinsFor(r as "rare", state.book.map((b) => b.id), (state.won ?? []).filter((i) => BOOK.includes(i))); return <Section key={r} title={RANKS[r as "common"].name} note={spins ? `Comes up about 1 in ${spins} of your spins.` : undefined} right={<b className="vr-count">{L.filter((i) => have.has(i)).length}/{L.length}</b>}><div className="ft-book">{L.map((i) => <button key={i} type="button" aria-pressed={on === i} disabled={!have.has(i)} aria-label={have.has(i) ? pageLabel(i) : `A ${r} fruit you don't have yet`} onClick={() => { playClick(); setOn(on === i ? null : i); }}><FruitPage id={i} hidden={!have.has(i)} /></button>)}</div>{f && f.rank === r && have.has(on!) && <p className="ft-read" role="status" style={{ "--tone": f.hue.mid } as CSSProperties}><b>{f.move}</b>{f.does}.</p>}</Section>; })}
    <p className="vr-fine">Three fruits don&apos;t grow on the tree: the Nika Fruit comes from the Season II pass, the Akuma no Mi from beating Imu in the weekly raid, and the Flame Fruit from a top 3 finish in the Grand Corrida.</p></>;
}
