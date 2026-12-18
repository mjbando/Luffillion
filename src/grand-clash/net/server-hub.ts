// DRAFT ONLY: not secure or complete; do not expose. See docs/grand-clash-development.md.
import { computeAiInput } from "../engine/ai";
import { cloneMatchState, createMatchState, stepMatchTick } from "../engine/simulation";
import type {
  AiDifficulty,
  GameModeId,
  GrandClashFighterId,
  GrandClashStageId,
  MatchRules,
  MatchState,
  PlayerInputFrame,
} from "../types";

export type QueueKind = "quick-play" | "ranked-clash" | "free-for-all";

export interface HubPlayer {
  playerId: string;
  username: string;
  fighterId: GrandClashFighterId;
  paletteIndex: number;
  isBot: boolean;
  botDifficulty: AiDifficulty;
  rating: number;
  connected: boolean;
  lastSeenAt: number;
  send: (msg: string) => void;
  disconnect: () => void;
}

export interface RoomConfig {
  mode: GameModeId;
  rules: MatchRules;
  maxPlayers: number;
  stageId: GrandClashStageId | "vote";
  hostPlayerId: string;
  code: string;
}

export interface MatchRoom {
  id: string;
  code: string;
  config: RoomConfig;
  players: HubPlayer[];
  state: MatchState | null;
  tick: number;
  inputs: Map<number, Map<number, PlayerInputFrame>>;
  lastSnapshotTick: number;
  startedAt: number;
  finished: boolean;
  finishReason: string | null;
  winnerSlots: number[];
  votes: Map<string, GrandClashStageId>;
  timer: ReturnType<typeof setInterval> | null;
}

const CODE_ALPHABET = "ABCDEFGHJKMNPQRSTUVWXYZ23456789";
function genCode(): string {
  let s = "";
  for (let i = 0; i < 6; i++) s += CODE_ALPHABET[Math.floor(Math.random() * CODE_ALPHABET.length)];
  return s;
}
function genId(prefix: string): string {
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
}

const DEFAULT_RULES: MatchRules = {
  mode: "quick-play",
  stocks: 3,
  durationSeconds: 300,
  competitiveStage: false,
  hazardsEnabled: true,
  itemsEnabled: true,
  itemSpawnRate: "medium",
  ultimatesEnabled: true,
  teamsEnabled: false,
  damageMultiplier: 1.0,
  knockbackMultiplier: 1.0,
};

export class GrandClashServerHub {
  private rooms = new Map<string, MatchRoom>();
  private byCode = new Map<string, MatchRoom>();
  private queues = new Map<QueueKind, HubPlayer[]>();
  private playerRoom = new Map<string, MatchRoom>();
  private sseSubscribers = new Map<string, Set<(msg: string) => void>>();

  // ---------- SSE fallback transport ----------
  subscribeSse(roomId: string, send: (msg: string) => void): void {
    if (!this.sseSubscribers.has(roomId)) this.sseSubscribers.set(roomId, new Set());
    this.sseSubscribers.get(roomId)!.add(send);
  }
  unsubscribeSse(roomId: string, send: (msg: string) => void): void {
    this.sseSubscribers.get(roomId)?.delete(send);
  }
  private broadcast(room: MatchRoom, msg: string): void {
    for (const p of room.players) {
      if (p.connected) {
        try { p.send(msg); } catch { /* ignore */ }
      }
    }
    const sse = this.sseSubscribers.get(room.id);
    if (sse) for (const s of sse) { try { s(msg); } catch { /* ignore */ } }
  }

  // ---------- Queue / Matchmaking ----------
  enqueue(kind: QueueKind, player: HubPlayer): { room: MatchRoom | null; queued: boolean } {
    const q = this.queues.get(kind) ?? [];
    q.push(player);
    this.queues.set(kind, q);

    const needed = kind === "free-for-all" ? 4 : 2;
    if (q.length >= needed) {
      const group = q.splice(0, needed);
      const room = this.createRoom({
        mode: kind === "ranked-clash" ? "ranked-clash" : kind === "free-for-all" ? "free-for-all" : "quick-play",
        rules: {
          ...DEFAULT_RULES,
          mode: kind === "ranked-clash" ? "ranked-clash" : kind === "free-for-all" ? "free-for-all" : "quick-play",
          competitiveStage: kind === "ranked-clash",
          itemsEnabled: kind !== "ranked-clash",
          hazardsEnabled: kind !== "ranked-clash",
        },
        maxPlayers: needed,
        stageId: "vote",
        hostPlayerId: group[0].playerId,
        code: genCode(),
      }, group);
      return { room, queued: false };
    }
    return { room: null, queued: true };
  }

