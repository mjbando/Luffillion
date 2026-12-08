import { NextRequest } from "next/server";
import { db } from "@/db";
import {
  checkAuthBudget,
  currentCaptain,
  failure,
  guestId,
  privateJson,
  readMutation,
  RequestProblem,
  rotateGuest,
  startSession,
} from "@/lib/account-server";
import {
  changeCaptainPassword,
  getCaptainRecoveryStatus,
  issuePersonalRecoveryKey,
  recoverAccountWithCode,
} from "@/lib/account-recovery-server";
import { evaluateAchievementsFor } from "@/lib/achievements-server";
import { todayKey } from "@/lib/daily";
import { ACCOUNT_MAINTENANCE, OVERFLOW_MAINTENANCE_MESSAGE } from "@/lib/release";
import { claimGuestVoyages, readCheckpoint } from "@/lib/voyage-server";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export async function GET(req: NextRequest) {
  try {
    if (ACCOUNT_MAINTENANCE) throw new RequestProblem(503, OVERFLOW_MAINTENANCE_MESSAGE);
    const captain = await currentCaptain(req);
    if (!captain) throw new RequestProblem(401, "Sign in to view your recovery key status.");
    const status = await getCaptainRecoveryStatus(captain.id);
    return privateJson(status);
  } catch (err) {
    return failure(err);
  }
}

export async function POST(req: NextRequest) {
  try {
    const body = await readMutation(req, 65536);
    if (ACCOUNT_MAINTENANCE) {
      throw new RequestProblem(503, OVERFLOW_MAINTENANCE_MESSAGE);
    }

    const action = typeof body.action === "string" ? body.action : "";

    if (action === "recover") {
      if (await currentCaptain(req)) {
        throw new RequestProblem(409, "Sign out before recovering another account.");
      }
      const username = typeof body.username === "string" ? body.username.trim() : "";
      if (!/^[a-zA-Z0-9][a-zA-Z0-9_-]{2,23}$/.test(username)) {
        throw new RequestProblem(
          400,
          "Use 3–24 letters, numbers, underscores or dashes. Start with a letter or number.",
        );
      }
      const recoveryCode = typeof body.recoveryCode === "string" ? body.recoveryCode : "";
      const newPassword = typeof body.newPassword === "string" ? body.newPassword : "";

      await checkAuthBudget(req, username.toLowerCase());

      const guest = body.includeGuest === true ? guestId(req) : null;
      const progress =
        guest &&
        body.progress &&
        typeof body.progress === "object" &&
        "day" in body.progress &&
        body.progress.day === todayKey()
          ? readCheckpoint(body.progress)
          : null;

      const recovered = await recoverAccountWithCode(username, recoveryCode, newPassword);
      const imported = guest ? await claimGuestVoyages(recovered.captain.id, guest, progress) : 0;
      if (imported > 0) {
        await evaluateAchievementsFor(db, recovered.captain.id).catch((e) =>
          console.error("imported voyage achievements on recover", e),
        );
      }

      const res = privateJson({
        captain: recovered.captain,
        imported,
        linkedGuest: !!guest,
        recoveryKey: recovered.recoveryKey,
        recoveryKeyHint: recovered.keyHint,
      });
      await startSession(req, res, recovered.captain.id);
      if (guest) rotateGuest(req, res);
      return res;
    }

    if (action === "generate_key") {
      const captain = await currentCaptain(req);
      if (!captain) throw new RequestProblem(401, "Sign in to manage your recovery key.");
      await checkAuthBudget(req, captain.username.toLowerCase());
      const issued = await issuePersonalRecoveryKey(captain.id);
      return privateJson({
        hasRecoveryKey: true,
        recoveryKey: issued.recoveryKey,
        keyHint: issued.keyHint,
        updatedAt: issued.updatedAt,
      });
    }

    if (action === "change_password") {
      const captain = await currentCaptain(req);
      if (!captain) throw new RequestProblem(401, "Sign in to change your password.");
      await checkAuthBudget(req, captain.username.toLowerCase());
      const currentPassword =
        typeof body.currentPassword === "string" ? body.currentPassword : "";
      const newPassword = typeof body.newPassword === "string" ? body.newPassword : "";
      await changeCaptainPassword(captain.id, currentPassword, newPassword);
      const res = privateJson({ ok: true, captain });
      await startSession(req, res, captain.id);
      return res;
    }

    throw new RequestProblem(400, "Unknown recovery action.");
  } catch (err) {
    return failure(err);
  }
}
