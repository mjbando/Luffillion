import { ART_HEADER, forOldPages, OLDEST_PAGE } from "@/lib/art-version";
import { pool } from "@/db";
import { reportSlowRanked } from "@/lib/route-diagnostics";
import { after, NextRequest } from "next/server";
import { currentCaptain, ensureGuest, failure, privateJson, readMutation, RequestProblem } from "@/lib/account-server";
import { DEFAULT_BAN_POPUP_MESSAGE, getRankedBanInfo } from "@/lib/ranked-moderation-server";
import { rankedAction, readRankedLobby, settleRankedDailyHonors, type RankedActionTimings } from "@/lib/ranked-server";

import { ensureSeasonReset } from "@/lib/season-reset-server";
import { RANKED_MAINTENANCE, OVERFLOW_MAINTENANCE_MESSAGE, UPDATE_LIVE } from "@/lib/release";
export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  const start = performance.now();
  let authMs = 0;
  try {
    if (!UPDATE_LIVE) throw new RequestProblem(404, "Coming soon.");
    if (RANKED_MAINTENANCE) throw new RequestProblem(503, OVERFLOW_MAINTENANCE_MESSAGE);
    await ensureSeasonReset();
    const captain = await currentCaptain(req);
    authMs = performance.now() - start;
    const q = req.nextUrl.searchParams.get("q") ?? "";
    const matchId = req.nextUrl.searchParams.get("match");
    const queuePoll = req.nextUrl.searchParams.get("queue") === "1";
    // Award yesterday's end-of-day honors on idle lobby loads (skip on fast battle/queue polls).
    if (!matchId && !queuePoll) {
      after(() => settleRankedDailyHonors().catch((err) => console.error("ranked honors", err)));
    }
    // Skip redundant ban-table lookup on rapid battle/queue polls (actions already enforce bans).
    const fastPoll = Boolean(matchId || queuePoll);
    const [lobby, banInfo] = await Promise.all([
      readRankedLobby(captain?.id ?? null, q, matchId, queuePoll),
      captain && !fastPoll ? getRankedBanInfo(captain.id, false, captain.username) : Promise.resolve(null),
    ]);
    const banNotice =
      captain && banInfo?.banned
        ? {
            username: captain.username,
            message: banInfo.reason || DEFAULT_BAN_POPUP_MESSAGE,
            bannedAt: banInfo.bannedAt?.toISOString() ?? null,
          }
        : null;
    const res = privateJson(forOldPages({ captain, ...lobby, banNotice }, Number(req.headers.get(ART_HEADER))));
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
  let action: "guess" | "queue" | "forfeit" | "other" = "other";
  const timings: RankedActionTimings = {};
  try {
    if (!UPDATE_LIVE) throw new RequestProblem(404, "Coming soon.");
    if (RANKED_MAINTENANCE) throw new RequestProblem(503, OVERFLOW_MAINTENANCE_MESSAGE);
    await ensureSeasonReset();
    const captain = await currentCaptain(req);
    authMs = performance.now() - start;
    if (!captain) throw new RequestProblem(401, "Sign in to battle in Online Ranked mode.");
    const body = await readMutation(req, 4096);
    if (body.action === "guess" || body.action === "queue" || body.action === "forfeit") action = body.action;
    if (body.accountId && body.accountId !== captain.id) {
      throw new RequestProblem(409, "Your account changed. Reload before continuing.");
    }
    if (["queue", "playBot", "acceptInvite"].includes(String(body.action)) && !(Number(req.headers.get(ART_HEADER)) >= OLDEST_PAGE)) throw new RequestProblem(409, "Luffillion was just updated. Refresh the page to keep playing.");
    const result = await rankedAction(captain.id, body, timings, { enforceHumanReactionFloor: true });
    const response = privateJson(forOldPages({ captain, ...result }, Number(req.headers.get(ART_HEADER))));
    // Allows the player to distinguish network time from server-side work in
    // browser DevTools without exposing account IDs, answers, or match data.
    const timingEntries: [string, number | undefined][] = [
      ["auth", authMs], ["setup", timings.setupMs], ["lock", timings.lockMs],
      ["save", timings.saveMs], ["resolve", timings.resolveMs], ["total", performance.now() - start],
    ];
    response.headers.set("Server-Timing", timingEntries
      .filter((entry): entry is [string, number] => entry[1] !== undefined)
      .map(([name, duration]) => `${name};dur=${Math.max(0, duration).toFixed(1)}`).join(", "));
    return response;
  } catch (err) {
    if (!(err instanceof RequestProblem)) {
      console.error("Ranked action failed:", err);
    }
    return failure(err);
  } finally {
    if (action !== "other") reportSlowRanked(action, start, authMs, pool.waitingCount);
  }
}
