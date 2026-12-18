/** Monotonic fixed-step accumulator. Time values must be milliseconds. */
export class FixedTickClock {
  private previous: number;
  private accumulator = 0;
  private readonly tickMs: number;

  constructor(startMs: number, tickRate = 60, private readonly maxCatchUpTicks = 5) {
    if (!Number.isFinite(startMs) || !Number.isFinite(tickRate) || tickRate <= 0 || !Number.isInteger(maxCatchUpTicks) || maxCatchUpTicks < 1) {
      throw new Error("Invalid fixed-tick clock configuration");
    }
    this.previous = startMs;
    this.tickMs = 1000 / tickRate;
  }

  /** Returns the number of simulation ticks to run, bounded after long stalls. */
  advance(nowMs: number): number {
    if (!Number.isFinite(nowMs) || nowMs < this.previous) return 0;
    const delta = nowMs - this.previous;
    this.previous = nowMs;
    // Drop excess elapsed time rather than running an unbounded catch-up spiral.
    this.accumulator = Math.min(this.accumulator + delta, this.tickMs * this.maxCatchUpTicks);
    const ticks = Math.min(this.maxCatchUpTicks, Math.floor((this.accumulator + 1e-9) / this.tickMs));
    this.accumulator = Math.max(0, this.accumulator - ticks * this.tickMs);
    return ticks;
  }
}
