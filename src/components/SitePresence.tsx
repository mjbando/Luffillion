"use client";

import { useEffect } from "react";
import { usePathname } from "next/navigation";
import { RANKED_MAINTENANCE, UPDATE_LIVE } from "@/lib/release";

/** Pings /api/presence gently only while viewing Ranked, so idle homepage tabs never keep Postgres awake. */
export default function SitePresence() {
  const pathname = usePathname();
  const onRanked = Boolean(pathname?.startsWith("/ranked"));
  useEffect(() => {
    if (!UPDATE_LIVE || RANKED_MAINTENANCE || !onRanked) return;
    const ping = () => {
      if (document.visibilityState !== "visible") return;
      void fetch("/api/presence", { method: "POST", headers: { "Content-Type": "application/json" }, body: "{}", credentials: "same-origin", keepalive: true }).catch(() => {});
    };
    ping();
    const id = window.setInterval(ping, 120_000);
    document.addEventListener("visibilitychange", ping);
    return () => { window.clearInterval(id); document.removeEventListener("visibilitychange", ping); };
  }, [onRanked]);
  return null;
}
