"use client";
import { useEffect, useRef, useState, type CSSProperties } from "react";
import { onBeat } from "./audio";
import type { Act, Arena, Star } from "./scene";

export interface CorridaStageProps {
  act: Act;
  /** Who stands in the ring. Left out behind a fight. */ captain?: string | null; name?: string;
  leaders?: readonly Star[]; searching?: boolean;
  /** Pixels at the bottom that something else covers. */ inset?: number; /** The same at each side. */ side?: number;
  /** Behind a fight: no captain, no golden frames. */ plain?: boolean;
  /** Full speed for the big scenes; the rest of the time half is plenty and spares the battery. */ show?: boolean;
  /** Changes whenever something lands: the crowd and the sky answer. */ hit?: { key: string; side: number; big?: boolean } | null;
  onReady?: (a: Arena) => void; className?: string; style?: CSSProperties;
}
/** The living arena. It sleeps whenever nobody can see it. */
export default function CorridaStage({ act, captain, name = "", leaders, searching = false, inset = 0, side = 0, plain = false, show = false, hit, onReady, className = "", style }: CorridaStageProps) {
  const box = useRef<HTMLDivElement>(null), wrap = useRef<HTMLDivElement>(null), scene = useRef<Arena | null>(null), first = useRef({ act, inset, plain, onReady, show });
  const [up, setUp] = useState(0);
  useEffect(() => {
    // The scene draws as soon as it is read, so the server must never see it. It comes in by itself, once a page shows it.
    let gone = false, off = () => undefined as void;
    void import("./scene").then(({ Arena }) => {
      if (gone || !wrap.current || !box.current) return;
      // A stopped stage gives its canvas up for good, so every start brings two new ones.
      const o = first.current, el = wrap.current, bg = document.createElement("canvas"), fg = document.createElement("canvas"); el.replaceChildren(bg, fg); const s = new Arena(el, bg, fg);
      scene.current = s; s.inset = o.inset; s.plain = o.plain; s.statues = !o.plain; s.setAct(o.act); s.slowAt = o.show ? 0.03 : 0.052; s.size(); if (!s.stage) box.current.classList.add("no-gl");
      if (!o.plain) onBeat((bpm, inS) => { s.bpm = bpm; s.musicAt = performance.now() / 1000 + inS; });
      let raf = 0, last = performance.now(), seen = true; const gap = o.show ? 0 : 1000 / 32;
      const loop = (n: number) => { raf = requestAnimationFrame(loop); if (!seen || document.hidden) { last = n; return; } if (n - last < gap - 3) return; const dt = Math.min(0.2, Math.max(0, (n - last) / 1000)); last = n; s.frame(dt, n / 1000); }; raf = requestAnimationFrame(loop);
      const eye = new IntersectionObserver(([e]) => { seen = e.isIntersecting; }, { rootMargin: "60px" }); eye.observe(box.current); const fit = new ResizeObserver(() => s.size()); fit.observe(box.current); o.onReady?.(s); setUp((n) => n + 1);
      off = () => { cancelAnimationFrame(raf); eye.disconnect(); fit.disconnect(); s.stop(); scene.current = null; };
    }).catch(() => box.current?.classList.add("no-gl"));
    return () => { gone = true; off(); };
  }, []);
  useEffect(() => { const s = scene.current; if (s) s.setAct(act, act === s.act ? 0 : 3.5); }, [act, up]);
  useEffect(() => { const s = scene.current; if (s) { s.inset = inset; s.side = side; s.size(); } }, [inset, side, up]);
  useEffect(() => { const s = scene.current; if (s) s.searching = searching; }, [searching, up]);
  useEffect(() => { let on = true; const s = scene.current; if (!s || !captain) return; void s.actor(captain, name, "#ffd35c").then((a) => { if (on) s.you = a; }).catch(() => undefined); return () => { on = false; }; }, [captain, name, up]);
  const who = JSON.stringify(leaders ?? []); useEffect(() => { void scene.current?.leaders(JSON.parse(who) as Star[]); }, [who, up]);
  useEffect(() => { if (hit) scene.current?.hit(hit.side, hit.big); }, [hit?.key]); // eslint-disable-line react-hooks/exhaustive-deps
  return <div ref={box} className={`cd-stage ${className}`} style={style} aria-hidden="true"><div ref={wrap} className="cd-world" /></div>;
}
