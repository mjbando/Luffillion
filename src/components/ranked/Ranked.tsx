"use client";

import AdSlot from "../AdSlot";
import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import RankedLobby from "./void/VoidLobby";
import type { ColosseumView } from "@/lib/colosseum";
import { LadderProvider } from "./RankedUsername";
import RankedBattle, { sawLive } from "./RankedBattle";
import { useKnockoutFilm } from "./FilmedFinish";
import ArenaPage from "../ArenaPage";
import ModeVote from "./vote/ModeVote";
import ArenaFrame from "./vote/ArenaFrame";
import AfterFight from "./deck/AfterFight";
import AfterSpin from "./fruits/AfterSpin";
import { useLoading } from "../loading/LoadingGate";
import { fetchArena } from "./vote/fetch-arena";
import { botDifficulty } from "@/lib/ranked";
import CaptainLog from "../CaptainLog";
import type { Captain, FinishedVoyage, Progress } from "@/lib/voyage";
import { fromRecap, mergeProgress } from "@/lib/voyage";
import { clearCaptainCache, clearLinkedGuest, readLocalRun, voyageRequest } from "@/lib/voyage-client";
import { feedbackForRankedRound, type ScopedRankedFeedback } from "@/lib/ranked-feedback";
import { rankedClockOffset } from "@/lib/ranked-clock";
import type { RankedLobbyResponse, RankedMatchView } from "@/lib/ranked-types";
import { isMuted, playClick, setMuted } from "@/lib/sound";

// Start/end timers and tab focus still trigger immediate refreshes.
function classicPollDelay(
  round: NonNullable<RankedLobbyResponse["activeMatch"]>["round"] | undefined,
  elapsed: number,
  hidden: boolean,
) {
  if (hidden) return 2500;
  // No prompt is visible during the synchronized intro or reveal.
  if (round && !round.prompt) return 1800;
  const interval = round?.yourPick ? 450 : 700;
  // Leave breathing room after slow requests instead of retrying in 50ms.
  return Math.max(interval - elapsed, Math.min(800, Math.max(100, elapsed / 3)));
}

