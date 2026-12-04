"use client";

import { useEffect, useRef, useState } from "react";
import { Lightbulb } from "lucide-react";
import { voyageRequest } from "@/lib/voyage-client";

interface Props {
  mode: "daily" | "adventure" | "ranked";
  /** Current balance from the server; the local count updates immediately after a spend. */
  tokens: number;
  day?: string;
  questionIndex?: number;
  attemptId?: string;
  matchId?: string;
  excludeAnswers?: string[];
  disabled?: boolean;
  /** Optional separate disable condition for submitting a revealed hint (e.g. timer expired). */
  fillDisabled?: boolean;
  className?: string;
  onConsumed?: (remaining: number) => void;
  /** Submit the revealed answer through the mode's normal guess handler. */
  onUseAnswer: (answer: string) => void;
}

/**
 * Spend a Hint Token (earnt from the Battle Pass) for a suggested answer on the
 * current Daily Voyage question, Adventure level, or Ranked round.
 * Ranked allows one token per whole match — the server enforces that.
 */
export default function HintTokenButton({
  mode, tokens, day, questionIndex, attemptId, matchId, excludeAnswers = [], disabled, fillDisabled, className = "", onConsumed, onUseAnswer,
}: Props) {
  const [remaining, setRemaining] = useState(tokens);
  const [syncedTokens, setSyncedTokens] = useState(tokens);
  const [busy, setBusy] = useState(false);
  const [clue, setClue] = useState<{ clue: string; answer: string } | null>(null);
  const [matchExhausted, setMatchExhausted] = useState(false);
  const [error, setError] = useState("");
  const useBtnRef = useRef<HTMLButtonElement>(null);

  // Adopt a fresh server balance when the parent refetches (adjusted during render, not an effect).
  if (tokens !== syncedTokens) {
    setSyncedTokens(tokens);
    setRemaining(tokens);
  }

  // Restore an already-unlocked hint on this question/round (or detect a used Ranked match hint) without spending.
  useEffect(() => {
    let active = true;
    void voyageRequest<{ clue: string | null; answer: string | null; matchExhausted?: boolean }>("/api/battle-pass", "POST", {
      action: "peek_hint",
      mode,
      day,
      questionIndex,
      attemptId,
      matchId,
    }).then((res) => {
      if (!active) return;
      if (res.clue && res.answer) setClue({ clue: res.clue, answer: res.answer });
      else if (res.matchExhausted) setMatchExhausted(true);
    }).catch(() => undefined);
    return () => { active = false; };
  }, [mode, day, questionIndex, attemptId, matchId]);

  // Keep the revealed answer chip visible inside scrollable cards and compact viewports.
  useEffect(() => {
    if (!clue) return;
    const frame = requestAnimationFrame(() => {
      useBtnRef.current?.scrollIntoView({ block: "nearest" });
    });
    return () => cancelAnimationFrame(frame);
  }, [clue]);

  const cannotFill = Boolean(fillDisabled ?? disabled);

  function submitHintAnswer(answer: string) {
    if (cannotFill) return;
    onUseAnswer(answer);
  }

  async function spend() {
    if (clue) {
      submitHintAnswer(clue.answer);
      return;
    }
    if (busy || disabled || matchExhausted) return;
    setBusy(true);
    setError("");
    try {
      const result = await voyageRequest<{ clue: string; answer: string; alreadyUsed?: boolean; hintTokens: number }>("/api/battle-pass", "POST", {
        action: "use_hint",
        mode,
        day,
        questionIndex,
        attemptId,
        matchId,
        excludeAnswers,
      });
      setClue({ clue: result.clue, answer: result.answer });
      setRemaining(result.hintTokens);
      onConsumed?.(result.hintTokens);
      window.dispatchEvent(new Event("luffillion:pass-updated"));
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Couldn't use a Hint Token.";
      if (mode === "ranked" && /already used your one Hint Token/i.test(msg)) setMatchExhausted(true);
      setError(msg);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className={className}>
      {!clue && (
        <button
          type="button"
          className="bp-hint-btn"
          onMouseDown={(e) => e.preventDefault()}
          onClick={() => void spend()}
          disabled={busy || disabled || matchExhausted}
          title={matchExhausted ? "One Hint Token per Ranked match" : remaining > 0 ? `Suggest an answer (${remaining} tokens left)` : "Check an earlier hint or earn tokens from the Season Pass"}
        >
          <Lightbulb size={12} aria-hidden />{" "}
          {matchExhausted ? "Hint used this match" : <>Suggest answer {busy ? "…" : `(${remaining})`}</>}
        </button>
      )}
      {clue && (
        <div role="status">
          <button
            ref={useBtnRef}
            type="button"
            className="bp-hint-use"
            disabled={cannotFill}
            onMouseDown={(e) => e.preventDefault()}
            onClick={() => submitHintAnswer(clue.answer)}
          >
            <span className="bp-hint-tag" aria-hidden>SUGGESTED</span>
            <strong>{clue.clue}</strong> <span>SUBMIT ANSWER ▸</span>
          </button>
        </div>
      )}
      {mode === "ranked" && !clue && !matchExhausted && <p className="mt-1 text-[10px] text-slate-400">One hint per match</p>}
      {error && <p className="mt-1 text-xs text-rose-400" role="alert">{error}</p>}
    </div>
  );
}
