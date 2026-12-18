// DRAFT ONLY: intentionally not a Next.js route. See docs/grand-clash-development.md.
import { NextRequest } from "next/server";
import { grandClashHub } from "@/grand-clash/net/server-hub";
import { privateJson, readMutation } from "@/lib/account-server";

export const dynamic = "force-dynamic";

export async function POST(req: NextRequest) {
  const body = await readMutation(req, 4096);
  const roomId = String(body.roomId || "");
  const playerId = String(body.playerId || "");
  const tick = Number(body.tick || 0);
  const input = body.input as { buttons: number; aimX: number; aimY: number };
  if (!roomId || !playerId || !input) return privateJson({ error: "Missing fields." }, 400);
  grandClashHub.submitInput(roomId, playerId, tick, {
    buttons: Number(input.buttons || 0),
    aimX: Math.max(-100, Math.min(100, Number(input.aimX || 0))),
    aimY: Math.max(-100, Math.min(100, Number(input.aimY || 0))),
  });
  return privateJson({ ok: true });
}
