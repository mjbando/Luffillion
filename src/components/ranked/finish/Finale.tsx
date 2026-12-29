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

/** A filmed finish, fetched ahead of time so it can start on the blow. Only the last two are kept. */
interface Reel { video: Promise<string>; sound: Promise<ArrayBuffer | null>; got: number; hear: Set<(k: number) => void> }
const reels = new Map<string, Reel>();
export function warmFilm(film: string, url: (file: string) => string): Reel {
  const id = url(film), was = reels.get(id); if (was) return was;
  const reel: Reel = { got: 0, hear: new Set(), video: Promise.resolve(""), sound: fetch(url(`${film}.mp3`)).then((r) => (r.ok ? r.arrayBuffer() : null)).catch(() => null) };
  reel.video = (async () => {
    const r = await fetch(url(`${film}.mp4`)); if (!r.ok) throw new Error("film"); const total = Number(r.headers.get("content-length")) || 9e6, parts: BlobPart[] = []; let got = 0;
    if (r.body) { const rd = r.body.getReader(); for (;;) { const { done: d, value } = await rd.read(); if (d) break; parts.push(value as BlobPart); got += value.length; reel.got = Math.min(0.99, got / total); reel.hear.forEach((f) => f(reel.got)); } } else parts.push(await r.arrayBuffer());
    return URL.createObjectURL(new Blob(parts, { type: "video/mp4" }));
  })();
  // One that failed is forgotten, so the next try starts over.
  reel.video.catch(() => { if (reels.get(id) === reel) reels.delete(id); });
  reels.set(id, reel); for (const [k, old] of reels) { if (reels.size <= 2) break; reels.delete(k); void old.video.then((b) => URL.revokeObjectURL(b), () => undefined); }
  return reel;
}

/** One captain's own finish, filmed. Its sound starts with the first frame. `done` hears whether any of it was seen. */
export function FilmFinish({ film, title, at, url, ctx, muted, done }: { film: string; title: string; at: number; url: (file: string) => string; ctx: AudioContext | null; muted: boolean; done: (seen: boolean) => void }) {
  const v = useRef<HTMLVideoElement>(null), end = useRef(done), [load, setLoad] = useState(0), [name, setName] = useState(false), [wait, setWait] = useState(false); useEffect(() => { end.current = done; }, [done]);
  const gain = useRef<GainNode | null>(null), quiet = useRef(muted); useEffect(() => { quiet.current = muted; if (gain.current) gain.current.gain.value = muted ? 0 : 0.95; }, [muted]);
  useEffect(() => {
    const el = v.current!; let dead = false, seen = false, src: AudioBufferSourceNode | null = null, raf = 0; const over = () => { if (!dead) end.current(seen); }, bail = window.setTimeout(over, 30000), slow = window.setTimeout(() => setWait(true), 350);
    const reel = warmFilm(film, url), hear = (k: number) => { if (!dead) setLoad(k); }; reel.hear.add(hear);
    const sound = reel.sound.then((b) => (b && ctx ? ctx.decodeAudioData(b.slice(0)) : null)).catch(() => null);
    void (async () => {
      const from = await reel.video.catch(() => url(`${film}.mp4`)); if (dead) return; el.src = from; const buf = await sound; if (dead) return;
      el.onplaying = () => { if (dead) return; seen = true; setLoad(1); if (buf && ctx && !src) { src = ctx.createBufferSource(); const g = (gain.current = ctx.createGain()); g.gain.value = quiet.current ? 0 : 0.95; src.buffer = buf; src.connect(g).connect(ctx.destination); src.start(0, el.currentTime); } }; el.onended = over; el.onerror = over; try { await el.play(); } catch { over(); }
      const look = () => { if (dead) return; if (el.currentTime >= at) setName(true); else raf = requestAnimationFrame(look); }; look();
    })();
    return () => { dead = true; reel.hear.delete(hear); window.clearTimeout(bail); window.clearTimeout(slow); cancelAnimationFrame(raf); try { src?.stop(); } catch { /* never started */ } gain.current = null; el.onended = el.onplaying = el.onerror = null; el.removeAttribute("src"); el.load(); };
  }, [film, at, url, ctx]);
  return <div className="fin-film"><video ref={v} muted playsInline preload="auto" disablePictureInPicture tabIndex={-1} aria-hidden="true" />{load < 1 && wait && <p role="status"><i style={{ width: `${load * 100}%` }} />LOADING THE FINISH…</p>}{name && <h2>{title}</h2>}</div>;
}
