"use client";

import Link from "next/link";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { Anchor, Check, Copy, Crown, Download, KeyRound, Lightbulb, Zap } from "lucide-react";
import { sagaAt } from "@/data/arcs";
import { DAILY_QUESTION_COUNT, TIER_CONFIG } from "@/data/tiers";
import { COINS_PER_DAILY_VOYAGE } from "@/lib/coins";
import { playClick } from "@/lib/sound";
import { ACCOUNT_MAINTENANCE, OVERFLOW_MAINTENANCE_MESSAGE, UPDATE_LIVE } from "@/lib/release";
import AdventureLog from "./adventure/AdventureLog";
import BerryMark from "./BerryMark";
import PixelChest from "./PixelChest";
import type { BattlePassStateResponse } from "@/data/battle-pass";
import type { SeasonPassState } from "@/lib/void-pass";
import type { Captain, Progress, VoyageHistory } from "@/lib/voyage";
import { checkpointBody, voyageRequest } from "@/lib/voyage-client";

type InitialMode = "login" | "register";
type AuthMode = "login" | "register" | "recover";

interface RecoveryStatus {
  hasRecoveryKey: boolean;
  keyHint: string | null;
  updatedAt: string | null;
}

interface Props {
  captain: Captain | null;
  progress?: Progress;
  clockRunning: boolean;
  historyRevision: string;
  saveMessage: string;
  initialMode?: InitialMode;
  claimRewardPrompt?: boolean;
  onSessionChange: (captain: Captain | null, linkedGuest: boolean, keepLogOpen?: boolean) => Promise<void>;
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
  const [mode, setMode] = useState<AuthMode>(initialMode);
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [confirmation, setConfirmation] = useState("");
  const [recoveryCode, setRecoveryCode] = useState("");
  const [includeGuest, setIncludeGuest] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [justRegistered, setJustRegistered] = useState(false);
  const [freshRecoveryKey, setFreshRecoveryKey] = useState<string | null>(null);
  const [copiedKey, setCopiedKey] = useState(false);
  const [recoveryStatus, setRecoveryStatus] = useState<RecoveryStatus | null>(null);
  const [securityBusy, setSecurityBusy] = useState(false);
  const [confirmRotateKey, setConfirmRotateKey] = useState(false);
  const [showChangePw, setShowChangePw] = useState(false);
  const [currentPassword, setCurrentPassword] = useState("");
  const [nextPassword, setNextPassword] = useState("");
  const [confirmNextPassword, setConfirmNextPassword] = useState("");
  const [loadedHistory, setLoadedHistory] = useState<{ key: string; data: VoyageHistory | null; error: string } | null>(null);
  const [olderBusy, setOlderBusy] = useState(false);
  const [retry, setRetry] = useState(0);
  /** Season 1 Battle Pass: level badge in the log. */
  const [seasonPass, setSeasonPass] = useState<SeasonPassState | null>(null);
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
    if (!captainId) { setSeasonPass(null); return; }
    const ctrl = new AbortController();
    voyageRequest<SeasonPassState>("/api/season-pass", "GET", undefined, ctrl.signal)
      .then(d => { if (!ctrl.signal.aborted) setSeasonPass(d); })
      .catch(() => { /* the button still opens Ranked */ });
    return () => ctrl.abort();
  }, [captainId]);

  useEffect(() => {
    if (!captainId) { setPassState(null); return; }
    const ctrl = new AbortController();
    voyageRequest<BattlePassStateResponse>("/api/battle-pass", "GET", undefined, ctrl.signal)
      .then(d => { if (!ctrl.signal.aborted) setPassState(d); })
      .catch(() => { /* the badge stays hidden if the pass can't load */ });
    return () => ctrl.abort();
  }, [captainId]);

  useEffect(() => {
    if (!captainId) {
      setRecoveryStatus(null);
      return;
    }
    const ctrl = new AbortController();
    voyageRequest<RecoveryStatus>("/api/account/recovery", "GET", undefined, ctrl.signal)
      .then(d => { if (!ctrl.signal.aborted) setRecoveryStatus(d); })
      .catch(() => { /* optional status pill */ });
    return () => ctrl.abort();
  }, [captainId]);

  function close() { if (!busy && !securityBusy) { playClick(); onClose(); } }
  function choose(next: AuthMode) {
    playClick();
    setMode(next);
    setError("");
    setNotice("");
    setPassword("");
    setConfirmation("");
    setRecoveryCode("");
  }

  async function copyRecoveryKey(value: string) {
    playClick();
    try {
      await navigator.clipboard.writeText(value);
      setCopiedKey(true);
      window.setTimeout(() => setCopiedKey(false), 2200);
    } catch {
      setError("Couldn't copy automatically — select the key above and press Copy.");
    }
  }

  function downloadRecoveryKey(captainUsername: string, value: string) {
    playClick();
    const lines = [
      "LUFFILLION — CAPTAIN'S RECOVERY KEY",
      "====================================",
      `Captain Username: ${captainUsername}`,
      `Recovery Key:     ${value}`,
      `Generated (UTC):  ${new Date().toISOString()}`,
      "",
      "Keep this file somewhere safe! Luffillion accounts do not use email.",
      "If you forget your password, open Captain's Log -> Sign in -> Forgot password?",
      "and enter your Captain Username + this Recovery Key to set a new password.",
      "(Using a Recovery Key automatically issues you a fresh key afterward.)",
      "",
    ].join("\n");
    const blob = new Blob([lines], { type: "text/plain;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `luffillion-recovery-key-${captainUsername.toLowerCase()}.txt`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  }

  async function submit(e: FormEvent) {
    e.preventDefault();
    if (busy) return;
    playClick(); setError(""); setNotice("");

    if ((mode === "register" || mode === "recover") && confirmation !== password) {
      setError("The passwords don't match.");
      return;
    }

    setBusy(true);
    try {
      if (mode === "recover") {
        const d = await voyageRequest<{
          captain: Captain;
          imported: number;
          linkedGuest: boolean;
          recoveryKey?: string;
          recoveryKeyHint?: string;
        }>("/api/account/recovery", "POST", {
          action: "recover",
          username,
          recoveryCode,
          newPassword: password,
          includeGuest,
          ...(includeGuest && progress ? { progress: checkpointBody(progress) } : {}),
        });
        setPassword("");
        setConfirmation("");
        setRecoveryCode("");
        if (d.recoveryKey) {
          setFreshRecoveryKey(d.recoveryKey);
          setCopiedKey(false);
          setRecoveryStatus({
            hasRecoveryKey: true,
            keyHint: d.recoveryKeyHint ?? null,
            updatedAt: new Date().toISOString(),
          });
        }
        await onSessionChange(d.captain, d.linkedGuest, Boolean(d.recoveryKey));
        window.dispatchEvent(new Event("luffillion:session-changed"));
        setNotice(
          `Password updated — welcome back, ${d.captain.username}!${
            d.imported ? ` ${d.imported} guest voyage${d.imported === 1 ? "" : "s"} saved & berries credited.` : ""
          }`,
        );
        return;
      }

      const wasRegister = mode === "register";
      const d = await voyageRequest<{
        captain: Captain;
        imported: number;
        linkedGuest: boolean;
        recoveryKey?: string;
        recoveryKeyHint?: string;
      }>("/api/account", "POST", {
        action: mode, username, password, includeGuest,
        ...(includeGuest && progress ? { progress: checkpointBody(progress) } : {}),
      });
      setPassword(""); setConfirmation("");
      if (wasRegister) setJustRegistered(true);
      if (d.recoveryKey) {
        setFreshRecoveryKey(d.recoveryKey);
        setCopiedKey(false);
        setRecoveryStatus({
          hasRecoveryKey: true,
          keyHint: d.recoveryKeyHint ?? null,
          updatedAt: new Date().toISOString(),
        });
      }
      await onSessionChange(d.captain, d.linkedGuest, Boolean(d.recoveryKey));
      window.dispatchEvent(new Event("luffillion:session-changed"));
      setNotice(`${wasRegister ? "Welcome aboard" : "Welcome back"}, ${d.captain.username}!${d.imported ? ` ${d.imported} guest voyage${d.imported === 1 ? "" : "s"} saved & berries credited.` : ""}`);
    } catch (e) {
      setError(
        e instanceof Error
          ? e.message
          : mode === "recover"
            ? "Couldn't recover your account. Please check your username and recovery code."
            : "Couldn't sign in. Please try again.",
      );
    } finally { setBusy(false); }
  }

  async function generateOrRotateKey() {
    if (securityBusy || !captain) return;
    playClick();
    setSecurityBusy(true);
    setError("");
    setNotice("");
    try {
      const d = await voyageRequest<{
        hasRecoveryKey: boolean;
        recoveryKey: string;
        keyHint: string;
        updatedAt: string;
      }>("/api/account/recovery", "POST", { action: "generate_key" });
      setFreshRecoveryKey(d.recoveryKey);
      setCopiedKey(false);
      setConfirmRotateKey(false);
      setRecoveryStatus({
        hasRecoveryKey: true,
        keyHint: d.keyHint,
        updatedAt: d.updatedAt,
      });
      setNotice("New Captain's Recovery Key generated! Copy or download it now.");
    } catch (e) {
      setError(e instanceof Error ? e.message : "Couldn't generate recovery key.");
    } finally {
      setSecurityBusy(false);
    }
  }

  async function submitChangePassword(e: FormEvent) {
    e.preventDefault();
    if (securityBusy || !captain) return;
    playClick();
    setError("");
    setNotice("");
    if (nextPassword !== confirmNextPassword) {
      setError("The new passwords don't match.");
      return;
    }
    setSecurityBusy(true);
    try {
      await voyageRequest("/api/account/recovery", "POST", {
        action: "change_password",
        currentPassword,
        newPassword: nextPassword,
      });
      setCurrentPassword("");
      setNextPassword("");
      setConfirmNextPassword("");
      setShowChangePw(false);
      setNotice("Your password has been updated.");
    } catch (e) {
      setError(e instanceof Error ? e.message : "Couldn't update password.");
    } finally {
      setSecurityBusy(false);
    }
  }

  async function logout() {
    if (busy || securityBusy) return;
    playClick(); setBusy(true); setError("");
    try {
      await voyageRequest("/api/account", "POST", { action: "logout", accountId: captain?.id, ...(progress ? { progress: checkpointBody(progress) } : {}) });
      setFreshRecoveryKey(null);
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
        <button type="button" disabled={busy || securityBusy} onClick={close} aria-label="Close Captain's Log" className="h-9 w-9 shrink-0 border border-slate-600 text-xl text-slate-300 hover:border-amber-200 hover:text-white">✕</button>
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
          {UPDATE_LIVE && claimRewardPrompt && mode !== "recover" && (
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

          {mode === "recover" ? (
            <div className="mb-3 flex items-center justify-between gap-2 border border-amber-300/35 bg-[#091326] px-3 py-2">
              <span className="flex items-center gap-2 text-sm tracking-[0.16em] text-amber-200">
                <KeyRound size={14} aria-hidden="true" /> ACCOUNT RECOVERY
              </span>
              <button
                type="button"
                disabled={busy}
                onClick={() => choose("login")}
                className="text-sm text-cyan-300 underline-offset-4 hover:text-white hover:underline"
              >
                ← Back to Sign in
              </button>
            </div>
          ) : (
            <div className="mb-4 grid grid-cols-2 border border-[#344665] bg-[#091326] p-1" aria-label="Account options">
              {([['login', 'Sign in'], ['register', 'Create account']] as const).map(([value, label]) =>
                <button type="button" key={value} disabled={busy} onClick={() => choose(value)} aria-pressed={mode === value}
                  className={`h-9 text-lg ${mode === value ? "bg-[#24364e] text-amber-200" : "text-slate-400 hover:text-white"}`}>{label}</button>)}
            </div>
          )}

          <p className="mb-3 text-lg leading-tight text-slate-300">
            {mode === "login"
              ? "Sign in to resume today's voyage and revisit your past scores."
              : mode === "register"
                ? "Choose a captain name to save your progress across devices. No email required — you'll receive a personal Recovery Key."
                : "Enter your captain username and your Captain's Recovery Key (or a one-time reset code) to set a new password."}
          </p>

          <form onSubmit={submit} className="space-y-3">
            <fieldset disabled={busy} className="space-y-3">
              <label className="block text-sm tracking-widest text-slate-300" htmlFor="captain-name">USERNAME
                <input id="captain-name" name="username" className={field} value={username} onChange={e => setUsername(e.target.value)}
                  placeholder="Your captain name" required minLength={3} maxLength={24} pattern="[a-zA-Z0-9][a-zA-Z0-9_\-]{2,23}"
                  title="3–24 letters, numbers, underscores or dashes" autoComplete="username" autoCapitalize="none" autoCorrect="off" spellCheck={false}/>
              </label>

              {mode === "recover" && (
                <label className="block text-sm tracking-widest text-slate-300" htmlFor="captain-recovery-code">
                  RECOVERY KEY OR RESET CODE
                  <input
                    id="captain-recovery-code"
                    name="recoveryCode"
                    className={`${field} font-mono uppercase tracking-wider`}
                    value={recoveryCode}
                    onChange={e => setRecoveryCode(e.target.value)}
                    placeholder="LUFFY-XXXX-XXXX-XXXX-XXXX or RESET-…"
                    required
                    maxLength={64}
                    autoComplete="off"
                    autoCapitalize="characters"
                    autoCorrect="off"
                    spellCheck={false}
                  />
                </label>
              )}

              <div>
                <div className="flex items-center justify-between gap-2">
                  <label className="text-sm tracking-widest text-slate-300" htmlFor="captain-password">
                    {mode === "recover" ? "NEW PASSWORD" : "PASSWORD"}
                  </label>
                  {mode === "login" && (
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => choose("recover")}
                      className="text-sm text-cyan-300 underline-offset-4 hover:text-amber-200 hover:underline"
                    >
                      Forgot password?
                    </button>
                  )}
                </div>
                <input
                  id="captain-password"
                  name="password"
                  type="password"
                  className={field}
                  value={password}
                  onChange={e => setPassword(e.target.value)}
                  placeholder={mode === "login" ? "Enter your password" : "At least 12 characters"}
                  required
                  minLength={mode === "login" ? 1 : 12}
                  maxLength={128}
                  autoComplete={mode === "login" ? "current-password" : "new-password"}
                />
              </div>

              {(mode === "register" || mode === "recover") && (
                <label className="block text-sm tracking-widest text-slate-300" htmlFor="captain-confirm">
                  {mode === "recover" ? "CONFIRM NEW PASSWORD" : "CONFIRM PASSWORD"}
                  <input
                    id="captain-confirm"
                    name="confirmation"
                    type="password"
                    className={field}
                    value={confirmation}
                    onChange={e => setConfirmation(e.target.value)}
                    required
                    maxLength={128}
                    placeholder={mode === "recover" ? "Re-enter your new password" : "Re-enter your password"}
                    autoComplete="new-password"
                  />
                </label>
              )}

              <label className="flex cursor-pointer items-start gap-2.5 border-y border-white/10 py-2.5 text-base leading-tight text-slate-300">
                <input type="checkbox" checked={includeGuest} onChange={e => setIncludeGuest(e.target.checked)} className="mt-0.5 h-4 w-4 shrink-0 accent-amber-300"/>
                <span>Save this browser&apos;s guest voyages to my log.<small className="mt-1 block text-sm text-slate-400">Existing account results and in-progress voyages take priority.</small></span>
              </label>
            </fieldset>
            <button type="submit" disabled={busy} className="px-btn h-11 w-full bg-amber-400 text-lg tracking-[.15em] text-amber-950 hover:bg-amber-300 disabled:opacity-50">
              {busy
                ? mode === "recover"
                  ? "RECOVERING ACCOUNT…"
                  : "OPENING LOG…"
                : mode === "recover"
                  ? "RESET PASSWORD & SIGN IN ▸"
                  : mode === "register"
                    ? claimRewardPrompt && UPDATE_LIVE
                      ? "CLAIM MY CHEST & CREATE ACCOUNT ▸"
                      : "CREATE MY ACCOUNT ▸"
                    : "SIGN IN ▸"}
            </button>
          </form>
          {mode === "recover" && (
            <p className="mt-3 border border-white/10 bg-[#091326]/70 px-3 py-2 text-sm leading-snug text-slate-300">
              <strong className="text-amber-200">No Recovery Key yet?</strong> Reach out to the creator with your captain username to receive a single-use 24-hour reset code.
            </p>
          )}
          <button type="button" disabled={busy} onClick={close} className="mt-3 w-full py-1 text-base text-slate-400 underline-offset-4 hover:text-white hover:underline">Keep playing as a guest</button>
        </> : <>
          {freshRecoveryKey && (
            <div role="region" aria-label="Save your Captain's Recovery Key" className="mb-4 border border-amber-300/70 bg-[#081224] p-3.5">
              <p className="flex items-center gap-1.5 text-xs font-bold tracking-[0.2em] text-amber-300">
                <KeyRound size={14} aria-hidden="true" /> SAVE YOUR CAPTAIN&apos;S RECOVERY KEY
              </p>
              <p className="mt-1 text-sm leading-snug text-slate-200">
                Accounts don&apos;t use email. Save this key in your password manager or notes — it lets you reset a forgotten password anytime and is <strong className="text-amber-200">only shown once</strong>.
              </p>
              <div className="mt-2.5 select-all border border-amber-300/40 bg-[#050b17] px-3 py-2 text-center font-mono text-base tracking-wider text-amber-200 sm:text-lg">
                {freshRecoveryKey}
              </div>
              <div className="mt-2.5 flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => void copyRecoveryKey(freshRecoveryKey)}
                  className="inline-flex flex-1 items-center justify-center gap-1.5 border border-cyan-300/60 bg-cyan-900/35 px-3 py-1.5 text-sm font-semibold text-cyan-100 hover:bg-cyan-800/50"
                >
                  {copiedKey ? <><Check size={14} aria-hidden="true" /> COPIED</> : <><Copy size={14} aria-hidden="true" /> COPY KEY</>}
                </button>
                <button
                  type="button"
                  onClick={() => downloadRecoveryKey(captain.username, freshRecoveryKey)}
                  className="inline-flex flex-1 items-center justify-center gap-1.5 border border-amber-300/60 bg-amber-900/30 px-3 py-1.5 text-sm font-semibold text-amber-100 hover:bg-amber-800/40"
                >
                  <Download size={14} aria-hidden="true" /> SAVE .TXT
                </button>
                <button
                  type="button"
                  onClick={() => { playClick(); setFreshRecoveryKey(null); }}
                  className="border border-white/20 bg-slate-800/70 px-3 py-1.5 text-sm text-slate-200 hover:border-white/40 hover:text-white"
                >
                  I&apos;ve saved it
                </button>
              </div>
            </div>
          )}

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
              <Crown size={15} aria-hidden="true" /> SEASON II PASS
            </span>
            <span className="text-sm text-amber-100">
              {seasonPass ? `Tier ${seasonPass.tier}/50${seasonPass.premium ? " · Pass active" : ""}` : "View on Ranked"} ▸
            </span>
          </Link>

          <details className="group mb-3 border border-[#30415a] bg-[#0b1628]">
            <summary
              onClick={playClick}
              className="flex cursor-pointer list-none items-center justify-between gap-2 px-3 py-2 text-sm hover:bg-white/5"
            >
              <span className="flex items-center gap-2 tracking-[0.14em] text-slate-200">
                <span className="inline-block text-amber-300 group-open:rotate-90">▸</span>
                <KeyRound size={14} className="text-amber-300" aria-hidden="true" />
                ACCOUNT RECOVERY &amp; PASSWORD
              </span>
              {recoveryStatus && (
                <span
                  className={`border px-2 py-0.5 text-xs font-semibold tracking-wider ${
                    recoveryStatus.hasRecoveryKey
                      ? "border-emerald-400/50 bg-emerald-950/60 text-emerald-200"
                      : "border-amber-300/60 bg-amber-950/60 text-amber-200"
                  }`}
                >
                  {recoveryStatus.hasRecoveryKey ? "KEY ACTIVE" : "SET UP KEY"}
                </span>
              )}
            </summary>
            <div className="space-y-3 border-t border-white/10 px-3 py-3 text-sm">
              <div>
                <p className="text-slate-300">
                  {recoveryStatus?.hasRecoveryKey ? (
                    <>
                      Personal Recovery Key on file:{" "}
                      <code className="font-mono text-cyan-200">{recoveryStatus.keyHint ?? "Active"}</code>. Lost your saved copy? Rotate it below to issue a new key and invalidate the previous one.
                    </>
                  ) : (
                    "Generate a personal Captain's Recovery Key now so you can reset your password anytime without needing an email."
                  )}
                </p>
                <div className="mt-2 flex flex-wrap gap-2">
                  {!recoveryStatus?.hasRecoveryKey ? (
                    <button
                      type="button"
                      disabled={securityBusy}
                      onClick={() => void generateOrRotateKey()}
                      className="border border-amber-300/60 bg-amber-400/20 px-3 py-1.5 text-xs font-semibold tracking-wider text-amber-100 hover:bg-amber-400/30 disabled:opacity-50"
                    >
                      {securityBusy ? "GENERATING…" : "GENERATE RECOVERY KEY"}
                    </button>
                  ) : !confirmRotateKey ? (
                    <button
                      type="button"
                      disabled={securityBusy}
                      onClick={() => { playClick(); setConfirmRotateKey(true); }}
                      className="border border-cyan-400/50 bg-cyan-950/50 px-3 py-1.5 text-xs font-semibold tracking-wider text-cyan-100 hover:bg-cyan-900/50 disabled:opacity-50"
                    >
                      ROTATE RECOVERY KEY
                    </button>
                  ) : (
                    <>
                      <button
                        type="button"
                        disabled={securityBusy}
                        onClick={() => void generateOrRotateKey()}
                        className="border border-amber-300 bg-amber-500/30 px-3 py-1.5 text-xs font-bold tracking-wider text-amber-100 hover:bg-amber-500/40 disabled:opacity-50"
                      >
                        {securityBusy ? "ROTATING…" : "CONFIRM NEW KEY (REPLACES OLD)"}
                      </button>
                      <button
                        type="button"
                        disabled={securityBusy}
                        onClick={() => { playClick(); setConfirmRotateKey(false); }}
                        className="border border-white/20 bg-slate-800 px-2.5 py-1.5 text-xs text-slate-200"
                      >
                        CANCEL
                      </button>
                    </>
                  )}

                  <button
                    type="button"
                    disabled={securityBusy}
                    onClick={() => { playClick(); setShowChangePw(v => !v); }}
                    className="border border-white/20 bg-white/5 px-3 py-1.5 text-xs tracking-wider text-slate-200 hover:border-white/40 hover:text-white"
                  >
                    {showChangePw ? "HIDE PASSWORD FORM" : "CHANGE PASSWORD"}
                  </button>
                </div>
              </div>

              {showChangePw && (
                <form onSubmit={submitChangePassword} className="space-y-2 border-t border-white/10 pt-2.5">
                  <label className="block text-xs tracking-widest text-slate-300" htmlFor="captain-cur-pw">
                    CURRENT PASSWORD
                    <input
                      id="captain-cur-pw"
                      type="password"
                      className={field}
                      value={currentPassword}
                      onChange={e => setCurrentPassword(e.target.value)}
                      required
                      maxLength={128}
                      autoComplete="current-password"
                    />
                  </label>
                  <label className="block text-xs tracking-widest text-slate-300" htmlFor="captain-next-pw">
                    NEW PASSWORD
                    <input
                      id="captain-next-pw"
                      type="password"
                      className={field}
                      value={nextPassword}
                      onChange={e => setNextPassword(e.target.value)}
                      placeholder="At least 12 characters"
                      required
                      minLength={12}
                      maxLength={128}
                      autoComplete="new-password"
                    />
                  </label>
                  <label className="block text-xs tracking-widest text-slate-300" htmlFor="captain-next-pw-confirm">
                    CONFIRM NEW PASSWORD
                    <input
                      id="captain-next-pw-confirm"
                      type="password"
                      className={field}
                      value={confirmNextPassword}
                      onChange={e => setConfirmNextPassword(e.target.value)}
                      required
                      maxLength={128}
                      autoComplete="new-password"
                    />
                  </label>
                  <button
                    type="submit"
                    disabled={securityBusy}
                    className="px-btn h-9 w-full bg-cyan-300 text-sm font-bold tracking-wider text-slate-950 hover:bg-cyan-200 disabled:opacity-50"
                  >
                    {securityBusy ? "UPDATING…" : "UPDATE PASSWORD ▸"}
                  </button>
                </form>
              )}
            </div>
          </details>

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
            <button type="button" onClick={logout} disabled={busy || securityBusy} className="px-1 py-2 text-base text-slate-400 underline-offset-4 hover:text-white hover:underline">{busy ? "Signing out…" : "Sign out"}</button>
            <button type="button" onClick={close} disabled={busy || securityBusy} className="px-btn h-10 bg-amber-400 px-4 text-lg text-amber-950 hover:bg-amber-300">BACK TO VOYAGE ▸</button>
          </div>
        </>}
      </div>
    </div>
  </dialog>;
}
