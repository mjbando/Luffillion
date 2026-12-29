"use client";
import { useCallback, useEffect, useState, type ReactNode } from "react";
import { FilmFinish, warmFilm } from "./finish/Finale";
import * as D from "./showdown/data";
import { CREATOR_FILMS } from "@/lib/celestial-fruits";
import { SEASON2_WEARER } from "@/data/battle-pass";
import type { RankedMatchView } from "@/lib/ranked-types";

const FILMS = Object.values(D).flat().filter((f): f is D.Finish => !!f && typeof f === "object" && "film" in f);
const url = (f: string) => `/ranked/finishers/${f}`;
/** Pass captains need their finisher equipped; a celestial's comes with the captain. */
const filmFor = (who: string, victory?: string, earned?: boolean) => { if (!earned && CREATOR_FILMS.some((f) => f.skin === who)) return undefined; const need = Object.keys(SEASON2_WEARER).find((v) => SEASON2_WEARER[v] === who); return !need || victory === need ? FILMS.find((f) => f.who === who) : undefined; };

/**
 * A captain's film is the knockout. The battle holds on its last moment while the film runs, with the rival still
 * standing, and comes back to them already down. If the film never played, the usual knockout is shown instead.
 */
export function useKnockoutFilm(m: RankedMatchView | null, muted: boolean): { match: RankedMatchView | null; holding: boolean; filmed: boolean; film: ReactNode } {
  const [before, keep] = useState<RankedMatchView | null>(null), [over, setOver] = useState<{ id: string; seen: boolean } | null>(null), [ctx, setCtx] = useState<AudioContext | null>(null), [on, setOn] = useState("");
  const f = m && m.gameMode === "classic" ? filmFor(String(m.you.characterId), m.you.cosmetics?.victory, m.you.cosmetics?.creatorFilm) : undefined;
  if (f && m!.status === "active" && m !== before) keep(m);
  const holding = !!f && m!.status === "finished" && before?.id === m!.id && !!before.round && m!.result?.outcome === "win" && over?.id !== m!.id;
  const film = f?.film, fighting = !!f && m!.status === "active", id = m?.id ?? "";
  // It is fetched as the battle opens, so it is always here by the last blow.
  useEffect(() => { if (film && fighting) warmFilm(film, url); }, [film, fighting]);
  // Phones only allow sound that a tap asked for, so it is made ready while the captain is still answering.
  useEffect(() => { if (!fighting) return; let c: AudioContext | null = null; const tap = () => { try { c ??= new AudioContext(); void c.resume(); setCtx(c); } catch { /* it plays in silence */ } }; window.addEventListener("pointerdown", tap); window.addEventListener("keydown", tap); return () => { window.removeEventListener("pointerdown", tap); window.removeEventListener("keydown", tap); }; }, [fighting, id]);
  useEffect(() => () => { void ctx?.close().catch(() => undefined); }, [ctx]);
  // The winning answer gets a beat of its own before the lights go out.
  useEffect(() => { if (!holding) return; const t = window.setTimeout(() => { setCtx((c) => { if (c) return c; try { const n = new AudioContext(); void n.resume(); return n; } catch { return null; } }); setOn(id); }, 650); return () => window.clearTimeout(t); }, [holding, id]);
  const done = useCallback((seen: boolean) => setOver({ id, seen }), [id]);
  const pick = m?.lastReveal?.yourPick ?? null;
  return {
    match: holding ? { ...before!, round: { ...before!.round!, yourPick: before!.round!.yourPick ?? pick } } : m, holding, filmed: !!f && over?.id === id && over.seen,
    film: holding && on === id ? <div className="rk-film"><FilmFinish film={f!.film!} title={f!.name} at={f!.at ?? 12} url={url} ctx={ctx} muted={muted} done={done} /><button type="button" onClick={() => done(true)}>SKIP</button></div> : null,
  };
}
