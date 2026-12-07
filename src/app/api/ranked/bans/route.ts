import { failure, privateJson, RequestProblem } from "@/lib/account-server";
import { listRankedBans } from "@/lib/ranked-moderation-server";
import { UPDATE_LIVE } from "@/lib/release";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    if (!UPDATE_LIVE) throw new RequestProblem(404, "Coming soon.");
    const bans = await listRankedBans();
    return privateJson({ bans });
  } catch (err) {
    return failure(err);
  }
}
