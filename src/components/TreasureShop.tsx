"use client";

import { useEffect, useRef, useState, type CSSProperties } from "react";
import { PackageOpen } from "lucide-react";
import BerryMark from "./BerryMark";
import "./treasure.css";
import CharacterPortrait from "./CharacterPortrait";
import ChestOpening, { type ChestReward } from "./ChestOpening";
import PixelChest from "./PixelChest";
import UnopenedChests, { type RewardOpenResult } from "./UnopenedChests";
import RedeemCodes, { type RedeemResult } from "./RedeemCodes";
import type { UnopenedChest } from "@/lib/ranked-achievements";
import { characterById, type CharacterId } from "@/data/playable-characters";
import { TREASURE_ROSTER } from "@/data/roster";
import { COINS_PER_ADVENTURE_LEVEL, COINS_PER_DAILY_VOYAGE, COINS_PER_RANKED_WIN } from "@/lib/coins";
import { BOUNTY_MILESTONES, RANKED_BERRY_ACHIEVEMENTS } from "@/lib/ranked-achievements";
import { CHARACTER_POOLS, CHEST_PRICES, chestOdds, rarityRank, TREASURE_CHESTS, TREASURE_RARITIES, TREASURE_RARITY_COLORS, type ChestRarity, type DailyShopOffer, type TreasureRarity } from "@/lib/treasure";
import type { Captain } from "@/lib/voyage";
import { voyageRequest } from "@/lib/voyage-client";
import { playChestReveal, playClick } from "@/lib/sound";

interface ChestOpeningRecord {
  chestRarity: ChestRarity;
  rewardRarity: TreasureRarity;
  characterId: CharacterId;
  duplicateCoins: number;
  cost: number;
  createdAt: string;
}

interface DailyShopPayload {
  day: string;
  serverNow: number;
  nextRotationInMs: number;
  offers: DailyShopOffer[];
}

interface ShopData {
  coins: number;
  unlockedCharacterIds: CharacterId[];
  recentOpenings: ChestOpeningRecord[];
  unopenedChests: UnopenedChest[];
  dailyShop?: DailyShopPayload;
  receivedAt?: number;
}

interface BuyDailyResult {
  coins: number;
  bought: {
    characterId: CharacterId;
    characterName: string;
    rewardRarity: TreasureRarity;
    cost: number;
  };
}

interface OpenResult {
  coins: number;
  result: ChestReward;
}

interface Session {
  id: number;
  chest: ChestRarity;
  reward: ChestReward | null;
}

function displayRarity(rarity: string) {
  return rarity[0].toUpperCase() + rarity.slice(1);
}

function oddsLabel(basisPoints: number) {
  return `${Number((basisPoints / 100).toFixed(2))}%`;
}

function formatShopCountdown(ms: number): string {
  const safe = Math.max(0, Math.floor(ms / 1000));
  const h = String(Math.floor(safe / 3600)).padStart(2, "0");
  const m = String(Math.floor((safe % 3600) / 60)).padStart(2, "0");
  const s = String(safe % 60).padStart(2, "0");
  return `${h}:${m}:${s}`;
}

const EARN_RULES = [
  { label: "Daily Voyage completed (or a missed day from the Archive)", coins: `+${COINS_PER_DAILY_VOYAGE}` },
  { label: "Adventure level beaten", coins: `+${COINS_PER_ADVENTURE_LEVEL}` },
  { label: "Ranked battle won", coins: `+${COINS_PER_RANKED_WIN}` },
  { label: "Bounty milestones (Ranked › Milestones)", coins: `+${BOUNTY_MILESTONES[0].berries} to +${BOUNTY_MILESTONES.at(-1)!.berries.toLocaleString()}` },
  { label: "Ranked achievements", coins: `+${Math.min(...RANKED_BERRY_ACHIEVEMENTS.map(a => a.berries))} to +${Math.max(...RANKED_BERRY_ACHIEVEMENTS.map(a => a.berries))}` },
];

