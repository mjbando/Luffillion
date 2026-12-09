-- =====================================================================================
-- LUFFILLION — COMPLETE SUPABASE / POSTGRES SETUP SCRIPT (ALL 26 TABLES + INDEXES)
--
-- How to use in Supabase:
--   1. Open your Supabase project -> SQL Editor -> New Query.
--   2. Paste this entire file and click "Run".
--   3. Go to Project Settings -> Database (or hit "Connect" at the top) -> copy your
--      Transaction Pooler URI (port 6543), fill in your database password, and paste
--      it into Vercel -> Settings -> Environment Variables -> DATABASE_URL, then redeploy.
--
-- Safe to run more than once (uses IF NOT EXISTS everywhere and never deletes data).
-- =====================================================================================

BEGIN;

-- Ensure pgcrypto is available for gen_random_uuid() (built into Postgres 13+ / Supabase).
CREATE EXTENSION IF NOT EXISTS pgcrypto;

-- 1. Daily solve feed ("found by N captains" reveal percentages)
CREATE TABLE IF NOT EXISTS solves (
  id serial PRIMARY KEY,
  day_key varchar(10) NOT NULL,
  question_id varchar(64) NOT NULL,
  answer varchar(160) NOT NULL,
  tier varchar(20) NOT NULL,
  points integer NOT NULL,
  created_at timestamp NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS solves_day_question_idx ON solves(day_key, question_id);

-- 2. Captain accounts & authentication
CREATE TABLE IF NOT EXISTS captain_accounts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  username varchar(24) NOT NULL,
  username_key varchar(24) NOT NULL UNIQUE,
  password_hash text NOT NULL,
  equipped_character varchar(32) NOT NULL DEFAULT 'luffy',
  coins integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS captain_sessions (
  token_hash varchar(64) PRIMARY KEY,
  account_id uuid NOT NULL REFERENCES captain_accounts(id) ON DELETE CASCADE,
  expires_at timestamptz NOT NULL
);
CREATE INDEX IF NOT EXISTS captain_sessions_expiry_idx ON captain_sessions(expires_at);

CREATE TABLE IF NOT EXISTS captain_auth_windows (
  bucket varchar(64) PRIMARY KEY,
  count integer NOT NULL,
  expires_at timestamptz NOT NULL
);
CREATE INDEX IF NOT EXISTS captain_auth_window_expiry_idx ON captain_auth_windows(expires_at);

CREATE TABLE IF NOT EXISTS captain_recovery_keys (
  account_id uuid PRIMARY KEY REFERENCES captain_accounts(id) ON DELETE CASCADE,
  key_salt varchar(64) NOT NULL,
  key_hash varchar(64) NOT NULL,
  key_hint text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS captain_recovery_codes (
  account_id uuid PRIMARY KEY REFERENCES captain_accounts(id) ON DELETE CASCADE,
  code_salt varchar(64) NOT NULL,
  code_hash varchar(64) NOT NULL,
  code_hint text NOT NULL,
  issued_by uuid REFERENCES captain_accounts(id) ON DELETE SET NULL,
  expires_at timestamptz NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

-- 3. Daily Voyage checkpoints, completed runs & Archive replays
CREATE TABLE IF NOT EXISTS voyage_checkpoints (
  account_id uuid NOT NULL REFERENCES captain_accounts(id) ON DELETE CASCADE,
  day_key varchar(10) NOT NULL,
  progress jsonb NOT NULL,
  PRIMARY KEY (account_id, day_key)
);

CREATE TABLE IF NOT EXISTS runs (
  id serial PRIMARY KEY,
  day_key varchar(10) NOT NULL,
  player_id varchar(64) NOT NULL,
  account_id uuid REFERENCES captain_accounts(id) ON DELETE CASCADE,
  legs jsonb,
  score integer NOT NULL,
  solved integer NOT NULL,
  niche integer,
  mistakes integer,
  beat integer,
  rank integer,
  created_at timestamp NOT NULL DEFAULT now()
);
CREATE UNIQUE INDEX IF NOT EXISTS runs_day_player_idx ON runs(day_key, player_id);
CREATE UNIQUE INDEX IF NOT EXISTS runs_account_day_idx ON runs(account_id, day_key);
CREATE INDEX IF NOT EXISTS runs_day_score_idx ON runs(day_key, score);

CREATE TABLE IF NOT EXISTS archive_runs (
  account_id uuid NOT NULL REFERENCES captain_accounts(id) ON DELETE CASCADE,
  day_key varchar(10) NOT NULL,
  score integer NOT NULL,
  solved integer NOT NULL,
  niche integer NOT NULL DEFAULT 0,
  mistakes integer,
  legs jsonb NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (account_id, day_key)
);

-- 4. Daily Bounty ledger
CREATE TABLE IF NOT EXISTS bounties (
  account_id uuid PRIMARY KEY REFERENCES captain_accounts(id) ON DELETE CASCADE,
  total integer NOT NULL DEFAULT 0,
  last_day varchar(10),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS bounty_gains (
  account_id uuid NOT NULL REFERENCES captain_accounts(id) ON DELETE CASCADE,
  day_key varchar(10) NOT NULL,
  amount integer NOT NULL,
  PRIMARY KEY (account_id, day_key)
);

-- 5. Achievements, Crew unlocks, Treasure Shop chests & Berry ledger
CREATE TABLE IF NOT EXISTS achievement_unlocks (
  account_id uuid NOT NULL REFERENCES captain_accounts(id) ON DELETE CASCADE,
  achievement_id varchar(48) NOT NULL,
  unlocked_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (account_id, achievement_id)
);

CREATE TABLE IF NOT EXISTS character_unlocks (
  account_id uuid NOT NULL REFERENCES captain_accounts(id) ON DELETE CASCADE,
  character_id varchar(32) NOT NULL,
  source varchar(16) NOT NULL DEFAULT 'chest',
  unlocked_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (account_id, character_id)
);

CREATE TABLE IF NOT EXISTS treasure_chest_openings (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  account_id uuid NOT NULL REFERENCES captain_accounts(id) ON DELETE CASCADE,
  chest_rarity varchar(16) NOT NULL,
  reward_rarity varchar(16) NOT NULL,
  character_id varchar(32) NOT NULL,
  duplicate_coins integer NOT NULL DEFAULT 0,
  cost integer NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS treasure_chest_openings_account_created_idx
  ON treasure_chest_openings(account_id, created_at);

CREATE TABLE IF NOT EXISTS reward_chests (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  account_id uuid NOT NULL REFERENCES captain_accounts(id) ON DELETE CASCADE,
  chest_rarity varchar(16) NOT NULL,
  source varchar(16) NOT NULL,
  ref varchar(48) NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  opened_at timestamptz
);
CREATE UNIQUE INDEX IF NOT EXISTS reward_chests_account_source_ref_idx ON reward_chests(account_id, source, ref);
CREATE INDEX IF NOT EXISTS reward_chests_account_opened_idx ON reward_chests(account_id, opened_at);

CREATE TABLE IF NOT EXISTS coin_ledger (
  account_id uuid NOT NULL REFERENCES captain_accounts(id) ON DELETE CASCADE,
  source varchar(16) NOT NULL,
  ref varchar(64) NOT NULL,
  amount integer NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (account_id, source, ref)
);

CREATE TABLE IF NOT EXISTS coin_backfill_migrations (
  migration_key varchar(64) PRIMARY KEY,
  applied_at timestamptz NOT NULL DEFAULT now()
);
INSERT INTO coin_backfill_migrations (migration_key)
VALUES ('berries_reset_v1')
ON CONFLICT (migration_key) DO NOTHING;

-- 6. Adventure Mode (100 levels)
CREATE TABLE IF NOT EXISTS adventure_progress (
  account_id uuid PRIMARY KEY REFERENCES captain_accounts(id) ON DELETE CASCADE,
  completed integer NOT NULL DEFAULT 0,
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS adventure_clears (
  account_id uuid NOT NULL REFERENCES captain_accounts(id) ON DELETE CASCADE,
  level integer NOT NULL,
  best_score integer NOT NULL,
  cleared_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (account_id, level)
);

-- One durable Mystery Box per Adventure boss, including retroactive clears.
CREATE TABLE IF NOT EXISTS adventure_mystery_boxes (
  account_id uuid NOT NULL REFERENCES captain_accounts(id) ON DELETE CASCADE,
  level integer NOT NULL CHECK (level BETWEEN 10 AND 100 AND level % 10 = 0),
  reward jsonb,
  revealed_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (account_id, level)
);
ALTER TABLE adventure_mystery_boxes ENABLE ROW LEVEL SECURITY;

CREATE TABLE IF NOT EXISTS adventure_attempts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  account_id uuid NOT NULL REFERENCES captain_accounts(id) ON DELETE CASCADE,
  level integer NOT NULL,
  status varchar(16) NOT NULL DEFAULT 'active',
  state jsonb NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS adventure_attempt_owner_status_idx ON adventure_attempts(account_id, status);

-- 7. Online Ranked Mode, Friends & Presence
CREATE TABLE IF NOT EXISTS ranked_profiles (
  account_id uuid PRIMARY KEY REFERENCES captain_accounts(id) ON DELETE CASCADE,
  points integer NOT NULL DEFAULT 0,
  wins integer NOT NULL DEFAULT 0,
  losses integer NOT NULL DEFAULT 0,
  draws integer NOT NULL DEFAULT 0,
  win_streak integer NOT NULL DEFAULT 0,
  best_streak integer NOT NULL DEFAULT 0,
  showdown_streak integer NOT NULL DEFAULT 0,
  bounty integer NOT NULL DEFAULT 0,
  last_seen_at timestamptz NOT NULL DEFAULT now(),
  queued_at timestamptz,
  updated_at timestamptz NOT NULL DEFAULT now()
);
-- Consecutive correct ranked answers, shared across matches.
CREATE TABLE IF NOT EXISTS ranked_answer_streaks (
  account_id uuid PRIMARY KEY REFERENCES captain_accounts(id) ON DELETE CASCADE,
  current_streak integer NOT NULL DEFAULT 0
);

CREATE INDEX IF NOT EXISTS ranked_profiles_points_idx ON ranked_profiles(points);
CREATE INDEX IF NOT EXISTS ranked_profiles_queue_idx ON ranked_profiles(queued_at);
CREATE INDEX IF NOT EXISTS ranked_profiles_seen_idx ON ranked_profiles(last_seen_at);
CREATE INDEX IF NOT EXISTS ranked_profiles_bounty_idx ON ranked_profiles(bounty);

CREATE TABLE IF NOT EXISTS ranked_challenges (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  from_account_id uuid NOT NULL REFERENCES captain_accounts(id) ON DELETE CASCADE,
  to_account_id uuid NOT NULL REFERENCES captain_accounts(id) ON DELETE CASCADE,
  status varchar(16) NOT NULL DEFAULT 'pending',
  match_id uuid,
  created_at timestamptz NOT NULL DEFAULT now(),
  expires_at timestamptz NOT NULL
);
CREATE INDEX IF NOT EXISTS ranked_challenges_to_idx ON ranked_challenges(to_account_id, status);
CREATE INDEX IF NOT EXISTS ranked_challenges_from_idx ON ranked_challenges(from_account_id, status);

CREATE TABLE IF NOT EXISTS ranked_matches (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  player1_id uuid NOT NULL REFERENCES captain_accounts(id) ON DELETE CASCADE,
  player2_id uuid NOT NULL REFERENCES captain_accounts(id) ON DELETE CASCADE,
  status varchar(16) NOT NULL DEFAULT 'active',
  winner_id uuid,
  is_draw integer NOT NULL DEFAULT 0,
  state jsonb NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS ranked_matches_p1_idx ON ranked_matches(player1_id, status);
CREATE INDEX IF NOT EXISTS ranked_matches_p2_idx ON ranked_matches(player2_id, status);

CREATE TABLE IF NOT EXISTS ranked_daily_honors (
  day_key varchar(10) PRIMARY KEY,
  winners jsonb NOT NULL,
  settled_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS ranked_friends (
  account_id uuid NOT NULL REFERENCES captain_accounts(id) ON DELETE CASCADE,
  friend_id uuid NOT NULL REFERENCES captain_accounts(id) ON DELETE CASCADE,
  created_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (account_id, friend_id)
);
CREATE INDEX IF NOT EXISTS ranked_friends_friend_idx ON ranked_friends(friend_id);

CREATE TABLE IF NOT EXISTS site_presence (
  visitor_key varchar(64) PRIMARY KEY,
  last_seen_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS site_presence_seen_idx ON site_presence(last_seen_at);

-- 8. Treasure Shop Redeem Codes
CREATE TABLE IF NOT EXISTS redeem_codes (
  code varchar(24) PRIMARY KEY,
  berries integer NOT NULL DEFAULT 0,
  chest_rarity varchar(16),
  chest_count integer NOT NULL DEFAULT 0,
  character_id varchar(32),
  max_uses integer,
  uses integer NOT NULL DEFAULT 0,
  expires_at timestamptz,
  disabled_at timestamptz,
  created_by uuid REFERENCES captain_accounts(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS code_redemptions (
  account_id uuid NOT NULL REFERENCES captain_accounts(id) ON DELETE CASCADE,
  code varchar(24) NOT NULL REFERENCES redeem_codes(code) ON DELETE CASCADE,
  redeemed_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (account_id, code)
);

COMMIT;

-- Verification query: returns 28 when all Luffillion tables are ready.
SELECT count(*)::int AS tables_created
FROM information_schema.tables
WHERE table_schema = 'public'
  AND table_name IN (
    'solves', 'captain_accounts', 'captain_sessions', 'captain_auth_windows',
    'voyage_checkpoints', 'runs', 'archive_runs', 'bounties', 'bounty_gains',
    'achievement_unlocks', 'character_unlocks', 'treasure_chest_openings',
    'reward_chests', 'coin_ledger', 'coin_backfill_migrations',
    'adventure_progress', 'adventure_clears', 'adventure_attempts', 'adventure_mystery_boxes',
    'ranked_profiles', 'ranked_challenges', 'ranked_matches',
    'ranked_daily_honors', 'ranked_friends', 'site_presence',
    'redeem_codes', 'code_redemptions'
  );
