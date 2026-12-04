import { NextRequest } from "next/server";
import { currentCaptain, failure, privateJson, readMutation, RequestProblem } from "@/lib/account-server";
import { createPayPalBattlePassOrder } from "@/lib/battle-pass-server";

export const dynamic = "force-dynamic";

function resolvePublicOrigin(req: NextRequest): string {
  const proto = req.headers.get("x-forwarded-proto")?.split(",")[0].trim() || req.nextUrl.protocol.replace(":", "") || "https";
  const host = req.headers.get("x-forwarded-host")?.split(",")[0].trim() || req.headers.get("host") || req.nextUrl.host;
  return `${proto}://${host}`;
}

export async function POST(req: NextRequest) {
  try {
    const body = await readMutation(req, 2048);
    const captain = await currentCaptain(req);
    if (!captain) {
      throw new RequestProblem(401, "Sign in to your Captain's Log before purchasing the Season 1 Battle Pass.");
    }
    const returnPath = typeof body.returnPath === "string" ? body.returnPath : "/";
    const order = await createPayPalBattlePassOrder(captain.id, resolvePublicOrigin(req), returnPath);
    return privateJson(order);
  } catch (err) {
    return failure(err);
  }
}