export default function TreasureShop({ captain, onSignIn }: { captain: Captain | null; onSignIn: () => void }) {
  const [data, setData] = useState<ShopData | null>(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);
  const [session, setSession] = useState<Session | null>(null);
  const sessionCounter = useRef(0);
  const [chestListVersion, setChestListVersion] = useState(0);
  const [buyingId, setBuyingId] = useState<CharacterId | null>(null);
  const [boughtNotice, setBoughtNotice] = useState<string>("");
  const [reloadKey, setReloadKey] = useState(0);
  const [now, setNow] = useState(() => Date.now());
  const rolloverTriggeredRef = useRef<string | null>(null);
  const captainId = captain?.id;

  useEffect(() => {
    let active = true;
    voyageRequest<ShopData>("/api/treasure")
      .then((response) => {
        if (active) setData({ ...response, receivedAt: Date.now() });
      })
      .catch((cause) => { if (active) setError(cause instanceof Error ? cause.message : "Could not load the shop."); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [captainId, reloadKey]);

  useEffect(() => {
    const id = window.setInterval(() => {
      const currentNow = Date.now();
      setNow(currentNow);
      if (data?.dailyShop && data.receivedAt) {
        const remaining = data.dailyShop.nextRotationInMs - (currentNow - data.receivedAt);
        if (remaining <= -1500 && rolloverTriggeredRef.current !== data.dailyShop.day) {
          rolloverTriggeredRef.current = data.dailyShop.day;
          setReloadKey((k) => k + 1);
        }
      }
    }, 1000);
    return () => window.clearInterval(id);
  }, [data?.dailyShop, data?.receivedAt]);

  async function buyDailyRecruit(offer: DailyShopOffer) {
    if (!captain) {
      playClick();
      onSignIn();
      return;
    }
    if (!data || buyingId || Boolean(session) || data.coins < offer.price) return;
    playClick();
    setBuyingId(offer.characterId);
    setError("");
    setBoughtNotice("");
    try {
      const response = await voyageRequest<BuyDailyResult>("/api/treasure", "POST", { buyCharacterId: offer.characterId });
      playChestReveal(rarityRank(offer.rarity));
      setData((current) => current ? {
        ...current,
        coins: response.coins,
        unlockedCharacterIds: [...new Set([...current.unlockedCharacterIds, response.bought.characterId])],
      } : current);
      setBoughtNotice(`★ ${response.bought.characterName} joined your crew! Equip anytime in Characters.`);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Could not recruit this character.");
    } finally {
      setBuyingId(null);
    }
  }

  async function open(chest: ChestRarity) {
    if (!captain || !data || data.coins < CHEST_PRICES[chest]) return;
    if (session && !session.reward) return; // a roll is already in flight
    playClick();
    const id = ++sessionCounter.current;
    setSession({ id, chest, reward: null });
    setError("");
    try {
      const response = await voyageRequest<OpenResult>("/api/treasure", "POST", { chest });
      setSession((current) => current && current.id === id ? { ...current, reward: response.result } : current);
      setData((current) => current ? {
        ...current,
        coins: response.coins,
        unlockedCharacterIds: response.result.duplicateCoins
          ? current.unlockedCharacterIds
          : [...new Set([...current.unlockedCharacterIds, response.result.characterId])],
        recentOpenings: [{ ...response.result, createdAt: new Date().toISOString() }, ...current.recentOpenings].slice(0, 8),
      } : current);
    } catch (cause) {
      setSession((current) => current && current.id === id ? null : current);
      setError(cause instanceof Error ? cause.message : "The chest could not be opened.");
    }
  }

  const owned = new Set(data?.unlockedCharacterIds ?? []);

  function rewardOpened(response: RewardOpenResult) {
    setData((current) => current ? {
      ...current,
      coins: response.coins,
      unopenedChests: response.unopenedChests,
      unlockedCharacterIds: response.result.duplicateCoins
        ? current.unlockedCharacterIds
        : [...new Set([...current.unlockedCharacterIds, response.result.characterId])],
      recentOpenings: [{ ...response.result, createdAt: new Date().toISOString() }, ...current.recentOpenings].slice(0, 8),
    } : current);
  }

  function codeRedeemed(response: RedeemResult) {
    setData((current) => current ? {
      ...current,
      coins: response.coins,
      unopenedChests: response.unopenedChests,
      unlockedCharacterIds: response.characterNew && response.reward.characterId
        ? [...new Set([...current.unlockedCharacterIds, response.reward.characterId as CharacterId])]
        : current.unlockedCharacterIds,
    } : current);
    setChestListVersion((n) => n + 1); // remount so newly granted chests show up
  }

  return (
    <div className="px-3 py-3">
      <header className="mb-4 flex items-center gap-3">
        <div className="grid h-14 w-14 shrink-0 place-items-center border border-amber-300/25 bg-amber-300/[.06] text-amber-200">
          <PackageOpen size={32} />
        </div>
        <div className="min-w-0 flex-1">
          <p className="text-xs tracking-[.25em] text-amber-300">CAPTAIN&apos;S TREASURE</p>
          <h2 className="font-pixel-display text-xl font-bold text-white">Treasure Shop</h2>
          <p className="text-sm text-slate-400">Daily discounted recruits &amp; treasure chests.</p>
        </div>
      </header>

      {!captain && (
        <div className="mb-4 border border-amber-300/30 bg-amber-300/[.07] p-4 text-center">
          <p className="text-base text-slate-200">Sign in to earn berries, claim daily recruits, and open chests.</p>
          <button type="button" onClick={() => { playClick(); onSignIn(); }} className="px-btn mt-3 h-9 bg-amber-400 px-5 text-base text-amber-950 hover:bg-amber-300">
            SIGN IN / CREATE ACCOUNT ▸
          </button>
        </div>
      )}

      {captain && (
        <>
          <div className="mb-3 flex items-center justify-between border border-amber-300/30 bg-amber-300/[.07] px-4 py-3">
            <span className="text-sm tracking-wider text-amber-100">YOUR BERRIES</span>
            <span className="flex items-center gap-2 font-pixel text-3xl tabular-nums text-amber-200">
              <BerryMark size={20} /> {loading ? "…" : (data?.coins ?? 0).toLocaleString()}
            </span>
          </div>

          <details className="mb-4 border border-white/10 bg-white/[.02] px-3 py-2 text-sm text-slate-300">
            <summary className="cursor-pointer text-amber-100">How to earn berries</summary>
            <ul className="mt-2 space-y-1">
              {EARN_RULES.map((rule) => (
                <li key={rule.label} className="flex justify-between gap-3">
                  <span>{rule.label}</span>
                  <span className="shrink-0 tabular-nums text-amber-200">{rule.coins}</span>
                </li>
              ))}
            </ul>
            <p className="mt-2 text-xs text-slate-500">Duplicate recruits refund half the chest&apos;s price.</p>
          </details>
        </>
      )}

      {error && <p role="alert" className="ts-error mb-3">{error}</p>}
      {boughtNotice && (
        <p role="status" className="mb-3 border border-emerald-400/40 bg-emerald-400/10 px-3 py-2 text-sm text-emerald-200">
          {boughtNotice}
        </p>
      )}
      {!data && !error && <p role="status" className="py-4 text-center text-cyan-200">Loading today&apos;s shop…</p>}

      {captain && data && <RedeemCodes onRedeemed={codeRedeemed} />}

      {captain && data && <UnopenedChests key={chestListVersion} chests={data.unopenedChests ?? []} coins={data.coins} onOpened={rewardOpened} />}

      {data?.dailyShop && data.dailyShop.offers.length > 0 && (() => {
        const rotationRemaining = Math.max(0, data.dailyShop.nextRotationInMs - (now - (data.receivedAt ?? now)));
        return (
          <section className="mb-5 border border-amber-300/30 bg-gradient-to-b from-amber-300/[.07] via-[#0c1930]/80 to-[#091326] p-3" aria-labelledby="daily-shop-heading">
            <div className="mb-2.5 flex flex-wrap items-center justify-between gap-2 border-b border-white/10 pb-2">
              <div>
                <p className="text-[11px] tracking-[.24em] text-amber-300">DAILY FEATURED RECRUITS</p>
                <h3 id="daily-shop-heading" className="font-pixel-display text-lg leading-tight text-white">Today&apos;s Wanted Board</h3>
              </div>
              <div className="flex items-center gap-1.5 border border-cyan-400/35 bg-[#081326] px-2.5 py-1 text-right">
                <span className="text-[11px] tracking-[.16em] text-slate-400">NEXT DAY</span>
                <span className="font-pixel-display text-base tabular-nums text-cyan-300" aria-label="Countdown to next shop rotation">
                  {formatShopCountdown(rotationRemaining)}
                </span>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
              {data.dailyShop.offers.map((offer) => {
                const character = characterById(offer.characterId);
                const color = TREASURE_RARITY_COLORS[offer.rarity];
                const isOwned = owned.has(offer.characterId);
                const canAfford = (data.coins ?? 0) >= offer.price;
                const discountPct = Math.round((1 - offer.price / offer.originalPrice) * 100);
                return (
                  <article
                    key={offer.characterId}
                    data-daily-offer={offer.characterId}
                    className={`ts-card ts-card-${offer.rarity} relative flex flex-col p-3`}
                    style={{ "--ts-color": color } as CSSProperties}
                  >
                    <div className="mb-2 flex items-center justify-between gap-1.5">
                      <span className="text-xs font-semibold uppercase tracking-[.18em]" style={{ color }}>
                        {displayRarity(offer.rarity)}
                      </span>
                      {discountPct > 0 && (
                        <span className="border border-rose-400/60 bg-rose-500/20 px-1.5 py-0.5 text-xs font-bold tracking-wider text-rose-200">
                          -{discountPct}% OFF
                        </span>
                      )}
                    </div>

                    <div className="mb-2.5 flex items-center gap-3">
                      <div className="grid h-20 w-20 shrink-0 place-items-center border border-white/10 bg-[#071122]">
                        <CharacterPortrait characterId={offer.characterId} size={72} />
                      </div>
                      <div className="min-w-0 flex-1">
                        <h4 className="truncate font-pixel-display text-lg leading-tight text-white">{character.shortName}</h4>
                        <p className="truncate text-sm leading-snug" style={{ color }}>{character.epithet}</p>
                        <div className="mt-1.5 flex items-baseline gap-2">
                          <span className="flex items-center gap-1 font-pixel-display text-xl tabular-nums text-amber-200">
                            <BerryMark size={15} />
                            {offer.price.toLocaleString()}
                          </span>
                          {offer.originalPrice > offer.price && (
                            <span className="text-sm tabular-nums text-slate-500 line-through">
                              {offer.originalPrice.toLocaleString()}
                            </span>
                          )}
                        </div>
                      </div>
                    </div>

                    <p className="mb-3 line-clamp-2 text-xs leading-snug text-slate-400">{character.detail}</p>

                    {isOwned ? (
                      <div className="mt-auto grid h-9 place-items-center border border-emerald-400/35 bg-emerald-400/10 text-sm tracking-wider text-emerald-200">
                        ✓ ALREADY IN CREW
                      </div>
                    ) : !captain ? (
                      <button
                        type="button"
                        onClick={() => { playClick(); onSignIn(); }}
                        className="ts-btn ts-btn-gold mt-auto h-9 w-full"
                      >
                        SIGN IN TO RECRUIT ▸
                      </button>
                    ) : (
                      <button
                        type="button"
                        disabled={loading || Boolean(session) || Boolean(buyingId) || !canAfford}
                        onClick={() => void buyDailyRecruit(offer)}
                        className="ts-btn ts-btn-gold mt-auto h-9 w-full"
                      >
                        {buyingId === offer.characterId
                          ? "RECRUITING…"
                          : canAfford
                            ? `RECRUIT ${character.shortName.toUpperCase()}`
                            : `NEED ${(offer.price - data.coins).toLocaleString()} MORE BERRIES`}
                      </button>
                    )}
                  </article>
                );
              })}
            </div>
          </section>
        );
      })()}

      {captain && data && (
        <>
          <h3 className="mb-2 font-pixel-display text-lg text-white">TREASURE CHESTS</h3>
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              {TREASURE_CHESTS.map((chest) => {
                const price = CHEST_PRICES[chest];
                const odds = chestOdds(chest);
                const color = TREASURE_RARITY_COLORS[chest];
                const canAfford = data.coins >= price;
                const isDivine = chest === "divine";
                return (
                  <article
                    key={chest}
                    className={`ts-card ts-card-${chest} p-3${isDivine ? " sm:col-span-2" : ""}`}
                    style={{ "--ts-color": color } as CSSProperties}
                  >
                    {isDivine && (
                      <p className="mb-2 flex items-center justify-between text-[11px] tracking-[.22em] text-cyan-200/90">
                        <span>✦ CELESTIAL APEX VAULT</span>
                        <span className="text-amber-200">GUARANTEED MYTHIC OR DIVINE</span>
                      </p>
                    )}
                    <div className="mb-2 flex items-center gap-3">
                      <PixelChest chest={chest} size={isDivine ? 64 : 52} className="ts-card-chest shrink-0" />
                      <div className="min-w-0 flex-1">
                        <h3 className="font-pixel-display text-lg leading-tight" style={{ color }}>
                          {isDivine ? "✦ Divine Chest ✦" : `${displayRarity(chest)} Chest`}
                        </h3>
                        <span className="flex items-center gap-1 text-base text-amber-200"><BerryMark size={14} /> {price.toLocaleString()}</span>
                        {isDivine && (
                          <p className="mt-0.5 text-xs text-slate-300">
                            Forged from Void Century Poneglyph stone — houses the Sovereign Gods of the Sea.
                          </p>
                        )}
                      </div>
                    </div>
                    <div className="mb-3 grid grid-cols-2 gap-x-3 gap-y-0.5 text-xs">
                      {TREASURE_RARITIES.filter((rarity) => odds[rarity] > 0).map((rarity) => (
                        <span key={rarity} className="flex justify-between gap-1 text-slate-400">
                          <span style={{ color: TREASURE_RARITY_COLORS[rarity] }}>{displayRarity(rarity)}</span>
                          <span className="tabular-nums">{oddsLabel(odds[rarity])}</span>
                        </span>
                      ))}
                    </div>
                    <button
                      type="button"
                      disabled={loading || Boolean(session) || !canAfford}
                      onClick={() => void open(chest)}
                      className="ts-btn ts-btn-gold h-9 w-full"
                    >
                      {canAfford ? (isDivine ? "UNSEAL DIVINE VAULT" : "OPEN CHEST") : `NEED ${(price - data.coins).toLocaleString()} MORE BERRIES`}
                    </button>
                  </article>
                );
              })}
          </div>

          <section className="mt-5 border-t border-white/10 pt-3">
            <h3 className="mb-1 font-pixel-display text-lg text-white">TREASURE RECRUITS</h3>
            <p className="mb-2 text-xs text-slate-400">{TREASURE_ROSTER.length} characters, including the Straw Hats and legends that achievements used to award.</p>
            <div className="space-y-1.5">
              {[...TREASURE_RARITIES].map((rarity) => {
                const pool = CHARACTER_POOLS[rarity];
                const have = pool.filter((id) => owned.has(id)).length;
                return (
                  <details key={rarity} className="ts-pool border border-white/10 bg-white/[.02]" style={{ "--ts-color": TREASURE_RARITY_COLORS[rarity] } as CSSProperties}>
                    <summary className="flex cursor-pointer items-center gap-2 px-2 py-1.5 text-sm">
                      <span className="w-20 shrink-0" style={{ color: TREASURE_RARITY_COLORS[rarity] }}>{displayRarity(rarity)}</span>
                      <span className="h-1 flex-1 bg-white/10"><span className="block h-full" style={{ width: `${have / pool.length * 100}%`, background: TREASURE_RARITY_COLORS[rarity] }} /></span>
                      <span className="w-14 shrink-0 text-right tabular-nums text-slate-300">{have}/{pool.length}</span>
                    </summary>
                    <div className="flex flex-wrap gap-1 px-2 pb-2">
                      {pool.map((id) => {
                        const character = characterById(id);
                        const mine = owned.has(id);
                        return (
                          <span key={id} title={mine ? character.name : `??? · ${displayRarity(rarity)}`}
                            className={`border ${mine ? "border-amber-300/50 bg-amber-300/[.06]" : "border-white/10 bg-white/[.02]"}`}>
                            <CharacterPortrait characterId={id} size={36} className={mine ? "" : "brightness-0 opacity-60"} />
                          </span>
                        );
                      })}
                    </div>
                  </details>
                );
              })}
            </div>
          </section>

          {!!data.recentOpenings.length && (
            <section className="mt-5 border-t border-white/10 pt-3">
              <h3 className="mb-2 font-pixel-display text-lg text-white">RECENT FINDS</h3>
              <ul className="space-y-1.5">
                {data.recentOpenings.map((item, index) => {
                  const character = characterById(item.characterId);
                  return (
                    <li key={`${item.createdAt}:${index}`} className="flex items-center gap-2 border border-white/5 bg-white/[.03] px-2 py-1.5">
                      <CharacterPortrait characterId={character.id} size={34} />
                      <span className="min-w-0 flex-1 truncate text-sm text-slate-200">{character.shortName}</span>
                      <span className="shrink-0 text-xs" style={{ color: TREASURE_RARITY_COLORS[item.rewardRarity] }}>{displayRarity(item.rewardRarity)}</span>
                      {item.duplicateCoins > 0 && <span className="shrink-0 text-xs text-amber-200">+{item.duplicateCoins}</span>}
                    </li>
                  );
                })}
              </ul>
            </section>
          )}
        </>
      )}

      {session && (
        <ChestOpening
          key={session.id}
          chest={session.chest}
          reward={session.reward}
          coins={data?.coins ?? 0}
          onAgain={() => void open(session.chest)}
          onClose={() => setSession(null)}
        />
      )}
    </div>
  );
}
