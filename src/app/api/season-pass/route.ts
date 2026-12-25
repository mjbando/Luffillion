import { NextRequest } from "next/server";
import { currentCaptain, failure, privateJson, readMutation, RequestProblem } from "@/lib/account-server";
import { claimSeasonPass, loadSeasonPass } from "@/lib/void-pass-server";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  try { return privateJson(await loadSeasonPass((await currentCaptain(req))?.id ?? null)); } catch (error) { return failure(error); }
}
export async function POST(req: NextRequest) {
  try {
    const captain = await currentCaptain(req);
    if (!captain) throw new RequestProblem(401, "Sign in to collect pass rewards.");
    const body = await readMutation(req);
    if (body.all === true) return privateJson(await claimSeasonPass(captain.id));
    const level = Number(body.level), track = body.track === "paid" || body.track === "free" ? body.track : null;
    if (!Number.isInteger(level) || !track) throw new RequestProblem(400, "Choose a reward to collect.");
    return privateJson(await claimSeasonPass(captain.id, { level, track }));
  } catch (error) { return failure(error); }
}
