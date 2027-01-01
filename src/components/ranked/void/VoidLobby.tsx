"use client";

import WatchLink from "../../watch/WatchLink";
import ShareButton from "../../share/ShareButton";
import { rankCard } from "../../share/make";
import HallLink from "../../hall/HallLink";
import { Reset } from "../../LocalTime";
import SeasonChampionPrize from "../SeasonChampionPrize";
import Corrida, { CorridaHero } from "../corrida/Corrida";
import ColosseumChampionBadge, { ColosseumChampionMedallion } from "../ColosseumChampionBadge";
import { COLOSSEUM_WINNER_BADGE, isColosseumTournamentDay, type ColosseumView } from "@/lib/colosseum";

import { memo, useEffect, useRef, useState, type CSSProperties } from "react";
import Link from "next/link";
import { ArrowLeft, Compass, Flame, Music, Search, Shield, Swords, Trophy, Volume2, VolumeX, X } from "lucide-react";
import CharacterPortrait from "./VoidPortrait";
import PixelEmblem from "../../pixel-emblems";
import RankedUsername from "../RankedUsername";
import StreakFlame from "../StreakFlame";
import WantedPoster from "../WantedPoster";
import VoidMenu from "./VoidMenu";
import { SubTabs } from "./VoidWindow";
import Log from "./rooms/Log";
import { imuRaidOpen } from "@/lib/raid-boss";
import Raid from "./rooms/Raid";
import CorridaBanner, { CorridaWindow, corridaInMenu } from "../corrida/CorridaBanner";
import DeckBanner from "../deck/DeckBanner";
import TreeBanner from "../fruits/TreeBanner";
import Treasury from "./rooms/Treasury";
import dynamic from "next/dynamic";
import VoidPass from "./VoidPass";
import SeasonCountdown, { useSeasonClock } from "./VoidCountdown";
import MatchAnalyticsButton from "../../MatchAnalytics";
import SeasonBadge from "../SeasonBadge";
import LaughTaleBadge from "../LaughTaleBadge";
import CorridaBadge from "../CorridaBadge";
import RaidBossBadge from "../RaidBossBadge";
import FairPlayButton, { ReportPlayer } from "../../FairPlay";
import { JourneyBanner } from "../CreatorChest";
import { isCreatorUsername } from "@/lib/analytics-types";
import { AbyssBackdrop, DeadMansChest } from "../DavyJonesScene";
import KingdomScene from "./KingdomScene";
import { PLAYABLE_CHARACTERS, characterById, type CharacterId } from "@/data/playable-characters";
import { RETIRED_RECRUITS } from "@/data/roster";
import { BOT_OFFER_SECONDS, BOT_RP_FACTOR, BOUNTY_TITLES, canMatchRanks, isLegendTier, LEADERBOARD_SIZE, legendLadderTiers, nextBountyTitle, RANKED_SEASON, IMMORTAL_MIN, LEGEND_MIN, RANK_TIERS, RANKED_MAX_TIER_GAP, RP_WIN_BY_RANK, evenDrawFor, evenWinFor, rankTierFor, titleClass } from "@/lib/ranked";
import type { FriendSummary, RankedLobbyResponse, RankedMatchView, RankedPublicProfile } from "@/lib/ranked-types";
import { voyageRequest } from "@/lib/voyage-client";
import { formatBerries } from "@/lib/achievements";
import { playClick, playMapUnroll, playQueueHorn, playSonar } from "@/lib/sound";
import { isRankedMusicEnabled, setRankedMusicEnabled, startDavyJonesMusic } from "@/lib/davy-jones-music";

const Grove = dynamic(() => import("../fruits/Grove"), { ssr: false });
const Decks = dynamic(() => import("../deck/Decks"), { ssr: false });

function RankBadge({ points }: { points: number }) {
  const tier = rankTierFor(points);
  return (
    <span className={`inline-flex items-center gap-1.5 px-2 py-0.5 text-sm font-bold tracking-wider ring-1 ${tier.badge}`}>
      {tier.name.toUpperCase()} · {points} RP
    </span>
  );
}

/** Pixel shield in the tier's colour, lettered with the tier initial. */
function RankEmblem({ points, size = 48, label }: { points: number; size?: number; label?: string }) {
  const t = rankTierFor(points);
  return (
    <span
      className={`rk-emblem is-${t.id} ${size >= 40 ? "is-crest" : "is-mini"}`}
      style={{ "--tier": t.color, "--crest": `var(--a-rk_${size >= 40 ? "" : "s_"}${t.id})`, width: size, height: Math.round(size * 1.14), fontSize: Math.round(size * 0.5) } as CSSProperties}
      aria-label={`${label ?? t.name} rank`}
      role="img"
    >
      <span>{t.name[0]}</span>
    </span>
  );
}

const ROULETTE_IDS: CharacterId[] = PLAYABLE_CHARACTERS
  // gear-6 and Season 1 Battle Pass exclusives stay out of the silhouette spinner (no spoilers).
  .filter((c) => c.id !== "gear-6" && c.id !== "golden-luffy" && c.id !== "headband-captain" && c.id !== "davy-jones" && c.id !== "maccus" && c.id !== "koleniko" && !RETIRED_RECRUITS.has(c.id))
  .map((c) => c.id);

/** Isolated silhouette spinner so cycling challengers never re-renders the 50-row leaderboard. */
const SearchingChallenger = memo(function SearchingChallenger() {
  const [idx, setIdx] = useState(0);
  useEffect(() => {
    const id = setInterval(() => setIdx((n) => (n + 1) % ROULETTE_IDS.length), 280);
    return () => clearInterval(id);
  }, []);
  const spinId = ROULETTE_IDS[idx] ?? "luffy";
  return (
    <>
      <div className="rk-radar" />
      <div className="rk-flip">
        <div key={spinId} className="rk-body rk-silhouette">
          <CharacterPortrait characterId={spinId} size={150} />
        </div>
        <div className="rk-shadow" />
      </div>
      <div className="rk-port-plate is-unknown">??? <small>SCANNING…</small></div>
    </>
  );
});

