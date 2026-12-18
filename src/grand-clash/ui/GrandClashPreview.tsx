"use client";

import { useEffect, useRef, useState } from "react";
import { FIGHTER_LIST, getFighterDef } from "../data/fighters";
import { STAGE_LIST } from "../data/stages";
import { computeAiInput } from "../engine/ai";
import { createInitialCamera, stepCamera } from "../engine/camera";
import { DEFAULT_SETTINGS, GrandClashInputManager } from "../engine/input";
import { createMatchState, stepMatchTick } from "../engine/simulation";
import { GrandClashMatchRenderer } from "../render/match-renderer";
import { INPUT_BITS, type AiDifficulty, type GrandClashFighterId, type GrandClashStageId } from "../types";

type Setup = { fighter: GrandClashFighterId; opponent: GrandClashFighterId; stage: GrandClashStageId; difficulty: AiDifficulty; training: boolean };
type Hud = { players: { name: string; damage: number; stocks: number; willpower: number }[]; seconds: number; phase: string; winner: string };
const initialSetup: Setup = { fighter: "luffy", opponent: "zoro", stage: "marineford", difficulty: "normal", training: false };
const touchButtons = [
  { label: "◀", bit: INPUT_BITS.LEFT }, { label: "▶", bit: INPUT_BITS.RIGHT },
  { label: "▲", bit: INPUT_BITS.UP }, { label: "▼", bit: INPUT_BITS.DOWN },
  { label: "Jump", bit: INPUT_BITS.JUMP }, { label: "Light", bit: INPUT_BITS.LIGHT },
  { label: "Heavy", bit: INPUT_BITS.HEAVY }, { label: "Special", bit: INPUT_BITS.SPECIAL },
  { label: "Unique", bit: INPUT_BITS.UNIQUE }, { label: "Block", bit: INPUT_BITS.BLOCK },
  { label: "Dodge", bit: INPUT_BITS.DODGE }, { label: "Grab", bit: INPUT_BITS.GRAB },
  { label: "Ultimate", bit: INPUT_BITS.ULTIMATE },
];

