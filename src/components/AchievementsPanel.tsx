"use client";

import { LocalText, Reset } from "./LocalTime";
import { useEffect, useRef, useState, type CSSProperties } from "react";
import PixelEmblem, { type EmblemKind } from "./pixel-emblems";
import CharacterPortrait from "./CharacterPortrait";
import { ACHIEVEMENTS, activeAchievements, formatBerries, type AchievementReport } from "@/lib/achievements";
import { RETIRED_RECRUITS, TREASURE_ROSTER, rosterEntry } from "@/data/roster";
import { CREATOR_CHARACTERS, ownsCreatorCharacter, PLAYABLE_CHARACTERS, characterById, type CharacterId, type PlayableCharacter } from "@/data/playable-characters";
import { CHEST_CHARACTERS, CHEST_RARITIES, type ChestCharacterRarity } from "@/data/chest-characters";
import { TREASURE_RARITY_COLORS, rarityLabelColor } from "@/lib/treasure";
import type { Captain } from "@/lib/voyage";
import { voyageRequest } from "@/lib/voyage-client";
import { playClick } from "@/lib/sound";
import { UPDATE_LIVE } from "@/lib/release";
import { ACHIEVEMENT_SEASON_2, achievementSeason } from "@/lib/achievement-season";
import { activeRankedAchievements, STRAW_HAT_CREW, type ColosseumHonorStatus, type MilestoneReport, type RankedAchievementStatus, type RankedBerryAchievementStatus, type UnopenedChest } from "@/lib/ranked-achievements";
import { COLOSSEUM_WINNER_ACHIEVEMENT } from "@/lib/colosseum";
import { ColosseumChampionMedallion } from "./ranked/ColosseumChampionBadge";
import { LaughTaleMedallion } from "./ranked/LaughTaleBadge";
import { CorridaMedallion } from "./ranked/CorridaBadge";
import { CORRIDA_BADGE } from "@/lib/colosseum";
import { RaidBossMedallion } from "./ranked/RaidBossBadge";
import { RAID_BOSS_BADGE } from "@/lib/raid-boss";

const STRAW_HAT_IDS: ReadonlySet<string> = new Set(STRAW_HAT_CREW);
import { berriesLabel } from "@/lib/coins";
import BerryMark from "./BerryMark";
import PixelChest from "./PixelChest";
import UnopenedChests, { type RewardOpenResult } from "./UnopenedChests";

const rankedEmblem = (a: RankedBerryAchievementStatus): EmblemKind => {
  switch (a.goal) {
    case "wins": return a.target >= 100 ? "pirate-king" : a.target >= 50 ? "rising" : a.target >= 10 ? "rookie" : "swords";
    case "streak": return a.target >= 10 ? "will" : a.target >= 5 ? "crew" : "unstoppable";
    case "answer-streak": return a.target >= 100 ? "unstoppable" : a.target >= 50 ? "deep-lore" : a.target >= 25 ? "encyclopedia" : "no-mistakes";
    case "comeback": return "will";
    case "day-most-wanted": return "wanted";
    case "day-top3": return "seal";
    case "luffillion": return "perfect";
    case "giant-slayer": return "swords";
    case "showdowns": return "yonko";
    case "crew": return "crew";
    case "straw-hats": return "gold-hat";
    case "pvp-wins": return "swords";
    case "flawless": return "no-mistakes";
    case "chests": return "treasure";
    case "recruits": return a.target >= 15 ? "explorer" : "crew";
  }
};

const dateLabel = (iso: string) => new Date(iso).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
export type AchievementCollection = AchievementReport & {
  equippedCharacter: CharacterId;
  chestUnlockedCharacterIds: string[];
  /** Treasure update: everything this captain can equip, and their ranked bounty. */
  ownedCharacterIds?: string[];
  bounty?: number;
  berries?: number;
  ranked?: RankedAchievementStatus[];
  rankedBerryAchievements?: RankedBerryAchievementStatus[];
  milestones?: MilestoneReport;
  unopenedChests?: UnopenedChest[];
  colosseumHonor?: ColosseumHonorStatus;
  /** Laugh Tale and Weekly Raid, once each exists. */
  honors?: ColosseumHonorStatus[];
};

/**
 * Where the panel is shown once the treasure update is live:
 * "voyage" = daily-voyage achievements (hamburger), "ranked" = ranked achievements,
 * "characters" = the character collection (both in the Ranked menu).
 */
export type AchievementsMode = "voyage" | "ranked" | "characters";

