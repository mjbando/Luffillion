"use client";
import { useEffect, useRef, useState } from "react";
import type { RankedMatchView } from "@/lib/ranked-types";
import type { ArenaReport } from "@/lib/ranked-vote";
import { voyageRequest } from "@/lib/voyage-client";

const PAGE = { showdown: "showdown", davyback: "davy-back", roulette: "roulette" } as const;
/** Where the arena pages are kept. */
const BASE = "/arena/";
/** What an arena page is told about the match. It opens straight on the fight: nobody is asked to pick anything. */
export interface ArenaMatch { you: { name: string; character: string }; foe: { name: string; character: string; skill: number; finisher?: string }; muted: boolean; /** Set when the rival is another captain: the match both screens share. */ link?: string; finisher?: string; /** Hint tokens the captain has. */ hints?: number }

/** Runs one of the bigger battles on its own page, then hands its result back to the match. */
export default function ArenaFrame({ match, open, loadAt, skill, muted, error, onResult, onForfeit, onOpen }: { /** The fight is on screen. */ onOpen: (id: string) => void; match: RankedMatchView; /** False while the vote is still in front of it. */ open: boolean; /** Not loaded before this moment, so the coin never stutters. */ loadAt: number; skill: number; muted: boolean; error: string; onResult: (r: ArenaReport) => void; onForfeit: () => void }) {
  const id = match.id, frame = useRef<HTMLIFrameElement>(null), done = useRef(false), cb = useRef({ onResult, onForfeit });
  const [src] = useState(() => { const m: ArenaMatch = { you: { name: match.you.username, character: match.you.characterId }, foe: { name: match.opponent.username.replace(/^Bot · /, ""), character: match.opponent.characterId, skill, finisher: match.opponent.cosmetics?.victory }, muted, ...(match.mode === "bot" ? {} : { link: id }), finisher: match.you.cosmetics?.victory, hints: match.you.hintTokens ?? 0 }; return `${BASE}${PAGE[match.gameMode as keyof typeof PAGE]}.html#${open ? "" : "hold=1&"}m=${encodeURIComponent(JSON.stringify(m))}`; });
  const [due, setDue] = useState(open), show = open || due, ready = useRef(open);
  useEffect(() => { if (show) return; const id = window.setTimeout(() => setDue(true), Math.max(0, loadAt - Date.now())); return () => window.clearTimeout(id); }, [show, loadAt]);
  useEffect(() => { ready.current = open; if (open) { frame.current?.contentWindow?.postMessage({ arena: "go" }, "*"); frame.current?.contentWindow?.focus(); } }, [open]);
  useEffect(() => { if (open) onOpen(id); }, [open, onOpen, id]);
  useEffect(() => { cb.current = { onResult, onForfeit }; }, [onResult, onForfeit]);
  useEffect(() => {
    const hear = (e: MessageEvent) => { if (e.source !== frame.current?.contentWindow || done.current) return; const d = e.data as { arena?: "end" | "quit" | "here" | "hint"; report?: ArenaReport }, page = frame.current?.contentWindow; if (d?.arena === "hint") { voyageRequest<{ hintTokens: number }>("/api/battle-pass", "POST", { action: "use_hint", mode: "ranked", matchId: id }).then((r) => { page?.postMessage({ arena: "hint", left: r.hintTokens }, "*"); window.dispatchEvent(new Event("luffillion:pass-updated")); }, (x: unknown) => page?.postMessage({ arena: "hint", error: x instanceof Error ? x.message : "The hint didn't work. Try again." }, "*")); return; } if (d?.arena === "here") { if (ready.current) frame.current.contentWindow?.postMessage({ arena: "go" }, "*"); } else if (d?.arena === "end" && d.report) { done.current = true; cb.current.onResult(d.report); } else if (d?.arena === "quit") { done.current = true; cb.current.onForfeit(); } };
    window.addEventListener("message", hear); document.body.style.overflow = "hidden"; return () => { window.removeEventListener("message", hear); document.body.style.overflow = ""; };
  }, [id]);
  return <main aria-hidden={!open || undefined} style={{ position: "fixed", inset: 0, background: "#080a26", zIndex: open ? 60 : 1 }}>{show && <iframe ref={frame} src={src} title="Ranked battle" allow="autoplay; fullscreen" onLoad={() => { if (ready.current) frame.current?.contentWindow?.focus(); }} style={{ width: "100%", height: "100%", border: 0, display: "block" }} />}{error && <p role="alert" style={{ position: "absolute", left: 16, right: 16, bottom: 16, padding: 12, background: "#5a1622", color: "#fff", textAlign: "center" }}>{error}</p>}</main>;
}
