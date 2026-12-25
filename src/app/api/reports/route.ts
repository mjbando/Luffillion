import { NextRequest } from "next/server";
import { currentCaptain, failure, privateJson, readMutation, RequestProblem } from "@/lib/account-server";
import { reportPlayer } from "@/lib/fair-play-server";

export const dynamic = "force-dynamic";

/** Any signed-in player can report another by username, with an optional message. */
export async function POST(req: NextRequest) {
  try {
    const captain = await currentCaptain(req);
    if (!captain) throw new RequestProblem(401, "Sign in to report a player.");
    const body = await readMutation(req, 4096);
    return privateJson({ reported: await reportPlayer(captain.id, body.username, body.message) });
  } catch (error) { return failure(error); }
}
