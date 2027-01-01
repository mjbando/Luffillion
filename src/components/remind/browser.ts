import { voyageRequest } from "@/lib/voyage-client";
import { DEFAULT_CHOICE, type ReminderChoice } from "@/lib/reminders";

/** What this browser can do. An iPhone only takes reminders once the game is on its Home Screen. */
export type Can = "push" | "home-screen" | "calendar" | "blocked";
export function can(): Can {
  const ios = /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1), home = window.matchMedia("(display-mode: standalone)").matches || (navigator as { standalone?: boolean }).standalone === true, inside = /FBAN|FBAV|Instagram|Line\/|Discord|Snapchat|TikTok|musical_ly/i.test(navigator.userAgent);
  if ("serviceWorker" in navigator && "PushManager" in window && "Notification" in window) return Notification.permission === "denied" ? "blocked" : "push";
  return ios && !home && !inside ? "home-screen" : "calendar";
}
const bytes = (k: string) => { const s = atob(k.replace(/-/g, "+").replace(/_/g, "/").padEnd(Math.ceil(k.length / 4) * 4, "=")); return Uint8Array.from(s, (c) => c.charCodeAt(0)); };
const waiting = <T,>(p: Promise<T>, ms: number) => Promise.race([p, new Promise<never>((_, no) => window.setTimeout(() => no(new Error("This browser took too long to answer. Try again.")), ms))]);
const current = async () => { const r = await navigator.serviceWorker.getRegistration("/"); return r ? r.pushManager.getSubscription() : null; };
/** What was chosen here before, or null when nothing is on. */
export async function look(): Promise<ReminderChoice | null> { if (can() !== "push") return null; const s = await current(); if (!s) return null; return (await voyageRequest<{ choice: ReminderChoice | null }>("/api/reminders", "POST", { action: "look", endpoint: s.endpoint })).choice; }
/** Asks the browser, then tells the server. The question comes first, because a browser only allows it straight after a tap. */
export async function turnOn(choice: ReminderChoice): Promise<ReminderChoice> {
  const ok = await Notification.requestPermission(); if (ok !== "granted") throw new Error(ok === "denied" ? "Notifications are blocked for Luffillion in your browser's settings." : "Your browser needs your OK to send reminders.");
  const { key } = await voyageRequest<{ key: string }>("/api/reminders", "POST", { action: "look" }); await navigator.serviceWorker.register("/sw.js", { scope: "/" }); const reg = await waiting(navigator.serviceWorker.ready, 12_000);
  let s = await reg.pushManager.getSubscription(); const has = s?.options.applicationServerKey, want = bytes(key); if (s && has && new Uint8Array(has).join() !== want.join()) { await s.unsubscribe(); s = null; }
  s ??= await waiting(reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: want }), 20_000);
  const r = await voyageRequest<{ choice: ReminderChoice }>("/api/reminders", "POST", { action: "save", subscription: s.toJSON(), zone: Intl.DateTimeFormat().resolvedOptions().timeZone || "America/New_York", ...choice }); return r.choice ?? DEFAULT_CHOICE;
}
export async function turnOff(): Promise<void> { const s = await current(); if (!s) return; await voyageRequest("/api/reminders", "POST", { action: "save", off: true, subscription: s.toJSON() }); await s.unsubscribe().catch(() => undefined); }
/** Signing in or out changes whose voyages count as played. */
export async function keepFresh(): Promise<void> { const c = await look(); if (c && Notification.permission === "granted") await turnOn(c); }
