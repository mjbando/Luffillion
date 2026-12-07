-- =====================================================================================
-- LUFFILLION LAUNCH SCRIPT: Treasure update + Ranked Season 1
--
-- Paste this whole file into your production database's SQL editor and run it ONCE,
-- before redeploying with NEXT_PUBLIC_TREASURE_UPDATE=on. It is safe to run again:
--   Part 1  scripts/migrate-ranked.sql          (tables/columns; IF NOT EXISTS everywhere)
--   Part 2  scripts/migrate-treasure-shop.sql   (coins, chests, characters; idempotent)
--   Part 3  Season 1 reset: every existing captain goes back to 0 RP (Bronze) with 0 wins,
--           losses, draws, streaks and bounty. A marker row makes sure this part only ever
--           runs one time, so re-running the script later can never wipe Season 1 progress.
-- =====================================================================================

-- ---------- Part 1: scripts/migrate-ranked.sql ----------
BEGIN;

CREATE TABLE IF NOT EXISTS ranked_profiles (
  account_id uuid PRIMARY KEY REFERENCES captain_accounts(id) ON DELETE CASCADE,
  points integer NOT NULL DEFAULT 0,
  wins integer NOT NULL DEFAULT 0,
  losses integer NOT NULL DEFAULT 0,
  draws integer NOT NULL DEFAULT 0,
  win_streak integer NOT NULL DEFAULT 0,
  best_streak integer NOT NULL DEFAULT 0,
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

-- Showdown win streak for the "Win 3 Showdowns in a row" ranked achievement.
ALTER TABLE ranked_profiles
  ADD COLUMN IF NOT EXISTS showdown_streak integer NOT NULL DEFAULT 0;

-- Season 1 bounty: only ranked wins (bot battles included) raise it, and it never goes down.
-- Everyone starts at 0.
ALTER TABLE ranked_profiles
  ADD COLUMN IF NOT EXISTS bounty integer NOT NULL DEFAULT 0;
CREATE INDEX IF NOT EXISTS ranked_profiles_bounty_idx ON ranked_profiles(bounty);

-- End-of-day ranked honors (#1 = Most Wanted, top 3), settled once per Eastern day.
CREATE TABLE IF NOT EXISTS ranked_daily_honors (
  day_key varchar(10) PRIMARY KEY,
  winners jsonb NOT NULL,
  settled_at timestamptz NOT NULL DEFAULT now()
);

COMMIT;

-- ---------- Part 2: scripts/migrate-treasure-shop.sql ----------
-- Treasure shop + coin economy migration.
--
-- Run AFTER scripts/migrate-ranked.sql:
--   psql "$DATABASE_URL" -f scripts/migrate-treasure-shop.sql
--
-- Safe to run more than once. Every berry payout is recorded in coin_ledger under
-- a unique (account, source, ref) key, so nothing can ever be paid twice.
--
-- Berry rewards (src/lib/coins.ts): daily voyage +10, adventure level (first
-- clear) +10, ranked win +5, plus bounty milestones and ranked achievements.
-- Every captain starts with 0 berries; nothing earned before launch is backfilled.

BEGIN;

ALTER TABLE captain_accounts
  ADD COLUMN IF NOT EXISTS coins integer NOT NULL DEFAULT 0;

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

-- Reward chests (ranked win-streak achievements) wait here until opened.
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

-- Friends list for friendly battles.
CREATE TABLE IF NOT EXISTS ranked_friends (
  account_id uuid NOT NULL REFERENCES captain_accounts(id) ON DELETE CASCADE,
  friend_id uuid NOT NULL REFERENCES captain_accounts(id) ON DELETE CASCADE,
  created_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (account_id, friend_id)
);
CREATE INDEX IF NOT EXISTS ranked_friends_friend_idx ON ranked_friends(friend_id);

-- Site-wide presence for the "captains online" counter.
CREATE TABLE IF NOT EXISTS site_presence (
  visitor_key varchar(64) PRIMARY KEY,
  last_seen_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS site_presence_seen_idx ON site_presence(last_seen_at);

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

-- Berries (stored in captain_accounts.coins / coin_ledger) replace coins at launch.
-- Everyone starts at 0: there is deliberately NO historical backfill. If an older
-- version of this script already backfilled coins, they're wiped exactly once here.
WITH reset AS (
  INSERT INTO coin_backfill_migrations (migration_key) VALUES ('berries_reset_v1')
  ON CONFLICT (migration_key) DO NOTHING
  RETURNING migration_key
), wipe_ledger AS (
  DELETE FROM coin_ledger WHERE EXISTS (SELECT 1 FROM reset)
)
UPDATE captain_accounts SET coins = 0 WHERE EXISTS (SELECT 1 FROM reset) AND coins <> 0;

-- Past daily voyages replayed from the Archive. They count toward achievements and
-- bounty, never toward the daily leaderboard or Top 50 Scores.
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

-- Reward codes typed into the Treasure Shop, and who redeemed them (once per captain).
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

-- The old achievement Jinbe was replaced by the Straw Hat Jinbe (jinbe-warlord). Captains who had
-- the old one (through the Grand Line Explorer achievement or a chest) get the new one, and anyone
-- wearing the old one now wears the new one.
INSERT INTO character_unlocks (account_id, character_id, source)
  SELECT account_id, 'jinbe-warlord', 'replaced' FROM achievement_unlocks WHERE achievement_id = 'grand-line-explorer'
  UNION
  SELECT account_id, 'jinbe-warlord', 'replaced' FROM character_unlocks WHERE character_id = 'jinbe'
  ON CONFLICT DO NOTHING;
UPDATE captain_accounts SET equipped_character = 'jinbe-warlord' WHERE equipped_character = 'jinbe';

COMMIT;


-- ---------- Part 3: Season 1 reset (runs only once) ----------
BEGIN;

CREATE TABLE IF NOT EXISTS launch_steps (
  step varchar(64) PRIMARY KEY,
  done_at timestamptz NOT NULL DEFAULT now(),
  details jsonb
);

DO $$
DECLARE
  reset_profiles integer;
  dropped_matches integer;
BEGIN
  IF EXISTS (SELECT 1 FROM launch_steps WHERE step = 'ranked-season-1-reset') THEN
    RAISE NOTICE 'Season 1 reset already done on %, skipping.',
      (SELECT done_at FROM launch_steps WHERE step = 'ranked-season-1-reset');
    RETURN;
  END IF;

  -- Everyone starts Season 1 fresh: 0 RP is Bronze.
  UPDATE ranked_profiles
     SET points = 0, wins = 0, losses = 0, draws = 0,
         win_streak = 0, best_streak = 0, showdown_streak = 0,
         bounty = 0, queued_at = NULL, updated_at = now();
  GET DIAGNOSTICS reset_profiles = ROW_COUNT;

  -- Battles left unfinished from before the reset would pay out against the new records.
  DELETE FROM ranked_matches WHERE status = 'active';
  GET DIAGNOSTICS dropped_matches = ROW_COUNT;
  UPDATE ranked_challenges SET status = 'expired' WHERE status = 'pending';

  -- Rank chests are re-earned from Bronze up (normally none exist yet at launch).
  DELETE FROM reward_chests WHERE source = 'ranked-rank' AND ref <> 'bronze' AND opened_at IS NULL;

  INSERT INTO launch_steps (step, details)
  VALUES ('ranked-season-1-reset', jsonb_build_object('profiles_reset', reset_profiles, 'unfinished_matches_removed', dropped_matches));
  RAISE NOTICE 'Season 1 reset: % captains back to 0 RP / Bronze, % unfinished battles removed.', reset_profiles, dropped_matches;
END $$;

COMMIT;

-- Check: should show 0 for every column on the first run.
SELECT count(*) AS captains,
       max(points) AS highest_rp, max(wins) AS most_wins, max(losses) AS most_losses,
       max(best_streak) AS best_streak, max(bounty) AS highest_bounty
  FROM ranked_profiles;
