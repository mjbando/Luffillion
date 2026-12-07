"use client";

import Link from "next/link";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { Anchor, Crown, Lightbulb, Zap } from "lucide-react";
import { sagaAt } from "@/data/arcs";
import { DAILY_QUESTION_COUNT, TIER_CONFIG } from "@/data/tiers";
import { COINS_PER_DAILY_VOYAGE } from "@/lib/coins";
import { playClick } from "@/lib/sound";
import { ACCOUNT_MAINTENANCE, OVERFLOW_MAINTENANCE_MESSAGE, UPDATE_LIVE } from "@/lib/release";
import AdventureLog from "./adventure/AdventureLog";
import BerryMark from "./BerryMark";
import PixelChest from "./PixelChest";
import type { BattlePassStateResponse } from "@/data/battle-pass";
import type { Captain, Progress, VoyageHistory } from "@/lib/voyage";
import { checkpointBody, voyageRequest } from "@/lib/voyage-client";

type Mode = "login" | "register";
interface Props {
  captain: Captain | null;
  progress?: Progress;
  clockRunning: boolean;
  historyRevision: string;
  saveMessage: string;
  initialMode?: Mode;
  claimRewardPrompt?: boolean;
  onSessionChange: (captain: Captain | null, linkedGuest: boolean) => Promise<void>;
  onClose: () => void;
}
const field = "mt-1 h-11 w-full border border-[#344665] bg-[#091326] px-3 font-sans text-sm text-slate-100 outline-none focus:border-cyan-300 focus:ring-1 focus:ring-cyan-300";
const dateLabel = (day: string) => new Date(`${day}T12:00:00Z`).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric", timeZone: "UTC" });

export function LogIcon() {
  return <svg aria-hidden="true" viewBox="0 0 16 16" width="16" height="16" fill="none" shapeRendering="crispEdges">
    <path d="M3 2h10v12H3z" stroke="currentColor" strokeWidth="1.5"/><path d="M5 2v12M7 5h4M7 8h4" stroke="currentColor"/>
  </svg>;
}

