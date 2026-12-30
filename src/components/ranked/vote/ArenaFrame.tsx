"use client";
import { useEffect, useRef, useState } from "react";
import type { RankedMatchView } from "@/lib/ranked-types";
import type { ArenaReport } from "@/lib/ranked-vote";
import type { WonFruit } from "@/lib/celestial-fruits";
import { voyageRequest } from "@/lib/voyage-client";
import { useLoading } from "../../loading/LoadingGate";

const PAGE = { showdown: "showdown", davyback: "davy-back", roulette: "roulette" } as const;
/** Where the arena pages are kept. */
const BASE = "/arena/";
/** What an arena page is told about the match. It opens straight on the fight: nobody is asked to pick anything. */
export interface ArenaMatch { you: { name: string; character: string; film?: boolean; fruits?: WonFruit[] }; foe: { name: string; character: string; skill: number; film?: boolean; finisher?: string; fruits?: WonFruit[] }; muted: boolean; /** Set when the rival is another captain: the match both screens share. */ link?: string; /** Davy Back Fight: the five pirates each captain brought. */ crews?: { you: string[]; foe: string[] }; /** Devil Fruit Roulette: the fruits each captain can spin. */ bags?: { you: string[]; foe: string[] }; finisher?: string; /** Hint tokens the captain has. */ hints?: number }

