import { NextRequest } from "next/server";
import { currentCaptain, failure, privateJson, readMutation, RequestProblem } from "@/lib/account-server";
import { readSeasonPrize, requestSeasonSkin } from "@/lib/season-prize-server";

export const dynamic = "force-dynamic";
export async function GET(req: NextRequest) {
  try {
    const captain = await currentCaptain(req);
    return privateJson(await readSeasonPrize(captain?.id ?? null, captain?.username ?? null));
  } catch (err) { return failure(err); }
}
export async function POST(req: NextRequest) {
  try {
    const captain = await currentCaptain(req);
    if (!captain) throw new RequestProblem(401, "Sign in to request your champion skin.");
    const body = await readMutation(req, 4096);
    await requestSeasonSkin(captain.id, typeof body.description === "string" ? { kind: "character", name: body.description, from: "Not given", notes: "" } : body);
    return privateJson(await readSeasonPrize(captain.id, captain.username));
  } catch (err) { return failure(err); }
}
