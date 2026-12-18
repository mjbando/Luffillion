// DRAFT ONLY: not secure or complete; do not expose. See docs/grand-clash-development.md.
import type { MatchState, PlayerInputFrame } from "../types";

/**
 * Client-side netcode: WebSocket with SSE+POST fallback, input prediction,
 * snapshot interpolation, and rollback reconciliation.
 */

export interface NetMessage {
  t: string;
  [key: string]: unknown;
}

export class GrandClashClientNet {
  private ws: WebSocket | null = null;
  private sse: EventSource | null = null;
  private roomId: string | null = null;
  private playerId: string;
  private onMessage: (msg: NetMessage) => void;
  private onStatus: (status: "connecting" | "connected" | "fallback" | "disconnected") => void;
  private inputSeq = 0;
  private lastSentTick = -1;
  private pendingInputs = new Map<number, PlayerInputFrame>();
  private snapshotBuffer: { tick: number; state: MatchState; receivedAt: number }[] = [];
  private interpolatedState: MatchState | null = null;
  private transport: "ws" | "sse" = "ws";

  constructor(playerId: string, onMessage: (msg: NetMessage) => void, onStatus: (s: "connecting" | "connected" | "fallback" | "disconnected") => void) {
    this.playerId = playerId;
    this.onMessage = onMessage;
    this.onStatus = onStatus;
  }

  connect(roomId: string): void {
    this.roomId = roomId;
    this.onStatus("connecting");
    const proto = window.location.protocol === "https:" ? "wss:" : "ws:";
    const url = `${proto}//${window.location.host}/ws/grand-clash?room=${encodeURIComponent(roomId)}&player=${encodeURIComponent(this.playerId)}`;
    try {
      this.ws = new WebSocket(url);
      this.ws.onopen = () => { this.transport = "ws"; this.onStatus("connected"); };
      this.ws.onmessage = (ev) => {
        try { this.onMessage(JSON.parse(String(ev.data)) as NetMessage); } catch { /* ignore */ }
      };
      this.ws.onerror = () => { this.fallbackToSse(); };
      this.ws.onclose = () => { if (this.transport === "ws") this.fallbackToSse(); };
    } catch {
      this.fallbackToSse();
    }
  }

  private fallbackToSse(): void {
    if (!this.roomId) return;
    try { this.ws?.close(); } catch { /* ignore */ }
    this.ws = null;
    this.transport = "sse";
    this.onStatus("fallback");
    this.sse = new EventSource(`/api/grand-clash/stream?room=${encodeURIComponent(this.roomId)}&player=${encodeURIComponent(this.playerId)}`);
    this.sse.onmessage = (ev) => {
      try { this.onMessage(JSON.parse(ev.data) as NetMessage); } catch { /* ignore */ }
    };
    this.sse.onerror = () => this.onStatus("disconnected");
  }

  sendInput(tick: number, input: PlayerInputFrame): void {
    if (tick === this.lastSentTick) return;
    this.lastSentTick = tick;
    this.inputSeq++;
    const frame: PlayerInputFrame = { ...input, seq: tick };
    this.pendingInputs.set(tick, frame);
    if (this.pendingInputs.size > 240) {
      const oldest = Math.min(...this.pendingInputs.keys());
      this.pendingInputs.delete(oldest);
    }
    if (this.transport === "ws" && this.ws && this.ws.readyState === WebSocket.OPEN) {
      this.ws.send(JSON.stringify({ t: "input", roomId: this.roomId, tick, input: frame }));
    } else if (this.roomId) {
      void fetch("/api/grand-clash/input", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ roomId: this.roomId, playerId: this.playerId, tick, input: frame }),
        keepalive: true,
      }).catch(() => {});
    }
  }

  sendControl(msg: Record<string, unknown>): void {
    if (this.transport === "ws" && this.ws && this.ws.readyState === WebSocket.OPEN) {
      this.ws.send(JSON.stringify(msg));
    } else if (this.roomId) {
      void fetch("/api/grand-clash/lobby", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...msg, roomId: this.roomId, playerId: this.playerId }),
      }).catch(() => {});
    }
  }

  ingestSnapshot(state: MatchState): void {
    this.snapshotBuffer.push({ tick: state.tick, state, receivedAt: performance.now() });
    if (this.snapshotBuffer.length > 12) this.snapshotBuffer.shift();
  }

  /** Interpolated render state: blend two nearest snapshots around (now - 100ms). */
  getRenderState(): MatchState | null {
    if (this.snapshotBuffer.length === 0) return this.interpolatedState;
    const targetTime = performance.now() - 100;
    let prev = this.snapshotBuffer[0];
    let next = this.snapshotBuffer[this.snapshotBuffer.length - 1];
    for (let i = 0; i < this.snapshotBuffer.length - 1; i++) {
      if (this.snapshotBuffer[i].receivedAt <= targetTime && this.snapshotBuffer[i + 1].receivedAt >= targetTime) {
        prev = this.snapshotBuffer[i];
        next = this.snapshotBuffer[i + 1];
        break;
      }
    }
    if (prev === next) {
      this.interpolatedState = prev.state;
      return prev.state;
    }
    const span = Math.max(1, next.receivedAt - prev.receivedAt);
    const alpha = Math.max(0, Math.min(1, (targetTime - prev.receivedAt) / span));
    const out = structuredClone(prev.state);
    for (let i = 0; i < out.fighters.length; i++) {
      const a = prev.state.fighters[i];
      const b = next.state.fighters[i];
      if (!a || !b) continue;
      out.fighters[i].x = a.x + (b.x - a.x) * alpha;
      out.fighters[i].y = a.y + (b.y - a.y) * alpha;
      out.fighters[i].vx = a.vx + (b.vx - a.vx) * alpha;
      out.fighters[i].vy = a.vy + (b.vy - a.vy) * alpha;
    }
    this.interpolatedState = out;
    return out;
  }

  disconnect(): void {
    try { this.ws?.close(); } catch { /* ignore */ }
    try { this.sse?.close(); } catch { /* ignore */ }
    this.ws = null;
    this.sse = null;
    this.onStatus("disconnected");
  }
}
