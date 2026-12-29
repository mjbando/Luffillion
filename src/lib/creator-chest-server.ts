import { sql } from "drizzle-orm";
import { db } from "@/db";
import { ownsCreatorCharacter } from "@/data/playable-characters";
import { CREATOR_FRUITS } from "./celestial-fruits";
import { ensureNotices } from "./raid-undo-server";
import type { Captain } from "./voyage";

const KIND = "creator-chest";
const skinOf = (captain: Pick<Captain, "username">) => CREATOR_FRUITS.find((f) => ownsCreatorCharacter(f.skin, captain.username.toLowerCase()))?.skin ?? null;

/** The chest a creator finds in Ranked, holding what was made for them. It waits until they have opened it. */
export async function creatorChestFor(captain: Pick<Captain, "id" | "username">): Promise<{ skin: string; accountId: string } | null> {
  const skin = skinOf(captain); if (!skin) return null;
  await ensureNotices(); const { rows } = await db.execute(sql`SELECT 1 FROM captain_notices WHERE account_id = ${captain.id}::uuid AND kind = ${KIND} AND seen_at IS NOT NULL`);
  return rows.length ? null : { skin, accountId: captain.id };
}
export async function openedCreatorChest(captain: Pick<Captain, "id" | "username">): Promise<void> {
  const skin = skinOf(captain); if (!skin) return;
  await ensureNotices(); await db.execute(sql`INSERT INTO captain_notices (account_id, kind, detail, seen_at) VALUES (${captain.id}::uuid, ${KIND}, ${skin}, now()) ON CONFLICT (account_id, kind) DO UPDATE SET seen_at = COALESCE(captain_notices.seen_at, now())`);
}
