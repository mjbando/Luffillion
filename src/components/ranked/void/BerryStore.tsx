"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { BERRY_PACKS, checkoutUrl, price, PRODUCTS, saving, type Product, type StoreState } from "@/lib/store";
import { voyageRequest } from "@/lib/voyage-client";
import { playAchievement, playClick } from "@/lib/sound";
import { num, Section } from "./VoidWindow";

const WAIT_MS = 15 * 60_000;
/**
 * Opens Stripe's page in a new tab and keeps asking the game what has been paid for. The moment a
 * payment lands it is already on the account, so there is nothing to redeem.
 */
export function useCheckout(accountId: string | null, onBought: (p: Product, s: StoreState) => void) {
  const [waiting, setWaiting] = useState<Product | null>(null), seen = useRef<Set<string> | null>(null), tell = useRef(onBought), until = useRef(0);
  useEffect(() => { tell.current = onBought; }, [onBought]);
  const look = useCallback(async () => {
    try {
      const s = await voyageRequest<StoreState>("/api/store"), before = seen.current; seen.current = new Set(s.purchases.map((p) => p.id));
      for (const b of before ? s.purchases.filter((p) => !before.has(p.id)) : []) { const p = PRODUCTS.find((x) => x.id === b.product); if (p) { playAchievement(); setWaiting(null); tell.current(p, s); } }
      return s;
    } catch { return null; }
  }, []);
  useEffect(() => { seen.current = null; if (!accountId) return; const id = window.setTimeout(() => void look(), 0); return () => window.clearTimeout(id); }, [accountId, look]);
  useEffect(() => {
    if (!waiting) return;
    const id = window.setInterval(() => { if (Date.now() > until.current) setWaiting(null); else void look(); }, 2500), back = () => void look();
    window.addEventListener("focus", back); return () => { window.clearInterval(id); window.removeEventListener("focus", back); };
  }, [waiting, look]);
  const begin = useCallback((p: Product) => { playClick(); until.current = Date.now() + WAIT_MS; setWaiting(p); }, []);
  return { waiting, begin, look, cancel: () => setWaiting(null) };
}

/** Berries for sale, in the Treasure Shop. */
export default function BerryStore({ accountId, onSignIn, onCoins }: { accountId: string | null; onSignIn: () => void; onCoins: (coins: number) => void }) {
  const [got, setGot] = useState<Product | null>(null);
  const bought = useCallback((p: Product, s: StoreState) => { setGot(p); onCoins(s.coins); }, [onCoins]), { waiting, begin, cancel } = useCheckout(accountId, bought);
  return <Section title="Buy berries" note="Paid safely through Stripe. Your berries are added by themselves as soon as you pay.">
    {got && got.kind === "berries" && <p key={got.id} role="status" className="vs-paid"><i style={{ backgroundImage: "var(--a-berries3)" }} aria-hidden="true" /><span><b>+{num(got.berries)} berries</b> added to your account. Thank you!</span></p>}
    {waiting && <p role="status" className="vs-wait"><span>Waiting for your payment for the <b>{waiting.name}</b>. It will show up here by itself.</span><button type="button" onClick={cancel}>Cancel</button></p>}
    <ul className="vs-packs">{BERRY_PACKS.map((p, i) => <li key={p.id} data-best={i === 2 || undefined}>
      {saving(p) > 0 && <em>SAVE {saving(p)}%</em>}
      <i style={{ backgroundImage: `var(--a-berries${i + 1})` }} aria-hidden="true" /><strong>{num(p.berries)}</strong><small>{p.name}</small>
      {accountId ? <a className="vr-btn is-gold" href={checkoutUrl(p, accountId)} target="_blank" rel="noopener" data-product={p.id} onClick={() => { setGot(null); begin(p); }}>{price(p.cents)}</a> : <button type="button" className="vr-btn is-gold" onClick={onSignIn}>SIGN IN</button>}
    </li>)}</ul>
  </Section>;
}
