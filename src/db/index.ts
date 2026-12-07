import { drizzle } from "drizzle-orm/node-postgres";
import { Pool } from "pg";

const rawDatabaseUrl =
  process.env.DATABASE_URL ||
  process.env.POSTGRES_URL ||
  process.env.POSTGRES_PRISMA_URL;

if (!rawDatabaseUrl) {
  throw new Error("DATABASE_URL (or POSTGRES_URL) is required");
}

const isLocal = rawDatabaseUrl.includes("127.0.0.1") || rawDatabaseUrl.includes("localhost");
const isSupabase = rawDatabaseUrl.includes("supabase.com") || rawDatabaseUrl.includes("supabase.co");

/**
 * Normalize Supabase pooler URLs:
 * 1. Switch Supavisor Session Mode (:5432, 15-client cap) to Transaction Mode (:6543, 200-client cap)
 *    so serverless workers release backend Postgres slots immediately after each query/transaction.
 * 2. Strip sslmode/supa query params so node-postgres v8 uses encrypted TLS without failing on
 *    Supabase's pooler CA chain (SELF_SIGNED_CERT_IN_CHAIN).
 */
function normalizeConnectionString(urlStr: string): string {
  if (!isSupabase) return urlStr;
  try {
    const u = new URL(urlStr);
    if (u.hostname.endsWith(".pooler.supabase.com") && (!u.port || u.port === "5432")) {
      u.port = "6543";
    }
    u.searchParams.delete("sslmode");
    u.searchParams.delete("supa");
    return u.toString();
  } catch {
    return urlStr;
  }
}

const globalForDb = globalThis as typeof globalThis & {
  __arenaNextJsPostgresqlPool?: Pool;
};

function makePool() {
  const p = new Pool({
    connectionString: normalizeConnectionString(rawDatabaseUrl!),
    ...(isSupabase ? { ssl: { rejectUnauthorized: false } } : {}),
    // Vercel Fluid Compute shares one Node worker across dozens of concurrent requests,
    // while Supavisor Transaction Mode (:6543) supports 200 clients and releases backend
    // Postgres slots immediately after each statement/transaction.
    max: isSupabase ? 25 : 15,
    idleTimeoutMillis: 5_000,
    connectionTimeoutMillis: 10_000,
    allowExitOnIdle: !isLocal,
  });
  // Prevent scale-to-zero / pooler idle socket resets from crashing the worker process.
  p.on("error", (err) => {
    console.error("Postgres idle client error:", err.message);
  });
  return p;
}

export const pool = globalForDb.__arenaNextJsPostgresqlPool ?? makePool();
globalForDb.__arenaNextJsPostgresqlPool = pool;

export const db = drizzle(pool);