export default function CaptainLog({
  captain,
  progress,
  clockRunning,
  historyRevision,
  saveMessage,
  initialMode = "login",
  claimRewardPrompt = false,
  onSessionChange,
  onClose,
}: Props) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [mode, setMode] = useState<Mode>(initialMode);
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [confirmation, setConfirmation] = useState("");
  const [includeGuest, setIncludeGuest] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [justRegistered, setJustRegistered] = useState(false);
  const [loadedHistory, setLoadedHistory] = useState<{ key: string; data: VoyageHistory | null; error: string } | null>(null);
  const [olderBusy, setOlderBusy] = useState(false);
  const [retry, setRetry] = useState(0);
  /** Season 1 Battle Pass: level badge in the log. */
  const [passState, setPassState] = useState<BattlePassStateResponse | null>(null);
  const captainId = captain?.id;
  const fetchKey = captainId ? `${captainId}:${historyRevision}:${retry}` : "";
  const history = loadedHistory?.key === fetchKey ? loadedHistory.data : null;
  const historyError = loadedHistory?.key === fetchKey ? loadedHistory.error : "";

  useEffect(() => {
    const el = dialog.current;
    el?.showModal();
    return () => el?.close();
  }, []);

  useEffect(() => {
    if (!captainId || !fetchKey) return;
    const ctrl = new AbortController();
    voyageRequest<VoyageHistory>("/api/account/history", "GET", undefined, ctrl.signal)
      .then(d => { if (!ctrl.signal.aborted) setLoadedHistory({ key: fetchKey, data: d, error: "" }); })
      .catch(e => { if (!ctrl.signal.aborted) setLoadedHistory({ key: fetchKey, data: null, error: e.message || "Couldn't load the voyage log." }); });
    return () => ctrl.abort();
  }, [captainId, fetchKey]);

  useEffect(() => {
    if (!captainId) { setPassState(null); return; }
    const ctrl = new AbortController();
    voyageRequest<BattlePassStateResponse>("/api/battle-pass", "GET", undefined, ctrl.signal)
      .then(d => { if (!ctrl.signal.aborted) setPassState(d); })
      .catch(() => { /* the badge stays hidden if the pass can't load */ });
    return () => ctrl.abort();
  }, [captainId]);

  function close() { if (!busy) { playClick(); onClose(); } }
  function choose(next: Mode) {
    playClick(); setMode(next); setError(""); setNotice(""); setPassword(""); setConfirmation("");
  }
  async function submit(e: FormEvent) {
    e.preventDefault();
    if (busy) return;
    playClick(); setError(""); setNotice("");
    if (mode === "register" && confirmation !== password) { setError("The passwords don't match."); return; }
    setBusy(true);
    try {
      const wasRegister = mode === "register";
      const d = await voyageRequest<{ captain: Captain; imported: number; linkedGuest: boolean }>("/api/account", "POST", {
        action: mode, username, password, includeGuest,
        ...(includeGuest && progress ? { progress: checkpointBody(progress) } : {}),
      });
      setPassword(""); setConfirmation("");
      if (wasRegister) setJustRegistered(true);
      await onSessionChange(d.captain, d.linkedGuest);
      window.dispatchEvent(new Event("luffillion:session-changed"));
      setNotice(`${wasRegister ? "Welcome aboard" : "Welcome back"}, ${d.captain.username}!${d.imported ? ` ${d.imported} guest voyage${d.imported === 1 ? "" : "s"} saved & berries credited.` : ""}`);
    } catch (e) { setError(e instanceof Error ? e.message : "Couldn't sign in. Please try again."); }
    finally { setBusy(false); }
  }
  async function logout() {
    if (busy) return;
    playClick(); setBusy(true); setError("");
    try {
      await voyageRequest("/api/account", "POST", { action: "logout", accountId: captain?.id, ...(progress ? { progress: checkpointBody(progress) } : {}) });
      await onSessionChange(null, false);
      window.dispatchEvent(new Event("luffillion:session-changed"));
      onClose();
    } catch (e) { setError(e instanceof Error ? e.message : "Couldn't sign out."); }
    finally { setBusy(false); }
  }
  async function older() {
    if (olderBusy || !history?.nextBefore || !fetchKey) return;
    playClick(); setOlderBusy(true);
    try {
      const d = await voyageRequest<VoyageHistory>(`/api/account/history?before=${encodeURIComponent(history.nextBefore)}`);
      setLoadedHistory(old => old && old.key === fetchKey && old.data
        ? { key: fetchKey, data: { ...d, voyages: [...old.data.voyages, ...d.voyages] }, error: "" }
        : { key: fetchKey, data: d, error: "" });
    } catch (e) {
      setLoadedHistory(old => ({ key: fetchKey, data: old?.key === fetchKey ? old.data : null, error: e instanceof Error ? e.message : "Couldn't load older voyages." }));
    }
    finally { setOlderBusy(false); }
  }

  return <dialog ref={dialog} aria-labelledby="captain-log-title" className="captain-dialog"
    onCancel={e => { e.preventDefault(); close(); }} onClick={e => { if (e.target === e.currentTarget) close(); }}>
    <div className="border border-[#374966] border-t-[3px] border-t-amber-300 bg-[#0d182b] text-slate-100">
      <header className="px-scan flex items-start justify-between gap-4 border-b border-white/10 px-5 py-4 sm:px-6">
        <div>
          <p className="flex items-center gap-2 text-sm tracking-[.24em] text-amber-300"><LogIcon /> GRAND LINE ARCHIVES</p>
          <h2 id="captain-log-title" className="mt-1 font-pixel-display text-3xl font-bold">Captain&apos;s Log</h2>
          <p className="text-base text-slate-400">
            {captain ? `Private log of ${captain.username}` : "One captain. Every voyage."}
            {captain && passState && (
              <span className="bp-level-badge ml-2 align-middle">
                <Anchor size={11} aria-hidden /> LEVEL <b className="bp-level-num">{passState.progress.captainLevel}</b>
                {passState.doubleXpTokens > 0 && (
                  <span className="inline-flex items-center gap-0.5" title={`${passState.doubleXpTokens} Double XP Token(s)`}>
                    <Zap size={10} aria-hidden />{passState.doubleXpTokens}
                  </span>
                )}
                <span className="inline-flex items-center gap-0.5" title={`${passState.hintTokens} Hint Token(s)`}>
                  <Lightbulb size={10} aria-hidden />{passState.hintTokens}
                </span>
              </span>
            )}
          </p>
        </div>
        <button type="button" disabled={busy} onClick={close} aria-label="Close Captain's Log" className="h-9 w-9 shrink-0 border border-slate-600 text-xl text-slate-300 hover:border-amber-200 hover:text-white">✕</button>
      </header>
      <div className="px-5 py-4 sm:px-6">
        {clockRunning && <p role="status" className="mb-3 text-base text-amber-200">Your question timer is still running.</p>}
        {notice && <p role="status" className="mb-3 border-l-2 border-cyan-300 bg-cyan-300/5 px-3 py-1 text-cyan-200">{notice}</p>}
        {error && <p role="alert" className="mb-3 border-l-2 border-rose-400 px-3 text-rose-200">{error}</p>}
        {ACCOUNT_MAINTENANCE ? (
          <div className="py-2 text-center">
            <p className="text-sm tracking-[.28em] text-amber-300">SERVER OVERFLOW</p>
            <h3 className="mt-1 font-pixel-display text-2xl font-bold text-white">Back Tomorrow at 12!</h3>
            <p className="mt-3 text-lg leading-snug text-slate-200">{OVERFLOW_MAINTENANCE_MESSAGE}</p>
            <p className="mt-3 border-y border-white/10 py-2.5 text-sm leading-snug text-cyan-200">
              All existing accounts, unlocked characters, berries, and ranks are safe. You can keep playing today&apos;s Daily Voyage as a guest in the meantime!
            </p>
            <button
              type="button"
              autoFocus
              onClick={close}
              className="px-btn mt-4 h-11 w-full bg-amber-400 text-lg tracking-[.18em] text-amber-950 hover:bg-amber-300"
            >
              GOT IT ▸
            </button>
          </div>
        ) : !captain ? <>
          {UPDATE_LIVE && claimRewardPrompt && (
            <div className="mb-4 flex items-center gap-3 border border-amber-300/40 bg-amber-300/10 p-3">
              <PixelChest chest="uncommon" size={44} className="shrink-0" />
              <div className="min-w-0 flex-1">
                <p className="text-xs font-bold tracking-[0.2em] text-amber-300">REWARDS WAITING TO BE CLAIMED</p>
                <p className="mt-0.5 text-base leading-snug text-white">
                  Free <span className="text-emerald-300">Uncommon Chest</span> + <span className="inline-flex items-center gap-0.5 text-amber-200"><BerryMark size={13} />{COINS_PER_DAILY_VOYAGE}</span> Voyage Berries + save today&apos;s run!
                </p>
              </div>
            </div>
          )}
          <div className="mb-4 grid grid-cols-2 border border-[#344665] bg-[#091326] p-1" aria-label="Account options">
            {([['login', 'Sign in'], ['register', 'Create account']] as const).map(([value, label]) =>
              <button type="button" key={value} disabled={busy} onClick={() => choose(value)} aria-pressed={mode === value}
                className={`h-9 text-lg ${mode === value ? "bg-[#24364e] text-amber-200" : "text-slate-400 hover:text-white"}`}>{label}</button>)}
          </div>
          <p className="mb-3 text-lg leading-tight text-slate-300">{mode === "login" ? "Sign in to resume today's voyage and revisit your past scores." : "Choose a captain name to save your progress across devices. No email required."}</p>
          <form onSubmit={submit} className="space-y-3">
            <fieldset disabled={busy} className="space-y-3">
              <label className="block text-sm tracking-widest text-slate-300" htmlFor="captain-name">USERNAME
                <input id="captain-name" name="username" className={field} value={username} onChange={e => setUsername(e.target.value)}
                  placeholder="Your captain name" required minLength={3} maxLength={24} pattern="[a-zA-Z0-9][a-zA-Z0-9_\-]{2,23}"
                  title="3–24 letters, numbers, underscores or dashes" autoComplete="username" autoCapitalize="none" autoCorrect="off" spellCheck={false}/>
              </label>
              <label className="block text-sm tracking-widest text-slate-300" htmlFor="captain-password">PASSWORD
                <input id="captain-password" name="password" type="password" className={field} value={password} onChange={e => setPassword(e.target.value)}
                  placeholder={mode === "register" ? "At least 12 characters" : "Enter your password"} required minLength={mode === "register" ? 12 : 1} maxLength={128}
                  autoComplete={mode === "register" ? "new-password" : "current-password"}/>
              </label>
              {mode === "register" && <label className="block text-sm tracking-widest text-slate-300" htmlFor="captain-confirm">CONFIRM PASSWORD
                <input id="captain-confirm" name="confirmation" type="password" className={field} value={confirmation} onChange={e => setConfirmation(e.target.value)}
                  required maxLength={128} placeholder="Re-enter your password" autoComplete="new-password"/>
              </label>}
              <label className="flex cursor-pointer items-start gap-2.5 border-y border-white/10 py-2.5 text-base leading-tight text-slate-300">
                <input type="checkbox" checked={includeGuest} onChange={e => setIncludeGuest(e.target.checked)} className="mt-0.5 h-4 w-4 shrink-0 accent-amber-300"/>
                <span>Save this browser&apos;s guest voyages to my log.<small className="mt-1 block text-sm text-slate-400">Existing account results and in-progress voyages take priority.</small></span>
              </label>
            </fieldset>
            <button type="submit" disabled={busy} className="px-btn h-11 w-full bg-amber-400 text-lg tracking-[.15em] text-amber-950 hover:bg-amber-300 disabled:opacity-50">
              {busy ? "OPENING LOG…" : mode === "register" ? (claimRewardPrompt && UPDATE_LIVE ? "CLAIM MY CHEST & CREATE ACCOUNT ▸" : "CREATE MY ACCOUNT ▸") : "SIGN IN ▸"}
            </button>
          </form>
          <button type="button" disabled={busy} onClick={close} className="mt-3 w-full py-1 text-base text-slate-400 underline-offset-4 hover:text-white hover:underline">Keep playing as a guest</button>
        </> : <>
          {UPDATE_LIVE && justRegistered && (
            <div className="mb-4 flex flex-col items-center gap-2.5 border border-emerald-400/40 bg-emerald-400/10 p-3 text-center">
              <div className="flex items-center gap-2.5">
                <PixelChest chest="uncommon" size={40} />
                <div className="text-left">
                  <p className="text-xs font-bold tracking-[0.2em] text-emerald-300">WELCOME CHEST READY!</p>
                  <p className="text-sm leading-snug text-slate-100">Your free Uncommon Treasure Chest is waiting in the Shop.</p>
                </div>
              </div>
              <Link
                href="/ranked?shop=1"
                onClick={playClick}
                className="px-btn inline-flex h-10 w-full items-center justify-center bg-amber-400 px-4 text-base tracking-[0.16em] text-amber-950 hover:bg-amber-300"
              >
                OPEN FREE CHEST IN SHOP ▸
              </Link>
            </div>
          )}
          {saveMessage && <p role="status" className="mb-2 text-sm text-cyan-200">{saveMessage}</p>}
          <Link
            href="/ranked"
            onClick={playClick}
            className="mb-3 flex w-full items-center justify-between gap-2 border border-amber-300/50 bg-gradient-to-r from-amber-950/60 to-[#13223b] px-3 py-2 text-left hover:border-amber-200"
          >
            <span className="flex items-center gap-2 text-sm tracking-[0.14em] text-amber-200">
              <Crown size={15} aria-hidden="true" /> SEASON 1 BATTLE PASS
            </span>
            <span className="text-sm text-amber-100">
              {passState ? `Lv ${passState.progress.captainLevel}${passState.premium ? " · Premium" : ""}` : "View on Ranked"} ▸
            </span>
          </Link>
          {historyError && <p role="alert" className="mb-3 text-rose-200">{historyError} <button type="button" className="underline" onClick={() => { playClick(); setRetry(n => n + 1); }}>Retry</button></p>}
          {!history && !historyError && <p role="status" className="py-5 text-cyan-200">Fetching your voyages…</p>}
          <AdventureLog key={captain.id} accountId={captain.id} revision={historyRevision}/>
          {history && <>
            <div className="grid grid-cols-3 gap-2 text-center">
              {[["VOYAGES", history.summary.count], ["BEST / 700", history.summary.best], ["AVERAGE", history.summary.average]].map(([label, value]) =>
                <div key={label} className="border border-white/10 bg-white/[.035] py-2"><p className="text-xs tracking-widest text-slate-400">{label}</p><p className="font-pixel-display text-xl text-cyan-200">{value}</p></div>)}
            </div>
            <h3 className="mb-2 mt-5 text-sm tracking-[.24em] text-amber-200">DAILY VOYAGE HISTORY</h3>
            {!history.voyages.length ? <div className="border border-dashed border-slate-600 px-3 py-4 text-center">
              <p className="text-xl text-white">Your first entry awaits.</p><p className="text-base text-slate-400">Finish the seven daily questions to add a voyage here.</p>
            </div> : <div className="space-y-2">
              {history.voyages.map(v => <details key={v.day} className="group border border-[#30415a] bg-[#101e33]">
                <summary onClick={playClick} className="flex cursor-pointer list-none items-center justify-between gap-3 px-3 py-2 hover:bg-white/5">
                  <span><span className="block text-lg text-white"><span className="mr-1 inline-block text-amber-300 group-open:rotate-90">▸</span>{dateLabel(v.day)}</span>
                  <span className="ml-4 block text-sm text-slate-400">{sagaAt(v.score).name} · {v.solved}/{DAILY_QUESTION_COUNT} answered</span></span>
                  <span className="shrink-0 text-xl text-cyan-300">{v.score} <small className="text-sm">PTS</small></span>
                </summary>
                <div className="border-t border-white/10 px-3 pb-2">
                  {v.legs ? <ol className="divide-y divide-white/5">{v.legs.map((leg, i) => <li key={i} className="py-1.5">
                    <p className="text-sm text-slate-400">Q{i + 1} · {leg.prompt}</p>
                    {leg.tier ? <p className="flex justify-between gap-2 text-base"><span className={TIER_CONFIG[leg.tier].text}>{leg.answer} · {TIER_CONFIG[leg.tier].label}</span><span className="shrink-0 text-white">+{leg.points}</span></p>
                    : <span className="text-base text-rose-300">Time expired · 0 pts</span>}
                  </li>)}</ol> : <p className="py-2 text-base text-slate-400">This older voyage was saved before question recaps were recorded.</p>}
                </div>
              </details>)}
              {history.nextBefore && <button type="button" disabled={olderBusy} onClick={older} className="w-full border border-slate-600 py-1.5 text-cyan-200 hover:bg-white/5">{olderBusy ? "Loading…" : "Load older voyages ↓"}</button>}
            </div>}
          </>}
          <div className="mt-5 flex items-center justify-between gap-3 border-t border-white/10 pt-3">
            <button type="button" onClick={logout} disabled={busy} className="px-1 py-2 text-base text-slate-400 underline-offset-4 hover:text-white hover:underline">{busy ? "Signing out…" : "Sign out"}</button>
            <button type="button" onClick={close} disabled={busy} className="px-btn h-10 bg-amber-400 px-4 text-lg text-amber-950 hover:bg-amber-300">BACK TO VOYAGE ▸</button>
          </div>
        </>}
      </div>
    </div>
  </dialog>;
}
