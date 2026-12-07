-- Install once BEFORE enabling COLOSSEUM_TOURNAMENT_READY=1. Does not start the event.
-- The single row and finalized placements permanently prevent a second tournament.
CREATE TABLE IF NOT EXISTS colosseum_tournament (
  id smallint PRIMARY KEY CHECK (id = 1),
  starts_at timestamptz,
  ends_at timestamptz,
  settled_at timestamptz,
  CHECK ((starts_at IS NULL AND ends_at IS NULL) OR (starts_at IS NOT NULL AND ends_at = starts_at + interval '24 hours'))
);
INSERT INTO colosseum_tournament (id, starts_at, ends_at)
VALUES (1, '2026-12-07T23:00:00Z'::timestamptz, '2026-12-08T23:00:00Z'::timestamptz)
ON CONFLICT (id) DO NOTHING;
UPDATE colosseum_tournament
SET starts_at = '2026-12-07T23:00:00Z'::timestamptz,
    ends_at = '2026-12-08T23:00:00Z'::timestamptz
WHERE id = 1 AND settled_at IS NULL;
-- Historical identifiers are intentionally not foreign keys: account deletion and
-- existing match retention jobs must not be blocked by tournament history.
CREATE TABLE IF NOT EXISTS colosseum_wins (
  match_id uuid PRIMARY KEY,
  account_id uuid NOT NULL,
  won_at timestamptz NOT NULL
);
CREATE INDEX IF NOT EXISTS colosseum_wins_account_idx ON colosseum_wins (account_id, won_at);
CREATE TABLE IF NOT EXISTS colosseum_placements (
  place integer PRIMARY KEY CHECK (place BETWEEN 1 AND 25),
  account_id uuid NOT NULL UNIQUE,
  username varchar(24) NOT NULL,
  wins integer NOT NULL CHECK (wins > 0),
  last_win_at timestamptz NOT NULL
);
