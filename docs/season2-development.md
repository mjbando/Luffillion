# Luffillion Season Two: The Void Century — Architecture, Release & Verification Guide

## 1. Release Switch & Zero-Regression Guarantee

Season Two is gated behind a single compile/runtime flag in `src/lib/release.ts`:

```ts
export const SEASON_TWO_LIVE = process.env.NEXT_PUBLIC_SEASON_TWO === "on";
```

- **Flag OFF (default — `NEXT_PUBLIC_SEASON_TWO` unset)**:
  - Season 1 (*Curse of Davy Jones*) remains 100% active across Ranked (`DavyJonesScene`, `.rk-dj`, Davy Jones waltz music, `RANKED_SEASON_1` clock/floors) and Battle Pass (`BATTLE_PASS_SEASON = 1`, `BATTLE_PASS_LEVELS_S1`, `premium_s1`, Season 1 cosmetics and characters).
  - Season 2 characters and finishers remain hidden from active Season 1 catalogs while staying safely registered in sprite/portrait/locker registries.
- **Flag ON (`NEXT_PUBLIC_SEASON_TWO=on`)**:
  - Ranked activates `RANKED_SEASON_2` (`2026-12-21T05:00:00Z` -> `2027-01-20T05:00:00Z`), `VoidCenturyScene` (`.rk-vc`), and the 76 BPM Void Century procedural soundtrack.
  - Battle Pass activates Season 2 (*The Void Century*, 30 tiers, `$2.99` USD), `premium_s2` ownership, `VoidCenturyPassArt` showcase, and automatic Immortal Season 2 Battle Pass entitlement redemption.
  - All Season 1 unlocks (`davy-jones`, `maccus`, `koleniko`, `summon-the-kraken`, Season 1 name colors/deaths, `captain_progression.xp`, berries, chests, tokens) remain intact and usable.

---

## 2. Delivered Features

### Feature 1 — Four Season 2 Characters & Sprites
- **`zunesha`** (*Zunesha, Phantom Titan* — Epic, Season 2 Paid Lv 12): Native 64×64 HD pixel sprite + 24×24 3-frame runner (`src/components/pixel/season2-zunesha.ts`).
- **`emet`** (*Emet, The Iron Giant* — Legendary, Season 2 Paid Lv 23): Native 72×72 HD pixel sprite + 24×24 3-frame runner (`src/components/pixel/season2-emet.ts`) with split `body`/`aura` rig.
- **`beast-luffy`** (*Beast Luffy, Storm-God Sovereign* — Mythic, Season 2 Paid Lv 30): Native 88×88 HD pixel sprite + 24×24 3-frame runner (`src/components/pixel/season2-beast-luffy.ts`) with split `body`/`aura` rig and `1.30×` battle scale (`CHARACTER_BATTLE_SCALE` in `src/components/CharacterPortrait.tsx`).
- **`nika`** (*Sun God Nika* — Mythic, Season 2 Free Lv 30): Native 80×80 HD pixel sprite + 24×24 3-frame runner (`src/components/pixel/season2-nika.ts`) with split `body`/`aura` rig.
- Ownership & isolation: All four are excluded from Treasure Shop and Mystery Box random rolls (`BATTLE_PASS_CHARACTER_IDS` in `src/lib/berries-server.ts` & `src/lib/battle-pass-server.ts`) and unlock strictly through Season 2 Battle Pass tier claims (or creator override).

