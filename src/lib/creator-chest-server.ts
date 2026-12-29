import { sql } from "drizzle-orm";
import { db } from "@/db";
import { CREATOR_PARTS, type CreatorPart, type CreatorQuest } from "./creator-quest";
import { questSkin, startQuest } from "./creator-quest-server";
import { ensureNotices } from "./raid-undo-server";
import type { VoteMode } from "./ranked-vote";
import type { Captain } from "./voyage";

const QUEST = "creator-quest", kindOf = (p: CreatorPart) => `creator-${p}`;
/** What a creator finds in Ranked: the three things they can earn, and a chest for each one earned, until it has been opened. */
export async function creatorFor(captain: Pick<Captain, "id" | "username">): Promise<{ quest: CreatorQuest | null; chest: { skin: string; accountId: string; part: CreatorPart; earned: CreatorPart[] } | null }> {
  const skin = questSkin(captain.username); if (!skin) return { quest: null, chest: null };
  await ensureNotices(); const [{ earned, won }, { rows }] = await Promise.all([startQuest(captain.id), db.execute<{ kind: string }>(sql`SELECT kind FROM captain_notices WHERE account_id = ${captain.id}::uuid AND kind LIKE 'creator-%' AND seen_at IS NOT NULL`)]);
  const opened = new Set(rows.map((r) => r.kind)), part = earned.find((p) => !opened.has(kindOf(p)));
  return { quest: { skin, accountId: captain.id, earned, won: won as VoteMode[], seen: opened.has(QUEST) }, chest: part ? { skin, accountId: captain.id, part, earned } : null };
}
/** Marks the invitation read, or one of the chests opened. Returns false when it is neither. */
export async function sawCreator(captain: Pick<Captain, "id" | "username">, kind: string): Promise<boolean> {
  if (kind !== QUEST && !CREATOR_PARTS.some((p) => kindOf(p.id) === kind)) return false; const skin = questSkin(captain.username); if (!skin) return true;
  await ensureNotices(); await db.execute(sql`INSERT INTO captain_notices (account_id, kind, detail, seen_at) VALUES (${captain.id}::uuid, ${kind}, ${skin}, now()) ON CONFLICT (account_id, kind) DO UPDATE SET seen_at = COALESCE(captain_notices.seen_at, now())`); return true;
}
