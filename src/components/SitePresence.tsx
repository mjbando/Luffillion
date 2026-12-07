"use client";

import { useEffect } from "react";
import { usePathname } from "next/navigation";
import { UPDATE_LIVE } from "@/lib/release";

/** Pings /api/presence across all active pages while visible so online counts reflect real site-wide visitors. */
export default function SitePresence() {
  const pathname = usePathname();
  useEffect(() => {
    if (!UPDATE_LIVE || pathname === "/preview-colosseum") return;
    const ping = () => {
      if (document.visibilityState !== "visible") return;
      void fetch("/api/presence", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: "{}",
        credentials: "same-origin",
        keepalive: true,
      }).catch(() => {});
    };
    ping();
    const id = window.setInterval(ping, 90_000);
    document.addEventListener("visibilitychange", ping);
    return () => {
      window.clearInterval(id);
      document.removeEventListener("visibilitychange", ping);
    };
  }, [pathname]);
  return null;
}
