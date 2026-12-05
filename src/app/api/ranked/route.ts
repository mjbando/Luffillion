import { pool } from "@/db";
import { reportSlowRanked } from "@/lib/route-diagnostics";
import { after, NextRequest } from "next/server";
import { currentCaptain, ensureGuest, failure, privateJson, readMutation, RequestProblem } from "@/lib/account-server";
import { rankedAction, readRankedLobby, settleRankedDailyHonors } from "@/lib/ranked-server";

import { RANKED_MAINTENANCE, OVERFLOW_MAINTENANCE_MESSAGE, UPDATE_LIVE } from "@/lib/release";
export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  const start = performance.now();
  let authMs = 0;
  try {
    if (!UPDATE_LIVE) throw new RequestProblem(404, "Coming soon.");
    if (RANKED_MAINTENANCE) throw new RequestProblem(503, OVERFLOW_MAINTENANCE_MESSAGE);
    const captain = await currentCaptain(req);
    authMs = performance.now() - start;
    const q = req.nextUrl.searchParams.get("q") ?? "";
    const matchId = req.nextUrl.searchParams.get("match");
    const queuePoll = req.nextUrl.searchParams.get("queue") === "1";
    // Award yesterday's end-of-day honors on idle lobby loads (skip on fast battle/queue polls).
    if (!matchId && !queuePoll) {
      after(() => settleRankedDailyHonors().catch((err) => console.error("ranked honors", err)));
    }
    const lobby = await readRankedLobby(captain?.id ?? null, q, matchId, queuePoll);
    const res = privateJson({ captain, ...lobby });
    ensureGuest(req, res);
    return res;
  } catch (err) {
    if (!(err instanceof RequestProblem)) {
      console.error("Ranked lobby unavailable:", err);
    }
    return failure(err);
  } finally {
    if (req.nextUrl.searchParams.has("match")) reportSlowRanked("poll", start, authMs, pool.waitingCount);
  }
}

export async function POST(req: NextRequest) {
  const start = performance.now();
  let authMs = 0;
  let action: "guess" | "forfeit" | "other" = "other";
  try {
    if (!UPDATE_LIVE) throw new RequestProblem(404, "Coming soon.");
    if (RANKED_MAINTENANCE) throw new RequestProblem(503, OVERFLOW_MAINTENANCE_MESSAGE);
    const captain = await currentCaptain(req);
    authMs = performance.now() - start;
    if (!captain) throw new RequestProblem(401, "Sign in to battle in Online Ranked mode.");
    const body = await readMutation(req, 4096);
    if (body.action === "guess" || body.action === "forfeit") action = body.action;
    if (body.accountId && body.accountId !== captain.id) {
      throw new RequestProblem(409, "Your account changed. Reload before continuing.");
    }
    const result = await rankedAction(captain.id, body);
    return privateJson({ captain, ...result });
  } catch (err) {
    if (!(err instanceof RequestProblem)) {
      console.error("Ranked action failed:", err);
    }
    return failure(err);
  } finally {
    if (action !== "other") reportSlowRanked(action, start, authMs, pool.waitingCount);
  }
}
