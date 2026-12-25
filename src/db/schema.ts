import { index, integer, jsonb, pgTable, primaryKey, serial, text, timestamp, uniqueIndex, uuid, varchar } from "drizzle-orm/pg-core";
import type { Progress, VoyageLeg } from "@/lib/voyage";
import type { AdventureState, AdventureStatus } from "@/lib/adventure-types";
import type { RankedMatchState } from "@/lib/ranked-types";

export const solves = pgTable("solves", {
  id: serial("id").primaryKey(),
  dayKey: varchar("day_key", { length: 10 }).notNull(),
  questionId: varchar("question_id", { length: 64 }).notNull(),
  answer: varchar("answer", { length: 160 }).notNull(),
  tier: varchar("tier", { length: 20 }).notNull(),
  points: integer("points").notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
}, (t) => [index("solves_day_question_idx").on(t.dayKey, t.questionId)]);

export const accounts = pgTable("captain_accounts", {
  id: uuid("id").defaultRandom().primaryKey(),
  username: varchar("username", { length: 24 }).notNull(),
  usernameKey: varchar("username_key", { length: 24 }).notNull().unique(),
  passwordHash: text("password_hash").notNull(),
  equippedCharacter: varchar("equipped_character", { length: 32 }).notNull().default("luffy"),
  coins: integer("coins").notNull().default(0),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
});

export const sessions = pgTable("captain_sessions", {
  tokenHash: varchar("token_hash", { length: 64 }).primaryKey(),
  accountId: uuid("account_id").notNull().references(() => accounts.id, { onDelete: "cascade" }),
  expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
}, (t) => [index("captain_sessions_expiry_idx").on(t.expiresAt)]);

export const authWindows = pgTable("captain_auth_windows", {
  bucket: varchar("bucket", { length: 64 }).primaryKey(),
  count: integer("count").notNull(),
  expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
}, (t) => [index("captain_auth_window_expiry_idx").on(t.expiresAt)]);

export const recoveryKeys = pgTable("captain_recovery_keys", {
  accountId: uuid("account_id").primaryKey().references(() => accounts.id, { onDelete: "cascade" }),
  keySalt: varchar("key_salt", { length: 64 }).notNull(),
  keyHash: varchar("key_hash", { length: 64 }).notNull(),
  keyHint: text("key_hint").notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
});

export const recoveryCodes = pgTable("captain_recovery_codes", {
  accountId: uuid("account_id").primaryKey().references(() => accounts.id, { onDelete: "cascade" }),
  codeSalt: varchar("code_salt", { length: 64 }).notNull(),
  codeHash: varchar("code_hash", { length: 64 }).notNull(),
  codeHint: text("code_hint").notNull(),
  issuedBy: uuid("issued_by").references(() => accounts.id, { onDelete: "set null" }),
  expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
});

export const checkpoints = pgTable("voyage_checkpoints", {
  accountId: uuid("account_id").notNull().references(() => accounts.id, { onDelete: "cascade" }),
  dayKey: varchar("day_key", { length: 10 }).notNull(),
  progress: jsonb("progress").$type<Progress>().notNull(),
}, (t) => [primaryKey({ columns: [t.accountId, t.dayKey] })]);

