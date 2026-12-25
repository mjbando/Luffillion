import { sql } from "drizzle-orm";
import { db } from "@/db";

/** Where shared battles keep their moves, and who is sitting at each side. */
let ready: Promise<unknown> | null = null;
export const ensureArenaTables = () => (ready ??= db.execute(sql`
  CREATE TABLE IF NOT EXISTS arena_moves (
    match_id uuid NOT NULL REFERENCES ranked_matches(id) ON DELETE CASCADE,
    role varchar(2) NOT NULL,
    n integer NOT NULL,
    body jsonb NOT NULL,
    created_at timestamptz NOT NULL DEFAULT now(),
    PRIMARY KEY (match_id, role, n)
  );
  CREATE TABLE IF NOT EXISTS arena_seats (
    match_id uuid NOT NULL REFERENCES ranked_matches(id) ON DELETE CASCADE,
    role varchar(2) NOT NULL,
    screen varchar(40) NOT NULL,
    seen_at timestamptz NOT NULL DEFAULT now(),
    PRIMARY KEY (match_id, role)
  );
  CREATE INDEX IF NOT EXISTS arena_moves_created_idx ON arena_moves(created_at);
  ALTER TABLE arena_moves ENABLE ROW LEVEL SECURITY;
  ALTER TABLE arena_seats ENABLE ROW LEVEL SECURITY
`).catch((e) => { ready = null; throw e; }));
