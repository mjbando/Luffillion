"use client";

import { useCallback, useEffect, useRef, useState, type FormEvent } from "react";
import { createPortal } from "react-dom";
import { Flag, Mail, X } from "lucide-react";
import CharacterPortrait from "./CharacterPortrait";
import type { Captain } from "@/lib/voyage";
import { isCreatorUsername } from "@/lib/analytics-types";
import { REPORT_MESSAGE_MAX, type FairPlayDeskData } from "@/lib/fair-play-types";
import { playClick } from "@/lib/sound";
import { voyageRequest } from "@/lib/voyage-client";

const when = (iso: string) => new Date(iso).toLocaleString([], { month: "short", day: "numeric", hour: "numeric", minute: "2-digit" });
const oops = (e: unknown) => (e instanceof Error ? e.message : "Something went wrong. Try again.");
const BAN_REASON = "Cheating in Ranked.";

/** Lets any signed-in player report another by username, with an optional message. */
export function ReportPlayer() {
  const [open, setOpen] = useState(false), [name, setName] = useState(""), [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false), [note, setNote] = useState<{ ok: boolean; text: string } | null>(null);
  async function send(e: FormEvent) {
    e.preventDefault();
    if (busy || !name.trim()) return;
    playClick(); setBusy(true); setNote(null);
    try {
      const r = await voyageRequest<{ reported: { username: string } }>("/api/reports", "POST", { username: name.trim(), message: message.trim() });
      setNote({ ok: true, text: `Report sent. Thanks for telling us about ${r.reported.username}.` }); setName(""); setMessage("");
    } catch (x) { setNote({ ok: false, text: oops(x) }); } finally { setBusy(false); }
  }
  return (
    <div className="mt-3 border-t border-white/10 pt-3">
      <button type="button" aria-expanded={open} onClick={() => { playClick(); setOpen(!open); setNote(null); }} className="inline-flex min-h-9 items-center gap-2 text-base text-slate-300 hover:text-white">
        <Flag size={15} className="text-rose-300" /> Report a player
      </button>
      {open && (
        <form onSubmit={send} className="mt-2 grid gap-2">
          <input value={name} onChange={(e) => setName(e.target.value)} maxLength={24} placeholder="Their exact username" aria-label="Username of the player to report" autoComplete="off" spellCheck={false}
            className="h-10 min-w-0 border border-[#415773] bg-[#0b1526] px-3 text-base text-white outline-none placeholder:text-slate-400 focus:border-cyan-300" />
          <textarea value={message} onChange={(e) => setMessage(e.target.value)} maxLength={REPORT_MESSAGE_MAX} rows={3} placeholder="What happened? (optional)" aria-label="Message about the player"
            className="min-w-0 resize-y border border-[#415773] bg-[#0b1526] px-3 py-2 text-base text-white outline-none placeholder:text-slate-400 focus:border-cyan-300" />
          <button type="submit" disabled={busy || !name.trim()} className="rk-btn-cyan h-10 justify-self-start px-4 text-base disabled:opacity-50">{busy ? "SENDING…" : "SEND REPORT"}</button>
        </form>
      )}
      {note && <p role={note.ok ? "status" : "alert"} className={`mt-2 text-base ${note.ok ? "text-emerald-300" : "text-rose-300"}`}>{note.text}</p>}
    </div>
  );
}

