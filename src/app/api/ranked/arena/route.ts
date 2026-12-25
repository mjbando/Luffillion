import { NextRequest } from "next/server";
import { currentCaptain, failure, privateJson, readMutation, RequestProblem } from "@/lib/account-server";
import { arenaLink } from "@/lib/arena-link-server";

export const dynamic = "force-dynamic";

/** Two captains in one of the bigger battles send and collect each other's moves here. */
export async function POST(req: NextRequest) {
  try {
    const captain = await currentCaptain(req);
    if (!captain) throw new RequestProblem(401, "Sign in to battle.");
    return privateJson(await arenaLink(captain.id, await readMutation(req, 32_768)));
  } catch (error) { return failure(error); }
}
