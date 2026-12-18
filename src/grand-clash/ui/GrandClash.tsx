"use client";

// Draft UI: online flows, progression and match presentation are not release-ready.

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { FIGHTER_LIST, getFighterDef } from "../data/fighters";
import { STAGE_LIST } from "../data/stages";
import { ITEM_LIST } from "../data/items";
import { computeAiInput, computeTrainingDummyInput } from "../engine/ai";
import { createInitialCamera, stepCamera, type CameraState } from "../engine/camera";
import {
  DEFAULT_SETTINGS,
  GrandClashInputManager,
  loadGrandClashSettings,
  saveGrandClashSettings,
  type GrandClashSettings,
  type KeyBindings,
} from "../engine/input";
import { cloneMatchState, createMatchState, stepMatchTick } from "../engine/simulation";
import { grandClashAudio } from "../audio/audio-engine";
import { GrandClashMatchRenderer } from "../render/match-renderer";
import { SunsetNavalBattleScene } from "../render/menu-scene";
import { drawArticulatedFighter } from "../render/fighter-renderer";
import { GrandClashClientNet } from "../net/client-net";
import {
  GRAND_CLASH_ACHIEVEMENTS,
  GRAND_CLASH_CHALLENGES,
  GRAND_CLASH_DIVISIONS,
  getDivisionForRating,
  type GrandClashLeaderboardEntry,
  type GrandClashProfileSummary,
} from "../progression/progression-types";
import type {
  AiDifficulty,
  DummyBehavior,
  GameModeId,
  GrandClashFighterId,
  GrandClashStageId,
  MatchRules,
  MatchState,
  PlayerInputFrame,
} from "../types";

type Screen =
  | "menu"
  | "select"
  | "vote"
  | "match"
  | "training"
  | "collection"
  | "leaderboards"
  | "howto"
  | "settings"
  | "lobby";

const MODES: { id: GameModeId; title: string; sub: string; desc: string }[] = [
  { id: "quick-play", title: "QUICK PLAY", sub: "Casual 1v1 · items & hazards", desc: "Jump into a fast casual clash with items, hazards and ultimates." },
  { id: "ranked-clash", title: "RANKED CLASH", sub: "1v1 · competitive stage", desc: "Separate rating, divisions and seasonal leaderboards. No items." },
  { id: "free-for-all", title: "FREE-FOR-ALL", sub: "Up to 4 players", desc: "Four-way brawl with items and stage chaos." },
  { id: "custom-lobby", title: "CUSTOM LOBBY", sub: "Room code + host rules", desc: "Create or join with a 6-character code. Full ruleset control." },
  { id: "local-play", title: "LOCAL PLAY", sub: "Same device · 2P", desc: "Keyboard + gamepads on one device. No network needed." },
  { id: "training", title: "TRAINING GROUNDS", sub: "Dummy · frame data", desc: "Practice combos, recovery and ultimates with a dummy." },
];

const DIFFS: { id: AiDifficulty; label: string }[] = [
  { id: "beginner", label: "Beginner" },
  { id: "easy", label: "Easy" },
  { id: "normal", label: "Normal" },
  { id: "hard", label: "Hard" },
  { id: "expert", label: "Pirate King" },
];

