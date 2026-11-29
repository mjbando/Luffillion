import { drizzle } from "drizzle-orm/node-postgres";
import { Pool } from "pg";

const databaseUrl = process.env.DATABASE_URL;

if (!databaseUrl) {
  throw new Error("DATABASE_URL is required");
}

const globalForDb = globalThis as typeof globalThis & {
  __arenaNextJsPostgresqlPool?: Pool;
};

const isLocal = databaseUrl.includes("127.0.0.1") || databaseUrl.includes("localhost");

function makePool() {
  const p = new Pool({
    connectionString: databaseUrl,
    max: isLocal ? 10 : 2,
    idleTimeoutMillis: 10_000,
    connectionTimeoutMillis: 8_000,
    allowExitOnIdle: !isLocal,
  });
  // Prevent Neon scale-to-zero / idle socket resets from crashing the worker process.
  p.on("error", (err) => {
    console.error("Postgres idle client error:", err.message);
  });
  return p;
}

export const pool = globalForDb.__arenaNextJsPostgresqlPool ?? makePool();
globalForDb.__arenaNextJsPostgresqlPool = pool;

export const db = drizzle(pool);
