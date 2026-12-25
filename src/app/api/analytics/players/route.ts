import { NextRequest } from "next/server";
import { currentCaptain, failure, privateJson, readMutation, RequestProblem } from "@/lib/account-server";
import { issueAdminRecoveryCode, revokeAdminRecoveryCode } from "@/lib/account-recovery-server";
import { isCodeCreator } from "@/lib/codes-server";
import { settleReports } from "@/lib/fair-play-server";
import { inspectPlayer, searchPlayers } from "@/lib/player-lookup-server";
import { banRankedCaptain, resetRankedCaptain, unbanRankedCaptain } from "@/lib/ranked-moderation-server";
import { forfeitActiveMatchesForAccount } from "@/lib/ranked-server";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  try {
    const captain = await currentCaptain(req);
    if (!captain || !(await isCodeCreator(captain.id))) throw new RequestProblem(403, "Only captain luffy can view player accounts.");
    const id = req.nextUrl.searchParams.get("id");
    if (id) return privateJson({ player: await inspectPlayer(id) });
    const matches = await searchPlayers(req.nextUrl.searchParams.get("q") ?? "");
    return privateJson({ players: matches.slice(0, 20), hasMore: matches.length > 20 });
  } catch (error) { return failure(error); }
}

export async function POST(req: NextRequest) {
  try {
    const captain = await currentCaptain(req);
    if (!captain || !(await isCodeCreator(captain.id))) {
      throw new RequestProblem(403, "Only captain luffy can manage player accounts.");
    }
    const body = await readMutation(req, 2048);
    const targetId = typeof body.targetId === "string" ? body.targetId.trim() : "";
    const action = typeof body.action === "string" ? body.action : "";
    const reason = typeof body.reason === "string" ? body.reason : undefined;

    if (action === "issueRecoveryCode") {
      const issuedRecoveryCode = await issueAdminRecoveryCode(captain.id, targetId);
      return privateJson({
        player: await inspectPlayer(targetId),
        issuedRecoveryCode,
      });
    } else if (action === "revokeRecoveryCode") {
      await revokeAdminRecoveryCode(targetId);
      return privateJson({ player: await inspectPlayer(targetId) });
    } else if (action === "banRanked") {
      await forfeitActiveMatchesForAccount(targetId);
      await banRankedCaptain(captain.id, targetId, reason);
      await settleReports(targetId);
    } else if (action === "unbanRanked") {
      await unbanRankedCaptain(captain.id, targetId);
    } else if (action === "resetRanked") {
      await forfeitActiveMatchesForAccount(targetId);
      await resetRankedCaptain(captain.id, targetId);
    } else if (action === "banAndResetRanked") {
      await forfeitActiveMatchesForAccount(targetId);
      await banRankedCaptain(captain.id, targetId, reason);
      await settleReports(targetId);
      await resetRankedCaptain(captain.id, targetId);
    } else {
      throw new RequestProblem(400, "Unknown moderation action.");
    }

    return privateJson({ player: await inspectPlayer(targetId) });
  } catch (error) {
    return failure(error);
  }
}
