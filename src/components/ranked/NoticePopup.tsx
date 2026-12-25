"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { usePathname } from "next/navigation";
import CharacterPortrait from "../CharacterPortrait";
import type { CharacterId } from "@/data/playable-characters";
import { UPDATE_LIVE } from "@/lib/release";
import { playClick } from "@/lib/sound";
import { voyageRequest } from "@/lib/voyage-client";
import { calm } from "./ChampionPopup";

interface Notice { kind: string; detail: string }

/** Tells everyone who fought the easy Imu what happened and what it means for them. Shown once, never during a battle or a timed question. */
export default function NoticePopup() {
  const path = usePathname(), [notice, setNotice] = useState<Notice | null>(null), [open, setOpen] = useState(false), button = useRef<HTMLButtonElement>(null);
  const load = useCallback(async () => { if (!UPDATE_LIVE) return; try { setNotice((await voyageRequest<{ notice: Notice | null }>("/api/notices")).notice); } catch { /* asked again next visit */ } }, []);
  useEffect(() => { const id = window.setTimeout(() => void load(), 700), who = () => { setOpen(false); setNotice(null); void load(); }; window.addEventListener("luffillion:session-changed", who); return () => { window.clearTimeout(id); window.removeEventListener("luffillion:session-changed", who); }; }, [load]);
  useEffect(() => { if (!notice || open) return; const id = window.setInterval(() => { if (calm(path) && !document.querySelector(".cp")) setOpen(true); }, 700); return () => window.clearInterval(id); }, [notice, open, path]);
  useEffect(() => { if (open) button.current?.focus(); }, [open]);
  if (!open || !notice || notice.kind !== "imu-fixed") return null;
  const won = notice.detail === "won", close = () => { playClick(); setOpen(false); setNotice(null); void voyageRequest("/api/notices", "POST", { seen: notice.kind }).catch(() => undefined); };
  return createPortal(<div className="cp cp-note"><div role="dialog" aria-modal="true" aria-labelledby="note-title" aria-describedby="note-text" className="cp-card" onKeyDown={(e) => { if (e.key === "Escape") close(); }}>
    <div className="cp-boss" aria-hidden="true"><CharacterPortrait characterId={"celestial-imu" as CharacterId} size={150} /></div>
    <p className="cp-kick">WEEKLY RAID</p><h2 id="note-title">Sorry, captain!</h2>
    <div id="note-text"><p className="cp-text">This week&apos;s boss fight was accidentally set to <strong>Medium</strong> instead of <strong>Very Hard</strong>. That was our mistake, and it&apos;s fixed now.</p>
      {won ? <p className="cp-text">Unfortunately, we had to take back the Imu skin and victory animation you won. You have your raid attempt back, so you can win them for real.</p> : <p className="cp-text">You have your raid attempt back, so you can take on the real Imu.</p>}
      <p className="cp-text">She&apos;s here until December 31, 6:00 PM ET. Good luck!</p></div>
    <button ref={button} type="button" className="cp-go" onClick={close}>GOT IT</button>
  </div></div>, document.body);
}
