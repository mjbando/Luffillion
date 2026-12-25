"use client";
import { useEffect, useRef, useState, type CSSProperties } from "react";
import FinishStage, { type Finisher } from "./FinishStage";

/** Fits Classic's finisher stage to any screen: it keeps its shape, and the deck carries on below it. */
export function StageFit({ left, right, loser, fx, silent }: { left: string; right: string; loser: "left" | "right"; fx: Finisher; silent?: boolean }) {
  const box = useRef<HTMLDivElement>(null), [fit, setFit] = useState<{ w: number; h: number; s: number; y: number } | null>(null);
  useEffect(() => { const el = box.current; if (!el) return; const set = () => { const W = el.clientWidth, H = el.clientHeight, s = Math.max(1, Math.min(2.4, W / 860)), h = Math.min(H / s, W < 700 ? 340 : 440); setFit({ w: W / s, h, s, y: Math.max(0, (H - h * s) * (W < 700 ? 0.34 : 0.3)) }); }; set(); const ro = new ResizeObserver(set); ro.observe(el); return () => ro.disconnect(); }, []);
  const arena = !["default", "drown", "plank", "cannon", "summon-kraken"].includes(fx);
  return <div ref={box} className="fin-fit" data-fx={fx} data-arena={arena}>{fit && <>
    <div className="fin-box" style={{ width: fit.w, height: fit.h, transform: `scale(${fit.s})`, bottom: fit.y } as CSSProperties}><FinishStage left={{ characterId: left as never, username: left }} right={{ characterId: right as never, username: right }} loser={loser} fx={fx} open silent={silent} /></div>
    <div className="fin-planks" style={{ height: fit.y + 1, "--s": fit.s } as CSSProperties} />
  </>}</div>;
}

/** One captain's own finish, filmed. Its sound starts with the first frame. */
export function FilmFinish({ film, title, at, url, ctx, muted, done }: { film: string; title: string; at: number; url: (file: string) => string; ctx: AudioContext | null; muted: boolean; done: () => void }) {
  const v = useRef<HTMLVideoElement>(null), end = useRef(done), [load, setLoad] = useState(0), [name, setName] = useState(false); useEffect(() => { end.current = done; }, [done]);
  const gain = useRef<GainNode | null>(null), quiet = useRef(muted); useEffect(() => { quiet.current = muted; if (gain.current) gain.current.gain.value = muted ? 0 : 0.95; }, [muted]);
  useEffect(() => {
    const el = v.current!; let dead = false, src: AudioBufferSourceNode | null = null, blob = "", raf = 0; const over = () => { if (!dead) end.current(); }, bail = window.setTimeout(over, 30000);
    const sound = ctx ? fetch(url(`${film}.mp3`)).then((r) => r.arrayBuffer()).then((b) => ctx.decodeAudioData(b)).catch(() => null) : Promise.resolve(null);
    void (async () => {
      try { const r = await fetch(url(`${film}.mp4`)); if (!r.ok) throw new Error(); const total = Number(r.headers.get("content-length")) || 9e6, parts: BlobPart[] = []; let got = 0; if (r.body) { const rd = r.body.getReader(); for (;;) { const { done: d, value } = await rd.read(); if (d) break; parts.push(value as BlobPart); got += value.length; if (!dead) setLoad(Math.min(0.99, got / total)); } } else parts.push(await r.arrayBuffer()); blob = URL.createObjectURL(new Blob(parts, { type: "video/mp4" })); } catch { /* play it from the address instead */ }
      if (dead) return; el.src = blob || url(`${film}.mp4`); const buf = await sound; if (dead) return;
      el.onplaying = () => { if (dead) return; setLoad(1); if (buf && ctx && !src) { src = ctx.createBufferSource(); const g = (gain.current = ctx.createGain()); g.gain.value = quiet.current ? 0 : 0.95; src.buffer = buf; src.connect(g).connect(ctx.destination); src.start(0, el.currentTime); } }; el.onended = over; el.onerror = over; try { await el.play(); } catch { over(); }
      const look = () => { if (dead) return; if (el.currentTime >= at) setName(true); else raf = requestAnimationFrame(look); }; look();
    })();
    return () => { dead = true; window.clearTimeout(bail); cancelAnimationFrame(raf); try { src?.stop(); } catch { /* never started */ } gain.current = null; el.onended = el.onplaying = el.onerror = null; el.removeAttribute("src"); el.load(); if (blob) URL.revokeObjectURL(blob); };
  }, [film, at, url, ctx]);
  return <div className="fin-film"><video ref={v} muted playsInline preload="auto" disablePictureInPicture tabIndex={-1} aria-hidden="true" />{load < 1 && <p role="status"><i style={{ width: `${load * 100}%` }} />LOADING THE FINISH…</p>}{name && <h2>{title}</h2>}</div>;
}
