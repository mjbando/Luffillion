import { after } from "next/server";
import { db } from "@/db";
import { solves } from "@/db/schema";
import { checkGuess, getQuestionById, suggestGuess, todayKey, warmQuestion } from "@/lib/daily";
import { isArchiveDay } from "@/lib/archive";
import { UPDATE_LIVE } from "@/lib/release";

export const dynamic = "force-dynamic";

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
  const question = getQuestionById(questionId, archiveDay ?? todayKey());
  if (!question) return Response.json({ error: "Invalid question." }, { status: 400 });
  if (body.warm === true) {
    warmQuestion(question);
    return Response.json({ ok: true });
  }
  if (!guess) return Response.json({ correct: false });

  const match = checkGuess(question, guess);
  if (!match) {
    // Slightly misspelled? Offer an auto-correct the player can accept.
    return Response.json({ correct: false, suggestion: suggestGuess(question, guess) });
  }

  if (archiveDay) return Response.json({ correct: true, name: match.name, tier: match.tier, points: match.points });

  // Record the "found by" stat after the response is sent, so the player sees the result without
  // waiting on the database.
  const dayKey = todayKey();
  after(async () => {
    try {
      await db.insert(solves).values({ dayKey, questionId: question.id, answer: match.name, tier: match.tier, points: match.points });
    } catch (error) {
      console.error("Could not record a solve.", error);
    }
  });

  return Response.json({ correct: true, name: match.name, tier: match.tier, points: match.points });
}
