import { questionHintWithoutAnswers } from "@/lib/question-hint";
import { NextRequest } from "next/server";
import { getDailyRun, msUntilNextDay, tierCounts, todayKey } from "@/lib/daily";
import { QUESTION_SECONDS, MAX_POINTS } from "@/data/tiers";
import { currentCaptain, ensureGuest, failure, guestId, privateJson, RequestProblem, SESSION } from "@/lib/account-server";
import { archiveSave, dailySave, ownerOf } from "@/lib/voyage-server";
import { isArchiveDay } from "@/lib/archive";
import { UPDATE_LIVE } from "@/lib/release";

import { loadAchievementsForDailyLoad } from "@/lib/achievements-server";
import { equippedCharacterFor } from "@/lib/crew-server";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  try {
    const now = new Date();
    const requested = req.nextUrl.searchParams.get("day");
    // Archive replay of a past day: captains only, never touches today's save or leaderboards.
    if (requested) {
      if (!UPDATE_LIVE) throw new RequestProblem(404, "Coming soon.");
      const captain = await currentCaptain(req);
      if (!captain) throw new RequestProblem(401, "Sign in to replay past voyages.");
      if (!isArchiveDay(requested, now)) throw new RequestProblem(400, "That voyage isn't in the archive.");
      const [save, equippedCharacter] = await Promise.all([
        archiveSave(requested, captain.id),
        equippedCharacterFor(captain.id),
      ]);
      const questions = getDailyRun(requested).map((q, index) => ({ index, id: q.id, prompt: q.prompt, hint: questionHintWithoutAnswers(q), counts: tierCounts(q) }));
      return privateJson({ day: requested, runId: `archive:${requested}`, archive: true, questions, seconds: QUESTION_SECONDS, maxPoints: MAX_POINTS,
        serverNow: now.getTime(), nextRunInMs: msUntilNextDay(now), captain, equippedCharacter,
        newlyUnlocked: [], finished: save.finished, replayed: save.replayed, checkpoint: null });
    }
    const day = todayKey(now);
    const questions = getDailyRun(day).map((q, index) => ({ index, id: q.id, prompt: q.prompt, hint: questionHintWithoutAnswers(q), counts: tierCounts(q) }));
    let captain = null;
    let equippedCharacter = "luffy";
    let newlyUnlocked: string[] = [];
    let save: Awaited<ReturnType<typeof dailySave>> = { finished: null, checkpoint: null };
    const hasSessionCookie = Boolean(req.cookies.get(SESSION)?.value);
    try {
      captain = await currentCaptain(req);
      if (captain) {
        const [charId, savedRun, awards] = await Promise.all([
          equippedCharacterFor(captain.id),
          dailySave(day, ownerOf(captain.id, guestId(req))),
          loadAchievementsForDailyLoad(captain.id),
        ]);
        equippedCharacter = charId;
        save = savedRun;
        newlyUnlocked = awards.newlyUnlocked;
      } else {
        save = await dailySave(day, ownerOf(null, guestId(req)));
      }
    } catch (dbErr) {
      // Never silently downgrade a signed-in captain to logged-out guest on a transient DB hiccup;
      // let the client's retry loop re-request so their account & checkpoint stay intact.
      if (hasSessionCookie) throw dbErr;
      console.error("Daily logbook unavailable; serving local-fallback voyage:", dbErr);
    }
    // Only the current player's submitted answers are included, never the answer bank.
    const res = privateJson({ day, runId: day, questions, seconds: QUESTION_SECONDS, maxPoints: MAX_POINTS,
      serverNow: now.getTime(), nextRunInMs: msUntilNextDay(now), captain, equippedCharacter, newlyUnlocked, ...save });
    ensureGuest(req, res);
    return res;
  } catch (err) { return failure(err); }
}
