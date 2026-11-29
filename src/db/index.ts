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
 * Strip sslmode/supa query params on Supabase pooler URLs so node-postgres v8 uses
 * encrypted TLS without failing on Supabase's pooler CA chain (SELF_SIGNED_CERT_IN_CHAIN).
 */
function normalizeConnectionString(urlStr: string): string {
  if (!isSupabase) return urlStr;
  try {
    const u = new URL(urlStr);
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
    max: isLocal ? 10 : 6,
    idleTimeoutMillis: 10_000,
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
