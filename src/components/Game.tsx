"use client";

import ReminderButton from "./remind/ReminderButton";
import ShareButton from "./share/ShareButton";
import { FIND_WORD, rarest, type FindTier } from "./share/make";
import type { Card } from "./share/card";
import { Reset } from "./LocalTime";
import AdSlot from "./AdSlot";
import { useMobileKeyboardViewport } from "@/hooks/useMobileKeyboardViewport";
import "./daily-keyboard.css";
import Link from "next/link";
import { useCallback, useEffect, useRef, useState, type FormEvent } from "react";
import { SAGAS, sagaAt, travelFor } from "@/data/arcs";
import { characterById, DEFAULT_CHARACTER, isCharacterId, type CharacterId } from "@/data/playable-characters";
import {
  DAILY_QUESTION_COUNT,
  FAKE_LUFFILLION_REVEAL_MS,
  MAX_POINTS,
  QUESTION_SECONDS,
  TIER_CONFIG,
  TIER_LABELS,
  TIER_ORDER,
  type Tier,
} from "@/data/tiers";
import PixelWorld, { type RunSignal, type WorldStatus } from "./PixelWorld";
import SagaArrivalBanner from "./SagaArrivalBanner";
import { isChristmasVoyage } from "./pixel/christmas-voyage";
import { ChristmasFrame, ChristmasPic, WreathTimer } from "./ChristmasTrim";
import "./christmas-ui.css";
import Effects from "./Effects";
import CaptainLog, { LogIcon } from "./CaptainLog";
import BerryMark from "./BerryMark";
import ColosseumHomeBanner from "./ColosseumHomeBanner";
import PixelChest from "./PixelChest";
import WantedPosterModal, { buildViralShareText, WantedPosterPreview, type WantedPosterProps } from "./WantedPoster";
import MenuPanel, { type MenuTab } from "./MenuPanel";
import { DonationDialog, PixelHeart } from "./Donation";
import PixelSpeaker from "./PixelSpeaker";
import MatchAnalyticsButton from "./MatchAnalytics";
import { COINS_PER_DAILY_VOYAGE } from "@/lib/coins";
import { useLoading } from "./loading/LoadingGate";
import { OVERFLOW_MAINTENANCE_MESSAGE, RANKED_MAINTENANCE, UPDATE_LIVE } from "@/lib/release";
import ArchivePanel from "./ArchivePanel";
import HintTokenButton from "./HintTokenButton";
import type { BattlePassPlayerState } from "./BattlePassModal";
import { countMistakes } from "@/lib/achievements";
import { Anchor, Menu as MenuIcon, X as CloseIcon } from "lucide-react";
import { firstOpen, fromRecap, mergeProgress, type Captain, type FinishedVoyage, type Progress, type QState } from "@/lib/voyage";
import { cacheRun, checkpointBody, clearCaptainCache, clearLinkedGuest, readLocalRun, voyageRequest } from "@/lib/voyage-client";
import {
  isMuted,
  playClick,
  playMapUnroll,
  playNext,
  playPull,
  playSaga,
  playSetSail,
  playSuggest,
  playTick,
  playTimeout,
  playWrong,
  setMuted,
} from "@/lib/sound";

interface DailyQuestion {
  index: number;
  id: string;
  prompt: string;
  hint: string;
  counts: Record<Tier, number>;
}

interface DailyResponse {
  day: string;
  /** A past day replayed from the Archive (treasure update). */
  archive?: boolean;
  captain: Captain | null;
  equippedCharacter: CharacterId;
  newlyUnlocked?: string[];
  finished: FinishedVoyage | null;
  checkpoint: Progress | null;
  nextRunInMs: number;
  questions: DailyQuestion[];
  seconds: number;
  maxPoints: number;
  serverNow: number;
}

interface RevealItem {
  name: string;
  points: number;
  found: number;
}

interface Reveal {
  total: number;
  totalFound: number;
  tiers: Record<Tier, RevealItem[]>;
}

const EMPTY_Q: QState = { attempts: 0, wrong: [] };

/** Keeps ?archive=YYYY-MM-DD in the address bar while replaying a past day, so a refresh resumes it. */
function syncArchiveUrl(day: string | null) {
  try {
    const url = new URL(window.location.href);
    if (day) url.searchParams.set("archive", day); else url.searchParams.delete("archive");
    window.history.replaceState(window.history.state, "", url);
  } catch { /* The replay still works without the URL. */ }
}
const archiveDateLabel = (day: string) =>
  new Date(`${day}T12:00:00Z`).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric", timeZone: "UTC" });
const LIMIT_MS = QUESTION_SECONDS * 1000;
/** Each captain who finishes the Daily Voyage counts as this many in the player counts shown. */
const PLAYER_COUNT_MULTIPLIER = 2;
/** Shown player count (rank stays consistent: everyone ahead of you counts double too). */
const shownPlayers = (n: number) => n * PLAYER_COUNT_MULTIPLIER;
const shownRank = (rank: number) => (rank - 1) * PLAYER_COUNT_MULTIPLIER + 1;
interface RunStats {
  day: string;
  total: number;
  average: number;
  top: number;
  binSize: number;
  bins: { from: number; to: number; count: number }[];
  you: { score: number; solved: number; beat: number; rank: number } | null;
}

