import { NextRequest } from "next/server";
import { currentCaptain, failure, privateJson, readMutation, RequestProblem } from "@/lib/account-server";
import { finishRaid, raidHint, raidState, startRaid } from "@/lib/raid-server";
import { equippedCharacterFor } from "@/lib/crew-server";

/** How many answers a screen says it gave: never more than a raid has questions. */
const count = (v: unknown) => Math.max(0, Math.min(35, Math.floor(Number(v) || 0)));
export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  try {
    const captain = await currentCaptain(req);
    if (!captain) throw new RequestProblem(401, "Sign in to fight Imu.");
    const [state, character] = await Promise.all([raidState(captain.id), equippedCharacterFor(captain.id)]);
    return privateJson({ state, username: captain.username, character });
  } catch (error) { return failure(error); }
}
export async function POST(req: NextRequest) {
  try {
    const captain = await currentCaptain(req);
    if (!captain) throw new RequestProblem(401, "Sign in to fight Imu.");
    const body = await readMutation(req);
    if (body.action === "start") return privateJson(await startRaid(captain.id, body.fight));
    if (body.action === "hint") return privateJson(await raidHint(captain.id, body.run));
    if (body.action === "finish") return privateJson(await finishRaid(captain.id, body.run, body.won === true, { epic: count(body.epic), gold: count(body.gold), jack: body.jack === true }));
    throw new RequestProblem(400, "Unknown raid action.");
  } catch (error) { return failure(error); }
}
