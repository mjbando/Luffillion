import { NextRequest } from "next/server";
import { currentCaptain, failure, privateJson, readMutation, RequestProblem } from "@/lib/account-server";
import { deckAction, readDecks, readPlunder, whyNoPlunder } from "@/lib/davy-deck-server";
import { UPDATE_LIVE } from "@/lib/release";

export const dynamic = "force-dynamic";

/** A captain's Davy Back crew: the packs waiting, their decks, and anybody they can still take. With ?match= only what one match left behind. */
export async function GET(req: NextRequest) {
  try {
    if (!UPDATE_LIVE) throw new RequestProblem(404, "Coming soon.");
    const captain = await currentCaptain(req); if (!captain) throw new RequestProblem(401, "Sign in to build a deck.");
    const match = req.nextUrl.searchParams.get("match");
    if (match) { const plunder = await readPlunder(captain.id, match); return privateJson({ plunder, ...(plunder ? {} : { why: await whyNoPlunder(captain.id, match) }) }); }
    return privateJson( await readDecks(captain.id));
  } catch (e) { return failure(e); }
}
export async function POST(req: NextRequest) {
  try {
    if (!UPDATE_LIVE) throw new RequestProblem(404, "Coming soon.");
    const captain = await currentCaptain(req); if (!captain) throw new RequestProblem(401, "Sign in to build a deck.");
    const body = await readMutation(req, 4096); if (body.accountId !== captain.id) throw new RequestProblem(409, "Your account changed. Reload before continuing.");
    return privateJson(await deckAction(captain.id, body));
  } catch (e) { return failure(e); }
}
