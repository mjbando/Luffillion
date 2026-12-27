import { after } from "next/server";
import { db } from "@/db";
import { solves } from "@/db/schema";
import { acceptGuess, getDailyRun, getQuestionById, isUpcomingQuestion, suggestGuess, todayKey, warmQuestion } from "@/lib/daily";
import { isArchiveDay } from "@/lib/archive";
import { UPDATE_LIVE } from "@/lib/release";

export const dynamic = "force-dynamic";

type PendingSolve = typeof solves.$inferInsert;
const pendingSolves: PendingSolve[] = [];
let flushScheduled = false;
let warmedDay = "";

function ensureTodayWarmed(day: string) {
  if (warmedDay === day) return;
  warmedDay = day;
  for (const q of getDailyRun(day)) warmQuestion(q);
}

async function flushSolves() {
  if (!pendingSolves.length) return;
  const batch = pendingSolves.splice(0, 200);
  try {
    await db.insert(solves).values(batch);
  } catch (error) {
    console.error("Could not record solve batch.", error);
  }
}

interface GuessBody {
  questionId?: unknown;
  guess?: unknown;
  /** Set when replaying a past day from the Archive. */
  day?: unknown;
  /** Sent when a question comes up: wakes the server and builds the answer index before the first guess. */
  warm?: unknown;
}

export async function POST(request: Request) {
  let body: GuessBody;
  try {
    body = (await request.json()) as GuessBody;
  } catch {
    return Response.json({ error: "Invalid JSON body." }, { status: 400 });
  }

  const questionId = typeof body.questionId === "string" ? body.questionId : "";
  const guess = typeof body.guess === "string" ? body.guess.trim().slice(0, 80) : "";
  // Archive replays never count toward the day's "found by" stats.
  const archiveDay = UPDATE_LIVE && body.day != null ? (isArchiveDay(body.day) ? body.day : null) : undefined;
  if (archiveDay === null) return Response.json({ error: "That voyage isn't in the archive." }, { status: 400 });
  const today = todayKey();
  if (!archiveDay) ensureTodayWarmed(today);
  const question = isUpcomingQuestion(questionId, today) ? undefined : getQuestionById(questionId, archiveDay ?? today);
  if (!question) return Response.json({ error: "Invalid question." }, { status: 400 });
  if (body.warm === true) {
    warmQuestion(question);
    return Response.json({ ok: true });
  }
  if (!guess) return Response.json({ correct: false });

  const match = acceptGuess(question, guess);
  if (!match) {
    // Further off than a slight misspelling (those already count)? Offer an auto-correct the player can accept.
    return Response.json({ correct: false, suggestion: suggestGuess(question, guess) });
  }

  if (archiveDay) return Response.json({ correct: true, name: match.name, tier: match.tier, points: match.points });

  // Coalesce "found by" stat writes into batched multi-row inserts after responding,
  // preventing pool contention during midnight rollover spikes.
  pendingSolves.push({ dayKey: today, questionId: question.id, answer: match.name, tier: match.tier, points: match.points });
  if (pendingSolves.length >= 40) {
    after(flushSolves);
  } else if (!flushScheduled) {
    flushScheduled = true;
    after(async () => {
      await new Promise((r) => setTimeout(r, 1200));
      flushScheduled = false;
      await flushSolves();
    });
  }

  return Response.json({ correct: true, name: match.name, tier: match.tier, points: match.points });
}
