"use client";

import { getMusicOutput } from "./sound";
import { createDavyJonesEngine, DJ_BAR } from "./davy-jones-music-engine";

const MUSIC_KEY = "luffillion:ranked-music";
/** Bus level into the master gain. Kept low on purpose: this is ambience, not a soundtrack. */
const MUSIC_LEVEL = 0.6;
const LOOKAHEAD_S = 1.6;
const TICK_MS = 250;

export function isRankedMusicEnabled(): boolean {
  if (typeof window === "undefined") return true;
  try {
    return localStorage.getItem(MUSIC_KEY) !== "0";
  } catch {
    return true;
  }
}

export function setRankedMusicEnabled(on: boolean): void {
  try {
    localStorage.setItem(MUSIC_KEY, on ? "1" : "0");
  } catch {
    /* storage blocked */
  }
}

/**
 * Starts the Davy Jones lobby theme. Returns a stop function that fades it out.
 * Does nothing (and returns a no-op) when sound is muted or Web Audio is unavailable.
 */
export function startDavyJonesMusic(): () => void {
  const audio = getMusicOutput();
  if (!audio) return () => undefined;
  const { ctx, out } = audio;

  const bus = ctx.createGain();
  bus.gain.value = 0;
  bus.connect(out);
  const engine = createDavyJonesEngine(ctx, bus);

  let stopped = false;
  let started = false;
  let nextBar = 0;
  let nextTime = 0;

  const begin = () => {
    if (started || stopped) return;
    started = true;
    const t = ctx.currentTime + 0.15;
    nextTime = t;
    engine.startSea(t);
    bus.gain.setValueAtTime(0, t);
    bus.gain.linearRampToValueAtTime(document.hidden ? 0 : MUSIC_LEVEL, t + 5);
  };

  const tick = () => {
    if (stopped) return;
    if (ctx.state !== "running") return;
    begin();
    while (nextTime < ctx.currentTime + LOOKAHEAD_S) {
      engine.scheduleBar(nextBar, nextTime);
      nextBar++;
      nextTime += DJ_BAR;
    }
  };

  // Browsers keep audio locked until the first tap/keypress; resume on the first gesture.
  const unlock = () => {
    if (ctx.state === "suspended") void ctx.resume().catch(() => undefined);
    tick();
  };
  window.addEventListener("pointerdown", unlock, { passive: true });
  window.addEventListener("keydown", unlock);

  // Duck to silence in background tabs.
  const onVisibility = () => {
    if (!started || stopped) return;
    const now = ctx.currentTime;
    bus.gain.cancelScheduledValues(now);
    bus.gain.setValueAtTime(bus.gain.value, now);
    bus.gain.linearRampToValueAtTime(document.hidden ? 0 : MUSIC_LEVEL, now + (document.hidden ? 0.4 : 2));
  };
  document.addEventListener("visibilitychange", onVisibility);

  const timer = window.setInterval(tick, TICK_MS);
  tick();

  return () => {
    if (stopped) return;
    stopped = true;
    window.clearInterval(timer);
    window.removeEventListener("pointerdown", unlock);
    window.removeEventListener("keydown", unlock);
    document.removeEventListener("visibilitychange", onVisibility);
    const now = ctx.currentTime;
    bus.gain.cancelScheduledValues(now);
    bus.gain.setValueAtTime(bus.gain.value, now);
    bus.gain.linearRampToValueAtTime(0, now + 1.2);
    engine.stopSea(now + 1.3);
    window.setTimeout(() => {
      try {
        bus.disconnect();
      } catch {
        /* already gone */
      }
    }, LOOKAHEAD_S * 1000 + 6000);
  };
}
