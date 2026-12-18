# Season 2 development notes

## Recovery checkpoint

- Baseline: `22a902a6a01bd81e5a63a7aa622472f63e78bd83` on branch `arena/93ccaa96-luffillion`. The working tree was clean before this work.
- No production database, live purchase API, reward entitlement, account data, or Season 1 progression is changed by this review.
- The Emet study is an original AI-generated pixel-art draft based on the supplied reference, reduced and color-keyed for the existing game's portrait scale. It is **not a finished character or unlock**. It currently uses a static image, not a character animation rig.
- The review route is available only in development with `SEASON2_ART_PREVIEW=1`, using the existing in-memory Colosseum demo API and the existing Ranked components. Demo data is not account data. The existing Afro Luffy portrait is overridden only within the review provider. The rest of the game uses the original portraits.
- The existing Davy Jones menu, 30-tier Season 1 pass, Season 1 economy, music, and animations remain unchanged.

## Inspection notes

- Ranked is rendered through `Ranked`, `RankedLobby`, `RankedMenu`, `RankedBattle`, and the scoped `ranked.css` / `davy-jones.css` theme. `CharacterPortrait` renders the pixel sprite system; higher-rarity sprites use layered body and aura data. Ranked match poses are orchestrated by `RankedBattle` and dedicated finisher components.
- Season 1 data and progression are hard-wired to the current season in `battle-pass.ts` and `battle-pass-server.ts`; changing the max tier or reward IDs in place would affect real data and purchases. A separate, season-scoped implementation is required before any release. Pricing and amounts have not been changed.
- Sound is synthesized through `sound.ts` and the Davy Jones music engine. All new soundscapes and three requested finishers remain unimplemented.
- Supplied Nika, Nika dance, Emet, and Zunesha references were available. Subsequent research identified Beast Luffy's recent monkey-like manga form; see [character reference research](season2-character-reference-research.md). “Beast Luffy” is the user's working name and the form's official color palette remains unconfirmed.

## Outstanding work

All four finished and animated characters, three choreographed finishers and soundtracks, Void Century lobby theme and music, 50-tier season pass, ownership/account integration, mobile/performance review, and full visual acceptance are still required. This study is not a release candidate.
