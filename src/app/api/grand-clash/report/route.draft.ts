// DRAFT ONLY: intentionally not a Next.js route. See docs/grand-clash-development.md.
import { NextRequest } from "next/server";
import { currentCaptain, guestId, privateJson, readMutation } from "@/lib/account-server";
import { recordGrandClashMatchResult } from "@/grand-clash/progression/progression-server";
import type { GrandClashFighterId, GameModeId } from "@/grand-clash/types";

export const dynamic = "force-dynamic";

export async function POST(req: NextRequest) {
  const body = await readMutation(req, 8192);
  const captain = await currentCaptain(req);
  const ownerKey = captain ? `account:${captain.id}` : `guest:${guestId(req) || "guest-local"}`;
  const displayName = captain ? captain.username : String(body.displayName || "Captain").slice(0, 24);

  const result = await recordGrandClashMatchResult({
    ownerKey,
    displayName,
    matchId: String(body.matchId || `m-${Date.now()}`),
    mode: String(body.mode || "quick-play") as GameModeId,
    stageId: String(body.stageId || "marineford") as never,
    fighterId: String(body.fighterId || "luffy") as GrandClashFighterId,
    placement: Number(body.placement || 1),
    won: Boolean(body.won),
    kos: Number(body.kos || 0),
    falls: Number(body.falls || 0),
    damageDealt: Number(body.damageDealt || 0),
    perfectBlocks: Number(body.perfectBlocks || 0),
    ultimatesLanded: Number(body.ultimatesLanded || 0),
    opponentRating: Number(body.opponentRating || 1000),
  });

  return privateJson(result);
}
