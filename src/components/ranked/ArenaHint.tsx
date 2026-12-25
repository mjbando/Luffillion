"use client";
import { useCallback, useMemo, useState } from "react";
import { Lightbulb } from "lucide-react";

/** Where a battle's hint comes from. `spend` pays one token and says how many are left, or explains why it can't. */
export interface HintPurse { left: number; spend: () => Promise<number> }
export interface ArenaHintState { left: number; stage: "idle" | "busy" | "open" | "done"; error: string; ask: () => void; used: () => void }

/** One hint for a whole battle. It is kept above the answer box, so a new question never loses a hint that was paid for. */
export function useArenaHint(purse: HintPurse | undefined, run: number): ArenaHintState | null {
  const [s, set] = useState({ run, left: purse?.left ?? 0, stage: "idle" as ArenaHintState["stage"], error: "" });
  if (s.run !== run) set({ run, left: s.left, stage: "idle", error: "" });
  const ask = useCallback(() => {
    if (!purse || s.stage !== "idle" || s.left < 1) return;
    set((x) => ({ ...x, stage: "busy", error: "" }));
    purse.spend().then((left) => set((x) => ({ ...x, left, stage: "open" })), (e: unknown) => { const error = e instanceof Error ? e.message : "The hint didn't work. Try again."; set((x) => ({ ...x, error, stage: /already used/i.test(error) ? "done" : "idle" })); });
  }, [purse, s.stage, s.left]);
  const used = useCallback(() => set((x) => ({ ...x, stage: "done" })), []);
  return useMemo(() => (purse ? { left: s.left, stage: s.stage, error: s.error, ask, used } : null), [purse, s.left, s.stage, s.error, ask, used]);
}
const CSS = `.ah.ah{display:flex;justify-content:center;align-items:center;gap:8px;min-height:32px;margin:6px 0 2px;font:400 17px/1 "VT323",monospace}
.ah button{display:inline-flex;align-items:center;gap:6px;min-height:32px;padding:4px 12px;border:0;cursor:pointer;font:inherit;color:#ffe9a8;background:#1a2358;box-shadow:0 0 0 2px #04061f,0 0 0 4px #ffd84a88}
.ah button:disabled{cursor:default;opacity:.55}.ah button{white-space:nowrap}.ah button:not(:disabled,.is-open):hover{background:#2a3678 !important}.ah button:focus-visible{outline:3px solid #fff;outline-offset:4px}
.ah button.is-open,.ah button.is-open *{color:#1c1204 !important;text-shadow:none}.ah button.is-open:hover{background:#ffe88a !important}.ah button.is-open{padding:4px 14px;background:#ffd84a !important;box-shadow:0 0 0 2px #04061f,0 0 14px #ffd84a99;animation:ah-in .22s steps(4) both}.ah button b{font:700 17px/1.1 "Pixelify Sans",monospace}
.ah em{font-style:normal;color:#ffb0b0}@keyframes ah-in{from{scale:.6;opacity:0}}@media(prefers-reduced-motion:reduce){.ah button.is-open{animation:none}}`;
/** The hint button. `find` names an answer that is right for the question on screen; `use` plays it. */
export default function ArenaHint({ hint, question, find, use: play, off = false }: { hint: ArenaHintState | null; question: string; find: () => string | null; use: (answer: string) => "good" | "bad" | "old" | "off"; off?: boolean }) {
  const [pick, setPick] = useState<{ q: string; a: string | null }>({ q: "", a: null });
  if (!hint) return null;
  // Worked out when it is needed: once per question, and again if somebody else took that answer.
  if (hint.stage === "open" && pick.q !== question) setPick({ q: question, a: find() });
  const answer = pick.q === question ? pick.a : null, keep = (e: { preventDefault: () => void }) => e.preventDefault();
  const tap = () => { if (!answer) return; const r = play(answer); if (r === "good") hint.used(); else if (r !== "off") setPick({ q: question, a: find() }); };
  return <div className="ah"><style href="arena-hint" precedence="default">{CSS}</style>
    {hint.stage === "open" ? <button type="button" className="is-open" disabled={off || !answer} onPointerDown={keep} onClick={tap}><Lightbulb size={16} aria-hidden="true" /><b>{answer ?? "Next question"}</b>{answer && <span>TAP TO ANSWER</span>}</button>
      : <button type="button" disabled={hint.stage !== "idle" || hint.left < 1} onPointerDown={keep} onClick={hint.ask}><Lightbulb size={16} aria-hidden="true" />{hint.stage === "done" ? "HINT USED" : hint.stage === "busy" ? "HINT…" : hint.left < 1 ? "NO HINTS LEFT" : `USE HINT (${hint.left})`}</button>}
    {hint.error && <em role="alert">{hint.error}</em>}</div>;
}
