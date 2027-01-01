"use client";
import dynamic from "next/dynamic";
import { useEffect, useRef, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import { COLOSSEUM_DURATION_MS, COLOSSEUM_SCHEDULED_START_ISO, type ColosseumView } from "@/lib/colosseum";
import { RANKED_MAINTENANCE, UPDATE_LIVE } from "@/lib/release";
import { calm } from "../ChampionPopup";
import { KEY, save, saved } from "./useCorrida";

const Moment = dynamic(() => import("./FinalsMoment"), { ssr: false });
/** Nobody is asked outside the days the tournament is on, whenever its hours are moved to. */
const near = (now: number) => { const t = Date.parse(COLOSSEUM_SCHEDULED_START_ISO); return now > t && now < t + COLOSSEUM_DURATION_MS; };

/** Catches a finalist wherever they open the game. In the lobby the arena does it by itself. Shown once, and never during a battle or a timed question. */
export default function FinalsPopup() {
  const path = usePathname(), router = useRouter(), [event, setEvent] = useState<ColosseumView | null>(null), [open, setOpen] = useState(false), off = useRef(false), [ahead, setAhead] = useState(0);
  const elsewhere = path !== "/ranked";
  useEffect(() => {
    if (!UPDATE_LIVE || RANKED_MAINTENANCE || !elsewhere) return; let live = true;
    const ask = async () => {
      if (off.current || !near(Date.now())) return;
      try {
        const r = await fetch("/api/ranked/colosseum", { credentials: "same-origin" }); if (!r.ok || !live) return; const v = (await r.json()) as ColosseumView, said = Date.parse(r.headers.get("date") ?? ""); if (said) setAhead(said - Date.now());
        setEvent(v.status === "active" && v.stage === 2 && v.you?.finalist && v.captain && saved(KEY.finals) !== `${v.startsAt}|${v.captain.username}` ? v : null);
      } catch { /* asked again on the next visit */ }
    };
    const first = window.setTimeout(() => void ask(), 900), back = () => { if (document.visibilityState === "visible") void ask(); }, who = () => { off.current = false; setOpen(false); void ask(); };
    document.addEventListener("visibilitychange", back); window.addEventListener("luffillion:session-changed", who);
    return () => { live = false; window.clearTimeout(first); document.removeEventListener("visibilitychange", back); window.removeEventListener("luffillion:session-changed", who); };
  }, [elsewhere]);
  useEffect(() => { if (!event || open || !elsewhere) return; const id = window.setInterval(() => { if (!off.current && calm(path) && !document.querySelector(".cp, .cd-full")) setOpen(true); }, 700); return () => window.clearInterval(id); }, [event, open, path, elsewhere]);
  if (!open || !event?.you || !event.captain || !elsewhere) return null;
  const seen = () => { off.current = true; save(KEY.finals, `${event.startsAt}|${event.captain!.username}`); save(KEY.door, `${event.startsAt}|${event.captain!.username}`); setOpen(false); };
  return <Moment event={event} offset={ahead} go={() => { seen(); router.push("/ranked"); }} later={seen} />;
}
