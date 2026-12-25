"use client";

import { useCallback, useEffect, useRef, useState, type KeyboardEvent } from "react";
import { X } from "lucide-react";
import AchievementsPanel, { type AchievementCollection } from "../AchievementsPanel";
import BannedPlayersPanel from "./BannedPlayersPanel";
import BerryMark from "../BerryMark";
import CharacterPortrait from "../CharacterPortrait";
import LockerFxPanel from "./LockerFxPanel";
import MilestonesPanel from "../MilestonesPanel";
import PixelChest from "../PixelChest";
import PixelEmblem from "../pixel-emblems";
import TreasureShop from "../TreasureShop";
import { DEFAULT_CHARACTER, type CharacterId } from "@/data/playable-characters";
import type { Captain } from "@/lib/voyage";
import { voyageRequest } from "@/lib/voyage-client";
import { playClick } from "@/lib/sound";

export type RankedMenuTab = "milestones" | "shop" | "achievements" | "characters" | "locker" | "bans";
const TABS: readonly { id: RankedMenuTab; label: string; title: string }[] = [
  { id: "milestones", label: "MILESTONES", title: "Bounty Milestones" },
  { id: "shop", label: "SHOP", title: "Treasure Shop" },
  { id: "achievements", label: "ACHIEVEMENTS", title: "Ranked Achievements" },
  { id: "characters", label: "CHARACTERS", title: "Characters" },
  { id: "locker", label: "BOOSTS & FX", title: "Boosts & FX" },
  { id: "bans", label: "BANNED", title: "Impel Down · Level 6" },
];

function LockerIcon() {
  return (
    <svg width={24} height={24} viewBox="0 0 24 24" shapeRendering="crispEdges" aria-hidden="true">
      <path fill="#78350f" d="M3 16h9v3H3zM4 19h3v2H4zM9 19h3v2H9z" />
      <path fill="#fbbf24" d="M5 19h1v1H5zM10 19h1v1h-1zM2 10h2v2H2z" />
      <path fill="#38bdf8" d="M4 12h5v4H4zM8 10h5v4H8zM12 8h5v4h-5z" />
      <path fill="#f97316" d="M17 6h3v5h-3zM19 4h3v3h-3z" />
      <path fill="#fef08a" d="M17 8h2v2h-2zM20 5h2v2h-2z" />
    </svg>
  );
}

function BanHammerIcon() {
  return (
    <svg width={24} height={24} viewBox="0 0 24 24" shapeRendering="crispEdges" aria-hidden="true">
      {/* Dark outline */}
      <path fill="#0b1020" d="M9 2h8v2h2v5h-2v2h-3v2h2v2h2v2h2v4h-4v-2h-2v-2h-2v-2h-2v-2H8V9H6V4h3z" />
      {/* Diagonal oak gavel handle */}
      <path fill="#92400e" d="M12 11h2v2h2v2h2v2h2v2h-2v-2h-2v-2h-2v-2h-2z" />
      <path fill="#d97706" d="M13 11h1v1h2v2h2v2h1v1h-1v-1h-2v-2h-2v-2h-1z" />
      <path fill="#fbbf24" d="M19 18h2v2h-2z" />
      {/* Crimson & gold Ban Hammer head */}
      <path fill="#be123c" d="M8 4h10v6H8z" />
      <path fill="#f43f5e" d="M9 4h8v3H9z" />
      <path fill="#fda4af" d="M10 4h5v1h-5z" />
      {/* Gold end-caps on the hammer faces */}
      <path fill="#fbbf24" d="M7 4h2v6H7zM17 4h2v6h-2z" />
      <path fill="#fef08a" d="M7 4h2v2H7zM17 4h2v2h-2z" />
      {/* Impact anvil base & crimson-gold sparks */}
      <path fill="#334155" d="M2 19h9v3H2z" />
      <path fill="#94a3b8" d="M3 19h7v1H3z" />
      <path fill="#f43f5e" d="M3 14h2v2H3zM6 12h1v2H6z" />
      <path fill="#fde047" d="M4 16h2v1H4zM2 12h1v1H2z" />
    </svg>
  );
}

function TabIcon({ id, characterId }: { id: RankedMenuTab; characterId: CharacterId }) {
  if (id === "milestones") return <BerryMark size={22} />;
  if (id === "shop") return <PixelChest chest="legendary" size={26} />;
  if (id === "achievements") return <PixelEmblem kind="seal" size={24} />;
  if (id === "locker") return <LockerIcon />;
  if (id === "bans") return <BanHammerIcon />;
  return <CharacterPortrait characterId={characterId} size={30} />;
}

