"use client";
import dynamic from "next/dynamic";
import { useEffect, useState } from "react";
import { Bell, BellRing } from "lucide-react";
import { playClick } from "@/lib/sound";
import { keepFresh, look } from "./browser";
import "./remind-button.css";

const ReminderSheet = dynamic(() => import("./ReminderSheet"), { ssr: false });
/** The bell. It rings gold once reminders are on. */
export default function ReminderButton({ label = "REMIND ME", className = "" }: { label?: string; className?: string }) {
  const [open, setOpen] = useState(false), [on, setOn] = useState(false);
  useEffect(() => { let live = true; const ask = () => look().then((c) => { if (live) setOn(!!c); }, () => undefined), who = () => { void keepFresh().then(ask, () => undefined); }; void ask(); window.addEventListener("luffillion:session-changed", who); return () => { live = false; window.removeEventListener("luffillion:session-changed", who); }; }, []);
  return <><button type="button" className={`rb ${className}`} data-on={on || undefined} aria-haspopup="dialog" onClick={() => { playClick(); setOpen(true); }}>{on ? <BellRing size={18} aria-hidden="true" /> : <Bell size={18} aria-hidden="true" />}{on ? "REMINDERS ON" : label}</button>{open && <ReminderSheet onClose={() => setOpen(false)} onChange={setOn} />}</>;
}
