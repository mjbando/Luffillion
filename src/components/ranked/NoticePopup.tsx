"use client";
import { useCallback, useEffect, useRef, useState, type RefObject } from "react";
import { createPortal } from "react-dom";
import { usePathname } from "next/navigation";
import CharacterPortrait from "../CharacterPortrait";
import type { CharacterId } from "@/data/playable-characters";
import { rankTierFor, seasonRankFor } from "@/lib/ranked";
import { UPDATE_LIVE } from "@/lib/release";
import { playClick } from "@/lib/sound";
import { voyageRequest } from "@/lib/voyage-client";
import { calm } from "./ChampionPopup";
import { setCreator, type CreatorDrop } from "./creator-store";
import type { CreatorQuest } from "@/lib/creator-quest";

interface Notice { kind: string; detail: string }

/** Season II's first day paid too much. Says sorry, what changed, and exactly what it did to this captain. */
function Balance({ detail, close, button }: { detail: string; close: () => void; button: RefObject<HTMLButtonElement | null> }) {
  const [rp, pass, gone] = detail.split(";"), [was, now] = (rp ?? "").split(">").map(Number), [oldTier, tier] = (pass ?? "").split(">").map(Number), taken = Number(gone) || 0;
  const n = (v: number) => (v || 0).toLocaleString("en-US");
  return <div className="cp cp-note is-plain"><div role="dialog" aria-modal="true" aria-labelledby="note-title" aria-describedby="note-text" className="cp-card" onKeyDown={(e) => { if (e.key === "Escape") close(); }}>
    <p className="cp-kick">RANK AND XP BALANCING</p><h2 id="note-title">Sorry, captains!</h2>
    <div id="note-text"><p className="cp-text">We noticed captains were ranking up too fast and zooming through the Season II pass. That was our mistake, not yours, and we had to balance it.</p>
      <ul className="cp-moves"><li><span>Your RP</span><b>{n(was)} → {n(now)}</b><small>{seasonRankFor(1, was || 0).name} → {rankTierFor(now || 0).name}</small></li><li><span>Your pass</span><b>Tier {n(oldTier)} → {n(tier)}</b><small>{taken ? `${taken} ${taken === 1 ? "reward" : "rewards"} taken back` : "No rewards taken back"}</small></li></ul>
      <p className="cp-text"><strong>What changed:</strong> ranks are further apart, wins pay less RP the higher you climb, and Adventure gives less XP. Everyone was moved to where the new rules put them.</p>
      <p className="cp-text">Rewards from ranks and tiers you no longer hold were taken back. You can earn every one of them again. Your wins, your record and anything you bought are safe.</p>
      <p className="cp-text">Thank you for playing, and for your patience.</p></div>
    <button ref={button} type="button" className="cp-go" onClick={close}>GOT IT</button>
  </div></div>;
}

/** Tells everyone who fought the easy Imu what happened and what it means for them. Shown once, never during a battle or a timed question. */
export default function NoticePopup() {
  const path = usePathname(), [notice, setNotice] = useState<Notice | null>(null), [open, setOpen] = useState(false), button = useRef<HTMLButtonElement>(null);
  const load = useCallback(async () => { if (!UPDATE_LIVE) return; try { const d = await voyageRequest<{ notice: Notice | null; creatorChest?: CreatorDrop | null; creatorQuest?: CreatorQuest | null }>("/api/notices"); setNotice(d.notice); setCreator({ quest: d.creatorQuest ?? null, chest: d.creatorChest ?? null }); } catch { /* asked again next visit */ } }, []);
  useEffect(() => { const id = window.setTimeout(() => void load(), 700), who = () => { setOpen(false); setNotice(null); void load(); }; window.addEventListener("luffillion:session-changed", who); return () => { window.clearTimeout(id); window.removeEventListener("luffillion:session-changed", who); }; }, [load]);
  useEffect(() => { if (!notice || open) return; const id = window.setInterval(() => { if (calm(path) && !document.querySelector(".cp")) setOpen(true); }, 700); return () => window.clearInterval(id); }, [notice, open, path]);
  useEffect(() => { if (open) button.current?.focus(); }, [open]);
  if (!open || !notice || (notice.kind !== "imu-fixed" && notice.kind !== "balance-v1")) return null;
  const won = notice.detail === "won", close = () => { playClick(); setOpen(false); setNotice(null); void voyageRequest("/api/notices", "POST", { seen: notice.kind }).catch(() => undefined); };
  if (notice.kind === "balance-v1") return createPortal(<Balance detail={notice.detail} close={close} button={button} />, document.body);
  return createPortal(<div className="cp cp-note"><div role="dialog" aria-modal="true" aria-labelledby="note-title" aria-describedby="note-text" className="cp-card" onKeyDown={(e) => { if (e.key === "Escape") close(); }}>
    <div className="cp-boss" aria-hidden="true"><CharacterPortrait characterId={"celestial-imu" as CharacterId} size={150} /></div>
    <p className="cp-kick">WEEKLY RAID</p><h2 id="note-title">Sorry, captain!</h2>
    <div id="note-text"><p className="cp-text">This week&apos;s boss fight was accidentally set to <strong>Medium</strong> instead of <strong>Very Hard</strong>. That was our mistake, and it&apos;s fixed now.</p>
      {won ? <p className="cp-text">Unfortunately, we had to take back the Imu skin and victory animation you won. You have your raid attempt back, so you can win them for real.</p> : <p className="cp-text">You have your raid attempt back, so you can take on the real Imu.</p>}
      <p className="cp-text">He&apos;s here until December 31, 6:00 PM ET. Good luck!</p></div>
    <button ref={button} type="button" className="cp-go" onClick={close}>GOT IT</button>
  </div></div>, document.body);
}
