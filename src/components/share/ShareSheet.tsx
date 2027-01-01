"use client";
import "@/app/ranked/void-sprites.css";
import "@/app/ranked/void-celestials.css";
import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Copy, Download, Share2, X } from "lucide-react";
import { playAchievement, playClick } from "@/lib/sound";
import { cardText, paintCard, type Card } from "./card";
import "./share.css";

const LINK = "https://luffillion.com";
/** The picture, ready to post: share it straight from a phone, save it, or copy the words. */
export default function ShareSheet({ card, onClose }: { card: Card; onClose: () => void }) {
  const box = useRef<HTMLDivElement>(null), close = useRef(onClose), [hidden, setHidden] = useState(card.kind === "find" && card.today), [pic, setPic] = useState<{ url: string; file: File } | null>(null), [note, setNote] = useState(""), [failed, setFailed] = useState(false);
  useEffect(() => { close.current = onClose; });
  useEffect(() => { const from = document.activeElement as HTMLElement | null, was = document.body.style.overflow; document.body.style.overflow = "hidden"; box.current?.focus(); const key = (e: KeyboardEvent) => { if (e.key === "Escape") { e.stopPropagation(); close.current(); } }; window.addEventListener("keydown", key, true); return () => { document.body.style.overflow = was; window.removeEventListener("keydown", key, true); from?.focus?.({ preventScroll: true }); }; }, []);
  useEffect(() => {
    let live = true, made = ""; const c = document.createElement("canvas");
    paintCard(c, card, hidden).then(() => c.toBlob((b) => { if (!b || !live) return; made = URL.createObjectURL(b); setPic({ url: made, file: new File([b], `luffillion-${card.kind}.png`, { type: "image/png" }) }); setFailed(false); }, "image/png"), () => { if (live) setFailed(true); });
    return () => { live = false; if (made) URL.revokeObjectURL(made); };
  }, [card, hidden]);
  const text = cardText(card, hidden);
  function save() { if (!pic) return; playClick(); const a = document.createElement("a"); a.href = pic.url; a.download = pic.file.name; a.click(); setNote("Saved. Check your photos or downloads."); }
  async function send() {
    if (!pic) return; playClick(); const all = { files: [pic.file], text: `${text} ${LINK}` };
    try { if (navigator.canShare?.(all)) { await navigator.share(all); playAchievement(); setNote("Shared!"); return; } if (typeof navigator.share === "function") { await navigator.share({ text, url: LINK }); setNote("Shared!"); return; } } catch (e) { if (e instanceof Error && e.name === "AbortError") return; }
    save();
  }
  async function copy() { playClick(); try { await navigator.clipboard.writeText(`${text} ${LINK}`); setNote("Copied!"); } catch { setNote("Your browser didn't allow copying."); } }
  return createPortal(<div className="sh" onMouseDown={(e) => { if (e.target === e.currentTarget) onClose(); }}><div ref={box} className="sh-box" role="dialog" aria-modal="true" aria-label="Share card" tabIndex={-1}>
    <button type="button" className="sh-x" aria-label="Close" onClick={() => { playClick(); onClose(); }}><X size={20} /></button>
    {/* eslint-disable-next-line @next/next/no-img-element -- painted on this page a moment ago */}
    <div className="sh-pic" data-ready={!!pic || undefined}>{pic ? <img src={pic.url} alt={text} /> : <p role="status">{failed ? "The picture didn't come out. Close this and try again." : "Painting your card…"}</p>}</div>
    {card.kind === "find" && card.today && <label className="sh-hide"><input type="checkbox" checked={hidden} onChange={(e) => { playClick(); setHidden(e.target.checked); }} /><span>Hide my answer, so nobody gets spoiled today</span></label>}
    <div className="sh-go"><button type="button" className="is-gold" disabled={!pic} onClick={() => void send()}><Share2 size={19} /> SHARE</button><button type="button" disabled={!pic} onClick={save}><Download size={19} /> SAVE</button><button type="button" onClick={() => void copy()}><Copy size={19} /> COPY TEXT</button></div>
    <p className="sh-note" role="status">{note}</p></div></div>, document.body);
}
