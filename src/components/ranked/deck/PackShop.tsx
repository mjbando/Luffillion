"use client";
import { useState, type CSSProperties } from "react";
import { PACK_PRICES, SHOP_PACKS, type DeckState, type ShopPack } from "@/lib/davy-deck";
import { playScore } from "@/lib/score";
import { playClick, playWrong } from "@/lib/sound";
import { Notice, num, Purse, RARITY } from "../void/VoidWindow";
import { ART, capital } from "./PirateCard";

const until = (ms: number) => { const m = Math.max(0, Math.floor(ms / 6e4)), h = Math.floor(m / 60); return h ? `${h}h ${m % 60}m` : `${m}m`; };

/** The quartermaster's counter: one pack of each rarity a day. A bought pack is torn open right away, or waits for you. */
export default function PackShop({ state, act, now, onBought }: { state: DeckState; act: (b: Record<string, unknown>) => Promise<DeckState>; now: number; onBought: () => void }) {
  const { berries, bought, resets } = state.shop, [on, setOn] = useState<ShopPack>(() => [...SHOP_PACKS].reverse().find((r) => !bought.includes(r) && PACK_PRICES[r] <= berries) ?? SHOP_PACKS.find((r) => !bought.includes(r)) ?? "common"), [busy, setBusy] = useState(false), [error, setError] = useState("");
  const price = PACK_PRICES[on], gone = bought.includes(on), short = price - berries;
  async function buy() { if (busy || gone || short > 0) return; setBusy(true); setError(""); try { await act({ action: "buy", rarity: on }); playScore("pack-buy"); window.setTimeout(onBought, 520); } catch (e) { playWrong(); setError(e instanceof Error ? e.message : "That didn't go through. Try again."); } finally { setBusy(false); } }
  return <section className="ps" style={{ "--tone": RARITY[on] } as CSSProperties}>
    <div className="ps-room" style={{ backgroundImage: `url(${ART}shop-cabin.png)` }}><i className="ps-lamp" aria-hidden="true" /><i className="ps-lamp is-right" aria-hidden="true" />
      <div className="ps-row" role="radiogroup" aria-label="Packs for sale">{SHOP_PACKS.map((r, i) => <button key={r} type="button" role="radio" aria-checked={on === r} aria-label={`${capital(r)} pack, ${bought.includes(r) ? "sold out until tomorrow" : `${PACK_PRICES[r]} berries`}`} data-gone={bought.includes(r) || undefined} onClick={() => { playClick(); setOn(r); setError(""); }} style={{ "--tone": RARITY[r], "--i": i } as CSSProperties}><i style={{ backgroundImage: `url(${ART}pack-${r}.png)` }} /><small>{bought.includes(r) ? "SOLD" : `฿${num(PACK_PRICES[r])}`}</small></button>)}</div></div>
    <div className="ps-info" key={on}><div><h3>{capital(on)} Pack</h3><p>Three {capital(on)} pirates inside. You keep one.</p></div><Purse label="YOUR BERRIES" value={num(berries)} /></div>
    <Notice error={error} />
    <button type="button" className="vr-btn is-gold is-big ps-buy" disabled={busy || gone || short > 0} onClick={() => void buy()}>{gone ? "SOLD OUT TODAY" : short > 0 ? <>YOU NEED <b className="ps-num">฿{num(short)}</b> MORE</> : busy ? "WRAPPING IT UP…" : <>BUY FOR <b className="ps-num">฿{num(price)}</b></>}</button>
    <p className="vr-fine">One of each pack a day. The shelves fill up again in {until(resets - now)}. Mythics and Celestials are never sold: make them in the Forge.</p>
  </section>;
}