### Feature 2 — Three Character-Bound 8–12s Ranked Victory Cinematics
- **`emet-haki-knot`** (*Emet's Haki Knot* — Mythic, Paid Lv 18, bound to `emet`, `9.6s`): Joy Boy's sealed Conqueror's Haki rope unseals across the arena (`src/components/ranked/EmetHakiKnotFinisherFx.tsx` + `playEmetHakiKnotFinisher()` in `src/lib/sound.ts`).
- **`nika-bonfire-dance`** (*Nika's Bonfire Dance* — Mythic, Paid Lv 24, bound to `nika`, `9.8s`): Skypiea bonfire silhouette & Drums of Liberation (`DON! DO-DO! TO-TO!`) (`src/components/ranked/NikaBonfireFinisherFx.tsx` + `playNikaBonfireFinisher()`).
- **`beast-storm-wrath`** (*Storm-God Wrath* — Mythic, Paid Lv 27, bound to `beast-luffy`, `10.4s`): Primal storm-cloud ascension, black-crimson lightning cleave, and `1.30×`-safe vertical choreography (`src/components/ranked/BeastStormWrathFinisherFx.tsx` + `playBeastStormWrathFinisher()`).
- Character-binding enforced server-side and client-side via `requiredCharacterForVictory()` / `effectiveVictoryAnimation()` (`src/lib/colosseum.ts`), mirroring P1 (`left`) and P2 (`right`) stages and honoring `prefers-reduced-motion`.

### Features 3 & 4 — Void Century Ranked Lobby & Procedural Soundtrack
- **Scenery (`src/components/ranked/VoidCenturyScene.tsx` + `src/app/ranked/void-century.css`)**: Eclipse corona, Poneglyph monoliths, Zunesha silhouette horizon, Void reliquary chest, Dawn Goldsunwheel search pulse, and starry cosmos backdrop — preserving exact `.rk-port` geometry (`1200×462` desktop, `350×407` mobile).
- **Clock & Season Scoping (`src/lib/ranked.ts`, `src/lib/ranked-server.ts`, `src/lib/season-prize-server.ts`)**: `RANKED_SEASON_2` (`2026-12-21T05:00:00Z` -> `2027-01-20T05:00:00Z`) with season-scoped RP floor clamping and Season 1 Immortal Season 2 Battle Pass prize preservation.
- **Procedural Soundtrack (`src/lib/void-century-music-engine.ts`, `src/lib/void-century-music.ts`)**: 76 BPM D-Dorian / A-Aeolian Web Audio score (stone sub-drone, resonant Poneglyph chimes, Breath-of-All-Things flute/pad, distant ceremonial drums) sharing global mute and battle-ducking controls.

### Feature 5 — Season 2 Battle Pass ("The Void Century")
- **30-Tier Economy Parity (`src/data/battle-pass.ts`)**: Exact `$2.99` USD price, `12,000` XP total curve, and 100% identical currency/consumable/chest/Mystery Box totals to Season 1 (`975` Free / `2,450` Paid Berries, `5` Free / `8` Paid Hint Tokens, `1` Free / `5` Paid Double XP, `1` Paid Double RP, `1` Paid Streak Protector, `2` Paid Mystery Boxes, and matching Uncommon/Rare/Epic/Legendary chests).
- **Schema & Isolation (`src/db/schema.ts`, `src/lib/battle-pass-server.ts`)**:
  - Added `captain_progression.premium_s2` (`integer NOT NULL DEFAULT 0`) alongside untouched `premium_s1`.
  - Season-scoped `battle_pass_claims (account_id, season, level, track)`, `s2:free:*` / `s2:paid:*` chest & berry ledger reason keys, and `bp:s2:<accountId>` PayPal `custom_id` validation.
  - Automatic idempotent redemption of `battle_pass_entitlements (account_id, season = 2)` (`redeemSeason2EntitlementsV1` + per-account `ensureSeasonEntitlementRedeemed`) so Season 1 Immortal captains receive the Season 2 Paid Pass automatically on launch.
- **Bespoke Void Century Showcase (`src/components/pass-art/VoidCenturyPassArt.tsx`, `src/components/BattlePassModal.tsx`, `src/app/battle-pass.css`)**: Dawn Gold + Poneglyph Indigo `.bp-season-2` styling, `ZuneshaMarker` tier indicator, veiled/unveiled Tier 30 Dual Mythic showcase (*Drums of Liberation* `nika` Free Lv 30 + *Storm-God Sovereign* `beast-luffy` Paid Lv 30), and 2×2 secondary showcase (`zunesha` Lv 12, `emet-haki-knot` Lv 18, `emet` Lv 23, `beast-storm-wrath` Lv 27).

---

## 3. Gated Development Preview Routes (`SEASON2_ART_PREVIEW=1`)

All preview routes return `404` unless `NODE_ENV === "development"` and `SEASON2_ART_PREVIEW === "1"`:
- `/preview-season2-lobby` — Full Void Century Ranked Lobby + interactive Season 2 Battle Pass sandbox (`?char=nika|beast-luffy|emet|zunesha|luffy&premium=0|1&xp=0..12000&queue=0|1`).
- `/preview-season2-finishers` — Interactive Ranked Battle + 3 Season 2 Victory Finisher stage harness (`?finisher=emet-haki-knot|nika-bonfire-dance|beast-storm-wrath&winner=left|right&mode=finisher|active`).
- `/preview-season2-roster` — Side-by-side HD & runner sprite gallery for all four Season 2 characters across poses and sizes.

---

## 4. Verification & Test Suite Inventory

- **PostgreSQL Integration Suites** (verified against real PostgreSQL 16 via PGlite):
  - `scripts/test-season2-battle-pass.ts` (`NEXT_PUBLIC_SEASON_TWO=on`): S1/S2 economy parity, S1 (`premium_s1`) -> S2 (`premium_s2`) isolation, mocked PayPal `$2.99` `bp:s2:<id>` order & capture, all 30 S2 Free & Paid claims, character-bound finisher equip enforcement, and Immortal `battle_pass_entitlements (season = 2)` auto-redemption.
  - `scripts/test-battle-pass-checkout.ts`, `scripts/test-pass-features-integration.ts`, `scripts/test-pass-progress-preservation.ts` (`NEXT_PUBLIC_SEASON_TWO` unset): Season 1 checkout, 42-slot concurrency, and XP placement preservation.
- **Playwright Browser & Visual Suites**:
  - `scripts/test-season2-finishers.cjs`: Desktop (`1440×900`), mobile (`390×900`), `left`/`right` winner choreography, `beast-luffy` `1.30×` stage containment, and `prefers-reduced-motion` across all 3 finishers.
  - `scripts/test-season2-lobby.cjs`: Void Century Ranked Lobby (`1200×462` desktop, `350×407` mobile), searching state, and `prefers-reduced-motion`.
  - `scripts/test-season2-pass-ui.cjs`: Season 2 Battle Pass at `1440×900` & `390×900` (veiled Free, Tier 30 Paid unlocked, `CLAIM ALL`, character-bound quick-equip, zero horizontal overflow) with visual reference captures in `docs/season2-reference/pass/`.
  - `scripts/test-season1-flag-isolation.cjs`: Live Season 1 server (`NEXT_PUBLIC_SEASON_TWO` unset) confirming `.rk-dj .rk-port` (`1200×462` / `350×407`), *Curse of Davy Jones* Season 01 Battle Pass, zero `.rk-vc`/`.bp-season-2` leaks, and `404` on `/preview-season2-lobby`.
- **Unit, Static & Build Checks**:
  - `scripts/test-season2-sprites.ts`, `scripts/test-ranked-clock.ts`, `scripts/test-koleniko-art.ts`, `scripts/test-luffy-form-skins.ts`, `scripts/test-daily-dec18.ts`, `scripts/test-ranked-feedback.ts`.
  - `npx tsc --noEmit`, `npm run lint` (0 errors), and `npm run build` with `NEXT_PUBLIC_SEASON_TWO` both unset and `"on"`.
