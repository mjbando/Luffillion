import { NextRequest } from "next/server";
import { currentCaptain, failure, privateJson, readMutation, RequestProblem } from "@/lib/account-server";
import { badgeState, wearBadges } from "@/lib/badges-server";
import { ensureBattlePassTables, invalidateCosmeticCache } from "@/lib/battle-pass-server";
import { ensureSeasonReset, saveSeasonBadge } from "@/lib/season-reset-server";

export const dynamic = "force-dynamic";
async function me(req: NextRequest) { const c = await currentCaptain(req); if (!c) throw new RequestProblem(401, "Sign in to see your badges."); await ensureBattlePassTables(); await ensureSeasonReset(); return c.id; }
export async function GET(req: NextRequest) { try { return privateJson(await badgeState(await me(req))); } catch (err) { return failure(err); } }
/** { worn: [...] } changes which badges are on; { byName, onProfile } says where the season badge shows. */
export async function POST(req: NextRequest) {
  try {
    const id = await me(req), body = await readMutation(req, 512);
    let state = body.worn !== undefined ? await wearBadges(id, body.worn) : null;
    if (!state) { await saveSeasonBadge(id, body); state = await badgeState(id); }
    invalidateCosmeticCache(id); return privateJson(state);
  } catch (err) { return failure(err); }
}
