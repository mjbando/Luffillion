import { sql } from "drizzle-orm";
import { db } from "@/db";
import { rewardChests } from "@/db/schema";
import { ONE_OF_ONE, ownsCreatorCharacter } from "@/data/playable-characters";
import { RequestProblem } from "./account-server";
import { CREATOR_FRUITS } from "./celestial-fruits";
import { QUEST_STOPS, questNext, questWaiting, stopOfPart, type CreatorPart, type CreatorQuest, type QuestEvent, type QuestState } from "./creator-quest";
import type { RankedMatchState } from "./ranked-types";
import type { ChestRollResult } from "./treasure-server";
import type { Captain } from "./voyage";

type Tx = Pick<typeof db, "execute">; type Who = Pick<Captain, "id" | "username">;
interface Row extends Record<string, unknown> { step: number; n: number; won: string[]; claimed: number[]; seen: boolean; boss: boolean }
/** The skin made for this captain that has to be earned, if there is one. */
export const questSkin = (username: string | null | undefined): string | null => { const key = username?.trim().toLowerCase(); return CREATOR_FRUITS.find((f) => ownsCreatorCharacter(f.skin, key))?.skin ?? null; };
const mustEarn = (id: string) => CREATOR_FRUITS.some((f) => f.skin === id && id in ONE_OF_ONE);

let ready: Promise<unknown> | null = null;
const ensure = () => (ready ??= db.execute(sql.raw(`
  CREATE TABLE IF NOT EXISTS creator_journeys (
    account_id uuid PRIMARY KEY REFERENCES captain_accounts(id) ON DELETE CASCADE,
    step smallint NOT NULL DEFAULT 0, n smallint NOT NULL DEFAULT 0,
    won text[] NOT NULL DEFAULT '{}', claimed smallint[] NOT NULL DEFAULT '{}', seen boolean NOT NULL DEFAULT false,
    started_at timestamptz NOT NULL DEFAULT now(), moved_at timestamptz NOT NULL DEFAULT now()
  );
  ALTER TABLE creator_journeys ADD COLUMN IF NOT EXISTS boss boolean NOT NULL DEFAULT false;
  ALTER TABLE creator_journeys ENABLE ROW LEVEL SECURITY
`)).catch((e) => { ready = null; throw e; }));
const tidy = (r: Row | undefined): QuestState => ({ step: Number(r?.step ?? 0), n: Number(r?.n ?? 0), won: r?.won ?? [], claimed: (r?.claimed ?? []).map(Number), boss: r?.boss === true });

/** The road as this captain sees it. Their first look starts it, so only what they do from then on counts. Null for everybody else. */
export async function questFor(captain: Who): Promise<CreatorQuest | null> {
  const skin = questSkin(captain.username); if (!skin) return null;
  await ensure(); await db.execute(sql`INSERT INTO creator_journeys (account_id) VALUES (${captain.id}::uuid) ON CONFLICT DO NOTHING`);
  // A raid boss beaten before the road was opened counts as well.
  if ((await db.execute<{ due: boolean }>(sql`SELECT NOT j.boss AND EXISTS (SELECT 1 FROM character_unlocks u WHERE u.account_id = j.account_id AND u.source = 'raid') AS due FROM creator_journeys j WHERE j.account_id = ${captain.id}::uuid`)).rows[0]?.due) await db.transaction((tx) => questEvent(tx, captain.id, captain.username, { is: "raid" }));
  const { rows: [r] } = await db.execute<Row>(sql`SELECT step, n, won, claimed, seen, boss FROM creator_journeys WHERE account_id = ${captain.id}::uuid`);
  return { ...tidy(r), skin, accountId: captain.id, seen: r?.seen === true };
}
export async function sawQuest(captain: Who): Promise<void> { if (!questSkin(captain.username)) return; await ensure(); await db.execute(sql`UPDATE creator_journeys SET seen = true WHERE account_id = ${captain.id}::uuid`); }
/** The parts this captain has collected; nothing for anybody whose name isn't on them. */
export async function earnedParts(accountId: string, username: string | null | undefined): Promise<CreatorPart[]> {
  if (!questSkin(username)) return []; await ensure();
  const { rows: [r] } = await db.execute<Row>(sql`SELECT step, n, won, claimed, boss FROM creator_journeys WHERE account_id = ${accountId}::uuid`), s = tidy(r); return (["fruit", "skin", "film"] as const).filter((p) => s.claimed.includes(stopOfPart(p)));
}
/** Whether a one-of-one skin can be worn. The ones that aren't earned belong to their owner from the start. */
export async function wearsCreator(id: string, accountId: string, username: string | null | undefined): Promise<boolean> { const key = username?.trim().toLowerCase(); return ownsCreatorCharacter(id, key) && (!mustEarn(id) || (await earnedParts(accountId, key)).includes("skin")); }

