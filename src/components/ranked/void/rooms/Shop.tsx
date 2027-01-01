"use client";
import { useCallback, useEffect, useRef, useState, type CSSProperties } from "react";
import ChestShow, { type ShowReward } from "./ChestShow";
import VoidPortrait, { CELESTIALS } from "../VoidPortrait";
import { Bar, cap, ChestArt, Notice, num, Pill, Purse, RARITY, RoomHead, Section, SubTabs } from "../VoidWindow";
import { SignIn, type RoomProps } from "../VoidMenu";
import BerryStore from "../BerryStore";
import { CreatorCodes, type RedeemResult } from "../../../RedeemCodes";
import type { UnopenedChest } from "@/lib/ranked-achievements";
import { characterById } from "@/data/playable-characters";
import { COINS_PER_ADVENTURE_LEVEL, COINS_PER_DAILY_VOYAGE, COINS_PER_RANKED_WIN } from "@/lib/coins";
import { BOUNTY_MILESTONES, RANKED_BERRY_ACHIEVEMENTS } from "@/lib/ranked-achievements";
import { CHARACTER_POOLS, CHEST_PRICES, chestOdds, TREASURE_CHESTS, TREASURE_RARITIES, type ChestRarity, type TreasureRarity } from "@/lib/treasure";
import { voyageRequest } from "@/lib/voyage-client";
import { playAchievement, playClick, playWrong } from "@/lib/sound";

interface ShopData { coins: number; unlockedCharacterIds: string[]; recentOpenings: { rewardRarity: TreasureRarity; characterId: string; duplicateCoins: number; createdAt: string }[]; unopenedChests: UnopenedChest[]; }
const pct = (b: number) => `${Number((b / 100).toFixed(2))}%`;
const EARN = [
  ["Daily Voyage completed, or a missed day from the Archive", `+${COINS_PER_DAILY_VOYAGE}`], ["Adventure level beaten", `+${COINS_PER_ADVENTURE_LEVEL}`], ["Ranked battle won", `+${COINS_PER_RANKED_WIN}`],
  ["Bounty milestones", `+${BOUNTY_MILESTONES[0].berries} to +${num(BOUNTY_MILESTONES.at(-1)!.berries)}`], ["Ranked achievements", `+${Math.min(...RANKED_BERRY_ACHIEVEMENTS.map((a) => a.berries))} to +${num(Math.max(...RANKED_BERRY_ACHIEVEMENTS.map((a) => a.berries)))}`],
] as const;

/** Every celestial there is. Only the first three come from a chest, so the list says where the others are. */
const HEAVENS = [...CELESTIALS.map((c) => c.id as string).sort((a, b) => Number(a === "celestial-imu" || a === "celestial-lucy") - Number(b === "celestial-imu" || b === "celestial-lucy")), "beast-luffy"];

