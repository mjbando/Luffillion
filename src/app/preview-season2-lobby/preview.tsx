"use client";

import { useLayoutEffect, useState } from "react";
import Ranked from "@/components/ranked/Ranked";
import { installDemoApi } from "@/app/preview-colosseum/preview";
import {
  BATTLE_PASS_LEVELS,
  BATTLE_PASS_SEASON,
  BATTLE_PASS_TITLE,
  computeLevelProgress,
  DEFAULT_EQUIPPED_COSMETICS,
  type CosmeticKind,
} from "@/data/battle-pass";

/**
 * Renders the exact `<Ranked />` component with zero wrapper chrome so desktop (1440×900)
 * and mobile (390×900) hero & Battle Pass dimensions match production `/ranked` pixel-for-pixel.
 */
export default function Season2LobbyPreview({
  characterId,
  premium,
  xp = 5200,
}: {
  characterId: string;
  premium: boolean;
  xp?: number;
}) {
  const [ready, setReady] = useState(false);

  useLayoutEffect(() => {
    const restore = installDemoApi({ season2Art: true });
    const demoFetch = window.fetch;
    let inQueue = false;
    let currentChar = characterId;
    let eqNameColor = "default";
    let eqDeath = "default";
    let eqVictory = characterId === "nika" ? "nika-bonfire-dance" : "default";
    const progress = computeLevelProgress(xp, premium);
    const claimedFree = new Set<number>([1, 3]);
    const claimedPaid = new Set<number>(premium ? [1, 2, 3, 4] : []);
    const ownedCosmetics: Record<CosmeticKind, string[]> = {
      name_color: ["default", ...(premium ? ["dawn-amber"] : [])],
      frame: ["default"],
      banner: ["default"],
      victory: ["default"],
      death_anim: ["default", ...(premium ? ["drown"] : [])],
    };
    const ownedChars = new Set<string>([characterId]);

    function buildPassState() {
      let claimableCount = 0;
      for (const def of BATTLE_PASS_LEVELS) {
        if (def.level > progress.passLevel) break;
        if (def.free && def.free.type !== "placeholder" && !claimedFree.has(def.level)) claimableCount++;
        if (premium && def.paid.type !== "placeholder" && !claimedPaid.has(def.level)) claimableCount++;
      }
      return {
        signedIn: true,
        season: BATTLE_PASS_SEASON,
        title: BATTLE_PASS_TITLE,
        priceUsd: "2.99",
        headStartLevels: 0,
        premium,
        premiumUnlockedAt: premium ? "2026-12-21T05:00:00.000Z" : null,
        progress,
        hintTokens: 3,
        doubleXpTokens: 2,
        doubleXpUntil: null,
        doubleXpActive: false,
        doubleRpTokens: 1,
        doubleRpUntil: null,
        doubleRpActive: false,
        streakProtectors: 2,
        claimedFree: [...claimedFree].sort((a, b) => a - b),
        claimedPaid: [...claimedPaid].sort((a, b) => a - b),
        claimableCount,
        ownedCosmetics,
        equipped: {
          ...DEFAULT_EQUIPPED_COSMETICS,
          nameColor: eqNameColor,
          death: eqDeath,
          victory: eqVictory,
          character: currentChar,
        },
        ownsDavyJones: ownedChars.has("davy-jones"),
        ownsMaccus: ownedChars.has("maccus"),
        ownsZunesha: ownedChars.has("zunesha"),
        ownsEmet: ownedChars.has("emet"),
        ownsBeastLuffy: ownedChars.has("beast-luffy"),
        ownsNika: ownedChars.has("nika"),
        xpBreakdown: { ranked_win: Math.floor(xp * 0.6), daily: Math.floor(xp * 0.4) },
        paypalConfigured: true,
        creator: false,
      };
    }

    function grantSlotReward(level: number, track: "free" | "paid"): string | null {
      const def = BATTLE_PASS_LEVELS.find((d) => d.level === level);
      const reward = def ? (track === "free" ? def.free : def.paid) : null;
      if (!reward || level > progress.passLevel) return null;
      if (track === "paid" && !premium) return null;
      const set = track === "free" ? claimedFree : claimedPaid;
      if (set.has(level)) return null;
      set.add(level);
      if ((reward.type === "name_color" || reward.type === "death_anim" || reward.type === "victory") && reward.itemId) {
        if (!ownedCosmetics[reward.type].includes(reward.itemId)) ownedCosmetics[reward.type].push(reward.itemId);
      }
      if (reward.type === "character" && reward.itemId) {
        ownedChars.add(reward.itemId);
      }
      return reward.label;
    }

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
            json.profile.characterId = currentChar;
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
            json.leaderboard[0].characterId = currentChar;
            json.leaderboard[0].username = "JoyBoy";
          }
          return Response.json(json);
        }
        if (url.pathname === "/api/battle-pass") {
          if (init?.method === "POST" && typeof init.body === "string") {
            const body = JSON.parse(init.body) as {
              action?: string;
              level?: number;
              track?: "free" | "paid";
              kind?: string;
              itemId?: string;
            };
            if (body.action === "claim" && body.level && body.track) {
              const claimed = grantSlotReward(body.level, body.track);
              return Response.json({ claimed, mysteryReward: null, state: buildPassState() });
            }
            if (body.action === "claim_all") {
              const labels: string[] = [];
              for (const def of BATTLE_PASS_LEVELS) {
                if (def.level > progress.passLevel) break;
                const f = grantSlotReward(def.level, "free");
                if (f) labels.push(f);
                if (premium) {
                  const p = grantSlotReward(def.level, "paid");
                  if (p) labels.push(p);
                }
              }
              return Response.json({ claimedCount: labels.length, claimedLabels: labels, state: buildPassState() });
            }
            if (body.action === "equip" && body.kind && body.itemId) {
              if (body.kind === "character") currentChar = body.itemId;
              else if (body.kind === "name_color") eqNameColor = body.itemId;
              else if (body.kind === "death_anim") eqDeath = body.itemId;
              else if (body.kind === "victory") eqVictory = body.itemId;
              return Response.json({ state: buildPassState() });
            }
          }
          return Response.json(buildPassState());
        }
      }
      return demoFetch(input, init);
    };

    let cancelled = false;
    queueMicrotask(() => {
      if (!cancelled) setReady(true);
    });
    return () => {
      cancelled = true;
      restore();
    };
  }, [characterId, premium, xp]);

  if (!ready) return null;
  return <Ranked />;
}
