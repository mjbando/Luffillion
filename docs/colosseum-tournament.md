# Dressrosa Colosseum — one-time Ranked event

The tournament is **not scheduled or started by this code**. Deployment and activation are separate steps.

## Before launch

1. Colosseum tables (`colosseum_tournament`, `colosseum_wins`, `colosseum_placements`) are created idempotently on first access via `ensureColosseumTables()`, or can be pre-applied with `scripts/migrate-colosseum-tournament.sql`. The singleton row is scheduled for **Monday, December 7, 2026 at 6:00 PM EST (`2026-12-07T23:00:00Z`)** to **Tuesday, December 8, 2026 at 6:00 PM EST (`2026-12-08T23:00:00Z`)**.
2. Before `starts_at`, Ranked displays only the Colosseum Tournament title and live countdown to Dec 7 at 6:00 PM EST. At `starts_at`, the tournament activates automatically across Ranked without manual intervention.
3. Optionally configure an external scheduler to call `GET /api/cron/colosseum` with `Authorization: Bearer <CRON_SECRET>`. Without it, the first Ranked lobby visit after `ends_at` settles the tournament automatically in the same transaction.

## Rules and accounting

- All normal Ranked and bot battles participate automatically. Friendly battles never count; neither RP nor RP boosts affect tournament points. A win counts once, a draw or bot victory does not. There is no separate mode and no opt-in.
- A result qualifies if the match is finalized while the database clock is in `[starts_at, ends_at)`. Matches may start earlier; matches finalized at or after the deadline do not count. Each match settlement locks the one event row and reads the database clock after acquiring it. The match and its win commit atomically; deadline settlement takes the same lock. This resolves simultaneous finishes without losing or double-counting wins.
- Only captains with at least one win are ranked. Ties are ordered by the time of their most recent counted win, earlier first; exact timestamps are broken by account UUID ascending. The standings show the top 25 and update approximately every eight seconds while visible. This is a leaderboard, not an elimination bracket.
- At/after the deadline, the scheduler (or a tournament read) freezes up to 25 placements in the database. In the same transaction:
  - **Places 1–3** receive Mythic Afro Luffy (`character_unlocks`), K.O. (`cosmetic_unlocks`, `colosseum-boxing`), the exclusive **Colosseum Champion** achievement/profile badge (`achievement_unlocks`, `colosseum-champion`), and **1,000 berries** each.
  - **Places 4–10** receive **1× Legendary Chest** (`reward_chests`, `source = 'colosseum'`) and **500 berries** each.
  - **Places 11–25** receive **1× Epic Chest** (`reward_chests`, `source = 'colosseum'`) and **500 berries** each.
  Conflict-safe unlocks, unique `(account_id, source, ref)` reward-chest keys, and the stable berry-ledger reference protect retries. If fewer than 25 captains recorded wins, only ranked contenders with wins are rewarded.
- Both Top 3 cosmetics and the Colosseum Champion badge are limited to this event going forward. Afro Luffy has been removed from random chest pools, Daily Shop rotations, Mystery Box character pools (`MYSTERY_BOX_EXCLUDED_CHARACTER_IDS`), and code creation/redemption; existing unlocks are preserved. The boxing victory animation uses the `colosseum-boxing` unlock, appears as **K.O.** in Ranked → Boosts & FX → Match Victory Animations, and requires ownership and Afro Luffy equipped. If the skin is changed, the owned finisher is suspended and the standard animation plays until Afro Luffy is equipped again. Any future acquisition feature must also respect tournament exclusivity.
- During the event the existing Ranked lobby and match stage become an animated, hand-drawn Dressrosa Colosseum with cheering stands, pennants, flames and confetti; the existing battle finisher layers remain. The lobby includes its own countdown, top-three podium, prize showcase and live top-25 standings. The original lobby returns at the countdown deadline; a small final-results disclosure remains. Match presentation also follows event status. The eight-second event poll can delay the initial switch when the event starts; the countdown removes the takeover at its deadline.

## Verification

Run `npx tsx scripts/test-colosseum.ts`, `npx tsx scripts/test-luffy-form-skins.ts`, and `npm run typecheck`. Database end-to-end testing should use a disposable PostgreSQL database: apply the migrations, enable the feature, exercise human/bot/friendly/forfeit outcomes, concurrent finishes around the deadline, re-run settlement, and confirm the ledger and unlocks only pay once. Do not test by starting the production event.
