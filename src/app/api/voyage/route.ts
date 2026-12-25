import { NextRequest } from "next/server";
import { currentCaptain, failure, privateJson, readMutation, RequestProblem } from "@/lib/account-server";
import { finishLevel, loadVoyage, nextVoyage, startLevel, voyageHint, voyageProgress } from "@/lib/lost-voyage-server";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  try {
    const captain = await currentCaptain(req);
    if (!captain) return privateJson({ signedIn: false });
    if (req.nextUrl.searchParams.get("log") === "1") return privateJson({ signedIn: true, ...(await voyageProgress(captain.id)) });
    return privateJson({ signedIn: true, ...(await loadVoyage(captain.id)) });
  } catch (error) { return failure(error); }
}
export async function POST(req: NextRequest) {
  try {
    const captain = await currentCaptain(req);
    if (!captain) throw new RequestProblem(401, "Sign in to save your voyage.");
    const body = await readMutation(req, 256 * 1024);
    if (body.action === "start") return privateJson(await startLevel(captain.id, body.level));
    if (body.action === "finish") return privateJson(await finishLevel(captain.id, body));
    if (body.action === "again") return privateJson(await nextVoyage(captain.id));
    if (body.action === "hint") return privateJson(await voyageHint(captain.id, body.run));
    throw new RequestProblem(400, "Unknown voyage action.");
  } catch (error) { return failure(error); }
}