export default function Ranked() {
  const [data, setData] = useState<RankedLobbyResponse | null>(null);
  const [colosseum, setColosseum] = useState<ColosseumView | null>(null);
  const refreshColosseumRef = useRef<(() => void) | null>(null);
  const inLiveBattle = data?.activeMatch?.status === "active";
  useEffect(() => {
    let live = true;
    const refresh = () => {
      if (document.visibilityState === "visible") {
        void voyageRequest<ColosseumView>("/api/ranked/colosseum")
          .then((v) => { if (live) setColosseum(v); })
          .catch(() => undefined);
      }
    };
    refreshColosseumRef.current = refresh;
    // Avoid polling the tournament leaderboard during active round combat; refresh in the lobby.
    if (inLiveBattle) return () => { live = false; refreshColosseumRef.current = null; };
    refresh();
    const timer = setInterval(refresh, 12_000);
    document.addEventListener("visibilitychange", refresh);
    return () => {
      live = false;
      refreshColosseumRef.current = null;
      clearInterval(timer);
      document.removeEventListener("visibilitychange", refresh);
    };
  }, [data?.captain?.id, inLiveBattle]);
  const [serverOffset, setServerOffset] = useState(0);
  const [eventNow, setEventNow] = useState(() => Date.now());
  // Flip into the live Colosseum the moment its scheduled start arrives.
  useEffect(() => {
    if (colosseum?.status !== "waiting" || !colosseum.startsAt) return;
    const remaining = Math.max(0, Date.parse(colosseum.startsAt) - Date.now() - serverOffset);
    let followup: ReturnType<typeof setTimeout> | undefined;
    const timer = setTimeout(() => {
      refreshColosseumRef.current?.();
      followup = setTimeout(() => refreshColosseumRef.current?.(), 450);
    }, remaining + 30);
    return () => {
      clearTimeout(timer);
      if (followup) clearTimeout(followup);
    };
  }, [colosseum?.status, colosseum?.startsAt, serverOffset]);
  useEffect(() => {
    if (colosseum?.status !== "active" || !colosseum.endsAt) return;
    const frame = requestAnimationFrame(() => setEventNow(Date.now()));
    // The blocks end with a bell of their own.
    const bell = colosseum.stage === 1 && colosseum.finalsAt ? colosseum.finalsAt : colosseum.endsAt, remaining = Math.max(0, Date.parse(bell) - Date.now() - serverOffset);
    const timer = setTimeout(() => {
      setEventNow(Date.now());
      refreshColosseumRef.current?.();
    }, remaining + 20);
    return () => { cancelAnimationFrame(frame); clearTimeout(timer); };
  }, [colosseum?.status, colosseum?.stage, colosseum?.finalsAt, colosseum?.endsAt, serverOffset]);
  const eventActive = colosseum?.status === "active" && !!colosseum.endsAt && eventNow + serverOffset < Date.parse(colosseum.endsAt);
  const [search, setSearch] = useState("");
  const [busy, setBusy] = useState(false);
  const [pendingAction, setPendingAction] = useState("");
  const [error, setError] = useState("");
  useLoading(!data && !error, "ranked");
  const [muted, setMutedState] = useState(false);
  const [raid, setRaid] = useState(false);
  const [accountOpen, setAccountOpen] = useState(false);
  const [authProgress, setAuthProgress] = useState<Progress | undefined>();
  const [inspectingMatchId, setInspectingMatchId] = useState<string | null>(null);
  /** The bigger battle that is on screen. Two captains' battles are settled before their own ending has played, so it stays until they press Continue. */
  const [fight, setFight] = useState<string | null>(null);
  // Feedback belongs to the round that produced it, not whichever round a poll happens to return.
  const lastFeedbackRef = useRef<ScopedRankedFeedback | null>(null);
  const dataRef = useRef<RankedLobbyResponse | null>(null);
  const hadBanNoticeRef = useRef(false);
  const pollFailuresRef = useRef(0);
  const errorFromPollRef = useRef(false);
  const scope = useRef(0);
  const actionSeq = useRef(0);
  const pollBusyRef = useRef(false);
  const pollAbortRef = useRef<AbortController | null>(null);
  const actBusyRef = useRef(false);
  const immediatePollRef = useRef(false);
  const triggerDeadlinePollRef = useRef<(() => void) | null>(null);
  const [deadlineAnchor, setDeadlineAnchor] = useState<{ key: string; clientTargetAt: number } | null>(null);

  useEffect(() => {
    dataRef.current = data;
  }, [data]);

  const syncDeadlineAnchor = useCallback((res: RankedLobbyResponse, receivedAt: number) => {
    const m = res.activeMatch;
    if (m?.status !== "active" || !m.round) {
      setDeadlineAnchor((prev) => (prev ? null : prev));
      return;
    }
    if (!m.round.prompt) {
      const serverRemainingStartMs = Math.max(0, m.round.startsAt - res.serverNow);
      const delayMs = serverRemainingStartMs > 0 ? serverRemainingStartMs + 15 : 40;
      const key =
        serverRemainingStartMs > 0
          ? `${m.id}:${m.round.roundNumber}:start:${m.round.startsAt}`
          : `${m.id}:${m.round.roundNumber}:start-retry:${receivedAt}`;
      const clientTargetAt = receivedAt + delayMs;
      setDeadlineAnchor((prev) => {
        if (prev && prev.key === key && Math.abs(prev.clientTargetAt - clientTargetAt) < 25 && Date.now() < prev.clientTargetAt) {
          return prev;
        }
        return { key, clientTargetAt };
      });
      return;
    }
    // With unequal bonuses our timer can expire while the opponent is
    // still playing. Never re-arm an already elapsed deadline every 20ms.
    if (!m.round.endsAt || m.round.endsAt <= res.serverNow) {
      setDeadlineAnchor((prev) => (prev ? null : prev));
      return;
    }
    const key = `${m.id}:${m.round.roundNumber}:end:${m.round.endsAt}`;
    const serverRemainingMs = Math.max(0, m.round.endsAt - res.serverNow);
    const clientTargetAt = receivedAt + serverRemainingMs + 20;
    setDeadlineAnchor((prev) => {
      if (prev && prev.key === key && Math.abs(prev.clientTargetAt - clientTargetAt) < 25 && Date.now() < prev.clientTargetAt) {
        return prev;
      }
      return { key, clientTargetAt };
    });
  }, []);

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
            pollAbortRef.current = controller;
            // Initial loads need enough time for the database's 10-second connection timeout.
            const timer = setTimeout(() => controller.abort(), dataRef.current ? 8_000 : 15_000);
            try {
              startedAt = Date.now();
              d = await voyageRequest<RankedLobbyResponse>(url, "GET", undefined, controller.signal);
              receivedAt = Date.now();
            } catch (err) {
              if (startActionSeq !== actionSeq.current || version !== scope.current) return;
              if (controller.signal.aborted) throw new Error("Ranked is taking too long to respond. Please try again.");
              throw err;
            } finally {
              clearTimeout(timer);
              if (pollAbortRef.current === controller) pollAbortRef.current = null;
            }
            break;
          } catch (err) {
            if (startActionSeq !== actionSeq.current || version !== scope.current) return;
            lastErr = err;
            if (attempt + 1 >= maxAttempts) throw err;
            await new Promise((r) => setTimeout(r, 350 * (attempt + 1)));
          }
        }
        if (!d) throw lastErr ?? new Error("Could not connect to Ranked.");
        if (version !== scope.current || startActionSeq !== actionSeq.current) return;
        pollFailuresRef.current = 0;
        setServerOffset(rankedClockOffset(d.serverNow, startedAt, receivedAt));
        syncDeadlineAnchor(d, receivedAt);
        const next = d;
        const hasBanNow = Boolean(next.banNotice);
        if (hasBanNow && !hadBanNoticeRef.current) {
          window.dispatchEvent(
            new CustomEvent("luffillion:ban-notice", { detail: { ban: next.banNotice, force: true } }),
          );
        } else if (!hasBanNow && hadBanNoticeRef.current) {
          window.dispatchEvent(
            new CustomEvent("luffillion:ban-notice", { detail: { ban: null, force: false } }),
          );
        }
        hadBanNoticeRef.current = hasBanNow;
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
        if (errorFromPollRef.current) {
          errorFromPollRef.current = false;
          setError("");
        }
      } catch (e) {
        if (version !== scope.current) return;
        pollFailuresRef.current++;
        if (!dataRef.current || force || pollFailuresRef.current >= 3) {
          errorFromPollRef.current = true;
          setError(e instanceof Error ? e.message : "Could not connect to Ranked.");
        }
      } finally {
        pollBusyRef.current = false;
      }
    },
    [syncDeadlineAnchor],
  );

  useEffect(() => {
    const frame = requestAnimationFrame(() => setMutedState(isMuted()));
    return () => cancelAnimationFrame(frame);
  }, []);

  // Poll faster during an active match or queue search, gently in idle lobby, and pause idle tabs in the background.
  const isQueued = Boolean(data?.inQueue && data?.activeMatch?.status !== "active");
  const inAction = data?.activeMatch?.status === "active" || isQueued;
  const yourPickLocked = Boolean(data?.activeMatch?.status === "active" && data.activeMatch.round?.yourPick);
  const inArena = data?.activeMatch?.status === "active" && !data.activeMatch.vote && data.activeMatch.gameMode !== "classic";
  const classic = data?.activeMatch?.status === "active" && !data.activeMatch.vote && data.activeMatch.gameMode === "classic";
  const pollMs = classic ? 700 : inArena ? 1500 : data?.activeMatch?.status === "active" ? (yourPickLocked ? 350 : 500) : isQueued ? 1200 : 20_000;
  useEffect(() => {
    let live = true;
    let running = false;
    let timer: ReturnType<typeof setTimeout> | undefined;
    const run = async () => {
      if (!live || running) return;
      running = true;
      immediatePollRef.current = false;
      const startedAt = Date.now();
      if (inAction || document.visibilityState !== "hidden") {
        await poll(search, inspectingMatchId, false, isQueued);
      }
      running = false;
      if (!live) return;
      if (immediatePollRef.current) {
        immediatePollRef.current = false;
        timer = setTimeout(run, 0);
      } else {
        const elapsed = Date.now() - startedAt;
        const wait = classic
          ? classicPollDelay(dataRef.current?.activeMatch?.round, elapsed, document.visibilityState === "hidden")
          : Math.max(50, pollMs - elapsed);
        timer = setTimeout(run, wait);
      }
    };
    triggerDeadlinePollRef.current = () => {
      if (!live) return;
      if (!running) {
        clearTimeout(timer);
        void run();
      } else {
        immediatePollRef.current = true;
      }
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
      triggerDeadlinePollRef.current = null;
      clearTimeout(timer);
      document.removeEventListener("visibilitychange", onVisible);
    };
  }, [poll, search, inspectingMatchId, pollMs, inAction, isQueued, classic]);

  // The bigger battles are fetched while everyone votes, so the chosen one is already here when it opens.
  const voting = data?.activeMatch?.status === "active" ? data.activeMatch.vote : null, votingOpen = !!voting, voteLean = voting ? voting.result ?? voting.yours : null;
  useEffect(() => { if (votingOpen) fetchArena(voteLean); }, [votingOpen, voteLean]);

  // Synchronize an immediate poll right at the round's deadline so round-end resolution never waits for a 500ms tick.
  useEffect(() => {
    if (!deadlineAnchor) return;
    const delay = Math.max(0, deadlineAnchor.clientTargetAt - Date.now());
    const id = setTimeout(() => {
      triggerDeadlinePollRef.current?.();
    }, delay);
    return () => clearTimeout(id);
  }, [deadlineAnchor]);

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
      if (dataRef.current?.activeMatch?.status === "active") return;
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

  async function sessionChanged(captain: Captain | null, linkedGuest: boolean, keepLogOpen = false) {
    const prior = data?.captain?.id;
    scope.current++;
    setInspectingMatchId(null);
    lastFeedbackRef.current = null;
    await poll(search, null, true);
    if (!keepLogOpen) setAccountOpen(false);
    if (prior && prior !== captain?.id) clearCaptainCache(prior);
    if (linkedGuest && authProgress) clearLinkedGuest(authProgress.day);
    try {
      localStorage.setItem("luffillion:session-changed", String(Date.now()));
    } catch {
      // ignore
    }
  }

  async function act(body: Record<string, unknown>, deferResult?: (ms: number) => void): Promise<boolean> {
    if (!data?.captain) {
      void openAccount();
      return false;
    }
    actionSeq.current++;
    pollAbortRef.current?.abort();
    actBusyRef.current = true;
    setBusy(true);
    setPendingAction(typeof body.action === "string" ? body.action : "");
    errorFromPollRef.current = false;
    setError("");
    const version = scope.current;
    const feedbackMatchId = data.activeMatch?.id;
    const feedbackRound = data.activeMatch?.round?.roundNumber;
    try {
      const startedAt = Date.now();
      const actionName = typeof body.action === "string" ? body.action : "";
      const needsLobbyQuery = !["guess", "forfeit", "vote", "arenaResult", "queue", "unqueue", "playBot"].includes(actionName);
      const res = await voyageRequest<RankedLobbyResponse>("/api/ranked", "POST", {
        accountId: data.captain.id,
        ...(needsLobbyQuery && search ? { q: search } : {}),
        ...body,
      });
      const receivedAt = Date.now();
      if (version !== scope.current) return false;
      if (res.arenaRetryMs && deferResult) {
        deferResult(res.arenaRetryMs);
        return false;
      }
      setServerOffset(rankedClockOffset(res.serverNow, startedAt, receivedAt));
      syncDeadlineAnchor(res, receivedAt);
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
      if (version === scope.current) {
        const msg = e instanceof Error ? e.message : "Action failed. Try again.";
        setError(msg);
        if (msg.includes("banned from Ranked")) {
          window.dispatchEvent(new Event("luffillion:session-changed"));
        }
      }
      return false;
    } finally {
      actBusyRef.current = false;
      if (version === scope.current) { setBusy(false); setPendingAction(""); }
    }
  }

  const shown = data?.activeMatch && inspectingMatchId === data.activeMatch.id ? data.activeMatch : null, knockout = useKnockoutFilm(shown, muted);

  if (!data) {
    return (
      <main className="rk-loading">
        <span className="rk-eyebrow">LUFFILLION ONLINE RANKED</span>
        <h1>{error ? "The Grand Line is rough" : "Scanning the Grand Line…"}</h1>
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
  const fightEnding = !!currentMatch && fight === currentMatch.id && currentMatch.status === "finished" && currentMatch.mode !== "bot" && currentMatch.result?.reason !== "forfeit";

  if (currentMatch?.status === "active") sawLive(currentMatch.id);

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

      {raid && <ArenaPage page="raid" title="Weekly raid" onQuit={() => { setRaid(false); void poll(search, null, true); window.dispatchEvent(new Event("luffillion:pass-updated")); }} />}

      {/* Victory animations belong to Classic. The other battles end by themselves. */}
      {knockout.film}

      {/* A bigger battle is loaded behind the end of the vote, so it can start on the count. */}
      {currentMatch && inspectingMatchId === currentMatch.id && (currentMatch.status === "active" || fightEnding) && currentMatch.gameMode !== "classic" && (!currentMatch.vote || currentMatch.vote.result) && (
        <ArenaFrame key={`arena:${currentMatch.id}`} match={currentMatch} open={!currentMatch.vote} loadAt={currentMatch.vote?.opensAt ? currentMatch.vote.opensAt - 2300 - serverOffset : 0} skill={currentMatch.botSkill ?? Math.max(0, Math.min(1, (botDifficulty(currentMatch.opponent.rankPoints) + 0.9) / 1.85))} muted={muted} error={error}
          onOpen={setFight} onResult={async (r) => {
            setFight(null);
            if (currentMatch.status !== "active") return true;
            let retry = 0;
            const ok = await act({ ...r, action: "arenaResult", matchId: currentMatch.id }, (ms) => { retry = ms; });
            return retry || ok;
          }} onForfeit={() => { setFight(null); return act({ action: "forfeit", matchId: currentMatch.id }); }} />
      )}
      {currentMatch && inspectingMatchId === currentMatch.id && currentMatch.status === "active" && currentMatch.vote ? (
        <ModeVote key={`vote:${currentMatch.id}`} match={currentMatch} serverOffset={serverOffset} tournament={eventActive && currentMatch.mode !== "friendly"} accountId={data.captain?.id ?? null} onVote={(mode) => void act({ action: "vote", matchId: currentMatch.id, mode })}
          onForfeit={() => { if (window.confirm("Forfeit this match?")) void act({ action: "forfeit", matchId: currentMatch.id }); }} />
      ) : currentMatch && inspectingMatchId === currentMatch.id && (currentMatch.status === "active" || fightEnding) && currentMatch.gameMode !== "classic" ? null : currentMatch && inspectingMatchId === currentMatch.id ? (
        <RankedBattle
          key={currentMatch.id}
          match={knockout.match ?? currentMatch}
          after={data.captain && !fightEnding ? currentMatch.gameMode === "davyback" ? <AfterFight key={`after:${currentMatch.id}`} match={currentMatch} accountId={data.captain.id} /> : currentMatch.gameMode === "roulette" ? <AfterSpin key={`sun:${currentMatch.id}`} match={currentMatch} accountId={data.captain.id} /> : null : null}
          holding={knockout.holding}
          filmed={knockout.filmed}
          colosseum={eventActive && currentMatch.mode !== "friendly"}
          feedback={data.feedback}
          serverOffset={serverOffset}
          busy={busy}
          error={error}
          muted={muted}
          onMute={toggleMute}
          onGuess={(guess, trace) => act({ action: "guess", matchId: currentMatch.id, guess, ...(trace ? { trace } : {}) })}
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
          onRaid={() => { if (data.captain) setRaid(true); else void openAccount(); }}
          data={data}
          colosseum={colosseum}
          colosseumActive={eventActive}
          colosseumClockOffset={serverOffset}
          onColosseum={setColosseum}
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
      {!raid && !busy && !accountOpen && !data.inQueue && !inspectingMatchId &&
        currentMatch?.status !== "active" && colosseum?.status === "finished" &&
        colosseum.endsAt && colosseum.yourResult && (
          <section className="tournament-finish px-4 py-5 text-center" aria-label="Final tournament standings">
            <div><h2>Colosseum · Final standings</h2>
            <p>#{colosseum.yourResult.place} · {colosseum.yourResult.points.toLocaleString("en-US")} points</p></div>
            <AdSlot mode="tournament" eventId={colosseum.endsAt} />
          </section>
        )}
    </LadderProvider>
  );
}
