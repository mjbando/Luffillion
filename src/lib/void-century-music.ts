"use client";

import { getMusicOutput } from "./sound";
import { createVoidCenturyEngine, VC_BAR } from "./void-century-music-engine";

/** Bus level into the master gain. Balanced softly under UI SFX, matching Davy Jones' theme. */
const MUSIC_LEVEL = 0.58;
const LOOKAHEAD_S = 1.6;
const TICK_MS = 250;

/**
 * Starts the Season 2 "Echoes of the Void Century" Ranked lobby theme.
 * Returns a stop function that smoothly fades out and disconnects.
 * Routes through `getMusicOutput()` so global mute is respected automatically.
 */
export function startVoidCenturyMusic(): () => void {
  const audio = getMusicOutput();
  if (!audio) return () => undefined;
  const { ctx, out } = audio;

  const bus = ctx.createGain();
  bus.gain.value = 0;
  bus.connect(out);
  const engine = createVoidCenturyEngine(ctx, bus);

  let stopped = false;
  let started = false;
  let nextBar = 0;
  let nextTime = 0;

  const begin = () => {
    if (started || stopped) return;
    started = true;
    const t = ctx.currentTime + 0.15;
    nextTime = t;
    engine.startAmbience(t);
    bus.gain.setValueAtTime(0, t);
    bus.gain.linearRampToValueAtTime(document.hidden ? 0 : MUSIC_LEVEL, t + 4.5);
  };

  const tick = () => {
    if (stopped) return;
    if (ctx.state !== "running") return;
    begin();
    while (nextTime < ctx.currentTime + LOOKAHEAD_S) {
      engine.scheduleBar(nextBar, nextTime);
      nextBar++;
      nextTime += VC_BAR;
    }
  };

  const unlock = () => {
    if (ctx.state === "suspended") void ctx.resume().catch(() => undefined);
    tick();
  };
  window.addEventListener("pointerdown", unlock, { passive: true });
  window.addEventListener("keydown", unlock);

  const onVisibility = () => {
    if (!started || stopped) return;
    const now = ctx.currentTime;
    bus.gain.cancelScheduledValues(now);
    bus.gain.setValueAtTime(bus.gain.value, now);
    bus.gain.linearRampToValueAtTime(document.hidden ? 0 : MUSIC_LEVEL, now + (document.hidden ? 0.4 : 2.0));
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
    engine.stopAmbience(now + 1.3);
    window.setTimeout(() => {
      try {
        bus.disconnect();
      } catch {
        /* already disconnected */
      }
    }, LOOKAHEAD_S * 1000 + 6000);
  };
}