/** Only captain "luffy" ever sees this button; the server checks again before sending anything. */
export default function FairPlayButton({ captain }: { captain: Captain | null | undefined }) {
  const mine = isCreatorUsername(captain?.username);
  const [open, setOpen] = useState(false), [data, setData] = useState<FairPlayDeskData | null>(null), [error, setError] = useState("");
  const load = useCallback(async (fresh = false) => {
    try { setData(await voyageRequest<FairPlayDeskData>(`/api/analytics/fair-play${fresh ? "?fresh=1" : ""}`)); setError(""); } catch (e) { setError(oops(e)); }
  }, []);
  useEffect(() => { if (!mine) return; const id = window.setTimeout(() => void load(), 0); return () => window.clearTimeout(id); }, [mine, load]);
  // The match check can take a few seconds the first time. Look again until it is done.
  const checking = !!data?.checking;
  useEffect(() => { if (!mine || !checking) return; const id = window.setTimeout(() => void load(), 3000); return () => window.clearTimeout(id); }, [mine, checking, data, load]);
  if (!mine) return null;
  const waiting = data ? (data.messages ?? []).filter((m) => !m.done).length + data.flags.length + data.reports.filter((r) => !r.done).length : 0;
  return (
    <>
      <button type="button" onClick={() => { playClick(); setOpen(true); void load(); }} aria-haspopup="dialog" aria-label={`Inbox, ${waiting} waiting`}
        className="px-btn inline-flex h-9 items-center gap-1.5 whitespace-nowrap border border-rose-300/55 bg-rose-400/15 px-2.5 font-pixel-display text-xs tracking-wider text-rose-200 hover:border-rose-200 hover:bg-rose-400/25 sm:text-sm">
        <Mail size={15} /><span className="hidden sm:inline">INBOX</span>{waiting > 0 && <b className="bg-rose-500 px-1.5 font-normal text-white">{waiting}</b>}
      </button>
      {open && <Desk data={data} error={error} setData={setData} reload={() => load(true)} onClose={() => setOpen(false)} />}
    </>
  );
}

