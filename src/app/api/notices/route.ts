import { NextRequest } from "next/server";
import { currentCaptain, failure, privateJson, readMutation, RequestProblem } from "@/lib/account-server";
import { ensureBalance } from "@/lib/balance-server";
import { creatorChestFor, openedCreatorChest } from "@/lib/creator-chest-server";
import { noticeFor, seenNotice } from "@/lib/raid-undo-server";

export const dynamic = "force-dynamic";

/** A note waiting for this captain, if there is one. */
export async function GET(req: NextRequest) {
  try { ensureBalance(); const captain = await currentCaptain(req); return privateJson({ notice: captain ? await noticeFor(captain.id) : null, creatorChest: captain ? await creatorChestFor(captain) : null }); } catch (error) { return failure(error); }
}
export async function POST(req: NextRequest) {
  try {
    const captain = await currentCaptain(req); if (!captain) throw new RequestProblem(401, "Sign in first.");
    const body = await readMutation(req, 512); if (typeof body.seen !== "string") throw new RequestProblem(400, "Unknown note.");
    if (body.seen === "creator-chest") { await openedCreatorChest(captain); return privateJson({ creatorChest: null }); }
    await seenNotice(captain.id, body.seen.slice(0, 32)); return privateJson({ notice: null });
  } catch (error) { return failure(error); }
}