  dequeue(kind: QueueKind, playerId: string): void {
    const q = this.queues.get(kind);
    if (q) this.queues.set(kind, q.filter((p) => p.playerId !== playerId));
  }

  // ---------- Rooms ----------
  createRoom(config: RoomConfig, players: HubPlayer[]): MatchRoom {
    const room: MatchRoom = {
      id: genId("room"),
      code: config.code,
      config,
      players: [...players],
      state: null,
      tick: 0,
      inputs: new Map(),
      lastSnapshotTick: 0,
      startedAt: 0,
      finished: false,
      finishReason: null,
      winnerSlots: [],
      votes: new Map(),
      timer: null,
    };
    this.rooms.set(room.id, room);
    this.byCode.set(room.code, room);
    for (const p of players) this.playerRoom.set(p.playerId, room);
    return room;
  }

  createCustomRoom(host: HubPlayer, rules: Partial<MatchRules>, maxPlayers: number): MatchRoom {
    const config: RoomConfig = {
      mode: "custom-lobby",
      rules: { ...DEFAULT_RULES, ...rules, mode: "custom-lobby" },
      maxPlayers,
      stageId: "vote",
      hostPlayerId: host.playerId,
      code: genCode(),
    };
    return this.createRoom(config, [host]);
  }

  joinByCode(code: string, player: HubPlayer): MatchRoom | null {
    const room = this.byCode.get(code.toUpperCase());
    if (!room) return null;
    if (room.players.length >= room.config.maxPlayers) return null;
    room.players.push(player);
    this.playerRoom.set(player.playerId, room);
    this.broadcast(room, JSON.stringify({ t: "lobby", room: this.roomSummary(room) }));
    return room;
  }

  roomSummary(room: MatchRoom) {
    return {
      id: room.id,
      code: room.code,
      mode: room.config.mode,
      maxPlayers: room.config.maxPlayers,
      rules: room.config.rules,
      players: room.players.map((p) => ({
        playerId: p.playerId,
        username: p.username,
        fighterId: p.fighterId,
        paletteIndex: p.paletteIndex,
        isBot: p.isBot,
        connected: p.connected,
      })),
      started: room.state !== null,
      finished: room.finished,
    };
  }

  getRoom(roomId: string): MatchRoom | undefined {
    return this.rooms.get(roomId);
  }
  getRoomForPlayer(playerId: string): MatchRoom | undefined {
    return this.playerRoom.get(playerId);
  }

  removePlayer(playerId: string): void {
    const room = this.playerRoom.get(playerId);
    if (room) {
      room.players = room.players.filter((p) => p.playerId !== playerId);
      this.playerRoom.delete(playerId);
      if (room.players.length === 0) {
        if (room.timer) clearInterval(room.timer);
        this.rooms.delete(room.id);
        this.byCode.delete(room.code);
      } else {
        this.broadcast(room, JSON.stringify({ t: "lobby", room: this.roomSummary(room) }));
      }
    }
    for (const kind of this.queues.keys()) this.dequeue(kind, playerId);
  }

  // ---------- Match lifecycle ----------
  startMatch(room: MatchRoom, stageId?: GrandClashStageId): void {
    if (room.state) return;
    const stages: GrandClashStageId[] = ["marineford", "onigashima", "fishman-island", "thriller-bark", "zou"];
    const chosen = stageId ?? stages[Math.floor(Math.random() * stages.length)];
    const seed = Math.floor(Math.random() * 2 ** 31);

    const participants = room.players.map((p, idx) => ({
      playerId: p.playerId,
      username: p.username,
      fighterId: p.fighterId,
      paletteIndex: p.paletteIndex,
      isBot: p.isBot,
      botDifficulty: p.botDifficulty,
      team: room.config.rules.teamsEnabled ? (idx % 2) + 1 : 0,
    }));

    room.state = createMatchState({
      matchId: room.id,
      seed,
      stageId: chosen,
      rules: room.config.rules,
      participants,
      skipIntro: false,
    });
    room.startedAt = Date.now();
    room.tick = 0;

    this.broadcast(room, JSON.stringify({
      t: "match-start",
      roomId: room.id,
      stageId: chosen,
      seed,
      rules: room.config.rules,
      participants,
    }));

    room.timer = setInterval(() => this.stepRoom(room), 1000 / 60);
  }

