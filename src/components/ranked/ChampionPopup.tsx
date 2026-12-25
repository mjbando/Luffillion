"use client";
import { useCallback, useEffect, useRef, useState, type FormEvent } from "react";
import { createPortal } from "react-dom";
import { usePathname } from "next/navigation";
import { Check, X } from "lucide-react";
import { SKIN_LIMITS, type SkinRequest } from "@/lib/skin-request";
import { UPDATE_LIVE } from "@/lib/release";
import { voyageRequest } from "@/lib/voyage-client";
import { playAchievement, playChestBurst, playClick } from "@/lib/sound";
import "./champion.css";

const ART = "/badges/";
export interface SeasonPrize { ended: boolean; winner?: string | null; isWinner?: boolean; request?: SkinRequest | null }
/** Open the form again from anywhere, to change the request. */
export const OPEN_CHAMPION = "luffillion:champion";
/** Never in the middle of a battle or a timed question: only in the Ranked lobby, or before setting sail. */
export const calm = (path: string) => (path === "/ranked" ? !!document.querySelector(".rk-lobby") && !document.querySelector("[role=dialog], .rk-search") : path === "/" && !document.querySelector("dialog[open]") && [...document.querySelectorAll("button")].some((b) => /SET SAIL/.test(b.textContent ?? "")));

/** Greets whoever finished Season 1 at #1, once they come back, and asks which skin they want added to the game. */
export default function ChampionPopup() {
  const path = usePathname(), [prize, setPrize] = useState<SeasonPrize | null>(null), [open, setOpen] = useState(false), later = useRef(false);
  const load = useCallback(async () => { if (!UPDATE_LIVE) return; try { setPrize(await voyageRequest<SeasonPrize>("/api/ranked/season-prize")); } catch { /* asked again next visit */ } }, []);
  useEffect(() => {
    const id = window.setTimeout(() => void load(), 600), who = () => { later.current = false; setOpen(false); void load(); }, ask = () => { void load().then(() => setOpen(true)); };
    window.addEventListener("luffillion:session-changed", who); window.addEventListener(OPEN_CHAMPION, ask); return () => { window.clearTimeout(id); window.removeEventListener("luffillion:session-changed", who); window.removeEventListener(OPEN_CHAMPION, ask); };
  }, [load]);
  const due = !!prize?.isWinner && !prize.request;
  useEffect(() => { if (!due || open) return; const id = window.setInterval(() => { if (!later.current && calm(path)) setOpen(true); }, 900); return () => window.clearInterval(id); }, [due, open, path]);
  if (!open || !prize?.isWinner) return null;
  return createPortal(<Card prize={prize} onSaved={setPrize} onClose={() => { later.current = true; setOpen(false); }} />, document.body);
}

function Card({ prize, onSaved, onClose }: { prize: SeasonPrize; onSaved: (p: SeasonPrize) => void; onClose: () => void }) {
  const was = prize.request, [step, setStep] = useState<"hail" | "form" | "sent">(was ? "form" : "hail"), [f, setF] = useState<SkinRequest>(was ?? { kind: "character", name: "", from: "", social: "", notes: "" }), [busy, setBusy] = useState(false), [error, setError] = useState(""), box = useRef<HTMLDivElement>(null);
  useEffect(() => { if (step === "hail") playChestBurst(5); }, [step]);
  useEffect(() => { box.current?.focus(); const key = (e: KeyboardEvent) => { if (e.key === "Escape") onClose(); }; window.addEventListener("keydown", key); return () => window.removeEventListener("keydown", key); }, [onClose]);
  const put = (k: keyof SkinRequest) => (e: { target: { value: string } }) => { setF((x) => ({ ...x, [k]: e.target.value })); setError(""); }, self = f.kind === "self";
  async function send(e: FormEvent) { e.preventDefault(); if (busy) return; playClick(); setBusy(true); setError(""); try { const p = await voyageRequest<SeasonPrize>("/api/ranked/season-prize", "POST", f); playAchievement(); onSaved(p); setStep("sent"); } catch (x) { setError(x instanceof Error ? x.message : "It didn't send. Try again."); } finally { setBusy(false); } }
  const field = (k: "name" | "from" | "social", label: string, hint: string, extra: object = {}) => <label className="cp-field"><span>{label}</span><input value={f[k]} onChange={put(k)} maxLength={SKIN_LIMITS[k]} placeholder={hint} autoComplete="off" spellCheck={false} required {...extra} /></label>;
  return <div className="cp" data-step={step}><div className="cp-rays" aria-hidden="true" /><div className="cp-coins" aria-hidden="true">{Array.from({ length: 26 }, (_, i) => <i key={i} style={{ left: `${(i * 37) % 100}%`, animationDelay: `${-((i * 0.73) % 6)}s`, animationDuration: `${4 + (i % 5) * 0.7}s` }} />)}</div>
    <div ref={box} tabIndex={-1} role="dialog" aria-modal="true" aria-labelledby="cp-title" className="cp-card">
      <button type="button" className="cp-x" aria-label="Close" onClick={() => { playClick(); onClose(); }}><X size={22} /></button>
      <img className="cp-trophy" src={`${ART}champion-trophy.png`} alt="" width={104} height={112} draggable={false} />
      {step === "hail" && <><p className="cp-kick">SEASON 1 · CURSE OF DAVY JONES</p><h2 id="cp-title">You finished <b>#1</b></h2><p className="cp-text"><strong>{prize.winner}</strong>, nobody ranked higher than you. Your prize is a skin of your own, made for you and added to the game.</p><button type="button" className="cp-go" autoFocus onClick={() => { playClick(); setStep("form"); }}>CHOOSE MY SKIN</button><button type="button" className="cp-later" onClick={() => { playClick(); onClose(); }}>Later</button></>}
      {step === "form" && <form onSubmit={send}><h2 id="cp-title">Your skin</h2>
        <div className="cp-kind" role="group" aria-label="Who should the skin be?">{([["character", "A character", "From any show, movie or game"], ["self", "Myself", "You, as a pirate"]] as const).map(([k, t, d]) => <button key={k} type="button" aria-pressed={f.kind === k} onClick={() => { playClick(); setF((x) => ({ ...x, kind: k })); setError(""); }}><b>{t}</b><small>{d}</small></button>)}</div>
        {self ? <>{field("name", "Name on the skin", "What should we call you?")}{field("social", "Your social media", "A link or @name where we can see you")}</> : <>{field("name", "Character", "Who do you want?")}{field("from", "Where are they from?", "Show, movie, game…")}</>}
        <label className="cp-field"><span>Anything else? <em>Optional</em></span><textarea value={f.notes} onChange={put("notes")} maxLength={SKIN_LIMITS.notes} rows={3} placeholder={self ? "Hair, clothes, a weapon…" : "Which outfit or form, colours, a weapon…"} /></label>
        {error && <p role="alert" className="cp-error">{error}</p>}
        <button type="submit" className="cp-go" disabled={busy}>{busy ? "SENDING…" : was ? "UPDATE MY SKIN" : "SEND MY SKIN"}</button>
      </form>}
      {step === "sent" && <><span className="cp-seal" aria-hidden="true"><Check size={46} /></span><h2 id="cp-title">It&apos;s on its way!</h2><p className="cp-text">Your request is in the creator&apos;s inbox. You can still change it from the Ranked leaderboard.</p><button type="button" className="cp-go" autoFocus onClick={() => { playClick(); onClose(); }}>BACK TO THE GAME</button></>}
    </div></div>;
}
