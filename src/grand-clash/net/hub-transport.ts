import { FIGHTER_IDS, STAGE_IDS, type GrandClashFighterId, type GrandClashStageId, type PlayerInputFrame } from "../types";
import { GrandClashServerHub } from "./server-hub";
import { SocketTickets } from "./socket-tickets";
import { GrandClashWebSocketTransport } from "./websocket-transport";

/**
 * Isolated protocol adapter. Ticket issuance and room entry still require an
 * authenticated, authorized application layer; this is not exposed by Next.
 */
export function createHubTransport(hub: GrandClashServerHub, tickets: SocketTickets, allowedOrigins: ReadonlySet<string>) {
  return new GrandClashWebSocketTransport({
    tickets,
    allowedOrigins,
    onConnect(session) {
      const { roomId, playerId } = session.identity;
      if (hub.getRoomForPlayer(playerId)?.id !== roomId) return false;
      return hub.reconnectPlayer(roomId, playerId, (message) => {
        // Hub messages are serialized already; transport serializes exactly once.
        if (!session.send(JSON.parse(message))) throw new Error("Socket unavailable");
      }, session.close);
    },
    onMessage(session, message) {
      const { roomId, playerId } = session.identity;
      const room = hub.getRoomForPlayer(playerId);
      if (!room || room.id !== roomId) { session.close(); return; }
      switch (message.type) {
        case "input": {
          if (typeof message.tick !== "number" || !message.input || typeof message.input !== "object" || Array.isArray(message.input)) return;
          hub.submitInput(roomId, playerId, message.tick, message.input as PlayerInputFrame);
          break;
        }
        case "vote": {
          if (typeof message.stageId === "string" && STAGE_IDS.includes(message.stageId as GrandClashStageId)) {
            hub.submitVote(roomId, playerId, message.stageId as GrandClashStageId);
          }
          break;
        }
        case "set-fighter": {
          if (typeof message.fighterId === "string" && FIGHTER_IDS.includes(message.fighterId as GrandClashFighterId) && typeof message.paletteIndex === "number") {
            hub.setFighter(roomId, playerId, message.fighterId as GrandClashFighterId, message.paletteIndex);
          }
          break;
        }
        case "start": {
          if (room.config.mode !== "custom-lobby" || room.config.hostPlayerId !== playerId) return;
          if (message.stageId !== undefined && (typeof message.stageId !== "string" || !STAGE_IDS.includes(message.stageId as GrandClashStageId))) return;
          hub.startMatch(room, message.stageId as GrandClashStageId | undefined);
          break;
        }
      }
    },
    onDisconnect(session) {
      hub.removePlayer(session.identity.playerId);
    },
  });
}
