import { eq, lt, sql } from "drizzle-orm";
import type { db } from "@/db";
import { sitePresence } from "@/db/schema";

type Executor = Parameters<Parameters<typeof db.transaction>[0]>[0] | typeof db;

/** Real uninflated visitor count (0 artificial baseline). */
export const ONLINE_BASE = 0;
/** A visitor counts as online for this long after their last heartbeat (pages ping every 90 s). */
export const PRESENCE_WINDOW_MS = 180_000;

let cachedPresence: {
  captains: number;
  guests: number;
  total: number;
  expiresAt: number;
} | null = null;

export async function touchPresence(tx: Executor, visitorKey: string, clearGuestKey?: string | null) {
  const now = new Date();
  await tx.insert(sitePresence).values({ visitorKey, lastSeenAt: now })
    .onConflictDoUpdate({ target: sitePresence.visitorKey, set: { lastSeenAt: now } });
  if (clearGuestKey) {
    await tx.delete(sitePresence).where(eq(sitePresence.visitorKey, clearGuestKey));
  }
  // Occasionally sweep visitors who left long ago so the table stays small.
  if (Math.random() < 0.02) {
    await tx.delete(sitePresence).where(lt(sitePresence.lastSeenAt, new Date(now.getTime() - 86_400_000)));
  }
}

/**
 * Single source of truth for real-time online counts across Ranked Lobby and Creator Analytics:
 * deduplicates signed-in captains across `site_presence` (`a:<uuid>`) and `ranked_profiles.last_seen_at`,
 * plus active anonymous guest sessions (`g:<uuid>`), with zero artificial baseline padding.
 */
export async function getAccuratePresenceCounts(
  tx: Executor,
  forceFresh = false,
): Promise<{ captains: number; guests: number; total: number }> {
  const now = Date.now();
  if (!forceFresh && cachedPresence && now < cachedPresence.expiresAt) {
    return {
      captains: cachedPresence.captains,
      guests: cachedPresence.guests,
      total: cachedPresence.total,
    };
  }
  const cutoff = new Date(now - PRESENCE_WINDOW_MS);
  const res = await tx.execute<{ captains_n: number; guests_n: number }>(sql`
    WITH active_captains AS (
      SELECT substring(sp.visitor_key FROM 3)::uuid AS id
      FROM site_presence sp
      JOIN captain_accounts ca ON ca.id = substring(sp.visitor_key FROM 3)::uuid
      WHERE sp.visitor_key LIKE 'a:%'
        AND sp.visitor_key ~ '^a:[0-9a-fA-F-]{36}$'
        AND sp.last_seen_at > ${cutoff}
        AND ca.username_key NOT LIKE '~%'
      UNION
      SELECT rp.account_id AS id
      FROM ranked_profiles rp
      JOIN captain_accounts ca ON ca.id = rp.account_id
      WHERE rp.last_seen_at > ${cutoff}
        AND ca.username_key NOT LIKE '~%'
    )
    SELECT
      (SELECT count(*)::int FROM active_captains) AS captains_n,
      (SELECT count(*)::int FROM site_presence WHERE visitor_key LIKE 'g:%' AND last_seen_at > ${cutoff}) AS guests_n
  `);
  const captains = res.rows[0]?.captains_n ?? 0;
  const guests = res.rows[0]?.guests_n ?? 0;
  const total = ONLINE_BASE + captains + guests;
  cachedPresence = { captains, guests, total, expiresAt: now + 5_000 };
  return { captains, guests, total };
}

export async function onlineCaptains(tx: Executor): Promise<number> {
  const counts = await getAccuratePresenceCounts(tx);
  return counts.total;
}
