import { failure, privateJson, RequestProblem } from "@/lib/account-server";
import { readMostWanted } from "@/lib/ranked-server";
import { UPDATE_LIVE } from "@/lib/release";

export const dynamic = "force-dynamic";

let cachedMostWanted: { data: Awaited<ReturnType<typeof readMostWanted>>; expiresAt: number } | null = null;

/** The highest-bounty captain, for the WANTED poster in the Ranked lobby. */
export async function GET() {
  try {
    if (!UPDATE_LIVE) throw new RequestProblem(404, "Coming soon.");
    const now = Date.now();
    if (cachedMostWanted && now < cachedMostWanted.expiresAt) {
      return privateJson({ mostWanted: cachedMostWanted.data });
    }
    const mostWanted = await readMostWanted();
    cachedMostWanted = { data: mostWanted, expiresAt: now + 60_000 };
    return privateJson({ mostWanted });
  } catch (err) {
    if (err instanceof RequestProblem) return failure(err);
    return privateJson({ mostWanted: null });
  }
}
