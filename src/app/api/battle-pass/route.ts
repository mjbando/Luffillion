import { reportRouteFailure, reportSlowRanked, reportSlowRoute } from "@/lib/route-diagnostics";
import { eq } from "drizzle-orm";
import { NextRequest } from "next/server";
import { db, pool } from "@/db";
import { accounts } from "@/db/schema";
import { currentCaptain, failure, privateJson, readMutation, RequestProblem } from "@/lib/account-server";
import { equipCharacter } from "@/lib/crew-server";
import {
  activateDoubleXpToken,
  activateDoubleRpToken,
  claimAllBattlePassRewards,
  claimBattlePassReward,
  consumeHintToken,
  equipBattlePassCosmetic,
  loadBattlePassState,
  peekHintUsage,
  reconcilePendingPayPalOrders,
  unlockPremiumBattlePass,
} from "@/lib/battle-pass-server";
import { achievementSeason } from "@/lib/achievement-season";
import type { CosmeticKind } from "@/data/battle-pass";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  const startedAt = performance.now();
  try {
    const captain = await currentCaptain(req);
    // Recovery and the normal read are independent. If recovery actually grants
    // a pass, reload after it commits so the response never shows stale ownership.
    const [state, recovered] = await Promise.all([
      loadBattlePassState(captain?.id ?? null),
      captain ? reconcilePendingPayPalOrders(captain.id) : Promise.resolve(false),
    ]);
    return privateJson(recovered && captain ? await loadBattlePassState(captain.id) : state);
  } catch (err) {
    if (!(err instanceof RequestProblem)) reportRouteFailure("battle-pass", err);
    return failure(err);
  } finally { reportSlowRoute("battle-pass", startedAt); }
}

export async function POST(req: NextRequest) {
  const start = performance.now();
  let authMs = 0;
  let rankedHint = false;
  try {
    const body = await readMutation(req, 8192);
    const authStart = performance.now();
    const captain = await currentCaptain(req);
    authMs = performance.now() - authStart;
    rankedHint = body.mode === "ranked" && body.action === "use_hint";
    if (!captain) throw new RequestProblem(401, "Sign in to use your pass items.");

    const action = String(body.action ?? "");

    if ((action === "claim" || action === "claim_all") && achievementSeason() === 2) throw new RequestProblem(410, "The Season 1 pass has ended. Anything you had left was added to your account.");
    if (action === "claim") {
      const level = Number(body.level);
      const track = body.track === "paid" ? "paid" : body.track === "free" ? "free" : null;
      if (!Number.isInteger(level) || !track) throw new RequestProblem(400, "Choose a valid reward to claim.");
      return privateJson(await claimBattlePassReward(captain.id, level, track));
    }

    if (action === "claim_all") {
      return privateJson(await claimAllBattlePassRewards(captain.id));
    }

    if (action === "equip") {
      const kind = String(body.kind ?? "");
      const itemId = String(body.itemId ?? "");
      if (kind === "character") {
        await equipCharacter(captain.id, itemId);
        return privateJson({ state: await loadBattlePassState(captain.id) });
      }
      if (!["name_color", "death_anim", "frame", "banner", "victory"].includes(kind)) {
        throw new RequestProblem(400, "Unknown cosmetic slot.");
      }
      return privateJson({ state: await equipBattlePassCosmetic(captain.id, kind as CosmeticKind, itemId) });
    }

    if (action === "activate_double_xp") {
      return privateJson({ state: await activateDoubleXpToken(captain.id) });
    }

    if (action === "activate_double_rp") {
      return privateJson({ state: await activateDoubleRpToken(captain.id) });
    }

    if (action === "peek_hint") {
      const mode = body.mode === "daily" || body.mode === "adventure" || body.mode === "ranked" ? body.mode : null;
      if (!mode) throw new RequestProblem(400, "Choose a valid game mode.");
      return privateJson(
        await peekHintUsage(captain.id, {
          mode,
          day: typeof body.day === "string" ? body.day : undefined,
          questionIndex: typeof body.questionIndex === "number" ? body.questionIndex : undefined,
          attemptId: typeof body.attemptId === "string" ? body.attemptId : undefined,
          matchId: typeof body.matchId === "string" ? body.matchId : undefined,
        }),
      );
    }

    if (action === "use_hint") {
      const mode = body.mode === "daily" || body.mode === "adventure" || body.mode === "ranked" ? body.mode : null;
      if (!mode) throw new RequestProblem(400, "Choose a valid game mode.");
      const excludeAnswers = Array.isArray(body.excludeAnswers)
        ? body.excludeAnswers.slice(0, 50).map((s) => String(s))
        : [];
      return privateJson(
        await consumeHintToken(captain.id, {
          mode,
          day: typeof body.day === "string" ? body.day : undefined,
          questionIndex: typeof body.questionIndex === "number" ? body.questionIndex : undefined,
          attemptId: typeof body.attemptId === "string" ? body.attemptId : undefined,
          matchId: typeof body.matchId === "string" ? body.matchId : undefined,
          excludeAnswers,
        }),
      );
    }

    if (action === "creator_grant") {
      if (captain.username.trim().toLowerCase() !== "luffy") {
        throw new RequestProblem(403, "Only the creator can grant Battle Passes directly.");
      }
      const targetUsername = typeof body.username === "string" && body.username.trim()
        ? body.username.trim().toLowerCase()
        : "luffy";
      const [target] = await db
        .select({ id: accounts.id, username: accounts.username })
        .from(accounts)
        .where(eq(accounts.usernameKey, targetUsername))
        .limit(1);
      if (!target) throw new RequestProblem(404, `Captain "${targetUsername}" not found.`);
      await unlockPremiumBattlePass(target.id, `creator:${target.id}`, "creator", 0, {
        grantedBy: captain.username,
      });
      return privateJson({
        grantedTo: target.username,
        state: await loadBattlePassState(captain.id),
      });
    }

    throw new RequestProblem(400, "Unknown Battle Pass action.");
  } catch (err) {
    return failure(err);
  } finally {
    if (rankedHint) reportSlowRanked("hint", start, authMs, pool.waitingCount);
  }
}
