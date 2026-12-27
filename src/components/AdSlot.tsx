"use client";

import { useEffect, useRef } from "react";
import { eligible, reserve, type Placement } from "./ad-frequency";

const client = "ca-pub-3460671766515899";
let script: Promise<void> | undefined;

declare global {
  interface Window { adsbygoogle?: unknown[] }
}

function loadGoogle() {
  return script ??= new Promise<void>((resolve, reject) => {
    const tag = document.createElement("script");
    tag.async = true;
    tag.crossOrigin = "anonymous";
    tag.src = "https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=" + client;
    tag.onload = () => resolve();
    tag.onerror = () => reject(new Error("Ads unavailable"));
    document.head.appendChild(tag);
  });
}

type Props = { mode: Placement; eventId: string; delay?: number };
export default function AdSlot(props: Props) {
  if (process.env.NEXT_PUBLIC_ADS_DISABLED === "1") return null;
  return <PlacementSlot key={props.mode + ":" + props.eventId} {...props} />;
}

function PlacementSlot({ mode, eventId, delay = 1800 }: Props) {
  const host = useRef<HTMLDivElement>(null);
  const decision = useRef<boolean | undefined>(undefined);
  useEffect(() => {
    const root = host.current;
    if (!root || !["luffillion.com", "www.luffillion.com"].includes(location.hostname)) return;
    try {
      decision.current ??= eligible(mode, eventId, sessionStorage, localStorage, Date.now());
    } catch { return; }
    if (!decision.current) return;
    let cancelled = false;
    let timer = 0;
    const safe = () => !cancelled && root.isConnected && !document.hidden &&
      root.clientWidth >= 300 && !document.querySelector(".ld,.rk-film,.rk-rankup-backdrop,[aria-modal=true]");
    function request() {
      if (!root || !safe() || root.childElementCount || document.querySelector("ins.adsbygoogle")) return;
      if (!reserve(mode, eventId, localStorage, Date.now())) return;
      const ad = document.createElement("ins");
      ad.className = "adsbygoogle";
      ad.dataset.adClient = client;
      ad.dataset.adSlot = mode === "daily" ? "9374536832" : "2467841964";
      // A bounded responsive strip, never a full-width mobile breakout.
      Object.assign(ad.style, { display: "block", width: "100%", height: root.clientWidth >= 728 ? "90px" : "50px" });
      const label = document.createElement("div");
      label.className = "ad-slot-label";
      label.textContent = "ADVERTISEMENT";
      root.append(label, ad);
      try { (window.adsbygoogle ??= []).push({}); }
      catch { root.replaceChildren(); }
    }
    let checks = 0;
    async function show() {
      if (cancelled) return;
      if (!safe()) {
        if (++checks < 60) timer = window.setTimeout(show, 500);
        return;
      }
      try {
        await loadGoogle();
        if (navigator.locks) await navigator.locks.request("luffillion-ads", request);
        else request();
      } catch { /* A blocked ad never affects navigation or game state. */ }
    }
    timer = window.setTimeout(show, delay);
    return () => { cancelled = true; window.clearTimeout(timer); root.replaceChildren(); };
  }, [mode, eventId, delay]);
  return <div ref={host} className="ad-slot" aria-label="Advertisement" />;
}
