import React, { useRef, useState, type FormEvent } from "react";
import { createRoot } from "react-dom/client";
import PixelWorld, { type RunSignal, type WorldStatus } from "@/components/PixelWorld";
import SagaArrivalBanner from "@/components/SagaArrivalBanner";
import { JOURNEY_MAX, LAUGH_TALE_AT, SAGAS, SAGA_LENGTH } from "@/data/arcs";
import { CHARACTERS_QUESTION } from "@/data/bank/characters";
import { TIER_CONFIG } from "@/data/tiers";
import { playPull, playSaga, playWrong } from "@/lib/sound";
import { matchPracticeAnswer } from "./preview-match";
import pixelFont from "@fontsource/pixelify-sans/files/pixelify-sans-latin-700-normal.woff2";

// Use the same bundled display face as the live banner, even in the static preview.
const previewFont = new FontFace("Pixelify Sans", `url(${pixelFont})`, { weight: "700" });
void previewFont.load().then(font => document.fonts.add(font)).catch(() => {});

// Local-only practice. The canvas, tier points, run, sound and arrival banner
// are shared with the game; the sample matcher uses listed character aliases.
// No account or API is involved.
function App() {
  const [saga, setSaga] = useState(0);
  const [worldKey, setWorldKey] = useState(0);
  const [start, setStart] = useState(0);
  const [position, setPosition] = useState(0);
  const [signal, setSignal] = useState<RunSignal | null>(null);
  const [world, setWorld] = useState<WorldStatus | null>(null);
  const [banner, setBanner] = useState<{ id: number; saga: number } | null>(null);
  const [hidden, setHidden] = useState(false);
  const [mode, setMode] = useState<"explore" | "practice">("explore");
  const [phase, setPhase] = useState<"ready" | "running" | "arrived">("ready");
  const [guess, setGuess] = useState("");
  const [result, setResult] = useState("");
  const [error, setError] = useState("");
  const lastSaga = useRef<number | null>(null);
  const serial = useRef(0);

  function resetWorld(next: number) {
    lastSaga.current = null;
    setStart(next);
    setPosition(next);
    setSignal(null);
    setWorld(null);
    setBanner(null);
    setWorldKey(key => key + 1);
  }
  function jump(k: number) {
    setMode("explore");
    setSaga(k);
    resetWorld(Math.min(JOURNEY_MAX, SAGAS[k].at + SAGA_LENGTH * 0.3));
  }
  function startPractice() {
    setMode("practice");
    setHidden(false);
    setSaga(10);
    setPhase("ready");
    setGuess("");
    setError("");
    setResult("");
    // Any valid answer, including Common, takes this practice run over 500.
    resetWorld(LAUGH_TALE_AT - 6);
  }
  function onWorld(status: WorldStatus) {
    setWorld(status);
    if (lastSaga.current !== null && status.saga !== lastSaga.current && status.saga > 0) {
      playSaga();
      setBanner({ id: ++serial.current, saga: status.saga });
    }
    lastSaga.current = status.saga;
    if (mode === "practice" && status.saga === 11 && !status.running) setPhase("arrived");
  }
  function run() {
    const next = Math.min(JOURNEY_MAX, position + 35);
    setPosition(next);
    setSignal({ id: ++serial.current, to: next, ms: 4200, tier: null });
  }
  function answer(event: FormEvent) {
    event.preventDefault();
    if (phase !== "ready" || !world || world.running) return;
    const match = matchPracticeAnswer(guess);
    if (!match) {
      setError("That answer wasn't recognized. Try another character.");
      playWrong();
      return;
    }
    const config = TIER_CONFIG[match.tier];
    const next = Math.min(JOURNEY_MAX, position + match.points);
    setError("");
    setResult(`${match.name} · ${config.label} · +${match.points} points`);
    setPosition(next);
    setPhase("running");
    playPull(match.tier);
    setSignal({ id: ++serial.current, to: next, ms: config.runMs, tier: match.tier, final: true });
  }

  return <>
    <PixelWorld key={worldKey} initialPos={start} signal={signal} onStatus={onWorld} />
    {banner && <SagaArrivalBanner key={banner.id} saga={banner.saga} />}
    <div className="toolbar">
      <header>
        <div><span className="eyebrow">DAILY VOYAGE · LOCAL PREVIEW</span><h1>{mode === "practice" ? "Play the final arrival" : "Explore the sagas"}</h1></div>
        <button className="hide" onClick={() => setHidden(value => !value)}>{hidden ? "Show controls" : "Hide controls"}</button>
      </header>
      {!hidden && (mode === "explore" ? <>
        <p>Explore the scenery, or play a practice answer to reach Laugh Tale. This preview never affects your account or daily progress.</p>
        <button className="go feature" onClick={startPractice}>Play final arrival →</button>
        <div className="controls">
          <label>Saga<select value={saga} onChange={event => jump(Number(event.target.value))}>
            {SAGAS.map((entry, k) => <option key={entry.name} value={k}>{String(k + 1).padStart(2, "0")} · {entry.name}</option>)}
          </select></label>
          <button className="go" onClick={run} disabled={!!world?.running || position >= JOURNEY_MAX}>{world?.running ? "Running…" : "Run forward →"}</button>
          <button className="reset" onClick={() => jump(saga)}>Reset scene</button>
        </div>
        <small>Now exploring: <b>{world?.arc || SAGAS[saga].name}</b></small>
      </> : phase === "ready" ? <>
        <p className="practice-note">Practice only · Starts at 494 points · No timer or saved progress</p>
        <div className="question-title">Final practice question</div>
        <p className="question">{CHARACTERS_QUESTION.prompt}</p>
        <form onSubmit={answer}>
          <label htmlFor="guess">Your answer</label>
          <div className="answer-row">
            <input id="guess" value={guess} onChange={event => { setGuess(event.target.value); setError(""); }} placeholder="Try Luffy" autoComplete="off" maxLength={256} />
            <button className="go" type="submit" disabled={!guess.trim() || !world || !!world.running}>Set sail →</button>
          </div>
        </form>
        {error && <p className="error" role="alert">{error}</p>}
        <button className="back" onClick={() => jump(0)}>← Back to scenery</button>
      </> : <>
        <p className="result" role="status">{result}</p>
        <p>{phase === "running" ? "Answer accepted. Watch your voyage reach the final island!" : "You reached Laugh Tale! The practice run didn't change your real progress."}</p>
        <div className="controls">
          <button className="go" onClick={startPractice} disabled={phase === "running"}>Play again</button>
          <button onClick={() => jump(0)}>Back to scenery</button>
        </div>
      </>)}
    </div>
  </>;
}

createRoot(document.getElementById("root")!).render(<App />);