const FriendRow = memo(function FriendRow({
  p,
  busy,
  signedIn,
  onAccount,
  onChallenge,
  onAdd,
  onRemove,
}: {
  p: FriendSummary;
  busy: boolean;
  signedIn: boolean;
  onAccount: () => void;
  onChallenge: () => void;
  onAdd?: () => void;
  onRemove?: () => void;
}) {
  const state = p.inMatch ? "is-busy" : p.online ? "" : "is-offline";
  return (
    <div className={`rk-crew-row ${state}`} style={{ "--tier": rankTierFor(p.rankPoints).color } as CSSProperties}>
      <div className="rk-crew-portrait">
        <CharacterPortrait characterId={p.characterId} size={46} frame={p.cosmetics?.frame} className={p.online ? "" : "grayscale opacity-70"} />
        <span className={`rk-crew-status ${state}`} />
      </div>
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-2">
          <RankedUsername username={p.username} cosmetics={p.cosmetics} className="font-pixel-display text-lg text-white" />
          <RankBadge points={p.rankPoints} />
          {p.winStreak > 1 && <StreakFlame streak={p.winStreak} size={26} />}
        </div>
        <p className="text-sm text-slate-400">
          {p.inMatch ? "In battle" : p.online ? "Online" : "Offline"} · <span className={titleClass(p.title)}>{p.title}</span>
        </p>
      </div>
      <div className="flex shrink-0 items-center gap-1.5">
        {!signedIn ? (
          <button type="button" onClick={onAccount} className="rk-btn-muted h-9 px-3 text-sm">Sign in</button>
        ) : !p.isFriend ? (
          <button type="button" disabled={busy || !onAdd} onClick={onAdd} className="rk-btn-cyan h-9 px-3 text-base">+ ADD FRIEND</button>
        ) : p.inMatch ? (
          <span className="rk-busy-tag"><Swords size={14} /> IN BATTLE</span>
        ) : p.online ? (
          <button type="button" disabled={busy} onClick={onChallenge} className="rk-btn-cyan h-9 px-3 text-base">⚔ CHALLENGE</button>
        ) : (
          <span className="rk-offline-tag">OFFLINE</span>
        )}
        {p.isFriend && !onRemove && <span className="rk-friend-tag" title="Already your friend">✓ FRIEND</span>}
        {onRemove && (
          <button type="button" disabled={busy} onClick={onRemove} className="rk-friend-remove" aria-label={`Remove ${p.username} from friends`} title="Remove friend">
            ✕
          </button>
        )}
      </div>
    </div>
  );
});

