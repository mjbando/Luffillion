import { and, eq, sql } from "drizzle-orm";
import { db } from "@/db";
import { solves } from "@/db/schema";
import { getQuestionById, parseEntries, todayKey } from "@/lib/daily";
import { isArchiveDay } from "@/lib/archive";
import { UPDATE_LIVE } from "@/lib/release";
import { TIER_ORDER, type Tier } from "@/data/tiers";

export const dynamic = "force-dynamic";

const revealCache = new Map<string, { rows: { answer: string; found: number }[]; expiresAt: number }>();

// Returns every possible answer for one of today's questions, grouped by tier,
// with how many players have found each one. Called after a question is finished.
export async function GET(request: Request) {
  const url = new URL(request.url);
  const requested = url.searchParams.get("day");
  const day = UPDATE_LIVE && isArchiveDay(requested) ? requested : todayKey();
  const question = getQuestionById(url.searchParams.get("q") ?? "", day);
  if (!question) {
    return Response.json({ error: "Invalid question." }, { status: 400 });
  }

  const cacheKey = `${day}:${question.id}`;
  const now = Date.now();
  const hit = revealCache.get(cacheKey);
  let rows: { answer: string; found: number }[] = [];
  if (hit && now < hit.expiresAt) {
    rows = hit.rows;
  } else {
    try {
      rows = await db
        .select({ answer: solves.answer, found: sql<number>`count(*)::int` })
        .from(solves)
        .where(and(eq(solves.dayKey, day), eq(solves.questionId, question.id)))
        .groupBy(solves.answer);
      if (revealCache.size > 100) revealCache.clear();
      revealCache.set(cacheKey, { rows, expiresAt: now + 45_000 });
    } catch (err) {
      console.error("Reveal solve counts unavailable:", err);
    }
  }

  const foundMap = new Map(rows.map((r) => [r.answer, r.found]));
  const totalFound = rows.reduce((sum, r) => sum + r.found, 0);

  const tiers = Object.fromEntries(TIER_ORDER.map((t) => [t, [] as { name: string; points: number; found: number }[]])) as Record<
    Tier,
    { name: string; points: number; found: number }[]
  >;

  for (const entry of parseEntries(question)) {
    tiers[entry.tier].push({
      name: entry.name,
      points: entry.points,
      found: foundMap.get(entry.name) ?? 0,
    });
  }

  const total = TIER_ORDER.reduce((sum, t) => sum + tiers[t].length, 0);

  return Response.json({
    questionId: question.id,
    prompt: question.prompt,
    total,
    totalFound,
    tiers,
  });
}