export default function GrandClash() {
  const [screen, setScreen] = useState<Screen>("menu");
  const [settings, setSettings] = useState<GrandClashSettings>(() => DEFAULT_SETTINGS);
  const [profile, setProfile] = useState<GrandClashProfileSummary | null>(null);
  const [leaderboard, setLeaderboard] = useState<GrandClashLeaderboardEntry[]>([]);
  const [selectedFighter, setSelectedFighter] = useState<GrandClashFighterId>("luffy");
  const [palette, setPalette] = useState(0);
  const [mode, setMode] = useState<GameModeId>("quick-play");
  const [stage, setStage] = useState<GrandClashStageId>("marineford");
  const [difficulty, setDifficulty] = useState<AiDifficulty>("normal");
  const [dummyBehavior, setDummyBehavior] = useState<DummyBehavior>("cpu");
  const [showHitboxes, setShowHitboxes] = useState(false);
  const [roomCode, setRoomCode] = useState("");
  const [joinCode, setJoinCode] = useState("");
  const [netStatus, setNetStatus] = useState<string>("offline");
  const [lobbyInfo, setLobbyInfo] = useState<string>("");
  const [results, setResults] = useState<{ won: boolean; placement: number; kos: number; damage: number; ratingDelta: number } | null>(null);

  const canvasRef = useRef<HTMLCanvasElement>(null);
  const menuCanvasRef = useRef<HTMLCanvasElement>(null);
  const inputRef = useRef<GrandClashInputManager | null>(null);
  const netRef = useRef<GrandClashClientNet | null>(null);
  const playerIdRef = useRef("");
  const settingsRef = useRef(settings);

  useEffect(() => { settingsRef.current = settings; }, [settings]);

  useEffect(() => {
    const s = loadGrandClashSettings();
    const frame = requestAnimationFrame(() => setSettings(s));
    playerIdRef.current = crypto.randomUUID();
    grandClashAudio.setVolumes(s.volumes);
    inputRef.current = new GrandClashInputManager(() => settingsRef.current);
    inputRef.current.attach();
    inputRef.current.onPauseToggle = () => setScreen((v) => (v === "match" || v === "training" ? "menu" : v));
    return () => { cancelAnimationFrame(frame); inputRef.current?.detach(); };
  }, []);


  useEffect(() => {
    fetch("/api/grand-clash/profile").then((r) => r.json()).then((d) => setProfile(d.profile)).catch(() => {});
    fetch("/api/grand-clash/leaderboard?limit=25").then((r) => r.json()).then((d) => setLeaderboard(d.entries || [])).catch(() => {});
  }, [screen]);

  // Menu naval scene
  useEffect(() => {
    if (screen !== "menu") return;
    const canvas = menuCanvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    const scene = new SunsetNavalBattleScene();
    let raf = 0;
    const onMove = (e: PointerEvent) => {
      scene.pointerX = (e.clientX / window.innerWidth) * 2 - 1;
      scene.pointerY = (e.clientY / window.innerHeight) * 2 - 1;
    };
    window.addEventListener("pointermove", onMove);
    const loop = () => {
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      const w = canvas.clientWidth * dpr;
      const h = canvas.clientHeight * dpr;
      if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; }
      scene.step(settingsRef.current.reducedMotion);
      scene.render(ctx, w, h, settingsRef.current);
      raf = requestAnimationFrame(loop);
    };
    loop();
    return () => { cancelAnimationFrame(raf); window.removeEventListener("pointermove", onMove); };
  }, [screen]);

  // Match loop (local / training / online)
  useEffect(() => {
    if (screen !== "match" && screen !== "training") return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const isTraining = screen === "training";
    const rules: MatchRules = {
      mode: isTraining ? "training" : mode,
      stocks: isTraining ? 99 : 3,
      durationSeconds: isTraining ? 9999 : 300,
      competitiveStage: mode === "ranked-clash",
      hazardsEnabled: mode !== "ranked-clash",
      itemsEnabled: mode !== "ranked-clash",
      itemSpawnRate: "medium",
      ultimatesEnabled: true,
      teamsEnabled: false,
      damageMultiplier: 1.0,
      knockbackMultiplier: 1.0,
      infiniteWillpower: isTraining,
    };

    const participants = isTraining
      ? [
          { playerId: "p1", username: "You", fighterId: selectedFighter, paletteIndex: palette },
          { playerId: "dummy", username: "Dummy", fighterId: "luffy" as GrandClashFighterId, isBot: true, botDifficulty: difficulty },
        ]
      : mode === "local-play"
      ? [
          { playerId: "p1", username: "P1", fighterId: selectedFighter, paletteIndex: palette },
          { playerId: "p2", username: "P2", fighterId: "zoro" as GrandClashFighterId },
        ]
      : [
          { playerId: "p1", username: "You", fighterId: selectedFighter, paletteIndex: palette },
          { playerId: "cpu", username: "CPU", fighterId: "zoro" as GrandClashFighterId, isBot: true, botDifficulty: difficulty },
        ];

    const state = createMatchState({
      matchId: `local-${Date.now()}`,
      stageId: stage,
      rules,
      participants,
      skipIntro: isTraining,
    });
    const cam: CameraState = createInitialCamera();
    const renderer = new GrandClashMatchRenderer();
    const input = inputRef.current;
    let raf = 0;
    let last = performance.now();
    let acc = 0;
    let reported = false;

    grandClashAudio.setMusicTrack(stage);

    const loop = (now: number) => {
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      const w = canvas.clientWidth * dpr;
      const h = canvas.clientHeight * dpr;
      if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; }
      acc += Math.min(100, now - last);
      last = now;

      while (acc >= 1000 / 60) {
        acc -= 1000 / 60;
        const inputs: Record<number, PlayerInputFrame | undefined> = {};
        if (input) inputs[0] = input.samplePlayerInput(0);
        if (mode === "local-play" && input) inputs[1] = input.samplePlayerInput(1);
        if (isTraining) {
          const dummy = state.fighters[1];
          if (dummy) inputs[1] = computeTrainingDummyInput(state, dummy, dummyBehavior, difficulty);
        } else if (mode !== "local-play") {
          const cpu = state.fighters[1];
          if (cpu) inputs[1] = computeAiInput(state, cpu, difficulty);
        }
        stepMatchTick(state, inputs);
        grandClashAudio.playCombatEvents(state.events);
        stepCamera(cam, state, settingsRef.current.reducedMotion);

        if (state.phase === "finished" && !reported) {
          reported = true;
          const me = state.fighters[0];
          const won = state.winnerSlots.includes(0);
          const placement = won ? 1 : state.fighters.filter((f) => !f.eliminated && f.slot !== 0).length + 1;
          setResults({ won, placement, kos: me?.stats.kos ?? 0, damage: Math.round(me?.stats.damageDealt ?? 0), ratingDelta: 0 });
          void fetch("/api/grand-clash/report", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              matchId: state.matchId,
              mode: rules.mode,
              stageId: stage,
              fighterId: selectedFighter,
              placement,
              won,
              kos: me?.stats.kos ?? 0,
              falls: me?.stats.falls ?? 0,
              damageDealt: me?.stats.damageDealt ?? 0,
              perfectBlocks: me?.stats.perfectBlocks ?? 0,
              ultimatesLanded: me?.stats.ultimatesLanded ?? 0,
            }),
          }).then((r) => r.json()).then((d) => {
            setResults((prev) => (prev ? { ...prev, ratingDelta: d.ratingDelta ?? 0 } : prev));
          }).catch(() => {});
        }
      }

      renderer.render(ctx, w, h, state, cam, {
        showHitboxes: isTraining && showHitboxes,
        reducedMotion: settingsRef.current.reducedMotion,
        reducedFlashing: settingsRef.current.reducedFlashing,
        localSlot: 0,
      });
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => { cancelAnimationFrame(raf); grandClashAudio.setMusicTrack("none"); };
  }, [screen, selectedFighter, palette, mode, stage, difficulty, dummyBehavior, showHitboxes]);

  const startOnline = useCallback(async (kind: "quick-play" | "ranked-clash" | "free-for-all") => {
    grandClashAudio.unlock();
    grandClashAudio.playSfx("ui-confirm");
    setLobbyInfo("Searching for a battle…");
    const res = await fetch("/api/grand-clash/lobby", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "queue", kind, playerId: playerIdRef.current, username: profile?.displayName || "Captain", fighterId: selectedFighter, paletteIndex: palette }),
    });
    const data = await res.json();
    if (data.room) {
      setRoomCode(data.room.code);
      setLobbyInfo(`Match found! Room ${data.room.code} — connecting…`);
      const net = new GrandClashClientNet(playerIdRef.current, (msg) => {
        if (msg.t === "snapshot" && msg.state) net.ingestSnapshot(msg.state as MatchState);
        if (msg.t === "match-start") setLobbyInfo("Battle starting!");
        if (msg.t === "match-end") setLobbyInfo("Battle finished!");
      }, setNetStatus);
      netRef.current = net;
      net.connect(data.room.id);
      setScreen("lobby");
    } else {
      setLobbyInfo("Queued — waiting for opponents… (stay on this screen)");
      setScreen("lobby");
    }
  }, [selectedFighter, palette, profile]);

  const createRoom = useCallback(async () => {
    grandClashAudio.unlock();
    const res = await fetch("/api/grand-clash/lobby", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "create", playerId: playerIdRef.current, username: profile?.displayName || "Captain", fighterId: selectedFighter, paletteIndex: palette, maxPlayers: 4, rules: { stocks: 3, durationSeconds: 300 } }),
    });
    const data = await res.json();
    if (data.room) { setRoomCode(data.room.code); setLobbyInfo(`Room created: ${data.room.code} — share this code!`); setScreen("lobby"); }
  }, [selectedFighter, palette, profile]);

  const joinRoom = useCallback(async () => {
    if (!joinCode.trim()) return;
    const res = await fetch("/api/grand-clash/lobby", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "join", code: joinCode.trim(), playerId: playerIdRef.current, username: profile?.displayName || "Captain", fighterId: selectedFighter, paletteIndex: palette }),
    });
    const data = await res.json();
    if (data.room) { setRoomCode(data.room.code); setLobbyInfo(`Joined room ${data.room.code}`); setScreen("lobby"); }
    else setLobbyInfo("Room not found or full.");
  }, [joinCode, selectedFighter, palette, profile]);

  const updateSettings = (patch: Partial<GrandClashSettings>) => {
    const next = { ...settings, ...patch, volumes: { ...settings.volumes, ...(patch.volumes || {}) } };
    setSettings(next);
    saveGrandClashSettings(next);
    grandClashAudio.setVolumes(next.volumes);
  };

  const def = getFighterDef(selectedFighter);
  const division = getDivisionForRating(profile?.rankedRating ?? 1000);

  return (
    <div className="min-h-screen bg-[#05070f] text-slate-100" style={{ userSelect: "none" }}>
      {screen === "menu" && (
        <div className="relative min-h-screen overflow-hidden">
          <canvas ref={menuCanvasRef} className="absolute inset-0 h-full w-full" aria-label="Sunset naval battle" />
          <div className="relative z-10 mx-auto flex min-h-screen max-w-5xl flex-col items-center px-4 py-8">
            <p className="text-sm tracking-[0.5em] text-amber-300">LUFFILLION PRESENTS</p>
            <h1 className="mt-1 font-pixel-display text-5xl font-bold text-white sm:text-7xl" style={{ textShadow: "0 4px 0 #7f1d1d, 0 8px 24px rgba(0,0,0,.6)" }}>
              GRAND CLASH
            </h1>
            <p className="mt-2 max-w-xl text-center text-sm text-slate-200 sm:text-base">
              The Straw Hat crew. Five living battlefields. Real-time multiplayer platform fighting.
              All 10 base Straw Hats are free forever — no pay-to-win, ever.
            </p>
            {profile && (
              <div className="mt-3 flex flex-wrap items-center justify-center gap-2 text-xs sm:text-sm">
                <span className="border border-white/20 bg-black/50 px-3 py-1">{profile.displayName}</span>
                <span className="border px-3 py-1" style={{ borderColor: division.color, color: division.color }}>
                  {division.name} · {profile.rankedRating}
                </span>
                <span className="border border-white/20 bg-black/50 px-3 py-1">Clash Lv.{profile.clashLevel} · {profile.clashXp} XP</span>
              </div>
            )}
            <div className="mt-6 grid w-full max-w-2xl grid-cols-1 gap-2 sm:grid-cols-2">
              {MODES.map((m) => (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => {
                    grandClashAudio.unlock();
                    grandClashAudio.playSfx("ui-click");
                    setMode(m.id);
                    if (m.id === "training") setScreen("training");
                    else if (m.id === "local-play") setScreen("select");
                    else if (m.id === "custom-lobby") setScreen("lobby");
                    else setScreen("select");
                  }}
                  className="border border-white/20 bg-[#0d1424]/85 px-4 py-3 text-left backdrop-blur hover:border-amber-300"
                >
                  <strong className="font-pixel-display text-lg text-white">{m.title}</strong>
                  <span className="block text-xs text-amber-200">{m.sub}</span>
                  <span className="mt-1 block text-xs text-slate-300">{m.desc}</span>
                </button>
              ))}
            </div>
            <div className="mt-3 flex flex-wrap justify-center gap-2">
              <button type="button" onClick={() => setScreen("collection")} className="border border-white/20 bg-black/60 px-4 py-2 text-sm">Fighter Collection</button>
              <button type="button" onClick={() => setScreen("leaderboards")} className="border border-white/20 bg-black/60 px-4 py-2 text-sm">Leaderboards</button>
              <button type="button" onClick={() => setScreen("howto")} className="border border-white/20 bg-black/60 px-4 py-2 text-sm">How to Play</button>
              <button type="button" onClick={() => setScreen("settings")} className="border border-white/20 bg-black/60 px-4 py-2 text-sm">Settings</button>
              <Link href="/" className="border border-white/20 bg-black/60 px-4 py-2 text-sm">◂ Back to Luffillion</Link>
            </div>
            <p className="mt-4 text-center text-xs text-slate-400">WASD + Space + J/K/L/U/I/Shift/O/P/T/Esc · Remappable · Gamepad & mobile supported</p>
          </div>
        </div>
      )}

      {screen === "select" && (
        <div className="mx-auto max-w-6xl px-4 py-6">
          <button type="button" onClick={() => setScreen("menu")} className="text-sm text-slate-300 underline">◂ Main Menu</button>
          <h2 className="mt-2 font-pixel-display text-3xl font-bold">CHOOSE YOUR FIGHTER</h2>
          <p className="text-sm text-slate-400">All 10 base Straw Hats are permanently free. No Gear 5 / King of Hell / Ifrit Jambe base forms.</p>
          <div className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-5">
            {FIGHTER_LIST.map((f) => (
              <button
                key={f.id}
                type="button"
                onClick={() => { setSelectedFighter(f.id); setPalette(0); grandClashAudio.playSfx("ui-click"); }}
                className={`border p-3 text-left ${selectedFighter === f.id ? "border-amber-300 bg-amber-400/10" : "border-white/15 bg-[#0d1424]"}`}
              >
                <span className="text-xs text-slate-400">{f.number}</span>
                <strong className="block font-pixel-display text-lg">{f.shortName}</strong>
                <span className="block text-xs text-slate-400">{f.fighterClass}</span>
                <span className="mt-1 block text-xs text-amber-200">{f.uniqueName}</span>
              </button>
            ))}
          </div>
          <div className="mt-4 grid gap-4 md:grid-cols-2">
            <div className="border border-white/15 bg-[#0d1424] p-4">
              <h3 className="font-pixel-display text-xl">{def.name} — {def.epithet}</h3>
              <p className="mt-1 text-sm text-slate-300">{def.playstyle}</p>
              <div className="mt-2 flex flex-wrap gap-2">
                {def.palettes.map((p, i) => (
                  <button key={p.id} type="button" onClick={() => setPalette(i)} className={`border px-2 py-1 text-xs ${palette === i ? "border-amber-300" : "border-white/20"}`}>
                    <span className="mr-1 inline-block h-3 w-3 rounded-full" style={{ background: p.primary }} />{p.name}
                  </button>
                ))}
              </div>
              <div className="mt-3 grid grid-cols-5 gap-1 text-center text-xs">
                {([["PWR", def.stats.power], ["SPD", def.stats.speed], ["RNG", def.stats.range], ["REC", def.stats.recovery], ["DEF", def.stats.defense]] as const).map(([k, v]) => (
                  <div key={k} className="border border-white/10 p-1"><span className="text-slate-400">{k}</span><br /><strong>{v}/10</strong></div>
                ))}
              </div>
              <p className="mt-2 text-xs"><strong className="text-amber-200">Unique — {def.uniqueName}:</strong> {def.uniqueSummary}</p>
              <p className="text-xs"><strong className="text-rose-200">Ultimate — {def.ultimateName}:</strong> {def.ultimateSummary}</p>
              <FighterPreview fighterId={selectedFighter} palette={palette} />
            </div>
            <div className="border border-white/15 bg-[#0d1424] p-4">
              <h3 className="font-pixel-display text-xl">BATTLEFIELD</h3>
              <div className="mt-2 grid grid-cols-1 gap-2">
                {STAGE_LIST.map((s) => (
                  <button key={s.id} type="button" onClick={() => setStage(s.id)} className={`border p-2 text-left ${stage === s.id ? "border-amber-300" : "border-white/15"}`}>
                    <strong>{s.name}</strong> <span className="text-xs text-slate-400">{s.subtitle}</span>
                  </button>
                ))}
              </div>
              <h3 className="mt-4 font-pixel-display text-xl">CPU DIFFICULTY</h3>
              <div className="mt-2 flex flex-wrap gap-2">
                {DIFFS.map((d) => (
                  <button key={d.id} type="button" onClick={() => setDifficulty(d.id)} className={`border px-3 py-1 text-sm ${difficulty === d.id ? "border-amber-300" : "border-white/20"}`}>{d.label}</button>
                ))}
              </div>
              <div className="mt-5 flex flex-wrap gap-2">
                <button type="button" onClick={() => { setScreen("vote"); }} className="bg-amber-400 px-5 py-2 font-bold text-amber-950">VOTE MAP ▸</button>
                <button type="button" onClick={() => { setScreen("match"); }} className="border border-white/30 px-5 py-2">FIGHT NOW ▸</button>
              </div>
            </div>
          </div>
        </div>
      )}

      {screen === "vote" && (
        <div className="mx-auto max-w-4xl px-4 py-6">
          <h2 className="font-pixel-display text-3xl font-bold">MAP VOTE</h2>
          <p className="text-sm text-slate-400">Pick your battlefield. Online matches vote together; offline uses your pick.</p>
          <div className="mt-4 grid gap-2 sm:grid-cols-2">
            {STAGE_LIST.map((s) => (
              <button key={s.id} type="button" onClick={() => { setStage(s.id); grandClashAudio.announceStage(s.id); setScreen("match"); }} className="border border-white/15 bg-[#0d1424] p-4 text-left hover:border-amber-300">
                <strong className="font-pixel-display text-xl">{s.name}</strong>
                <span className="block text-xs text-slate-400">{s.subtitle}</span>
                <span className="mt-1 block text-xs text-slate-300">{s.mechanicSummary.join(" · ")}</span>
              </button>
            ))}
          </div>
        </div>
      )}

      {(screen === "match" || screen === "training") && (
        <div className="fixed inset-0 bg-black">
          <canvas ref={canvasRef} className="h-full w-full" aria-label="Grand Clash match" />
          <div className="pointer-events-none absolute left-0 right-0 top-0 flex items-start justify-between p-2 text-xs sm:text-sm">
            <div className="border border-white/20 bg-black/60 px-2 py-1">
              <strong>{def.shortName}</strong> · {stage} · {mode}
            </div>
            <div className="pointer-events-auto flex gap-2">
              {screen === "training" && (
                <>
                  <button type="button" onClick={() => setShowHitboxes((v) => !v)} className="border border-white/30 bg-black/70 px-2 py-1">{showHitboxes ? "Hide hitboxes" : "Show hitboxes"}</button>
                  <select value={dummyBehavior} onChange={(e) => setDummyBehavior(e.target.value as DummyBehavior)} className="border border-white/30 bg-black/70 px-2 py-1" aria-label="Dummy behavior">
                    {(["cpu", "stand", "jump", "crouch", "shield", "dodge", "mash-attack", "recover-only"] as DummyBehavior[]).map((b) => (
                      <option key={b} value={b}>{b}</option>
                    ))}
                  </select>
                </>
              )}
              <button type="button" onClick={() => setScreen("menu")} className="border border-white/30 bg-black/70 px-2 py-1">Menu (Esc)</button>
            </div>
          </div>
          {results && (
            <div className="absolute inset-0 grid place-items-center bg-black/70 p-4">
              <div className="w-full max-w-md border border-amber-300 bg-[#0d1424] p-6 text-center">
                <p className="text-sm tracking-[0.4em] text-amber-300">{results.won ? "VICTORY!" : "DEFEAT"}</p>
                <h2 className="mt-1 font-pixel-display text-4xl font-bold">{results.won ? "CLASH WON" : "TRY AGAIN"}</h2>
                <p className="mt-2 text-sm text-slate-300">Placement #{results.placement} · {results.kos} KOs · {results.damage}% damage dealt</p>
                {results.ratingDelta !== 0 && <p className="mt-1 text-sm text-cyan-200">Ranked {results.ratingDelta > 0 ? "+" : ""}{results.ratingDelta}</p>}
                <div className="mt-4 flex justify-center gap-2">
                  <button type="button" onClick={() => { setResults(null); setScreen("select"); }} className="bg-amber-400 px-4 py-2 font-bold text-amber-950">REMATCH SETUP</button>
                  <button type="button" onClick={() => { setResults(null); setScreen("menu"); }} className="border border-white/30 px-4 py-2">MAIN MENU</button>
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      {screen === "lobby" && (
        <div className="mx-auto max-w-2xl px-4 py-8">
          <button type="button" onClick={() => setScreen("menu")} className="text-sm text-slate-300 underline">◂ Main Menu</button>
          <h2 className="mt-2 font-pixel-display text-3xl font-bold">ONLINE LOBBY</h2>
          <p className="text-sm text-slate-400">Authoritative 60Hz server simulation. WebSocket with automatic SSE fallback. Net: {netStatus}</p>
          <div className="mt-4 grid gap-2 sm:grid-cols-3">
            <button type="button" onClick={() => void startOnline("quick-play")} className="border border-white/20 bg-[#0d1424] p-3">Quick Play<br /><span className="text-xs text-slate-400">Casual 1v1</span></button>
            <button type="button" onClick={() => void startOnline("ranked-clash")} className="border border-white/20 bg-[#0d1424] p-3">Ranked Clash<br /><span className="text-xs text-slate-400">Competitive 1v1</span></button>
            <button type="button" onClick={() => void startOnline("free-for-all")} className="border border-white/20 bg-[#0d1424] p-3">Free-for-All<br /><span className="text-xs text-slate-400">Up to 4 players</span></button>
          </div>
          <div className="mt-4 border border-white/15 bg-[#0d1424] p-4">
            <h3 className="font-bold">Custom Lobby</h3>
            <div className="mt-2 flex flex-wrap gap-2">
              <button type="button" onClick={() => void createRoom()} className="bg-amber-400 px-4 py-2 font-bold text-amber-950">Create Room</button>
              <input value={joinCode} onChange={(e) => setJoinCode(e.target.value.toUpperCase())} placeholder="6-CHAR CODE" className="border border-white/30 bg-black/50 px-3 py-2 uppercase" maxLength={6} />
              <button type="button" onClick={() => void joinRoom()} className="border border-white/30 px-4 py-2">Join</button>
            </div>
            {roomCode && <p className="mt-2 text-sm">Room code: <strong className="text-amber-300">{roomCode}</strong></p>}
            {lobbyInfo && <p className="mt-2 text-sm text-slate-300">{lobbyInfo}</p>}
            <div className="mt-3 flex gap-2">
              <button type="button" onClick={() => setScreen("match")} className="border border-white/30 px-4 py-2">Play vs CPU instead</button>
            </div>
          </div>
        </div>
      )}

      {screen === "collection" && (
        <div className="mx-auto max-w-5xl px-4 py-6">
          <button type="button" onClick={() => setScreen("menu")} className="text-sm text-slate-300 underline">◂ Main Menu</button>
          <h2 className="mt-2 font-pixel-display text-3xl font-bold">FIGHTER COLLECTION</h2>
          <p className="text-sm text-slate-400">Mastery is cosmetic prestige only — never pay-to-win. All fighters free forever.</p>
          <div className="mt-4 grid gap-2 sm:grid-cols-2">
            {FIGHTER_LIST.map((f) => {
              const m = profile?.mastery[f.id];
              return (
                <div key={f.id} className="border border-white/15 bg-[#0d1424] p-3">
                  <strong>{f.number} {f.name}</strong> <span className="text-xs text-slate-400">{f.fighterClass}</span>
                  <p className="text-xs text-slate-300">Lv.{m?.level ?? 1} · {m?.xp ?? 0} XP · {m?.matches ?? 0} matches · {m?.wins ?? 0} wins</p>
                  <p className="text-xs text-amber-200">{f.uniqueName} · {f.ultimateName}</p>
                </div>
              );
            })}
          </div>
          {profile && (
            <div className="mt-4 border border-white/15 bg-[#0d1424] p-4">
              <h3 className="font-bold">Titles (cosmetic)</h3>
              <div className="mt-2 flex flex-wrap gap-2">
                {profile.unlockedTitles.map((t) => (
                  <button key={t} type="button" onClick={() => void fetch("/api/grand-clash/profile", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ action: "equip-title", title: t }) }).then((r) => r.json()).then((d) => setProfile(d.profile))} className={`border px-3 py-1 text-sm ${profile.equippedTitle === t ? "border-amber-300" : "border-white/20"}`}>{t}</button>
                ))}
              </div>
              <h3 className="mt-4 font-bold">Achievements</h3>
              {GRAND_CLASH_ACHIEVEMENTS.map((a) => (
                <p key={a.id} className={`text-sm ${profile.unlockedAchievements.includes(a.id) ? "text-amber-200" : "text-slate-500"}`}>{profile.unlockedAchievements.includes(a.id) ? "✓" : "○"} {a.title} — {a.description}</p>
              ))}
              <h3 className="mt-4 font-bold">Challenges</h3>
              {GRAND_CLASH_CHALLENGES.map((c) => (
                <p key={c.id} className="text-sm text-slate-300">{c.title}: {profile.challengeProgress[c.id] ?? 0}/{c.target} — {c.description}</p>
              ))}
            </div>
          )}
        </div>
      )}

      {screen === "leaderboards" && (
        <div className="mx-auto max-w-3xl px-4 py-6">
          <button type="button" onClick={() => setScreen("menu")} className="text-sm text-slate-300 underline">◂ Main Menu</button>
          <h2 className="mt-2 font-pixel-display text-3xl font-bold">RANKED LEADERBOARDS</h2>
          <p className="text-sm text-slate-400">Separate from Luffillion Ranked. Season 1 — Dawn of Clash.</p>
          <div className="mt-3 flex flex-wrap gap-2">
            {GRAND_CLASH_DIVISIONS.map((d) => (
              <span key={d.id} className="border px-2 py-1 text-xs" style={{ borderColor: d.color, color: d.color }}>{d.badge} {d.name} · {d.minRating}+</span>
            ))}
          </div>
          <table className="mt-4 w-full text-sm">
            <thead><tr className="text-left text-slate-400"><th>#</th><th>Captain</th><th>Rating</th><th>Division</th><th>W–L</th><th>Main</th></tr></thead>
            <tbody>
              {leaderboard.map((e) => (
                <tr key={e.rank} className="border-t border-white/10">
                  <td>{e.rank}</td><td>{e.displayName}</td><td>{e.rating}</td><td>{e.division}</td><td>{e.wins}–{e.losses}</td><td>{e.mainFighter}</td>
                </tr>
              ))}
              {leaderboard.length === 0 && <tr><td colSpan={6} className="py-4 text-slate-400">No ranked battles yet — be the first legend!</td></tr>}
            </tbody>
          </table>
        </div>
      )}

      {screen === "howto" && (
        <div className="mx-auto max-w-3xl px-4 py-6">
          <button type="button" onClick={() => setScreen("menu")} className="text-sm text-slate-300 underline">◂ Main Menu</button>
          <h2 className="mt-2 font-pixel-display text-3xl font-bold">HOW TO PLAY</h2>
          <div className="mt-3 space-y-3 text-sm leading-relaxed text-slate-300">
            <p><strong className="text-white">Goal:</strong> Knock opponents beyond the blast zone. Damage (%) increases knockback. 3 stocks, 5:00 — then Sudden Death with shrinking walls.</p>
            <p><strong className="text-white">Move:</strong> Walk, run, dash, jump, double jump, short hop (tap), fast fall, dodge, wall jump, ledge grab, platform drop.</p>
            <p><strong className="text-white">Combat:</strong> 25-move kit per fighter — lights, heavies, aerials, dash attack, grab + 4 throws, 4 specials, Unique, and a telegraphed 3–6s Ultimate powered by Willpower. Shields, perfect block, clashes, hitstun/hitstop, combos, spikes.</p>
            <p><strong className="text-white">Controls (P1):</strong> WASD move · Space jump · J light · K heavy · L special · U unique · I block · Shift dodge · O grab · P ultimate · T taunt · E pickup · Esc pause. Fully remappable. Gamepad & mobile virtual controls supported.</p>
            <p><strong className="text-white">Items (casual only):</strong> {ITEM_LIST.map((i) => i.name).join(", ")}.</p>
            <p><strong className="text-white">Stages:</strong> {STAGE_LIST.map((s) => s.name).join(", ")} — each with casual + competitive layouts and live hazards.</p>
          </div>
        </div>
      )}

      {screen === "settings" && (
        <div className="mx-auto max-w-3xl px-4 py-6">
          <button type="button" onClick={() => setScreen("menu")} className="text-sm text-slate-300 underline">◂ Main Menu</button>
          <h2 className="mt-2 font-pixel-display text-3xl font-bold">SETTINGS</h2>
          <div className="mt-4 space-y-4">
            <label className="flex items-center justify-between border border-white/15 bg-[#0d1424] p-3">
              <span>Reduced motion</span>
              <input type="checkbox" checked={settings.reducedMotion} onChange={(e) => updateSettings({ reducedMotion: e.target.checked })} />
            </label>
            <label className="flex items-center justify-between border border-white/15 bg-[#0d1424] p-3">
              <span>Reduced flashing</span>
              <input type="checkbox" checked={settings.reducedFlashing} onChange={(e) => updateSettings({ reducedFlashing: e.target.checked })} />
            </label>
            <label className="flex items-center justify-between border border-white/15 bg-[#0d1424] p-3">
              <span>Tap-jump (up = jump)</span>
              <input type="checkbox" checked={settings.tapJump} onChange={(e) => updateSettings({ tapJump: e.target.checked })} />
            </label>
            {(["master", "announcer", "music", "sfx", "ambience"] as const).map((k) => (
              <label key={k} className="flex items-center justify-between border border-white/15 bg-[#0d1424] p-3">
                <span className="capitalize">{k} volume</span>
                <input type="range" min={0} max={100} value={Math.round(settings.volumes[k] * 100)} onChange={(e) => updateSettings({ volumes: { ...settings.volumes, [k]: Number(e.target.value) / 100 } })} />
              </label>
            ))}
            <div className="border border-white/15 bg-[#0d1424] p-3">
              <h3 className="font-bold">P1 Key Bindings (click then press a key)</h3>
              <div className="mt-2 grid grid-cols-2 gap-2 sm:grid-cols-3">
                {(Object.keys(settings.p1Bindings) as (keyof KeyBindings)[]).map((k) => (
                  <button key={k} type="button" onClick={() => {
                    const code = window.prompt(`Press a key for ${k} (or type code like KeyJ)`);
                    if (code) updateSettings({ p1Bindings: { ...settings.p1Bindings, [k]: code } });
                  }} className="border border-white/20 px-2 py-1 text-left text-xs">
                    {k}: <strong>{settings.p1Bindings[k]}</strong>
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function FighterPreview({ fighterId, palette }: { fighterId: GrandClashFighterId; palette: number }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    let raf = 0;
    let t = 0;
    const loop = () => {
      t++;
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      const w = canvas.clientWidth * dpr;
      const h = canvas.clientHeight * dpr;
      if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; }
      ctx.clearRect(0, 0, w, h);
      const def = getFighterDef(fighterId);
      drawArticulatedFighter(ctx, {
        slot: 0, playerId: "preview", username: "Preview", title: def.epithet, fighterId, paletteIndex: palette,
        team: 0, isBot: false, botDifficulty: "normal", connected: true,
        x: w / 2, y: h - 12 * dpr, vx: 0, vy: 0, facing: 1, grounded: true, platformId: null,
        jumpsRemaining: 2, airDodgeUsed: false, recoveryUsed: false, fastFalling: false,
        ledgeId: null, ledgeTicks: 0, vineId: null, vineAngle: 0, vineAngularVel: 0,
        damage: 0, stocks: 3, eliminated: false, shieldHp: 100, shielding: false, shieldTiltX: 0, shieldTiltY: 0,
        parryWindowTicks: 0, willpower: 0, ultimateReadyAnnounced: false,
        anim: "idle", stateTicks: t, activeMove: null, moveFrame: 0, moveHitTargets: [], hitstopTicks: 0,
        hitstunTicks: 0, invulnTicks: 0, respawnTicks: 0, grabTargetSlot: null, grabbedBySlot: null,
        grabEscapeProgress: 0, dropThroughTicks: 0, prevButtons: 0, bufferedAction: null, staleQueue: [],
        comboCounter: 0, comboTimer: 0, lastHitBySlot: null, inactivityTicks: 0, heldItem: null,
        bubbleShieldHits: 0, seastoneTicks: 0, colaBoostTicks: 0, denDenRevealTicks: 0, impactDialStored: 0,
        uniqueCooldownTicks: 0, rubberBalloonTicks: 0, zoroStance: "three-sword", usoppAmmo: "explosive",
        sanjiMomentum: 0, sanjiMomentumTicks: 0, sanjiLastMoves: [], chopperForm: "brain", chopperFormTicks: 0,
        frankyCola: 100, brookSoulAnchor: null, jinbeFlow: 0, jinbePassiveTicks: 0,
        stats: { kos: 0, falls: 0, selfDestructs: 0, damageDealt: 0, damageTaken: 0, longestCombo: 0, recoveries: 0, perfectBlocks: 0, ultimatesLanded: 0, stageInteractions: 0, uniqueUses: 0 },
      }, { previewScale: 1.6 * dpr });
      raf = requestAnimationFrame(loop);
    };
    loop();
    return () => cancelAnimationFrame(raf);
  }, [fighterId, palette]);
  return <canvas ref={ref} className="mt-3 h-44 w-full border border-white/10 bg-black/40" aria-label="Fighter preview" />;
}
