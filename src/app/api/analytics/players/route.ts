import { NextRequest } from "next/server";
import { currentCaptain, failure, privateJson, RequestProblem } from "@/lib/account-server";
import { isCodeCreator } from "@/lib/codes-server";
import { inspectPlayer, searchPlayers } from "@/lib/player-lookup-server";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  try {
    const captain = await currentCaptain(req);
    if (!captain || !(await isCodeCreator(captain.id))) throw new RequestProblem(403, "Only captain luffy can view player accounts.");
    const id = req.nextUrl.searchParams.get("id");
    if (id) return privateJson({ player: await inspectPlayer(id) });
    const matches = await searchPlayers(req.nextUrl.searchParams.get("q") ?? "");
    return privateJson({ players: matches.slice(0, 20), hasMore: matches.length > 20 });
  } catch (error) { return failure(error); }
}
