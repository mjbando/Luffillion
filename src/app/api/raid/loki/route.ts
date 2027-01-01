import { NextRequest } from "next/server";
import { currentCaptain, failure, privateJson, readMutation, RequestProblem } from "@/lib/account-server";
import { finishLoki, lokiHint, lokiState, startLoki } from "@/lib/loki-raid-server";
import { equippedCharacterFor } from "@/lib/crew-server";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  try {
    const captain = await currentCaptain(req);
    if (!captain) throw new RequestProblem(401, "Sign in to fight Loki.");
    const [state, character] = await Promise.all([lokiState(captain.id), equippedCharacterFor(captain.id)]);
    return privateJson({ state, username: captain.username, character });
  } catch (error) { return failure(error); }
}
export async function POST(req: NextRequest) {
  try {
    const captain = await currentCaptain(req);
    if (!captain) throw new RequestProblem(401, "Sign in to fight Loki.");
    // A win carries every answer that landed, so it needs more room than other requests.
    const body = await readMutation(req, 24_576);
    if (body.action === "start") return privateJson(await startLoki(captain.id, body.fight));
    if (body.action === "hint") return privateJson(await lokiHint(captain.id, body.run));
    if (body.action === "finish") return privateJson(await finishLoki(captain.id, body.run, body.won === true, body.report));
    throw new RequestProblem(400, "Unknown raid action.");
  } catch (error) { return failure(error); }
}
