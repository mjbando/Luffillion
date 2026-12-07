"use client";

import { useCallback, useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import { UPDATE_LIVE } from "@/lib/release";

interface BanNotice {
  username: string;
  message: string;
  bannedAt: string | null;
}

/** Pings /api/presence across all active pages and surfaces the Ranked Ban modal to suspended accounts. */
export default function SitePresence() {
  const pathname = usePathname();
  const [ban, setBan] = useState<BanNotice | null>(null);
  const [dismissedKey, setDismissedKey] = useState<string>("");

  const ping = useCallback(async (forceReopen = false) => {
    if (!UPDATE_LIVE || pathname === "/preview-colosseum") return;
    if (document.visibilityState === "hidden" && !forceReopen) return;
    try {
      const res = await fetch("/api/presence", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: "{}",
        credentials: "same-origin",
        keepalive: true,
      });
      if (!res.ok) return;
      const data = (await res.json()) as { ban?: BanNotice | null };
      setBan(data.ban ?? null);
      if (forceReopen) setDismissedKey("");
    } catch {
      // ignore offline heartbeats
    }
  }, [pathname]);

  useEffect(() => {
    if (!UPDATE_LIVE || pathname === "/preview-colosseum") return;
    const initial = window.setTimeout(() => {
      void ping(pathname === "/ranked");
    }, 0);
    const id = window.setInterval(() => void ping(false), 90_000);
    const onVisible = () => {
      if (document.visibilityState === "visible") void ping(false);
    };
    const onSession = () => void ping(true);
    const onStorage = (e: StorageEvent) => {
      if (e.key === "luffillion:session-changed") void ping(true);
    };
    const onBanNotice = (e: Event) => {
      const detail = (e as CustomEvent<{ ban: BanNotice | null; force?: boolean }>).detail;
      if (!detail) return;
      setBan(detail.ban ?? null);
      if (detail.force) setDismissedKey("");
    };
    document.addEventListener("visibilitychange", onVisible);
    window.addEventListener("luffillion:session-changed", onSession);
    window.addEventListener("storage", onStorage);
    window.addEventListener("luffillion:ban-notice", onBanNotice);
    return () => {
      window.clearTimeout(initial);
      window.clearInterval(id);
      document.removeEventListener("visibilitychange", onVisible);
      window.removeEventListener("luffillion:session-changed", onSession);
      window.removeEventListener("storage", onStorage);
      window.removeEventListener("luffillion:ban-notice", onBanNotice);
    };
  }, [pathname, ping]);

  if (!ban) return null;
  const currentKey = `${ban.username}:${ban.message}:${pathname === "/ranked" ? "ranked" : "site"}`;
  if (dismissedKey === currentKey) return null;

  return (
    <div
      role="alertdialog"
      aria-modal="true"
      aria-labelledby="ranked-ban-modal-title"
      aria-describedby="ranked-ban-modal-desc"
      className="fixed inset-0 z-[9999] grid place-items-center bg-black/85 px-4 py-6 backdrop-blur-sm"
    >
      <div className="w-full max-w-lg border-2 border-rose-400/90 bg-gradient-to-b from-[#220710] via-[#130812] to-[#090c18] p-5 text-center shadow-[0_0_50px_rgba(244,63,94,0.45)]">
        <p className="inline-block border border-rose-400/60 bg-rose-950/80 px-3 py-1 font-pixel-display text-xs tracking-widest text-rose-200">
          ✦ MARINE HQ · IMPEL DOWN LEVEL 6 ✦
        </p>

        <h2
          id="ranked-ban-modal-title"
          className="mt-3 font-pixel-display text-2xl tracking-wide text-white sm:text-3xl"
        >
          YOU&apos;RE BANNED FROM RANKED
        </h2>

        <p className="mt-1 font-pixel-display text-sm tracking-wider text-amber-300">
          CAPTAIN {ban.username.toUpperCase()}
        </p>

        <div
          id="ranked-ban-modal-desc"
          className="mt-4 border border-amber-300/60 bg-[#0b0f1e]/95 px-4 py-4 shadow-inner"
        >
          <p className="text-balance font-pixel-display text-xl leading-snug text-amber-200 sm:text-2xl">
            &ldquo;{ban.message}&rdquo;
          </p>
        </div>

        <p className="mt-3 text-base leading-snug text-slate-300">
          Your account has been permanently banned from Ranked matchmaking, leaderboards, and tournaments, and your Ranked RP &amp; bounty have been wiped.
        </p>

        <button
          type="button"
          onClick={() => setDismissedKey(currentKey)}
          aria-label="Close ban notice"
          className="mt-5 w-full border border-rose-300/80 bg-rose-700/90 py-2.5 font-pixel-display text-base tracking-wider text-white transition hover:bg-rose-600"
        >
          GOT IT
        </button>
      </div>
    </div>
  );
}
