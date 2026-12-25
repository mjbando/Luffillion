import { NextRequest } from "next/server";
import { currentCaptain, failure, privateJson, RequestProblem } from "@/lib/account-server";
import { readStore } from "@/lib/stripe-server";

export const dynamic = "force-dynamic";

/** What this captain has bought. The shop asks again while a checkout page is open, so a purchase shows up by itself. */
export async function GET(req: NextRequest) {
  try {
    const captain = await currentCaptain(req);
    if (!captain) throw new RequestProblem(401, "Sign in to buy berries.");
    return privateJson(await readStore(captain.id));
  } catch (error) {
    return failure(error);
  }
}
