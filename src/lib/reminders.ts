import { COLOSSEUM_NAME } from "./colosseum";

/** What a player asked to be reminded of. */
export interface ReminderChoice { voyage: boolean; /** The hour of their own day, 0 to 23. */ hour: number; tournaments: boolean }
export const DEFAULT_CHOICE: ReminderChoice = { voyage: true, hour: 18, tournaments: true };
export type Bell = "soon" | "open" | "finals" | "last" | "over";
export interface Push { title: string; body: string; url: string; tag: string }
const MIN = 60_000, HOUR = 60 * MIN;

/** The tournament's bells, and how long after each one a reminder is still worth sending. */
export function bellsDue(e: { starts: number; finals: number; ends: number }, now: number): Bell[] {
  const L: [Bell, number, number][] = [["soon", e.starts - HOUR, 50 * MIN], ["open", e.starts, HOUR], ["finals", e.finals, 2 * HOUR], ["last", e.ends - HOUR, 45 * MIN], ["over", e.ends + 2 * MIN, 3 * HOUR]];
  return L.filter(([, at, keep]) => now >= at && now < at + keep).map(([b]) => b);
}
/** What each bell says. The last hour is only for the captains who are still in it. */
export function bellPush(bell: Bell, finalist: boolean, drew: boolean): Push | null {
  const to = (title: string, body: string, url = "/ranked"): Push => ({ title, body, url, tag: `corrida-${bell}` });
  if (bell === "soon") return to(`${COLOSSEUM_NAME} opens in 1 hour`, "Draw your block the moment the gate opens.");
  if (bell === "open") return to("The gate is open!", "Draw your block and take your first win. 48 hours on the clock.");
  if (bell === "finals") return finalist ? to("You made the finals!", "Everyone starts from zero with 3 lives. Your ticket is waiting.") : to("The finals have started", drew ? "The blocks are closed. Watch the last 100 fight for the crown." : "Watch the last 100 fight for the crown.", "/watch");
  if (bell === "last") return finalist ? to("One hour left in the finals", "Every win could be the one that moves you up.") : null;
  return to("The crown has been won", finalist ? "See where you finished and what you won." : "See who won The Grand Corrida.", finalist ? "/ranked" : "/champions");
}
export const voyagePush = (day: string): Push => ({ title: "Today's voyage is waiting", body: "Seven new questions. How far will you get?", url: "/", tag: `voyage-${day}` });
/** The hour and the minute where the player is. */
export function localHour(now: number, zone: string): { hour: number; minute: number } { const p = new Intl.DateTimeFormat("en-US", { timeZone: zone, hour: "numeric", minute: "numeric", hourCycle: "h23" }).formatToParts(now), v = (t: string) => Number(p.find((q) => q.type === t)?.value ?? 0); return { hour: v("hour"), minute: v("minute") }; }
/** Two hours of grace after the chosen time, so a server that was asleep still gets it out, and nobody is woken much later. */
export const voyageDue = (hour: number, now: number, zone: string) => { const h = localHour(now, zone).hour; return (h - hour + 24) % 24 < 2; };
export const isZone = (z: unknown): z is string => { if (typeof z !== "string" || z.length > 48) return false; try { new Intl.DateTimeFormat("en-US", { timeZone: z }); return true; } catch { return false; } };
/** Push services only. Anything else is not an address a browser would have given us. */
export const isPushAddress = (u: unknown): u is string => { if (typeof u !== "string" || u.length > 1000) return false; try { const q = new URL(u); return q.protocol === "https:" && !q.port && /(^|\.)(fcm\.googleapis\.com|push\.services\.mozilla\.com|push\.apple\.com|notify\.windows\.com)$/.test(q.hostname); } catch { return false; } };
