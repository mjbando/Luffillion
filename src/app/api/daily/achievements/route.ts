import { NextRequest } from "next/server";
import { currentCaptain, failure, privateJson, RequestProblem } from "@/lib/account-server";
import { loadAchievementsForDailyLoad } from "@/lib/achievements-server";

export const dynamic = "force-dynamic";

/** Keep achievement backfills and their awards out of the critical save-hydration path. */
export async function GET(req: NextRequest) {
  try {
    const captain = await currentCaptain(req);
    if (!captain) throw new RequestProblem(401, "Sign in to view your achievements.");
    const result = await loadAchievementsForDailyLoad(captain.id);
    return privateJson({ captainId: captain.id, ...result });
  } catch (error) { return failure(error); }
}
