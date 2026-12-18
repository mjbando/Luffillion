// DRAFT ONLY: not secure or complete; do not expose. See docs/grand-clash-development.md.
import { randomInt, randomUUID } from "node:crypto";
import { FIGHTER_IDS, STAGE_IDS } from "../types";
import { getFighterDef } from "../data/fighters";
import { computeAiInput } from "../engine/ai";
import { FixedTickClock } from "../engine/fixed-tick-clock";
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
  for (let i = 0; i < 6; i++) s += CODE_ALPHABET[randomInt(CODE_ALPHABET.length)];
  return s;
}
function genId(prefix: string): string {
  return `${prefix}-${randomUUID()}`;
}

function validPlayer(player: HubPlayer): boolean {
  return Boolean(player && typeof player.playerId === "string" && player.playerId.length > 0 && player.playerId.length <= 128 &&
    typeof player.username === "string" && player.username.length > 0 && player.username.length <= 64 &&
    FIGHTER_IDS.includes(player.fighterId) && Number.isInteger(player.paletteIndex) && player.paletteIndex >= 0 &&
    player.paletteIndex < getFighterDef(player.fighterId).palettes.length &&
    ["beginner", "easy", "normal", "hard", "expert"].includes(player.botDifficulty) &&
    typeof player.isBot === "boolean" && typeof player.connected === "boolean" && Number.isFinite(player.rating) &&
    typeof player.send === "function" && typeof player.disconnect === "function");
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

  private newRoomCode(): string {
    let code: string;
    do { code = genCode(); } while (this.byCode.has(code));
    return code;
  }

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
    if (!(kind === "quick-play" || kind === "ranked-clash" || kind === "free-for-all") || !validPlayer(player) || player.isBot || this.playerRoom.has(player.playerId)) {
      return { room: null, queued: false };
    }
    for (const queue of this.queues.keys()) this.dequeue(queue, player.playerId);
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
        code: this.newRoomCode(),
      }, group);
      this.broadcast(room, JSON.stringify({ t: "match-found", room: this.roomSummary(room) }));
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
    if (this.byCode.has(config.code)) throw new Error("Room code already in use");
    if (!Number.isInteger(config.maxPlayers) || config.maxPlayers < 2 || config.maxPlayers > 4 || players.length > config.maxPlayers ||
        new Set(players.map((p) => p.playerId)).size !== players.length || players.some((p) => !validPlayer(p) || this.playerRoom.has(p.playerId))) throw new Error("Invalid room participants");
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
    for (const p of players) {
      for (const kind of this.queues.keys()) this.dequeue(kind, p.playerId);
      this.playerRoom.set(p.playerId, room);
    }
    return room;
  }

  createCustomRoom(host: HubPlayer, rules: Partial<MatchRules>, maxPlayers: number): MatchRoom {
    if (!Number.isInteger(maxPlayers) || maxPlayers < 2 || maxPlayers > 4) throw new Error("Invalid room capacity");
    const validNumber = (v: unknown, min: number, max: number, fallback: number) =>
      typeof v === "number" && Number.isFinite(v) && v >= min && v <= max ? v : fallback;
    const config: RoomConfig = {
      mode: "custom-lobby",
      rules: {
        ...DEFAULT_RULES,
        mode: "custom-lobby",
        stocks: Math.round(validNumber(rules.stocks, 1, 10, DEFAULT_RULES.stocks)),
        durationSeconds: Math.round(validNumber(rules.durationSeconds, 30, 3600, DEFAULT_RULES.durationSeconds)),
        competitiveStage: rules.competitiveStage === true,
        hazardsEnabled: rules.hazardsEnabled !== false,
        itemsEnabled: rules.itemsEnabled !== false,
        itemSpawnRate: rules.itemSpawnRate === "low" || rules.itemSpawnRate === "high" ? rules.itemSpawnRate : "medium",
        ultimatesEnabled: rules.ultimatesEnabled !== false,
        teamsEnabled: rules.teamsEnabled === true,
        damageMultiplier: validNumber(rules.damageMultiplier, 0.5, 2, 1),
        knockbackMultiplier: validNumber(rules.knockbackMultiplier, 0.5, 2, 1),
      },
      maxPlayers,
      stageId: "vote",
      hostPlayerId: host.playerId,
      code: this.newRoomCode(),
    };
    return this.createRoom(config, [host]);
  }

  joinByCode(code: string, player: HubPlayer): MatchRoom | null {
    const room = this.byCode.get(code.toUpperCase());
    if (!room || room.state || !validPlayer(player) || player.isBot || this.playerRoom.has(player.playerId)) return null;
    if (room.players.length >= room.config.maxPlayers) return null;
    for (const kind of this.queues.keys()) this.dequeue(kind, player.playerId);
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

  /** Caller MUST authenticate playerId and room membership before invoking this. */
  reconnectPlayer(roomId: string, playerId: string, send: (message: string) => void, disconnect: () => void): boolean {
    const room = this.rooms.get(roomId);
    const player = room?.players.find((p) => p.playerId === playerId && !p.isBot);
    if (!room || !player || room.finished || player.connected) return false;
    player.connected = true;
    player.lastSeenAt = Date.now();
    player.send = send;
    player.disconnect = disconnect;
    const fighter = room.state?.fighters.find((f) => f.playerId === playerId);
    if (fighter) fighter.connected = true;
    try {
      send(JSON.stringify({ t: "lobby", room: this.roomSummary(room) }));
      if (room.state) send(JSON.stringify({ t: "snapshot", roomId: room.id, tick: room.state.tick, state: cloneMatchState(room.state) }));
    } catch {
      player.connected = false;
      if (fighter) fighter.connected = false;
      return false;
    }
    return true;
  }

  removePlayer(playerId: string): void {
    const room = this.playerRoom.get(playerId);
    if (room && room.state && !room.finished) {
      // Keep slot indices stable. Disconnecting a human never creates a fake CPU.
      const player = room.players.find((p) => p.playerId === playerId);
      if (player) { player.connected = false; player.lastSeenAt = Date.now(); }
      const fighter = room.state.fighters.find((f) => f.playerId === playerId);
      if (fighter) fighter.connected = false;
    } else if (room) {
      room.players = room.players.filter((p) => p.playerId !== playerId);
      room.votes.delete(playerId);
      this.playerRoom.delete(playerId);
      if (room.config.hostPlayerId === playerId) {
        const nextHost = room.players.find((p) => !p.isBot);
        if (nextHost) room.config.hostPlayerId = nextHost.playerId;
      }
      if (!room.players.some((p) => !p.isBot)) {
        if (room.timer) clearInterval(room.timer);
        this.rooms.delete(room.id);
        this.byCode.delete(room.code);
        this.sseSubscribers.delete(room.id);
      } else {
        this.broadcast(room, JSON.stringify({ t: "lobby", room: this.roomSummary(room) }));
      }
    }
    for (const kind of this.queues.keys()) this.dequeue(kind, playerId);
  }

  // ---------- Match lifecycle ----------
  startMatch(room: MatchRoom, stageId?: GrandClashStageId): void {
    if (room.state || room.players.length < 2 || !this.rooms.has(room.id) || room.players.some((p) => !p.isBot && !p.connected)) return;
    if (stageId && !STAGE_IDS.includes(stageId)) return;
    const stages: GrandClashStageId[] = ["marineford", "onigashima", "fishman-island", "thriller-bark", "zou"];
    const chosen = stageId ?? stages[randomInt(stages.length)];
    const seed = randomInt(2 ** 31);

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

    const clock = new FixedTickClock(performance.now());
    // A 16 ms interval is not 60 Hz. Accumulate monotonic elapsed time instead.
    room.timer = setInterval(() => {
      const steps = clock.advance(performance.now());
      for (let i = 0; i < steps && !room.finished; i++) this.stepRoom(room);
    }, 8);
  }

  submitInput(roomId: string, playerId: string, tick: number, input: PlayerInputFrame): boolean {
    const room = this.rooms.get(roomId);
    if (!room?.state || room.finished || !Number.isSafeInteger(tick) || tick < room.state.tick || tick > room.state.tick + 12) return false;
    const slot = room.players.findIndex((p) => p.playerId === playerId && !p.isBot && p.connected);
    if (slot < 0 || !input || !Number.isInteger(input.buttons) || input.buttons < 0 || input.buttons > 0x7fff ||
        !Number.isFinite(input.aimX) || !Number.isFinite(input.aimY) || Math.abs(input.aimX) > 100 || Math.abs(input.aimY) > 100) return false;
    const bucket = room.inputs.get(tick) ?? new Map<number, PlayerInputFrame>();
    if (bucket.has(slot)) return false;
    bucket.set(slot, { buttons: input.buttons, aimX: input.aimX, aimY: input.aimY, seq: tick });
    room.inputs.set(tick, bucket);
    return true;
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
      if (player.isBot) {
        rawInputs[slot] = computeAiInput(state, f, player.botDifficulty);
      } else if (player.connected) {
        rawInputs[slot] = room.inputs.get(tick)?.get(slot) ?? room.inputs.get(tick - 1)?.get(slot) ?? room.inputs.get(tick - 2)?.get(slot) ?? { buttons: 0, aimX: 0, aimY: 0 };
      } else {
        rawInputs[slot] = { buttons: 0, aimX: 0, aimY: 0 };
      }
    }

    stepMatchTick(state, rawInputs);
    room.tick = state.tick;
    for (const submittedTick of room.inputs.keys()) {
      if (submittedTick < state.tick - 2) room.inputs.delete(submittedTick);
    }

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
    if (!room || room.state || !STAGE_IDS.includes(stageId) || !room.players.some((p) => p.playerId === playerId && !p.isBot && p.connected)) return;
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
    if (!room || room.state || room.config.mode !== "custom-lobby" || room.players.length >= room.config.maxPlayers) return;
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
    if (!room || room.state || !FIGHTER_IDS.includes(fighterId) || !Number.isInteger(paletteIndex) || paletteIndex < 0 || paletteIndex >= getFighterDef(fighterId).palettes.length) return;
    const p = room.players.find((x) => x.playerId === playerId && !x.isBot);
    if (!p) return;
    p.fighterId = fighterId; p.paletteIndex = paletteIndex;
    this.broadcast(room, JSON.stringify({ t: "lobby", room: this.roomSummary(room) }));
  }
}

const g = globalThis as unknown as { __grandClashHub?: GrandClashServerHub };
export const grandClashHub: GrandClashServerHub = g.__grandClashHub ?? (g.__grandClashHub = new GrandClashServerHub());
