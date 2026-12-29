"use client";
import dynamic from "next/dynamic";
import { useCallback, useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import { QUEST_STOPS, questWaiting } from "@/lib/creator-quest";
import { playClick } from "@/lib/sound";
import { voyageRequest } from "@/lib/voyage-client";
import { calm } from "./ChampionPopup";
import { reloadQuest, setQuest, useQuest } from "./creator-store";
import type { CreatorQuest } from "@/lib/creator-quest";
import "./creator-chest.css";

/** Opens the creator's road, or their own chest once more. */
export const CREATOR_CHEST = "luffillion:creator-chest", CREATOR_QUEST = "luffillion:creator-quest";
/** Told to the Ranked lobby when somebody was equipped from outside it. */
export const EQUIPPED = "luffillion:equipped";
const Journey = dynamic(() => import("./journey/Journey"), { ssr: false });
const Reward = dynamic(() => import("./journey/Reward"), { ssr: false });
/** The last stop this screen saw the bus at, so it can drive from there. */
const KEY = "luffillion:road", stopSeen = (id: string) => { try { const v = localStorage.getItem(`${KEY}:${id}`); return v === null ? null : Number(v); } catch { return null; } };
const keepSeen = (id: string, step: number) => { try { localStorage.setItem(`${KEY}:${id}`, String(step)); } catch { /* it drives again next time */ } };

/** The way in, in the Ranked lobby. Nobody but the creator ever has one. */
export function JourneyBanner() {
  const quest = useQuest(); if (!quest) return null; const waiting = questWaiting(quest).length, stop = QUEST_STOPS[quest.step];
  return <button type="button" aria-haspopup="dialog" className="jb-banner" onClick={() => { playClick(); window.dispatchEvent(new Event(CREATOR_QUEST)); }}>
    <span className="vc-mode-art" style={{ backgroundImage: "url(/art/journey/menu.webp)" }} aria-hidden="true" />
    <span className="vc-mode-copy"><strong>YOUR ROAD</strong><small>{waiting ? `${waiting} ${waiting === 1 ? "reward" : "rewards"} to collect!` : stop ? `Stop ${quest.step + 1} of ${QUEST_STOPS.length}: ${stop.ask}` : "You made it to the Last Stop"}</small></span>
    {waiting > 0 && <span className="rk-menu-badge" aria-hidden="true">{waiting}</span>}
  </button>;
}

/** Everything made for one creator. For everybody else this draws nothing and loads nothing. */
export default function CreatorChest() {
  const path = usePathname(), quest = useQuest(), [open, setOpen] = useState<{ from: number; intro: boolean } | null>(null), [again, setAgain] = useState(false), mine = !!quest;
  const show = useCallback((q: CreatorQuest) => { const was = stopSeen(q.accountId); setOpen({ from: Math.min(was ?? 0, q.step), intro: !q.seen }); keepSeen(q.accountId, q.step); if (!q.seen) void voyageRequest<{ quest: CreatorQuest }>("/api/creator", "POST", { seen: true }).then((d) => setQuest(d.quest)).catch(() => undefined); }, []);
  // A finished battle can move the bus on, so it looks again whenever the lobby comes back.
  useEffect(() => { if (!mine || path !== "/ranked") return; let was = false, last = 0; const id = window.setInterval(() => { const on = !!document.querySelector(".rk-lobby"); if (on && !was && Date.now() - last > 3000) { last = Date.now(); void reloadQuest(); } was = on; }, 800); return () => window.clearInterval(id); }, [mine, path]);
  useEffect(() => { if (!quest) return; const tell = () => show(quest), replay = () => setAgain(true); window.addEventListener(CREATOR_QUEST, tell); window.addEventListener(CREATOR_CHEST, replay); return () => { window.removeEventListener(CREATOR_QUEST, tell); window.removeEventListener(CREATOR_CHEST, replay); }; }, [quest, show]);
  // It opens by itself the first time, and again whenever a stop has been finished.
  useEffect(() => { if (!quest || open || again) return; const id = window.setInterval(() => { if (path === "/ranked" && calm(path) && !document.querySelector(".cp") && (!quest.seen || (stopSeen(quest.accountId) ?? quest.step) < quest.step)) show(quest); }, 700); return () => window.clearInterval(id); }, [quest, open, again, path, show]);
  if (!quest) return null;
  if (again) return <Reward quest={quest} part="skin" replay onDone={() => setAgain(false)} />;
  return open && <Journey quest={quest} from={open.from} intro={open.intro} onClose={() => { playClick(); keepSeen(quest.accountId, quest.step); setOpen(null); }} />;
}