/** Runs one of the bigger battles on its own page, then hands its result back to the match. */
export default function ArenaFrame({ match, open, loadAt, skill, muted, error, onResult, onForfeit, onOpen }: { /** The fight is on screen. */ onOpen: (id: string) => void; match: RankedMatchView; /** False while the vote is still in front of it. */ open: boolean; /** Not loaded before this moment, so the coin never stutters. */ loadAt: number; skill: number; muted: boolean; error: string; onResult: (r: ArenaReport) => Promise<boolean | number>; /** Settles to false when it didn't go through. */ onForfeit: () => Promise<boolean> }) {
  const id = match.id, frame = useRef<HTMLIFrameElement>(null), done = useRef(false), cb = useRef({ onResult, onForfeit, onOpen });
  // A result ends play, but the server may still be checking it. Never turn
  // a rejected result into a forfeit or let another frame message replace it.
  const key = `ranked:bot-result:${id}:${match.youRole}`;
  const [saved] = useState<ArenaReport | null>(() => {
    if (match.mode !== "bot" || match.status !== "active") return null;
    try {
      const report = JSON.parse(sessionStorage.getItem(key) ?? "null");
      return typeof report?.won === "boolean" ? report : null;
    } catch { return null; }
  });
  const pending = useRef<ArenaReport | null>(saved);
  const [canResume, setCanResume] = useState(!!saved);
  const sending = useRef(false);
  const [phase, setPhase] = useState<"playing" | "sending" | "waiting" | "failed" | "sent">(saved ? "sending" : "playing");
  const [retryAt, setRetryAt] = useState(0);
  const [seconds, setSeconds] = useState(0);
  async function submitResult() {
    if (!pending.current || sending.current) return;
    sending.current = true;
    if (match.mode === "bot") {
      try { sessionStorage.setItem(key, JSON.stringify(pending.current)); setCanResume(true); }
      catch { setCanResume(false); }
    }
    setPhase("sending");
    try {
      const result = await cb.current.onResult(pending.current);
      if (typeof result === "number" && result > 0) {
        setSeconds(Math.ceil(result / 1000));
        setRetryAt(Date.now() + result + 150);
        setPhase("waiting");
      } else if (result === true) {
        pending.current = null;
        try { sessionStorage.removeItem(key); } catch { /* Storage can be disabled. */ }
        setPhase("sent");
      } else setPhase("failed");
    } catch {
      setPhase("failed");
    } finally {
      sending.current = false;
    }
  }
  useEffect(() => {
    if (saved && !done.current) {
      done.current = true;
      void submitResult();
    }
  }, [saved]);
  useEffect(() => {
    if (phase !== "waiting") return;
    const interval = window.setInterval(() => setSeconds(Math.max(0, Math.ceil((retryAt - Date.now()) / 1000))), 1000);
    const timer = window.setTimeout(() => void submitResult(), Math.max(0, retryAt - Date.now()));
    return () => { window.clearInterval(interval); window.clearTimeout(timer); };
  }, [phase, retryAt]);
  const [src] = useState(() => { const m: ArenaMatch = { you: { name: match.you.username, character: match.you.characterId, film: match.you.cosmetics?.creatorFilm, fruits: match.you.fruits }, foe: { name: match.opponent.username.replace(/^Bot · /, ""), character: match.opponent.characterId, film: match.opponent.cosmetics?.creatorFilm, skill, finisher: match.opponent.cosmetics?.victory, fruits: match.opponent.fruits }, muted, ...(match.mode === "bot" ? {} : { link: id }), ...(match.decks ? { crews: { you: match.decks.you.pirates, foe: match.decks.foe.pirates } } : {}), ...(match.bags ? { bags: { you: match.bags.you.fruits, foe: match.bags.foe.fruits } } : {}), finisher: match.you.cosmetics?.victory, hints: match.you.hintTokens ?? 0 }; return `${BASE}${PAGE[match.gameMode as keyof typeof PAGE]}.html#${open ? "" : "hold=1&"}m=${encodeURIComponent(JSON.stringify(m))}`; });
  const [due, setDue] = useState(open), show = open || due, ready = useRef(open), [slow, setSlow] = useState(false), [up, setUp] = useState(false);
  // Usually everything is here before the vote ends. If it isn't, the wait gets the loading screen, which gives way the moment the count can start.
  useLoading(phase === "playing" && open && slow && !up, match.gameMode as keyof typeof PAGE, true);
  useEffect(() => { if (!open) return; const a = window.setTimeout(() => setSlow(true), 260), b = window.setTimeout(() => setUp(true), 9000); return () => { window.clearTimeout(a); window.clearTimeout(b); }; }, [open]);
  useEffect(() => { if (show) return; const id = window.setTimeout(() => setDue(true), Math.max(0, loadAt - Date.now())); return () => window.clearTimeout(id); }, [show, loadAt]);
  useEffect(() => { ready.current = open; if (open) { frame.current?.contentWindow?.postMessage({ arena: "go" }, "*"); frame.current?.contentWindow?.focus(); } }, [open]);
  useEffect(() => { if (open) onOpen(id); }, [open, onOpen, id]);
  useEffect(() => { cb.current = { onResult, onForfeit, onOpen }; }, [onResult, onForfeit, onOpen]);
  useEffect(() => {
    const hear = (e: MessageEvent) => { if (e.source !== frame.current?.contentWindow || done.current) return; const d = e.data as { arena?: "end" | "quit" | "here" | "hint" | "ready" | "lost"; report?: ArenaReport }, page = frame.current?.contentWindow; if (d?.arena === "ready") { setUp(true); return; } if (d?.arena === "lost") { setUp(true); cb.current.onOpen(""); return; } if (d?.arena === "hint") { voyageRequest<{ hintTokens: number }>("/api/battle-pass", "POST", { action: "use_hint", mode: "ranked", matchId: id }).then((r) => { page?.postMessage({ arena: "hint", left: r.hintTokens }, "*"); window.dispatchEvent(new Event("luffillion:pass-updated")); }, (x: unknown) => page?.postMessage({ arena: "hint", error: x instanceof Error ? x.message : "The hint didn't work. Try again." }, "*")); return; } if (d?.arena === "here") { if (ready.current) frame.current.contentWindow?.postMessage({ arena: "go" }, "*"); } else if (d?.arena === "end" && d.report) { done.current = true; pending.current = d.report; void submitResult(); } else if (d?.arena === "quit") { done.current = true; void cb.current.onForfeit().then((ok) => { if (!ok) done.current = false; }); } };
    window.addEventListener("message", hear); document.body.style.overflow = "hidden"; return () => { window.removeEventListener("message", hear); document.body.style.overflow = ""; };
  }, [id]);
  return <main aria-hidden={!open || undefined} style={{ position: "fixed", inset: 0, background: "#080a26", zIndex: open ? 60 : 1 }}>{show && !saved && <iframe ref={frame} src={src} title="Ranked battle" allow="autoplay; fullscreen" onLoad={() => { if (ready.current) frame.current?.contentWindow?.focus(); }} style={{ width: "100%", height: "100%", border: 0, display: "block" }} />}{phase !== "playing" ? (
    <section style={{ position: "absolute", inset: 0, display: "grid", placeItems: "center", background: "#05091ccd", overflowY: "auto", padding: 16 }}>
      <div style={{ width: "min(100%, 400px)", background: "#101932", color: "#fff", border: "2px solid #f4bd58", borderRadius: 14, padding: 22, textAlign: "center" }}>
        <h2 style={{ fontWeight: 700, color: "#ffe49a", fontSize: 22 }}>Battle complete</h2>
        <p role="status" style={{ margin: "12px 0" }}>{phase === "waiting" ? `Checking your result. Retrying automatically in ${seconds}s.`
          : phase === "failed" ? error || "Couldn’t confirm your result."
          : phase === "sent" ? "Result sent. Waiting for the final score." : "Sending your result…"}</p>
        {phase === "failed" && <button type="button" onClick={() => void submitResult()} style={{ background: "#ffcd65", color: "#12182e", padding: "10px 16px", borderRadius: 8, fontWeight: 700 }}>Retry result</button>}
        <p style={{ marginTop: 14, fontSize: 14 }}>{canResume ? "If you leave, reopen Ranked in this tab to finish saving." : "Keep this tab open until your score is confirmed."}</p>
        <a href="/" target={canResume ? "_self" : "_blank"} rel="noopener noreferrer" style={{ display: "inline-block", padding: 12, textDecoration: "underline" }}>{canResume ? "Return home" : "Open home in a new tab"}</a>
      </div>
    </section>
  ) : error && <p role="alert" style={{ position: "absolute", left: 16, right: 16, bottom: 16, padding: 12, background: "#5a1622", color: "#fff", textAlign: "center" }}>{error}</p>}</main>;
}