/** The Ranked menu: Milestones, Shop, Ranked Achievements, Characters, and Boosts & FX. */
export default function RankedMenu({ captain, onSignIn, onChanged }: {
  captain: Captain | null;
  onSignIn: () => void;
  /** Something in the lobby may have changed (equipped character, berries). */
  onChanged?: () => void;
}) {
  const [open, setOpen] = useState<RankedMenuTab | null>(null);
  const [loaded, setInfo] = useState<{ captainId: string; data: AchievementCollection } | null>(null);
  const inFlight = useRef<{ captainId: string; revision: number; controller: AbortController; promise: Promise<AchievementCollection> } | null>(null);
  const [equipped, setEquipped] = useState<CharacterId>(DEFAULT_CHARACTER);
  const [revision, setRevision] = useState(0);
  const dialog = useRef<HTMLDivElement>(null);
  const trigger = useRef<HTMLElement | null>(null);
  const captainId = captain?.id;

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    if (params.get("shop") !== "1") return;
    const frame = window.requestAnimationFrame(() => {
      setOpen("shop");
      params.delete("shop");
      const qs = params.toString();
      window.history.replaceState(null, "", `${window.location.pathname}${qs ? `?${qs}` : ""}${window.location.hash}`);
    });
    return () => window.cancelAnimationFrame(frame);
  }, []);

  // Share only an in-flight request between badge preloading and an opened panel.
  // Completed data is displayed immediately, then refreshed on opening/closing.
  const loadReport = useCallback((): Promise<AchievementCollection> => {
    if (!captainId) return Promise.reject(new Error("Sign in to see achievements."));
    const existing = inFlight.current;
    if (existing && existing.captainId === captainId && existing.revision === revision) return existing.promise;
    const controller = new AbortController();
    const promise = voyageRequest<AchievementCollection>("/api/account/achievements", "GET", undefined, controller.signal);
    inFlight.current = { captainId, revision, controller, promise };
    void promise.then(() => {
      if (inFlight.current?.promise === promise) inFlight.current = null;
    }, () => {
      if (inFlight.current?.promise === promise) inFlight.current = null;
    });
    return promise;
  }, [captainId, revision]);

  useEffect(() => {
    if (!captainId) return;
    let live = true;
    loadReport().then(d => {
      if (live) { setInfo({ captainId, data: d }); if (d.equippedCharacter) setEquipped(d.equippedCharacter); }
    }).catch(() => undefined);
    return () => {
      live = false;
      const pending = inFlight.current;
      if (pending?.captainId === captainId && pending.revision === revision) {
        pending.controller.abort();
        inFlight.current = null;
      }
    };
  }, [captainId, revision, loadReport]);

  useEffect(() => {
    if (!captainId) return;
    const bump = () => setRevision(n => n + 1);
    window.addEventListener("luffillion:pass-updated", bump);
    return () => window.removeEventListener("luffillion:pass-updated", bump);
  }, [captainId]);

  const close = useCallback(() => {
    setOpen(null);
    setRevision(n => n + 1);
    onChanged?.();
    trigger.current?.focus();
  }, [onChanged]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: globalThis.KeyboardEvent) => { if (e.key === "Escape") { playClick(); close(); } };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, close]);
  const isOpen = open !== null;
  // Focus the selected tab when the dialog first opens.
  useEffect(() => {
    if (isOpen) dialog.current?.querySelector<HTMLButtonElement>('[role="tab"][aria-selected="true"]')?.focus();
  }, [isOpen]);

  const info = captainId && loaded?.captainId === captainId ? loaded.data : null;
  const badge: Record<RankedMenuTab, number> = {
    milestones: info?.milestones?.milestones.filter(m => m.reached && !m.claimed).length ?? 0,
    shop: info?.unopenedChests?.length ?? 0,
    achievements: (info?.rankedBerryAchievements?.filter(a => a.unlocked && !a.claimed).length ?? 0) + (info?.unopenedChests?.length ?? 0),
    characters: 0,
    locker: 0,
    bans: 0,
  };

  function show(id: RankedMenuTab, from?: HTMLElement) {
    playClick();
    if (from) trigger.current = from;
    setOpen(id);
  }
  function navigate(e: KeyboardEvent<HTMLButtonElement>, index: number) {
    const n = TABS.length;
    const next = e.key === "ArrowRight" ? (index + 1) % n : e.key === "ArrowLeft" ? (index + n - 1) % n : -1;
    if (next < 0) return;
    e.preventDefault();
    show(TABS[next].id);
    dialog.current?.querySelectorAll<HTMLButtonElement>('[role="tab"]')[next]?.focus();
  }
  const handleEquip = useCallback((id: CharacterId) => setEquipped(id), []);
  const noop = useCallback(() => undefined, []);
  const signIn = () => { setOpen(null); onSignIn(); };
  const current = TABS.find(t => t.id === open);

  return <>
    <nav className="rk-menu" aria-label="Ranked menu">
      {TABS.map(t => <button key={t.id} type="button" data-ranked-menu={t.id} onClick={e => show(t.id, e.currentTarget)}
        aria-haspopup="dialog" aria-expanded={open === t.id} className="rk-menu-btn px-btn">
        <span className="ab-tile" style={{ backgroundImage: `var(--a-m_${t.id})` }} aria-hidden="true">{t.id === "characters" && <CharacterPortrait characterId={equipped} size={104} />}</span>
        <span className="rk-menu-icon"><TabIcon id={t.id} characterId={equipped} /></span>
        <span className="rk-menu-label">{t.label}</span>
        {badge[t.id] > 0 && <span className="rk-menu-badge" aria-label={`${badge[t.id]} waiting`}>{badge[t.id]}</span>}
      </button>)}
    </nav>

    {open && current && <div className="rk-menu-backdrop" onClick={e => { if (e.target === e.currentTarget) { playClick(); close(); } }}>
      <div ref={dialog} role="dialog" aria-modal="true" aria-label={current.title} className={`rk-menu-dialog px-box px-scan${open === "bans" ? " is-bans" : ""}`}>
        <div className="flex shrink-0 items-stretch border-b border-white/10">
          <div role="tablist" aria-label="Ranked menu sections" className="grid min-w-0 flex-1 grid-cols-6">
            {TABS.map((t, i) => <button key={t.id} type="button" role="tab" aria-selected={open === t.id} onKeyDown={e => navigate(e, i)}
              tabIndex={open === t.id ? 0 : -1} onClick={() => show(t.id)}
              className={`relative flex h-14 flex-col items-center justify-center gap-0.5 border-b-2 px-0.5 text-[9px] leading-none tracking-wide sm:text-[11px] ${open === t.id ? "border-amber-300 bg-[#21314a] text-amber-200" : "border-transparent text-slate-300 hover:bg-white/5 hover:text-white"}`}>
              <span className="grid h-7 place-items-center"><TabIcon id={t.id} characterId={equipped} /></span>
              <span className="max-w-full truncate">{t.label}</span>
              {badge[t.id] > 0 && <span className="rk-menu-dot" aria-hidden="true" />}
            </button>)}
          </div>
          <button type="button" aria-label="Close ranked menu" onClick={() => { playClick(); close(); }} className="w-10 shrink-0 border-l border-white/10 text-slate-300 hover:bg-white/5 hover:text-white"><X size={16} className="mx-auto" /></button>
        </div>
        <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain">
          {open === "milestones" && <MilestonesPanel captain={captain} onSignIn={signIn} initialReport={info} loadReport={loadReport} />}
          {open === "shop" && <TreasureShop key={captain?.id ?? "guest"} captain={captain} onSignIn={signIn} />}
          {open === "locker" && <LockerFxPanel key={captain?.id ?? "guest"} captain={captain} onSignIn={signIn} onChanged={onChanged} />}
          {open === "bans" && <BannedPlayersPanel />}
          {(open === "achievements" || open === "characters") && (captain
            ? <AchievementsPanel key={`${captain.id}:${open}`} mode={open === "achievements" ? "ranked" : "characters"} captain={captain}
                refreshKey={String(revision)} onUnlock={noop} equippedCharacter={equipped} onEquip={handleEquip}
                initialReport={info} loadReport={loadReport} />
            : <div className="m-4 border border-amber-300/30 bg-amber-300/[.07] p-4 text-center">
                <p className="text-base text-slate-200">Sign in to see your {open === "achievements" ? "ranked achievements" : "characters"}.</p>
                <button type="button" onClick={() => { playClick(); signIn(); }} className="px-btn mt-3 h-9 bg-amber-400 px-5 text-base text-amber-950 hover:bg-amber-300">SIGN IN / CREATE ACCOUNT ▸</button>
              </div>)}
        </div>
        <div className="shrink-0 border-t border-white/10 px-4 py-1.5 text-sm text-slate-400">{captain ? `Captain ${captain.username} · cosmetics, berries, and characters sync automatically` : "Sign in to earn berries"}</div>
      </div>
    </div>}
  </>;
}
