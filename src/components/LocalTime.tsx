"use client";
import { useLocalText, useReset, useWhen } from "@/lib/local-time";

/** A moment written where the player is: "Sat, Jan 2 · 11 PM your time". */
export function When({ at, caps = false }: { at: string | number; caps?: boolean }) { const w = useWhen(at); return <time dateTime={new Date(at).toISOString()} title={w.eastern ?? undefined}>{caps ? w.text.toUpperCase() : w.text}</time>; }
/** The hour the game's day turns over, where the player is. */
export function Reset({ start = false }: { start?: boolean }) { const at = useReset(); return <>{start ? at[0].toUpperCase() + at.slice(1) : at}</>; }
/** A written text whose "midnight Eastern" becomes the player's own hour. */
export function LocalText({ children }: { children: string }) { return <>{useLocalText()(children)}</>; }
