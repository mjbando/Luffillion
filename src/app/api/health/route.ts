import { db } from "@/db";
import { ensureScheduledCharacterGrants } from "@/lib/crew-server";
import { sql } from "drizzle-orm";
import { NextRequest } from "next/server";

export const dynamic = "force-dynamic";

function classifyDbError(err: unknown): { code: string; kind: string } {
  const e = err as { code?: unknown; message?: unknown; cause?: { code?: unknown; message?: unknown } } | null;
  const code = String(e?.code ?? e?.cause?.code ?? "UNKNOWN");
  const msg = `${String(e?.message ?? "")} ${String(e?.cause?.message ?? "")}`.toLowerCase();
  const kind = msg.includes("compute time quota")
    ? "neon_compute_quota"
    : msg.includes("data transfer quota") || msg.includes("egress")
      ? "neon_transfer_quota"
      : msg.includes("too many clients") || msg.includes("connection slots")
        ? "pool_exhausted"
        : msg.includes("timeout") || msg.includes("timed out")
          ? "timeout"
          : msg.includes("disabled") || msg.includes("suspended")
            ? "endpoint_disabled"
            : "db_error";
  return { code, kind };
}

export async function GET(req: NextRequest) {
  const probe = req.nextUrl.searchParams.get("probe") === "1";
  const checkGrants = req.nextUrl.searchParams.get("grants") === "1";
  try {
    await db.execute(sql`select 1`);
    await ensureScheduledCharacterGrants();
    if (checkGrants) {
      const check = await db.execute<{ granted: boolean; rp_applied: boolean }>(sql`
        SELECT
          EXISTS (
            SELECT 1
            FROM character_unlocks cu
            JOIN captain_accounts ca ON ca.id = cu.account_id
            WHERE ca.username_key = 'luffy' AND cu.character_id = 'vergo'
          ) AS granted,
          EXISTS (
            SELECT 1
            FROM coin_backfill_migrations
            WHERE migration_key = 'set_luffy_rp_1116_v2'
          ) AS rp_applied
      `);
      return Response.json({
        ok: true,
        granted: Boolean(check.rows[0]?.granted),
        rpApplied: Boolean(check.rows[0]?.rp_applied),
      });
    }
    return Response.json({ ok: true });
  } catch (err) {
    const info = classifyDbError(err);
    return Response.json({ ok: false, ...info }, { status: probe ? 200 : 500 });
  }
}
