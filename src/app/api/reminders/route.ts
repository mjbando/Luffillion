import { NextRequest } from "next/server";
import { currentCaptain, failure, guestId, privateJson, readMutation, RequestProblem } from "@/lib/account-server";
import { UPDATE_LIVE } from "@/lib/release";
import { readReminder, reminderKey, saveReminder } from "@/lib/reminders-server";

export const dynamic = "force-dynamic";
/** Hands out the key a browser needs, and remembers what it asked to be reminded of. */
export async function POST(req: NextRequest) {
  try {
    if (!UPDATE_LIVE) throw new RequestProblem(404, "Coming soon.");
    const body = await readMutation(req, 4096);
    if (body.action === "look") return privateJson({ key: await reminderKey(), choice: await readReminder(body.endpoint) });
    if (body.action !== "save") throw new RequestProblem(400, "Unknown action.");
    const captain = await currentCaptain(req), guest = guestId(req);
    return privateJson({ choice: await saveReminder({ accountId: captain?.id ?? null, playerId: captain ? `account:${captain.id}` : guest }, body) });
  } catch (err) { return failure(err); }
}
