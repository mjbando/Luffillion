# Grand Clash development status

Grand Clash is **not ready to play or deploy**. Its page deliberately returns 404, and the prototype API files are named `route.draft.ts` so Next.js does not register them. There are no links from existing modes. The dedicated server prototype refuses to start. These are intentional safeguards, not a feature flag to enable a release.

For a local-only gameplay/art prototype, run `GRAND_CLASH_PREVIEW=1 DAILY_PREVIEW=1 npx next dev -H 0.0.0.0 -p 3001` and open `/preview-grand-clash` (or the server root). This route is available only with that opt-in in development; it has no networking, results reporting, or progression. It uses an AI opponent and unfinished art and gameplay, and is silent. `DAILY_PREVIEW=1` isolates its Next build output from the normal dev server.

## Implemented foundations

- Data contracts, fighter/stage/item definitions, a fixed-tick simulation, input and camera modules, rendering and synthetic announcer/audio prototypes live under `src/grand-clash/`.
- `npx tsx scripts/test-grand-clash-engine.ts` runs engine smoke tests. These do not establish gameplay balance, performance, full mechanical correctness, or production readiness.
- UI, multiplayer, and progression are **drafts**, not a working online game. Nothing in them should be treated as authoritative or complete.
- `npx tsx scripts/test-grand-clash-hub.ts` checks bounded input tick windows, per-player input retention, duplicate queues, room slots, disconnect behavior, and a reconnect primitive. The reconnect primitive requires a transport to authenticate the player's identity and room membership; it does not do so itself.
- `npx tsx scripts/test-grand-clash-websocket.ts` tests a `ws`-based transport primitive with origin checks, bounded payloads, authentication timeouts and expiring single-use tickets. `npx tsx scripts/test-grand-clash-hub-websocket.ts` exercises an isolated hub adapter with real sockets, host authorization and reconnect. Neither is wired into the application. An authenticated, same-origin ticket issuer must verify room membership, and the transport and Next server must share the same ticket store and hub before use.
- `npx tsx scripts/test-grand-clash-prediction.ts` checks an isolated whole-state rollback/replay primitive. It is not integrated with network input scheduling, remote-input estimation, rendering, or effect deduplication.

## Release blockers

1. Replace the prototype networking with an authenticated, origin-checked and bounded WebSocket transport that actually shares the authoritative hub with the Next server. Bind player identity and room membership server-side, validate/rate-limit inputs and commands, restrict host actions, handle disconnect/reconnect, and clean up rooms and queues. Implement and verify real client prediction/reconciliation; don't label CPU games as online.
2. Record ranked outcomes only from a validated server-owned match. The draft report code trusts client-supplied results and **must not be exposed**. Progression writes need atomic transactions, durable idempotency, concurrent-update protection, appropriate season handling and daily/weekly challenge resets. Never fall back silently to ephemeral ranked data.
3. Complete and verify the game flow, menus, HUD, training, controller remapping, touch controls, selection, map voting, results and accessibility. Replace misleading/incomplete UI and any art or animations that fall short of the requested quality; the current renderer and cinematics have not passed visual review.
4. Test determinism and combat behavior much more broadly; run multi-client browser tests with real connections and loss/reconnect cases, PostgreSQL integration/concurrency tests, accessibility and performance tests, and regressions for existing modes. Only expose routes and add navigation after those checks pass.

Existing Luffillion modes and rankings remain separate. No Grand Clash production deployment has been authorized.
