"use client";
import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import { FilmFinish, warmFilm } from "./finish/Finale";
import * as D from "./showdown/data";
import { SEASON2_WEARER } from "@/data/battle-pass";
import { CREATOR_FILMS } from "@/lib/celestial-fruits";
import { RANKED_STARTING_LIVES } from "@/lib/ranked";
import type { RankedMatchView } from "@/lib/ranked-types";

const FILMS = Object.values(D).flat().filter((f): f is D.Finish => !!f && typeof f === "object" && "film" in f);
const url = (f: string) => `/ranked/finishers/${f}`;
/** Pass captains need their finisher equipped; a celestial's comes with the captain. */
const filmFor = (who: string, victory?: string) => { const need = Object.keys(SEASON2_WEARER).find((v) => SEASON2_WEARER[v] === who); return !need || victory === need ? FILMS.find((f) => f.who === who) : undefined; };

/** Plays a Season II captain's own finisher when they win a battle that was watched to the end. */
export default function FilmedFinish({ match: m, muted }: { match: RankedMatchView; muted: boolean; }) {
  const live = useRef(false), timer = useRef(0), [film, setFilm] = useState<D.Finish | null>(null), [ctx, setCtx] = useState<AudioContext | null>(null), done = useCallback(() => setFilm(null), [setFilm]);
  useEffect(() => {
    if (m.status === "active") { live.current = true; return; }
    if (!live.current) return; live.current = false;
    if (m.result?.outcome !== "win") return;
    const f = filmFor(String(m.you.characterId), m.you.cosmetics?.victory); if (!f) return;
    timer.current = window.setTimeout(() => { try { const c = new AudioContext(); void c.resume(); setCtx(c); } catch { /* it plays in silence */ } setFilm(f); }, 900);
  }, [m]);
  // Fetched once the rival has lost a life, so it is here by the time it is needed.
  const near = m.status === "active" && m.opponent.lives < RANKED_STARTING_LIVES ? filmFor(String(m.you.characterId), m.you.cosmetics?.victory)?.film : undefined;
  useEffect(() => { if (near) warmFilm(near, url); }, [near]);
  useEffect(() => () => window.clearTimeout(timer.current), []);
  useEffect(() => () => { void ctx?.close().catch(() => undefined); }, [ctx]);
  return film && <div className="rk-film"><FilmFinish film={film.film!} title={film.name} at={film.at ?? 12} url={url} ctx={ctx} muted={muted} done={done} /><button type="button" onClick={done}>SKIP</button></div>;
}

const knockoutFor = (who: string) => CREATOR_FILMS.some((c) => c.skin === who) ? FILMS.find((f) => f.who === who) : undefined;
/** True for captains whose film is the knockout itself. */
export const filmIsKnockout = (m: RankedMatchView) => !!knockoutFor(String(m.you.characterId));

/**
 * A creator's film is the knockout. The battle holds on its last moment while the film runs, with the rival still
 * standing, and comes back to them already down. If the film never played, the usual knockout is shown instead.
 */
export function useKnockoutFilm(m: RankedMatchView | null, muted: boolean): { match: RankedMatchView | null; holding: boolean; filmed: boolean; film: ReactNode } {
  const [before, keep] = useState<RankedMatchView | null>(null), [over, setOver] = useState<{ id: string; seen: boolean } | null>(null), [ctx, setCtx] = useState<AudioContext | null>(null), [on, setOn] = useState("");
  const f = m && m.gameMode === "classic" ? knockoutFor(String(m.you.characterId)) : undefined;
  if (f && m!.status === "active" && m !== before) keep(m);
  const holding = !!f && m!.status === "finished" && before?.id === m!.id && !!before.round && m!.result?.outcome === "win" && m!.result.reason === "knockout" && over?.id !== m!.id;
  const film = f?.film, fighting = !!f && m!.status === "active", id = m?.id ?? "";
  // It is fetched as the battle opens, so it is always here by the last blow.
  useEffect(() => { if (film && fighting) warmFilm(film, url); }, [film, fighting]);
  // Phones only allow sound that a tap asked for, so it is made ready while the captain is still answering.
  useEffect(() => { if (!fighting) return; let c: AudioContext | null = null; const tap = () => { try { c ??= new AudioContext(); void c.resume(); setCtx(c); } catch { /* it plays in silence */ } }; window.addEventListener("pointerdown", tap); window.addEventListener("keydown", tap); return () => { window.removeEventListener("pointerdown", tap); window.removeEventListener("keydown", tap); }; }, [fighting, id]);
  useEffect(() => () => { void ctx?.close().catch(() => undefined); }, [ctx]);
  // The winning answer gets a beat of its own before the lights go out.
  useEffect(() => { if (!holding) return; const t = window.setTimeout(() => setOn(id), 650); return () => window.clearTimeout(t); }, [holding, id]);
  const done = useCallback((seen: boolean) => setOver({ id, seen }), [id]);
  const pick = m?.lastReveal?.yourPick ?? null;
  return {
    match: holding ? { ...before!, round: { ...before!.round!, yourPick: before!.round!.yourPick ?? pick } } : m, holding, filmed: !!f && over?.id === id && over.seen,
    film: holding && on === id ? <div className="rk-film"><FilmFinish film={f!.film!} title={f!.name} at={f!.at ?? 12} url={url} ctx={ctx} muted={muted} done={done} /><button type="button" onClick={() => done(true)}>SKIP</button></div> : null,
  };
}
