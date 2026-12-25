import { timingSafeEqual } from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import { Pool, type PoolClient } from "pg";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";
export const maxDuration = 60;

const TABLES_IN_ORDER = [
  "captain_accounts",
  "solves",
  "captain_sessions",
  "captain_auth_windows",
  "voyage_checkpoints",
  "runs",
  "archive_runs",
  "bounties",
  "bounty_gains",
  "achievement_unlocks",
  "character_unlocks",
  "treasure_chest_openings",
  "reward_chests",
  "coin_ledger",
  "coin_backfill_migrations",
  "adventure_progress",
  "adventure_clears",
  "adventure_attempts",
  "ranked_profiles",
  "ranked_season_records",
  "ranked_challenges",
  "ranked_matches",
  "ranked_daily_honors",
  "ranked_friends",
  "site_presence",
  "player_reports",
  "fair_play_reviews",
  "redeem_codes",
  "code_redemptions",
] as const;

function makePool(rawUrl: string): Pool {
  const isLocal = rawUrl.includes("127.0.0.1") || rawUrl.includes("localhost");
  let connectionString = rawUrl;
  if (!isLocal) {
    try {
      const parsed = new URL(rawUrl);
      parsed.searchParams.delete("sslmode");
      parsed.searchParams.delete("supa");
      connectionString = parsed.toString();
    } catch {
      connectionString = rawUrl;
    }
  }
  return new Pool({
    connectionString,
    ...(isLocal ? {} : { ssl: { rejectUnauthorized: false } }),
    max: 2,
    connectionTimeoutMillis: 15_000,
    idleTimeoutMillis: 10_000,
  });
}

function safeEqual(a: string, b: string): boolean {
  const ba = Buffer.from(a);
  const bb = Buffer.from(b);
  return ba.length === bb.length && timingSafeEqual(ba, bb);
}

async function getTableColumns(client: PoolClient, table: string): Promise<Map<string, string>> {
  const res = await client.query<{ column_name: string; data_type: string }>(
    `SELECT column_name, data_type
     FROM information_schema.columns
     WHERE table_schema = 'public' AND table_name = $1
     ORDER BY ordinal_position`,
    [table]
  );
  const map = new Map<string, string>();
  for (const row of res.rows) map.set(row.column_name, row.data_type);
  return map;
}