export const runs = pgTable("runs", {
  id: serial("id").primaryKey(),
  dayKey: varchar("day_key", { length: 10 }).notNull(),
  playerId: varchar("player_id", { length: 64 }).notNull(),
  accountId: uuid("account_id").references(() => accounts.id, { onDelete: "cascade" }),
  legs: jsonb("legs").$type<VoyageLeg[]>(),
  score: integer("score").notNull(),
  solved: integer("solved").notNull(),
  niche: integer("niche"),
  mistakes: integer("mistakes"),
  beat: integer("beat"),
  rank: integer("rank"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
}, (t) => [
  uniqueIndex("runs_day_player_idx").on(t.dayKey, t.playerId),
  uniqueIndex("runs_account_day_idx").on(t.accountId, t.dayKey),
  index("runs_day_score_idx").on(t.dayKey, t.score),
]);

// Cumulative bounty ledger. One row per account, plus one gain row per day, so a
// daily voyage can never be re-awarded by a repeated or backfilled completion.
export const bounties = pgTable("bounties", {
  accountId: uuid("account_id").primaryKey().references(() => accounts.id, { onDelete: "cascade" }),
  total: integer("total").notNull().default(0),
  lastDay: varchar("last_day", { length: 10 }),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});
export const bountyGains = pgTable("bounty_gains", {
  accountId: uuid("account_id").notNull().references(() => accounts.id, { onDelete: "cascade" }),
  dayKey: varchar("day_key", { length: 10 }).notNull(),
  amount: integer("amount").notNull(),
}, (t) => [primaryKey({ columns: [t.accountId, t.dayKey] })]);

export const achievementUnlocks = pgTable("achievement_unlocks", {
  accountId: uuid("account_id").notNull().references(() => accounts.id, { onDelete: "cascade" }),
  achievementId: varchar("achievement_id", { length: 48 }).notNull(),
  unlockedAt: timestamp("unlocked_at", { withTimezone: true }).defaultNow().notNull(),
}, (t) => [primaryKey({ columns: [t.accountId, t.achievementId] })]);

export const characterUnlocks = pgTable("character_unlocks", {
  accountId: uuid("account_id").notNull().references(() => accounts.id, { onDelete: "cascade" }),
  characterId: varchar("character_id", { length: 32 }).notNull(),
  source: varchar("source", { length: 16 }).notNull().default("chest"),
  unlockedAt: timestamp("unlocked_at", { withTimezone: true }).notNull().defaultNow(),
}, (t) => [primaryKey({ columns: [t.accountId, t.characterId] })]);

export const treasureChestOpenings = pgTable("treasure_chest_openings", {
  id: uuid("id").defaultRandom().primaryKey(),
  accountId: uuid("account_id").notNull().references(() => accounts.id, { onDelete: "cascade" }),
  chestRarity: varchar("chest_rarity", { length: 16 }).notNull(),
  rewardRarity: varchar("reward_rarity", { length: 16 }).notNull(),
  characterId: varchar("character_id", { length: 32 }).notNull(),
  duplicateCoins: integer("duplicate_coins").notNull().default(0),
  cost: integer("cost").notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
}, (t) => [index("treasure_chest_openings_account_created_idx").on(t.accountId, t.createdAt)]);

// Chests earned as rewards (e.g. ranked win-streak achievements). Each (account, source, ref)
// is granted once; the chest waits here until the player opens it.
export const rewardChests = pgTable("reward_chests", {
  id: uuid("id").defaultRandom().primaryKey(),
  accountId: uuid("account_id").notNull().references(() => accounts.id, { onDelete: "cascade" }),
  chestRarity: varchar("chest_rarity", { length: 16 }).notNull(),
  source: varchar("source", { length: 16 }).notNull(),
  ref: varchar("ref", { length: 48 }).notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  openedAt: timestamp("opened_at", { withTimezone: true }),
}, (t) => [
  uniqueIndex("reward_chests_account_source_ref_idx").on(t.accountId, t.source, t.ref),
  index("reward_chests_account_opened_idx").on(t.accountId, t.openedAt),
]);

// One row per coin payout. The primary key guarantees a daily voyage, adventure
// level, ranked win or achievement is never paid twice — live or via backfill.
export const coinLedger = pgTable("coin_ledger", {
  accountId: uuid("account_id").notNull().references(() => accounts.id, { onDelete: "cascade" }),
  source: varchar("source", { length: 16 }).notNull(),
  ref: varchar("ref", { length: 64 }).notNull(),
  amount: integer("amount").notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
}, (t) => [primaryKey({ columns: [t.accountId, t.source, t.ref] })]);

// Past daily voyages replayed from the Archive (count toward achievements, never leaderboards).
export const archiveRuns = pgTable("archive_runs", {
  accountId: uuid("account_id").notNull().references(() => accounts.id, { onDelete: "cascade" }),
  dayKey: varchar("day_key", { length: 10 }).notNull(),
  score: integer("score").notNull(),
  solved: integer("solved").notNull(),
  niche: integer("niche").notNull().default(0),
  mistakes: integer("mistakes"),
  legs: jsonb("legs").$type<VoyageLeg[]>().notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
}, (t) => [primaryKey({ columns: [t.accountId, t.dayKey] })]);

// Records one-time data migrations (e.g. the historical coin backfill).
export const coinBackfillMigrations = pgTable("coin_backfill_migrations", {
  migrationKey: varchar("migration_key", { length: 64 }).primaryKey(),
  appliedAt: timestamp("applied_at", { withTimezone: true }).notNull().defaultNow(),
});

// Adventure is independent of daily runs, daily ranks, and daily streaks.
export const adventureProgress = pgTable("adventure_progress", {
  accountId: uuid("account_id").primaryKey().references(() => accounts.id, { onDelete: "cascade" }),
  completed: integer("completed").notNull().default(0),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});
export const adventureClears = pgTable("adventure_clears", {
  accountId: uuid("account_id").notNull().references(() => accounts.id, { onDelete: "cascade" }),
  level: integer("level").notNull(),
  bestScore: integer("best_score").notNull(),
  clearedAt: timestamp("cleared_at", { withTimezone: true }).notNull().defaultNow(),
}, (t) => [primaryKey({ columns: [t.accountId, t.level] })]);
export const adventureAttempts = pgTable("adventure_attempts", {
  id: uuid("id").defaultRandom().primaryKey(),
  accountId: uuid("account_id").notNull().references(() => accounts.id, { onDelete: "cascade" }),
  level: integer("level").notNull(),
  status: varchar("status", { length: 16 }).$type<AdventureStatus>().notNull().default("active"),
  state: jsonb("state").$type<AdventureState>().notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
}, (t) => [index("adventure_attempt_owner_status_idx").on(t.accountId, t.status)]);

export const rankedAnswerStreaks = pgTable("ranked_answer_streaks", {
  accountId: uuid("account_id").primaryKey().references(() => accounts.id, { onDelete: "cascade" }),
  currentStreak: integer("current_streak").notNull().default(0),
});

export const rankedProfiles = pgTable("ranked_profiles", {
  accountId: uuid("account_id").primaryKey().references(() => accounts.id, { onDelete: "cascade" }),
  points: integer("points").notNull().default(0),
  wins: integer("wins").notNull().default(0),
  losses: integer("losses").notNull().default(0),
  draws: integer("draws").notNull().default(0),
  winStreak: integer("win_streak").notNull().default(0),
  bestStreak: integer("best_streak").notNull().default(0),
  /** Consecutive Showdowns won in ranked battles (resets on a lost Showdown). */
  showdownStreak: integer("showdown_streak").notNull().default(0),
  /** Season bounty: earned only by winning ranked battles (bots included); never goes down. */
  bounty: integer("bounty").notNull().default(0),
  lastSeenAt: timestamp("last_seen_at", { withTimezone: true }).notNull().defaultNow(),
  queuedAt: timestamp("queued_at", { withTimezone: true }),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
}, (t) => [
  index("ranked_profiles_points_idx").on(t.points),
  index("ranked_profiles_queue_idx").on(t.queuedAt),
  index("ranked_profiles_seen_idx").on(t.lastSeenAt),
]);

export const rankedChallenges = pgTable("ranked_challenges", {
  id: uuid("id").defaultRandom().primaryKey(),
  fromAccountId: uuid("from_account_id").notNull().references(() => accounts.id, { onDelete: "cascade" }),
  toAccountId: uuid("to_account_id").notNull().references(() => accounts.id, { onDelete: "cascade" }),
  status: varchar("status", { length: 16 }).notNull().default("pending"),
  matchId: uuid("match_id"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
}, (t) => [
  index("ranked_challenges_to_idx").on(t.toAccountId, t.status),
  index("ranked_challenges_from_idx").on(t.fromAccountId, t.status),
]);

export const rankedMatches = pgTable("ranked_matches", {
  id: uuid("id").defaultRandom().primaryKey(),
  player1Id: uuid("player1_id").notNull().references(() => accounts.id, { onDelete: "cascade" }),
  player2Id: uuid("player2_id").notNull().references(() => accounts.id, { onDelete: "cascade" }),
  status: varchar("status", { length: 16 }).notNull().default("active"),
  winnerId: uuid("winner_id"),
  isDraw: integer("is_draw").notNull().default(0),
  state: jsonb("state").$type<RankedMatchState>().notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
}, (t) => [
  index("ranked_matches_p1_idx").on(t.player1Id, t.status),
  index("ranked_matches_p2_idx").on(t.player2Id, t.status),
]);

// End-of-day ranked honors: who finished each Eastern day #1 (Most Wanted) and top 3 on the
// ranked leaderboard. One row per settled day, so each day is only worked out once.
export const rankedDailyHonors = pgTable("ranked_daily_honors", {
  dayKey: varchar("day_key", { length: 10 }).primaryKey(),
  winners: jsonb("winners").$type<string[]>().notNull(),
  settledAt: timestamp("settled_at", { withTimezone: true }).notNull().defaultNow(),
});

// Friends list for friendly battles. One row per direction: (account adds friend).
export const rankedFriends = pgTable("ranked_friends", {
  accountId: uuid("account_id").notNull().references(() => accounts.id, { onDelete: "cascade" }),
  friendId: uuid("friend_id").notNull().references(() => accounts.id, { onDelete: "cascade" }),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
}, (t) => [primaryKey({ columns: [t.accountId, t.friendId] }), index("ranked_friends_friend_idx").on(t.friendId)]);

// Who is on the website right now (signed-in account id or guest cookie id), for the online counter.
export const sitePresence = pgTable("site_presence", {
  visitorKey: varchar("visitor_key", { length: 64 }).primaryKey(),
  lastSeenAt: timestamp("last_seen_at", { withTimezone: true }).notNull().defaultNow(),
}, (t) => [index("site_presence_seen_idx").on(t.lastSeenAt)]);

// Reward codes players type into the Treasure Shop. Created by the game's creator from the Shop.
export const redeemCodes = pgTable("redeem_codes", {
  code: varchar("code", { length: 24 }).primaryKey(), // stored upper-case
  berries: integer("berries").notNull().default(0),
  chestRarity: varchar("chest_rarity", { length: 16 }),
  chestCount: integer("chest_count").notNull().default(0),
  characterId: varchar("character_id", { length: 32 }),
  maxUses: integer("max_uses"), // null = unlimited
  uses: integer("uses").notNull().default(0),
  expiresAt: timestamp("expires_at", { withTimezone: true }),
  disabledAt: timestamp("disabled_at", { withTimezone: true }),
  createdBy: uuid("created_by").references(() => accounts.id, { onDelete: "set null" }),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

// One row per captain per code, so a code can only ever be redeemed once by each captain.
export const codeRedemptions = pgTable("code_redemptions", {
  accountId: uuid("account_id").notNull().references(() => accounts.id, { onDelete: "cascade" }),
  code: varchar("code", { length: 24 }).notNull().references(() => redeemCodes.code, { onDelete: "cascade" }),
  redeemedAt: timestamp("redeemed_at", { withTimezone: true }).notNull().defaultNow(),
}, (t) => [primaryKey({ columns: [t.accountId, t.code] })]);

// Season Battle Pass & Captain Level progression.
export const captainProgression = pgTable("captain_progression", {
  accountId: uuid("account_id").primaryKey().references(() => accounts.id, { onDelete: "cascade" }),
  xp: integer("xp").notNull().default(0),
  premiumS1: integer("premium_s1").notNull().default(0),
  premiumUnlockedAt: timestamp("premium_unlocked_at", { withTimezone: true }),
  hintTokens: integer("hint_tokens").notNull().default(0),
  doubleXpTokens: integer("double_xp_tokens").notNull().default(0),
  doubleXpUntil: timestamp("double_xp_until", { withTimezone: true }),
  doubleRpTokens: integer("double_rp_tokens").notNull().default(0),
  doubleRpUntil: timestamp("double_rp_until", { withTimezone: true }),
  streakProtectors: integer("streak_protectors").notNull().default(0),
  equippedNameColor: varchar("equipped_name_color", { length: 32 }).notNull().default("default"),
  equippedFrame: varchar("equipped_frame", { length: 32 }).notNull().default("default"),
  equippedBanner: varchar("equipped_banner", { length: 32 }).notNull().default("default"),
  equippedVictory: varchar("equipped_victory", { length: 32 }).notNull().default("default"),
  equippedDeath: varchar("equipped_death", { length: 32 }).notNull().default("default"),
  backfilledV1: integer("backfilled_v1").notNull().default(0),
  backfilledV2: integer("backfilled_v2").notNull().default(0),
  placementV3: integer("placement_v3").notNull().default(0),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});

// Idempotent XP ledger: every (account, source, ref) grants XP at most once.
export const xpLedger = pgTable("xp_ledger", {
  accountId: uuid("account_id").notNull().references(() => accounts.id, { onDelete: "cascade" }),
  source: varchar("source", { length: 24 }).notNull(),
  ref: varchar("ref", { length: 64 }).notNull(),
  amount: integer("amount").notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
}, (t) => [primaryKey({ columns: [t.accountId, t.source, t.ref] })]);

export const battlePassClaims = pgTable("battle_pass_claims", {
  accountId: uuid("account_id").notNull().references(() => accounts.id, { onDelete: "cascade" }),
  season: integer("season").notNull(),
  level: integer("level").notNull(),
  track: varchar("track", { length: 8 }).notNull(), // "free" | "paid"
  claimedAt: timestamp("claimed_at", { withTimezone: true }).notNull().defaultNow(),
}, (t) => [primaryKey({ columns: [t.accountId, t.season, t.level, t.track] })]);

export const cosmeticUnlocks = pgTable("cosmetic_unlocks", {
  accountId: uuid("account_id").notNull().references(() => accounts.id, { onDelete: "cascade" }),
  kind: varchar("kind", { length: 16 }).notNull(),
  itemId: varchar("item_id", { length: 32 }).notNull(),
  unlockedAt: timestamp("unlocked_at", { withTimezone: true }).notNull().defaultNow(),
}, (t) => [primaryKey({ columns: [t.accountId, t.kind, t.itemId] })]);

export const battlePassPurchases = pgTable("battle_pass_purchases", {
  orderId: varchar("order_id", { length: 64 }).primaryKey(),
  accountId: uuid("account_id").notNull().references(() => accounts.id, { onDelete: "cascade" }),
  provider: varchar("provider", { length: 16 }).notNull(),
  amountCents: integer("amount_cents").notNull().default(299),
  status: varchar("status", { length: 24 }).notNull(),
  rawMeta: jsonb("raw_meta").$type<Record<string, unknown>>(),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
}, (t) => [index("battle_pass_purchases_account_idx").on(t.accountId)]);

export const hintUsages = pgTable("hint_usages", {
  accountId: uuid("account_id").notNull().references(() => accounts.id, { onDelete: "cascade" }),
  mode: varchar("mode", { length: 16 }).notNull(),
  contextKey: varchar("context_key", { length: 80 }).notNull(),
  revealedClue: text("revealed_clue").notNull(),
  usedAt: timestamp("used_at", { withTimezone: true }).notNull().defaultNow(),
}, (t) => [primaryKey({ columns: [t.accountId, t.mode, t.contextKey] })]);

/** How each captain finished a ranked season, saved just before everyone's rank is reset. */
export const rankedSeasonRecords = pgTable("ranked_season_records", {
  season: integer("season").notNull(),
  accountId: uuid("account_id").notNull().references(() => accounts.id, { onDelete: "cascade" }),
  points: integer("points").notNull(),
  position: integer("position"),
  wins: integer("wins").notNull(),
  losses: integer("losses").notNull(),
  draws: integer("draws").notNull(),
  bestStreak: integer("best_streak").notNull(),
  bounty: integer("bounty").notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
}, (t) => [primaryKey({ columns: [t.season, t.accountId] }), index("ranked_season_records_account_idx").on(t.accountId)]);

export const rankedSeasonPrizes = pgTable("ranked_season_prizes", {
  season: integer("season").primaryKey(),
  winnerId: uuid("winner_id").references(() => accounts.id, { onDelete: "set null" }),
  winnerName: varchar("winner_name", { length: 64 }).notNull(),
  skinRequest: text("skin_request"),
  requestedAt: timestamp("requested_at", { withTimezone: true }),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});
