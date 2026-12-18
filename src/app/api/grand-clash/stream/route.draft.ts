// DRAFT ONLY: intentionally not a Next.js route. See docs/grand-clash-development.md.
import { NextRequest } from "next/server";
import { grandClashHub } from "@/grand-clash/net/server-hub";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  const roomId = req.nextUrl.searchParams.get("room");
  const playerId = req.nextUrl.searchParams.get("player");
  if (!roomId) return new Response("Missing room", { status: 400 });

  const encoder = new TextEncoder();
  const stream = new ReadableStream({
    start(controller) {
      const send = (msg: string) => {
        try { controller.enqueue(encoder.encode(`data: ${msg}\n\n`)); } catch { /* closed */ }
      };
      grandClashHub.subscribeSse(roomId, send);
      const room = grandClashHub.getRoom(roomId);
      if (room) {
        send(JSON.stringify({ t: "lobby", room: grandClashHub.roomSummary(room) }));
      }
      const ping = setInterval(() => send(JSON.stringify({ t: "ping", at: Date.now() })), 15000);
      req.signal.addEventListener("abort", () => {
        clearInterval(ping);
        grandClashHub.unsubscribeSse(roomId, send);
        if (playerId) grandClashHub.removePlayer(playerId);
        try { controller.close(); } catch { /* ignore */ }
      });
    },
  });

  return new Response(stream, {
    headers: {
      "Content-Type": "text/event-stream",
      "Cache-Control": "no-cache, no-transform",
      Connection: "keep-alive",
      "X-Accel-Buffering": "no",
    },
  });
}
