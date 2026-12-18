"use client";

import { useCallback, useEffect, useState } from "react";
import BattlePassModal, { type BattlePassPlayerState } from "./BattlePassModal";
import { BATTLE_PASS_SEASON, type MysteryBoxRoll } from "@/data/battle-pass";
import { voyageRequest } from "@/lib/voyage-client";

/**
 * Self-contained Season 1 Battle Pass strip rendered directly on the Ranked page
 * underneath the 4 Ranked menu buttons, with horizontal right-scrolling across all 30 levels.
 */
export default function BattlePassPanel({
  open,
  onClose,
  username,
  embedded = false,
  onSignIn,
}: {
  open: boolean;
  onClose: () => void;
  /** The signed-in captain's username — `luffy` unlocks the creator grant button. */
  username: string | null;
  /** Render inline on the Ranked page instead of as a modal overlay. */
  embedded?: boolean;
  onSignIn?: () => void;
}) {
  const [state, setState] = useState<BattlePassPlayerState | null>(null);
  const [error, setError] = useState("");
  const [busyAction, setBusyAction] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<{ text: string; kind: "info" | "error" } | null>(null);
  const [mysteryRolls, setMysteryRolls] = useState<MysteryBoxRoll[]>([]);

  useEffect(() => {
    if (!open) return;
    let alive = true;
    let version = 0;
    const refresh = () => {
      const current = ++version;
      void voyageRequest<BattlePassPlayerState>("/api/battle-pass")
        .then((d) => {
          if (alive && current === version) {
            setState(d);
            setError("");
          }
        })
        .catch((e) => {
          if (alive && current === version) {
            setError(e instanceof Error ? e.message : "Couldn't load the Battle Pass.");
          }
        });
    };
    refresh();
    const frame = requestAnimationFrame(() => {
      const url = new URL(window.location.href);
      const bpStatus = url.searchParams.get("bp");
      if (bpStatus) {
        url.searchParams.delete("bp");
        window.history.replaceState({}, "", url.pathname + url.search + url.hash);
        if (bpStatus === "unlocked") {
          setFeedback({
            text: `Season ${BATTLE_PASS_SEASON} Battle Pass unlocked! Claim your unlocked Pass rewards below.`,
            kind: "info",
          });
        } else if (bpStatus === "cancelled") {
          setFeedback({
            text: "PayPal checkout was cancelled — you were not charged.",
            kind: "info",
          });
        } else if (bpStatus === "error") {
          setFeedback({
            text: "Couldn't verify your PayPal payment. If you completed checkout, refresh in a moment.",
            kind: "error",
          });
        }
      }
    });
    window.addEventListener("luffillion:pass-updated", refresh);
    return () => {
      alive = false;
      cancelAnimationFrame(frame);
      window.removeEventListener("luffillion:pass-updated", refresh);
    };
  }, [open, username]);

  const onAction = useCallback(async (body: Record<string, unknown>) => {
    setBusyAction(String(body.action ?? "action"));
    setFeedback(null);
    try {
      const result = await voyageRequest<{
        state?: BattlePassPlayerState;
        grantedTo?: string;
        claimed?: string | null;
        mysteryReward?: MysteryBoxRoll | null;
        mysteryRewards?: MysteryBoxRoll[];
      }>("/api/battle-pass", "POST", body);
      if (result.state) setState(result.state);
      else {
        const fresh = await voyageRequest<BattlePassPlayerState>("/api/battle-pass");
        setState(fresh);
      }
      const rolls = result.mysteryRewards ?? (result.mysteryReward ? [result.mysteryReward] : []);
      if (rolls.length) setMysteryRolls(previous => [...previous, ...rolls]);
      window.dispatchEvent(new Event("luffillion:pass-updated"));
      setFeedback({
        text:
          body.action === "creator_grant" && result.grantedTo
            ? `Season ${BATTLE_PASS_SEASON} Pass granted to ${result.grantedTo}!`
            : body.action === "claim_all"
              ? "All reachable rewards claimed!"
              : body.action === "claim"
                ? result.mysteryReward
                  ? `Mystery Box rolled: ${result.mysteryReward.label}!`
                  : result.claimed
                    ? `Claimed ${result.claimed}!`
                    : "Reward claimed!"
                : body.action === "equip"
                  ? "Equipped!"
                  : body.action === "activate_double_rp"
                    ? "Double RP activated — ranked wins earn 2× RP for 30 minutes!"
                    : body.action === "activate_double_xp"
                      ? "Double XP activated — all XP is ×2 for 30 minutes!"
                      : "Done!",
        kind: "info",
      });
    } catch (e) {
      setFeedback({ text: e instanceof Error ? e.message : "That didn't work.", kind: "error" });
    } finally {
      setBusyAction(null);
    }
  }, []);

  const onOpenPayPal = useCallback(async () => {
    setBusyAction("paypal");
    setFeedback(null);
    try {
      const order = await voyageRequest<{ approveUrl: string }>("/api/battle-pass/paypal", "POST", {
        returnPath: typeof window !== "undefined" ? window.location.pathname : "/",
      });
      if (order.approveUrl) window.location.assign(order.approveUrl);
      else throw new Error("PayPal didn't return a checkout link.");
    } catch (e) {
      setFeedback({
        text: e instanceof Error ? e.message : "PayPal checkout is unavailable right now — try a creator code.",
        kind: "error",
      });
      setBusyAction(null);
    }
  }, []);

  if (!open) return null;

  if (!state) {
    const note = error || `Loading Season ${BATTLE_PASS_SEASON} Pass…`;
    return embedded ? (
      <div className={`bp-logbook bp-ranked-strip ${BATTLE_PASS_SEASON === 2 ? "bp-season-2" : ""} px-4 py-6 text-center text-amber-200`}>
        {note}
      </div>
    ) : (
      <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-3" onClick={onClose}>
        <div className="bp-modal-panel bp-pop px-6 py-8 text-center text-amber-200">{note}</div>
      </div>
    );
  }

  return (
    <BattlePassModal
      open={open}
      onClose={onClose}
      embedded={embedded}
      state={state}
      isCreator={(username ?? "").trim().toLowerCase() === "luffy"}
      onAction={onAction}
      busyAction={busyAction}
      onActivateBoost={() => void onAction({ action: "activate_double_xp" })}
      onOpenPayPal={() => void onOpenPayPal()}
      onSignIn={onSignIn}
      mysteryRoll={mysteryRolls[0] ?? null}
      mysteryRollKey={mysteryRolls.length}
      onDismissMystery={() => setMysteryRolls(rolls => rolls.slice(1))}
      feedback={feedback ?? (error ? { text: error, kind: "error" } : null)}
    />
  );
}
