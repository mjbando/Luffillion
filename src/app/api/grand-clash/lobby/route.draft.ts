// DRAFT ONLY: intentionally not a Next.js route. See docs/grand-clash-development.md.
import { NextRequest, NextResponse } from "next/server";
import { grandClashHub, type HubPlayer } from "@/grand-clash/net/server-hub";
import { currentCaptain, ensureGuest, guestId, privateJson, readMutation } from "@/lib/account-server";
import type { GrandClashFighterId } from "@/grand-clash/types";

export const dynamic = "force-dynamic";

function makePlayer(req: NextRequest, body: Record<string, unknown>): HubPlayer {
  const playerId = String(body.playerId || guestId(req) || `guest-${Math.random().toString(36).slice(2, 10)}`);
  const username = String(body.username || "Captain").slice(0, 24);
  const fighterId = (String(body.fighterId || "luffy") as GrandClashFighterId);
  return {
    playerId,
    username,
    fighterId,
    paletteIndex: Number(body.paletteIndex || 0),
    isBot: false,
    botDifficulty: "normal",
    rating: 1000,
    connected: true,
    lastSeenAt: Date.now(),
    send: () => {},
    disconnect: () => {},
  };
}

export async function POST(req: NextRequest) {
  const body = await readMutation(req, 8192);
  const action = String(body.action || "");
  const player = makePlayer(req, body);

  if (action === "queue") {
    const kind = (String(body.kind || "quick-play") as "quick-play" | "ranked-clash" | "free-for-all");
    const { room, queued } = grandClashHub.enqueue(kind, player);
    const res = privateJson({ queued, room: room ? grandClashHub.roomSummary(room) : null });
    ensureGuest(req, res);
    return res;
  }
  if (action === "dequeue") {
    const kind = (String(body.kind || "quick-play") as "quick-play" | "ranked-clash" | "free-for-all");
    grandClashHub.dequeue(kind, player.playerId);
    return privateJson({ ok: true });
  }
  if (action === "create") {
    const rules = (body.rules as Record<string, unknown>) || {};
    const room = grandClashHub.createCustomRoom(player, rules as never, Number(body.maxPlayers || 2));
    const res = privateJson({ room: grandClashHub.roomSummary(room) });
    ensureGuest(req, res);
    return res;
  }
  if (action === "join") {
    const room = grandClashHub.joinByCode(String(body.code || ""), player);
    if (!room) return privateJson({ error: "Room not found or full." }, 404);
    const res = privateJson({ room: grandClashHub.roomSummary(room) });
    ensureGuest(req, res);
    return res;
  }
  if (action === "start") {
    const room = grandClashHub.getRoom(String(body.roomId || ""));
    if (!room) return privateJson({ error: "Room not found." }, 404);
    grandClashHub.startMatch(room, body.stageId as never);
    return privateJson({ ok: true });
  }
  if (action === "vote") {
    grandClashHub.submitVote(String(body.roomId || ""), player.playerId, body.stageId as never);
    return privateJson({ ok: true });
  }
  if (action === "add-bot") {
    grandClashHub.addBot(String(body.roomId || ""), (body.difficulty as never) || "normal");
    return privateJson({ ok: true });
  }
  if (action === "set-fighter") {
    grandClashHub.setFighter(String(body.roomId || ""), player.playerId, body.fighterId as GrandClashFighterId, Number(body.paletteIndex || 0));
    return privateJson({ ok: true });
  }
  if (action === "leave") {
    grandClashHub.removePlayer(player.playerId);
    return privateJson({ ok: true });
  }
  return privateJson({ error: "Unknown action." }, 400);
}

export async function GET(req: NextRequest) {
  const roomId = req.nextUrl.searchParams.get("room");
  if (roomId) {
    const room = grandClashHub.getRoom(roomId);
    if (!room) return privateJson({ error: "Room not found." }, 404);
    return privateJson({ room: grandClashHub.roomSummary(room) });
  }
  const captain = await currentCaptain(req);
  return privateJson({ captain: captain ? { id: captain.id, username: captain.username } : null });
}
