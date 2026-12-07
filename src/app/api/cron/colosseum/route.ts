import { NextRequest } from "next/server";
import { readColosseum } from "@/lib/colosseum-server";
import { failure, privateJson, RequestProblem } from "@/lib/account-server";

// Invoke from a reliable external scheduler. Lobby reads are a second, lazy trigger.
export const dynamic = "force-dynamic";
export async function GET(req: NextRequest) {
  try {
    if (!process.env.CRON_SECRET || req.headers.get("authorization") !== `Bearer ${process.env.CRON_SECRET}`)
      throw new RequestProblem(401, "Unauthorized");
    return privateJson(await readColosseum(null, false));
  } catch (err) { return failure(err); }
}