export default function RankedLobby({
  data,
  colosseum,
  colosseumActive,
  colosseumClockOffset,
  onColosseum,
  search,
  onSearch,
  busy,
  queueing,
  error,
  muted,
  onMute,
  onAccount,
  onQueue,
  onUnqueue,
  onInviteFriend,
  onAddFriend,
  onPlayBot,
  onRemoveFriend,
  onAcceptInvite,
  onDeclineInvite,
  onCancelInvite,
  onInspectMatch,
  onRaid,
}: {
  /** Opens the weekly raid. */
  onRaid: () => void;
  data: RankedLobbyResponse;
  colosseum: ColosseumView | null;
  colosseumActive: boolean;
  colosseumClockOffset: number;
  /** Fresh standings that came back with something the captain did in the arena. */
  onColosseum?: (v: ColosseumView) => void;
  search: string;
  onSearch: (v: string) => void;
  busy: boolean;
  queueing: boolean;
  error: string;
  muted: boolean;
  onMute: () => void;
  onAccount: () => void;
  onQueue: () => void;
  onUnqueue: () => void;
  onInviteFriend: (target: { targetId?: string; targetUsername?: string }) => void;
  onAddFriend: (target: { targetId?: string; targetUsername?: string }) => void;
  onPlayBot: () => void;
  onRemoveFriend: (targetId: string) => void;
  onAcceptInvite: (id: string) => void;
  onDeclineInvite: (id: string) => void;
  onCancelInvite: (id: string) => void;
  onInspectMatch: (m: RankedMatchView) => void;
}) {
  const [selectedProfileId, setSelectedProfileId] = useState<string | null>(null);
  const [viewedProfile, setViewedProfile] = useState<RankedPublicProfile | null>(null);
  const [wantedOpen, setWantedOpen] = useState(false);
  const [room, setRoom] = useState<"log" | "raid" | "treasury" | "decks" | "grove" | "corrida" | null>(null);
  const [hub, setHub] = useState<"pass" | "you" | "crew" | "top">("pass"); // phone: one part of the page at a time
  const [mine, setMine] = useState<"captain" | "ranks" | "rules">("captain");
  const [social, setSocial] = useState<"friends" | "duels">("friends");
  // Subtle Davy Jones theme while captains wait in the lobby (stops when a battle starts).
  const [musicOn, setMusicOn] = useState<boolean | null>(null);
  useEffect(() => {
    const frame = requestAnimationFrame(() => setMusicOn(isRankedMusicEnabled()));
    return () => cancelAnimationFrame(frame);
  }, []);
  useEffect(() => {
    if (!musicOn || muted || colosseumActive) return;
    return startDavyJonesMusic();
  }, [musicOn, muted, colosseumActive]);
  const season = useSeasonClock();
  // When the season is over the leaderboard is frozen and ranked/bot battles are closed.
  const seasonOver = season?.phase === "ended";
  const wantedTrigger = useRef<HTMLButtonElement>(null);
  const [profileLoading, setProfileLoading] = useState(false);
  const [profileError, setProfileError] = useState("");
  const profileRequest = useRef(0);
  const profileTrigger = useRef<HTMLButtonElement | null>(null);
  const profileCloseButton = useRef<HTMLButtonElement | null>(null);
  useEffect(() => {
    if (selectedProfileId) profileCloseButton.current?.focus();
  }, [selectedProfileId]);
  const [elapsed, setElapsed] = useState(0);
  const [botOfferDismissed, setBotOfferDismissed] = useState(false);
  const { captain, profile, inQueue, onlineCount, friends, searchResult, friendlyInvites, leaderboard, recentMatches, serverNow } = data;
  const colosseumTournamentDay = isColosseumTournamentDay(serverNow, colosseumActive);
  /** Imu has left and the next boss isn't here yet. */
  const raidSoon = !imuRaidOpen(serverNow);
  const friendsOnline = friends.filter((f) => f.online).length;
  const tier = rankTierFor(profile?.rankPoints ?? 0);
  /** What a win pays this captain, by how many ranks the other one stands above. */
  const win = (gap: number) => Math.round(evenWinFor(profile?.rankPoints ?? 0) * 2 ** (0.3 * gap));
  const pctToNext = tier.nextMin && profile
    ? Math.min(100, Math.round(((profile.rankPoints - tier.min) / (tier.nextMin - tier.min)) * 100))
    : 100;

  // Searching: tick the clock once per second and ping the sonar.
  useEffect(() => {
    if (!inQueue) return;
    const started = performance.now();
    const frame = requestAnimationFrame(() => { setElapsed(0); setBotOfferDismissed(false); });
    const tick = setInterval(() => {
      setElapsed(Math.floor((performance.now() - started) / 1000));
    }, 1000);
    playSonar();
    const sonar = setInterval(playSonar, 2400);
    return () => {
      cancelAnimationFrame(frame);
      clearInterval(tick);
      clearInterval(sonar);
    };
  }, [inQueue]);

  async function openProfile(accountId: string, trigger: HTMLButtonElement) {
    const requestId = ++profileRequest.current;
    profileTrigger.current = trigger;
    setSelectedProfileId(accountId);
    setViewedProfile(null);
    setProfileError("");
    setProfileLoading(true);
    try {
      const result = await voyageRequest<RankedPublicProfile>(
        `/api/ranked/profile?accountId=${encodeURIComponent(accountId)}`,
      );
      if (profileRequest.current === requestId) setViewedProfile(result);
    } catch (error) {
      if (profileRequest.current === requestId) {
        setProfileError(error instanceof Error ? error.message : "Could not load this player card.");
      }
    } finally {
      if (profileRequest.current === requestId) setProfileLoading(false);
    }
  }

  function closeProfile() {
    profileRequest.current++;
    setSelectedProfileId(null);
    setViewedProfile(null);
    setProfileError("");
    setProfileLoading(false);
    profileTrigger.current?.focus();
  }

  const form = recentMatches.slice(0, 5).map((m) => m.result?.outcome ?? "draw");
  const tierIndex = RANK_TIERS.findIndex((t) => t.id === tier.id);
  const searchClock = `${Math.floor(elapsed / 60)}:${String(elapsed % 60).padStart(2, "0")}`;
  const podium = leaderboard.slice(0, 3);
  const segments = 10;
  const litSegments = Math.round((pctToNext / 100) * segments);

  /** Find a match, cancel the search, and what to expect. The harbor and the arena both hold these. */
  const controls = <>
            <p className="rk-online">
              <span className="rk-live-dot" /> {onlineCount} {colosseumActive ? "gladiator" : "captain"}{onlineCount === 1 ? "" : "s"} online
            </p>
            {captain ? (
              inQueue ? (
                <div className="rk-search" role="status">
                  <p className="rk-search-title">
                    SEARCHING THE SEAS<span className="rk-dots3"><i /><i /><i /></span>
                  </p>
                  <p className="rk-search-clock">{searchClock}</p>
                  <button type="button" disabled={busy} onClick={onUnqueue} className="rk-btn-muted h-10 px-5">
                    <X size={16} className="mr-1 inline" /> CANCEL SEARCH
                  </button>
                  {botOfferDismissed && elapsed >= BOT_OFFER_SECONDS && (
                    <button type="button" disabled={busy} onClick={onPlayBot} className="rk-bot-link">
                      {colosseumTournamentDay ? "Battle a Colosseum Gladiator instead (half RP) ▸" : "Play a bot instead (half RP) ▸"}
                    </button>
                  )}
                </div>
              ) : seasonOver ? (
                <button type="button" disabled className="rk-find-btn is-closed" aria-describedby="rk-port-note">
                  <Swords size={22} /> RANKED CLOSED
                </button>
              ) : (
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => {
                    playQueueHorn();
                    onQueue();
                  }}
                  className="rk-find-btn"
                >
                  <Swords size={22} /> {queueing ? "STARTING SEARCH…" : "FIND MATCH"}
                </button>
              )
            ) : (
              <button type="button" onClick={onAccount} className="rk-find-btn">
                <Shield size={20} /> SIGN IN TO BATTLE
              </button>
            )}
            <p className="rk-port-note" id="rk-port-note">
              {seasonOver
                ? `Ranked battles are closed until Season ${RANKED_SEASON.number + 1}. Friendly battles with friends are still open.`
                : colosseumTournamentDay
                ? inQueue
                  ? "All ranks collide today. Searching every tier."
                  : "All ranks collide today. No captain around? A gladiator steps in."
                : inQueue
                ? `Looking for the closest-ranked captain.`
                : `Matchmaking pairs you with the closest-ranked captain.`}
            </p>
  </>;

  /* ---------- Harbor: your captain waits on the deck for a challenger ---------- */
  const hero = (
        <section className={`rk-port ${inQueue ? "is-searching" : ""}`} aria-label="Matchmaking">
          <div className="rk-port-scene" aria-hidden="true">
            <KingdomScene />
            <div className="rk-fighter-slot is-left">
              <div className="rk-flip">
                <div className="rk-body pose-idle">
                  <CharacterPortrait characterId={profile?.characterId ?? "luffy"} size={150} frame={profile?.cosmetics?.frame} dim={!captain} />
                </div>
                <div className="rk-shadow" />
              </div>
              {captain && profile && (
                <div className="rk-port-plate">
                  <span className="flex items-center gap-1.5"><RankedUsername username={profile.username} cosmetics={profile.cosmetics} />{profile.winStreak > 1 && <StreakFlame streak={profile.winStreak} size={28} />}</span>
                  <small style={{ color: tier.color }}>{tier.name} · {profile.rankPoints} RP</small>
                </div>
              )}
            </div>
            <div className={`rk-fighter-slot is-right ${inQueue ? "" : "has-wanted"}`}>
              {inQueue ? (
                <SearchingChallenger />
              ) : (
                <button ref={wantedTrigger} type="button" className="rk-wanted" onClick={() => { playMapUnroll(); setWantedOpen(true); }}
                  aria-label="Open the Most Wanted poster" title="Most Wanted: the #1 captain on the ranked ladder">
                  <small>WANTED</small>
                  <span>?</span>
                  <small>CHALLENGER</small>
                </button>
              )}
            </div>
          </div>

          <button type="button" className="vc-log" aria-haspopup="dialog" onClick={() => { playClick(); setRoom("log"); }} title="Captain’s log • Your legendary moments"><Trophy size={16} /> LOG</button>
          <DeadMansChest />

          <div className="rk-port-hud">
              <p className="rk-eyebrow">10-SECOND KNOWLEDGE DUELS · 3 LIVES · SHOWDOWNS</p>
              <h1 className="rk-port-title" data-text="Ranked Season II">Ranked Season II</h1>
              <p className="rk-season" aria-label="Ranked Season 2: Void Century">THE VOID CENTURY</p>
              <SeasonCountdown clock={season} />
            {controls}
          </div>
        </section>
  );

  return (
    <main className={`ranked-shell rk-lobby rk-dj rk-ab rk-vc ${colosseumActive ? "is-corrida" : ""}`}>
      {!colosseumActive && <AbyssBackdrop />}
      <header className="rk-topbar is-stacked">
        <div className="flex items-center gap-4">
          <Link href="/" onClick={playClick} className="rk-link">
            <ArrowLeft size={16} /> Daily voyage
          </Link>
          <Link href="/adventure" onClick={playClick} className="rk-link hidden sm:flex">
            <Compass size={16} /> Adventure
          </Link>
        </div>
        <div className="rk-brand">
          <Swords size={20} />
          <span className={isCreatorUsername(captain?.username) ? "max-sm:!hidden" : undefined}>
            LUFFILLION <small>ONLINE RANKED</small>
          </span>
        </div>
        <div className="flex items-center gap-2">
          <MatchAnalyticsButton captain={captain} variant="ranked" />
          <FairPlayButton captain={captain} />
          <button
            type="button"
            onClick={() => {
              const next = !musicOn;
              setRankedMusicEnabled(next);
              setMusicOn(next);
              playClick();
            }}
            aria-pressed={Boolean(musicOn) && !muted}
            aria-label={musicOn ? "Turn off lobby music" : "Turn on lobby music"}
            title={muted ? "Sound is muted" : musicOn ? "Lobby music: on" : "Lobby music: off"}
            className={`rk-icon-btn rk-music-btn ${musicOn && !muted ? "is-on" : "is-off"}`}
          >
            <Music size={16} />
          </button>
          <button
            type="button"
            onClick={onMute}
            aria-label={muted ? "Unmute sound" : "Mute sound"}
            className="rk-icon-btn"
          >
            {muted ? <VolumeX size={17} /> : <Volume2 size={17} />}
          </button>
          <button type="button" onClick={onAccount} className="rk-account">
            {captain ? <RankedUsername username={captain.username} plain /> : "Sign in / Create account"}
          </button>
        </div>
      </header>

      {colosseumActive && colosseum ? <CorridaHero event={colosseum} offset={colosseumClockOffset} captain={captain?.username ?? null} characterId={profile?.characterId ?? "luffy"} searching={inQueue} muted={muted} music={Boolean(musicOn)} onEvent={onColosseum}>{controls}</CorridaHero> : hero}
      <div className="rk-page" data-hub={hub}>
        {colosseum && <Corrida event={colosseum} active={colosseumActive} offset={colosseumClockOffset} muted={muted} />}

        {friendlyInvites.length > 0 && (
          <section className="rk-challenges" aria-label="Friendly battle invitations">
            {friendlyInvites.map((ch) => {
              const sec = Math.max(0, Math.ceil((ch.expiresAt - serverNow) / 1000));
              return (
                <div key={ch.id} className={`rk-challenge-card ${ch.direction === "incoming" ? "is-incoming" : ""}`}>
                  <div className="rk-challenge-portrait">
                    <CharacterPortrait characterId={ch.opponent.characterId} size={56} frame={ch.opponent.cosmetics?.frame} />
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="rk-eyebrow">
                      {ch.direction === "incoming" ? "⚔ CHALLENGE! FRIENDLY BATTLE INVITE" : "INVITE SENT"} · {sec}S
                    </p>
                    <p className="rk-challenge-title">
                      <strong><RankedUsername username={ch.opponent.username} cosmetics={ch.opponent.cosmetics} /></strong> · <span className={titleClass(ch.opponent.title)}>{ch.opponent.title}</span> ·{" "}
                      <span style={{ color: rankTierFor(ch.opponent.rankPoints).color }}>
                        {ch.opponent.rankName} ({ch.opponent.rankPoints} RP)
                      </span>{" "}
                      · {ch.opponent.bounty.toLocaleString()} berries
                    </p>
                    <div className="rk-challenge-timer"><span style={{ width: `${Math.min(100, (sec / 60) * 100)}%` }} /></div>
                  </div>
                  {ch.direction === "incoming" ? (
                    <div className="flex gap-2">
                      <button type="button" disabled={busy} onClick={() => onAcceptInvite(ch.id)} className="rk-btn-gold">
                        ACCEPT ▸
                      </button>
                      <button type="button" disabled={busy} onClick={() => onDeclineInvite(ch.id)} className="rk-btn-muted">
                        DECLINE
                      </button>
                    </div>
                  ) : (
                    <button type="button" disabled={busy} onClick={() => onCancelInvite(ch.id)} className="rk-btn-muted">
                      CANCEL
                    </button>
                  )}
                </div>
              );
            })}
          </section>
        )}

        <nav className="vc-modes" aria-label="Events, decks and devil fruits">
          <JourneyBanner />
          {corridaInMenu(colosseum, serverNow) ? <CorridaBanner event={colosseum} offset={colosseumClockOffset} open={() => setRoom("corrida")} /> : <button type="button" aria-haspopup="dialog" data-room="raid" onClick={() => { playClick(); setRoom("raid"); }}>
            <span className="vc-mode-art" style={{ backgroundImage: "var(--a-m_raid)" }} aria-hidden="true"><CharacterPortrait characterId={"celestial-imu" as CharacterId} size={104} className={raidSoon ? "brightness-0" : ""} /></span>
            <span className="vc-mode-copy"><strong>WEEKLY RAID</strong><small>{raidSoon ? "A new boss is on the way" : "Defeat Imu before Dec 31, 6 PM ET"}</small></span>
          </button>}
          <DeckBanner accountId={captain?.id ?? null} open={() => setRoom("decks")} />
          <TreeBanner accountId={captain?.id ?? null} open={() => setRoom("grove")} />
        </nav>

        <VoidMenu captain={captain} onSignIn={onAccount} onTreasury={() => setRoom("treasury")} />

        <SubTabs className="vc-hub" label="Ranked sections" value={hub} onChange={setHub} items={[["pass", "PASS"], ["you", "CAPTAIN"], ["crew", "FRIENDS"], ["top", "TOP 50"]]} />

        <VoidPass onTreasury={() => setRoom("treasury")} accountId={captain?.id ?? null} name={captain?.username} onSignIn={onAccount} />

        {error && (
          <p role="alert" className="rk-error">
            {error}
          </p>
        )}

        <div className="rk-grid">
          {/* ---------- Left: captain card + rank ladder ---------- */}
          <aside className="vc-col is-you" data-part={mine}>
            <SubTabs label="Captain" value={mine} onChange={setMine} items={[["captain", "CAPTAIN"], ["ranks", "RANKS"], ["rules", "RULES"]]} />
            <div data-pane="captain" className="rk-card rk-captain px-scan" style={{ "--tier": tier.color } as CSSProperties}>
              {captain && profile ? (
                <>
                  <div className="ab-cabin" aria-hidden="true">
                    <CharacterPortrait characterId={profile.characterId} size={112} />
                  </div>
                  <div className="ab-cap-id flex items-center gap-3">
                    <RankEmblem points={profile.rankPoints} size={60} />
                    <div className="min-w-0 flex-1">
                      <p className="rk-eyebrow">CAPTAIN CARD</p>
                      <h2 className="rk-username"><RankedUsername username={profile.username} cosmetics={profile.cosmetics} /></h2>
                      <p className="text-base text-amber-200"><span className={titleClass(profile.title)}>{profile.title}</span></p>
                      {(() => {
                        const next = nextBountyTitle(profile.bounty);
                        return <p className="mt-1 text-sm text-slate-400">{next ? `${formatBerries(next.bounty - profile.bounty)} bounty to ${next.title}` : "Highest title reached"}</p>;
                      })()}
                    </div>
                  </div>
                  {profile.cosmetics?.corrida && <CorridaBadge compact />}
                  {profile.cosmetics?.colosseumWinner && <ColosseumChampionBadge variant="showcase" compact />}

                  <div className="mt-3 grid grid-cols-2 gap-2">
                    <div className="rk-stat-box">
                      <span className="rk-stat-label">BOUNTY</span>
                      <span className="rk-stat-val is-berries text-amber-300">฿{profile.bounty.toLocaleString()}</span>
                    </div>
                    <div className="rk-stat-box">
                      <span className="rk-stat-label">RANK</span>
                      <span className="rk-stat-val" style={{ color: tier.color }}>
                        {profile.rankName}
                      </span>
                    </div>
                  </div>

                  <div className="mt-3">
                    <div className="flex items-baseline justify-between text-base">
                      <span style={{ color: tier.color }}>{profile.rankPoints} RP</span>
                      <span className="text-sm text-slate-400">
                        {tier.nextMin ? `${tier.nextMin - profile.rankPoints} to ${tier.nextMin === LEGEND_MIN && !isLegendTier(profile.rankPoints) ? "Legend" : rankTierFor(tier.nextMin).name}` : "Max Tier"}
                      </span>
                    </div>
                    <div className="rk-xp" role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={pctToNext} aria-label="Progress to next rank">
                      {Array.from({ length: segments }, (_, i) => (
                        <i key={i} className={i < litSegments ? "is-on" : ""} style={{ animationDelay: `${i * 60}ms` }} />
                      ))}
                    </div>
                  </div>

                  <div className="mt-3 grid grid-cols-4 gap-1 text-center text-sm">
                    <div className="rk-mini-stat">
                      <span>W</span>
                      <b className="text-emerald-300">{profile.wins}</b>
                    </div>
                    <div className="rk-mini-stat">
                      <span>L</span>
                      <b className="text-rose-300">{profile.losses}</b>
                    </div>
                    <div className="rk-mini-stat">
                      <span>D</span>
                      <b className="text-slate-300">{profile.draws}</b>
                    </div>
                    <div className={`rk-mini-stat ${profile.winStreak >= 3 ? "is-hot" : ""}`}>
                      <span>STREAK</span>
                      {profile.winStreak > 1 ? <StreakFlame streak={profile.winStreak} size={30} className="mx-auto" /> : (
                        <b className="text-amber-300">
                          <Flame size={12} className="inline" /> {profile.winStreak}
                        </b>
                      )}
                    </div>
                  </div>

                  <ShareButton className="is-wide" card={() => rankCard(profile, leaderboard.find((e) => e.isYou)?.rank ?? null)}>SHARE MY RANK</ShareButton>
                  {form.length > 0 && (
                    <div className="rk-form" aria-label="Last five results">
                      <span>FORM</span>
                      {form.map((o, i) => (
                        <i key={i} className={`is-${o}`}>{o === "win" ? "W" : o === "loss" ? "L" : "D"}</i>
                      ))}
                    </div>
                  )}
                </>
              ) : (
                <div className="py-3 text-center">
                  <Shield size={36} className="mx-auto text-amber-300" />
                  <h2 className="mt-2 font-pixel-display text-xl text-white">Sign in to Battle</h2>
                  <p className="mt-1 text-base text-slate-400">
                    Load your username, title, bounty, and rank into online 1v1 matches.
                  </p>
                  <button type="button" onClick={onAccount} className="rk-btn-gold mt-3 w-full">
                    SIGN IN / CREATE ACCOUNT ▸
                  </button>
                </div>
              )}
            </div>

            <div data-pane="ranks" className="rk-card rk-ladder-card px-scan">
              <p className="rk-eyebrow">
                {colosseumTournamentDay
                  ? "⚔ COLOSSEUM DAY · ALL RANKS COLLIDE ⚔"
                  : isLegendTier(profile?.rankPoints ?? 0)
                    ? "LEGEND LADDER"
                    : "RANK LADDER"}
              </p>
              <ol className="rk-ladder">
                {(isLegendTier(profile?.rankPoints ?? 0) ? [...legendLadderTiers()].reverse() : RANK_TIERS.filter((t) => t.min <= LEGEND_MIN).reverse()).map((t) => {
                  const idx = RANK_TIERS.findIndex((x) => x.id === t.id);
                  const state = !profile ? "" : idx === tierIndex ? "is-you" : idx < tierIndex ? "is-cleared" : "is-locked";
                  const reachable = Boolean(profile) && idx !== tierIndex && canMatchRanks(profile!.rankPoints, t.min, colosseumTournamentDay);
                  return (
                    <li key={t.id} className={`rk-rung ${state}`} style={{ "--tier": t.color } as CSSProperties}>
                      <RankEmblem points={t.min} size={24} label={t.id === "legend" && !isLegendTier(profile?.rankPoints ?? 0) ? "Legend" : t.name} />
                      <span className="rk-rung-name">{t.id === "legend" && !isLegendTier(profile?.rankPoints ?? 0) ? "Legend" : t.name}</span>
                      {state === "is-you" && <span className="rk-rung-you">YOU ▸</span>}
                      {reachable && <span className="rk-rung-reach" title={colosseumTournamentDay ? "Colosseum Tournament Day: all ranks collide!" : "You can be matched with this rank"}>⚔</span>}
                      <span className="rk-rung-rp">{t.min}+</span>
                    </li>
                  );
                })}
              </ol>
              <details className="rk-ladder-details">
                <summary>More information <span aria-hidden="true">▾</span></summary>
                <div className="mt-3 space-y-1 text-sm text-slate-400">
                <p>• Win: RP goes by the rank you hold. Against your own rank: {RANK_TIERS.slice(0, 7).map((t, i) => `${t.id === "legend" ? "Legend" : t.name} +${RP_WIN_BY_RANK[i]}`).join(", ")}, Immortal +{RP_WIN_BY_RANK[11]}.</p>
                <p>• For you right now: +{win(0)} RP against your own rank, +{win(1)} or +{win(2)} for beating a captain 1 or 2 ranks up, and +{win(-1)} or +{win(-2)} for 1 or 2 ranks down.</p>
                <p>• Loss: -20 RP against your own rank. Losing to a higher rank costs only 16 or 13; losing to a lower rank costs 25 or 30. Legend divisions and Colosseum day can go one step further: 11 or 37.</p>
                <p>• Beat the #1 ranked captain: double RP for that win.</p>
                <p>• Rank protection: once you reach a rank you can&apos;t drop out of it (Silver never goes below {RANK_TIERS[1].min} RP, Gold below {RANK_TIERS[2].min}, and so on).</p>
                <p>• Draw: +{evenDrawFor(profile?.rankPoints ?? 0)} RP at your rank, more vs stronger captains.</p>
                <p>• Within the same rank, the RP between you moves this by 3 at most.</p>
                <p>• Win streaks: +3 RP (3 wins), +6 RP (5 wins), +10 RP (10 wins) at every rank. Bot battles keep your streak but don&apos;t pay this bonus. Plus a one-time Berry Bounty of 100, 200 and 500 berries.</p>
                <p>• Longer modes pay more for a win: Classic and Execution Grounds are the normal amount, Devil Fruit Roulette +20%, Davy Back Fight +30%.</p>
                <p>• Rank chests: reach a rank to earn its treasure chest (Bronze is free for everyone, Legend is mythic).</p>
                <p>• Matchmaking: closest rank first, and never more than {RANKED_MAX_TIER_GAP} ranks above or below you. Legend divisions and Immortal count as one rank.</p>
                <p>• Bot battles (half RP): a bot plays at your rank. Bronze bots are easy, and every rank above gets a harder one.</p>
                <p>• Battle XP: full for the first 10 Ranked or bot matches each day, half for the next 10, and one quarter after that. Resets at <Reset />. Early forfeits award no battle XP to either side. Achievement XP is unaffected; 2× XP doubles what you earn.</p>
                <p>• Bounty (never goes down): +฿10,000 a win, +฿5,000 more if you keep every life. Beat a captain 1 rank above you for ฿50,000, or 2+ ranks above for ฿100,000.</p>
                <p>
                  • Titles by bounty:{" "}
                  {BOUNTY_TITLES.map((t, i) => (
                    <span key={t.title}>
                      {i > 0 && " · "}
                      <span className={titleClass(t.title)}>{t.title}</span> {formatBerries(t.bounty)}
                    </span>
                  ))}
                  .
                </p>
                </div>

            {isLegendTier(profile?.rankPoints ?? 0) && (
              <div className="rk-card rk-legend-menu px-scan mt-3">
                <p className="rk-eyebrow">✦ LEGEND&apos;S SANCTUM ✦</p>
                <p className="rk-legend-menu-sub">Only the mightiest captains may enter. Your legend grows with every victory.</p>
                <ul className="rk-legend-menu-list">
                  <li><b>✦</b><span><strong>Legend I–V:</strong> climb from {LEGEND_MIN.toLocaleString("en-US")} to {RANK_TIERS[10].min.toLocaleString("en-US")} RP. Each rank-up pays a <strong>Mythic Chest</strong>.</span></li>
                  <li><b>♛</b><span><strong>Immortal ({IMMORTAL_MIN.toLocaleString("en-US")} RP):</strong> the summit. RP keeps rising, but the crown never slips. Earn a <strong>free next-season pass entitlement</strong>.</span></li>
                  <li><b>฿</b><span><strong>Bounty title:</strong> reach 10,000,000 bounty to become the <strong>Pirate King</strong>.</span></li>
                  <li><b>★</b><span><strong>Rank protection:</strong> once you reach a Legend tier, losses can never drop you out of it.</span></li>
                </ul>
              </div>
            )}


              </details>
            </div>
            <div data-pane="rules" className="rk-card rk-rules px-scan">
              <p className="rk-eyebrow">HOW BATTLES WORK</p>
              <ul>
                <li><b>♥</b><span>Miss a question and you lose a life.</span></li>
                <li><b className="text-cyan-300">+</b><span>Rarer answers add bonus seconds to your next round.</span></li>
                <li><b className="text-rose-300">⚡</b><span>Both answer 5 in a row: <strong>SHOWDOWN</strong>. The less niche pull loses a life; same rarity, the slower answer does.</span></li>
                <li><b className="text-amber-300">∞</b><span>After round 12 it&apos;s <strong>OVERTIME</strong>: every round is a Showdown until a K.O.</span></li>
                <li><b className="text-orange-300">🤖</b><span>This bot plays at <strong>your rank</strong>. Bronze bots are easy, and every rank above gets a harder one.</span></li>
              </ul>
            </div>
            <section className="rk-card vc-thanks" aria-labelledby="creator-heading">
              <p className="rk-eyebrow">COMMUNITY · SPECIAL THANKS</p>
              <h2 id="creator-heading">Creators Who Played Luffillion</h2>
              <p>Thanks for bringing your crews aboard!</p>
              <ul><li>@ultimateyonko</li><li>@ripingtons</li><li>@jackthebus</li></ul>
            </section>
          </aside>

          {/* ---------- Center: friendly battles + recent duels ---------- */}
          <section className="vc-col is-crew" data-part={social}>
            <SubTabs label="Friends and duels" value={social} onChange={setSocial} items={[["friends", "FRIENDS"], ["duels", "RECENT DUELS", recentMatches.length]]} />
            <div data-pane="friends" className="rk-card px-scan">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <p className="rk-eyebrow">FRIENDLY BATTLE · NO RANK POINTS</p>
                  <h2 className="font-pixel-display text-xl text-white">Friends</h2>
                </div>
                {captain && (
                  <span className="rk-online is-small"><span className={friendsOnline ? "rk-live-dot" : "rk-off-dot"} /> {friendsOnline} of {friends.length} online</span>
                )}
              </div>

              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  if (!captain) return onAccount();
                  if (searchResult && !searchResult.isFriend) onAddFriend({ targetId: searchResult.accountId });
                }}
                className="mt-3"
              >
                <div className="relative">
                  <Search size={16} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                  <input
                    value={search}
                    onChange={(e) => onSearch(e.target.value)}
                    placeholder="Add a friend by exact username…"
                    aria-label="Find a captain by exact username"
                    maxLength={24}
                    autoComplete="off"
                    spellCheck={false}
                    className="ab-input h-11 w-full border border-[#3c5472] bg-[#091325] pl-9 pr-3 text-lg text-white placeholder:text-slate-500 outline-none focus:border-cyan-300"
                  />
                </div>
              </form>

              {search.trim() && (
                <div className="rk-friend-search mt-2" aria-live="polite">
                  {searchResult ? (
                    <FriendRow
                      p={searchResult}
                      busy={busy}
                      signedIn={Boolean(captain)}
                      onAccount={onAccount}
                      onChallenge={() => onInviteFriend({ targetId: searchResult.accountId })}
                      onAdd={() => onAddFriend({ targetId: searchResult.accountId })}
                    />
                  ) : (
                    <p className="py-2 text-center text-sm text-slate-400">
                      No captain named &ldquo;{search.trim()}&rdquo;. Usernames must match exactly.
                    </p>
                  )}
                </div>
              )}

              <div className="mt-3 space-y-2">
                {!captain ? (
                  <p className="border border-dashed border-white/15 py-5 text-center text-base text-slate-400">
                    <button type="button" onClick={onAccount} className="text-cyan-200 underline">Sign in</button> to add friends and challenge them.
                  </p>
                ) : friends.length === 0 ? (
                  <p className="border border-dashed border-white/15 px-3 py-5 text-center text-base text-slate-400">
                    No friends yet. Search a captain&apos;s exact username above and tap <span className="text-cyan-200">+ ADD FRIEND</span>.
                  </p>
                ) : (
                  friends.map((p) => (
                    <FriendRow
                      key={p.accountId}
                      p={p}
                      busy={busy}
                      signedIn
                      onAccount={onAccount}
                      onChallenge={() => onInviteFriend({ targetId: p.accountId })}
                      onRemove={() => {
                        if (window.confirm(`Remove ${p.username} from your friends?`)) onRemoveFriend(p.accountId);
                      }}
                    />
                  ))
                )}
              </div>
              {captain && <ReportPlayer />}
            </div>

            {recentMatches.length === 0 ? (
              <div data-pane="duels" className="rk-card px-scan">
                <p className="rk-eyebrow">RECENT DUELS</p>
                <p className="mt-3 border border-dashed border-white/15 px-3 py-5 text-center text-base text-slate-400">No duels yet. Your finished matches show up here.</p>
              </div>
            ) : (
              <div data-pane="duels" className="rk-card px-scan">
                <p className="rk-eyebrow">RECENT DUELS · TAP TO REPLAY THE RESULT</p>
                <div className="mt-2 space-y-2">
                  {recentMatches.map((m) => {
                    const outcome = m.result?.outcome ?? "draw";
                    return (
                      <button
                        key={m.id}
                        type="button"
                        onClick={() => {
                          playClick();
                          onInspectMatch(m);
                        }}
                        className={`rk-duel-row is-${outcome}`}
                      >
                        <span className="rk-duel-chip">{outcome === "win" ? "WIN" : outcome === "loss" ? "LOSS" : "DRAW"}</span>
                        <CharacterPortrait characterId={m.opponent.characterId} size={40} frame={m.opponent.cosmetics?.frame} />
                        <span className="min-w-0 flex-1 truncate text-base">
                          vs <strong className="font-normal text-white"><RankedUsername username={m.opponent.username} cosmetics={m.opponent.cosmetics} plain /></strong>{" "}
                          <span className="text-slate-400">({m.opponent.rankName}{m.mode === "friendly" ? " · friendly" : m.mode === "bot" ? " · bot" : ""})</span>
                        </span>
                        <span className="shrink-0 text-base text-cyan-200">
                          {m.result && m.mode !== "friendly" ? `${m.result.you.delta >= 0 ? "+" : ""}${m.result.you.delta} RP` : ""} ▸
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}
          </section>

          {/* ---------- Right: leaderboard with podium ---------- */}
          <aside className="rk-card rk-board px-scan">
            <div className="mb-3 flex items-center gap-2">
              <Trophy size={18} className="text-amber-300" />
              <div>
                <p className="rk-eyebrow">SEASON II · {seasonOver ? "FINAL STANDINGS" : `TOP ${LEADERBOARD_SIZE} CAPTAINS`}</p>
                <h2 className="font-pixel-display text-xl text-white">Ranked Leaderboard</h2>
              </div>
            </div>
            <WatchLink />
            <HallLink />
            <SeasonChampionPrize key={data.captain?.id ?? "guest"} />
            <div className="rk-podium" aria-label="Top 3 captains">
              {[2, 1, 3].map((place) => {
                const entry = podium[place - 1];
                return entry ? (
                  <button
                    key={entry.accountId}
                    type="button"
                    onClick={(event) => void openProfile(entry.accountId, event.currentTarget)}
                    aria-label={`#${place} ${entry.username}: view player card`}
                    className={`rk-podium-spot place-${place} ${entry.isYou ? "is-you" : ""}`}
                  >
                    <span className="rk-podium-char">
                      <CharacterPortrait characterId={entry.characterId} size={place === 1 ? 84 : 64} frame={entry.cosmetics?.frame} />
                    </span>
                    <span className="rk-podium-name"><RankedUsername username={entry.username} cosmetics={entry.cosmetics} kingOnly />{entry.winStreak > 1 && <StreakFlame streak={entry.winStreak} size={20} className="ml-1" />}</span>
                    <span className="rk-podium-rp" style={{ color: rankTierFor(entry.rankPoints).color }}>{entry.rankPoints} RP</span>
                    <span className="rk-podium-block">{place}</span>
                  </button>
                ) : (
                  <div key={`open-${place}`} className={`rk-podium-spot place-${place} is-open`}>
                    <span className="rk-podium-ghost" aria-hidden>?</span>
                    <span className="rk-podium-name">Open</span>
                    <span className="rk-podium-rp">—</span>
                    <span className="rk-podium-block">{place}</span>
                  </div>
                );
              })}
            </div>
            {leaderboard.length === 0 && (
              <p className="mt-2 text-center text-sm text-slate-400">No ranked captains yet. Play the first match!</p>
            )}
            <div className="rk-board-head">
              <span>4th – {LEADERBOARD_SIZE}th</span>
              <span>{Math.max(0, leaderboard.length - 3)} / {LEADERBOARD_SIZE - 3}</span>
            </div>
            <ol className="rk-board-list">
              {Array.from({ length: LEADERBOARD_SIZE - 3 }, (_, i) => {
                const place = i + 4;
                const entry = leaderboard[place - 1];
                if (!entry) {
                  return (
                    <li key={`open-${place}`} className="rk-board-row is-open" aria-label={`#${place} open`}>
                      <span className="rk-board-place">#{place}</span>
                      <span className="rk-board-ghost" aria-hidden />
                      <span className="flex-1 text-sm text-slate-600">Open spot</span>
                      <span className="text-sm text-slate-700">—</span>
                    </li>
                  );
                }
                return (
                  <li key={entry.accountId}>
                    <button
                      type="button"
                      onClick={(event) => void openProfile(entry.accountId, event.currentTarget)}
                      aria-label={`#${place} ${entry.username}: view player card`}
                      className={`rk-board-row ${entry.isYou ? "is-you" : ""}`}
                    >
                      <span className="rk-board-place">#{place}</span>
                      <CharacterPortrait characterId={entry.characterId} size={36} frame={entry.cosmetics?.frame} />
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-base text-white">
                          <RankedUsername username={entry.username} cosmetics={entry.cosmetics} kingOnly /> {entry.winStreak > 1 && <StreakFlame streak={entry.winStreak} size={20} />} {entry.isYou && <span className="text-xs text-amber-300">YOU</span>}
                        </p>
                        <p className="truncate text-xs text-slate-400">
                          {entry.rankName} · {entry.wins}W-{entry.losses}L
                        </p>
                      </div>
                      <p className="shrink-0 text-base font-bold" style={{ color: rankTierFor(entry.rankPoints).color }}>
                        {entry.rankPoints} RP
                      </p>
                    </button>
                  </li>
                );
              })}
            </ol>
          </aside>
        </div>
      </div>
      {captain && inQueue && !seasonOver && elapsed >= BOT_OFFER_SECONDS && !botOfferDismissed && (
        <div className="rk-bot-offer-backdrop" role="presentation">
          <div className="rk-bot-offer" role="dialog" aria-modal="true" aria-labelledby="rk-bot-offer-title">
            <p className="rk-eyebrow">{colosseumTournamentDay ? "⚔ CORRIDA COLOSSEUM CHALLENGER ⚔" : "STRUGGLING TO FIND A MATCH?"}</p>
            <h2 id="rk-bot-offer-title" className="font-pixel-display text-2xl text-white">
              {colosseumTournamentDay ? "Enter the Colosseum Ring?" : "No captains in range yet"}
            </h2>
            <p className="mt-2 text-base leading-snug text-slate-300">
              {colosseumTournamentDay
                ? `No online captain matched in ${elapsed}s — step into the Corrida Colosseum against a randomized Dressrosa Gladiator (Bronze → Champion, weighted to your rank)!`
                : `We've been searching for ${elapsed}s for an eligible captain. Want to battle a bot instead?`}
            </p>
            <ul className="rk-bot-offer-rules">
              <li><b>½</b><span>Half RP (scaled by opponent rank): even win <strong className="text-emerald-300">+{Math.round(win(0) * BOT_RP_FACTOR)}</strong>{colosseumTournamentDay ? <> · Gladiators of a higher rank pay more</> : null}.</span></li>
              <li><b>🔥</b><span>Counts for your record, win streak, Colosseum wins, berries and bounty.</span></li>
              <li><b>⚔</b><span>{colosseumTournamentDay ? <>Diamond (<strong>Elizabello II, Bartolomeo, Cavendish, Burgess</strong>) &amp; Champion (<strong>Don Chinjao, Lucy</strong>) bosses unleash custom finishers!</> : <>Bots get <strong>increasingly more difficult</strong> according to your win streak{profile && profile.winStreak > 0 ? ` (current streak: ${profile.winStreak})` : ""}.</>}</span></li>
            </ul>
            <div className="mt-4 flex flex-wrap justify-center gap-2">
              <button type="button" autoFocus disabled={busy} onClick={onPlayBot} className="rk-btn-gold h-11 px-5">
                {colosseumTournamentDay ? "⚔ FIGHT COLOSSEUM GLADIATOR ▸" : "🤖 PLAY A BOT ▸"}
              </button>
              <button
                type="button"
                onClick={() => { playClick(); setBotOfferDismissed(true); }}
                className="rk-btn-muted h-11 px-5"
              >
                KEEP SEARCHING
              </button>
            </div>
          </div>
        </div>
      )}
      {room === "log" && <Log onClose={() => setRoom(null)} />}
      {room === "raid" && <Raid onClose={() => setRoom(null)} onEnter={onRaid} />}
      {room === "corrida" && colosseum?.startsAt && <CorridaWindow event={colosseum} offset={colosseumClockOffset} onClose={() => setRoom(null)} />}
      {room === "grove" && <Grove captain={captain} onSignIn={onAccount} onClose={() => setRoom(null)} />}
      {room === "decks" && <Decks captain={captain} onSignIn={onAccount} onClose={() => setRoom(null)} />}
      {room === "treasury" && <Treasury captain={captain} onSignIn={onAccount} onClose={() => setRoom(null)} />}
      {wantedOpen && <WantedPoster viewerId={captain?.id ?? null} onClose={() => { setWantedOpen(false); wantedTrigger.current?.focus(); }} />}
      {selectedProfileId && (
        <div
          className="fixed inset-0 z-50 grid place-items-center overflow-y-auto bg-black/80 p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="ranked-profile-title"
          tabIndex={-1}
          onKeyDown={(event) => {
            if (event.key === "Escape") closeProfile();
          }}
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) closeProfile();
          }}
        >
          <section className="rk-profile w-full max-w-xl border border-[#536783] border-t-4 border-t-amber-300 bg-[#0b1628] p-4 shadow-2xl sm:p-6">
            <header className="flex items-start justify-between gap-4">
              <div>
                <p className="rk-eyebrow">RANKED CAPTAIN</p>
                <h2 id="ranked-profile-title" className="font-pixel-display text-2xl text-white">PLAYER CARD</h2>
              </div>
              <button ref={profileCloseButton} type="button" className="rk-icon-btn" aria-label="Close player card" onClick={closeProfile}>
                <X size={18} />
              </button>
            </header>

            {profileLoading && <p role="status" className="py-10 text-center text-cyan-200">Loading player card…</p>}
            {profileError && <p role="alert" className="rk-error mt-4">{profileError}</p>}
            {viewedProfile && (() => {
              const character = characterById(viewedProfile.characterId);
              const rankColor = rankTierFor(viewedProfile.rankPoints).color;
              return (
                <div className="mt-4">
                  <div className="flex items-center gap-4 border-b border-white/10 pb-4">
                    <CharacterPortrait characterId={viewedProfile.characterId} size={88} frame={viewedProfile.cosmetics?.frame} />
                    <div className="min-w-0 flex-1">
                      <h3 className="truncate font-pixel-display text-2xl text-white"><RankedUsername username={viewedProfile.username} cosmetics={viewedProfile.cosmetics} /></h3>
                      <p className="text-base text-amber-200"><span className={titleClass(viewedProfile.title)}>{viewedProfile.title}</span></p>
                      <p className="text-base" style={{ color: character.color }}>{character.name} · {character.epithet}</p>
                    </div>
                    <span className="shrink-0 text-right font-pixel-display text-2xl font-bold" style={{ color: rankColor }}>
                      #{leaderboard.find((entry) => entry.accountId === viewedProfile.accountId)?.rank ?? "—"}
                    </span>
                  </div>

                  {viewedProfile.seasonBadge && <SeasonBadge finish={viewedProfile.seasonBadge} />}
                  {(viewedProfile.colosseumWinner || viewedProfile.cosmetics?.colosseumWinner) && (
                    <ColosseumChampionBadge variant="showcase" />
                  )}
                  {viewedProfile.cosmetics?.corrida && <CorridaBadge compact className="mt-3" />}
                  {viewedProfile.cosmetics?.laughTale && <LaughTaleBadge compact className="mt-3" />}
                  {viewedProfile.cosmetics?.raidBoss && <RaidBossBadge compact className="mt-3" />}

                  <dl className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-4">
                    {[
                      ["RANK", viewedProfile.rankName],
                      ["RANK POINTS", `${viewedProfile.rankPoints} RP`],
                      ["WINS", viewedProfile.wins],
                      ["LOSSES", viewedProfile.losses],
                      ["DRAWS", viewedProfile.draws],
                      ["WIN STREAK", viewedProfile.winStreak],
                      ["BEST STREAK", viewedProfile.bestStreak],
                      ["BOUNTY", `${viewedProfile.bounty.toLocaleString()} berries`],
                    ].map(([label, value]) => (
                      <div key={label} className="border border-white/10 bg-white/[.03] px-3 py-2">
                        <dt className="text-xs tracking-wider text-slate-400">{label}</dt>
                        <dd className="truncate font-pixel-display text-lg text-white" style={label === "RANK" ? { color: rankColor } : undefined}>
                          {value}
                        </dd>
                      </div>
                    ))}
                  </dl>

                  <section className="mt-5" aria-labelledby="profile-achievements-title">
                    <div className="mb-2 flex items-baseline justify-between gap-3">
                      <h3 id="profile-achievements-title" className="font-pixel-display text-xl text-white">ACHIEVEMENTS</h3>
                      <span className="text-sm text-slate-400">{viewedProfile.achievements.length} earned</span>
                    </div>
                    {viewedProfile.achievements.length ? (
                      <ul className="grid max-h-64 grid-cols-1 gap-2 overflow-y-auto sm:grid-cols-2">
                        {viewedProfile.achievements.map((achievement) => {
                          const isColosseum = achievement.id === COLOSSEUM_WINNER_BADGE;
                          return (
                            <li
                              key={achievement.id}
                              data-profile-achievement={achievement.id}
                              className={`flex min-w-0 items-center gap-2 border p-2 ${
                                isColosseum
                                  ? "border-amber-300/75 bg-gradient-to-r from-[#310a16] via-[#4a1020] to-[#2b1708] sm:col-span-2"
                                  : "border-amber-300/20 bg-amber-300/[.04]"
                              }`}
                            >
                              {isColosseum ? (
                                <ColosseumChampionMedallion size={42} className="shrink-0" />
                              ) : (
                                <PixelEmblem kind={achievement.emblem} size={38} className="shrink-0" />
                              )}
                              <div className="min-w-0">
                                <p className={`truncate font-pixel-display text-base ${isColosseum ? "text-amber-200" : "text-amber-100"}`}>
                                  {achievement.title}
                                  {isColosseum && <span className="ml-2 text-xs tracking-wider text-rose-200">✦ TOP 3 EXCLUSIVE</span>}
                                </p>
                                <p className={`text-sm leading-tight ${isColosseum ? "text-amber-50/85" : "text-slate-400"}`}>{achievement.description}</p>
                              </div>
                            </li>
                          );
                        })}
                      </ul>
                    ) : (
                      <p className="border border-dashed border-white/15 p-4 text-center text-slate-400">No achievements earned yet.</p>
                    )}
                  </section>
                </div>
              );
            })()}
          </section>
        </div>
      )}
    </main>
  );
}