/** Something they did, told from inside the save it belongs to. It never creates anything: if the road hasn't been opened there is nothing to move on. */
export async function questEvent(tx: Tx, accountId: string, username: string | null | undefined, e: QuestEvent): Promise<void> {
  if (!questSkin(username) || (e.is === "answers" && !e.epic && !e.jack)) return;
  if ((await tx.execute<{ there: boolean }>(sql`SELECT to_regclass('public.creator_journeys') IS NOT NULL AS there`)).rows[0]?.there !== true) return;
  const { rows: [r] } = await tx.execute<Row>(sql`SELECT step, n, won, claimed, boss FROM creator_journeys WHERE account_id = ${accountId}::uuid FOR UPDATE`); if (!r) return;
  const was = tidy(r), now = questNext(was, e); if (now === was) return;
  await tx.execute(sql`UPDATE creator_journeys SET step = ${now.step}, n = ${now.n}, won = ${now.won.length ? sql`ARRAY[${sql.join(now.won.map((m) => sql`${m}`), sql`, `)}]::text[]` : sql`'{}'::text[]`}, boss = ${now.boss === true}, moved_at = now() WHERE account_id = ${accountId}::uuid`);
}
/** The battle a finished match was. Null when it ended before one was chosen. */
export const battleOf = (s: RankedMatchState) => s.gameMode ?? (s.vote ? null : "classic");

/** Collects the reward of one finished stop. A chest is opened on the spot; the rest becomes theirs. */
export async function claimQuest(captain: Who, stop: unknown): Promise<{ quest: CreatorQuest; coins?: number; result?: ChestRollResult }> {
  if (!questSkin(captain.username)) throw new RequestProblem(404, "Nothing here."); if (typeof stop !== "number" || !Number.isInteger(stop) || !QUEST_STOPS[stop]) throw new RequestProblem(400, "Unknown stop.");
  await ensure(); const { openRewardChest } = await import("./treasure-server"), reward = QUEST_STOPS[stop].reward;
  const got = await db.transaction(async (tx) => {
    // The account is locked first, as everywhere else.
    await tx.execute(sql`SELECT id FROM captain_accounts WHERE id = ${captain.id}::uuid FOR UPDATE`);
    const { rows: [r] } = await tx.execute<Row>(sql`SELECT step, n, won, claimed, boss FROM creator_journeys WHERE account_id = ${captain.id}::uuid FOR UPDATE`), s = tidy(r);
    if (stop >= s.step) throw new RequestProblem(403, `Finish stop ${stop + 1} first.`); if (!questWaiting(s).includes(stop)) throw new RequestProblem(409, "You already collected this one.");
    await tx.execute(sql`UPDATE creator_journeys SET claimed = array_append(claimed, ${stop}::smallint) WHERE account_id = ${captain.id}::uuid`); if (!("chest" in reward)) return null;
    const [row] = await tx.insert(rewardChests).values({ accountId: captain.id, chestRarity: reward.chest, source: "creator", ref: `stop-${stop + 1}` }).onConflictDoNothing().returning({ id: rewardChests.id });
    const out = row && await openRewardChest(tx, captain.id, row.id); if (!out || !out.chest) throw new RequestProblem(409, "You already collected this one."); return { coins: out.account.coins, result: out.chest };
  });
  return { quest: (await questFor(captain))!, ...(got ?? {}) };
}