export default function Game({
  colosseumPreviewPhase,
}: {
  colosseumPreviewPhase?: "upcoming" | "live";
} = {}) {
  const [daily, setDaily] = useState<DailyResponse | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [loadRetry, setLoadRetry] = useState(0);
  const [progress, setProgress] = useState<Progress | null>(null);
  const [viewIndex, setViewIndex] = useState(0);
  const [reveals, setReveals] = useState<Record<number, Reveal>>({});
  const [now, setNow] = useState(0);
  const [guess, setGuess] = useState("");
  const [busy, setBusy] = useState(false);
  /** The guess the server is checking right now (shown as a "checking" chip). */
  const [pendingGuess, setPendingGuess] = useState<string | null>(null);
  /** A guess submitted while another was still being checked; sent as soon as that one returns. */
  const queuedGuess = useRef<string | null>(null);
  const warmedQuestions = useRef(new Set<string>());
  const [message, setMessage] = useState<string | null>(null);
  const [suggestion, setSuggestion] = useState<{ q: number; name: string; typed: string } | null>(null);
  const [fx, setFx] = useState<{ id: number; tier: Tier } | null>(null);
  // Keep navigation locked briefly for Noland's celebration; scoring is always the real value.
  const [fakeBait, setFakeBait] = useState<{ id: number; questionIndex: number } | null>(null);
  useEffect(() => {
    if (!fakeBait) return;
    const timer = window.setTimeout(() => setFakeBait(null), FAKE_LUFFILLION_REVEAL_MS);
    return () => window.clearTimeout(timer);
  }, [fakeBait]);
  const [runSignal, setRunSignal] = useState<RunSignal | null>(null);
  const [initialPos, setInitialPos] = useState(0);
  const [sagaBanner, setSagaBanner] = useState<{ id: number; saga: number } | null>(null);
  const lastSaga = useRef<number | null>(null);
  const [nopeOn, setNopeOn] = useState(false);
  const [copied, setCopied] = useState(false);
  const [world, setWorld] = useState<WorldStatus>({ pct: 0, arc: "East Blue", saga: 0, running: false });
  const [menuTab, setMenuTab] = useState<MenuTab | null>(null);
  const [donationOpen, setDonationOpen] = useState(false);
  const donationTrigger = useRef<HTMLButtonElement | null>(null);
  const hamburgerOpen = menuTab !== null;
  /** Past day being replayed from the Archive; null = today's daily voyage. */
  const archiveRequest = useRef<string | null>(null);
  const archiveUrlRead = useRef(false);
  const [achievementRevision, setAchievementRevision] = useState(0);
  const [equippedCharacter, setEquippedCharacter] = useState<CharacterId>(DEFAULT_CHARACTER);
  const awardOwner = useRef<string | null>(null);
  const returnToMenu = useRef<MenuTab | null>(null);
  const [nextRunAt, setNextRunAt] = useState(0);
  const [showCountdown, setShowCountdown] = useState(true);
  const [stats, setStats] = useState<RunStats | null>(null);
  const [muted, setMutedState] = useState(false);
  const [accountOpen, setAccountOpen] = useState(false);
  const [accountMode, setAccountMode] = useState<"login" | "register">("login");
  const [claimRewardPrompt, setClaimRewardPrompt] = useState(false);
  const [posterOpen, setPosterOpen] = useState(false);
  const [saveMessage, setSaveMessage] = useState("");
  useLoading(!loadError && (!daily || !progress), "home");
  /** Season 1 Battle Pass: XP toast after finishing the voyage. */
  const [bpState, setBpState] = useState<BattlePassPlayerState | null>(null);
  const [xpToasts, setXpToasts] = useState<{ id: number; amount: number }[]>([]);
  const pushXpToast = useCallback((amount: number) => {
    if (amount <= 0) return;
    const id = Date.now() + Math.random();
    setXpToasts(prev => [...prev, { id, amount }]);
    setTimeout(() => setXpToasts(prev => prev.filter(t => t.id !== id)), 2600);
  }, []);
  const scopeVersion = useRef(0);
  const revealLoading = useRef(new Set<number>());
  const nopeTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const inputRef = useRef<HTMLInputElement | null>(null);
  const gameRootRef = useRef<HTMLDivElement | null>(null);
  const answerDockRef = useRef<HTMLDivElement | null>(null);
  const lastTickRef = useRef<string>("");

  useEffect(() => {
    const frame = requestAnimationFrame(() => setMutedState(isMuted()));
    return () => cancelAnimationFrame(frame);
  }, []);

  function toggleMute() {
    const next = !muted;
    setMuted(next);
    setMutedState(next);
    if (!next) playClick();
  }

  // Season 1 pass state (level, Hint Tokens, equipped cosmetics) — loads as soon as a captain is known.
  useEffect(() => {
    if (!daily?.captain || bpState) return;
    let alive = true;
    voyageRequest<BattlePassPlayerState>("/api/battle-pass")
      .then(d => { if (alive) setBpState(d); })
      .catch(() => { /* the Pass tab still works; badges stay hidden */ });
    return () => { alive = false; };
  }, [daily?.captain, bpState]);

  // Rewards claimed in the pass tab must immediately update the in-game token balance and chests/berries.
  useEffect(() => {
    if (!daily?.captain) return;
    const refresh = () => {
      void voyageRequest<BattlePassPlayerState>("/api/battle-pass").then(setBpState).catch(() => undefined);
      setAchievementRevision(n => n + 1);
    };
    window.addEventListener("luffillion:pass-updated", refresh);
    return () => window.removeEventListener("luffillion:pass-updated", refresh);
  }, [daily?.captain]);

  // Hydrate the session and its save together, before enabling any timer or write.
  const loadRun = useCallback(async (expectedCaptain?: string | null, signal?: AbortSignal) => {
    const version = ++scopeVersion.current;
    const archiveDay = archiveRequest.current;
    const d = await voyageRequest<DailyResponse>(archiveDay ? `/api/daily?day=${encodeURIComponent(archiveDay)}` : "/api/daily", "GET", undefined, signal);
    if (version !== scopeVersion.current) return;
    if (expectedCaptain !== undefined && (d.captain?.id ?? null) !== expectedCaptain) {
      throw new Error("The session cookie wasn't available. Allow site cookies and try again.");
    }
    const ids = d.questions.map(q => q.id);
    const local = readLocalRun(d.day, ids, d.captain?.id);
    let p: Progress = local ?? { day: d.day, ids, q: {}, runs: [] };
    if (d.checkpoint) p = mergeProgress(d.checkpoint, p);
    if (d.finished) p = fromRecap(d.finished) ?? p;
    const complete = !!d.finished || firstOpen(p) >= DAILY_QUESTION_COUNT;
    revealLoading.current.clear();
    setReveals({}); setGuess(""); setMessage(null); setSuggestion(null); setBusy(false);
    setMenuTab(null);
    if (awardOwner.current !== (d.captain?.id ?? null)) {
      awardOwner.current = d.captain?.id ?? null;
    }
    setRunSignal(null); setFx(null); setSagaBanner(null); setCopied(false);
    lastSaga.current = null; finishedLive.current = complete;
    setSaveMessage(""); setStats(null); setLoadError(null);
    setNextRunAt(Date.now() + d.nextRunInMs); setShowCountdown(complete);
    setDaily(d); setProgress(p); setViewIndex(complete ? DAILY_QUESTION_COUNT : firstOpen(p));
    setEquippedCharacter(d.captain && isCharacterId(d.equippedCharacter) ? d.equippedCharacter : DEFAULT_CHARACTER);
    setInitialPos(d.finished?.score ?? p.runs.reduce((sum, r) => sum + travelFor(r.points), 0));
    setNow(Date.now());
    if (d.captain) {
      if (!d.archive) {
        // Achievement backfills can scan old scoreboards. They must not delay
        // restoring the authoritative save or allow a stale account's toast through.
        const captainId = d.captain.id;
        void voyageRequest<{ captainId: string; newlyUnlocked: string[] }>("/api/daily/achievements")
          .then(result => {
            if (result.captainId !== captainId || awardOwner.current !== captainId) return;
            if (result.newlyUnlocked.length) setAchievementRevision(n => n + 1);
          }).catch(() => { /* The collection and completed runs retry achievement evaluation. */ });
      }
    }
    setAchievementRevision(n => n + 1);
  }, []);

  // Switch between today's voyage and a past day from the Archive.
  async function openVoyageDay(day: string | null) {
    playClick();
    const running = progress && !runDone ? progress.q[firstOpen(progress)] : undefined;
    if (running?.started && !running.status && Date.now() - running.started < LIMIT_MS) {
      setMenuTab(null);
      setMessage("Finish the question on deck before changing voyages.");
      return;
    }
    const previous = archiveRequest.current;
    archiveRequest.current = day;
    try {
      await loadRun(daily?.captain?.id ?? null);
      syncArchiveUrl(day);
    } catch (e) {
      archiveRequest.current = previous;
      setMessage(e instanceof Error ? e.message : "Couldn't open that voyage. Try again.");
    }
  }

  function openAccount() { playClick(); setMenuTab(null); setAccountMode("login"); setClaimRewardPrompt(false); setAccountOpen(true); }
  function openClaimChest() { playClick(); setMenuTab(null); setAccountMode("register"); setClaimRewardPrompt(true); setAccountOpen(true); }
  function openAccountForMenu(tab: MenuTab) { playClick(); returnToMenu.current = tab; setMenuTab(null); setAccountMode("login"); setClaimRewardPrompt(false); setAccountOpen(true); }
  async function sessionChanged(captain: Captain | null, linkedGuest: boolean, keepLogOpen = false) {
    const previous = daily?.captain?.id;
    if (previous !== captain?.id) { awardOwner.current = null; }
    setBpState(null);
    if (archiveRequest.current) { archiveRequest.current = null; syncArchiveUrl(null); }
    await loadRun(captain?.id ?? null);
    if (captain && returnToMenu.current && !keepLogOpen) {
      const target = returnToMenu.current;
      returnToMenu.current = null;
      setAccountOpen(false); setMenuTab(target);
    }
    if (previous && previous !== captain?.id) clearCaptainCache(previous);
    if (linkedGuest && daily) clearLinkedGuest(daily.day);
    try { localStorage.setItem("luffillion:session-changed", String(Date.now())); } catch { /* Optional tab notification. */ }
  }

  const activeCaptainId = daily?.captain?.id;
  useEffect(() => {
    const refreshSession = (event: StorageEvent) => {
      if (event.key !== "luffillion:session-changed") return;
      if (activeCaptainId) clearCaptainCache(activeCaptainId);
      awardOwner.current = null;
      if (archiveRequest.current) { archiveRequest.current = null; syncArchiveUrl(null); }
      setAccountOpen(false); setDaily(null); setProgress(null); setStats(null); setBpState(null);
      loadRun().catch(() => setLoadError("Your session changed. Refresh to reopen the game."));
    };
    window.addEventListener("storage", refreshSession);
    return () => window.removeEventListener("storage", refreshSession);
  }, [activeCaptainId, loadRun]);

  useEffect(() => {
    let cancelled = false;
    // A shared ?archive=YYYY-MM-DD link (or a refresh mid-replay) reopens that past voyage.
    if (UPDATE_LIVE && !archiveUrlRead.current) {
      archiveUrlRead.current = true;
      const requested = new URLSearchParams(window.location.search).get("archive");
      if (requested && /^\d{4}-\d{2}-\d{2}$/.test(requested)) archiveRequest.current = requested;
    }
    let controller: AbortController | null = null;
    const loadWithRetry = async () => {
      let lastError: unknown;
      for (let attempt = 0; attempt < 3; attempt++) {
        if (cancelled) return;
        controller = new AbortController();
        // Give the database time to reconnect (its own timeout is 10 seconds).
        const timeout = setTimeout(() => controller?.abort(), 15_000);
        try {
          await loadRun(undefined, controller.signal);
          return;
        } catch (error) {
          if (cancelled) return;
          const timedOut = controller.signal.aborted;
          lastError = timedOut ? new Error("The server is taking too long. Please try again.") : error;
          // A timed-out archive is retried, not silently switched to today's run.
          if (!timedOut && archiveRequest.current) { archiveRequest.current = null; syncArchiveUrl(null); attempt--; continue; }
          // A timed-out request can recover on the next attempt, just like a network error.
          if (attempt < 2) await new Promise((resolve) => setTimeout(resolve, 500 * 2 ** attempt));
        } finally {
          clearTimeout(timeout);
        }
      }
      if (!cancelled) {
        setLoadError(lastError instanceof Error ? lastError.message : "Could not load today's run.");
      }
    };
    void loadWithRetry();
    return () => { cancelled = true; controller?.abort(); };
  }, [loadRun, loadRetry]);

  // Finishing live: let the finale run + effects play, then show the countdown.
  const finishedLive = useRef(false);
  useEffect(() => {
    if (!progress || firstOpen(progress) < DAILY_QUESTION_COUNT || showCountdown || finishedLive.current) return;
    finishedLive.current = true;
    const id = setTimeout(() => setShowCountdown(true), 5000);
    return () => clearTimeout(id);
  }, [progress, showCountdown]);

  // When the countdown reaches zero, the next day's run loads automatically.
  useEffect(() => {
    if (nextRunAt && now >= nextRunAt && !daily?.archive) {
      const frame = requestAnimationFrame(() => {
        setNextRunAt(0);
        loadRun().catch(() => setMessage("Could not load the new run. Please refresh."));
      });
      return () => cancelAnimationFrame(frame);
    }
  }, [now, nextRunAt, loadRun, daily?.archive]);

  const runDone = !!daily?.finished || (!!progress && firstOpen(progress) >= DAILY_QUESTION_COUNT);

  // First completion is immutable on the server. A restored run only fetches stats.
  useEffect(() => {
    if (!runDone || !progress || !daily) return;
    let live = true;
    let retry: ReturnType<typeof setTimeout>;
    const version = scopeVersion.current;
    const current = () => live && scopeVersion.current === version;
    const save = async () => {
      try {
        const accountId = daily.captain?.id ?? null;
        const answers = daily.questions.map((_, i) => progress.q[i]?.answer ?? "");
        const mistakes = countMistakes(progress);
        if (daily.archive) {
          // Archive replays are saved apart from the daily runs: no leaderboard or stats.
          let berries = 0;
          if (!daily.finished) {
            const data = await voyageRequest<{ finished: FinishedVoyage; newlyUnlocked?: string[]; berriesEarned?: number }>("/api/run", "POST", { accountId, day: progress.day, answers, mistakes, archive: true });
            if (!current()) return;
            setAchievementRevision(n => n + 1);
            berries = data.berriesEarned ?? 0;
          }
          setSaveMessage(`✓ Archive voyage saved${berries ? ` · +${berries} berries` : ""}.`);
          return;
        }
        // Backfill old guest score-only recaps if the browser still has the answers.
        const backfill = daily.finished && !daily.finished.legs && firstOpen(progress) === DAILY_QUESTION_COUNT;
        const data = !daily.finished || backfill
          ? await voyageRequest<RunStats & { finished?: FinishedVoyage; newlyUnlocked?: string[]; xpGained?: number }>("/api/run", "POST", { accountId, day: progress.day, answers, mistakes })
          : await voyageRequest<RunStats & { finished?: FinishedVoyage; newlyUnlocked?: string[]; xpGained?: number }>(`/api/run?day=${progress.day}`);
        if (!current()) return;
        if (!data.you) throw new Error("Your session changed. Reload the game to reconnect.");
        if (data.finished?.legs?.some((leg, i) => (leg.answer ?? "") !== answers[i])) {
          await loadRun(accountId); // Another device finished first.
          return;
        }
        setStats(data); setSaveMessage(daily.captain ? "✓ Voyage saved to your Captain's Log." : "");
        setAchievementRevision(n => n + 1);
        // Captain XP earned on this voyage: float a toast and refresh the Season Pass state.
        if ((data.xpGained ?? 0) > 0) pushXpToast(data.xpGained!);
        if (daily.captain) {
          voyageRequest<BattlePassPlayerState>("/api/battle-pass").then(setBpState).catch(() => undefined);
        }
      } catch (e) {
        if (!current()) return;
        setSaveMessage(e instanceof Error ? e.message : "Couldn't save your score. Retrying…");
        retry = setTimeout(save, 8000);
      }
    };
    void save();
    return () => { live = false; clearTimeout(retry); };
  }, [runDone, progress, daily, loadRun, pushXpToast]);

  useEffect(() => {
    if (!runDone || !showCountdown || !daily || daily.archive) return;
    let live = true;
    const refresh = () => voyageRequest<RunStats>(`/api/run?day=${daily.day}`)
      .then(d => { if (live && d.you) setStats(d); }).catch(() => undefined);
    const id = setInterval(refresh, 30000);
    return () => { live = false; clearInterval(id); };
  }, [runDone, showCountdown, daily]);

  const lastImmediateCheckpointSig = useRef("");
  const checkpointSeqRef = useRef(0);
  const progressRef = useRef(progress);
  progressRef.current = progress;

  // Guest saves remain on this device. Captain saves are also checkpointed to Postgres.
  useEffect(() => {
    if (!progress || !daily) return;
    const accountId = daily.captain?.id;
    const solvedSig = Object.entries(progress.q)
      .map(([k, v]) => `${k}:${v.status ?? ""}:${v.answer ?? ""}`)
      .join("|");
    const milestoneSig = `${accountId ?? "guest"}:${progress.day}:` + Object.entries(progress.q)
      .map(([k, v]) => `${k}:${v.started ? 1 : 0}:${v.status ?? ""}:${v.answer ?? ""}`)
      .join("|");
    const isMilestone = milestoneSig !== lastImmediateCheckpointSig.current;
    const justSolved = isMilestone && solvedSig.includes("solved");

    // Defer localStorage serialization + network checkpoint slightly after a correct answer so
    // Frame 0 of the rarity burst + runner sprint has zero main-thread/React-render contention.
    const cacheDelayMs = justSolved ? 320 : 0;
    const cacheTimer = cacheDelayMs
      ? setTimeout(() => cacheRun(progress, accountId), cacheDelayMs)
      : (cacheRun(progress, accountId), null);

    // Archive replays only keep a browser save; the server copy is written once they finish.
    if (!accountId || runDone || daily.archive || !Object.keys(progress.q).length) {
      return () => { if (cacheTimer) clearTimeout(cacheTimer); };
    }
    let live = true;
    let retry: ReturnType<typeof setTimeout>;
    const version = scopeVersion.current;
    const seq = ++checkpointSeqRef.current;
    const current = () => live && version === scopeVersion.current && seq === checkpointSeqRef.current;

    const delayMs = justSolved ? 420 : isMilestone ? 40 : 1500;

    const sync = async () => {
      lastImmediateCheckpointSig.current = milestoneSig;
      try {
        const saved = await voyageRequest<{ complete: boolean; progress: Progress | null; newlyUnlocked?: string[] }>("/api/account/progress", "PUT", {
          accountId, progress: checkpointBody(progress),
        });
        if (!current()) return;
        if (saved.complete) { await loadRun(accountId); return; }
        // Only merge remote checkpoint state when another device actually solved/expired/started
        // a question not yet reflected locally (never on millisecond started-timestamp clamping,
        // and never yanking viewIndex away from a question the player just solved).
        const latestLocal = progressRef.current;
        if (saved.progress && latestLocal && Object.entries(saved.progress.q).some(([i, v]) => {
          const local = latestLocal.q[Number(i)];
          if (!local) return Boolean(v.started || v.status);
          if (Boolean(v.started) !== Boolean(local.started)) return Boolean(v.started) && !local.started;
          if ((v.status ?? "") !== (local.status ?? "")) return Boolean(v.status) && !local.status;
          return false;
        })) {
          const merged = mergeProgress(latestLocal, saved.progress);
          setProgress(merged);
          setViewIndex((cur) => {
            const curState = latestLocal.q[cur];
            // Stay on the current card if the player is viewing a result or actively answering it.
            if (curState?.status || curState?.started) return cur;
            return firstOpen(merged);
          });
        }
        const okMsg = "✓ Checkpoint saved. Your timer follows you across devices.";
        setSaveMessage((prev) => (prev === okMsg ? prev : okMsg));
        if (saved.newlyUnlocked?.length) {
          setAchievementRevision(n => n + 1);
        }
      } catch (e) {
        if (!current()) return;
        const errMsg = e instanceof Error ? e.message : "Checkpoint not synced. Retrying…";
        setSaveMessage((prev) => (prev === errMsg ? prev : errMsg));
        retry = setTimeout(sync, 6000);
      }
    };
    const debounceId = setTimeout(() => void sync(), delayMs);
    return () => {
      live = false;
      if (cacheTimer) clearTimeout(cacheTimer);
      clearTimeout(debounceId);
      clearTimeout(retry);
    };
  }, [daily, progress, runDone, loadRun]);

  const activeIndex = runDone ? DAILY_QUESTION_COUNT : progress ? firstOpen(progress) : 0;
  const allDone = progress ? activeIndex >= DAILY_QUESTION_COUNT : false;
  const activeQuestionClockRunning = Boolean(!runDone && progress?.q[activeIndex]?.started && !progress.q[activeIndex]?.status);
  const nextVoyageClockRunning = Boolean(runDone && showCountdown && !daily?.archive);

  // Only tick `now` while an active question timer (200ms) or the next-voyage clock (1s) is running,
  // avoiding 10 full-page React re-renders/sec when idle, between questions, or browsing menus.
  useEffect(() => {
    if (!activeQuestionClockRunning && !nextVoyageClockRunning) return;
    const stepMs = activeQuestionClockRunning ? 200 : 1000;
    const frame = requestAnimationFrame(() => setNow(Date.now()));
    const id = setInterval(() => setNow(Date.now()), stepMs);
    return () => {
      cancelAnimationFrame(frame);
      clearInterval(id);
    };
  }, [activeQuestionClockRunning, nextVoyageClockRunning]);

  // Time out the active question.
  useEffect(() => {
    if (!progress || activeIndex >= DAILY_QUESTION_COUNT) return;
    const st = progress.q[activeIndex];
    if (st?.started && !st.status && now - st.started >= LIMIT_MS) {
      const frame = requestAnimationFrame(() => {
        playTimeout();
        setProgress((p) => {
          const current = p?.q[activeIndex];
          // A correct answer may have arrived while the frame was waiting.
          if (!p || !current?.started || current.status || current.started !== st.started) return p;
          return { ...p, q: { ...p.q, [activeIndex]: { ...current, status: "expired", points: 0 } } };
        });
        // Last question timed out: still give Luffy his closing victory run.
        if (activeIndex === DAILY_QUESTION_COUNT - 1) {
          const pos = progress.runs.reduce((sum, r) => sum + travelFor(r.points), 0);
          setRunSignal({ id: Date.now(), to: pos, ms: 2600, tier: null, final: true });
        }
      });
      return () => cancelAnimationFrame(frame);
    }
  }, [now, progress, activeIndex]);

  // Answer lists stay hidden until all 7 questions are over, then load in one batch request for the recap.
  useEffect(() => {
    if (!progress || !daily || !runDone) return;
    const missing = Array.from({ length: DAILY_QUESTION_COUNT }, (_, i) => i).some(
      (i) => !reveals[i] && !revealLoading.current.has(i),
    );
    if (!missing) return;
    const version = scopeVersion.current;
    for (let i = 0; i < DAILY_QUESTION_COUNT; i++) revealLoading.current.add(i);
    fetch(`/api/reveal?all=1${daily.archive ? `&day=${encodeURIComponent(daily.day)}` : ""}`)
      .then((r) => r.json())
      .then((data: { items?: (Reveal & { questionId: string })[]; error?: string }) => {
        if (version !== scopeVersion.current || data.error || !Array.isArray(data.items)) return;
        const byId = new Map(data.items.map((item) => [item.questionId, item]));
        setReveals((prev) => {
          const next = { ...prev };
          daily.questions.forEach((q, idx) => {
            const found = byId.get(q.id);
            if (found) next[idx] = found;
          });
          return next;
        });
      })
      .catch(() => undefined)
      .finally(() => {
        if (version === scopeVersion.current) revealLoading.current.clear();
      });
  }, [progress, daily, reveals, runDone]);

  const question = daily?.questions[viewIndex];
  const qs: QState = progress?.q[viewIndex] ?? EMPTY_Q;
  const isActive = viewIndex === activeIndex && !allDone;
  const waitingToStart = isActive && !qs.started;
  const timerRunning = isActive && Boolean(qs.started) && !qs.status;
  const remainingMs = qs.started && !qs.status ? Math.max(0, LIMIT_MS - (now - qs.started)) : LIMIT_MS;
  const remainingSec = Math.ceil(remainingMs / 1000);
  const totalScore = daily?.finished?.score ?? (progress
    ? Object.values(progress.q).reduce((sum, q) => sum + (q?.status === "solved" ? q.points ?? 0 : 0), 0)
    : 0);
  const journeyPos = daily?.finished?.score ?? (progress ? progress.runs.reduce((sum, r) => sum + travelFor(r.points), 0) : 0);
  const activeCharacter = characterById(equippedCharacter);
  const hasGoldHat = Boolean(
    daily?.finished?.legs?.some((leg) => leg.tier === "luffillion") ||
      (progress &&
        (Object.values(progress.q).some((st) => st?.status === "solved" && st.tier === "luffillion") ||
          progress.runs.some((r) => r.tier === "luffillion"))),
  );

  useMobileKeyboardViewport(gameRootRef, answerDockRef, inputRef, Boolean(daily && progress), timerRunning);

  useEffect(() => {
    if (timerRunning) inputRef.current?.focus();
  }, [timerRunning, viewIndex]);

  // Wake the guess server and build the answer index for the upcoming question before the first
  // guess, so that guess doesn't pay for a cold start.
  const upcomingQuestionId = daily && !runDone && activeIndex < DAILY_QUESTION_COUNT ? daily.questions[activeIndex]?.id : undefined;
  const upcomingArchiveDay = daily?.archive ? daily.day : undefined;
  useEffect(() => {
    if (!upcomingQuestionId) return;
    const key = `${upcomingArchiveDay ?? ""}:${upcomingQuestionId}`;
    if (warmedQuestions.current.has(key)) return;
    warmedQuestions.current.add(key);
    void fetch("/api/guess", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ questionId: upcomingQuestionId, warm: true, ...(upcomingArchiveDay ? { day: upcomingArchiveDay } : {}) }),
    }).catch(() => undefined);
  }, [upcomingQuestionId, upcomingArchiveDay]);

  // Subtle countdown ticks in the final 5 seconds of a question.
  useEffect(() => {
    if (!timerRunning || remainingSec > 5 || remainingSec < 1) return;
    const key = `${viewIndex}:${remainingSec}`;
    if (lastTickRef.current === key) return;
    lastTickRef.current = key;
    playTick(remainingSec <= 3);
  }, [timerRunning, remainingSec, viewIndex]);

  function handleWorld(status: WorldStatus) {
    setWorld(status);
    if (lastSaga.current === null) {
      lastSaga.current = status.saga;
      return;
    }
    if (status.saga !== lastSaga.current) {
      lastSaga.current = status.saga;
      if (status.saga > 0) {
        playSaga();
        setSagaBanner({ id: Date.now(), saga: status.saga });
      }
    }
  }

  function triggerNope() {
    setNopeOn(true);
    if (nopeTimer.current) clearTimeout(nopeTimer.current);
    nopeTimer.current = setTimeout(() => setNopeOn(false), 450);
  }

  function submitGuess(e: FormEvent) {
    e.preventDefault();
    const typed = guess.trim();
    // Pressing Enter again takes the "did you mean" answer, whether the box is empty or holds the same guess.
    if (canAcceptSuggestion && (!typed || typed.toLowerCase() === suggestion?.typed.toLowerCase())) return acceptSuggestion();
    if (!typed) return;
    playClick();
    void sendGuess(typed);
  }

  const canAcceptSuggestion = Boolean(suggestion && suggestion.q === viewIndex && !busy);

  function acceptSuggestion() {
    if (!suggestion || suggestion.q !== viewIndex) return;
    playSuggest();
    void sendGuess(suggestion.name);
  }

  async function sendGuess(text: string) {
    if (!daily || !progress || !isActive) return;
    if (!text || !qs.started || qs.status) return;
    if (Date.now() - qs.started >= LIMIT_MS) return;
    // Still checking the last guess: clear the box right away and send this one next.
    if (busy) {
      queuedGuess.current = text;
      setGuess("");
      return;
    }

    const version = scopeVersion.current;
    setBusy(true);
    setPendingGuess(text);
    setGuess("");
    setMessage(null);
    setSuggestion(null);
    try {
      const res = await fetch("/api/guess", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ questionId: daily.questions[viewIndex].id, guess: text, ...(daily.archive ? { day: daily.day } : {}) }),
      });
      const data = await res.json();
      if (version !== scopeVersion.current) return;
      if (!res.ok) {
        setMessage(data.error ?? "Something went wrong.");
        return;
      }

      if (data.correct) {
        const tier = data.tier as Tier;
        const points = data.points as number;
        const newTotal = journeyPos + travelFor(points);
        const arc = sagaAt(newTotal).name;
        const stamp = Date.now();
        setProgress((p) =>
          p
            ? {
                ...p,
                q: {
                  ...p.q,
                  [viewIndex]: {
                    ...qs,
                    attempts: qs.attempts + 1,
                    status: "solved",
                    tier,
                    points,
                    answer: data.name as string,
                  },
                },
                runs: [...p.runs, { questionIndex: viewIndex, tier, points, arc }],
              }
            : p,
        );
        if (tier === "fake-luffillion") setFakeBait({ id: stamp, questionIndex: viewIndex });
        playPull(tier);
        const visualTier = tier === "fake-luffillion" ? "luffillion" : tier;
        setRunSignal({
          id: stamp,
          to: newTotal,
          ms: TIER_CONFIG[visualTier].runMs,
          tier: visualTier,
          final: viewIndex === DAILY_QUESTION_COUNT - 1,
        });
        setFx({ id: stamp, tier });
        queuedGuess.current = null;
      } else {
        playWrong();
        const wrong = qs.wrong.some((w) => w.toLowerCase() === text.toLowerCase()) ? qs.wrong : [text, ...qs.wrong];
        setProgress((p) =>
          p
            ? {
                ...p,
                q: { ...p.q, [viewIndex]: { ...qs, attempts: qs.attempts + 1, wrong } },
              }
            : p,
        );
        triggerNope();
        if (typeof data.suggestion === "string" && data.suggestion) {
          setSuggestion({ q: viewIndex, name: data.suggestion, typed: text });
        }
      }
    } catch {
      if (version === scopeVersion.current) {
        setMessage("Network hiccup. Try again.");
        // Give the guess back so it can be resent with one tap.
        setGuess((current) => current || text);
      }
    } finally {
      if (version === scopeVersion.current) {
        setPendingGuess(null);
        setBusy(false);
      }
    }
  }

  // A guess entered while the previous one was still being checked goes out right after it.
  useEffect(() => {
    if (busy || !queuedGuess.current) return;
    const text = queuedGuess.current;
    queuedGuess.current = null;
    void sendGuess(text);
    // sendGuess is recreated every render; only a finished check should flush the queue.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [busy]);

  function startActiveQuestion() {
    playSetSail();
    const stamp = Date.now();
    setNow(stamp);
    setSuggestion(null);
    setMessage(null);
    setGuess("");
    setViewIndex(activeIndex);
    setProgress((p) => {
      if (!p || activeIndex >= DAILY_QUESTION_COUNT || p.q[activeIndex]?.started) return p;
      return {
        ...p,
        q: {
          ...p.q,
          [activeIndex]: { ...(p.q[activeIndex] ?? EMPTY_Q), started: stamp },
        },
      };
    });
  }

  function nextQuestion() {
    playNext();
    const target = viewIndex + 1 < activeIndex ? activeIndex : viewIndex + 1;
    const stamp = Date.now();
    setNow(stamp);
    setSuggestion(null);
    setMessage(null);
    setGuess("");
    setViewIndex(target);
    if (target === activeIndex && target < DAILY_QUESTION_COUNT) {
      setProgress((p) => {
        if (!p || p.q[target]?.started) return p;
        return {
          ...p,
          q: {
            ...p.q,
            [target]: { ...(p.q[target] ?? EMPTY_Q), started: stamp },
          },
        };
      });
    }
  }

  function shareResults() {
    playClick();
    if (!progress || !daily) return;
    const tiers = daily.questions.map((_, i) => {
      const st = progress.q[i];
      if (st?.status === "solved" && st.tier) return st.tier;
      return daily.finished?.legs?.[i]?.tier ?? null;
    });
    const hasLegRecap = tiers.some(Boolean) || firstOpen(progress) >= DAILY_QUESTION_COUNT;
    const beatPercent = stats?.you && stats.total > 1 ? stats.you.beat : null;
    const rankNum = stats?.you ? shownRank(stats.you.rank) : null;
    const text = hasLegRecap
      ? buildViralShareText({ day: daily.day, score: totalScore, tiers, beatPercent, rank: rankNum })
      : `🏴‍☠️ Luffillion ${daily.day}: ${totalScore}/${MAX_POINTS} pts (${daily.finished?.solved ?? 0}/${DAILY_QUESTION_COUNT} answered)${beatPercent !== null ? `\nBeat ${beatPercent}% of pirates` : ""}\nPlay today's voyage: https://luffillion.com`;
    navigator.clipboard?.writeText(text).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    });
  }

  if (loadError) {
    return (
      <div className="grid min-h-screen place-items-center gap-4 px-5 text-center text-rose-300">
        <p role="alert">Could not load today&apos;s run. {loadError}</p>
        <button
          type="button"
          onClick={() => { setLoadError(null); setLoadRetry((retry) => retry + 1); }}
          className="px-btn min-h-11 border border-amber-300 bg-amber-400 px-5 text-lg text-amber-950"
        >
          TRY AGAIN
        </button>
      </div>
    );
  }

  if (!daily || !progress) {
    return (
      <div className="grid min-h-screen place-items-center bg-[linear-gradient(#081434,#0a2444)]">
        <p className="sr-only">Setting sail…</p>
      </div>
    );
  }

  const xmas = isChristmasVoyage(daily.day);
  const orn = (i: number) => {
    const st = progress.q[i];
    if (i === viewIndex && !allDone) return waitingToStart ? "ready" : "now";
    return st?.status === "solved" ? "solved" : st?.status === "expired" ? "missed" : undefined;
  };
  const lowTime = remainingSec <= 8;
  const shownQuestion = !allDone ? viewIndex + 1 : DAILY_QUESTION_COUNT;
  const solvedCount = daily.finished?.solved ?? daily.questions.filter((_, i) => progress.q[i]?.status === "solved").length;
  const dayFind = allDone ? rarest(daily.questions.map((q, i) => ({ prompt: q.prompt, tier: progress.q[i]?.status === "solved" ? progress.q[i].tier : null, answer: progress.q[i]?.answer }))) : null;
  const posterData: WantedPosterProps = {
    day: daily.day,
    score: totalScore,
    solved: solvedCount,
    saga: world.arc,
    captainName: daily.captain?.username ?? null,
    characterId: equippedCharacter,
    tiers: daily.questions.map((_, i) => {
      const st = progress.q[i];
      if (st?.status === "solved" && st.tier) return st.tier;
      return daily.finished?.legs?.[i]?.tier ?? null;
    }),
    beatPercent: stats?.you && stats.total > 1 ? stats.you.beat : (daily.finished?.beat ?? null),
    rank: stats?.you ? shownRank(stats.you.rank) : (daily.finished?.rank ?? null),
    totalPlayers: stats ? shownPlayers(stats.total) : null,
  };

  return (
    <div id="game-root" data-xmas={xmas || undefined} ref={gameRootRef} className="fixed inset-0 overflow-hidden bg-[#05070f]">
      {accountOpen && <CaptainLog key={`${accountMode}:${claimRewardPrompt ? "claim" : "std"}`} captain={daily.captain} progress={progress} clockRunning={Boolean(progress.q[activeIndex]?.started && !progress.q[activeIndex]?.status)}
        historyRevision={`${daily.day}:${stats?.you?.score ?? "pending"}`} saveMessage={saveMessage}
        initialMode={accountMode} claimRewardPrompt={claimRewardPrompt}
        onSessionChange={sessionChanged} onClose={() => setAccountOpen(false)} />}
      {waitingToStart && activeIndex === 0 && !allDone && !daily.archive && !menuTab && !accountOpen && !donationOpen && (
        <AdSlot mode="home" eventId={daily.day} />
      )}
      {posterOpen && allDone && <WantedPosterModal poster={posterData} onClose={() => setPosterOpen(false)} />}
      <PixelWorld christmas={xmas} key={`${daily.day}:${daily.captain?.id ?? "guest"}`} sightingKey={`${daily.day}:${daily.captain?.id ?? "guest"}`} storageKey={daily.captain ? undefined : `luffillion-pos:${daily.day}`} signal={runSignal} initialPos={Math.max(initialPos, journeyPos)} goldHat={hasGoldHat} characterId={equippedCharacter} onStatus={handleWorld} />
      {sagaBanner && <SagaArrivalBanner key={sagaBanner.id} saga={sagaBanner.saga} christmas={xmas} />}
      {fx && <Effects key={fx.id} tier={fx.tier} seed={fx.id} />}
      {allDone && showCountdown && daily.archive && (
        <ArchiveDoneScreen
          xmas={xmas}
          day={daily.day}
          score={totalScore}
          solved={daily.finished?.solved ?? daily.questions.filter((_, i) => progress.q[i]?.status === "solved").length}
          saveMessage={saveMessage}
          onToday={() => void openVoyageDay(null)}
          onArchive={() => { playClick(); setShowCountdown(false); setMenuTab("archive"); }}
          onClose={() => { playClick(); setShowCountdown(false); }}
        />
      )}
      {allDone && showCountdown && !daily.archive && (
        <CountdownScreen
          xmas={xmas ? daily.day : ""}
          msLeft={nextRunAt - now}
          score={totalScore}
          saga={world.arc}
          travelerName={activeCharacter.shortName}
          solved={solvedCount}
          onAccount={openAccount}
          onClaimChest={openClaimChest}
          onOpenPoster={() => setPosterOpen(true)}
          poster={posterData}
          find={dayFind && { tier: dayFind.tier, card: () => ({ kind: "find", name: daily.captain?.username ?? null, tier: dayFind.tier, answer: dayFind.answer, question: dayFind.prompt, today: true }) }}
          signedIn={!!daily.captain}
          saveMessage={saveMessage}
          copied={copied}
          stats={stats}
          onShare={shareResults}
          bpLevel={bpState?.progress.captainLevel ?? null}
          onClose={() => {
            playClick();
            setShowCountdown(false);
          }}
        />
      )}

      {donationOpen && <DonationDialog onClose={() => { setDonationOpen(false); requestAnimationFrame(() => donationTrigger.current?.focus()); }} />}

      {/* ---------- Mobile & Tablet Compact Header (< md) ---------- */}
      <div className="voyage-mobile-header pointer-events-none fixed inset-x-0 top-0 z-30 flex flex-col gap-1.5 bg-gradient-to-b from-[#050a16]/90 via-[#050a16]/55 to-transparent px-2.5 pt-[max(0.5rem,env(safe-area-inset-top))] pb-2 md:hidden">
        <div className="pointer-events-auto flex items-center justify-between gap-2">
          <div className="flex min-w-0 items-center gap-2">
            <button
              type="button"
              onClick={() => {
                playClick();
                setMenuTab((t) => (t ? null : "log"));
              }}
              aria-label={hamburgerOpen ? "Close game menu" : "Open game menu"}
              aria-expanded={hamburgerOpen}
              aria-controls="game-menu"
              className="xm-square relative px-btn grid h-9 w-9 shrink-0 place-items-center border-2 border-[#2a3a5c] bg-[#122039]/95 text-slate-200 active:bg-[#24335a]"
            >
              {hamburgerOpen ? <CloseIcon size={16} aria-hidden="true" /> : <MenuIcon size={16} aria-hidden="true" />}
            </button>
            <div className="min-w-0 leading-none">
              <p className="truncate font-pixel-display text-sm font-bold tracking-[0.18em] text-amber-200 [text-shadow:0_1px_0_#000]">
                LUFFILLION
              </p>
              <p className="truncate text-xs tracking-[0.14em] text-slate-300 [text-shadow:0_1px_0_#000]">
                {daily.archive ? `ARCHIVE · ${daily.day}` : `DAILY · ${daily.day}`}
              </p>
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-1.5">
            <MatchAnalyticsButton captain={daily.captain} variant="daily-mobile" />
            <button
              type="button"
              onClick={openAccount}
              aria-haspopup="dialog"
              aria-expanded={accountOpen}
              className="captain-entry xm-square relative px-btn inline-flex h-9 max-w-[9.5rem] items-center gap-1.5 border-2 border-[#354c6e] bg-[#122039]/95 px-2.5 text-sm text-cyan-100"
            >
              <LogIcon />
              <span className="truncate">{daily.captain ? daily.captain.username : "Sign in"}</span>
            </button>
            <button
              type="button"
              onClick={toggleMute}
              aria-label={muted ? "Unmute sound effects" : "Mute sound effects"}
              title={muted ? "Unmute sound effects" : "Mute sound effects"}
              aria-pressed={muted}
              className={`xm-square relative px-btn grid h-9 w-9 shrink-0 place-items-center border-2 border-[#2a3a5c] bg-[#122039]/95 ${muted ? "text-rose-300" : "text-slate-200"}`}
            >
              {UPDATE_LIVE ? <PixelSpeaker muted={muted} size={20} /> : <span className="text-base">{muted ? "🔇" : "🔊"}</span>}
            </button>
          </div>
        </div>

        <div className="flex items-stretch gap-1.5">
          <button type="button" onClick={e => { playClick(); donationTrigger.current = e.currentTarget; setDonationOpen(true); }} aria-label="Donate" aria-haspopup="dialog"
            className="xm-square relative px-btn pointer-events-auto flex h-9 w-9 shrink-0 flex-col items-center justify-center gap-0.5 border-2 border-rose-900 bg-[#122039]/95 text-rose-200 hover:bg-[#24335a]">
            <PixelHeart size={17} /><span className="text-[9px] leading-none">DONATE</span>
          </button>
        <div className="xm-strip pointer-events-auto flex min-w-0 flex-1 items-center justify-between gap-2 rounded-sm border border-[#243554] bg-[#0b1426]/90 px-2.5 py-1 shadow-[0_3px_0_rgba(0,0,0,0.35)]">
          <div className="min-w-0 flex-1 leading-tight">
            <div className="flex items-baseline gap-1.5">
              <span className="text-[11px] tracking-[0.18em] text-slate-400">JOURNEY</span>
              <span className="xm-num text-lg leading-none tabular-nums text-cyan-300">{world.pct}%</span>
            </div>
            <p className="truncate text-xs leading-tight text-slate-400">
              {world.saga + 1}/{SAGAS.length} · {world.arc}
            </p>
          </div>

          <div className="flex shrink-0 flex-col items-center">
            <div className="xm-garland flex gap-1">
              {daily.questions.map((_, i) => {
                const st = progress.q[i];
                const solved = st?.status === "solved" && st.tier;
                const expired = st?.status === "expired";
                const current = i === viewIndex && !allDone;
                return (
                  <button
                    key={i}
                    type="button"
                    onClick={() => {
                      if (!fakeBait && i <= activeIndex) {
                        playClick();
                        setViewIndex(i);
                      }
                    }}
                    disabled={!!fakeBait || i > activeIndex}
                    aria-label={`Question ${i + 1}`}
                    data-s={orn(i)}
                    className={`xm-orn h-3.5 w-3.5 border transition ${
                      current
                        ? waitingToStart
                          ? "border-amber-300 bg-[#0b1426]"
                          : "border-white bg-[#ff4f7b]"
                        : solved
                          ? "border-amber-200 bg-amber-300"
                          : expired
                            ? "border-rose-900 bg-rose-700/80"
                            : "border-[#2a3c63] bg-[#091020]"
                    } disabled:cursor-default`}
                  />
                );
              })}
            </div>
            <span className="mt-0.5 text-[11px] leading-none tracking-[0.18em] text-slate-300">
              {waitingToStart && activeIndex === 0 ? "READY" : `Q${shownQuestion}/${DAILY_QUESTION_COUNT}`}
            </span>
          </div>

          <div className="min-w-0 flex-1 text-right leading-tight">
            <div className="flex items-baseline justify-end gap-1.5">
              <span className="text-[11px] tracking-[0.18em] text-slate-400">SCORE</span>
              <span className="text-lg leading-none tabular-nums text-[#ff4f7b]">{totalScore}</span>
            </div>
            <p className="text-xs leading-tight text-slate-500">of {MAX_POINTS}</p>
          </div>
        </div>
        </div>
      </div>

      {/* ---------- Desktop Top HUD (md+) ---------- */}
      <div className="voyage-desktop-hud pointer-events-none fixed inset-x-0 top-3 z-20 mx-auto hidden max-w-3xl items-start justify-between gap-3 px-3 md:flex">
        <div className="xm-card px-box px-scan pointer-events-auto w-44 shrink-0 px-4 py-2">
          {xmas && <ChristmasFrame small />}
          <p className="text-sm tracking-[0.3em] text-slate-400">JOURNEY</p>
          <p className="text-3xl leading-none tabular-nums text-cyan-300">{world.pct}%</p>
          <p className="truncate text-sm leading-tight text-slate-400">
            {world.saga + 1}/{SAGAS.length} · {world.arc}
          </p>
        </div>

        <div className="pointer-events-auto flex flex-col items-center pt-2">
          <div className="xm-garland flex gap-1">
            {daily.questions.map((_, i) => {
              const st = progress.q[i];
              const solved = st?.status === "solved" && st.tier;
              const expired = st?.status === "expired";
              const current = i === viewIndex && !allDone;
              return (
                <button
                  key={i}
                  type="button"
                  onClick={() => {
                    if (!fakeBait && i <= activeIndex) {
                      playClick();
                      setViewIndex(i);
                    }
                  }}
                  disabled={!!fakeBait || i > activeIndex}
                  aria-label={`Question ${i + 1}`}
                  data-s={orn(i)}
                  className={`xm-orn h-5 w-5 border-2 transition ${
                    current
                      ? waitingToStart
                        ? "border-amber-300 bg-[#0b1426]"
                        : "border-white bg-[#ff4f7b]"
                      : solved
                        ? "border-amber-200 bg-amber-300"
                        : expired
                          ? "border-rose-900 bg-rose-700/80"
                          : "border-[#1c2a4a] bg-[#0b1426]"
                  } disabled:cursor-default`}
                />
              );
            })}
          </div>
          <div className="xm-plaque text-center">
          <p className="mt-1 text-sm tracking-[0.3em] text-slate-200 [text-shadow:0_1px_0_#000]">
            {waitingToStart && activeIndex === 0
              ? "READY TO SET SAIL"
              : `QUESTION ${shownQuestion} OF ${DAILY_QUESTION_COUNT}`}
          </p>
          <p className="font-pixel-display text-[11px] tracking-[0.25em] text-amber-200 [text-shadow:0_1px_0_#000]">
            LUFFILLION · {daily.archive ? "ARCHIVE" : "DAILY"} · {daily.day}
          </p>
          </div>

          <div className="mt-1 flex items-center gap-1.5">
            <button type="button" onClick={openAccount} aria-haspopup="dialog" aria-expanded={accountOpen}
              className="captain-entry xm-square relative px-btn inline-flex h-7 max-w-48 items-center gap-1.5 border border-[#415674] bg-[#122039] px-2 text-sm text-cyan-100 hover:border-cyan-300">
              <LogIcon /><span className="truncate">{daily.captain ? `Log · ${daily.captain.username}` : "Sign in / Create account"}</span>
            </button>
            <MatchAnalyticsButton captain={daily.captain} variant="daily-desktop" />
          </div>
        </div>

        <div className="xm-card px-box px-scan pointer-events-auto w-44 shrink-0 px-4 py-2 text-right">
          {xmas && <ChristmasFrame small />}
          <p className="text-sm tracking-[0.3em] text-slate-400">SCORE</p>
          <p className="xm-score text-3xl leading-none tabular-nums text-[#ff4f7b]">{totalScore}</p>
          <p className="text-sm leading-tight text-slate-500">of {MAX_POINTS}</p>
        </div>
      </div>

      {/* ---------- Desktop Side Controls (md+) ---------- */}
      <button
        type="button"
        onClick={() => {
          playClick();
          setMenuTab((t) => (t ? null : "log"));
        }}
        aria-label={hamburgerOpen ? "Close game menu" : "Open game menu"}
        aria-expanded={hamburgerOpen}
        aria-controls="game-menu"
        className={`xm-square voyage-desktop-control px-btn fixed left-3 top-[104px] z-[60] hidden md:grid ${UPDATE_LIVE ? "h-10" : "h-9"} w-10 place-items-center border-2 border-[#2a3a5c] bg-[#1a2540]/95 text-slate-200 hover:bg-[#24335a]`}
      >
        {hamburgerOpen ? <CloseIcon size={17} aria-hidden="true" /> : <MenuIcon size={17} aria-hidden="true" />}
      </button>

      <button type="button" onClick={e => { playClick(); donationTrigger.current = e.currentTarget; setMenuTab(null); setDonationOpen(true); }} aria-label="Donate" aria-haspopup="dialog"
        className="rail-square px-btn fixed left-3 top-[150px] z-30 !hidden !h-10 md:!flex">
        <PixelHeart size={18} /><span>DONATE</span>
      </button>

      {UPDATE_LIVE ? (
        <button type="button" onClick={toggleMute} aria-label={muted ? "Unmute sound effects" : "Mute sound effects"}
          title={muted ? "Unmute sound effects" : "Mute sound effects"}
          aria-pressed={muted} data-rail="sound"
          className={`rail-square px-btn fixed right-3 top-[104px] z-30 !hidden md:!flex ${muted ? "is-muted" : ""}`}>
          <PixelSpeaker muted={muted} size={24} />
          <span>{muted ? "MUTED" : "SOUND"}</span>
        </button>
      ) : (
        <button type="button" onClick={toggleMute} aria-label={muted ? "Unmute sound effects" : "Mute sound effects"}
          title={muted ? "Unmute sound effects" : "Mute sound effects"}
          className="voyage-desktop-control px-btn fixed right-3 top-[104px] z-30 hidden h-9 w-10 place-items-center border-2 border-[#2a3a5c] bg-[#1a2540]/95 text-lg text-slate-200 hover:bg-[#24335a] md:grid">
          {muted ? "🔇" : "🔊"}
        </button>
      )}

      {menuTab && (
        <MenuPanel
          key="menu"
          tab={menuTab}
          captain={daily.captain}
          onSwitch={setMenuTab}
          onClose={() => setMenuTab(null)}
        >
          {menuTab === "log" && (
            <div className="px-3 py-3">
              <p className="mb-2 text-sm tracking-[0.3em] text-[#ff4f7b]">RUN LOG</p>
              {progress.runs.length === 0 ? (
                <p className="text-base text-slate-400">No runs yet. Land a correct answer to get your character moving.</p>
              ) : (
                <ul className="space-y-1.5">
                  {[...progress.runs].reverse().map((r, idx) => (
                    <li key={`${r.questionIndex}-${idx}`} className="flex items-center justify-between gap-2 bg-white/5 px-2 py-1 text-base">
                      <span className="min-w-0 truncate">
                        <span className={TIER_CONFIG[r.tier].text}>{TIER_LABELS[r.tier]}</span>
                        <span className="text-slate-500"> · Q{r.questionIndex + 1} · {r.arc}</span>
                      </span>
                      <span className="shrink-0 tabular-nums text-white">+{r.points}</span>
                    </li>
                  ))}
                </ul>
              )}
              <div className="mt-3 border-t border-white/10 pt-2 text-sm leading-snug text-slate-400">
                {TIER_ORDER.map((t) => (
                  <div key={t} className="flex justify-between">
                    <span className={TIER_CONFIG[t].text}>{TIER_LABELS[t]}</span>
                    <span>{TIER_CONFIG[t].points} pts</span>
                  </div>
                ))}
                <p className="mt-2 text-slate-500">Rarer answers send Luffy farther and faster. Reach 500 points to find Laugh Tale.</p>
              </div>
            </div>
          )}
          {menuTab === "archive" && <ArchivePanel captain={daily.captain} refreshKey={`${daily.day}:${stats?.you?.score ?? "pending"}:${achievementRevision}`}
            onPlay={UPDATE_LIVE ? (day) => void openVoyageDay(day) : undefined} onSignIn={() => openAccountForMenu("archive")}
            currentDay={daily.archive ? daily.day : undefined} />}
        </MenuPanel>
      )}

      {xpToasts.map((t, i) => (
        <span key={t.id} className="bp-xp-toast" style={{ top: 100 + i * 48, right: 14 }} role="status">
          +{t.amount} XP
        </span>
      ))}


      {/* ---------- Center prompt card ---------- */}
      <div className={`voyage-question-position pointer-events-none fixed inset-x-0 top-[calc(env(safe-area-inset-top,0px)+98px)] z-10 flex justify-center px-2.5 md:top-[120px] md:px-3 ${menuTab ? "max-md:hidden" : ""}`}>
        <div
          id="voyage-card-shake"
          className={`xm-holder pointer-events-auto w-full max-w-xl ${nopeOn ? "nope" : ""}`}
        >
          {xmas && <ChristmasFrame />}
          <div
            className={`voyage-prompt-card xm-card ${allDone ? "is-red " : ""}${waitingToStart ? "is-ready " : ""}px-box px-scan w-full overflow-y-auto px-4 py-3.5 sm:px-6 sm:py-5 ${
              waitingToStart
                ? "max-h-[calc(100dvh-116px)] md:max-h-[calc(100dvh-250px)]"
                : "max-h-[calc(100dvh-188px)] md:max-h-[calc(100dvh-250px)]"
            }`}
          >
          {daily.archive && (
            <div className="-mt-1 mb-2 flex items-center justify-between gap-2 border-b border-white/10 pb-1.5 text-xs sm:text-sm">
              <span className="truncate tracking-[0.18em] text-cyan-200">ARCHIVE · {archiveDateLabel(daily.day).toUpperCase()}</span>
              <button type="button" onClick={() => void openVoyageDay(null)} data-archive-back className="shrink-0 text-amber-200 underline-offset-2 hover:underline">◂ Today&apos;s voyage</button>
            </div>
          )}
          {waitingToStart ? (
            <div className="text-center">
              <p className="xm-kicker text-xs tracking-[0.28em] text-[#ff4f7b] sm:text-base sm:tracking-[0.35em]">
                {activeIndex === 0 ? (
                  <>
                    <span className="md:hidden">{daily.archive ? "ARCHIVE VOYAGE" : xmas ? "CHRISTMAS VOYAGE" : "DAILY VOYAGE"}</span>
                    <span className="hidden md:inline">{`${daily.archive ? "ARCHIVE VOYAGE" : xmas ? "CHRISTMAS VOYAGE" : "DAILY VOYAGE"} · ${daily.day}`}</span>
                  </>
                ) : (
                  `QUESTION ${activeIndex + 1} OF ${DAILY_QUESTION_COUNT} · READY`
                )}
              </p>
              <h2 className="mt-0.5 font-pixel-display text-xl font-bold leading-tight text-white sm:mt-1 sm:text-3xl">
                {activeIndex === 0 ? "Ready to Set Sail?" : `Ready for Question ${activeIndex + 1}?`}
              </h2>
              <p className="mt-1 text-sm leading-snug text-slate-300 sm:mt-1.5 sm:text-base">
                {activeIndex === 0 ? (
                  <>
                    <span className="sm:hidden">
                      {DAILY_QUESTION_COUNT} questions · {QUESTION_SECONDS}s each · infinite tries. Rarer answers score higher &amp; sail farther!
                    </span>
                    <span className="hidden sm:inline">
                      {DAILY_QUESTION_COUNT} One Piece questions · {QUESTION_SECONDS} seconds each · infinite attempts, 1 correct answer. Rarer pulls score more points and send {activeCharacter.shortName} farther toward Laugh Tale.
                    </span>
                  </>
                ) : (
                  `The question stays hidden until you begin. Hit Set Sail to start the ${QUESTION_SECONDS}-second timer.`
                )}
              </p>
              {activeIndex === 0 && (
                <div className="mt-2.5 flex flex-wrap justify-center gap-1 text-xs sm:mt-3 sm:gap-1.5 sm:text-sm">
                  {TIER_ORDER.map((t) => (
                    <span key={t} className={`px-1.5 py-0.5 ring-1 sm:px-2 ${TIER_CONFIG[t].badge}`}>
                      {t === "luffillion" ? (
                        <>
                          <span className="sm:hidden">Luffillion</span>
                          <span className="hidden sm:inline">{TIER_LABELS[t]}</span>
                        </>
                      ) : (
                        TIER_LABELS[t]
                      )}{" "}
                      · {TIER_CONFIG[t].points}
                    </span>
                  ))}
                </div>
              )}
              <p className="mt-2 text-xs text-slate-400 sm:text-sm">
                Sailing as <span style={{ color: activeCharacter.color }}>{activeCharacter.shortName}</span> · {activeCharacter.epithet}
              </p>
              <div className="mt-2.5 items-center justify-center gap-4 sm:mt-4 sm:flex">
                <button
                  type="button"
                  autoFocus
                  onClick={startActiveQuestion}
                  className="xm-btn xm-go px-btn h-11 w-full bg-amber-400 px-6 font-pixel-display text-xl font-bold tracking-[0.2em] text-amber-950 transition hover:bg-amber-300 sm:h-12 sm:w-auto sm:px-7 sm:text-2xl sm:tracking-[0.22em]"
                >
                  {xmas ? <><ChristmasPic name="cane-left" zoom={1.5} />SET SAIL<ChristmasPic name="cane" zoom={1.5} /></> : "⚓ SET SAIL ▸"}
                </button>
                {activeIndex === 0 && <span className="hidden sm:inline-flex"><ReminderButton /></span>}
              </div>
              {activeIndex === 0 && (
                <>
                  <ColosseumHomeBanner className="mt-2.5 sm:mt-3" previewPhase={colosseumPreviewPhase} />
                  <div className="sm:hidden"><ReminderButton className="is-wide" /></div>
                  <div className="mt-6 grid grid-cols-2 gap-2">
                    <Link href="/adventure" onClick={playClick} className="daily-adventure-entry is-new !mt-0">
<b className="entry-new">NEW</b>
                      <span className="daily-adventure-mark">↗</span>
                      <span className="min-w-0 flex-1">
                        <strong>
                          <span className="sm:hidden">ADVENTURE</span>
                          <span className="hidden sm:inline">ADVENTURE MODE</span>
                        </strong>
                        <small>
                          <span className="sm:hidden">60-level voyage</span>
                          <span className="hidden sm:inline">60 levels · 10 arcs · unlimited retries</span>
                        </small>
                      </span>
                      <span aria-hidden="true" className="text-slate-400">▸</span>
                    </Link>
                    <RankedEntryLink />
                  </div>
                </>
              )}
            </div>
          ) : !allDone && question ? (
            <>
              <p className="xm-kicker text-xs tracking-[0.28em] text-[#ff4f7b] sm:text-base sm:tracking-[0.35em]">
                QUESTION {viewIndex + 1} OF {DAILY_QUESTION_COUNT}
              </p>
              <h2 className="voyage-question-text mt-0.5 font-pixel-display text-xl font-bold leading-snug text-white sm:mt-1 sm:text-3xl sm:leading-tight">
                {question.prompt}
              </h2>
              <p className="mt-1 text-sm leading-snug text-slate-400 sm:text-base">{question.hint}</p>
              {!qs.status && (
                <p className="mt-2 text-xs tracking-[0.14em] text-slate-300 sm:text-base sm:tracking-[0.18em]">
                  ▼ {Object.values(question.counts).reduce((a, b) => a + b, 0)} valid answers · rarer runs farther ▼
                </p>
              )}
              {!qs.status && viewIndex === activeIndex && daily.captain && bpState && (
                <div className="mt-2 flex justify-center">
                  <HintTokenButton
                    key={`${daily.day}:${viewIndex}`}
                    mode="daily"
                    tokens={bpState.hintTokens}
                    day={daily.day}
                    questionIndex={viewIndex}
                    excludeAnswers={qs.wrong}
                    disabled={busy || !timerRunning}
                    fillDisabled={!timerRunning}
                    onUseAnswer={answer => {
                      playClick();
                      setGuess(answer);
                      setSuggestion(null);
                      setMessage(null);
                      void sendGuess(answer);
                    }}
                    onConsumed={remaining => setBpState(prev => prev ? { ...prev, hintTokens: remaining } : prev)}
                  />
                </div>
              )}
              {qs.status && <ResultPanel qs={qs} xmas={xmas} />}
            </>
          ) : (
            <Summary daily={daily} progress={progress} reveals={reveals} totalScore={totalScore} />
          )}
          </div>
        </div>
      </div>

      {/* ---------- Bottom answer bar ---------- */}
      <div ref={answerDockRef} className={`voyage-answer-dock pointer-events-none fixed inset-x-0 bottom-0 z-20 bg-gradient-to-t from-[#040812] via-[#040812]/90 to-transparent pb-[max(0.85rem,env(safe-area-inset-bottom))] pt-8 sm:pb-5 sm:pt-12 [&>*]:pointer-events-auto ${waitingToStart ? "hidden md:block" : ""}`}>
        {!qs.status && !waitingToStart && !allDone && (qs.wrong.length > 0 || pendingGuess) && (
          <div className="voyage-guess-history mx-auto mb-1.5 flex max-w-2xl flex-wrap justify-center gap-1 px-2.5 sm:mb-2 sm:px-3">
            {pendingGuess && (
              <span className="guess-pending bg-cyan-950/80 px-2 text-sm text-cyan-100 sm:text-base" role="status" aria-label={`Checking ${pendingGuess}`}>
                {pendingGuess}<span className="guess-pending-dots" aria-hidden="true">…</span>
              </span>
            )}
            {qs.wrong.slice(0, 6).map((w) => (
              <span key={w} className="max-w-[10rem] truncate bg-rose-950/80 px-2 text-sm text-rose-200 line-through decoration-rose-400/70 sm:max-w-none sm:text-base">
                {w}
              </span>
            ))}
          </div>
        )}
        {message && <p className="mb-1.5 px-3 text-center text-sm text-rose-300 sm:mb-2 sm:text-base">{message}</p>}
        {suggestion && suggestion.q === viewIndex && timerRunning && (
          <div className="mx-auto mb-2 flex max-w-2xl justify-center px-2.5 sm:px-3">
            <button
              type="button"
              onClick={acceptSuggestion}
              className="suggest-pop px-btn flex max-w-full flex-wrap items-center justify-center gap-x-1.5 gap-y-0.5 border-2 border-amber-300/80 bg-[#1a2540]/95 px-2.5 py-1 text-base text-slate-200 hover:bg-[#24335a] sm:gap-2 sm:px-3 sm:text-lg"
            >
              <span className="truncate text-slate-400">
                &ldquo;<span className="line-through decoration-rose-400/70">{suggestion.typed}</span>&rdquo; →
              </span>
              <span className="font-semibold text-amber-200">{suggestion.name}?</span>
              <span className="ml-0.5 bg-amber-300 px-1.5 text-sm text-amber-950 sm:ml-1 sm:text-base">
                YES<span className="hidden sm:inline"> · ENTER</span>
              </span>
            </button>
          </div>
        )}

        <div className="mx-auto flex max-w-2xl items-center gap-2 px-2.5 sm:gap-3 sm:px-3">
          {waitingToStart ? (
            <div className="mx-auto flex items-center gap-3">
              <TimerRing xmas={xmas} remainingMs={LIMIT_MS} seconds={QUESTION_SECONDS} low={false} />
              <p className="text-base tracking-[0.2em] text-slate-400">
                Press <span className="text-amber-300">{xmas ? "SET SAIL" : "⚓ SET SAIL ▸"}</span> above to begin
              </p>
            </div>
          ) : timerRunning ? (
            <>
              <TimerRing xmas={xmas} remainingMs={remainingMs} seconds={remainingSec} low={lowTime} />
              <form onSubmit={submitGuess} className="flex min-w-0 flex-1 items-start gap-2 sm:gap-3">
                <div className="min-w-0 flex-1">
                  <input
                    ref={inputRef}
                    autoFocus
                    value={guess}
                    onChange={(e) => setGuess(e.target.value)}
                    onKeyDown={(e) => {
                      // Holding Enter down is still one press; only a second press takes the suggestion.
                      if (e.key === "Enter" && e.repeat) e.preventDefault();
                      if (e.key === "Tab" && suggestion && suggestion.q === viewIndex && !guess.trim()) {
                        e.preventDefault();
                        acceptSuggestion();
                      }
                    }}
                    maxLength={80}
                    placeholder="type one answer…"
                    aria-label="Your answer"
                    className="xm-input h-11 w-full rounded-none border-2 border-cyan-400/70 bg-[#0a1428] px-3 text-xl tracking-wider text-white placeholder:text-slate-500 outline-none focus:border-cyan-300"
                  />
                  <div className="xm-bar mt-1 h-1 bg-white/10" data-low={lowTime || undefined}>
                    <div
                      className={`h-full transition-[width] duration-100 ${lowTime ? "bg-rose-400" : "bg-cyan-400"}`}
                      style={{ width: `${(remainingMs / LIMIT_MS) * 100}%` }}
                    />
                  </div>
                </div>
                <button
                  type="submit"
                  disabled={!guess.trim() && !canAcceptSuggestion}
                  className="xm-btn px-btn h-11 shrink-0 bg-[#c2345f] px-4 text-lg tracking-[0.2em] text-white transition hover:bg-[#d8406d] disabled:opacity-50 sm:px-5 sm:text-xl sm:tracking-[0.3em]"
                >
                  {busy && !guess.trim() ? "…" : "RUN"}
                </button>
              </form>
            </>
          ) : allDone ? (
            <div className="mx-auto flex w-full justify-center gap-1.5 sm:w-auto sm:gap-2.5">
              <button
                type="button"
                onClick={() => {
                  playClick();
                  setShowCountdown(true);
                }}
                className="xm-btn is-gold px-btn h-11 flex-1 bg-amber-400 px-2.5 text-sm tracking-[0.12em] text-amber-950 hover:bg-amber-300 sm:flex-none sm:px-5 sm:text-xl sm:tracking-[0.2em]"
              >
                {daily.archive ? "ARCHIVE RESULT ▸" : `⏳ NEXT ${formatCountdown(nextRunAt - now)}`}
              </button>
              <button
                type="button"
                onClick={() => {
                  playMapUnroll();
                  setPosterOpen(true);
                }}
                className="xm-btn is-green px-btn h-11 shrink-0 bg-[#25415a] px-3 text-sm tracking-[0.14em] text-cyan-100 hover:bg-[#31566e] sm:px-4 sm:text-lg sm:tracking-[0.2em]"
              >
                POSTER
              </button>
              <button
                type="button"
                onClick={shareResults}
                className="xm-btn px-btn h-11 shrink-0 bg-[#c2345f] px-3 text-sm tracking-[0.16em] text-white hover:bg-[#d8406d] sm:px-5 sm:text-xl sm:tracking-[0.25em]"
              >
                {copied ? "COPIED!" : "SHARE"}
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={nextQuestion}
              disabled={!!fakeBait}
              className="xm-btn is-green px-btn mx-auto h-11 w-full max-w-xs bg-[#c2345f] px-6 text-xl tracking-[0.3em] text-white hover:bg-[#d8406d] sm:w-auto"
            >
              {viewIndex === DAILY_QUESTION_COUNT - 1
                ? "SEE RESULTS ▸"
                : viewIndex + 1 < activeIndex
                  ? `BACK TO Q${activeIndex + 1} ▸`
                  : "NEXT ▸"}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

function TimerRing({ remainingMs, seconds, low, xmas }: { remainingMs: number; seconds: number; low: boolean; xmas: boolean }) {
  if (xmas) return <WreathTimer frac={remainingMs / LIMIT_MS} seconds={seconds} low={low} />;
  const r = 22;
  const circ = 2 * Math.PI * r;
  const frac = remainingMs / LIMIT_MS;
  return (
    <div className="relative grid h-11 w-11 shrink-0 place-items-center rounded-full bg-[#0a1428] ring-2 ring-[#1c2a4a] sm:h-14 sm:w-14">
      <svg viewBox="0 0 56 56" className="absolute inset-0 -rotate-90">
        <circle cx="28" cy="28" r={r} fill="none" stroke="rgba(255,255,255,0.08)" strokeWidth="4" />
        <circle
          cx="28"
          cy="28"
          r={r}
          fill="none"
          stroke={low ? "#fb7185" : "#22d3ee"}
          strokeWidth="4"
          strokeDasharray={circ}
          strokeDashoffset={circ * (1 - frac)}
        />
      </svg>
      <span className={`relative text-xl tabular-nums sm:text-2xl ${low ? "timer-low text-rose-400" : "text-cyan-300"}`}>{seconds}</span>
    </div>
  );
}

function ResultPanel({ qs, xmas }: { qs: QState; xmas: boolean }) {
  const solved = qs.status === "solved" && qs.tier;
  const shownTier = qs.tier === "fake-luffillion" ? "luffillion" : qs.tier;
  return (
    <div className="mt-4 space-y-4">
      <div className={`xm-result ${solved ? "" : "is-miss "}border-l-4 border-[#ff4f7b] bg-white/5 px-4 py-3`}>
        <div className="min-w-0">
        {solved ? (
          <>
            <div className="flex flex-wrap items-center gap-3">
              <span className={`px-2 py-0.5 text-base tracking-wider ring-1 ${TIER_CONFIG[shownTier!].badge}`}>
                {qs.tier === "fake-luffillion" ? "NOT ONE IN A LUFFILLION" : TIER_LABELS[shownTier!].toUpperCase()}
              </span>
              <span className="text-2xl text-white">+{qs.points} pts</span>
            </div>
            <p className="mt-1 text-xl text-slate-200">
              ✓ <span className="text-white">{qs.answer}</span>
            </p>
            <p className="text-base text-slate-400">{TIER_CONFIG[qs.tier!].blurb}</p>
          </>
        ) : (
          <>
            <p className="text-2xl text-rose-300">TIME&apos;S UP</p>
            <p className="text-base text-slate-400">No points this time. Here&apos;s every answer.</p>
          </>
        )}
        </div>
        {xmas && <ChristmasPic name={solved ? "open" : "coal"} zoom={2} />}
      </div>
    </div>
  );
}

function AnswerList({ reveal, mine }: { reveal: Reveal; mine?: string }) {
  const [filter, setFilter] = useState("");
  const q = filter.trim().toLowerCase();

  return (
    <div>
      <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
        <div>
          <h4 className="text-base tracking-[0.25em] text-slate-300">ALL ANSWERS</h4>
          <span className="text-sm text-slate-500">
            {reveal.total} total · {reveal.totalFound} solves today
          </span>
        </div>
        <input
          type="search"
          value={filter}
          onChange={(e) => setFilter(e.target.value)}
          placeholder={`search ${reveal.total} answers…`}
          aria-label="Filter revealed answers"
          className="h-8 w-44 border border-white/15 bg-[#0a1428] px-2.5 text-base text-slate-200 placeholder:text-slate-500 outline-none focus:border-cyan-400/70"
        />
      </div>
      <div className="space-y-3">
        {([...(reveal.tiers["fake-luffillion"]?.length ? ["fake-luffillion" as const] : []), ...[...TIER_ORDER].reverse()]).map((t) => {
          const allItems = reveal.tiers[t] ?? [];
          const items = q ? allItems.filter((item) => item.name.toLowerCase().includes(q)) : allItems;
          if (items.length === 0) return null;
          return (
            <section key={t}>
              <h5 className={`mb-1 text-base tracking-wider ${TIER_CONFIG[t].text}`}>
                {TIER_LABELS[t].toUpperCase()}{" "}
                <span className="text-sm tracking-normal text-slate-500">
                  · {q ? `${items.length}/${allItems.length}` : allItems.length} · {TIER_CONFIG[t].points} pts
                </span>
              </h5>
              {t === "fake-luffillion" && <p className="mb-1 text-sm text-amber-200">{TIER_CONFIG[t].blurb}</p>}
              <ul className="grid grid-cols-1 gap-1 sm:grid-cols-2">
                {items.map((item) => {
                  const isMine = mine === item.name;
                  return (
                    <li
                      key={item.name}
                      className={`flex items-center justify-between gap-2 px-2 py-0.5 text-base ${
                        isMine ? "bg-amber-300/15 text-amber-100 ring-1 ring-amber-300/60" : "bg-white/5 text-slate-300"
                      }`}
                    >
                      <span className="truncate">
                        {isMine && "✓ "}
                        {item.name}
                      </span>
                      <span className="shrink-0 text-sm text-slate-500">{item.found > 0 ? `×${item.found}` : "—"}</span>
                    </li>
                  );
                })}
              </ul>
            </section>
          );
        })}
      </div>
    </div>
  );
}

function Summary({
  daily,
  progress,
  reveals,
  totalScore,
}: {
  daily: DailyResponse;
  progress: Progress;
  reveals: Record<number, Reveal>;
  totalScore: number;
}) {
  const solvedCount = daily.finished?.solved ?? daily.questions.filter((_, i) => progress.q[i]?.status === "solved").length;
  return (
    <div>
      <p className="xm-kicker text-base tracking-[0.35em] text-[#ff4f7b]">VOYAGE COMPLETE</p>
      <h2 className="mt-1 font-pixel-display text-3xl font-bold text-white">
        {totalScore} <span className="text-lg text-slate-400">/ {MAX_POINTS} pts</span>
      </h2>
      <p className="text-base text-slate-400">
        {solvedCount} of {DAILY_QUESTION_COUNT} answered. {daily.archive ? "Archive voyages stay off the daily leaderboard." : "A brand-new run unlocks tomorrow."}
      </p>
      <p className="mt-2 text-base tracking-[0.2em] text-amber-200">▼ ALL ANSWERS UNLOCKED · TAP A QUESTION ▼</p>

      <div className="mt-4 space-y-2">
        {daily.questions.map((q, i) => {
          const st = progress.q[i];
          const reveal = reveals[i];
          return (
            <details key={q.id} className="group bg-white/5 px-3 py-2 open:bg-white/[0.08] hover:bg-white/[0.08]">
              <summary
                onClick={() => playClick()}
                className="flex cursor-pointer list-none items-center justify-between gap-3 text-lg"
              >
                <span className="min-w-0">
                  <span className="block truncate">
                    <span className="inline-block text-amber-300 transition-transform group-open:rotate-90">▸</span>{" "}
                    <span className="text-slate-500">Q{i + 1}</span> <span className="text-white">{q.prompt}</span>
                  </span>
                  <span className="block pl-4 text-sm tracking-wider text-cyan-300/80 group-open:hidden">
                    Tap to discover all {Object.values(q.counts).reduce((x, y) => x + y, 0)} answers
                  </span>
                </span>
                {st?.status === "solved" && st.tier ? (
                  <span className={`shrink-0 ${TIER_CONFIG[st.tier].text}`}>
                    {st.answer} · +{st.points}
                  </span>
                ) : (
                  <span className="shrink-0 text-rose-300">{daily.finished && !daily.finished.legs && !st?.status ? "archived" : "missed"}</span>
                )}
              </summary>
              <div className="mt-2">
                {reveal ? (
                  <AnswerList reveal={reveal} mine={st?.status === "solved" ? st.answer : undefined} />
                ) : (
                  <p className="text-base text-slate-500">Loading answers…</p>
                )}
              </div>
            </details>
          );
        })}
      </div>
    </div>
  );
}

function formatCountdown(ms: number): string {
  const t = Math.max(0, Math.floor(ms / 1000));
  const h = Math.floor(t / 3600);
  const m = Math.floor((t % 3600) / 60);
  const sec = t % 60;
  return `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}:${String(sec).padStart(2, "0")}`;
}

function percentMessage(stats: RunStats): string {
  const you = stats.you;
  if (!you) return "";
  if (stats.total <= 1) return "You're the first player to finish today!";
  if (you.beat >= 100) return "You did better than every other player today!";
  if (you.rank === 1) return "You're tied for #1 today!";
  if (you.beat <= 0) return "You beat 0% of players today. A new voyage awaits tomorrow!";
  return `You did better than ${you.beat}% of players today!`;
}

function ScoreGraph({ stats }: { stats: RunStats }) {
  const max = Math.max(1, ...stats.bins.map((b) => b.count));
  const yourBin = stats.you ? Math.min(stats.bins.length - 1, Math.floor(stats.you.score / stats.binSize)) : -1;
  return (
    <div className="mt-3">
      <div className="flex h-28 items-end gap-[3px] border-b-2 border-slate-600 px-1">
        {stats.bins.map((b, i) => {
          const mine = i === yourBin;
          const h = b.count === 0 ? 2 : Math.max(6, Math.round((b.count / max) * 100));
          return (
            <div key={b.from} className="group relative flex h-full flex-1 flex-col items-center justify-end">
              {mine && <span className="graph-you mb-0.5 text-sm leading-none text-amber-300">YOU</span>}
              <div
                className={`graph-bar w-full ${mine ? "bg-amber-300 shadow-[0_0_10px_rgba(252,211,77,0.7)]" : b.count ? "bg-cyan-500/80" : "bg-slate-700"}`}
                style={{ height: `${h}%`, animationDelay: `${i * 35}ms` }}
              />
              <span className="pointer-events-none absolute bottom-full z-10 mb-5 hidden whitespace-nowrap bg-black/90 px-1.5 text-sm text-slate-200 group-hover:block">
                {b.from}–{b.to}: {shownPlayers(b.count)} {shownPlayers(b.count) === 1 ? "player" : "players"}
              </span>
            </div>
          );
        })}
      </div>
      <div className="flex justify-between px-1 text-sm text-slate-500">
        <span>0</span>
        <span>{Math.round(MAX_POINTS / 2)}</span>
        <span>{MAX_POINTS} pts</span>
      </div>
    </div>
  );
}

function CountdownScreen({
  onAccount, onClaimChest, onOpenPoster, poster, signedIn, saveMessage,
  xmas,
  msLeft,
  score,
  saga,
  find,
  travelerName,
  solved,
  copied,
  stats,
  onShare,
  bpLevel,
  onClose,
}: {
  onAccount: () => void;
  onClaimChest: () => void;
  onOpenPoster: () => void;
  poster: WantedPosterProps;
  /** Today's rarest answer, when there was one worth showing. */
  find: { tier: FindTier; card: () => Card } | null;
  signedIn: boolean;
  saveMessage: string;
  /** The voyage day when it is a Christmas one, otherwise empty. */
  xmas: string;
  msLeft: number;
  score: number;
  saga: string;
  travelerName: string;
  solved: number;
  copied: boolean;
  stats: RunStats | null;
  onShare: () => void;
  /** Captain Level from the Season 1 Battle Pass, once loaded. */
  bpLevel: number | null;
  onClose: () => void;
}) {
  return (
    <div className="fixed inset-0 z-40 grid xm-over place-items-center overflow-y-auto bg-[#05070f]/80 px-3 py-4 backdrop-blur-sm sm:px-4 sm:py-6">
      <div className="xm-card is-red px-box px-scan countdown-pop w-full max-w-md px-4 py-5 text-center sm:px-7 sm:py-6">
        {xmas && <><ChristmasFrame /><ChristmasPic name="tree" lit={solved} of={DAILY_QUESTION_COUNT} className="xm-tree" /></>}
        <p className="xm-kicker text-base tracking-[0.4em] text-[#ff4f7b]">TODAY&apos;S VOYAGE IS OVER</p>
        {xmas && <p className="text-base text-amber-200">{/-12-2[45]$/.test(xmas) ? "Merry Christmas, captain!" : "Happy holidays, captain!"}</p>}
        <p className="mt-1 font-pixel-display text-3xl font-bold text-white">
          {score} <span className="text-lg text-slate-400">/ {MAX_POINTS} pts</span>
        </p>
        {bpLevel !== null && signedIn && (
          <p className="mt-1.5">
            <span className="bp-level-badge"><Anchor size={12} aria-hidden /> CAPTAIN LEVEL <b className="bp-level-num">{bpLevel}</b></span>
          </p>
        )}
        <p className="text-base text-slate-400">
          {solved} of {DAILY_QUESTION_COUNT} answered · {travelerName} reached <span className="text-amber-200">{saga}</span>
        </p>

        {!signedIn && UPDATE_LIVE && (
          <div className="mt-3.5 border-2 border-amber-300/60 bg-gradient-to-b from-amber-300/15 via-[#13223b] to-[#0b1629] p-3 text-left shadow-[0_6px_20px_rgba(0,0,0,0.45)]">
            <div className="flex items-center gap-3">
              <PixelChest chest="uncommon" size={46} className="shrink-0" />
              <div className="min-w-0 flex-1">
                <p className="text-[11px] font-bold tracking-[0.22em] text-emerald-300">UNCLAIMED VOYAGE CHEST!</p>
                <p className="mt-0.5 font-pixel-display text-base leading-snug text-white">
                  Claim Free Chest + <span className="inline-flex items-center gap-0.5 text-amber-200"><BerryMark size={13} />{COINS_PER_DAILY_VOYAGE}</span> Berries
                </p>
                <p className="mt-0.5 text-sm leading-tight text-slate-300">
                  Save today&apos;s {score}-pt score &amp; open your first character chest. No email needed.
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={onClaimChest}
              className="xm-btn is-gold px-btn mt-2.5 h-10 w-full bg-amber-400 px-4 text-base tracking-[0.16em] text-amber-950 hover:bg-amber-300"
            >
              🎁 CLAIM YOUR CHEST &amp; SAVE RUN ▸
            </button>
          </div>
        )}

        <WantedPosterPreview poster={poster} onClick={onOpenPoster} />
        {find && <ShareButton className="is-wide" card={find.card}>SHARE YOUR {FIND_WORD[find.tier]}</ShareButton>}

        <div className="mt-4 border-t border-white/10 pt-3">
          <p className="text-sm tracking-[0.35em] text-slate-400">HOW EVERYONE DID TODAY</p>
          {stats && stats.you ? (
            <>
              <p className="mt-1 font-pixel-display text-xl font-bold text-amber-200">{percentMessage(stats)}</p>
              <ScoreGraph stats={stats} />
              <div className="xm-stats mt-2 grid grid-cols-3 gap-2 text-center">
                <div className="bg-white/5 py-1">
                  <p className="text-sm tracking-widest text-slate-500">RANK</p>
                  <p className="text-xl text-white">
                    #{shownRank(stats.you.rank)}
                    <span className="text-sm text-slate-500"> / {shownPlayers(stats.total)}</span>
                  </p>
                </div>
                <div className="bg-white/5 py-1">
                  <p className="text-sm tracking-widest text-slate-500">AVERAGE</p>
                  <p className="text-xl text-cyan-300">{stats.average}</p>
                </div>
                <div className="bg-white/5 py-1">
                  <p className="text-sm tracking-widest text-slate-500">TOP SCORE</p>
                  <p className="text-xl text-[#ff4f7b]">{stats.top}</p>
                </div>
              </div>
            </>
          ) : (
            <p className="mt-2 animate-pulse text-base text-slate-500">Comparing your run with everyone else…</p>
          )}
        </div>

        <p className="mt-4 text-sm tracking-[0.35em] text-slate-400">NEXT RUN IN</p>
        <p className="font-pixel-display text-5xl font-bold tabular-nums text-cyan-300 [text-shadow:0_3px_0_#0b1426]">
          {formatCountdown(msLeft)}
        </p>
        <p className="text-sm text-slate-500">New questions for everyone at <Reset /> every day.</p>

        <div className="mt-5 flex justify-center gap-2.5 sm:gap-3">
          <button
            type="button"
            onClick={onClose}
            className="xm-btn is-green px-btn h-11 bg-amber-400 px-4 text-lg tracking-[0.16em] text-amber-950 hover:bg-amber-300 sm:px-5 sm:text-xl sm:tracking-[0.2em]"
          >
            VIEW ANSWERS
          </button>
          <button
            type="button"
            onClick={onShare}
            className="xm-btn px-btn h-11 bg-[#c2345f] px-4 text-lg tracking-[0.18em] text-white hover:bg-[#d8406d] sm:px-5 sm:text-xl sm:tracking-[0.22em]"
          >
            {copied ? "COPIED LINK!" : "SHARE LINK"}
          </button>
        </div>
        <ReminderButton className="is-wide" label="REMIND ME TOMORROW" />
        <ColosseumHomeBanner className="mt-3" />
        <div className="mt-6 grid grid-cols-2 gap-2">
          <Link href="/adventure" onClick={playClick} className="daily-adventure-entry is-new !mt-0">
<b className="entry-new">NEW</b>
            <span className="daily-adventure-mark">↗</span>
            <span className="min-w-0 flex-1">
              <strong>
                <span className="sm:hidden">ADVENTURE</span>
                <span className="hidden sm:inline">KEEP SAILING IN ADVENTURE</span>
              </strong>
              <small>
                <span className="sm:hidden">60-level voyage</span>
                <span className="hidden sm:inline">A separate 60-level voyage awaits</span>
              </small>
            </span>
            <span aria-hidden="true" className="text-slate-400">▸</span>
          </Link>
          <RankedEntryLink />
        </div>
        {saveMessage && <p role="status" className="mt-3 text-sm text-slate-300">{saveMessage}</p>}
        <button type="button" aria-haspopup="dialog" onClick={onAccount} className="mt-2 inline-flex items-center justify-center gap-2 py-1.5 text-base text-cyan-200 underline-offset-4 hover:underline">
          <LogIcon />{signedIn ? "Open my Captain's Log" : "Already have an account? Sign in"} ▸
        </button>
      </div>
      <AdSlot mode="daily" eventId={poster.day} />
    </div>
  );
}

function ArchiveDoneScreen({ xmas, day, score, solved, saveMessage, onToday, onArchive, onClose }: {
  xmas: boolean;
  day: string;
  score: number;
  solved: number;
  saveMessage: string;
  onToday: () => void;
  onArchive: () => void;
  onClose: () => void;
}) {
  return (
    <div className="fixed inset-0 z-40 grid xm-over place-items-center overflow-y-auto bg-[#05070f]/80 px-4 py-6 backdrop-blur-sm">
      <div className="xm-card is-red px-box px-scan countdown-pop w-full max-w-md px-7 py-6 text-center" data-archive-done>
        {xmas && <><ChristmasFrame /><ChristmasPic name="tree" lit={solved} of={DAILY_QUESTION_COUNT} className="xm-tree" /></>}
        <p className="text-base tracking-[0.4em] text-cyan-200">ARCHIVE VOYAGE COMPLETE</p>
        <p className="text-sm tracking-[0.25em] text-slate-400">{archiveDateLabel(day).toUpperCase()}</p>
        <p className="mt-2 font-pixel-display text-3xl font-bold text-white">
          {score} <span className="text-lg text-slate-400">/ {MAX_POINTS} pts</span>
        </p>
        <p className="text-base text-slate-400">{solved} of {DAILY_QUESTION_COUNT} answered</p>
        <p className="mt-3 border-y border-white/10 py-2 text-sm leading-snug text-slate-300">
          Archive voyages are just for you. They never enter the daily leaderboard.
        </p>
        <div className="mt-4 flex flex-wrap justify-center gap-3">
          <button type="button" onClick={onClose} className="xm-btn is-green px-btn h-11 bg-amber-400 px-5 text-xl tracking-[0.2em] text-amber-950 hover:bg-amber-300">VIEW ANSWERS</button>
          <button type="button" onClick={onArchive} className="xm-btn px-btn h-11 bg-[#25415a] px-5 text-xl tracking-[0.15em] text-cyan-100 hover:bg-[#31566e]">ANOTHER DAY</button>
        </div>
        <button type="button" onClick={onToday} className="mt-3 text-base text-amber-200 underline-offset-4 hover:underline">◂ Back to today&apos;s voyage</button>
        {saveMessage && <p role="status" className="mt-2 text-sm text-slate-300">{saveMessage}</p>}
      </div>
    </div>
  );
}

function RankedEntryLink() {
  const [open, setOpen] = useState(false);
  if (!RANKED_MAINTENANCE) {
    return (
      <Link href="/ranked" onClick={playClick} className="daily-adventure-entry daily-ranked-entry is-new !mt-0">
<b className="entry-new">NEW</b>
        <span className="daily-adventure-mark">⚔</span>
        <span className="min-w-0 flex-1">
          <strong>
            <span className="sm:hidden">RANKED</span>
            <span className="hidden sm:inline">ONLINE RANKED</span>
          </strong>
          <small>
            <span className="sm:hidden">{UPDATE_LIVE ? "1v1 live duels" : "Coming soon"}</span>
            <span className="hidden sm:inline">{UPDATE_LIVE ? "10s 1v1 duels | Bronze to Legend" : "Coming soon"}</span>
          </small>
        </span>
        <span aria-hidden="true" className="text-rose-200/70">▸</span>
      </Link>
    );
  }
  return (
    <>
      <button
        type="button"
        onClick={() => { playClick(); setOpen(true); }}
        className="daily-adventure-entry daily-ranked-entry !mt-0 w-full text-left"
      >
        <span className="daily-adventure-mark">⚔</span>
        <span><strong>ONLINE RANKED</strong><small>Back tomorrow at 12</small></span>
        <span aria-hidden="true">▸</span>
      </button>
      {open && (
        <div
          className="fixed inset-0 z-50 grid place-items-center bg-[#05070f]/85 px-4 py-6 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
          aria-labelledby="ranked-maint-title"
          onKeyDown={(e) => { if (e.key === "Escape") { playClick(); setOpen(false); } }}
          onMouseDown={(e) => { if (e.target === e.currentTarget) { playClick(); setOpen(false); } }}
        >
          <div className="px-box px-scan countdown-pop relative w-full max-w-md border-t-4 border-t-amber-300 px-6 py-6 text-center">
            <button
              type="button"
              aria-label="Close notice"
              onClick={() => { playClick(); setOpen(false); }}
              className="absolute right-3 top-3 grid h-8 w-8 place-items-center border border-white/15 bg-white/5 text-slate-300 hover:text-white"
            >
              <CloseIcon size={16} />
            </button>
            <p className="text-sm tracking-[0.3em] text-amber-300">⚔ SERVER OVERFLOW</p>
            <h2 id="ranked-maint-title" className="mt-1 font-pixel-display text-2xl font-bold text-white sm:text-3xl">
              Back Tomorrow at 12!
            </h2>
            <p className="mt-3 text-lg leading-snug text-slate-200">
              {OVERFLOW_MAINTENANCE_MESSAGE}
            </p>
            <button
              type="button"
              autoFocus
              onClick={() => { playClick(); setOpen(false); }}
              className="px-btn mt-5 h-11 w-full bg-amber-400 text-xl tracking-[0.2em] text-amber-950 hover:bg-amber-300"
            >
              GOT IT ▸
            </button>
          </div>
        </div>
      )}
    </>
  );
}

