import { sql } from "drizzle-orm";
import { db } from "@/db";
import { ONE_OF_ONE, ownsCreatorCharacter } from "@/data/playable-characters";
import { CREATOR_FRUITS } from "./celestial-fruits";
import { QUEST_MODES, type CreatorPart } from "./creator-quest";
import type { RankedMatchState } from "./ranked-types";

type Tx = Pick<typeof db, "execute">;
interface Row extends Record<string, unknown> { fruit: boolean; skin: boolean; film: boolean; won: string[] }
/** The skin made for this captain that has to be earned, if there is one. */
export const questSkin = (username: string | null | undefined): string | null => { const key = username?.trim().toLowerCase(); return CREATOR_FRUITS.find((f) => ownsCreatorCharacter(f.skin, key))?.skin ?? null; };
const mustEarn = (id: string) => CREATOR_FRUITS.some((f) => f.skin === id && id in ONE_OF_ONE);

let ready: Promise<unknown> | null = null;
const ensure = () => (ready ??= db.execute(sql.raw(`
  CREATE TABLE IF NOT EXISTS creator_quests (
    account_id uuid PRIMARY KEY REFERENCES captain_accounts(id) ON DELETE CASCADE,
    started_at timestamptz NOT NULL DEFAULT now(),
    fruit_at timestamptz, skin_at timestamptz, film_at timestamptz,
    won text[] NOT NULL DEFAULT '{}'
  );
  ALTER TABLE creator_quests ENABLE ROW LEVEL SECURITY
`)).catch((e) => { ready = null; throw e; }));

/** Where they are. The first look starts it, so only what they do from then on counts. */
export async function startQuest(accountId: string): Promise<{ earned: CreatorPart[]; won: string[] }> {
  await ensure(); await db.execute(sql`INSERT INTO creator_quests (account_id) VALUES (${accountId}::uuid) ON CONFLICT DO NOTHING`); return readQuest(accountId);
}
async function readQuest(accountId: string): Promise<{ earned: CreatorPart[]; won: string[] }> {
  await ensure(); const { rows: [r] } = await db.execute<Row>(sql`SELECT fruit_at IS NOT NULL AS fruit, skin_at IS NOT NULL AS skin, film_at IS NOT NULL AS film, won FROM creator_quests WHERE account_id = ${accountId}::uuid`);
  return { earned: (["fruit", "skin", "film"] as const).filter((p) => r?.[p]), won: r?.won ?? [] };
}
/** The parts this captain has earned; nothing for anybody whose name isn't on them. */
export async function earnedParts(accountId: string, username: string | null | undefined): Promise<CreatorPart[]> { return questSkin(username) ? (await readQuest(accountId)).earned : []; }
/** Whether a one-of-one skin can be worn. The ones that aren't earned belong to their owner from the start. */
export async function wearsCreator(id: string, accountId: string, username: string | null | undefined): Promise<boolean> { const key = username?.trim().toLowerCase(); return ownsCreatorCharacter(id, key) && (!mustEarn(id) || (await earnedParts(accountId, key)).includes("skin")); }

/* These run inside other saves, so they never create anything: if the quest hasn't started there is nothing to move on. */
const begun = async (tx: Tx) => (await tx.execute<{ there: boolean }>(sql`SELECT to_regclass('public.creator_quests') IS NOT NULL AS there`)).rows[0]?.there === true;
/** They just gave a One in a Luffillion answer. It moves one step on, never two. */
export async function creatorFind(tx: Tx, accountId: string, username: string | null | undefined): Promise<void> {
  if (!questSkin(username) || !(await begun(tx))) return;
  await tx.execute(sql`UPDATE creator_quests SET film_at = CASE WHEN skin_at IS NOT NULL THEN coalesce(film_at, now()) END, fruit_at = coalesce(fruit_at, now()) WHERE account_id = ${accountId}::uuid`);
}
/** The battle a finished match was. Null when it ended before one was chosen. */
export const battleOf = (s: RankedMatchState) => s.gameMode ?? (s.vote ? null : "classic");
/** They just won a Ranked battle. */
export async function creatorWin(tx: Tx, accountId: string, username: string | null | undefined, mode: ReturnType<typeof battleOf>): Promise<void> {
  if (!mode || !questSkin(username) || !(await begun(tx))) return;
  const all = sql`(SELECT array_agg(DISTINCT m) FROM unnest(won || ${mode}::text) m)`, need = sql.join(QUEST_MODES.map((m) => sql`${m}`), sql`, `);
  await tx.execute(sql`UPDATE creator_quests SET won = ${all}, skin_at = CASE WHEN ${all} @> ARRAY[${need}]::text[] THEN now() END WHERE account_id = ${accountId}::uuid AND fruit_at IS NOT NULL AND skin_at IS NULL`);
}
