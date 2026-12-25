"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import ChestShow, { type ShowReward } from "./ChestShow";
import VoidPortrait, { CHEST_CELESTIALS } from "../VoidPortrait";
import VoidWindow, { ChestArt, Notice, num, Purse, RoomHead } from "../VoidWindow";
import type { Captain } from "@/lib/voyage";
import { voyageRequest } from "@/lib/voyage-client";
import { playClick } from "@/lib/sound";

export const CELESTIAL_PRICE = 10_000;
export default function Treasury({ captain, onSignIn, onClose }: { captain: Captain | null; onSignIn: () => void; onClose: () => void }) {
  const [coins, setCoins] = useState<number | null>(null), [mine, setMine] = useState<string[]>([]), [error, setError] = useState(""), [show, setShow] = useState<{ id: number; reward: ShowReward | null } | null>(null), n = useRef(0);
  const load = useCallback(async () => { try { const d = await voyageRequest<{ coins: number; unlockedCharacterIds: string[] }>("/api/treasure"); setCoins(d.coins); setMine(d.unlockedCharacterIds); setError(""); } catch (e) { setError(e instanceof Error ? e.message : "The Treasury is sealed right now."); } }, []);
  useEffect(() => { const id = window.setTimeout(() => void load(), 0); return () => window.clearTimeout(id); }, [load]);
  const can = (coins ?? 0) >= CELESTIAL_PRICE;
  async function open() {
    if (!can || (show && !show.reward)) return; playClick(); setError(""); const id = ++n.current; setShow({ id, reward: null });
    try { const d = await voyageRequest<{ coins: number; result: ShowReward }>("/api/treasure", "POST", { chest: "celestial" }); setCoins(d.coins); setMine((m) => [...m, d.result.characterId]); setShow((s) => (s?.id === id ? { ...s, reward: d.result } : s)); }
    catch (e) { setShow(null); setError(e instanceof Error ? e.message : "The chest could not be opened."); }
  }
  return <VoidWindow label="The Treasury" room="treasury" onClose={onClose}>
    <RoomHead room="treasury" title="The Treasury" sub="Celestial Chest" tall>{captain && <Purse label="YOUR BERRIES" value={coins === null ? "…" : num(coins)} />}<span className="vt-relic"><ChestArt tier="celestial" size={272} /></span></RoomHead>
    <div className="vr-pad vt">
      <Notice error={error} onRetry={() => void load()} />
      <div className="vt-buy"><p>Every Celestial Chest holds <b>exactly one of three characters</b>, each with an equal chance.</p>{captain ? <button type="button" className="vr-btn is-gold is-big" disabled={!can || !!show} onClick={() => void open()}>{can ? <>OPEN <i style={{ backgroundImage: "var(--a-berries1)" }} aria-hidden="true" />{num(CELESTIAL_PRICE)}</> : coins === null ? "…" : `NEED ${num(CELESTIAL_PRICE - coins)} MORE BERRIES`}</button> : <button type="button" className="vr-btn is-gold is-big" onClick={onSignIn}>SIGN IN TO OPEN</button>}</div>
      <ul className="vt-five">{CHEST_CELESTIALS.map((c) => { const have = mine.includes(c.id); return <li key={c.id} data-mine={have}><VoidPortrait characterId={c.id} size={138} className={have ? "" : "brightness-0"} /><strong>{have ? c.name : "???"}</strong><small>{have ? "✓ In your crew" : "1 in 3"}</small></li>; })}</ul>
      <ul className="vt-bonus"><li><ChestArt tier="legendary" size={136} /><p><b>0.1%</b> bonus chance of a Celestial Chest from every Legendary Chest</p></li><li><ChestArt tier="mythic" size={136} /><p><b>1%</b> bonus chance of a Celestial Chest from every Mythic Chest</p></li></ul>
      <p className="vr-fine">Beast Luffy stays exclusive to tier 50 of the pass, and Emet to tier 34. Imu can only be won in the weekly raid.</p>
    </div>
    {show && <ChestShow key={show.id} chest="celestial" reward={show.reward} onClose={() => setShow(null)} coins={coins ?? 0} price={CELESTIAL_PRICE} onAgain={() => void open()} />}
  </VoidWindow>;
}
