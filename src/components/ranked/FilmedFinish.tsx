"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { FilmFinish } from "./finish/Finale";
import * as D from "./showdown/data";
import { SEASON2_WEARER } from "@/data/battle-pass";
import type { RankedMatchView } from "@/lib/ranked-types";

const FILMS = Object.values(D).flat().filter((f): f is D.Finish => !!f && typeof f === "object" && "film" in f);
const url = (f: string) => `/ranked/finishers/${f}`;
/** Pass captains need their finisher equipped; a celestial's comes with the captain. */
const filmFor = (who: string, victory?: string) => { const need = Object.keys(SEASON2_WEARER).find((v) => SEASON2_WEARER[v] === who); return !need || victory === need ? FILMS.find((f) => f.who === who) : undefined; };

/** Plays a Season II captain's own finisher when they win a battle that was watched to the end. */
export default function FilmedFinish({ match: m, muted, wait = false }: { match: RankedMatchView; muted: boolean; /** The battle's own ending is still on screen. */ wait?: boolean }) {
  const live = useRef(false), timer = useRef(0), [film, setFilm] = useState<D.Finish | null>(null), [ctx, setCtx] = useState<AudioContext | null>(null), done = useCallback(() => setFilm(null), [setFilm]);
  useEffect(() => {
    if (m.status === "active") { live.current = true; return; }
    if (!live.current || wait) return; live.current = false;
    if (m.result?.outcome !== "win") return;
    const f = filmFor(String(m.you.characterId), m.you.cosmetics?.victory); if (!f) return;
    timer.current = window.setTimeout(() => { try { const c = new AudioContext(); void c.resume(); setCtx(c); } catch { /* it plays in silence */ } setFilm(f); }, 900);
  }, [m, wait]);
  useEffect(() => () => window.clearTimeout(timer.current), []);
  useEffect(() => () => { void ctx?.close().catch(() => undefined); }, [ctx]);
  return film && <div className="rk-film"><FilmFinish film={film.film!} title={film.name} at={film.at ?? 12} url={url} ctx={ctx} muted={muted} done={done} /><button type="button" onClick={done}>SKIP</button></div>;
}
