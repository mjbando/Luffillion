"use client";

import { useEffect, useRef, useState } from "react";
import PixelEmblem from "../pixel-emblems";
import { playClick } from "@/lib/sound";

const SEEN_KEY = "luffillion-ranked-back-notice-2026-11-29";

export default function RankedBackNotice() {
  const dialog = useRef<HTMLDialogElement>(null);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    let seen = false;
    try {
      seen = sessionStorage.getItem(SEEN_KEY) === "1";
    } catch {
      // storage blocked: still show notice
    }
    if (seen) return;
    const id = window.setTimeout(() => setOpen(true), 0);
    return () => window.clearTimeout(id);
  }, []);

  useEffect(() => {
    const el = dialog.current;
    if (open && el && !el.open) el.showModal();
  }, [open]);

  const close = () => {
    playClick();
    try {
      sessionStorage.setItem(SEEN_KEY, "1");
    } catch {
      // ignore
    }
    dialog.current?.close();
    setOpen(false);
  };

  if (!open) return null;

  return (
    <dialog
      ref={dialog}
      aria-labelledby="ranked-back-title"
      aria-describedby="ranked-back-description"
      onCancel={(e) => {
        e.preventDefault();
        close();
      }}
      onClick={(e) => {
        if (e.target === e.currentTarget) close();
      }}
      className="locked-dialog"
    >
      <div className="px-scan border border-[#3a2f14] border-t-[3px] border-t-amber-300 bg-[#0d182b] text-center text-slate-100">
        <div className="px-6 py-7">
          <PixelEmblem kind="yonko" size={44} className="mx-auto" />
          <p className="mt-3 text-xl tracking-[0.3em] text-amber-300">CAPTAIN&apos;S NOTICE</p>
          <h2 id="ranked-back-title" className="mt-1 font-pixel-display text-2xl font-bold text-white sm:text-3xl">
            Ranked Is Back Up &amp; Running!
          </h2>
          <p id="ranked-back-description" className="mt-3 text-lg leading-snug text-slate-200">
            Sorry for the inconvenience earlier! Keeping a website running smoothly with such a large player count is tough, and our database briefly couldn&apos;t handle the traffic.
          </p>
          <p className="mt-2.5 text-lg leading-snug text-slate-300">
            Everything is now back to normal, everyone&apos;s accounts and stats are safe, and this shouldn&apos;t be an issue again. Good luck out there!
          </p>
          <button
            type="button"
            onClick={close}
            className="px-btn mt-5 flex h-11 w-full items-center justify-center bg-amber-400 text-lg tracking-[0.2em] text-amber-950 hover:bg-amber-300"
          >
            LET&apos;S BATTLE ▸
          </button>
        </div>
      </div>
    </dialog>
  );
}
