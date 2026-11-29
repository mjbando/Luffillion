import { db } from "@/db";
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
  try {
    await db.execute(sql`select 1`);
    return Response.json({ ok: true });
  } catch (err) {
    const info = classifyDbError(err);
    return Response.json({ ok: false, ...info }, { status: probe ? 200 : 500 });
  }
}
