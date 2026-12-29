import { NextRequest } from "next/server";
import { currentCaptain, failure, privateJson, readMutation, RequestProblem } from "@/lib/account-server";
import { claimQuest, questFor, questSkin, sawQuest } from "@/lib/creator-quest-server";

export const dynamic = "force-dynamic";
/** One creator's road. To everybody else there is nothing here. */
const theirs = async (req: NextRequest) => { const captain = await currentCaptain(req); if (!captain || !questSkin(captain.username)) throw new RequestProblem(404, "Nothing here."); return captain; };
export async function GET(req: NextRequest) { try { return privateJson({ quest: await questFor(await theirs(req)) }); } catch (error) { return failure(error); } }
export async function POST(req: NextRequest) {
  try {
    const captain = await theirs(req), body = await readMutation(req, 256);
    if (body.seen === true) { await sawQuest(captain); return privateJson({ quest: await questFor(captain) }); }
    return privateJson(await claimQuest(captain, body.claim));
  } catch (error) { return failure(error); }
}
