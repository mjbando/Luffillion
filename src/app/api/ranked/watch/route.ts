import { NextRequest } from "next/server";
import { failure, privateJson, RequestProblem } from "@/lib/account-server";
import { RANKED_MAINTENANCE, UPDATE_LIVE } from "@/lib/release";
import { liveBattles, watchBattle } from "@/lib/watch-server";

export const dynamic = "force-dynamic";
/** The battles going on right now, or one of them from the front row. */
export async function GET(req: NextRequest) {
  try {
    if (!UPDATE_LIVE || RANKED_MAINTENANCE) throw new RequestProblem(404, "Coming soon."); const q = req.nextUrl.searchParams, id = q.get("m");
    return privateJson(id ? await watchBattle(id, Math.max(0, Math.floor(Number(q.get("from")) || 0)), (q.get("who") ?? "").slice(0, 24)) : { live: await liveBattles() });
  } catch (err) { return failure(err); }
}
