"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import RankedLobby from "./RankedLobby";
import { LadderProvider } from "./RankedUsername";
import RankedBattle from "./RankedBattle";
import CaptainLog from "../CaptainLog";
import type { Captain, FinishedVoyage, Progress } from "@/lib/voyage";
import { fromRecap, mergeProgress } from "@/lib/voyage";
import { clearCaptainCache, clearLinkedGuest, readLocalRun, voyageRequest } from "@/lib/voyage-client";
import { feedbackForRankedRound, type ScopedRankedFeedback } from "@/lib/ranked-feedback";
import { rankedClockOffset } from "@/lib/ranked-clock";
import type { RankedLobbyResponse, RankedMatchView } from "@/lib/ranked-types";
import { isMuted, playClick, setMuted } from "@/lib/sound";

export default function Ranked() {
  const [data, setData] = useState<RankedLobbyResponse | null>(null);
  const [serverOffset, setServerOffset] = useState(0);
  const [search, setSearch] = useState("");
  const [busy, setBusy] = useState(false);
  const [pendingAction, setPendingAction] = useState("");
  const [error, setError] = useState("");
  const [muted, setMutedState] = useState(false);
  const [accountOpen, setAccountOpen] = useState(false);
  const [authProgress, setAuthProgress] = useState<Progress | undefined>();
  const [inspectingMatchId, setInspectingMatchId] = useState<string | null>(null);
  // Feedback belongs to the round that produced it, not whichever round a poll happens to return.
  const lastFeedbackRef = useRef<ScopedRankedFeedback | null>(null);
  const dataRef = useRef<RankedLobbyResponse | null>(null);
  const pollFailuresRef = useRef(0);
  const scope = useRef(0);
  const actionSeq = useRef(0);
  const pollBusyRef = useRef(false);
  const actBusyRef = useRef(false);

  useEffect(() => {
    dataRef.current = data;
  }, [data]);

  const poll = useCallback(
    async (query: string, matchId: string | null, force = false, queueMode = false) => {
      if (!force && (pollBusyRef.current || actBusyRef.current)) return;
      pollBusyRef.current = true;
      const version = scope.current;
      const startActionSeq = actionSeq.current;
      try {
        const params = new URLSearchParams();
        // Battle and matchmaking polls do not need the lobby's player search;
        // including it prevents the server's lightweight polling paths.
        if (query.trim() && !matchId && !queueMode) params.set("q", query.trim());
        if (matchId) params.set("match", matchId);
        else if (queueMode) params.set("queue", "1");
        const url = `/api/ranked${params.toString() ? `?${params.toString()}` : ""}`;
        const maxAttempts = dataRef.current ? 1 : 2;
        let d: RankedLobbyResponse | null = null;
        let lastErr: unknown;
        let startedAt = 0;
        let receivedAt = 0;
        for (let attempt = 0; attempt < maxAttempts; attempt++) {
          try {
            const controller = new AbortController();
            // Initial loads need enough time for the database's 10-second connection timeout.
            const timer = setTimeout(() => controller.abort(), dataRef.current ? 8_000 : 15_000);
            try {
              startedAt = Date.now();
              d = await voyageRequest<RankedLobbyResponse>(url, "GET", undefined, controller.signal);
              receivedAt = Date.now();
            } catch (err) {
              if (controller.signal.aborted) throw new Error("Ranked is taking too long to respond. Please try again.");
              throw err;
            } finally {
              clearTimeout(timer);
            }
            break;
          } catch (err) {
            lastErr = err;
            if (version !== scope.current || attempt + 1 >= maxAttempts) throw err;
            await new Promise((r) => setTimeout(r, 350 * (attempt + 1)));
          }
        }
        if (!d) throw lastErr ?? new Error("Could not connect to Ranked.");
        if (version !== scope.current || startActionSeq !== actionSeq.current) return;
        pollFailuresRef.current = 0;
        setServerOffset(rankedClockOffset(d.serverNow, startedAt, receivedAt));
        const next = d;
        setData((prev) => {
          const keepFeedback = feedbackForRankedRound(lastFeedbackRef.current, next.activeMatch);
          if (next.partial && prev) {
            return {
              ...prev,
              captain: next.captain ?? prev.captain,
              inQueue: next.activeMatch ? false : next.inQueue,
              activeMatch: next.activeMatch,
              leaderboard: next.leaderboard.length ? next.leaderboard : prev.leaderboard,
              serverNow: Math.max(prev.serverNow, next.serverNow),
              feedback: keepFeedback,
            };
          }
          return {
            ...next,
            feedback: keepFeedback,
          };
        });
        if (next.activeMatch?.status === "active") {
          setInspectingMatchId(next.activeMatch.id);
        }
        setError("");
      } catch (e) {
        if (version !== scope.current) return;
        pollFailuresRef.current++;
        if (!dataRef.current || force || pollFailuresRef.current >= 3) {
          setError(e instanceof Error ? e.message : "Could not connect to Ranked.");
        }
      } finally {
        pollBusyRef.current = false;
      }
    },
    [],
  );

  useEffect(() => {
    const frame = requestAnimationFrame(() => setMutedState(isMuted()));
    return () => cancelAnimationFrame(frame);
  }, []);

  // Poll faster during an active match or queue search, gently in idle lobby, and pause idle tabs in the background.
  const isQueued = Boolean(data?.inQueue && data?.activeMatch?.status !== "active");
  const inAction = data?.activeMatch?.status === "active" || isQueued;
  const pollMs = data?.activeMatch?.status === "active" ? 500 : isQueued ? 1200 : 20_000;
  useEffect(() => {
    let live = true;
    let running = false;
    let timer: ReturnType<typeof setTimeout> | undefined;
    const run = async () => {
      if (!live || running) return;
      running = true;
      const startedAt = Date.now();
      if (inAction || document.visibilityState !== "hidden") {
        await poll(search, inspectingMatchId, false, isQueued);
      }
      running = false;
      if (live) timer = setTimeout(run, Math.max(50, pollMs - (Date.now() - startedAt)));
    };
    const onVisible = () => {
      if (document.visibilityState === "visible" && !running) {
        clearTimeout(timer);
        void run();
      }
    };
    void run();
    document.addEventListener("visibilitychange", onVisible);
    return () => {
      live = false;
      clearTimeout(timer);
      document.removeEventListener("visibilitychange", onVisible);
    };
  }, [poll, search, inspectingMatchId, pollMs, inAction, isQueued]);

  useEffect(() => {
    const onStorage = (event: StorageEvent) => {
      if (event.key === "luffillion:session-changed") {
        scope.current++;
        setInspectingMatchId(null);
        setAccountOpen(false);
        void poll(search, null);
      }
    };
    window.addEventListener("storage", onStorage);
    const onPassOrCrew = () => {
      void poll(search, inspectingMatchId, true);
    };
    window.addEventListener("luffillion:pass-updated", onPassOrCrew);
    return () => {
      window.removeEventListener("storage", onStorage);
      window.removeEventListener("luffillion:pass-updated", onPassOrCrew);
    };
  }, [poll, search, inspectingMatchId]);

  function toggleMute() {
    const m = !muted;
    setMuted(m);
    setMutedState(m);
    if (!m) playClick();
  }

  async function openAccount() {
    playClick();
    setAuthProgress(undefined);
    try {
      const d = await voyageRequest<{ day: string; questions: { id: string }[]; captain: Captain | null; checkpoint: Progress | null; finished: FinishedVoyage | null }>("/api/daily");
      const ids = d.questions.map((q) => q.id);
      let p = readLocalRun(d.day, ids, d.captain?.id) ?? { day: d.day, ids, q: {}, runs: [] };
      if (d.checkpoint) p = mergeProgress(d.checkpoint, p);
      if (d.finished) p = fromRecap(d.finished) ?? p;
      setAuthProgress(p);
    } catch {
      // ignore if offline
    }
    setAccountOpen(true);
  }

  async function sessionChanged(captain: Captain | null, linkedGuest: boolean) {
    const prior = data?.captain?.id;
    scope.current++;
    setInspectingMatchId(null);
    lastFeedbackRef.current = null;
    await poll(search, null, true);
    setAccountOpen(false);
    if (prior && prior !== captain?.id) clearCaptainCache(prior);
    if (linkedGuest && authProgress) clearLinkedGuest(authProgress.day);
    try {
      localStorage.setItem("luffillion:session-changed", String(Date.now()));
    } catch {
      // ignore
    }
  }

  async function act(body: Record<string, unknown>): Promise<boolean> {
    if (!data?.captain) {
      void openAccount();
      return false;
    }
    actionSeq.current++;
    actBusyRef.current = true;
    setBusy(true);
    setPendingAction(typeof body.action === "string" ? body.action : "");
    setError("");
    const version = scope.current;
    const feedbackMatchId = data.activeMatch?.id;
    const feedbackRound = data.activeMatch?.round?.roundNumber;
    try {
      const startedAt = Date.now();
      const res = await voyageRequest<RankedLobbyResponse>("/api/ranked", "POST", {
        accountId: data.captain.id,
        q: search,
        ...body,
      });
      const receivedAt = Date.now();
      if (version !== scope.current) return false;
      setServerOffset(rankedClockOffset(res.serverNow, startedAt, receivedAt));
      actionSeq.current++;
      lastFeedbackRef.current = body.action === "guess" && res.feedback && feedbackMatchId && feedbackRound != null
        ? { matchId: feedbackMatchId, roundNumber: feedbackRound, feedback: res.feedback }
        : null;
      // Keep correct feedback through its reveal, but not into the next question.
      const feedback = feedbackForRankedRound(lastFeedbackRef.current, res.activeMatch);
      setData((prev) => {
        if (res.partial && prev) {
          return {
            ...prev,
            captain: res.captain ?? prev.captain,
            inQueue: res.activeMatch ? false : res.inQueue,
            activeMatch: res.activeMatch,
            leaderboard: res.leaderboard.length ? res.leaderboard : prev.leaderboard,
            serverNow: Math.max(prev.serverNow, res.serverNow),
            feedback,
          };
        }
        return { ...res, feedback };
      });
      if (res.activeMatch) setInspectingMatchId(res.activeMatch.id);
      return true;
    } catch (e) {
      if (version === scope.current) setError(e instanceof Error ? e.message : "Action failed. Try again.");
      return false;
    } finally {
      actBusyRef.current = false;
      if (version === scope.current) { setBusy(false); setPendingAction(""); }
    }
  }

  if (!data) {
    return (
      <main className="rk-loading">
        <span className="rk-eyebrow">LUFFILLION ONLINE RANKED</span>
        <h1>Scanning the Grand Line…</h1>
        {error && (
          <>
            <p role="alert">{error}</p>
        <button type="button" onClick={() => void poll(search, null, true)}>
          Try again
        </button>
          </>
        )}
        <Link href="/">← Daily voyage</Link>
      </main>
    );
  }

  const currentMatch: RankedMatchView | null = data.activeMatch;

  return (
    <LadderProvider leaderboard={data.leaderboard}>
      {accountOpen && (
        <CaptainLog
          captain={data.captain}
          progress={authProgress}
          clockRunning={currentMatch?.status === "active"}
          historyRevision={`ranked:${data.profile?.rankPoints ?? 0}`}
          saveMessage="Your Ranked points and streaks are saved to your account."
          onSessionChange={sessionChanged}
          onClose={() => setAccountOpen(false)}
        />
      )}

      {currentMatch && inspectingMatchId === currentMatch.id ? (
        <RankedBattle
          key={currentMatch.id}
          match={currentMatch}
          feedback={data.feedback}
          serverOffset={serverOffset}
          busy={busy}
          error={error}
          muted={muted}
          onMute={toggleMute}
          onGuess={(guess) => act({ action: "guess", matchId: currentMatch.id, guess })}
          onForfeit={() => {
            const prompt = currentMatch.mode === "friendly"
              ? "Forfeit this friendly battle?"
              : currentMatch.mode === "bot"
              ? "Forfeit this bot battle? You will lose a little RP and your win streak."
              : "Forfeit this ranked match? You will lose rank points.";
            if (window.confirm(prompt)) {
              void act({ action: "forfeit", matchId: currentMatch.id });
            }
          }}
          onDone={() => {
            playClick();
            lastFeedbackRef.current = null;
            setInspectingMatchId(null);
            void poll(search, null, true);
          }}
          onPlayAgain={() => {
            playClick();
            lastFeedbackRef.current = null;
            setInspectingMatchId(null);
            void act({ action: "queue" });
          }}
        />
      ) : (
        <RankedLobby
          data={data}
          search={search}
          onSearch={setSearch}
          busy={busy}
          queueing={pendingAction === "queue"}
          error={error}
          muted={muted}
          onMute={toggleMute}
          onAccount={() => void openAccount()}
          onQueue={() => {
            playClick();
            void act({ action: "queue" });
          }}
          onUnqueue={() => {
            playClick();
            void act({ action: "unqueue" });
          }}
          onInviteFriend={(target) => {
            playClick();
            void act({ action: "friendlyInvite", ...target });
          }}
          onAddFriend={(target) => {
            playClick();
            void act({ action: "addFriend", ...target }).then((ok) => { if (ok) setSearch(""); });
          }}
          onPlayBot={() => {
            playClick();
            lastFeedbackRef.current = null;
            void act({ action: "playBot" });
          }}
          onRemoveFriend={(targetId) => {
            playClick();
            void act({ action: "removeFriend", targetId });
          }}
          onAcceptInvite={(challengeId) => {
            playClick();
            void act({ action: "acceptInvite", challengeId });
          }}
          onDeclineInvite={(challengeId) => {
            playClick();
            void act({ action: "declineInvite", challengeId });
          }}
          onCancelInvite={(challengeId) => {
            playClick();
            void act({ action: "cancelInvite", challengeId });
          }}
          onInspectMatch={(m) => {
            setInspectingMatchId(m.id);
            void poll(search, m.id, true);
          }}
        />
      )}
    </LadderProvider>
  );
}
