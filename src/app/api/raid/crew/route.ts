import { NextRequest } from "next/server";
import { currentCaptain, failure, privateJson, readMutation, RequestProblem } from "@/lib/account-server";
import { raidCrew } from "@/lib/raid-crew-server";

export const dynamic = "force-dynamic";

/** The minute before a raid, and the line between the captains who go in together. */
export async function POST(req: NextRequest) {
  try {
    const captain = await currentCaptain(req);
    if (!captain) throw new RequestProblem(401, "Sign in to fight Imu.");
    return privateJson(await raidCrew(captain.id, captain.username, await readMutation(req, 16_384)));
  } catch (error) { return failure(error); }
}
