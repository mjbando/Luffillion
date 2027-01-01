"use client";
import { useSyncExternalStore } from "react";

/** The game runs on Eastern time. Players read everything in the time where they are. */
const EASTERN = "America/New_York";
const parts = (ms: number, timeZone?: string) => Object.fromEntries(new Intl.DateTimeFormat("en-US", { timeZone, weekday: "short", month: "short", day: "numeric", hour: "numeric", minute: "2-digit", hour12: true }).formatToParts(ms).map((p) => [p.type, p.value]));
const hour = (p: Record<string, string>) => `${p.hour}${p.minute === "00" ? "" : `:${p.minute}`}\u00a0${p.dayPeriod}`;
const same = (a: Record<string, string>, b: Record<string, string>) => a.day === b.day && a.hour === b.hour && a.minute === b.minute && a.dayPeriod === b.dayPeriod;

/** False while the page is still the one the server wrote, so both draw the same words first. */
const never = () => () => undefined;
const useHere = () => useSyncExternalStore(never, () => true, () => false);

export interface When { /** "Sun, Jan 3" */ day: string; /** "11 PM" */ time: string; /** "ET" for players on Eastern time, or "your time". */ zone: string; /** Written out in full. */ text: string; /** What it is in Eastern time, when that is somewhere else. */ eastern: string | null }
export function whenIs(iso: string | number, here: boolean, zone?: string): When {
  const ms = typeof iso === "number" ? iso : Date.parse(iso), et = parts(ms, EASTERN), me = here ? parts(ms, zone) : et, home = same(et, me), day = `${me.weekday}, ${me.month} ${me.day}`, time = hour(me), name = home ? "ET" : "your time";
  return { day, time, zone: name, text: `${day} · ${time}\u00a0${name.replace(" ", "\u00a0")}`, eastern: home ? null : `${et.weekday} ${hour(et)} ET` };
}
/** A moment, in the player's own time. */
export const useWhen = (iso: string | number): When => whenIs(iso, useHere());

/** The next time it turns midnight in Eastern time. */
export function nextMidnight(now: number): number {
  const p = Object.fromEntries(new Intl.DateTimeFormat("en-US", { timeZone: EASTERN, hour: "numeric", minute: "numeric", second: "numeric", hourCycle: "h23" }).formatToParts(now).map((q) => [q.type, Number(q.value)]));
  const guess = Math.floor(now / 1000) * 1000 + (86_400 - (p.hour * 3600 + p.minute * 60 + p.second)) * 1000;
  for (const off of [0, -3_600_000, 3_600_000]) if (parts(guess + off, EASTERN).hour === "12" && parts(guess + off, EASTERN).dayPeriod === "AM") return guess + off;
  return guess;
}
/** When the game's day turns over, where the player is: "midnight ET", or "5 AM your time". */
export const resetIs = (now: number, here: boolean, zone?: string) => { const w = whenIs(nextMidnight(now), here, zone); return w.zone === "ET" ? "midnight ET" : `${w.time}\u00a0your\u00a0time`; };
const wakeup = Date.now();
export const useReset = () => resetIs(wakeup, useHere());
/** Swaps "midnight Eastern" in a written text for the player's own hour. */
export const useLocalText = () => { const at = useReset(); return (text: string) => text.replace(/midnight (Eastern|ET)\b/g, at); };