function Desk({ data, error, setData, reload, onClose }: { data: FairPlayDeskData | null; error: string; setData: (d: FairPlayDeskData) => void; reload: () => Promise<void>; onClose: () => void }) {
  const [tab, setTab] = useState<"messages" | "reports" | "flags">("messages"), [busy, setBusy] = useState(""), [ask, setAsk] = useState(""), [note, setNote] = useState<{ ok: boolean; text: string } | null>(null);
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => {
    box.current?.focus();
    const key = (e: KeyboardEvent) => { if (e.key === "Escape") onClose(); };
    window.addEventListener("keydown", key); return () => window.removeEventListener("keydown", key);
  }, [onClose]);
  async function act(action: "reportDone" | "clearFlag" | "messageDone", id: string, text: string) {
    playClick(); setBusy(id); setNote(null);
    try { setData(await voyageRequest<FairPlayDeskData>("/api/analytics/fair-play", "POST", { action, id })); setNote({ ok: true, text }); } catch (e) { setNote({ ok: false, text: oops(e) }); } finally { setBusy(""); }
  }
  async function ban(id: string, name: string) {
    playClick(); setBusy(id); setNote(null);
    try {
      await voyageRequest("/api/analytics/players", "POST", { targetId: id, action: "banRanked", reason: BAN_REASON });
      window.dispatchEvent(new Event("luffillion:moderation-changed")); await reload(); setAsk(""); setNote({ ok: true, text: `${name} is banned from Ranked.` });
    } catch (e) { setNote({ ok: false, text: oops(e) }); } finally { setBusy(""); }
  }
  const banUi = (key: string, id: string, name: string, banned: boolean) => banned ? <span className="text-rose-300">Banned from Ranked</span> : ask === key ? (
    <span className="flex flex-wrap items-center gap-2 text-slate-200">Ban {name} from Ranked?
      <button type="button" disabled={!!busy} onClick={() => void ban(id, name)} className="h-9 border border-rose-300 bg-rose-600 px-3 text-white hover:bg-rose-500 disabled:opacity-50">YES, BAN</button>
      <button type="button" onClick={() => setAsk("")} className="rk-btn-muted h-9 px-3 text-base">NO</button></span>
  ) : <button type="button" disabled={!!busy} onClick={() => { playClick(); setAsk(key); }} className="h-9 border border-rose-300/60 bg-rose-400/15 px-3 text-rose-200 hover:bg-rose-400/30 disabled:opacity-50">BAN</button>;
  const messages = data?.messages ?? [], unread = messages.filter((m) => !m.done).length, flags = data?.flags ?? [], reports = data?.reports ?? [], open = reports.filter((r) => !r.done).length;
  return createPortal(
    <div className="fixed inset-0 z-[95] grid place-items-center bg-[#02050cd9] p-2 sm:p-6" onMouseDown={(e) => { if (e.target === e.currentTarget) onClose(); }}>
      <div ref={box} tabIndex={-1} role="dialog" aria-modal="true" aria-label="Inbox" className="flex max-h-full w-full max-w-3xl flex-col border-2 border-[#415773] bg-[#0a1424] font-pixel text-base text-slate-200 outline-none">
        <header className="flex items-center justify-between gap-3 border-b border-white/10 px-4 py-3">
          <div><h2 className="font-pixel-display text-2xl text-white">Inbox</h2><p className="text-slate-400">Only you can see this.</p></div>
          <button type="button" onClick={onClose} aria-label="Close" className="rk-icon-btn h-10 w-10"><X size={20} /></button>
        </header>
        <div role="tablist" aria-label="Inbox" className="flex border-b border-white/10">
          {([["messages", "Messages", unread], ["reports", "Reports", open], ["flags", "Flagged by the game", flags.length]] as const).map(([id, label, n]) => (
            <button key={id} type="button" role="tab" aria-selected={tab === id} onClick={() => { playClick(); setTab(id); setAsk(""); }} className={`min-h-11 flex-1 px-2 text-lg leading-tight ${tab === id ? "bg-[#1a2c4a] text-white shadow-[inset_0_-3px_0_#fb7185]" : "text-slate-400 hover:text-white"}`}>{label} ({n})</button>
          ))}
        </div>
        <div className="min-h-0 flex-1 overflow-y-auto p-3 sm:p-4">
          {(error || note) && <p role={error || !note?.ok ? "alert" : "status"} className={`mb-3 ${error || !note?.ok ? "text-rose-300" : "text-emerald-300"}`}>{error || note?.text}</p>}
          {!data && !error && <p className="py-8 text-center text-slate-400">Checking the matches…</p>}
          {data && tab === "messages" && (messages.length === 0 ? <p className="py-8 text-center text-slate-400">No messages yet. The Season 1 champion&apos;s skin request will land here.</p> : <ul className="space-y-3">{messages.map((m) => (
            <li key={m.id} className={`border-2 bg-[#0f1c31] p-3 sm:p-4 ${m.done ? "border-white/15 opacity-60" : "border-amber-300/70"}`}>
              <div className="flex items-start gap-3">
                <CharacterPortrait characterId={m.characterId ?? "luffy"} size={56} className="shrink-0" />
                <div className="min-w-0 flex-1">
                  <p className="text-amber-200">SEASON {m.season} CHAMPION · CUSTOM SKIN</p>
                  <strong className="break-all text-xl font-normal text-white">{m.from}</strong><p className="text-slate-400">{when(m.sentAt)}</p>
                  <dl className="mt-3 grid gap-x-4 gap-y-1 sm:grid-cols-[auto_minmax(0,1fr)]">
                    {([["Wants", m.skin.kind === "self" ? "Themselves in the game" : "A character"], [m.skin.kind === "self" ? "Name" : "Character", m.skin.name], ["From", m.skin.from], ["Social media", m.skin.social], ["Details", m.skin.notes]] as const).filter(([, v]) => v).map(([k, v]) => <div key={k} className="contents"><dt className="text-slate-400">{k}</dt><dd className="whitespace-pre-wrap break-words text-lg leading-tight text-white">{k === "Social media" && /^https:\/\/[^\s]+$/i.test(v) ? <a href={v} target="_blank" rel="noopener noreferrer nofollow" className="text-cyan-200 underline">{v}</a> : v}</dd></div>)}
                  </dl>
                </div>
              </div>
              <div className="mt-3">{m.done ? <span className="text-emerald-300">Done</span> : <button type="button" disabled={!!busy} onClick={() => void act("messageDone", m.id, "Marked as done.")} className="rk-btn-muted h-9 px-3 text-base disabled:opacity-50">MARK DONE</button>}</div>
            </li>))}</ul>)}
          {data && tab === "flags" && <p className="mb-3 text-slate-400">Meeting the same opponent a lot never counts. Answers from Hint Tokens don&apos;t either.</p>}
          {data && tab === "flags" && (flags.length === 0 ? <p className="py-8 text-center text-slate-400">{data.checking ? "Checking the last 30 days of matches…" : data.checkFailed ? "The match check didn't finish. It will try again when you open this next." : "Nobody looks suspicious right now."}</p> : <ul className="space-y-3">{flags.map((f) => (
            <li key={f.accountId} className={`border bg-[#0f1c31] p-3 ${f.level === "high" ? "border-rose-400/60" : "border-amber-300/40"}`}>
              <div className="flex items-start gap-3">
                <CharacterPortrait characterId={f.characterId} size={48} className="shrink-0" />
                <div className="min-w-0 flex-1">
                  <p className="flex flex-wrap items-baseline gap-x-3"><strong className="break-all text-xl font-normal text-white">{f.username}</strong><span className={f.level === "high" ? "text-rose-300" : "text-amber-200"}>{f.level === "high" ? "Strong evidence of cheating" : "Worth a look, not proof"}</span></p>
                  <p className="text-slate-400">{f.points.toLocaleString("en-US")} RP · {f.matches} {f.matches === 1 ? "match" : "matches"} checked · last played {when(f.lastSeenAt)}</p>
                  <ul className="mt-2 list-disc space-y-0.5 pl-5">{f.reasons.map((r) => <li key={r.text}>{r.text}{r.proof && <ul className="mb-1 text-slate-400">{r.proof.map((p, i) => <li key={i} className="break-words">{p}</li>)}</ul>}</li>)}</ul>
                  {f.reports > 0 && <p className="mt-1 text-slate-400">Also reported by {f.reports} {f.reports === 1 ? "player" : "players"}.</p>}
                </div>
              </div>
              <div className="mt-3 flex flex-wrap items-center gap-2">{banUi(`f${f.accountId}`, f.accountId, f.username, f.banned)}
                {ask !== `f${f.accountId}` && <button type="button" disabled={!!busy} onClick={() => void act("clearFlag", f.accountId, `${f.username} is cleared. New matches are still checked.`)} className="rk-btn-muted h-9 px-3 text-base disabled:opacity-50">NOT CHEATING</button>}</div>
            </li>))}</ul>)}
          {data && tab === "reports" && (reports.length === 0 ? <p className="py-8 text-center text-slate-400">No reports yet.</p> : <ul className="space-y-3">{reports.map((r) => (
            <li key={r.id} className={`border border-white/15 bg-[#0f1c31] p-3 ${r.done ? "opacity-60" : ""}`}>
              <div className="flex items-start gap-3">
                <CharacterPortrait characterId={r.characterId} size={48} className="shrink-0" />
                <div className="min-w-0 flex-1">
                  <p className="flex flex-wrap items-baseline gap-x-3"><strong className="break-all text-xl font-normal text-white">{r.target}</strong>{!r.done && r.others > 0 && <span className="text-amber-200">{r.others} more {r.others === 1 ? "report" : "reports"}</span>}</p>
                  <p className="text-slate-400">Reported by <span className="break-all text-slate-200">{r.reporter}</span> · {when(r.createdAt)}</p>
                  <p className="mt-2 whitespace-pre-wrap break-words">{r.message || <span className="text-slate-400">No message.</span>}</p>
                </div>
              </div>
              <div className="mt-3 flex flex-wrap items-center gap-2">{r.done && !r.banned ? <span className="text-emerald-300">Done</span> : banUi(`r${r.id}`, r.targetId, r.target, r.banned)}
                {!r.done && ask !== `r${r.id}` && <button type="button" disabled={!!busy} onClick={() => void act("reportDone", r.id, "Report marked as done.")} className="rk-btn-muted h-9 px-3 text-base disabled:opacity-50">MARK DONE</button>}</div>
            </li>))}</ul>)}
        </div>
      </div>
    </div>, document.body);
}
