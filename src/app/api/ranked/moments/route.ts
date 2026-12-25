import { NextRequest } from "next/server";
import { and, eq, inArray } from "drizzle-orm";
import { db } from "@/db";
import { achievementUnlocks } from "@/db/schema";
import { currentCaptain, failure, privateJson } from "@/lib/account-server";
import { LEGENDARY_MOMENTS } from "@/lib/ranked-moments";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  try {
    const captain = await currentCaptain(req);
    const rows = captain ? await db.select({ id: achievementUnlocks.achievementId, at: achievementUnlocks.unlockedAt }).from(achievementUnlocks)
      .where(and(eq(achievementUnlocks.accountId, captain.id), inArray(achievementUnlocks.achievementId, LEGENDARY_MOMENTS.map((m) => m.id)))) : [];
    return privateJson({ moments: rows.map((r) => ({ id: r.id, at: r.at?.toISOString() ?? null })) });
  } catch (error) {
    return failure(error);
  }
}
