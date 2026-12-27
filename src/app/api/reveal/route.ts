import { eq, sql } from "drizzle-orm";
import { db } from "@/db";
import { solves } from "@/db/schema";
import { getDailyRun, getQuestionById, isUpcomingQuestion, parseEntries, todayKey } from "@/lib/daily";
import { isArchiveDay } from "@/lib/archive";
import { UPDATE_LIVE } from "@/lib/release";
import { TIER_ORDER, type Tier } from "@/data/tiers";
import type { Question } from "@/data/questions";

export const dynamic = "force-dynamic";

const revealDayCache = new Map<string, { byQuestion: Map<string, Map<string, number>>; expiresAt: number }>();

async function getDaySolveCounts(day: string): Promise<Map<string, Map<string, number>>> {
  const now = Date.now();
  const hit = revealDayCache.get(day);
  if (hit && now < hit.expiresAt) return hit.byQuestion;

  const byQuestion = new Map<string, Map<string, number>>();
  try {
    const rows = await db
      .select({ questionId: solves.questionId, answer: solves.answer, found: sql<number>`count(*)::int` })
      .from(solves)
      .where(eq(solves.dayKey, day))
      .groupBy(solves.questionId, solves.answer);
    for (const r of rows) {
      let qMap = byQuestion.get(r.questionId);
      if (!qMap) {
        qMap = new Map<string, number>();
        byQuestion.set(r.questionId, qMap);
      }
      qMap.set(r.answer, r.found);
    }
    if (revealDayCache.size > 30) revealDayCache.clear();
    revealDayCache.set(day, { byQuestion, expiresAt: now + 45_000 });
  } catch (err) {
    console.error("Reveal solve counts unavailable:", err);
  }
  return byQuestion;
}

function formatQuestionReveal(question: Question, foundMap: Map<string, number>) {
  let totalFound = 0;
  for (const n of foundMap.values()) totalFound += n;
  const tiers = Object.fromEntries(TIER_ORDER.map((t) => [t, [] as { name: string; points: number; found: number }[]])) as Record<
    Tier,
    { name: string; points: number; found: number }[]
  >;
  for (const entry of parseEntries(question)) {
    (tiers[entry.tier] ??= []).push({
      name: entry.name,
      points: entry.points,
      found: foundMap.get(entry.name) ?? 0,
    });
  }
  const total = Object.values(tiers).reduce((sum, entries) => sum + entries.length, 0);
  return {
    questionId: question.id,
    prompt: question.prompt,
    total,
    totalFound,
    tiers,
  };
}

// Returns every possible answer for today's questions (all 7 at once when ?all=1, or a single ?q=...),
// grouped by tier with how many players have found each one.
export async function GET(request: Request) {
  const url = new URL(request.url);
  const requested = url.searchParams.get("day");
  const day = UPDATE_LIVE && isArchiveDay(requested) ? requested : todayKey();

  if (url.searchParams.get("all") === "1") {
    const byQuestion = await getDaySolveCounts(day);
    const items = getDailyRun(day).map((q) => formatQuestionReveal(q, byQuestion.get(q.id) ?? new Map()));
    return Response.json({ day, items });
  }

  const id = url.searchParams.get("q") ?? "";
  const question = isUpcomingQuestion(id) ? undefined : getQuestionById(id, day);
  if (!question) {
    return Response.json({ error: "Invalid question." }, { status: 400 });
  }

  const byQuestion = await getDaySolveCounts(day);
  return Response.json(formatQuestionReveal(question, byQuestion.get(question.id) ?? new Map()));
}
