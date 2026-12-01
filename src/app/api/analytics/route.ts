import { NextRequest } from "next/server";
import { currentCaptain, failure, privateJson, RequestProblem } from "@/lib/account-server";
import { isCodeCreator } from "@/lib/codes-server";
import { buildMatchAnalytics } from "@/lib/analytics-server";
import type { AnalyticsGameFilter, AnalyticsTimeWindow } from "@/lib/analytics-types";

export const dynamic = "force-dynamic";

const VALID_MODES = new Set<AnalyticsGameFilter>([
  "all",
  "ranked",
  "ranked-pvp",
  "ranked-friendly",
  "ranked-bot",
  "daily",
  "archive",
  "adventure",
]);

const VALID_WINDOWS = new Set<AnalyticsTimeWindow>(["all", "1h", "24h", "7d"]);

export async function GET(req: NextRequest) {
  try {
    const captain = await currentCaptain(req);
    if (!captain || !(await isCodeCreator(captain.id))) {
      throw new RequestProblem(403, "Only captain luffy can view match stats & analytics.");
    }
    const sp = req.nextUrl.searchParams;
    const rawMode = (sp.get("mode") ?? "all") as AnalyticsGameFilter;
    const mode: AnalyticsGameFilter = VALID_MODES.has(rawMode) ? rawMode : "all";
    const rawWin = (sp.get("window") ?? "all") as AnalyticsTimeWindow;
    const window: AnalyticsTimeWindow = VALID_WINDOWS.has(rawWin) ? rawWin : "all";
    const player = (sp.get("player") ?? "").slice(0, 32);
    const offset = Math.max(0, Number.parseInt(sp.get("offset") ?? "0", 10) || 0);
    const forceFresh = sp.get("fresh") === "1";

    const data = await buildMatchAnalytics({ mode, player, window, offset, forceFresh });
    return privateJson(data);
  } catch (error) {
    return failure(error);
  }
}
