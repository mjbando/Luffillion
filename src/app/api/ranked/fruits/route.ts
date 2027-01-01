import { NextRequest } from "next/server";
import { currentCaptain, failure, privateJson, readMutation, RequestProblem } from "@/lib/account-server";
import { ensureBattlePassTables, wonFruits } from "@/lib/battle-pass-server";
import { readSun, readTree, treeAction } from "@/lib/fruit-tree-server";
import { UPDATE_LIVE } from "@/lib/release";
import type { TreeState } from "@/lib/fruit-tree";

export const dynamic = "force-dynamic";

/** The tree, with the fruits this captain won somewhere else beside it. */
const withWon = async (id: string, state: TreeState): Promise<TreeState> => { await ensureBattlePassTables(); return { ...state, won: await wonFruits(id) }; };

/** A captain's devil fruits and the tree they grow on. With ?match= only the sunlight one match gave. */
export async function GET(req: NextRequest) {
  try {
    if (!UPDATE_LIVE) throw new RequestProblem(404, "Coming soon.");
    const captain = await currentCaptain(req); if (!captain) throw new RequestProblem(401, "Sign in to see your devil fruits.");
    const match = req.nextUrl.searchParams.get("match");
    return privateJson(match ? { sun: await readSun(captain.id, match) } : await withWon(captain.id, await readTree(captain.id)));
  } catch (e) { return failure(e); }
}
export async function POST(req: NextRequest) {
  try {
    if (!UPDATE_LIVE) throw new RequestProblem(404, "Coming soon.");
    const captain = await currentCaptain(req); if (!captain) throw new RequestProblem(401, "Sign in to see your devil fruits.");
    const body = await readMutation(req, 4096); if (body.accountId !== captain.id) throw new RequestProblem(409, "Your account changed. Reload before continuing.");
    return privateJson(await withWon(captain.id, await treeAction(captain.id, body)));
  } catch (e) { return failure(e); }
}
