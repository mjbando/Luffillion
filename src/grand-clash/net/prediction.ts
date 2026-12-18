import { cloneMatchState, stepMatchTick } from "../engine/simulation";
import type { MatchState, PlayerInputFrame } from "../types";

type TickInputs = Record<number, PlayerInputFrame | undefined>;
interface RecordedFrame { tick: number; inputs: TickInputs }

function copyInputs(inputs: TickInputs): TickInputs {
  const copy: TickInputs = {};
  for (const [slot, input] of Object.entries(inputs)) {
    if (input) copy[Number(slot)] = { ...input };
  }
  return copy;
}

/**
 * Single-client prediction primitive, independent of transport and rendering.
 * Remote inputs supplied to predict() are guesses. Reconciliation replaces the
 * entire world with the authoritative snapshot and replays those guesses plus
 * local inputs. Callers must separately deduplicate effects/audio during replay.
 */
export class MatchPredictor {
  private state: MatchState;
  private frames: RecordedFrame[] = [];
  private latestAuthoritativeTick: number;

  constructor(initial: MatchState, private readonly historyLimit = 180) {
    if (!Number.isInteger(historyLimit) || historyLimit < 1 || historyLimit > 600) throw new Error("Invalid prediction history limit");
    this.state = cloneMatchState(initial);
    this.latestAuthoritativeTick = initial.tick;
  }

  /** Predict one 60 Hz tick, recording all inputs used for deterministic replay. */
  predict(inputs: TickInputs): MatchState {
    const copied = copyInputs(inputs);
    this.frames.push({ tick: this.state.tick, inputs: copied });
    if (this.frames.length > this.historyLimit) this.frames.shift();
    stepMatchTick(this.state, copied);
    return cloneMatchState(this.state);
  }

  /**
   * Snapshots represent state AFTER snapshot.tick ticks. Stale snapshots are
   * ignored. If a contiguous history is unavailable, snap rather than replaying
   * an invented sequence. Never accept a snapshot from another match.
   */
  reconcile(snapshot: MatchState): { accepted: boolean; replayedTicks: number; historyMissing: boolean } {
    if (snapshot.matchId !== this.state.matchId || !Number.isSafeInteger(snapshot.tick) || snapshot.tick <= this.latestAuthoritativeTick) {
      return { accepted: false, replayedTicks: 0, historyMissing: false };
    }
    const predictedTick = this.state.tick;
    const pending = this.frames.filter((frame) => frame.tick >= snapshot.tick && frame.tick < predictedTick);
    const historyMissing = snapshot.tick < predictedTick &&
      (pending.length !== predictedTick - snapshot.tick || pending.some((frame, i) => frame.tick !== snapshot.tick + i));
    this.state = cloneMatchState(snapshot);
    this.latestAuthoritativeTick = snapshot.tick;
    this.frames = historyMissing ? [] : pending;
    if (!historyMissing) for (const frame of pending) stepMatchTick(this.state, frame.inputs);
    return { accepted: true, replayedTicks: historyMissing ? 0 : pending.length, historyMissing };
  }

  /** Return an owned copy so callers cannot corrupt the replay history. */
  getState(): MatchState { return cloneMatchState(this.state); }
}