export default function AchievementsPanel({ captain, refreshKey, onUnlock, equippedCharacter, onEquip, mode = "voyage", onBerries, initialReport, loadReport }: {
  mode?: AchievementsMode;
  initialReport?: AchievementCollection | null;
  loadReport?: () => Promise<AchievementCollection>;
  /** Called with the new berry balance after a claim. */
  onBerries?: (berries: number) => void;
  captain: Captain;
  refreshKey: string;
  onUnlock: (ids: string[]) => void;
  equippedCharacter: CharacterId;
  onEquip: (id: CharacterId, accountId: string) => void;
}) {
  const [report, setReport] = useState<AchievementCollection | null>(initialReport ?? null);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [retry, setRetry] = useState(0);
  const [filter, setFilter] = useState<"all" | "earned" | "locked">("all");
  const [view, setView] = useState<"badges" | "crew" | "ranked">("badges");
  const [chestTier, setChestTier] = useState<ChestCharacterRarity | "all">("all");
  const [equipping, setEquipping] = useState<CharacterId | null>(null);
  const [showRequirement, setShowRequirement] = useState<string | null>(null);
  const [claiming, setClaiming] = useState<string | null>(null);
  const section = useRef<HTMLElement>(null);
  const live = useRef(true);
  const selectionVersion = useRef(0);
  useEffect(() => { live.current = true; return () => { live.current = false; }; }, []);

  useEffect(() => {
    const version = selectionVersion.current;
    const ctrl = new AbortController();
    (loadReport ? loadReport() : voyageRequest<AchievementCollection>("/api/account/achievements", "GET", undefined, ctrl.signal))
      .then(d => {
        if (ctrl.signal.aborted) return;
        setError(""); setReport(d); onUnlock(d.newlyUnlocked);
        if (version === selectionVersion.current) onEquip(d.equippedCharacter, captain.id);
      }).catch(e => { if (!ctrl.signal.aborted) setError(e instanceof Error ? e.message : "Couldn't load achievements."); });
    return () => ctrl.abort();
  }, [captain.id, retry, refreshKey, onUnlock, onEquip, loadReport]);

  useEffect(() => {
    if (view !== "badges" || !showRequirement) return;
    const el = section.current?.querySelector<HTMLDetailsElement>(`[data-achievement="${showRequirement}"]`);
    if (el) { el.open = true; el.scrollIntoView({ block: "nearest" }); el.querySelector<HTMLElement>("summary")?.focus(); }
    const frame = requestAnimationFrame(() => setShowRequirement(null));
    return () => cancelAnimationFrame(frame);
  }, [view, showRequirement]);

  async function claim(kind: "legacy" | "ranked", id: string) {
    if (claiming) return;
    playClick(); setClaiming(id); setError(""); setNotice("");
    try {
      if (kind === "legacy") {
        const data = await voyageRequest<AchievementReport & { paid: number; berries: number }>("/api/account/achievements", "POST", { claim: "voyage", id });
        if (!live.current) return;
        setReport(r => r ? { ...r, achievements: data.achievements, berries: data.berries } : r);
        setNotice(data.paid ? `+${berriesLabel(data.paid)} added. You have ${berriesLabel(data.berries)}.` : "Already claimed.");
        onBerries?.(data.berries);
      } else {
        const data = await voyageRequest<{ paid: number; berries: number; rankedBerryAchievements: RankedBerryAchievementStatus[] }>("/api/account/achievements", "POST", { claim: "ranked", id });
        if (!live.current) return;
        setReport(r => r ? { ...r, berries: data.berries, rankedBerryAchievements: data.rankedBerryAchievements } : r);
        setNotice(data.paid ? `+${berriesLabel(data.paid)} added. You have ${berriesLabel(data.berries)}.` : "Already claimed.");
        onBerries?.(data.berries);
      }
    } catch (e) {
      if (live.current) setError(e instanceof Error ? e.message : "Couldn't claim this reward. Try again.");
    } finally { if (live.current) setClaiming(null); }
  }

  async function equip(id: CharacterId) {
    if (equipping || id === equippedCharacter) return;
    playClick(); setEquipping(id); setError(""); setNotice("");
    selectionVersion.current++;
    try {
      const data = await voyageRequest<{ equippedCharacter: CharacterId; accountId: string; newlyUnlocked: string[] }>("/api/account/character", "PUT", { accountId: captain.id, characterId: id });
      if (!live.current) return;
      selectionVersion.current++;
      onEquip(data.equippedCharacter, data.accountId); onUnlock(data.newlyUnlocked);
      setNotice(`Now sailing as ${characterById(data.equippedCharacter).shortName}. Saved to your account.`);
    } catch (e) {
      if (live.current) setError(e instanceof Error ? e.message : "Couldn't equip this character. Try again.");
    } finally { if (live.current) setEquipping(null); }
  }

  const earnedIds = new Set(report?.achievements.filter(a => a.unlocked).map(a => a.id) ?? []);
  const earned = earnedIds.size;
  const total = report?.achievements.length ?? activeAchievements().length;
  const badges = report?.achievements.filter(a => filter === "all" || (filter === "earned" ? a.unlocked : !a.unlocked)) ?? [];
  const current = characterById(equippedCharacter);
  const usernameKey = captain.username.trim().toLowerCase();
  const chestUnlockedIds = new Set(report?.chestUnlockedCharacterIds ?? []);
  const achievementCharacterIds = report?.achievements.filter(a => a.unlocked && a.rewardCharacter).map(a => a.rewardCharacter as string) ?? [];
  const ownedCharacterIds = new Set(UPDATE_LIVE
    ? ["luffy", ...(report?.ownedCharacterIds ?? []), ...chestUnlockedIds]
    : ["luffy", ...achievementCharacterIds, ...[...CREATOR_CHARACTERS].filter(id => ownsCreatorCharacter(id, usernameKey))]);
  // With the update, the top section is the Straw Hat Pirates: only the base versions of the crew.
  // Everyone else who drops from chests (Ace included) is in Treasure Recruits; retired recruits and
  // Gear 6 only show, under Legacy Recruits, for captains who already have them.
  const crewCharacters: PlayableCharacter[] = UPDATE_LIVE
    ? STRAW_HAT_CREW.map(id => characterById(id))
    : PLAYABLE_CHARACTERS.filter(character => !CREATOR_CHARACTERS.has(character.id) || ownsCreatorCharacter(character.id, usernameKey));
  const treasureRoster = UPDATE_LIVE ? TREASURE_ROSTER.filter(character => !STRAW_HAT_IDS.has(character.id)) : [];
  const legacyCharacters = UPDATE_LIVE ? PLAYABLE_CHARACTERS.filter(character => !STRAW_HAT_IDS.has(character.id) && !rosterEntry(character.id)
    && (CREATOR_CHARACTERS.has(character.id) ? ownsCreatorCharacter(character.id, usernameKey) : RETIRED_RECRUITS.has(character.id) && ownedCharacterIds.has(character.id))) : [];
  const achievementRecruits = crewCharacters.filter(character => ownedCharacterIds.has(character.id)).length;
  const chestRecruits = treasureRoster.filter(character => ownedCharacterIds.has(character.id)).length;
  const recruitCount = achievementRecruits + chestRecruits + legacyCharacters.length;
  const totalCharacters = crewCharacters.length + treasureRoster.length + legacyCharacters.length;
  const tiers = [...CHEST_RARITIES].reverse().filter(tier => chestTier === "all" || chestTier === tier);
  // Season 1 Battle Pass exclusives — never in chests or the shop.
  const PASS_EXCLUSIVE_IDS = new Set(["koleniko", "maccus", "davy-jones"]);
  const passExclusives = UPDATE_LIVE ? PLAYABLE_CHARACTERS.filter(character => PASS_EXCLUSIVE_IDS.has(character.id)) : [];
  const ranked = report?.ranked ?? [];
  const rankedBerry = report?.rankedBerryAchievements ?? [];
  const rankedEarned = ranked.filter(a => a.unlocked).length + rankedBerry.filter(a => a.unlocked).length;
  const rankedTotal = (ranked.length || 3) + (rankedBerry.length || activeRankedAchievements().length);
  // Live: each place shows one fixed view. Before launch the original Badges/Characters toggle stays.
  const shown = UPDATE_LIVE ? (mode === "voyage" ? "badges" : mode === "ranked" ? "ranked" : "crew") : view;
  const heading = !UPDATE_LIVE || mode === "voyage" ? "Achievements" : mode === "ranked" ? "Ranked Achievements" : "Characters";
  const unopened = report?.unopenedChests ?? [];
  function rewardOpened(data: RewardOpenResult) {
    const waiting = new Set(data.unopenedChests.map(c => c.id));
    setReport(r => r ? {
      ...r,
      unopenedChests: data.unopenedChests,
      ranked: r.ranked?.map(a => a.unopenedChestId && !waiting.has(a.unopenedChestId) ? { ...a, unopenedChestId: null } : a),
      chestUnlockedCharacterIds: data.result.duplicateCoins ? r.chestUnlockedCharacterIds : [...new Set([...r.chestUnlockedCharacterIds, data.result.characterId])],
      ownedCharacterIds: data.result.duplicateCoins ? r.ownedCharacterIds : [...new Set([...(r.ownedCharacterIds ?? []), data.result.characterId])],
    } : r);
  }
  return <section ref={section} className="p-4" aria-labelledby="achievement-title">
    <header className="flex items-center gap-3">
      <div className="grid h-14 w-14 shrink-0 place-items-center border border-amber-300/25 bg-amber-300/[.06]"><PixelEmblem kind="seal" size={40}/></div>
      <div className="flex-1"><p className="text-xs tracking-[.25em] text-amber-300">CAPTAIN&apos;S COLLECTION</p><h2 id="achievement-title" className="font-pixel-display text-xl text-white">{heading}</h2><p className="text-base text-slate-400">{!UPDATE_LIVE ? "Earn emblems. Recruit legends." : mode === "voyage" ? "Earn emblems. Claim berries." : mode === "ranked" ? "Battle for berries and treasure chests." : "Equip any captain you've recruited."}</p></div>
      {(!UPDATE_LIVE || shown === "badges") && <span className="text-2xl text-amber-200" aria-label={`${earned} of ${total} achievements earned`}>{earned}<small className="text-base text-slate-500">/{total}</small></span>}
      {shown === "ranked" && <span className="text-2xl text-amber-200" aria-label={`${rankedEarned} of ${rankedTotal} ranked achievements earned`}>{rankedEarned}<small className="text-base text-slate-500">/{rankedTotal}</small></span>}
    </header>
    {UPDATE_LIVE && mode === "voyage" && <p className="mt-2 flex items-baseline justify-between border border-amber-300/25 bg-amber-300/[.06] px-2.5 py-1" aria-label="Berries waiting to be claimed">
      <span className="text-xs tracking-[.25em] text-amber-300">READY TO CLAIM</span>
      <span className="text-2xl tabular-nums text-amber-100">{formatBerries((report?.achievements ?? []).reduce((n, a) => n + (a.claimable ? a.berries ?? 0 : 0), 0))}</span>
    </p>}
    {UPDATE_LIVE && mode === "ranked" && <p className="mt-2 flex items-baseline justify-between border border-amber-300/25 bg-amber-300/[.06] px-2.5 py-1" aria-label="Your berries">
      <span className="text-xs tracking-[.25em] text-amber-300">YOUR BERRIES</span>
      <span className="flex items-center gap-1.5 text-2xl tabular-nums text-amber-100"><BerryMark size={18}/>{(report?.berries ?? 0).toLocaleString()}</span>
    </p>}
    {(!UPDATE_LIVE || shown === "badges") && <div className="my-3 h-1 bg-white/10"><div className="h-full bg-amber-300 transition-[width]" style={{ width: `${earned / total * 100}%` }}/></div>}

    {(!UPDATE_LIVE || mode === "characters") && <div className={`crew-equipped ${UPDATE_LIVE ? "mt-3 " : ""}flex items-center gap-3 border border-white/15 p-2.5`} style={{ borderLeftColor: current.color }}>
      <CharacterPortrait characterId={current.id} size={64} className="shrink-0"/>
      <div className="min-w-0 flex-1"><p className="text-xs tracking-[.2em] text-slate-400">SAILING AS</p><p className="font-pixel-display text-base text-white">{current.name}</p><p className="text-sm" style={{ color: current.color }}>{current.epithet}</p></div>
      <span className="self-start text-sm text-emerald-300">✓ Equipped</span>
    </div>}
    {!UPDATE_LIVE && <div className="mb-3 mt-3 grid grid-cols-2 border border-[#34445e] bg-[#0b1628] p-1" aria-label="Collection view">
      <button type="button" aria-pressed={view === "badges"} onClick={() => { playClick(); setView("badges"); }} className={`h-9 text-lg ${view === "badges" ? "bg-[#24364e] text-amber-200" : "text-slate-400 hover:text-white"}`}>Badges · {earned}/{total}</button>
      <button type="button" aria-pressed={view === "crew"} onClick={() => { playClick(); setView("crew"); }} className={`h-9 text-lg ${view === "crew" ? "bg-[#24364e] text-amber-200" : "text-slate-400 hover:text-white"}`}>Characters · {recruitCount}/{totalCharacters}</button>
    </div>}
    {UPDATE_LIVE && <div className="mt-3"/>}
    {UPDATE_LIVE && mode !== "characters" && achievementSeason() === 2 && <p className="mb-3 border-l-2 border-cyan-300 bg-cyan-300/[.06] px-2.5 py-1.5 text-base leading-tight text-cyan-100">
      <b className="font-pixel-display text-sm text-white">SEASON {ACHIEVEMENT_SEASON_2.number}</b> · New achievements, and everyone starts from zero. Only what you do this season counts. Season 1 berries you hadn&apos;t claimed were added to your balance.
    </p>}
    {error && <p role="alert" className="mb-3 border-l-2 border-rose-400 px-2 py-1 text-base text-rose-200">{error} <button type="button" onClick={() => { playClick(); setRetry(n => n + 1); }} className="underline">Retry</button></p>}
    {notice && <p role="status" className="mb-3 border-l-2 border-emerald-400 px-2 py-1 text-base text-emerald-200">{notice}</p>}
    {!report && !error && <p role="status" className="py-6 text-center text-cyan-200">Reading your achievements and crew…</p>}

    {shown === "ranked" && UPDATE_LIVE ? <>
      <h3 className="mb-1 font-pixel-display text-base text-amber-100">Honors</h3>
      <p className="mb-3 text-base leading-tight text-slate-400">Badges that show next to your name and on your profile. They stay with you every season.</p>
      {report && (() => {
        const honor = report.colosseumHonor ?? {
          id: COLOSSEUM_WINNER_ACHIEVEMENT.id,
          title: COLOSSEUM_WINNER_ACHIEVEMENT.title,
          description: COLOSSEUM_WINNER_ACHIEVEMENT.description,
          detail: COLOSSEUM_WINNER_ACHIEVEMENT.detail,
          unlocked: false,
          unlockedAt: null,
        };
        return (
          <div className="mb-5" aria-label="Tournament honors">
            <article
              data-ranked-achievement={honor.id}
              data-earned={honor.unlocked}
              className={`achievement-card flex gap-3 border p-3 ${
                honor.unlocked
                  ? "achievement-earned border-amber-300/80 bg-gradient-to-r from-[#2c0914] via-[#451020] to-[#261508] shadow-[0_0_20px_rgba(239,56,90,0.25)]"
                  : "border-white/10"
              }`}
            >
              <div className={`grid h-16 w-16 shrink-0 place-items-center border ${honor.unlocked ? "border-amber-300/60 bg-[#1c0710]" : "border-white/10 bg-[#081326]"}`}>
                <ColosseumChampionMedallion size={52} dim={!honor.unlocked} />
              </div>
              <div className="min-w-0 flex-1">
                <div className="flex items-center justify-between gap-2">
                  <h3 className={`font-pixel-display text-base leading-snug ${honor.unlocked ? "text-amber-100" : "text-slate-200"}`}>{honor.title}</h3>
                  <span className={`shrink-0 text-xs tracking-wider ${honor.unlocked ? "text-amber-300" : "text-slate-500"}`}>
                    {honor.unlocked ? "✓ TOP 3 WINNER" : "◇ TOP 3 ONLY"}
                  </span>
                </div>
                <p className="mt-0.5 text-base leading-tight text-slate-300">{honor.description}</p>
                <p className="mt-1 text-base leading-tight">
                  Honor: <span className={honor.unlocked ? "text-amber-200" : "text-slate-300"}>Exclusive Profile &amp; Nameplate Champion Badge</span>
                </p>
                {honor.unlocked ? (
                  <p className="mt-1 text-sm text-emerald-300">Earned{honor.unlockedAt ? ` · ${dateLabel(honor.unlockedAt)}` : ""} · Displayed on your Player Card &amp; Nameplate</p>
                ) : (
                  <p className="mt-1 text-sm leading-tight text-rose-200/80">◇ Finish Top 3 in a Dressrosa Colosseum Tournament (3 winners total)</p>
                )}
                <p className="mt-1.5 text-xs leading-snug text-slate-400">{honor.detail}</p>
              </div>
            </article>
            {report.honors?.map((h) => { const raid = h.id === RAID_BOSS_BADGE, sand = h.id === CORRIDA_BADGE, Medal = sand ? CorridaMedallion : raid ? RaidBossMedallion : LaughTaleMedallion; return (
              <article key={h.id} data-ranked-achievement={h.id} data-earned={h.unlocked} className={`achievement-card mt-2 flex gap-3 border p-3 ${h.unlocked ? `achievement-earned border-amber-300/80 ${sand ? "corrida-showcase" : raid ? "raid-boss-showcase" : "laugh-tale-showcase"}` : "border-white/10"}`}>
                <div className={`grid h-16 w-16 shrink-0 place-items-center border ${h.unlocked ? "border-amber-300/60 bg-[#0b0a18]" : "border-white/10 bg-[#081326]"}`}><Medal size={52} dim={!h.unlocked} /></div>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between gap-2">
                    <h3 className={`font-pixel-display text-base leading-snug ${h.unlocked ? "text-amber-100" : "text-slate-200"}`}>{h.title}</h3>
                    <span className={`shrink-0 text-xs tracking-wider ${h.unlocked ? "text-amber-300" : "text-slate-500"}`}>{h.unlocked ? "✓ EARNED" : sand ? "◇ COLOSSEUM" : raid ? "◇ WEEKLY RAID" : "◇ ADVENTURE"}</span>
                  </div>
                  <p className="mt-0.5 text-base leading-tight text-slate-300">{h.description}</p>
                  {h.unlocked && <p className="mt-1 text-sm text-emerald-300">Earned{h.unlockedAt ? ` · ${dateLabel(h.unlockedAt)}` : ""}</p>}
                  <p className="mt-1.5 text-xs leading-snug text-slate-400"><LocalText>{h.detail}</LocalText></p>
                </div>
              </article>
            ); })}
          </div>
        );
      })()}
      <h3 className="mb-1 font-pixel-display text-base text-amber-100">Berry Bounties</h3>
      <p className="mb-3 text-base leading-tight text-slate-400">{achievementSeason() === 2 ? "Bot battles count, friendly battles don't. Claim the berries, then spend them in the Shop." : "Ranked battles only (bot battles count, friendly battles don't). Claim the berries, then spend them in the Shop."}</p>
      {report && <div className="mb-5 space-y-2" aria-label="Ranked berry achievements">
        {rankedBerry.map(a => {
          const claimable = a.unlocked && !a.claimed;
          return <article key={a.id} data-ranked-achievement={a.id} className={`achievement-card flex gap-3 p-3 ${a.unlocked ? "achievement-earned" : ""}`}>
            <div className={`grid h-14 w-14 shrink-0 place-items-center border border-white/10 bg-[#081326] ${a.unlocked ? "" : "grayscale opacity-60"}`}><PixelEmblem kind={rankedEmblem(a)} size={42}/></div>
            <div className="min-w-0 flex-1">
              <div className="flex items-center justify-between gap-2"><h3 className={`font-pixel-display text-base leading-snug ${a.unlocked ? "text-amber-100" : "text-slate-200"}`}>{a.title}</h3><span className={`shrink-0 text-sm ${a.unlocked ? "text-amber-300" : "text-slate-500"}`}>{a.unlocked ? "✓" : "◇"}</span></div>
              <p className="mt-0.5 text-base leading-tight text-slate-400">{a.description}</p>
              <p className="mt-1 text-base leading-tight">Reward: <span className={a.unlocked ? "text-amber-200" : "text-slate-300"}>฿{a.berries.toLocaleString()} berries</span></p>
              {a.unlocked ? <p className="mt-1 text-sm text-emerald-300">Earned{a.unlockedAt ? ` · ${dateLabel(a.unlockedAt)}` : ""}{a.claimed && <span className="text-slate-400"> · berries claimed</span>}</p> : <>
                {a.target > 1 && <p className="mt-1 text-sm leading-tight text-cyan-200/70">{a.goal === "crew" ? `${a.progress}/${a.target} characters unlocked` : a.goal === "straw-hats" ? `${a.progress}/${a.target} Straw Hats recruited` : a.goal === "chests" ? `${a.progress}/${a.target} chests opened` : a.goal === "recruits" ? `${a.progress}/${a.target} new characters` : a.goal === "pvp-wins" ? `${a.progress}/${a.target} wins against real players` : a.goal === "wins" ? `${a.progress}/${a.target} ranked wins` : a.goal === "streak" ? `Current streak: ${a.progress}/${a.target} wins in a row` : a.goal === "answer-streak" ? `Current streak: ${a.progress}/${a.target} correct answers` : `Current run: ${a.progress}/${a.target} Showdowns won`}</p>}
                {a.target > 1 && <div role="progressbar" aria-label={`${a.title} progress`} aria-valuemin={0} aria-valuemax={a.target} aria-valuenow={a.progress} className="mt-1 h-1 bg-[#24334a]">
                  <div className="h-full bg-cyan-400/80 transition-[width]" style={{ width: `${Math.min(100, a.progress / a.target * 100)}%` }}/>
                </div>}
              </>}
              {claimable && <button type="button" disabled={!!claiming} onClick={() => claim("ranked", a.id)} className="px-btn ach-claim mt-2 h-9 w-full bg-amber-400 text-base tracking-wider text-amber-950 hover:bg-amber-300 disabled:opacity-60">
                {claiming === a.id ? "Claiming…" : `CLAIM ฿${a.berries.toLocaleString()} BERRIES ▸`}
              </button>}
              <p className="mt-1.5 text-xs leading-snug text-slate-500"><LocalText>{a.detail}</LocalText></p>
            </div>
          </article>;
        })}
      </div>}
      <h3 className="mb-1 font-pixel-display text-base text-amber-100">Rank Chests</h3>
      <p className="mb-3 text-base leading-tight text-slate-400">Every rank you reach earns a Treasure Chest, and Bronze is free. Rewards wait in your unopened chests until you open them.</p>
      {report && <UnopenedChests chests={unopened} coins={report.berries ?? 0} onOpened={rewardOpened} compact />}
      {report && <div className="space-y-2" aria-label="Rank chests">
        {ranked.map(a => {
          const color = TREASURE_RARITY_COLORS[a.chest];
          return <article key={a.id} data-ranked-achievement={a.id} className={`achievement-card flex gap-3 p-3 ${a.unlocked ? "achievement-earned" : ""}`}>
            <div className={`grid h-14 w-14 shrink-0 place-items-center border border-white/10 bg-[#081326] ${a.unlocked ? "" : "grayscale opacity-60"}`}><PixelChest chest={a.chest} size={44}/></div>
            <div className="min-w-0 flex-1">
              <div className="flex items-center justify-between gap-2"><h3 className={`font-pixel-display text-base leading-snug ${a.unlocked ? "text-amber-100" : "text-slate-200"}`}>{a.title}</h3><span className={`shrink-0 text-sm ${a.unlocked ? "text-amber-300" : "text-slate-500"}`}>{a.unlocked ? "✓" : "◇"}</span></div>
              <p className="mt-0.5 text-base leading-tight text-slate-400">{a.description}</p>
              <p className="mt-1 text-base leading-tight">Reward: <span className="capitalize" style={{ color }}>{a.chest} Chest</span></p>
              {a.unlocked ? <p className="mt-1 text-sm text-emerald-300">Earned{a.unlockedAt ? ` · ${dateLabel(a.unlockedAt)}` : ""}{a.unopenedChestId ? <span className="text-amber-200"> · chest waiting to be opened</span> : <span className="text-slate-400"> · chest opened</span>}</p> : <>
                <p className="mt-1 text-sm leading-tight text-cyan-200/70">{a.progress.toLocaleString()}/{a.minPoints.toLocaleString()} RP</p>
                <div role="progressbar" aria-label={`${a.title} progress`} aria-valuemin={0} aria-valuemax={a.minPoints} aria-valuenow={a.progress} className="mt-1 h-1 bg-[#24334a]">
                  <div className="h-full bg-cyan-400/80 transition-[width]" style={{ width: `${Math.min(100, a.minPoints ? a.progress / a.minPoints * 100 : 100)}%` }}/>
                </div>
              </>}
              <p className="mt-1.5 text-xs leading-snug text-slate-500"><LocalText>{a.detail}</LocalText></p>
            </div>
          </article>;
        })}
      </div>}
    </> : shown === "crew" ? <>
      {UPDATE_LIVE && <h3 className="mb-1 flex items-baseline justify-between font-pixel-display text-base text-amber-100">Straw Hat Pirates <small className="text-sm text-slate-400">{achievementRecruits}/{crewCharacters.length}</small></h3>}
      <p className="mb-3 text-base leading-tight text-slate-400">{UPDATE_LIVE
        ? "The base Straw Hat crew. Find them in Treasure Chests. Any you recruited through achievements are yours to keep."
        : "One unique recruit per achievement. The toughest challenges unlock Emperors, the Pirate King, and Gear 5."}</p>
      <div className="grid grid-cols-2 gap-2" aria-label="Unlockable characters">
        {crewCharacters.map(character => {
          const available = UPDATE_LIVE ? ownedCharacterIds.has(character.id) : !character.achievementId || earnedIds.has(character.achievementId);
          const chestRarity = UPDATE_LIVE ? rosterEntry(character.id)?.rarity : undefined;
          const selected = character.id === equippedCharacter;
          const requirement = report?.achievements.find(a => a.id === character.achievementId) ?? ACHIEVEMENTS.find(a => a.id === character.achievementId);
          return <article key={character.id} data-crew={character.id} data-unlocked={available} data-equipped={selected}
            className={`crew-card flex flex-col border ${selected ? "border-amber-300/70" : "border-[#2d3d55]"}`}>
            <div className="crew-stage relative grid h-24 place-items-center">
              <CharacterPortrait characterId={character.id} size={88} className={available ? "" : "brightness-0"}/>
              <span className="absolute left-2 top-1 text-xs tracking-wider" style={{ color: rarityLabelColor(chestRarity ?? character.grade) }}>{(chestRarity ?? character.grade).toUpperCase()}</span>
              {selected && <span className="absolute right-2 top-1 text-amber-300">✓</span>}
            </div>
            <div className="flex flex-1 flex-col p-2.5">
              <h3 className="font-pixel-display text-sm text-slate-100">{available ? character.shortName : "???"}</h3>
              <p className="mb-2 text-sm leading-tight text-slate-400">{available ? character.epithet : "Unknown recruit"}</p>
              {available ? <button type="button" disabled={selected || !!equipping} onClick={() => equip(character.id)} aria-label={selected ? `${character.shortName} equipped` : `Equip ${character.shortName}`}
                className={`px-btn mt-auto h-8 w-full text-base ${selected ? "bg-amber-300/15 text-amber-200" : "bg-[#25415a] text-cyan-100 hover:bg-[#31566e] disabled:opacity-50"}`}>
                {selected ? "✓ Equipped" : equipping === character.id ? "Equipping…" : "Equip ▸"}
              </button> : chestRarity || UPDATE_LIVE ? <p className="mt-auto min-h-8 text-sm leading-tight" style={{ color: chestRarity ? TREASURE_RARITY_COLORS[chestRarity] : "#fcd34d" }}>
                ◇ Find in {chestRarity && /^[aeiou]/.test(chestRarity) ? "an" : "a"} <span className="capitalize">{chestRarity ?? "treasure"}</span> chest
              </p> : <button type="button" onClick={() => { playClick(); setFilter("all"); setView("badges"); setShowRequirement(character.achievementId); }}
                className="mt-auto min-h-8 text-left text-sm leading-tight text-slate-400 underline-offset-2 hover:text-amber-200 hover:underline" aria-label={`View ${requirement?.title} requirement`}>
                ◇ Earn {requirement?.title}
              </button>}
            </div>
          </article>;
        })}
      </div>

      {passExclusives.length > 0 && (
        <section className="mt-6 border-t border-white/10 pt-4" aria-labelledby="pass-recruits-title">
          <h3 id="pass-recruits-title" className="mb-1 flex items-baseline justify-between font-pixel-display text-base text-amber-100">Season Pass Exclusives <small className="text-sm text-slate-400">Season 1</small></h3>
          <p className="mb-3 text-base leading-tight text-slate-400">Never sold in chests or the shop — they only ever come from the Season 1 Battle Pass.</p>
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-3" aria-label="Season pass exclusive characters">
            {passExclusives.map(character => {
              const available = ownedCharacterIds.has(character.id);
              const selected = character.id === equippedCharacter;
              const passLevel = character.id === "koleniko" ? 2 : character.id === "maccus" ? 23 : 30;
              const isMythic = character.grade === "Mythic";
              const isDavyJones = character.id === "davy-jones";
              return <article key={character.id} data-crew={character.id} data-unlocked={available} data-equipped={selected}
                className={`crew-card ${isDavyJones ? "crew-card-kraken-mythic " : ""}flex flex-col border ${selected ? "border-amber-300/70" : isMythic ? "border-teal-500/40" : "border-amber-400/40"}`}>
                <div className="crew-stage relative grid h-24 place-items-center">
                  <CharacterPortrait characterId={character.id} size={88} className={available ? "" : "brightness-0"}/>
                  <span className={`absolute left-2 top-1 z-10 text-xs tracking-wider ${isMythic ? "text-teal-300" : "text-amber-300"}`}>{character.grade.toUpperCase()}</span>
                  {selected && <span className="absolute right-2 top-1 z-10 text-amber-300">✓</span>}
                </div>
                <div className="flex flex-1 flex-col p-2.5">
                  <h3 className="font-pixel-display text-sm text-slate-100">{available ? character.shortName : "???"}</h3>
                  <p className="mb-2 text-sm leading-tight text-slate-400">{available ? character.epithet : `Season 1 Battle Pass · Level ${passLevel}`}</p>
                  {available ? <button type="button" disabled={selected || !!equipping} onClick={() => equip(character.id)} aria-label={selected ? `${character.shortName} equipped` : `Equip ${character.shortName}`}
                    className={`px-btn mt-auto h-8 w-full text-base ${selected ? "bg-amber-300/15 text-amber-200" : "bg-[#25415a] text-cyan-100 hover:bg-[#31566e] disabled:opacity-50"}`}>
                    {selected ? "✓ Equipped" : equipping === character.id ? "Equipping…" : "Equip ▸"}
                  </button> : <p className={`mt-auto min-h-8 text-sm leading-tight ${isMythic ? "text-teal-300" : "text-amber-300"}`}>◇ Reach Level {passLevel} of the Season 1 Pass</p>}
                </div>
              </article>;
            })}
          </div>
        </section>
      )}

      {UPDATE_LIVE && <section className="mt-6 border-t border-white/10 pt-4" aria-labelledby="chest-recruits-title">
        <h3 id="chest-recruits-title" className="mb-1 flex items-baseline justify-between font-pixel-display text-base text-amber-100">Treasure Recruits <small className="text-sm text-slate-400">{chestRecruits}/{treasureRoster.length}</small></h3>
        <p className="mb-3 text-base leading-tight text-slate-400">Treasure recruits and limited event rewards.</p>
        <div className="mb-3 flex flex-wrap gap-1.5" aria-label="Filter treasure recruits by rarity">
          {(["all", ...[...CHEST_RARITIES].reverse()] as const).map(tier => <button key={tier} type="button" aria-pressed={chestTier === tier}
            onClick={() => { playClick(); setChestTier(tier); }}
            className={`border px-2.5 py-0.5 text-sm capitalize ${chestTier === tier ? "bg-white/10 text-white" : "border-white/10 text-slate-400 hover:text-white"}`}
            style={chestTier === tier && tier !== "all" ? { borderColor: TREASURE_RARITY_COLORS[tier], color: TREASURE_RARITY_COLORS[tier] } : undefined}>{tier}</button>)}
        </div>
        {tiers.map(tier => {
          const roster = treasureRoster.filter(character => character.rarity === tier);
          const owned = roster.filter(character => ownedCharacterIds.has(character.id)).length;
          const color = TREASURE_RARITY_COLORS[tier];
          return <div key={tier} className="mb-4" data-chest-tier={tier}>
            <p className="mb-1.5 flex items-center gap-2 text-sm uppercase tracking-[.2em]" style={{ color }}>
              <span className="h-px flex-1" style={{ background: `linear-gradient(90deg, transparent, ${color})` }}/>{tier} · {owned}/{roster.length}<span className="h-px flex-1" style={{ background: `linear-gradient(90deg, ${color}, transparent)` }}/>
            </p>
            <div className="grid grid-cols-3 gap-1.5 sm:grid-cols-4" aria-label={`${tier} treasure recruits`}>
              {roster.map(character => {
                const available = ownedCharacterIds.has(character.id);
                const selected = character.id === equippedCharacter;
                return <article key={character.id} data-crew={character.id} data-unlocked={available} data-equipped={selected}
                  className={`chest-card chest-card-${tier} flex flex-col border ${selected ? "border-amber-300/70" : ""}`} style={{ "--chest-color": color } as CSSProperties}>
                  <div className="chest-stage relative grid h-[4.5rem] place-items-center">
                    <CharacterPortrait characterId={character.id} size={64} className={available ? "" : "brightness-0"}/>
                    {selected && <span className="absolute right-1 top-0 text-sm text-amber-300">✓</span>}
                  </div>
                  <div className="flex flex-1 flex-col px-1.5 pb-1.5 pt-1">
                    <h4 className="truncate text-sm leading-tight text-slate-100" title={available ? character.name : undefined}>{available ? character.shortName : "???"}</h4>
                    {available ? <button type="button" disabled={selected || !!equipping} onClick={() => equip(character.id)} aria-label={selected ? `${character.shortName} equipped` : `Equip ${character.shortName}`}
                      className={`px-btn mt-1 h-6 w-full text-sm ${selected ? "bg-amber-300/15 text-amber-200" : "bg-[#25415a] text-cyan-100 hover:bg-[#31566e] disabled:opacity-50"}`}>
                      {selected ? "✓ Equipped" : equipping === character.id ? "…" : "Equip ▸"}
                    </button> : <p className="mt-1 text-xs leading-tight" style={{ color }}>{character.id === "afro-luffy" ? "◇ Limited Colosseum tournament top 3 reward" : <>◇ Find in {/^[aeiou]/.test(tier) ? "an" : "a"} <span className="capitalize">{tier}</span> chest</>}</p>}
                  </div>
                </article>;
              })}
            </div>
          </div>;
        })}
      </section>}

      {legacyCharacters.length > 0 && <section className="mt-6 border-t border-white/10 pt-4" aria-labelledby="legacy-recruits-title">
        <h3 id="legacy-recruits-title" className="mb-1 flex items-baseline justify-between font-pixel-display text-base text-amber-100">Legacy Recruits <small className="text-sm text-slate-400">{legacyCharacters.length}</small></h3>
        <p className="mb-3 text-base leading-tight text-slate-400">Earned before the update and no longer found anywhere. Yours to keep.</p>
        <div className="grid grid-cols-3 gap-1.5 sm:grid-cols-4" aria-label="Legacy recruits">
          {legacyCharacters.map(character => {
            const selected = character.id === equippedCharacter;
            return <article key={character.id} data-crew={character.id} data-unlocked="true" data-equipped={selected}
              className={`chest-card flex flex-col border ${selected ? "border-amber-300/70" : ""}`} style={{ "--chest-color": character.color } as CSSProperties}>
              <div className="chest-stage relative grid h-[4.5rem] place-items-center">
                <CharacterPortrait characterId={character.id} size={64}/>
                {selected && <span className="absolute right-1 top-0 text-sm text-amber-300">✓</span>}
              </div>
              <div className="flex flex-1 flex-col px-1.5 pb-1.5 pt-1">
                <h4 className="truncate text-sm leading-tight text-slate-100" title={character.name}>{character.shortName}</h4>
                <button type="button" disabled={selected || !!equipping} onClick={() => equip(character.id)} aria-label={selected ? `${character.shortName} equipped` : `Equip ${character.shortName}`}
                  className={`px-btn mt-1 h-6 w-full text-sm ${selected ? "bg-amber-300/15 text-amber-200" : "bg-[#25415a] text-cyan-100 hover:bg-[#31566e] disabled:opacity-50"}`}>
                  {selected ? "✓ Equipped" : equipping === character.id ? "…" : "Equip ▸"}
                </button>
              </div>
            </article>;
          })}
        </div>
      </section>}
    </> : <>
      <div className="mb-3 flex gap-1.5" aria-label="Filter achievements">
        {([['all', 'All'], ['earned', 'Earned'], ['locked', 'Locked']] as const).map(([id, label]) => <button key={id} type="button" aria-pressed={filter === id}
          onClick={() => { playClick(); setFilter(id); }} className={`border px-3 py-1 text-base ${filter === id ? "border-cyan-300/70 bg-cyan-300/10 text-cyan-100" : "border-white/10 text-slate-400 hover:text-white"}`}>{label}</button>)}
        <button type="button" aria-label="Refresh achievements" onClick={() => { playClick(); setRetry(n => n + 1); }} className="ml-auto px-2 text-xl text-slate-400 hover:text-cyan-200">↻</button>
      </div>
      {report && <div className="space-y-2">
        {badges.length === 0 && <p className="border border-dashed border-white/20 p-5 text-center text-slate-400">{filter === "earned"
          ? UPDATE_LIVE ? "Your first reward is waiting. Set sail!" : "Your first recruit is waiting. Set sail!"
          : UPDATE_LIVE ? "Every emblem earned. The whole world knows your name." : "Every emblem earned. The entire crew is yours."}</p>}
        {UPDATE_LIVE && badges.map(a => <article key={a.id} className={`achievement-card flex gap-3 p-3 ${a.unlocked ? "achievement-earned" : ""}`} data-achievement={a.id} data-earned={a.unlocked}>
          <div className={`grid h-12 w-12 shrink-0 place-items-center border border-white/10 bg-[#081326] ${a.unlocked ? "" : "grayscale"}`}><PixelEmblem kind={a.emblem} size={40} dim={!a.unlocked}/></div>
          <div className="min-w-0 flex-1">
            <div className="flex items-center justify-between gap-2"><h3 className={`font-pixel-display text-base leading-snug ${a.unlocked ? "text-amber-100" : "text-slate-200"}`}>{a.title}</h3><span className={`shrink-0 text-sm ${a.unlocked ? "text-amber-300" : "text-slate-500"}`}>{a.unlocked ? "✓" : "◇"}</span></div>
            <p className="mt-0.5 text-base leading-tight text-slate-400">{a.description}</p>
            <p className="mt-1 text-base leading-tight">Reward: <span className={a.unlocked ? "text-amber-200" : "text-slate-300"}>{formatBerries(a.berries ?? 0)} berries</span></p>
            {a.unlocked ? <p className="mt-1 text-sm text-emerald-300">Earned{a.unlockedAt ? ` · ${dateLabel(a.unlockedAt)}` : ""}{a.claimed && <span className="text-slate-400"> · berries claimed</span>}</p> : <>
              <p className="mt-1 text-sm leading-tight text-cyan-200/70">{a.progressLabel}</p>
              <div role="progressbar" aria-label={`${a.title} progress`} aria-valuemin={0} aria-valuemax={a.target} aria-valuenow={a.progress} className="mt-1 h-1 bg-[#24334a]">
                <div className="h-full bg-cyan-400/80 transition-[width]" style={{ width: `${Math.min(100, a.progress / a.target * 100)}%` }}/>
              </div>
            </>}
            {a.claimable && <button type="button" disabled={!!claiming} onClick={() => claim("legacy", a.id)} className="px-btn ach-claim mt-2 h-9 w-full bg-amber-400 text-base tracking-wider text-amber-950 hover:bg-amber-300 disabled:opacity-60">
              {claiming === a.id ? "Claiming…" : `CLAIM ${formatBerries(a.berries ?? 0)} BERRIES ▸`}
            </button>}
            <p className="mt-1.5 text-xs leading-snug text-slate-500"><LocalText>{a.detail}</LocalText></p>
          </div>
        </article>)}
        {!UPDATE_LIVE && badges.map(a => {
          const reward = characterById(a.rewardCharacter), selected = reward.id === equippedCharacter;
          const rewardOwned = a.unlocked;
          return <details key={a.id} className={`group achievement-card ${a.unlocked ? "achievement-earned" : ""}`} data-achievement={a.id} data-earned={a.unlocked}>
            <summary onClick={playClick} className="flex cursor-pointer list-none gap-3 p-3">
              <div className={`grid h-12 w-12 shrink-0 place-items-center border border-white/10 bg-[#081326] ${a.unlocked ? "" : "grayscale"}`}><PixelEmblem kind={a.emblem} size={40} dim={!a.unlocked}/></div>
              <div className="min-w-0 flex-1">
                <div className="flex items-center justify-between gap-2"><h3 className={`font-pixel-display text-base leading-snug ${a.unlocked ? "text-amber-100" : "text-slate-200"}`}>{a.title}</h3><span className={`shrink-0 text-sm ${a.unlocked ? "text-amber-300" : "text-slate-500"}`}>{a.unlocked ? "✓" : "◇"}</span></div>
                <p className="mt-0.5 text-base leading-tight text-slate-400">{a.description}</p>
                <p className="mt-1 text-base leading-tight" style={{ color: rewardOwned ? reward.color : undefined }}>{rewardOwned ? `Recruited: ${reward.shortName}` : "Unlocks: ???"}{rewardOwned && <span className="text-xs text-slate-500"> · {reward.grade}</span>}</p>
                {a.unlocked ? <p className="mt-1 text-sm text-emerald-300">Earned{a.unlockedAt ? ` · ${dateLabel(a.unlockedAt)}` : ""}</p> : <>
                  <p className="mt-1 text-sm leading-tight text-cyan-200/70">{a.progressLabel}</p>
                  <div role="progressbar" aria-label={`${a.title} progress`} aria-valuemin={0} aria-valuemax={a.target} aria-valuenow={a.progress} className="mt-1 h-1 bg-[#24334a]">
                    <div className="h-full bg-cyan-400/80 transition-[width]" style={{ width: `${Math.min(100, a.progress / a.target * 100)}%` }}/>
                  </div>
                </>}
              </div>
            </summary>
            <div className="border-t border-white/10 px-3 py-2.5">
              <p className="text-base leading-snug text-slate-300"><LocalText>{a.detail}</LocalText></p>
              <div className="mt-2 flex items-center gap-3 border border-white/10 bg-[#0a1628] p-2">
                <CharacterPortrait characterId={reward.id} size={64} className={rewardOwned ? "shrink-0" : "shrink-0 brightness-0"}/>
                <div className="min-w-0 flex-1"><p className="font-pixel-display text-sm text-white">{rewardOwned ? reward.name : "???"}</p><p className="text-sm leading-tight text-slate-400">{rewardOwned ? reward.detail : "Unknown recruit"}</p></div>
              </div>
              {a.unlocked && <button type="button" onClick={() => equip(reward.id)} disabled={selected || !!equipping}
                aria-label={selected ? `${reward.shortName} equipped` : `Equip ${reward.shortName}`} className="px-btn mt-2 h-9 w-full bg-amber-400 text-base tracking-wider text-amber-950 hover:bg-amber-300 disabled:bg-amber-300/15 disabled:text-amber-200">
                {selected ? `✓ ${reward.shortName} equipped` : equipping === reward.id ? "Equipping…" : `EQUIP ${reward.shortName.toUpperCase()} ▸`}
              </button>}
            </div>
          </details>;
        })}
      </div>}
    </>}
    {UPDATE_LIVE && mode === "voyage" && report?.achievements.some(a => a.claimable) && <p className="mt-3 border-l-2 border-amber-300 px-2 py-1 text-sm leading-snug text-amber-100">Claim your earned achievements to collect their berries for Treasure Chests. Achievements you earned before the update count too. Bounty now comes only from winning ranked battles.</p>}
    <p className="mt-4 text-sm leading-snug text-slate-400">Characters are cosmetic: same timer, score and travel distance. {UPDATE_LIVE ? "Characters, berries" : "All recruits"} and your selected character are saved to your account. Niche means Rare or better. Leaderboard medals settle when the day ends at <Reset />.</p>
  </section>;
}
