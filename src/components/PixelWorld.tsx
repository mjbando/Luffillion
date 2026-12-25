"use client";

import { useEffect, useRef, useState } from "react";
import { JOURNEY_MAX, SAGAS, SAGA_LENGTH, sagaIndexAt } from "@/data/arcs";
import { startRunSound } from "@/lib/sound";
import { TIER_CONFIG, type Tier } from "@/data/tiers";
import { drawDust, drawGoldHat, drawSprite, type Ctx } from "./pixel/art";
import { runnerSprite } from "./pixel/runners";
import { characterById, DEFAULT_CHARACTER, type CharacterId } from "@/data/playable-characters";
import { drawSignpost, type Env } from "./pixel/sagas";
import { drawVoyageScene } from "./pixel/voyage-scene";
import { drawChristmasScene, drawChristmasSign, warmChristmas } from "./pixel/christmas-voyage";
import { drawNightScene, drawRunnerLight, isNightVoyage } from "./pixel/night-voyage";
import { seaKingForVoyage } from "./pixel/voyage-motion";
import { drawLaughArrival, LAUGH_ARRIVAL_MS } from "./pixel/laugh-arrival";

export interface RunSignal {
  id: number;
  to: number; // journey points Luffy runs to (cumulative score)
  ms: number; // run duration; rarer tiers are faster
  tier: Tier | null; // null = no points (e.g. the last question timed out)
  final?: boolean; // the day's last question: longer victory run + celebration
}

export interface WorldStatus {
  pct: number;
  arc: string;
  saga: number;
  running: boolean;
}

interface Props {
  signal: RunSignal | null;
  storageKey?: string; // persists Luffy's resting spot so he can never lose ground
  initialPos: number; // where Luffy currently stands (saved cumulative score); he never moves back
  characterId?: CharacterId;
  goldHat?: boolean; // earned upon landing a One in a Luffillion answer for this run
  sightingKey?: string; // day and player identity, used only for the visual selection
  onStatus?: (status: WorldStatus) => void;
  christmas?: boolean; // the same twelve arcs, dressed for the season
}

const PX = 4; // CSS pixels per art pixel
const PPP = 12; // art pixels per journey point
const MARGIN = 60;
const worldX = (p: number) => MARGIN + p * PPP;
const WORLD_END = worldX(JOURNEY_MAX) + 400;

interface Dust {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
}

const smooth = (x: number) => {
  const v = Math.max(0, Math.min(1, x));
  return v * v * (3 - 2 * v);
};

