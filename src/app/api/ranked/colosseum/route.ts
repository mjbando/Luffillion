import { NextRequest } from "next/server";
import { currentCaptain, failure, privateJson, readMutation, RequestProblem } from "@/lib/account-server";
import { CODE_CREATOR_KEY } from "@/lib/codes-server";
import { drawBlock, readColosseum } from "@/lib/colosseum-server";

export const dynamic = "force-dynamic";
const isCreator = (name?: string) => name?.toLowerCase() === CODE_CREATOR_KEY;
export async function GET(req: NextRequest) {
  try {
    const captain = await currentCaptain(req);
    return privateJson(await readColosseum(captain?.id ?? null, isCreator(captain?.username)));
  } catch (err) { return failure(err); }
}
/** Draw a ball from the box. Your block comes with it, and it never changes. */
export async function POST(req: NextRequest) {
  try {
    const captain = await currentCaptain(req);
    if (!captain) throw new RequestProblem(401, "Sign in to draw your block.");
    const body = await readMutation(req, 256);
    if (body.action !== "draw") throw new RequestProblem(400, "Unknown tournament action.");
    await drawBlock(captain.id);
    return privateJson(await readColosseum(captain.id, isCreator(captain.username)));
  } catch (err) { return failure(err); }
}
