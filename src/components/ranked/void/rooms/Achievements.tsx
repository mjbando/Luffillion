"use client";
import HallLink from "../../../hall/HallLink";
import { useLocalText } from "@/lib/local-time";
import { useRef, useState, type CSSProperties } from "react";
import ChestShow, { type ShowReward } from "./ChestShow";
import { Bar, cap, ChestArt, Notice, num, Purse, RARITY, RoomHead, Section, SubTabs } from "../VoidWindow";
import { SignIn, type RoomProps } from "../VoidMenu";
import PixelEmblem, { type EmblemKind } from "../../../pixel-emblems";
import { ColosseumChampionMedallion } from "../../ColosseumChampionBadge";
import { berriesLabel } from "@/lib/coins";
import { COLOSSEUM_SCHEDULED_START_ISO, COLOSSEUM_WINNER_ACHIEVEMENT } from "@/lib/colosseum";
import type { RankedBerryAchievementStatus, UnopenedChest } from "@/lib/ranked-achievements";
import type { ChestRarity } from "@/lib/treasure";
import { voyageRequest } from "@/lib/voyage-client";
import { playAchievement, playClick } from "@/lib/sound";

const day = (iso: string | null) => (iso ? ` · ${new Date(iso).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" })}` : "");
const emblem = (a: RankedBerryAchievementStatus): EmblemKind => ({
  wins: a.target >= 100 ? "pirate-king" : a.target >= 50 ? "rising" : a.target >= 10 ? "rookie" : "swords", streak: a.target >= 10 ? "will" : a.target >= 5 ? "crew" : "unstoppable",
  "answer-streak": a.target >= 100 ? "unstoppable" : a.target >= 50 ? "deep-lore" : a.target >= 25 ? "encyclopedia" : "no-mistakes", comeback: "will", "day-most-wanted": "wanted", "day-top3": "seal", luffillion: "perfect", "giant-slayer": "swords", showdowns: "yonko", crew: "crew", "straw-hats": "gold-hat",
  "pvp-wins": "swords", flawless: "no-mistakes", chests: "gold-hat", recruits: "crew",
} as Record<string, EmblemKind>)[a.goal] ?? "swords";
/** Ready to claim first, then what is still in progress, then the finished ones. */
const order = (a: RankedBerryAchievementStatus) => (a.unlocked ? (a.claimed ? 2 : 0) : 1 - a.progress / Math.max(1, a.target) / 2);
const unit: Record<string, string> = { wins: "ranked wins", streak: "wins in a row", "answer-streak": "correct in a row", crew: "characters unlocked", "straw-hats": "Straw Hats recruited", showdowns: "Showdowns won", "pvp-wins": "wins against players", chests: "chests opened", recruits: "new characters" };

