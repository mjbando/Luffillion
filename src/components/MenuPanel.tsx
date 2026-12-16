"use client";

import { useEffect, useRef, useState, type ReactNode, type KeyboardEvent, type MouseEvent } from "react";
import { Archive, Info, ScrollText, X, Trophy } from "lucide-react";
import PixelEmblem from "./pixel-emblems";
import { POLICY_LINKS } from "./policy-links";
import { TermsContent, PrivacyContent, RefundsContent, SupportContent } from "./PolicyContents";
import "./policy-page.css";
import type { Captain } from "@/lib/voyage";
import { playClick } from "@/lib/sound";
import { UPDATE_LIVE } from "@/lib/release";

export type MenuTab = "log" | "achievements" | "archive" | "bounties" | "about";
/**
 * The daily voyage keeps a single hamburger menu. Once the treasure update is live the Shop,
 * Ranked Achievements and Characters live in the Ranked menu instead.
 */
const options: readonly { id: MenuTab; title: string; shortTitle: string }[] = [
  { id: "log", title: "Run Log", shortTitle: "Run Log" },
  { id: "achievements", title: "Achievements", shortTitle: "Awards" },
  { id: "archive", title: "Archive", shortTitle: "Archive" },
  { id: "bounties", title: UPDATE_LIVE ? "Top 50 Scores" : "Bounties", shortTitle: UPDATE_LIVE ? "Top 50" : "Bounties" },
  { id: "about", title: "About", shortTitle: "About" },
];

