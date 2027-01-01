import { db } from "@/db";
import { ensureArenaTables } from "@/lib/arena-tables";
import { ensureBattlePassTables } from "@/lib/battle-pass-server";
import { ensureColosseumTables } from "@/lib/colosseum-server";
import { ensureDeckTables } from "@/lib/davy-deck-server";
import { ensureFruitTables } from "@/lib/fruit-tree-server";
import { ensureSeasonReset } from "@/lib/season-reset-server";
import { sql } from "drizzle-orm";

export const dynamic = "force-dynamic";

/** What people in a match, or about to be in one, ask for. Asking once loads the code behind each. */
const GETS = ["/api/ranked", "/api/battle-pass", "/api/ranked/fruits", "/api/ranked/deck", "/api/ranked/colosseum", "/ranked", "/"], POSTS = ["/api/ranked", "/api/ranked/arena"];
let warm: Promise<void> | null = null;

async function warmUp() {
  const quiet = (what: string) => (e: unknown) => console.error(`ready ${what}:`, e instanceof Error ? e.message : e);
  for (const [what, run] of [["season", ensureSeasonReset], ["pass", ensureBattlePassTables], ["colosseum", ensureColosseumTables], ["decks", ensureDeckTables], ["fruits", ensureFruitTables], ["arena", ensureArenaTables]] as const) await Promise.resolve(run()).catch(quiet(what));
  const at = `http://127.0.0.1:${process.env.PORT || 8080}`, ask = (path: string, init?: RequestInit) => fetch(at + path, { ...init, cache: "no-store", signal: AbortSignal.timeout(8_000) }).then((r) => r.arrayBuffer()).catch(quiet(path));
  for (const p of GETS) await ask(p);
  // Nobody is signed in here, so these are turned away before they can change anything.
  for (const p of POSTS) await ask(p, { method: "POST", headers: { "Content-Type": "application/json" }, body: "{}" });
  // A few open connections, so the first rush of players doesn't wait for them.
  await Promise.all(Array.from({ length: 8 }, () => db.execute(sql`select 1`))).catch(quiet("connections"));
}

/**
 * Railway's health check. A new version gets no players until this answers, and the old one keeps serving until then, so
 * putting one live never interrupts a battle. Railway keeps asking
 * afterwards and restarts a server that stops answering, so once warm this never waits for anything, the database included.
 */
export async function GET() {
  await (warm ??= Promise.race([warmUp(), new Promise<void>((ok) => setTimeout(ok, 45_000))]));
  return Response.json({ ready: true }, { headers: { "Cache-Control": "no-store" } });
}