export default function Shop({ captain, onSignIn, onTreasury, reload }: RoomProps & { onTreasury: () => void }) {
  const [data, setData] = useState<ShopData | null>(null), [error, setError] = useState(""), [ok, setOk] = useState("");
  const [show, setShow] = useState<{ id: number; chest: UnopenedChest["chestRarity"]; reward: ShowReward | null; free: boolean } | null>(null);
  const [part, setPart] = useState<"chests" | "berries" | "codes" | "recruits">("chests");
  const n = useRef(0);
  const load = useCallback(async () => { try { setData(await voyageRequest<ShopData>("/api/treasure")); setError(""); } catch (e) { setError(e instanceof Error ? e.message : "Could not load the shop."); } }, []);
  useEffect(() => { const id = window.setTimeout(() => void load(), 0); return () => window.clearTimeout(id); }, [load]);
  const onCoins = useCallback((c: number) => { setData((d) => d && { ...d, coins: c }); void reload(); }, [reload]);
  const owned = new Set(data?.unlockedCharacterIds ?? []), coins = data?.coins ?? 0, busy = !!show;
  const add = (ids: string[], id: string) => [...new Set([...ids, id])];

  async function open(chest: UnopenedChest["chestRarity"], gift?: UnopenedChest) {
    if (show && !show.reward) return;
    playClick(); setError(""); setOk(""); const id = ++n.current; setShow({ id, chest, reward: null, free: !!gift });
    try {
      const r = await voyageRequest<{ coins: number; unopenedChests?: UnopenedChest[]; result: ShowReward }>("/api/treasure", "POST", gift ? { rewardChestId: gift.id } : { chest });
      setShow((s) => (s?.id === id ? { ...s, reward: r.result } : s));
      setData((d) => d && { ...d, coins: r.coins, unopenedChests: r.unopenedChests ?? d.unopenedChests, unlockedCharacterIds: add(d.unlockedCharacterIds, r.result.characterId), recentOpenings: [{ ...r.result, rewardRarity: r.result.rewardRarity as TreasureRarity, createdAt: new Date().toISOString() }, ...d.recentOpenings].slice(0, 8) });
      void reload();
    } catch (e) { setShow((s) => (s?.id === id ? null : s)); setError(e instanceof Error ? e.message : "The chest could not be opened."); }
  }
  const gifts = data?.unopenedChests ?? [], nextGift = gifts[0];
  return <>
    <RoomHead room="shop" title="Treasure Shop" sub="Open chests and recruit captains.">{captain && <div><Purse label="YOUR BERRIES" value={data ? num(coins) : "…"} /><button type="button" className="vr-plus" onClick={() => { playClick(); setPart("berries"); }}>+ GET MORE</button></div>}</RoomHead>
    <SubTabs label="Shop sections" value={part} onChange={setPart} items={[["chests", "CHESTS", data?.unopenedChests.length], ["berries", "BERRIES"], ["codes", "CODES"], ["recruits", "RECRUITS"]]} />
    <div className="vr-pad">
      {!captain && <SignIn text="Sign in to earn berries and open chests." onSignIn={onSignIn} />}
      <Notice error={error} ok={ok} onRetry={() => void load()} />
      {!data && !error && <p className="vr-load" role="status">Lighting the lanterns…</p>}
      {part === "chests" && captain && gifts.length > 0 && <Section title="Unopened chests" right={<b className="vr-count">{gifts.length}</b>}>
        <ul className="vs-gifts">{gifts.map((c) => <li key={c.id} style={{ "--tone": RARITY[c.chestRarity] } as CSSProperties}><ChestArt tier={c.chestRarity} size={136} /><div><strong>{cap(c.chestRarity)} Chest</strong><small>{c.label}</small><button type="button" className="vr-btn is-gold" disabled={busy} onClick={() => void open(c.chestRarity, c)}>OPEN</button></div></li>)}</ul>
      </Section>}
      {captain && data && <>
        {part === "chests" && <Section title="Treasure chests" note="Every chest holds one recruit. Duplicates refund half the chest’s price.">
          <div className="vs-chests is-grand">{TREASURE_CHESTS.map((c) => {
            const odds = chestOdds(c), can = coins >= CHEST_PRICES[c], L = TREASURE_RARITIES.filter((r) => odds[r] > 0);
            return <article key={c} data-chest={c} className="vs-chest" style={{ "--tone": RARITY[c] } as CSSProperties}>
              <div className="vs-bay" style={{ backgroundImage: `var(--a-bay_${c})` }}><ChestArt tier={c} size={204} /></div>
              <h4>{cap(c)} Chest</h4>
              <span className="vs-odds-bar" aria-hidden="true">{L.map((r) => <i key={r} style={{ flexGrow: Math.max(odds[r], 260), background: RARITY[r] }} />)}</span>
              <dl>{L.map((r) => <div key={r}><dt style={{ color: RARITY[r] }}>{cap(r)}</dt><dd>{pct(odds[r])}</dd></div>)}</dl>
              <button type="button" className="vr-btn is-gold" disabled={busy || !can} onClick={() => void open(c)} aria-label={`Open ${c} chest for ${CHEST_PRICES[c]} berries`}>{can ? <>OPEN <i style={{ backgroundImage: "var(--a-berries1)" }} aria-hidden="true" />{num(CHEST_PRICES[c])}</> : `NEED ${num(CHEST_PRICES[c] - coins)} MORE`}</button>
            </article>;
          })}</div>
          <button type="button" className="vs-treasury" onClick={() => { playClick(); onTreasury(); }}><ChestArt tier="celestial" size={136} /><span><strong>Celestial Chest</strong><small>Three hidden captains wait in the Treasury.</small></span><b>ENTER THE TREASURY</b></button>
        </Section>}
        {part === "berries" && <BerryStore accountId={captain.id} onSignIn={onSignIn} onCoins={onCoins} />}
        {part === "codes" && <div className="vs-duo">
          <Codes onDone={(r) => { setData((d) => d && { ...d, coins: r.coins, unopenedChests: r.unopenedChests }); void reload(); }} />
          <section className="vs-ledger"><h3>How to earn berries</h3><ul>{EARN.map(([a, b]) => <li key={a}><span>{a}</span><b>{b}</b></li>)}</ul></section>
          <CreatorCodes />
        </div>}
        {part === "recruits" && <Section title="Treasure recruits" note={`${TREASURE_RARITIES.reduce((s, r) => s + CHARACTER_POOLS[r].length, HEAVENS.length)} characters, including the Straw Hats and legends that achievements used to award.`}>
          <div className="vs-pools">{["celestial" as const, ...TREASURE_RARITIES].map((r) => { const pool: readonly string[] = r === "celestial" ? HEAVENS : CHARACTER_POOLS[r], have = pool.filter((id) => owned.has(id)).length; return <details key={r} style={{ "--tone": RARITY[r] } as CSSProperties}><summary onClick={playClick}><b>{cap(r)}</b><Bar value={have} max={pool.length} label={`${r} recruits found`} tone="tone" /><span>{have}/{pool.length}</span></summary><Pool ids={pool} owned={owned} />{r === "celestial" && <p className="vs-how">Three hide in Celestial Chests. Imu is won in the weekly raid, Lucy by the top 3 of the Grand Corrida, and Beast Luffy waits at tier 50 of the pass.</p>}</details>; })}</div>
        </Section>}
        {part === "recruits" && data.recentOpenings.length > 0 && <Section title="Recent finds"><ul className="vs-finds">{data.recentOpenings.map((o, i) => <li key={o.createdAt + i} style={{ backgroundImage: `var(--a-free_${o.rewardRarity})` }}><VoidPortrait characterId={o.characterId} size={78} /><strong>{characterById(o.characterId).shortName}</strong><small style={{ color: RARITY[o.rewardRarity] }}>{o.duplicateCoins ? `+${num(o.duplicateCoins)} back` : cap(o.rewardRarity)}</small></li>)}</ul></Section>}
      </>}
    </div>
    {show && <ChestShow key={show.id} chest={show.chest} reward={show.reward} onClose={() => setShow(null)} coins={coins} free={show.free} onAgain={show.free ? (nextGift && (() => void open(nextGift.chestRarity, nextGift))) : () => void open(show.chest)} />}
  </>;
}
function Pool({ ids, owned }: { ids: readonly string[]; owned: Set<string> }) {
  return <div className="vs-pool">{ids.map((id) => <span key={id} data-mine={owned.has(id)} title={owned.has(id) ? characterById(id).name : "???"}><VoidPortrait characterId={id} size={48} className={owned.has(id) ? "" : "brightness-0"} /></span>)}</div>;
}
function Codes({ onDone }: { onDone: (r: RedeemResult) => void }) {
  const [code, setCode] = useState(""), [busy, setBusy] = useState(false), [note, setNote] = useState<{ ok: boolean; text: string } | null>(null);
  async function send(e: React.FormEvent) {
    e.preventDefault(); if (busy || !code.trim()) return;
    playClick(); setBusy(true); setNote(null);
    try { const r = await voyageRequest<RedeemResult>("/api/codes", "POST", { action: "redeem", code }); playAchievement(); setNote({ ok: true, text: r.message }); setCode(""); onDone(r); }
    catch (x) { playWrong(); setNote({ ok: false, text: x instanceof Error ? x.message : "That code didn't work." }); } finally { setBusy(false); }
  }
  return <form className="vs-ticket" onSubmit={send}><h3>Redeem a code</h3><div><input id="void-code" value={code} onChange={(e) => setCode(e.target.value.toUpperCase())} maxLength={30} placeholder="ENTER CODE" aria-label="Reward code" autoComplete="off" spellCheck={false} /><button type="submit" className="vr-btn is-gold" disabled={busy || !code.trim()}>{busy ? "…" : "REDEEM"}</button></div>
    <p role={note ? (note.ok ? "status" : "alert") : undefined} data-ok={note?.ok}>{note ? note.text : "Codes are shared by the creator. Each code works once per captain."}</p></form>;
}
