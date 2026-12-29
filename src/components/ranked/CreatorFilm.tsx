"use client";
import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { FilmFinish } from "./finish/Finale";

const url = (f: string) => `/ranked/finishers/${f}`;
/** A creator watches their own victory animation outside a match. */
export default function CreatorFilm({ film, onClose }: { film: { film: string; name: string; at: number }; onClose: () => void }) {
  const [sound, setSound] = useState<{ ctx: AudioContext | null } | null>(null);
  useEffect(() => { let ctx: AudioContext | null = null; try { ctx = new AudioContext(); void ctx.resume(); } catch { /* it plays in silence */ } const id = window.setTimeout(() => setSound({ ctx }), 0); return () => { window.clearTimeout(id); void ctx?.close().catch(() => undefined); }; }, []);
  useEffect(() => { const key = (e: KeyboardEvent) => { if (e.key === "Escape") { e.stopImmediatePropagation(); onClose(); } }; window.addEventListener("keydown", key, true); return () => window.removeEventListener("keydown", key, true); }, [onClose]);
  return createPortal(<div className="rk-film" role="dialog" aria-modal="true" aria-label={film.name}>{sound && <FilmFinish film={film.film} title={film.name} at={film.at} url={url} ctx={sound.ctx} muted={false} done={onClose} />}<button type="button" autoFocus onClick={onClose}>CLOSE</button></div>, document.body);
}
