"use client";
import { useCallback, useEffect, useMemo, useState } from "react";
import { Lightbulb } from "lucide-react";

/** Where a battle's hint comes from. `spend` pays one token and says how many are left, or explains why it can't. */
export interface HintPurse { left: number; spend: () => Promise<number> }
export interface ArenaHintState { left: number; stage: "idle" | "busy" | "open" | "done"; error: string; /** The one answer it gave, and the question it was for. */ pin: Pin | null; ask: () => void; give: (pin: Pin) => void; used: () => void }
interface Pin { q: number; a: string }

/** One hint for a whole battle, good for one question. It is kept above the answer box, which comes and goes, so it can never start over on a later question. */
export function useArenaHint(purse: HintPurse | undefined, run: number): ArenaHintState | null {
  const [s, set] = useState({ run, left: purse?.left ?? 0, stage: "idle" as ArenaHintState["stage"], error: "", pin: null as Pin | null });
  if (s.run !== run) set({ run, left: s.left, stage: "idle", error: "", pin: null });
  const ask = useCallback(() => {
    if (!purse || s.stage !== "idle" || s.left < 1) return;
    set((x) => ({ ...x, stage: "busy", error: "" }));
    purse.spend().then((left) => set((x) => ({ ...x, left, stage: "open" })), (e: unknown) => { const error = e instanceof Error ? e.message : "The hint didn't work. Try again."; set((x) => ({ ...x, error, stage: /already used/i.test(error) ? "done" : "idle" })); });
  }, [purse, s.stage, s.left]);
  const give = useCallback((pin: Pin) => set((x) => (x.stage === "open" ? { ...x, pin } : x)), []);
  const used = useCallback(() => set((x) => ({ ...x, stage: "done" })), []);
  return useMemo(() => (purse ? { left: s.left, stage: s.stage, error: s.error, pin: s.pin, ask, give, used } : null), [purse, s.left, s.stage, s.error, s.pin, ask, give, used]);
}
type Said = "good" | "bad" | "old" | "off";
/** Plays a typed answer. Typing out the answer a hint gave uses the hint up, the same as tapping it. */
export function sayWithHint(hint: ArenaHintState | null, typed: string, play: (t: string) => Said, taken: (answer: string) => boolean): Said {
  const a = hint?.stage === "open" ? hint.pin?.a : undefined, free = a !== undefined && !taken(a), r = play(typed);
  if (r === "good" && free && taken(a)) hint!.used();
  return r;
}
const CSS = `.ah.ah{display:flex;justify-content:center;align-items:center;gap:8px;min-height:32px;margin:6px 0 2px;font:400 17px/1 "VT323",monospace}
.ah button{display:inline-flex;align-items:center;gap:6px;min-height:32px;padding:4px 12px;border:0;cursor:pointer;font:inherit;color:#ffe9a8;background:#1a2358;box-shadow:0 0 0 2px #04061f,0 0 0 4px #ffd84a88}
.ah button:disabled{cursor:default;opacity:.55}.ah button{white-space:nowrap}.ah button:not(:disabled,.is-open):hover{background:#2a3678 !important}.ah button:focus-visible{outline:3px solid #fff;outline-offset:4px}
.ah button.is-open,.ah button.is-open *{color:#1c1204 !important;text-shadow:none}.ah button.is-open:hover{background:#ffe88a !important}.ah button.is-open{padding:4px 14px;background:#ffd84a !important;box-shadow:0 0 0 2px #04061f,0 0 14px #ffd84a99;animation:ah-in .22s steps(4) both}.ah button b{font:700 17px/1.1 "Pixelify Sans",monospace}
.ah em{font-style:normal;color:#ffb0b0}@keyframes ah-in{from{scale:.6;opacity:0}}@media(prefers-reduced-motion:reduce){.ah button.is-open{animation:none}}`;
/**
 * The hint button. `asked` goes up with every new question. `find` names an answer that is right for the one on screen; `use` plays it.
 * A hint paid for between questions waits for the next one. From then on it belongs to that question, and is over when the question is.
 */
export default function ArenaHint({ hint, asked, find, use: play, off = false }: { hint: ArenaHintState | null; asked: number; find: () => string | null; use: (answer: string) => Said; off?: boolean }) {
  const pin = hint?.pin ?? null, over = !!pin && pin.q !== asked;
  useEffect(() => {
    if (hint?.stage !== "open") return;
    if (over) hint.used(); else if (!pin) { const a = find(); if (a) hint.give({ q: asked, a }); }
  });
  if (!hint) return null;
  const open = hint.stage === "open" && !over, answer = open ? pin?.a ?? null : null, keep = (e: { preventDefault: () => void }) => e.preventDefault();
  // Only the rival can have taken this answer first: this captain's own answers go through sayWithHint.
  const tap = () => { if (!answer) return; const r = play(answer); if (r === "good") hint.used(); else if (r === "old") { const a = find(); if (a) hint.give({ q: asked, a }); } };
  return <div className="ah"><style href="arena-hint" precedence="default">{CSS}</style>
    {open ? <button type="button" className="is-open" disabled={off || !answer} onPointerDown={keep} onClick={tap}><Lightbulb size={16} aria-hidden="true" /><b>{answer ?? "Next question"}</b>{answer && <span>TAP TO ANSWER</span>}</button>
      : <button type="button" disabled={hint.stage !== "idle" || hint.left < 1} onPointerDown={keep} onClick={hint.ask}><Lightbulb size={16} aria-hidden="true" />{hint.stage === "done" || over ? "HINT USED" : hint.stage === "busy" ? "HINT…" : hint.left < 1 ? "NO HINTS LEFT" : `USE HINT (${hint.left})`}</button>}
    {hint.error && <em role="alert">{hint.error}</em>}</div>;
}