export default function MenuPanel({ tab, captain, onSwitch, onClose, children }: {
  tab: MenuTab;
  captain: Captain | null;
  onSwitch: (tab: MenuTab) => void;
  onClose: () => void;
  children: ReactNode;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const [policy, setPolicy] = useState<(typeof POLICY_LINKS)[number]["href"] | null>(null);
  const policyTitle = POLICY_LINKS.find(link => link.href === policy)?.label;
  function openPolicy(path: (typeof POLICY_LINKS)[number]["href"]) {
    playClick(); setPolicy(path);
    requestAnimationFrame(() => {
      if (panelRef.current) panelRef.current.scrollTop = 0;
      panelRef.current?.querySelector<HTMLButtonElement>('[data-policy-back]')?.focus({preventScroll:true});
    });
  }
  function returnToAbout() {
    const previous = policy; playClick(); setPolicy(null);
    requestAnimationFrame(() => panelRef.current?.querySelector<HTMLButtonElement>(`[data-policy-link="${previous}"]`)?.focus());
  }
  function followPolicyLink(e: MouseEvent<HTMLElement>) {
    if (e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    const target = e.target instanceof Element ? e.target.closest('a') : null;
    const match = POLICY_LINKS.find(link => target?.getAttribute('href') === link.href);
    if (match) { e.preventDefault(); openPolicy(match.href); }
  }
  const closeRef = useRef(onClose);
  useEffect(() => { closeRef.current = onClose; }, [onClose]);
  // The game clock updates ten times a second. Never steal focus on those renders.
  useEffect(() => {
    const previous = document.activeElement;
    ref.current?.querySelector<HTMLButtonElement>('[role="tab"][aria-selected="true"], [data-panel-close]')?.focus();
    const close = (e: globalThis.KeyboardEvent) => {
      if (e.key === "Escape") { playClick(); closeRef.current(); }
    };
    window.addEventListener("keydown", close);
    return () => {
      window.removeEventListener("keydown", close);
      if (previous instanceof HTMLElement && previous.isConnected) previous.focus();
    };
  }, []);
  function navigate(e: KeyboardEvent<HTMLButtonElement>, index: number) {
    const next = e.key === "ArrowRight" ? (index + 1) % options.length : e.key === "ArrowLeft" ? (index + options.length - 1) % options.length : e.key === "Home" ? 0 : e.key === "End" ? options.length - 1 : -1;
    if (next < 0) return;
    e.preventDefault();
    ref.current?.querySelectorAll<HTMLButtonElement>('[role="tab"]')[next]?.focus();
  }
  return <>
    <div
      aria-hidden="true"
      onClick={() => { playClick(); onClose(); }}
      className="fixed inset-0 z-[52] bg-[#05070f]/65 md:hidden"
    />
    <div ref={ref} id="game-menu" role="dialog" aria-label="Game menu" className="voyage-menu px-box px-scan">
      <div className="flex shrink-0 items-stretch border-b border-white/10">
        <div role="tablist" aria-label="Game menu sections" className="grid min-w-0 flex-1 grid-cols-5">
          {options.map((item, index) => <button key={item.id} type="button" id={`menu-tab-${item.id}`} role="tab"
            aria-selected={tab === item.id} aria-controls={`menu-panel-${item.id}`} onKeyDown={e => navigate(e, index)}
            onClick={() => { playClick(); setPolicy(null); onSwitch(item.id); }}
            className={`flex h-13 sm:h-14 flex-col items-center justify-center gap-0.5 px-1 border-b-2 text-[10px] leading-none sm:text-sm transition-colors ${tab === item.id ? "border-amber-300 bg-[#21314a] text-amber-200" : "border-transparent text-slate-300 hover:bg-white/5 hover:text-white"}`}>
            {item.id === "achievements" ? <PixelEmblem kind="seal" size={18} /> : item.id === "archive" ? <Archive size={16} aria-hidden="true"/> : item.id === "bounties" ? <Trophy size={16} aria-hidden="true"/> : item.id === "about" ? <Info size={16} aria-hidden="true"/> : <ScrollText size={16} aria-hidden="true"/>}
            <span className="sm:hidden">{item.shortTitle}</span>
            <span className="hidden sm:inline">{item.title}</span>
          </button>)}
        </div>
        <button type="button" aria-label="Close menu" onClick={() => { playClick(); onClose(); }} className="w-9 shrink-0 border-l border-white/10 text-slate-300 hover:bg-white/5 hover:text-white"><X size={16} className="mx-auto"/></button>
      </div>
      <div ref={panelRef} role="tabpanel" id={`menu-panel-${tab}`} aria-labelledby={`menu-tab-${tab}`} className="min-h-0 flex-1 overflow-y-auto overscroll-contain">
        {tab === "about" && policy ? (
          <section className="inline-policy" aria-labelledby="inline-policy-title" onClick={followPolicyLink}>
            <button type="button" data-policy-back onClick={returnToAbout} className="inline-policy-back">← Back to About</button>
            <h2 id="inline-policy-title">{policyTitle}</h2>
            <div className="policy-copy inline-policy-copy">
              {policy === "/terms" ? <TermsContent/> : policy === "/privacy" ? <PrivacyContent/> : policy === "/refunds" ? <RefundsContent/> : <SupportContent/>}
            </div>
            <button type="button" onClick={returnToAbout} className="inline-policy-back inline-policy-bottom">← Back to About</button>
          </section>
        ) : tab === "about" ? (
          <section className="px-5 py-6 sm:px-7">
            <h2 className="font-pixel-display text-2xl text-amber-200">A message from the creator</h2>
            <p className="mt-3 max-w-prose text-lg leading-relaxed text-slate-200">
              I&apos;m a college student who discovered a passion for making games. I spend much of my day keeping Luffillion running smoothly and making it better for everyone who plays.
            </p>
            <p className="mt-3 max-w-prose text-lg leading-relaxed text-slate-200">
              If you&apos;d like to support the game, you can donate using the red heart button. Even the smallest donation helps keep the website alive, motivates me to keep creating, and reminds me that the effort is worthwhile. Thank you for playing!
            </p>
            <h3 className="mt-7 font-pixel-display text-xl text-amber-200">About Luffillion</h3>
            <p className="mt-3 max-w-prose text-lg leading-relaxed text-slate-200">
              One Piece is a registered trademark of Eiichiro Oda/Shueisha, Fuji Television, Toei Animation, who do not endorse nor sponsor this project.
            </p>
            <nav aria-label="Policies and support" className="mt-6 grid gap-2 border-t border-white/10 pt-4">
              {POLICY_LINKS.map(link=><button key={link.href} type="button" data-policy-link={link.href} onClick={() => openPolicy(link.href)} className="w-fit text-left text-lg text-cyan-200 underline underline-offset-4 hover:text-amber-200">{link.label}</button>)}
            </nav>
          </section>
        ) : children}
      </div>
      <div className="shrink-0 border-t border-white/10 px-4 py-1.5 text-sm text-slate-400">{captain ? `Captain ${captain.username} · saved across devices` : "Guest voyage · saved on this device"}</div>
    </div>
  </>;
}
