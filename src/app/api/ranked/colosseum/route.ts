import { NextRequest } from "next/server";
import { currentCaptain, failure, privateJson, readMutation, RequestProblem } from "@/lib/account-server";
import { CODE_CREATOR_KEY, isCodeCreator } from "@/lib/codes-server";
import { readColosseum, startColosseum } from "@/lib/colosseum-server";

export const dynamic = "force-dynamic";
export async function GET(req: NextRequest) {
  try {
    const captain = await currentCaptain(req);
    const creator = Boolean(captain && captain.username.toLowerCase() === CODE_CREATOR_KEY);
    return privateJson(await readColosseum(captain?.id ?? null, creator));
  } catch (err) { return failure(err); }
}
export async function POST(req: NextRequest) {
  try {
    const captain = await currentCaptain(req);
    if (!captain || !(await isCodeCreator(captain.id))) throw new RequestProblem(403, "Only the creator can start the tournament.");
    const body = await readMutation(req, 1024);
    if (body.action !== "start") throw new RequestProblem(400, "Unknown tournament action.");
    await startColosseum();
    return privateJson(await readColosseum(captain.id, true));
  } catch (err) { return failure(err); }
}
