"use client";
import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { CalendarPlus, X } from "lucide-react";
import { COLOSSEUM_SCHEDULED_START_ISO } from "@/lib/colosseum";
import { DEFAULT_CHOICE, type ReminderChoice } from "@/lib/reminders";
import { playAchievement, playClick } from "@/lib/sound";
import { When } from "../LocalTime";
import { can, look, turnOff, turnOn, type Can } from "./browser";
import "./remind.css";

const clock = (h: number) => `${h % 12 || 12} ${h < 12 ? "AM" : "PM"}`;
/** Two switches and an hour. Where a website can't send reminders, the same things go into the calendar instead. */
export default function ReminderSheet({ onClose, onChange }: { onClose: () => void; onChange?: (on: boolean) => void }) {
  const [way] = useState<Can>(() => can()), [c, setC] = useState<ReminderChoice>(DEFAULT_CHOICE), [on, setOn] = useState(false), [busy, setBusy] = useState(false), [ok, setOk] = useState(""), [bad, setBad] = useState(""), [soon] = useState(() => Date.now() < Date.parse(COLOSSEUM_SCHEDULED_START_ISO)), box = useRef<HTMLDivElement>(null), close = useRef(onClose);
  useEffect(() => { close.current = onClose; });
  useEffect(() => { const from = document.activeElement as HTMLElement | null, was = document.body.style.overflow; document.body.style.overflow = "hidden"; box.current?.focus(); const key = (e: KeyboardEvent) => { if (e.key === "Escape") { e.stopPropagation(); close.current(); } }; window.addEventListener("keydown", key, true); return () => { document.body.style.overflow = was; window.removeEventListener("keydown", key, true); from?.focus?.({ preventScroll: true }); }; }, []);
  useEffect(() => { let live = true; look().then((r) => { if (live && r) { setC(r); setOn(true); } }, () => undefined); return () => { live = false; }; }, []);
  const put = (p: Partial<ReminderChoice>) => { playClick(); setC((x) => ({ ...x, ...p })); setOk(""); setBad(""); };
  async function save(off = false) {
    if (busy) return; playClick(); setBusy(true); setOk(""); setBad("");
    try { if (off) { await turnOff(); setOn(false); onChange?.(false); setOk("Reminders are off."); } else { setC(await turnOn(c)); setOn(true); onChange?.(true); playAchievement(); setOk("You're set. We'll ring the bell."); } }
    catch (e) { setBad(e instanceof Error ? e.message : "That didn't work. Try again."); } finally { setBusy(false); }
  }
  const push = way === "push";
  return createPortal(<div className="rm" onMouseDown={(e) => { if (e.target === e.currentTarget) onClose(); }}><div ref={box} className="rm-box" role="dialog" aria-modal="true" aria-labelledby="rm-title" tabIndex={-1}>
    <button type="button" className="rm-x" aria-label="Close" onClick={() => { playClick(); onClose(); }}><X size={20} /></button><div className="rm-art" aria-hidden="true" />
    <div className="rm-in"><h2 id="rm-title">{on ? "YOUR REMINDERS" : "RING THE BELL"}</h2><p>{push ? "Get a nudge when there is something to play." : way === "blocked" ? "Notifications are blocked for Luffillion. You can allow them in your browser's settings, or use your calendar." : way === "home-screen" ? "On iPhone and iPad, reminders work once Luffillion is on your Home Screen:" : "This browser can't take reminders from a website, but your calendar can."}</p>
      {way === "home-screen" && <ol className="rm-steps"><li><b>1</b>Tap the Share button in Safari</li><li><b>2</b>Choose Add to Home Screen</li><li><b>3</b>Open Luffillion from there and come back to this bell</li></ol>}
      {push && <><label className="rm-row"><input type="checkbox" role="switch" checked={c.voyage} onChange={(e) => put({ voyage: e.target.checked })} /><i aria-hidden="true" /><span><b>Daily voyage</b><small>Only on days you haven&apos;t played yet</small></span></label>
        {c.voyage && <label className="rm-hour"><span>Remind me at</span><select value={c.hour} onChange={(e) => put({ hour: Number(e.target.value) })}>{Array.from({ length: 24 }, (_, h) => <option key={h} value={h}>{clock(h)}</option>)}</select><span>my time</span></label>}
        <label className="rm-row"><input type="checkbox" role="switch" checked={c.tournaments} onChange={(e) => put({ tournaments: e.target.checked })} /><i aria-hidden="true" /><span><b>Tournaments</b><small>When one is about to open, when the finals start, and who won</small></span></label>
        <button type="button" className="rm-go" disabled={busy || (!c.voyage && !c.tournaments)} onClick={() => void save()}>{busy ? "ONE MOMENT…" : on ? "SAVE" : "TURN ON"}</button>{on && <button type="button" className="rm-off" disabled={busy} onClick={() => void save(true)}>Turn reminders off</button>}</>}
      {!push && <p className="rm-or">{way === "home-screen" ? "Or put it in your calendar" : "Add to your calendar"}</p>}
      {push && soon && <p className="rm-or">Or put it in your calendar</p>}
      <div className="rm-cal">{soon && <a href="/calendar/corrida.ics" onClick={playClick}><CalendarPlus size={19} aria-hidden="true" /><span><b>The Grand Corrida</b><small><When at={COLOSSEUM_SCHEDULED_START_ISO} /></small></span></a>}
        {!push && <div className="rm-daily"><a href={`/calendar/voyage.ics?h=${c.hour}`} onClick={playClick}><CalendarPlus size={19} aria-hidden="true" /><span><b>Daily voyage</b><small>Every day at {clock(c.hour)}</small></span></a><select aria-label="Hour for the daily voyage" value={c.hour} onChange={(e) => put({ hour: Number(e.target.value) })}>{Array.from({ length: 24 }, (_, h) => <option key={h} value={h}>{clock(h)}</option>)}</select></div>}</div>
      <p className="rm-say" role={bad ? "alert" : "status"} data-bad={!!bad || undefined}>{bad || ok}</p></div></div></div>, document.body);
}