export default function GrandClashPreview() {
  const [setup, setSetup] = useState<Setup>(initialSetup);
  const [active, setActive] = useState<Setup>(initialSetup);
  const [run, setRun] = useState(0);
  const [hud, setHud] = useState<Hud | null>(null);
  const [reducedMotion, setReducedMotion] = useState(false);
  const [reducedFlashing, setReducedFlashing] = useState(true);
  const [hitboxes, setHitboxes] = useState(false);
  const canvas = useRef<HTMLCanvasElement>(null);
  const input = useRef<GrandClashInputManager | null>(null);
  const options = useRef({ reducedMotion: false, reducedFlashing: true, hitboxes: false });

  useEffect(() => { options.current = { reducedMotion, reducedFlashing, hitboxes }; }, [reducedMotion, reducedFlashing, hitboxes]);

  useEffect(() => {
    const el = canvas.current;
    const ctx = el?.getContext("2d");
    if (!el || !ctx) return;
    const manager = new GrandClashInputManager(() => DEFAULT_SETTINGS);
    input.current = manager;
    manager.attach();
    const state = createMatchState({
      matchId: "local-preview", seed: 12345, stageId: active.stage, skipIntro: true,
      rules: { mode: active.training ? "training" : "local-play", stocks: 3, durationSeconds: 300,
        competitiveStage: false, hazardsEnabled: true, itemsEnabled: false, itemSpawnRate: "medium",
        ultimatesEnabled: true, teamsEnabled: false, damageMultiplier: 1, knockbackMultiplier: 1,
        infiniteWillpower: active.training },
      participants: [
        { playerId: "you", username: "You", fighterId: active.fighter },
        { playerId: "cpu", username: "CPU", fighterId: active.opponent, isBot: true, botDifficulty: active.difficulty },
      ],
    });
    const renderer = new GrandClashMatchRenderer();
    const camera = createInitialCamera();
    let last = 0, accumulator = 0, raf = 0, lastHudTick = -1;
    function frame(now: number) {
      if (!el || !ctx) return;
      const ratio = Math.min(window.devicePixelRatio || 1, 2);
      const width = Math.max(1, Math.round(el.clientWidth * ratio));
      const height = Math.max(1, Math.round(el.clientHeight * ratio));
      if (el.width !== width || el.height !== height) { el.width = width; el.height = height; }
      if (!last) last = now;
      accumulator += Math.min(100, now - last);
      last = now;
      while (accumulator >= 1000 / 60) {
        accumulator -= 1000 / 60;
        const cpu = state.fighters[1];
        stepMatchTick(state, { 0: manager.samplePlayerInput(0), 1: cpu ? computeAiInput(state, cpu, active.difficulty) : undefined });
        stepCamera(camera, state, options.current.reducedMotion);
      }
      renderer.render(ctx, width, height, state, camera, { localSlot: 0, showHitboxes: options.current.hitboxes,
        reducedMotion: options.current.reducedMotion, reducedFlashing: options.current.reducedFlashing });
      if (state.tick - lastHudTick >= 6 || lastHudTick < 0) {
        lastHudTick = state.tick;
        setHud({ players: state.fighters.map((f) => ({ name: getFighterDef(f.fighterId).shortName, damage: Math.round(f.damage), stocks: f.stocks, willpower: Math.round(f.willpower) })),
          seconds: Math.ceil(state.remainingTicks / 60), phase: state.phase,
          winner: state.winnerSlots.map((slot) => slot === 0 ? "You" : "CPU").join(" & ") });
      }
      raf = requestAnimationFrame(frame);
    }
    raf = requestAnimationFrame(frame);
    return () => { cancelAnimationFrame(raf); manager.detach(); if (input.current === manager) input.current = null; };
  }, [active, run]);

  const setTouch = (bit: number, pressed: boolean) => {
    const manager = input.current;
    if (!manager) return;
    manager.touch.buttons = pressed ? manager.touch.buttons | bit : manager.touch.buttons & ~bit;
    const buttons = manager.touch.buttons;
    manager.touch.aimX = (buttons & INPUT_BITS.RIGHT ? 100 : 0) - (buttons & INPUT_BITS.LEFT ? 100 : 0);
    manager.touch.aimY = (buttons & INPUT_BITS.DOWN ? 100 : 0) - (buttons & INPUT_BITS.UP ? 100 : 0);
  };

  return <main className="gcp">
    <header className="gcp-header"><div><span className="gcp-kicker">LUFFILLION · DEVELOPMENT BUILD</span><h1>GRAND <em>CLASH</em></h1></div><span className="gcp-badge">LOCAL PREVIEW · WORK IN PROGRESS</span></header>
    <p className="gcp-disclaimer">Early gameplay and art prototype. CPU opponent only; no online play, ranking, or saved progression. Visuals and mechanics are unfinished.</p>
    <section className="gcp-layout">
      <div className="gcp-game">
        <div className="gcp-arena"><canvas ref={canvas} aria-label="Grand Clash local gameplay preview" />
          <div className="gcp-hud" aria-live="off">
            {hud?.players.map((p, i) => <div className={`gcp-player gcp-p${i}`} key={i}><span>{i === 0 ? "YOU" : "CPU"} · {p.name}</span><strong>{p.damage}<small>%</small></strong><div>STOCKS {"●".repeat(Math.max(0, p.stocks))} <span className="gcp-will">WILL {p.willpower}%</span></div></div>)}
            {!active.training && hud && <div className="gcp-clock">{Math.floor(hud.seconds / 60)}:{String(hud.seconds % 60).padStart(2, "0")}</div>}
          </div>
          {hud?.phase === "finished" && <div className="gcp-result"><strong>{hud.winner || "No one"} wins</strong><span>Choose your setup and restart to play again.</span></div>}
        </div>
        <div className="gcp-controls"><strong>KEYBOARD CONTROLS</strong><span><kbd>W A S D</kbd> Move / aim</span><span><kbd>Space</kbd> Jump</span><span><kbd>J</kbd> Light</span><span><kbd>K</kbd> Heavy</span><span><kbd>L</kbd> Special</span><span><kbd>U</kbd> Unique</span><span><kbd>I</kbd> Block</span><span><kbd>Shift</kbd> Dodge</span><span><kbd>O</kbd> Grab</span><span><kbd>P</kbd> Ultimate</span><span><kbd>E</kbd> Interact</span></div>
        <div className="gcp-touch" aria-label="Touch controls">{touchButtons.map((b) => <button key={b.bit} type="button" onPointerDown={(e) => { e.preventDefault(); e.currentTarget.setPointerCapture(e.pointerId); setTouch(b.bit, true); }} onPointerUp={() => setTouch(b.bit, false)} onPointerCancel={() => setTouch(b.bit, false)} onLostPointerCapture={() => setTouch(b.bit, false)}>{b.label}</button>)}</div>
      </div>
      <aside className="gcp-panel"><div className="gcp-panel-head"><span>01 / SETUP</span><h2>YOUR CLASH</h2><p>Changes apply when you restart.</p></div>
        <label>Your fighter<select value={setup.fighter} onChange={(e) => setSetup({ ...setup, fighter: e.target.value as GrandClashFighterId })}>{FIGHTER_LIST.map((f) => <option value={f.id} key={f.id}>{f.name}</option>)}</select></label>
        <label>CPU opponent<select value={setup.opponent} onChange={(e) => setSetup({ ...setup, opponent: e.target.value as GrandClashFighterId })}>{FIGHTER_LIST.map((f) => <option value={f.id} key={f.id}>{f.name}</option>)}</select></label>
        <label>Battlefield<select value={setup.stage} onChange={(e) => setSetup({ ...setup, stage: e.target.value as GrandClashStageId })}>{STAGE_LIST.map((s) => <option value={s.id} key={s.id}>{s.name}</option>)}</select></label>
        <label>CPU difficulty<select value={setup.difficulty} onChange={(e) => setSetup({ ...setup, difficulty: e.target.value as AiDifficulty })}><option value="beginner">Beginner</option><option value="easy">Easy</option><option value="normal">Normal</option><option value="hard">Hard</option><option value="expert">Pirate King</option></select></label>
        <label className="gcp-check"><input type="checkbox" checked={setup.training} onChange={(e) => setSetup({ ...setup, training: e.target.checked })} /> Training · infinite Willpower</label>
        <button className="gcp-start" type="button" onClick={() => { setActive({ ...setup }); setRun((n) => n + 1); }}>RESTART CLASH <span>↗</span></button>
        <div className="gcp-divider" /><span className="gcp-kicker">PREVIEW OPTIONS</span>
        <label className="gcp-check"><input type="checkbox" checked={hitboxes} onChange={(e) => setHitboxes(e.target.checked)} /> Show hitboxes</label>
        <label className="gcp-check"><input type="checkbox" checked={reducedMotion} onChange={(e) => setReducedMotion(e.target.checked)} /> Reduced motion</label>
        <label className="gcp-check"><input type="checkbox" checked={reducedFlashing} onChange={(e) => setReducedFlashing(e.target.checked)} /> Reduced flashing</label>
        <p className="gcp-note">This preview is silent and runs entirely on your device. Ultimate uses Willpower; enable training to try it sooner.</p>
      </aside>
    </section>
  </main>;
}
