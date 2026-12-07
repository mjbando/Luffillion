import { NextRequest } from "next/server";
import { db } from "@/db";
import { currentCaptain, ensureGuest, failure, guestId, privateJson, RequestProblem } from "@/lib/account-server";
import { touchPresence } from "@/lib/presence-server";
import { DEFAULT_BAN_POPUP_MESSAGE, getRankedBanInfo } from "@/lib/ranked-moderation-server";
import { UPDATE_LIVE } from "@/lib/release";

export const dynamic = "force-dynamic";

/** Heartbeat from any open page: marks this visitor (account or guest device) as on the site. */
export async function POST(req: NextRequest) {
  try {
    if (!UPDATE_LIVE) throw new RequestProblem(404, "Coming soon.");
    const captain = await currentCaptain(req);
    if (captain) {
      const priorGuest = guestId(req);
      const [, ban] = await Promise.all([
        touchPresence(db, `a:${captain.id}`, priorGuest ? `g:${priorGuest}` : null),
        getRankedBanInfo(captain.id, false, captain.username),
      ]);
      return privateJson({
        ok: true,
        ban: ban.banned
          ? {
              username: captain.username,
              message: ban.reason || DEFAULT_BAN_POPUP_MESSAGE,
              bannedAt: ban.bannedAt?.toISOString() ?? null,
            }
          : null,
      });
    }
    const res = privateJson({ ok: true, ban: null });
    const gid = ensureGuest(req, res);
    await touchPresence(db, `g:${gid}`);
    return res;
  } catch (err) {
    if (err instanceof RequestProblem) return failure(err);
    const res = privateJson({ ok: true, ban: null });
    ensureGuest(req, res);
    return res;
  }
}