  submitInput(roomId: string, playerId: string, tick: number, input: PlayerInputFrame): void {
    const room = this.rooms.get(roomId);
    if (!room || room.finished) return;
    const slot = room.players.findIndex((p) => p.playerId === playerId);
    if (slot < 0) return;
    if (!room.inputs.has(tick)) room.inputs.set(tick, new Map());
    room.inputs.get(tick)!.set(slot, { ...input, seq: tick });
  }

  private stepRoom(room: MatchRoom): void {
    const state = room.state;
    if (!state || room.finished) return;

    const tick = state.tick;
    const rawInputs: Record<number, PlayerInputFrame | undefined> = {};

    for (let slot = 0; slot < room.players.length; slot++) {
      const player = room.players[slot];
      const f = state.fighters[slot];
      if (!f) continue;
      if (player.isBot || !player.connected) {
        rawInputs[slot] = computeAiInput(state, f, player.botDifficulty);
      } else {
        // Input delay: use input submitted for this tick, else repeat last known (with 2-tick buffer tolerance)
        const bucket = room.inputs.get(tick) ?? room.inputs.get(tick - 1) ?? room.inputs.get(tick - 2);
        rawInputs[slot] = bucket?.get(slot) ?? { buttons: 0, aimX: 0, aimY: 0 };
      }
    }

    stepMatchTick(state, rawInputs);
    room.tick = state.tick;

    // Broadcast authoritative snapshot at 20Hz (every 3 ticks) + events immediately
    if (tick % 3 === 0 || state.events.length > 0) {
      const snap = cloneMatchState(state);
      // Strip heavy per-tick arrays to keep payload small; events carry VFX/audio cues
      const payload = JSON.stringify({
        t: "snapshot",
        roomId: room.id,
        tick: state.tick,
        state: snap,
      });
      this.broadcast(room, payload);
    }

    if (state.phase === "finished") {
      room.finished = true;
      room.finishReason = state.finishReason;
      room.winnerSlots = [...state.winnerSlots];
      if (room.timer) { clearInterval(room.timer); room.timer = null; }
      this.broadcast(room, JSON.stringify({
        t: "match-end",
        roomId: room.id,
        winnerSlots: state.winnerSlots,
        finishReason: state.finishReason,
        state: cloneMatchState(state),
      }));
    }
  }

  // ---------- Voting ----------
  submitVote(roomId: string, playerId: string, stageId: GrandClashStageId): void {
    const room = this.rooms.get(roomId);
    if (!room) return;
    room.votes.set(playerId, stageId);
    const humanCount = room.players.filter((p) => !p.isBot).length;
    if (room.votes.size >= Math.max(1, humanCount)) {
      const counts = new Map<GrandClashStageId, number>();
      for (const v of room.votes.values()) counts.set(v, (counts.get(v) ?? 0) + 1);
      let best: GrandClashStageId = "marineford";
      let bestN = -1;
      for (const [k, n] of counts) if (n > bestN) { bestN = n; best = k; }
      this.startMatch(room, best);
    }
  }

  addBot(roomId: string, difficulty: AiDifficulty = "normal"): void {
    const room = this.rooms.get(roomId);
    if (!room || room.players.length >= room.config.maxPlayers) return;
    const bot: HubPlayer = {
      playerId: genId("bot"),
      username: `CPU ${room.players.length + 1}`,
      fighterId: (["luffy", "zoro", "nami", "usopp", "sanji", "chopper", "robin", "franky", "brook", "jinbe"] as GrandClashFighterId[])[room.players.length % 10],
      paletteIndex: 0,
      isBot: true,
      botDifficulty: difficulty,
      rating: 1000,
      connected: true,
      lastSeenAt: Date.now(),
      send: () => {},
      disconnect: () => {},
    };
    room.players.push(bot);
    this.broadcast(room, JSON.stringify({ t: "lobby", room: this.roomSummary(room) }));
  }

  setFighter(roomId: string, playerId: string, fighterId: GrandClashFighterId, paletteIndex: number): void {
    const room = this.rooms.get(roomId);
    if (!room) return;
    const p = room.players.find((x) => x.playerId === playerId);
    if (p) { p.fighterId = fighterId; p.paletteIndex = paletteIndex; }
    this.broadcast(room, JSON.stringify({ t: "lobby", room: this.roomSummary(room) }));
  }
}

const g = globalThis as unknown as { __grandClashHub?: GrandClashServerHub };
export const grandClashHub: GrandClashServerHub = g.__grandClashHub ?? (g.__grandClashHub = new GrandClashServerHub());
