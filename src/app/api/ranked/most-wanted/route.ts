import { failure, privateJson, RequestProblem } from "@/lib/account-server";
import { getRankedModerationVersion } from "@/lib/ranked-moderation-server";
import { readMostWanted } from "@/lib/ranked-server";
import { ensureSeasonReset } from "@/lib/season-reset-server";
import { UPDATE_LIVE } from "@/lib/release";

export const dynamic = "force-dynamic";

let cachedMostWanted: { data: Awaited<ReturnType<typeof readMostWanted>>; expiresAt: number; version: number } | null = null;

/** The highest-bounty captain, for the WANTED poster in the Ranked lobby. */
export async function GET() {
  try {
    if (!UPDATE_LIVE) throw new RequestProblem(404, "Coming soon.");
    await ensureSeasonReset();
    const now = Date.now();
    const version = getRankedModerationVersion();
    if (cachedMostWanted && now < cachedMostWanted.expiresAt && cachedMostWanted.version === version) {
      return privateJson({ mostWanted: cachedMostWanted.data });
    }
    const mostWanted = await readMostWanted();
    cachedMostWanted = { data: mostWanted, expiresAt: now + 60_000, version };
    return privateJson({ mostWanted });
  } catch (err) {
    if (err instanceof RequestProblem) return failure(err);
    return privateJson({ mostWanted: null });
  }
}
