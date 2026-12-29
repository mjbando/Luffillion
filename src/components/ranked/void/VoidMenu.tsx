"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import VoidPortrait from "./VoidPortrait";
import VoidWindow, { type WindowTab } from "./VoidWindow";
import Milestones from "./rooms/Milestones";
import Shop from "./rooms/Shop";
import Achievements from "./rooms/Achievements";
import Crew from "./rooms/Crew";
import Boosts from "./rooms/Boosts";
import Banned from "./rooms/Banned";
import type { AchievementCollection } from "../../AchievementsPanel";
import type { Captain } from "@/lib/voyage";
import { CreatorQuestBanner, EQUIPPED } from "../CreatorChest";
import { voyageRequest } from "@/lib/voyage-client";
import { playClick } from "@/lib/sound";

export type VoidTab = "milestones" | "shop" | "achievements" | "characters" | "locker" | "bans";
const TABS: readonly { id: VoidTab; label: string; title: string }[] = [
  { id: "milestones", label: "MILESTONES", title: "Bounty Milestones" }, { id: "shop", label: "SHOP", title: "Treasure Shop" }, { id: "achievements", label: "ACHIEVEMENTS", title: "Ranked Achievements" },
  { id: "characters", label: "CHARACTERS", title: "Characters" }, { id: "locker", label: "BOOSTS & FX", title: "Boosts & FX" }, { id: "bans", label: "BANNED", title: "Impel Down · Level 6" },
];

/** Season II's ranked menu: six painted tiles, each opening its own room. */
export default function VoidMenu({ captain, onSignIn, onChanged, onEquipped, onTreasury }: { captain: Captain | null; onSignIn: () => void; onChanged?: () => void; onEquipped?: (id: string) => void; onTreasury: () => void }) {
  const [open, setOpen] = useState<VoidTab | null>(null);
  const [report, setReport] = useState<AchievementCollection | null>(null);
  const [equipped, setEquipped] = useState("luffy");
  const [error, setError] = useState("");
  const live = useRef(true), captainId = captain?.id;
  useEffect(() => { live.current = true; return () => { live.current = false; }; }, []);

  const reload = useCallback(async () => {
    if (!captainId) return;
    try {
      const d = await voyageRequest<AchievementCollection>("/api/account/achievements");
      if (!live.current) return;
      setReport(d); setError(""); if (d.equippedCharacter) setEquipped(d.equippedCharacter);
    } catch (e) { if (live.current) setError(e instanceof Error ? e.message : "Couldn't load your collection."); }
  }, [captainId]);
  useEffect(() => { const id = window.setTimeout(() => void reload(), 0); return () => window.clearTimeout(id); }, [reload]);
  useEffect(() => { const bump = () => void reload(); window.addEventListener("luffillion:pass-updated", bump); return () => window.removeEventListener("luffillion:pass-updated", bump); }, [reload]);

  const waiting = report?.unopenedChests?.length ?? 0;
  const badge: Partial<Record<VoidTab, number>> = {
    milestones: report?.milestones?.milestones.filter((m) => m.reached && !m.claimed).length ?? 0, shop: waiting,
    achievements: (report?.rankedBerryAchievements?.filter((a) => a.unlocked && !a.claimed).length ?? 0) + waiting,
  };
  const tabs: WindowTab<VoidTab>[] = TABS.map((t) => ({ ...t, badge: badge[t.id], icon: t.id === "characters" ? <VoidPortrait characterId={equipped} size={36} /> : undefined }));
  const cur = TABS.find((t) => t.id === open);
  const close = () => { setOpen(null); void reload(); onChanged?.(); };
  const signIn = () => { setOpen(null); onSignIn(); };
  const equip = (id: string) => { setEquipped(id); onEquipped?.(id); };
  useEffect(() => { const on = (e: Event) => setEquipped((e as CustomEvent<string>).detail); window.addEventListener(EQUIPPED, on); return () => window.removeEventListener(EQUIPPED, on); }, []);
  const shared = { captain, onSignIn: signIn, report, reload, loadError: error, onReport: setReport };

  return <>
    <CreatorQuestBanner />
    <nav className="rk-menu" aria-label="Ranked menu">
      {TABS.map((t) => <button key={t.id} type="button" data-ranked-menu={t.id} onClick={() => { playClick(); setOpen(t.id); void reload(); }} aria-haspopup="dialog" className="rk-menu-btn px-btn">
        <span className="ab-tile" style={{ backgroundImage: `var(--a-m_${t.id})` }} aria-hidden="true">{t.id === "characters" && <VoidPortrait characterId={equipped} size={104} />}</span>
        <span className="rk-menu-label">{t.label}</span>
        {!!badge[t.id] && <span className="rk-menu-badge" aria-label={`${badge[t.id]} waiting`}>{badge[t.id]}</span>}
      </button>)}
    </nav>
    {open && cur && <VoidWindow label={cur.title} room={open} tabs={tabs} active={open} onTab={(id) => { setOpen(id); void reload(); }} onClose={close}
      foot={captain ? <>Captain <b>{captain.username}</b> · cosmetics, berries and characters sync automatically</> : "Sign in to earn berries"}>
      {open === "milestones" && <Milestones {...shared} />}
      {open === "shop" && <Shop {...shared} onTreasury={() => { setOpen(null); onTreasury(); }} />}
      {open === "achievements" && <Achievements {...shared} />}
      {open === "characters" && <Crew {...shared} equipped={equipped} onEquip={equip} />}
      {open === "locker" && <Boosts captain={captain} onSignIn={signIn} onChanged={onChanged} />}
      {open === "bans" && <Banned />}
    </VoidWindow>}
  </>;
}
export interface RoomProps {
  captain: Captain | null; onSignIn: () => void; report: AchievementCollection | null; reload: () => Promise<void>; loadError: string; onReport: (r: AchievementCollection) => void;
}
export function SignIn({ text, onSignIn }: { text: string; onSignIn: () => void }) {
  return <div className="vr-signin"><p>{text}</p><button type="button" className="vr-btn is-gold" onClick={() => { playClick(); onSignIn(); }}>SIGN IN / CREATE ACCOUNT</button></div>;
}
