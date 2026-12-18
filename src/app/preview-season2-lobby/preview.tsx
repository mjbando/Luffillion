"use client";

import { useLayoutEffect, useState } from "react";
import Ranked from "@/components/ranked/Ranked";
import { installDemoApi } from "@/app/preview-colosseum/preview";
import { computeLevelProgress, DEFAULT_EQUIPPED_COSMETICS } from "@/data/battle-pass";
import { SEASON_TWO_LIVE } from "@/lib/release";

/**
 * Renders the exact `<Ranked />` component with zero wrapper chrome so desktop (1440×900)
 * and mobile (390×900) hero dimensions match production `/ranked` pixel-for-pixel.
 */
export default function Season2LobbyPreview({
  characterId,
  premium,
}: {
  characterId: string;
  premium: boolean;
}) {
  const [ready, setReady] = useState(false);

  useLayoutEffect(() => {
    const restore = installDemoApi({ season2Art: true });
    const demoFetch = window.fetch;
    let inQueue = false;

    window.fetch = async (input, init) => {
      const raw = typeof input === "string" ? input : input instanceof URL ? input.href : input.url;
      const url = new URL(raw, window.location.href);

      if (url.origin === window.location.origin) {
        if (url.pathname === "/api/presence") {
          return Response.json({ online: 14 });
        }
        if (url.pathname === "/api/ranked/colosseum") {
          return Response.json({ status: "unavailable", endsAt: null, entries: [], creator: false });
        }
        if (url.pathname === "/api/ranked") {
          if (init?.method === "POST" && typeof init.body === "string") {
            try {
              const body = JSON.parse(init.body) as { action?: string };
              if (body.action === "queue") inQueue = true;
              if (body.action === "unqueue") inQueue = false;
            } catch {
              /* ignore */
            }
          }
          const res = await demoFetch(input, init);
          const json = await res.json();
          if (json?.profile) {
            json.profile.characterId = characterId;
            json.profile.username = "JoyBoy";
            json.profile.title = "Yonko";
            json.profile.bounty = 5_600_000;
            json.profile.rankPoints = 5420;
            json.profile.rankTier = "legend";
            json.profile.rankName = "Legend I";
          }
          json.activeMatch = null;
          json.inQueue = inQueue;
          json.onlineCount = 14;
          if (Array.isArray(json.leaderboard) && json.leaderboard[0]) {
            json.leaderboard[0].characterId = characterId;
            json.leaderboard[0].username = "JoyBoy";
          }
          return Response.json(json);
        }
        if (url.pathname === "/api/battle-pass") {
          const xp = 5200;
          return Response.json({
            signedIn: true,
            season: SEASON_TWO_LIVE ? 2 : 1,
            title: SEASON_TWO_LIVE ? "The Void Century" : "Season 1",
            priceUsd: "2.99",
            headStartLevels: 10,
            premium,
            premiumUnlockedAt: premium ? "2026-12-21T05:00:00.000Z" : null,
            progress: computeLevelProgress(xp, premium),
            hintTokens: 3,
            doubleXpTokens: 2,
            doubleXpUntil: null,
            doubleXpActive: false,
            doubleRpTokens: 1,
            doubleRpUntil: null,
            doubleRpActive: false,
            streakProtectors: 2,
            claimedFree: [1, 2, 3, 5, 7, 9, 11],
            claimedPaid: premium ? [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12] : [],
            claimableCount: premium ? 4 : 2,
            ownedCosmetics: {
              name_color: ["default"],
              frame: ["default"],
              banner: ["default"],
              victory: ["default", "emet-haki-knot", "beast-storm-wrath", "nika-bonfire-dance"],
              death_anim: ["default"],
            },
            equipped: {
              ...DEFAULT_EQUIPPED_COSMETICS,
              character: characterId,
              victory: characterId === "nika" ? "nika-bonfire-dance" : "default",
            },
            ownsDavyJones: false,
            ownsMaccus: false,
            ownsZunesha: premium,
            ownsEmet: false,
            ownsBeastLuffy: false,
            ownsNika: false,
            xpBreakdown: { ranked_win: 3200, daily_solve: 2000 },
            paypalConfigured: true,
            creator: false,
          });
        }
      }
      return demoFetch(input, init);
    };

    setReady(true);
    return () => restore();
  }, [characterId, premium]);

  if (!ready) return null;
  return <Ranked />;
}
