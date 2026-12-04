"use client";

import { useEffect, useRef } from "react";
import { playClick } from "@/lib/sound";

/** The public PayPal donation page shared by the Daily Voyage and Ranked lobby. */
export const DONATION_URL = "https://www.paypal.com/donate/?hosted_button_id=ZTRQMLTUDVMC2";

/** Small, deliberately pixelated heart to match the rest of the game's art. */
export function PixelHeart({ size = 24, className }: { size?: number; className?: string }) {
  return (
    <svg width={size} height={size} viewBox="0 0 7 7" shapeRendering="crispEdges" className={className} aria-hidden="true">
      <path fill="#e11d48" d="M1 0h2v1h1V0h2v1h1v3H6v1H5v1H4v1H3V6H2V5H1V4H0V1h1z" />
      <path fill="#fecdd3" d="M1 1h2v1H2v1H1z" />
    </svg>
  );
}

export function DonationDialog({ onClose }: { onClose: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const el = dialog.current;
    el?.showModal();
    return () => el?.close();
  }, []);
  function close() { playClick(); onClose(); }
  return (
    <dialog ref={dialog} className="locked-dialog" aria-labelledby="donation-title"
      onCancel={e => { e.preventDefault(); close(); }}
      onClick={e => { if (e.target === e.currentTarget) close(); }}>
    <div className="px-scan border border-rose-900 border-t-[3px] border-t-rose-300 bg-[#0d182b] px-5 py-6 text-center">
      <div className="mb-3 flex justify-center"><PixelHeart size={38} /></div>
      <h2 id="donation-title" className="font-pixel-display text-xl text-rose-200">Support Luffillion</h2>
      <p className="mx-auto mt-2 max-w-xs text-lg leading-snug text-slate-300">
        Your donation helps keep the game running. Thank you for supporting the voyage!
      </p>
      <a href={DONATION_URL} target="_blank" rel="noopener noreferrer"
        className="mt-5 inline-flex min-h-11 items-center justify-center border-2 border-rose-300 bg-rose-900/60 px-5 py-2 font-pixel-display text-sm text-white hover:bg-rose-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-rose-200">
        DONATE <span className="sr-only">(opens in a new tab)</span>
      </a>
      <div><button type="button" onClick={close} className="mt-3 py-1 text-base text-slate-400 underline-offset-4 hover:text-white hover:underline">Close</button></div>
    </div>
    </dialog>
  );
}