export default function Achievements({ captain, onSignIn, report, onReport, loadError, reload }: RoomProps) {
  const [begun] = useState(() => Date.now() >= Date.parse(COLOSSEUM_SCHEDULED_START_ISO));
  const [part, setPart] = useState<"berries" | "ranks" | "honors">("berries");
  const [busy, setBusy] = useState(""), [error, setError] = useState(""), [ok, setOk] = useState(""), [show, setShow] = useState<{ id: number; chest: UnopenedChest["chestRarity"]; reward: ShowReward | null } | null>(null), n = useRef(0);
  const berry = report?.rankedBerryAchievements ?? [], ranks = report?.ranked ?? [], gifts = report?.unopenedChests ?? [];
  const got = berry.filter((a) => a.unlocked).length + ranks.filter((a) => a.unlocked).length, total = berry.length + ranks.length;
  const local = useLocalText(), honor = report?.colosseumHonor ?? { ...COLOSSEUM_WINNER_ACHIEVEMENT, unlocked: false, unlockedAt: null };
  async function claim(id: string) {
    if (busy || !report) return; playClick(); setBusy(id); setError(""); setOk("");
    try { const d = await voyageRequest<{ paid: number; berries: number; rankedBerryAchievements: RankedBerryAchievementStatus[] }>("/api/account/achievements", "POST", { claim: "ranked", id }); onReport({ ...report, berries: d.berries, rankedBerryAchievements: d.rankedBerryAchievements }); playAchievement(); setOk(d.paid ? `+${berriesLabel(d.paid)} added. You have ${berriesLabel(d.berries)}.` : "Already claimed."); }
    catch (e) { setError(e instanceof Error ? e.message : "Couldn't claim this reward. Try again."); } finally { setBusy(""); }
  }
  async function open(chest: string) {
    const gift = gifts.find((g) => g.id === chest); if (!gift || !report || (show && !show.reward)) return;
    playClick(); const id = ++n.current; setShow({ id, chest: gift.chestRarity, reward: null });
    try { const d = await voyageRequest<{ coins: number; unopenedChests: UnopenedChest[]; result: ShowReward }>("/api/treasure", "POST", { rewardChestId: gift.id }); setShow((s) => (s?.id === id ? { ...s, reward: d.result } : s)); onReport({ ...report, berries: d.coins, unopenedChests: d.unopenedChests, ranked: ranks.map((r) => (r.unopenedChestId === gift.id ? { ...r, unopenedChestId: null } : r)) }); }
    catch (e) { setShow(null); setError(e instanceof Error ? e.message : "The chest could not be opened."); }
  }
  return <>
    <RoomHead room="achievements" title="Achievements" sub="Battle for berries and treasure chests.">{captain && <><Purse label="EARNED" value={report ? <>{got}<small>/{total}</small></> : "…"} art="mo_4" /><Purse label="YOUR BERRIES" value={report ? num(report.berries ?? 0) : "…"} /></>}</RoomHead>
    <SubTabs label="Achievement sections" value={part} onChange={setPart} items={[["berries", "BERRY BOUNTIES", berry.filter((a) => a.unlocked && !a.claimed).length], ["ranks", "RANK CHESTS", gifts.length], ["honors", "HONORS"]]} />
    <div className="vr-pad">
      {!captain && <SignIn text="Sign in to see your ranked achievements." onSignIn={onSignIn} />}
      <Notice error={error || loadError} ok={ok} onRetry={() => void reload()} />
      {captain && !report && !loadError && <p className="vr-load" role="status">Polishing the trophies…</p>}
      {captain && report && <>
        {part === "honors" && <Section title="Tournament honors">
          <article className="va-honor" data-earned={honor.unlocked}><div><ColosseumChampionMedallion size={112} dim={!honor.unlocked} /></div><div><h4>{honor.title}</h4><p>{honor.description}</p><p className="va-pay">Honor: Exclusive Profile &amp; Nameplate Champion Badge</p><small>{honor.unlocked ? `Earned${day(honor.unlockedAt)}` : "Finish Top 3 in a Dressrosa Colosseum Tournament (3 winners total)"}</small></div><b>{honor.unlocked ? "✓ TOP 3 WINNER" : "TOP 3 ONLY"}</b></article>
          {begun && <HallLink />}
        </Section>}
        {part === "berries" && <Section title="Berry bounties" note="Ranked battles only. Bot battles count, friendly battles don’t. Claim the berries, then spend them in the Shop.">
          <div className="va-grid">{[...berry].sort((a, b) => order(a) - order(b)).map((a) => {
            const ready = a.unlocked && !a.claimed;
            return <article key={a.id} data-ranked-achievement={a.id} className={`va-card ${ready ? "is-ready" : a.unlocked ? "is-done" : ""}`} title={local(a.detail)}>
              <span className="va-medal" style={{ backgroundImage: `var(--a-medal_${a.unlocked ? "on" : "off"})` }}><PixelEmblem kind={emblem(a)} size={48} dim={!a.unlocked} /></span>
              <div><h4>{a.title}</h4><p>{a.description}</p><p className="va-pay"><i style={{ backgroundImage: "var(--a-berries1)" }} aria-hidden="true" />{num(a.berries)} berries</p>
                {ready ? <button type="button" className="vr-btn is-gold" disabled={!!busy} onClick={() => void claim(a.id)}>{busy === a.id ? "CLAIMING…" : "CLAIM"}</button> : a.unlocked ? <small className="is-ok">✓ Earned{day(a.unlockedAt)} · claimed</small> : a.target > 1 ? <><Bar value={a.progress} max={a.target} label={`${a.title} progress`} tone="blue" /><small>{num(a.progress)}/{num(a.target)} {unit[a.goal] ?? ""}</small></> : <small>Not earned yet</small>}</div>
            </article>;
          })}</div>
        </Section>}
        {part === "ranks" && <Section title="Rank chests" note="Every rank you reach earns a Treasure Chest, and Bronze is free. Rewards wait until you open them.">
          <ol className="va-road">{ranks.map((a) => <li key={a.id} data-ranked-achievement={a.id} data-on={a.unlocked} style={{ "--tone": RARITY[a.chest] } as CSSProperties} title={local(a.detail)}>
            <span className="va-crest" style={{ backgroundImage: `var(--a-rk_${a.tier})` }} aria-hidden="true" /><h4>{a.title.replace(/ Rank$/, "")}</h4>
            <ChestArt tier={a.chest} size={136} open={a.unlocked && !a.unopenedChestId} /><p style={{ color: RARITY[a.chest] }}>{cap(a.chest)} Chest</p>
            {a.unopenedChestId ? <button type="button" className="vr-btn is-gold" disabled={!!show} onClick={() => void open(a.unopenedChestId!)}>OPEN</button> : a.unlocked ? <small className="is-ok">✓ Opened</small> : <><Bar value={a.progress} max={a.minPoints} label={`${a.title} progress`} tone="blue" /><small>{num(a.progress)}/{num(a.minPoints)} RP</small></>}
          </li>)}</ol>
        </Section>}
      </>}
    </div>
    {show && <ChestShow key={show.id} chest={show.chest} reward={show.reward} free onClose={() => { setShow(null); void reload(); }} />}
  </>;
}
