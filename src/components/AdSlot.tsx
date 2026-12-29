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
    tag.onerror = () => {
      tag.remove();
      script = undefined;
      reject(new Error("Ads unavailable"));
    };
    document.head.appendChild(tag);
  });
}

const desktop = "(min-width: 1440px) and (min-height: 720px) and (hover: hover) and (pointer: fine)";

// Keep the rail clear of the actual content and controls. The expected height
// includes the label even before the creative is loaded.
function clearOf(rect: DOMRect, targets: Iterable<Element>, offset = { left: 0, top: 0 }) {
  return [...targets].every(node => {
    const box = node.getBoundingClientRect();
    return !box.width || !box.height || box.right + offset.left + 150 <= rect.left ||
      box.left + offset.left >= rect.right + 150 ||
      box.bottom + offset.top + 150 <= rect.top || box.top + offset.top >= rect.top + 172 + 150;
  });
}

// Check the frame again after loading Google, since a retry may have begun.
function roomForAd(root: HTMLElement, mode: Placement, wide: boolean) {
  const rect = root.getBoundingClientRect();
  if (rect.width !== (wide ? 180 : 300) || rect.left < 0 || rect.right > document.documentElement.clientWidth) return false;
  if (mode === "home") {
    const game = root.parentElement;
    if (!wide || !game?.querySelector("#voyage-card-shake")) return false;
    return clearOf(rect, game.querySelectorAll(
      "#voyage-card-shake, .voyage-desktop-hud, .voyage-answer-dock > *, .voyage-desktop-control, .rail-square, .bp-xp-toast, [role=dialog]"
    ));
  }
  if (mode === "daily" && wide) {
    const card = root.parentElement?.querySelector(".xm-card");
    return !!card && clearOf(rect, [card]);
  }
  // On the result it sits in the column, under the buttons, with nothing around it to cover.
  if (mode === "ranked" && root.closest(".rz-log")) return true;
  if (mode === "ranked" && wide) {
    const arena = root.parentElement?.parentElement?.querySelector(".rk-arena");
    return !!arena && clearOf(rect, [arena]);
  }
  if (mode !== "raid" && mode !== "adventure") return true;
  const frame = root.parentElement?.querySelector("iframe");
  const doc = frame?.contentDocument;
  if (!doc || !frame) return false;
  const result = doc.querySelector(mode === "raid"
    ? ".ir:not(.is-cine):is([data-stage=won],[data-stage=lost]) .ir-end"
    : ".qs:is([data-scene=won],[data-scene=lost]) .qs-end");
  if (!result || doc.querySelector('[aria-modal="true"]')) return false;
  if (!wide) return true; // Separate row below the frame.
  const offset = frame.getBoundingClientRect();
  const targets = [...result.children, ...doc.querySelectorAll('button, input, a, [role="button"]')];
  return clearOf(rect, targets, offset);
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
    const screen = window.matchMedia(desktop);
    const initial = screen.matches;
    const wide = initial && navigator.maxTouchPoints === 0;
    if (!wide && (mode === "home" || mode === "tournament")) return;
    try {
      decision.current ??= mode === "home" || eligible(mode, eventId, sessionStorage, localStorage, Date.now());
    } catch { return; }
    if (!decision.current) return;
    root.classList.toggle("ad-compact", !wide);
    let cancelled = false;
    let timer = 0;
    let monitor = 0;
    let statusObserver: MutationObserver | undefined;
    const safe = () => !cancelled && root.isConnected && !document.hidden &&
      screen.matches === initial && roomForAd(root, mode, wide) && !document.querySelector(".ld,.rk-film,.ru,[aria-modal=true]");
    function request() {
      if (!root || !safe() || root.childElementCount || document.querySelector("ins.adsbygoogle")) return;
      // Only count a landing once the script is ready and the landing is still visible.
      if (mode === "home" && !eligible(mode, eventId, sessionStorage, localStorage, Date.now())) return;
      if (!reserve(mode, eventId, localStorage, Date.now())) return;
      const ad = document.createElement("ins");
      ad.className = "adsbygoogle";
      ad.dataset.adClient = client;
      ad.dataset.adSlot = mode === "daily" ? "9374536832" : "2467841964";
      // Fixed dimensions prevent Google's full-width expansion into the game.
      Object.assign(ad.style, { display: "inline-block", width: wide ? "180px" : "300px", height: wide ? "150px" : "50px", verticalAlign: "top" });
      const label = document.createElement("div");
      label.className = "ad-slot-label";
      label.textContent = "ADVERTISEMENT";
      root.append(label, ad);
      try { (window.adsbygoogle ??= []).push({}); }
      catch { root.replaceChildren(); return; }
      // Never request another impression when an ad is removed or unfilled.
      statusObserver = new MutationObserver(() => {
        if (ad.dataset.adStatus === "unfilled") stop();
      });
      statusObserver.observe(ad, { attributes: true, attributeFilter: ["data-ad-status"] });
      // Recheck the changing gameplay layout without touching the gameplay state.
      if (wide || mode === "raid" || mode === "adventure") {
        monitor = window.setInterval(() => {
          if (!safe()) stop();
        }, 250);
      }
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
    timer = window.setTimeout(show, mode === "home" ? 0 : delay);
    const stop = () => {
      cancelled = true;
      window.clearTimeout(timer);
      window.clearInterval(monitor);
      statusObserver?.disconnect();
      root.replaceChildren();
    };
    screen.addEventListener("change", stop);
    return () => { screen.removeEventListener("change", stop); stop(); };
  }, [mode, eventId, delay]);
  return <div ref={host} className={`ad-slot ad-${mode}`} aria-label="Advertisement" />;
}