export async function GET(req: NextRequest) {
  const neonUrl = process.env.NEON_OLD_DATABASE_URL?.trim();
  const supabaseUrl = (process.env.DATABASE_URL || process.env.POSTGRES_URL)?.trim();
  const secret = process.env.MIGRATION_SECRET?.trim();

  // Completely inert (404) unless explicitly armed in Vercel Environment Variables.
  if (!neonUrl || !supabaseUrl || !secret || secret.length < 6) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }

  const provided = req.nextUrl.searchParams.get("key")?.trim() ?? "";
  if (!provided || !safeEqual(provided, secret)) {
    return NextResponse.json({ ok: false, error: "Invalid or missing ?key= parameter." }, { status: 401 });
  }

  if (neonUrl === supabaseUrl) {
    return NextResponse.json(
      { ok: false, error: "NEON_OLD_DATABASE_URL and DATABASE_URL are identical. Point NEON_OLD_DATABASE_URL to Neon and DATABASE_URL to Supabase." },
      { status: 400 }
    );
  }

  const srcPool = makePool(neonUrl);
  const dstPool = makePool(supabaseUrl);

  const summary: Record<string, { neonRows: number; insertedOrKept: number }> = {};

  try {
    const src = await srcPool.connect();
    const dst = await dstPool.connect();
    try {
      // Check if solves were already migrated once so refreshing this URL never duplicates solves.
      const markerCheck = await dst.query(
        `SELECT 1 FROM coin_backfill_migrations WHERE migration_key = 'neon_to_supabase_solves_v1' LIMIT 1`
      );
      const solvesAlreadyMigrated = (markerCheck.rowCount ?? 0) > 0;

      for (const table of TABLES_IN_ORDER) {
        const srcCols = await getTableColumns(src, table);
        const dstCols = await getTableColumns(dst, table);
        if (srcCols.size === 0 || dstCols.size === 0) {
          summary[table] = { neonRows: 0, insertedOrKept: 0 };
          continue;
        }

        if (table === "solves" && solvesAlreadyMigrated) {
          const c = await src.query<{ n: number }>(`SELECT count(*)::int AS n FROM solves`);
          summary[table] = { neonRows: c.rows[0]?.n ?? 0, insertedOrKept: 0 };
          continue;
        }

        // Resolve any colliding username_key in captain_accounts created during the brief pre-migration window
        // so 100% of Neon accounts keep their original UUIDs, usernames, passwords, and foreign-key links.
        if (table === "captain_accounts") {
          const neonAccounts = await src.query<{ id: string; username_key: string }>(
            `SELECT id, username_key FROM captain_accounts`
          );
          const supAccounts = await dst.query<{ id: string; username_key: string }>(
            `SELECT id, username_key FROM captain_accounts`
          );
          const supByKey = new Map(supAccounts.rows.map((r) => [r.username_key, r.id]));
          for (const row of neonAccounts.rows) {
            const existingSupId = supByKey.get(row.username_key);
            if (existingSupId && existingSupId !== row.id) {
              if (row.username_key === "~marine-bot") {
                await dst.query(`DELETE FROM captain_accounts WHERE id = $1`, [existingSupId]);
              } else {
                const suffix = `_${existingSupId.slice(0, 4)}`;
                const renamed = `${row.username_key.slice(0, 24 - suffix.length)}${suffix}`;
                await dst.query(
                  `UPDATE captain_accounts SET username = $1, username_key = $2 WHERE id = $3`,
                  [renamed, renamed.toLowerCase(), existingSupId]
                );
              }
            }
          }
        }

        // Omit serial `id` for `solves` and `runs` so existing guest rows on Supabase never collide on primary key.
        const omitAutoId = table === "solves" || table === "runs";
        const cols = [...srcCols.keys()].filter((c) => dstCols.has(c) && !(omitAutoId && c === "id"));
        const colSql = cols.map((c) => `"${c}"`).join(", ");

        const { rows } = await src.query(`SELECT ${colSql} FROM "${table}"`);
        let insertedTotal = 0;

        const batchSize = Math.max(1, Math.min(400, Math.floor(30000 / Math.max(1, cols.length))));
        for (let i = 0; i < rows.length; i += batchSize) {
          const batch = rows.slice(i, i + batchSize);
          const values: unknown[] = [];
          const placeholders: string[] = [];
          let paramIdx = 1;

          for (const row of batch) {
            const rowHolders: string[] = [];
            for (const col of cols) {
              const rawVal = row[col];
              const dtype = dstCols.get(col);
              if (dtype === "jsonb" && rawVal !== null && rawVal !== undefined) {
                values.push(JSON.stringify(rawVal));
                rowHolders.push(`$${paramIdx++}::jsonb`);
              } else {
                values.push(rawVal);
                rowHolders.push(`$${paramIdx++}`);
              }
            }
            placeholders.push(`(${rowHolders.join(", ")})`);
          }

          const ins = await dst.query(
            `INSERT INTO "${table}" (${colSql}) VALUES ${placeholders.join(", ")} ON CONFLICT DO NOTHING`,
            values
          );
          insertedTotal += ins.rowCount ?? 0;
        }

        if (table === "solves") {
          await dst.query(
            `INSERT INTO coin_backfill_migrations (migration_key) VALUES ('neon_to_supabase_solves_v1') ON CONFLICT DO NOTHING`
          );
        }

        summary[table] = { neonRows: rows.length, insertedOrKept: insertedTotal };
      }

      // Ensure serial sequences are synced past the highest id.
      await dst.query(
        `SELECT setval(pg_get_serial_sequence('solves', 'id'), COALESCE((SELECT MAX(id) FROM solves), 1), (SELECT COUNT(*) > 0 FROM solves))`
      );
      await dst.query(
        `SELECT setval(pg_get_serial_sequence('runs', 'id'), COALESCE((SELECT MAX(id) FROM runs), 1), (SELECT COUNT(*) > 0 FROM runs))`
      );

      const finalAccounts = await dst.query<{ n: number }>(`SELECT count(*)::int AS n FROM captain_accounts`);

      return NextResponse.json({
        ok: true,
        message: "All Neon accounts, characters, berries, achievements, bounties, and ranks have been copied into Supabase!",
        totalAccountsInSupabase: finalAccounts.rows[0]?.n ?? 0,
        tables: summary,
      });
    } finally {
      src.release();
      dst.release();
    }
  } catch (err) {
    const e = err as { code?: string; message?: string };
    return NextResponse.json(
      {
        ok: false,
        code: e?.code ?? "UNKNOWN",
        error: e?.message ?? "Migration failed.",
        partialSummary: summary,
      },
      { status: 500 }
    );
  } finally {
    await srcPool.end().catch(() => {});
    await dstPool.end().catch(() => {});
  }
}