// Full-screen pixel world. Luffy's position is cumulative across the day:
// each correct answer moves him forward by the points earned, through 12 sagas.
export default function PixelWorld({ signal, initialPos, goldHat = false, characterId = DEFAULT_CHARACTER, onStatus, storageKey, sightingKey, christmas = false }: Props) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const runRef = useRef({ from: initialPos, to: initialPos, start: 0, dur: 1, running: false, pos: initialPos });
  const statusRef = useRef(onStatus);
  useEffect(() => {
    statusRef.current = onStatus;
  }, [onStatus]);
  const characterRef = useRef(characterId);
  useEffect(() => { characterRef.current = characterId; }, [characterId]);
  // Dark from 7 PM to 7 AM Eastern. It changes with a slow fade while you play, never a restart.
  const [night, setNight] = useState(() => isNightVoyage());
  useEffect(() => { const id = window.setInterval(() => setNight(isNightVoyage()), 15_000); return () => window.clearInterval(id); }, []);
  const nightRef = useRef({ on: night, k: night ? 1 : 0, at: 0 });
  useEffect(() => { nightRef.current.on = night; }, [night]);
  const goldHatRef = useRef(goldHat);
  useEffect(() => {
    goldHatRef.current = goldHat;
  }, [goldHat]);

  // Luffy's resting spot always follows the saved score and only ever moves forward.
  const floorRef = useRef(initialPos);
  const restRef = useRef(initialPos); // last place Luffy stood still
  useEffect(() => {
    if (!storageKey) return;
    const saved = Number(localStorage.getItem(storageKey) ?? "0");
    if (Number.isFinite(saved) && saved > 0) {
      floorRef.current = Math.max(floorRef.current, saved);
      restRef.current = Math.max(restRef.current, saved);
    }
  }, [storageKey]);
  const finalRef = useRef({ pending: false, since: 0 });
  const shakeRef = useRef({ start: 0, dur: 0, amp: 0 });
  useEffect(() => {
    floorRef.current = Math.max(floorRef.current, initialPos);
  }, [initialPos]);

  // A correct answer: run forward from where Luffy stands to the new total.
  // Footsteps run at a pace set by rarity and stop with the travel animation.
  useEffect(() => {
    if (!signal) return;
    const r = runRef.current;
    // Start from wherever Luffy actually got to — never from the beginning.
    const from = Math.max(r.pos, restRef.current);
    const to = Math.min(JOURNEY_MAX, Math.max(from, signal.to));
    floorRef.current = Math.max(floorRef.current, to);
    // Always animate: even with no distance left Luffy jogs, and the finale lasts longer.
    const dur = signal.final ? Math.max(2600, signal.ms * 1.4) : signal.ms;
    const now = performance.now();
    runRef.current = { from, to, start: now, dur, running: true, pos: from };
    finalRef.current = { pending: !!signal.final, since: 0 };
    if (signal.tier && TIER_CONFIG[signal.tier].fx.shake) {
      const fx = TIER_CONFIG[signal.tier].fx;
      const amp = signal.tier === "luffillion" ? 3.2 : signal.tier === "epic" ? 2.2 : 1.4;
      shakeRef.current = { start: now, dur: fx.shakeMs, amp };
    }

    const stopRunSound = startRunSound(signal.tier);
    const stopTimer = window.setTimeout(stopRunSound, dur + 100);
    return () => {
      window.clearTimeout(stopTimer);
      stopRunSound();
    };
  }, [signal]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let seaKingKey = sightingKey ?? new Date().toISOString().slice(0, 10);
    if (storageKey) {
      // Give guest voyages an independent, day-scoped roll that survives reloads.
      // No account identity or network request is needed.
      const guestRollKey = `${storageKey}:sea-king`;
      try {
        let token = localStorage.getItem(guestRollKey);
        if (!token) {
          token = Math.random().toString(36).slice(2);
          localStorage.setItem(guestRollKey, token);
        }
        seaKingKey += `:${token}`;
      } catch {
        // If storage is blocked, at least keep a consistent roll for this mount.
        seaKingKey += `:${Math.random()}`;
      }
    }
    const seaKing = seaKingForVoyage(seaKingKey);
    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let raf = 0;
    let cam = -1;
    let last = "";
    let lastSagaSent = -1;
    let lastRunningSent: boolean | null = null;
    let lastStatusAt = 0;
    let previousSaga: number | null = null;
    let laughArrivalAt: number | null = null;
    const dust: Dust[] = [];

    const resize = () => {
      canvas.width = Math.ceil(window.innerWidth / PX);
      canvas.height = Math.ceil(window.innerHeight / PX);
      ctx.imageSmoothingEnabled = false;
      cam = -1;
    };
    resize();
    window.addEventListener("resize", resize);
    const stopWarm = christmas ? warmChristmas(canvas.width, canvas.height, SAGAS.map((s, k) => [k ? worldX(s.at) : 0, k === SAGAS.length - 1 ? WORLD_END : worldX(s.at + SAGA_LENGTH)]), sagaIndexAt(runRef.current.pos)) : undefined;

    let lastDrawAt = 0;

    let night: HTMLCanvasElement | null = null;
    /** Straight onto the world once it is dark; through a copy of its own while the light is changing. */
    const paintNight = (k: number, env: Env, x0: number, x1: number, amount: number) => {
      if (amount >= 1) { drawNightScene(k, env, x0, x1, christmas); return; }
      night ??= document.createElement("canvas"); night.width = env.W; night.height = env.H; const g = night.getContext("2d"); if (!g) return;
      g.imageSmoothingEnabled = false; drawNightScene(k, { ...env, c: g }, x0, x1, christmas); env.c.save(); env.c.globalAlpha = amount; env.c.drawImage(night, 0, 0); env.c.restore();
    };

    const frame = (t: number) => {
      if (typeof document !== "undefined" && document.visibilityState === "hidden") {
        raf = 0;
        return;
      }
      const r = runRef.current;
      const celebratingNow = !r.running && finalRef.current.since > 0;
      const lxPreview = worldX(r.pos);
      const targetPreview = Math.max(0, Math.min(lxPreview - canvas.width * 0.3, WORLD_END - canvas.width));
      const shake = shakeRef.current;
      const shakingNow = !reducedMotion && shake.dur > 0 && t - shake.start < shake.dur;
      const dusk = nightRef.current, fading = dusk.k !== (dusk.on ? 1 : 0);
      const busyMotion = fading || r.running || celebratingNow || shakingNow || cam < 0 || Math.abs(targetPreview - cam) > 0.15 || dust.length > 0;
      // Full 60/120fps while running, celebrating, or panning; ~15fps while standing idle.
      if (!busyMotion && t - lastDrawAt < 66) {
        raf = requestAnimationFrame(frame);
        return;
      }
      lastDrawAt = t;
      // Nightfall and daybreak take four seconds.
      if (fading) { const step = reducedMotion ? 1 : Math.min(100, dusk.at ? t - dusk.at : 16) / 4000; dusk.k = Math.max(0, Math.min(1, dusk.k + (dusk.on ? step : -step))); dusk.at = t; } else dusk.at = 0;

      if (r.running) {
        const p = Math.min(1, (t - r.start) / r.dur);
        const eased = p < 0.5 ? 2 * p * p : 1 - Math.pow(-2 * p + 2, 2) / 2;
        r.pos = r.from + (r.to - r.from) * eased;
        if (p >= 1) {
          r.running = false;
          if (finalRef.current.pending) finalRef.current = { pending: false, since: t };
        }
      }
      // Never fall behind the saved position (e.g. between questions or after a reload).
      if (!r.running && r.pos < floorRef.current) {
        r.pos = floorRef.current;
        r.from = r.to = r.pos;
      }
      if (!r.running && r.pos > restRef.current + 0.01) {
        restRef.current = r.pos;
        if (storageKey) localStorage.setItem(storageKey, String(r.pos));
      }

      const c = ctx as Ctx;
      const W = canvas.width;
      const H = canvas.height;
      const shakeElapsed = t - shakeRef.current.start;
      const shakeDecay = !reducedMotion && shakeRef.current.dur > 0 && shakeElapsed >= 0 && shakeElapsed < shakeRef.current.dur
        ? 1 - shakeElapsed / shakeRef.current.dur
        : 0;
      const shakeX = shakeDecay > 0 ? Math.sin(shakeElapsed * 0.085) * shakeRef.current.amp * shakeDecay : 0;
      const shakeY = shakeDecay > 0 ? Math.round(Math.cos(shakeElapsed * 0.11) * shakeRef.current.amp * 0.65 * shakeDecay) : 0;
      const gy = Math.round(H * 0.74) + shakeY;
      const lx = worldX(r.pos);

      const target = Math.max(0, Math.min(lx - W * 0.3, WORLD_END - W));
      cam = cam < 0 ? target : cam + (target - cam) * 0.12;
      const renderCam = Math.max(0, cam + shakeX);
      const env: Env = { c, W, H, gy, cam: renderCam, t, seaKing };
      const currentSaga = sagaIndexAt(r.pos);
      if (currentSaga === 11 && previousSaga !== 11) {
        if (!reducedMotion) laughArrivalAt = t;
      }
      previousSaga = currentSaga;

      // Each saga is clipped to its own stretch; the runner stays above the scenery
      // and its atmospheric lighting so it remains easy to see.
      for (let k = 0; k < SAGAS.length; k++) {
        const x0 = k === 0 ? -WORLD_END : worldX(SAGAS[k].at);
        const x1 = k === SAGAS.length - 1 ? WORLD_END * 2 : worldX(SAGAS[k].at + SAGA_LENGTH);
        const sx0 = Math.max(0, Math.round(x0 - renderCam));
        const sx1 = Math.min(W, Math.round(x1 - renderCam));
        if (sx1 <= 0 || sx0 >= W) continue;
        c.save();
        c.beginPath();
        c.rect(sx0, 0, sx1 - sx0, H);
        c.clip();
        if (dusk.k < 1) (christmas ? drawChristmasScene : drawVoyageScene)(k, env, Math.max(x0, 0), x1);
        if (dusk.k > 0) paintNight(k, env, Math.max(x0, 0), x1, dusk.k);
        c.restore();
      }

      if (laughArrivalAt !== null && currentSaga === 11 && !reducedMotion) {
        const elapsed = t - laughArrivalAt;
        if (elapsed < LAUGH_ARRIVAL_MS) {
          // Keep the celebration on Laugh Tale's side of the boundary and
          // behind signs and the runner, even during a cross-saga run.
          const left = Math.max(0, Math.round(worldX(SAGAS[11].at) - renderCam));
          c.save(); c.beginPath(); c.rect(left, 0, Math.max(0, W - left), H); c.clip();
          drawLaughArrival(c, W, gy, elapsed);
          c.restore();
        } else laughArrivalAt = null;
      }

      // --- Saga signposts at each border.
      for (let k = 1; k < SAGAS.length; k++) {
        const sx = Math.round(worldX(SAGAS[k].at) - renderCam);
        if (sx < -20 || sx > W + 20) continue;
        if (christmas) drawChristmasSign(env, sx, k + 1, r.pos >= SAGAS[k].at);
        else drawSignpost(c, sx, gy, k + 1, r.pos >= SAGAS[k].at, t);
      }

      // The equipped character changes live; its appearance never restarts the run.
      const sprite = runnerSprite(characterRef.current, r.running, t);
      const sx = Math.round(lx - renderCam - sprite.width / 2);
      const celebrating = !r.running && finalRef.current.since > 0;
      const hop = celebrating ? -Math.round(Math.abs(Math.sin((t - finalRef.current.since) / 180)) * 8) : 0;
      const bob = r.running || celebrating ? 0 : Math.sin(t / 500) > 0.5 ? -1 : 0;
      const sy = gy - sprite.height + bob + hop;
      if (celebrating) {
        // victory sparkles + a little shadow under the hop
        c.fillStyle = "rgba(0,0,0,0.25)";
        c.fillRect(sx + 3, gy - 1, 10 + hop / 2, 1);
        for (let k = 0; k < 10; k++) {
          const a = (t / 400 + k * 0.63) % (Math.PI * 2);
          const rr = 14 + Math.sin(t / 250 + k) * 4;
          c.fillStyle = ["#ffd43b", "#ffffff", "#ff6b6b", "#74c0fc"][k % 4];
          c.fillRect(Math.round(sx + 8 + Math.cos(a) * rr), Math.round(sy + 6 + Math.sin(a) * rr * 0.7), 2, 2);
        }
      }
      if (r.running) {
        const speed = (r.to - r.from) / Math.max(1, r.dur);
        const lines = speed > 0.035 ? 6 : speed > 0.02 ? 4 : 3;
        for (let k = 0; k < lines; k++) {
          const off = ((t / 25 + k * 7) % 18) + 6;
          c.fillStyle = "rgba(255,255,255,0.75)";
          c.fillRect(Math.round(sx - off), sy + 3 + k * 2, 6, 1);
        }
        if (Math.random() < 0.7) {
          dust.push({ x: sx + 5, y: gy - 2, vx: -0.4 - Math.random() * 0.8, vy: -Math.random() * 0.5, life: 24 });
        }
      }
      for (let i = dust.length - 1; i >= 0; i--) {
        const d = dust[i];
        d.x += d.vx;
        d.y += d.vy;
        d.life -= 1;
        if (d.life <= 0) dust.splice(i, 1);
        else drawDust(c, d, christmas ? "255,255,255" : undefined);
      }
      if (dusk.k > 0.5) drawRunnerLight(env, sx + sprite.width / 2, sy + sprite.height * 0.55);
      drawSprite(c, sprite.rows, sx, sy, sprite.palette);
      if (goldHatRef.current) drawGoldHat(c, sx + sprite.goldHat.x, sy + sprite.goldHat.y, t);

      // --- Throttled HUD updates: emit saga/running transitions immediately, and coalesce
      // intermediate percentage steps during fast sprints so <Game /> doesn't re-render 20x/run.
      const idx = sagaIndexAt(r.pos);
      const pct = Math.round((r.pos / JOURNEY_MAX) * 100);
      const key = `${pct}|${idx}|${r.running}`;
      if (key !== last) {
        const importantChange = idx !== lastSagaSent || r.running !== lastRunningSent || !r.running;
        if (importantChange || t - lastStatusAt >= 260) {
          last = key;
          lastSagaSent = idx;
          lastRunningSent = r.running;
          lastStatusAt = t;
          statusRef.current?.({ pct, arc: SAGAS[idx].name, saga: idx, running: r.running });
        }
      }

      raf = requestAnimationFrame(frame);
    };

    const onVis = () => {
      if (document.visibilityState === "visible" && !raf) {
        raf = requestAnimationFrame(frame);
      }
    };
    document.addEventListener("visibilitychange", onVis);
    raf = requestAnimationFrame(frame);
    return () => {
      stopWarm?.();
      cancelAnimationFrame(raf);
      window.removeEventListener("resize", resize);
      document.removeEventListener("visibilitychange", onVis);
    };
  }, [storageKey, sightingKey, christmas]);

  return (
    <canvas
      ref={canvasRef}
      className="fixed inset-0 z-0 h-screen w-screen"
      style={{ imageRendering: "pixelated" }}
      aria-label={`${characterById(characterId).name}'s journey through the sagas of One Piece`}
      data-character={characterId}
      data-gold-hat={goldHat}
      data-christmas={christmas || undefined}
      data-night={night || undefined}
    />
  );
}
