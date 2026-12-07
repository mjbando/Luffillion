"use client";
import { useEffect, useMemo, useState } from "react";
import { Crown, Sparkles, Swords, Trophy } from "lucide-react";
import CharacterPortrait from "../CharacterPortrait";
import BerryMark from "../BerryMark";
import PixelChest from "../PixelChest";
import { ColosseumChampionMedallion } from "./ColosseumChampionBadge";
import ColosseumCeremony from "./ColosseumCeremony";
import { colosseumRewardForPlace, type ColosseumView, type ColosseumViewerResult } from "@/lib/colosseum";
import { voyageRequest } from "@/lib/voyage-client";
import { playClick } from "@/lib/sound";

export function ColosseumCountdown({
  endsAt,
  clockOffset,
  label = "TOURNAMENT ENDS IN",
  ariaPrefix = "Tournament ends in",
}: {
  endsAt: string;
  clockOffset: number;
  label?: string;
  ariaPrefix?: string;
}) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const frame = requestAnimationFrame(() => setNow(Date.now()));
    const timer = setInterval(() => setNow(Date.now()), 1000);
    return () => { cancelAnimationFrame(frame); clearInterval(timer); };
  }, []);
  const seconds = Math.max(0, Math.ceil((Date.parse(endsAt) - now - clockOffset) / 1000));
  const days = Math.floor(seconds / 86400);
  const hrs = String(Math.floor((seconds % 86400) / 3600)).padStart(2, "0");
  const totalHrs = String(Math.floor(seconds / 3600)).padStart(2, "0");
  const min = String(Math.floor(seconds / 60) % 60).padStart(2, "0");
  const sec = String(seconds % 60).padStart(2, "0");
  const units: [string, string][] = days > 0
    ? [[String(days).padStart(2, "0"), "DAYS"], [hrs, "HRS"], [min, "MIN"], [sec, "SEC"]]
    : [[totalHrs, "HRS"], [min, "MIN"], [sec, "SEC"]];
  const ariaTime = days > 0
    ? `${days} days, ${hrs} hours, ${min} minutes, ${sec} seconds`
    : `${totalHrs} hours, ${min} minutes, ${sec} seconds`;
  return <div className="cr-countdown" role="timer" aria-label={`${ariaPrefix} ${ariaTime}`}>
    <span className="cr-countdown-label"><i /> {label}</span>
    <div className="cr-clock-digits">{units.map(([value, unit], i) => <span key={unit} className="cr-clock-part"><b>{value}</b><small>{unit}</small>{i < units.length - 1 && <em>:</em>}</span>)}</div>
  </div>;
}

function summarizeReward(place: number): string {
  const r = colosseumRewardForPlace(place);
  if (!r) return "Gladiator Honor Record";
  if (r.tier === "top3") return "Afro Luffy + K.O. + Champion Badge + 1,000 Berries";
  if (r.tier === "top10") return "1× Legendary Chest + 500 Berries";
  return "1× Epic Chest + 500 Berries";
}

function GladiatorStandingHud({
  entries,
  yourResult,
  signedIn,
}: {
  entries: ColosseumView["entries"];
  yourResult: ColosseumViewerResult | null;
  signedIn: boolean;
}) {
  if (!yourResult && !signedIn) return null;

  let tierClass = "is-unranked";
  let badgeText = "0W";
  let headline = "YOUR STANDING · UNRANKED · 0 WINS";
  let subtext = "Win any Ranked or Bot match to enter the Colosseum standings";
  let chaseText = "";
  let progressPct = 0;

  if (yourResult) {
    const { place, wins } = yourResult;
    const winWord = wins === 1 ? "WIN" : "WINS";
    headline = `YOUR STANDING · #${place} · ${wins} ${winWord}`;
    if (place <= 3) {
      tierClass = "is-top3";
      badgeText = `#0${place}`;
      subtext = "★ HOLDING TOP 3 CHAMPION SPOT · Afro Luffy + K.O. + Badge + 1,000 Berries";
      chaseText = place === 1 ? "DEFEND #1 GLADIATOR THRONE" : `${Math.max(1, (entries[0]?.wins ?? wins) - wins + 1)} MORE FOR #1 CHAMPION`;
      progressPct = 100;
    } else if (place <= 10) {
      const cutoff = entries.find((e) => e.place === 3)?.wins ?? wins;
      const target = Math.max(wins + 1, cutoff + 1);
      const needed = target - wins;
      tierClass = "is-top10";
      badgeText = `#${String(place).padStart(2, "0")}`;
      subtext = "ON PACE: 1× Legendary Chest + 500 Berries";
      chaseText = `${needed} MORE ${needed === 1 ? "WIN" : "WINS"} FOR TOP 3 MYTHIC PRIZES`;
      progressPct = Math.min(94, Math.max(14, Math.round((wins / target) * 100)));
    } else if (place <= 25) {
      const cutoff = entries.find((e) => e.place === 10)?.wins ?? wins;
      const target = Math.max(wins + 1, cutoff + 1);
      const needed = target - wins;
      tierClass = "is-top25";
      badgeText = `#${String(place).padStart(2, "0")}`;
      subtext = "ON PACE: 1× Epic Chest + 500 Berries";
      chaseText = `${needed} MORE ${needed === 1 ? "WIN" : "WINS"} FOR TOP 10 LEGENDARY CHEST`;
      progressPct = Math.min(94, Math.max(12, Math.round((wins / target) * 100)));
    } else {
      const cutoff = entries.length >= 25 ? entries[24].wins : 0;
      const target = Math.max(wins + 1, cutoff + 1);
      const needed = target - wins;
      tierClass = "is-chasing";
      badgeText = `#${place}`;
      subtext = "CONTENDER · CHASING TOP 25 PRIZE CUTOFF";
      chaseText = `${needed} MORE ${needed === 1 ? "WIN" : "WINS"} FOR TOP 25 (EPIC CHEST + 500 BERRIES)`;
      progressPct = Math.min(94, Math.max(10, Math.round((wins / target) * 100)));
    }
  } else {
    const cutoff = entries.length >= 25 ? entries[24].wins : 0;
    const target = Math.max(1, cutoff + 1);
    chaseText = `${target} ${target === 1 ? "WIN" : "WINS"} TO ENTER TOP 25 PRIZE ZONE`;
  }

  const segments = 12;
  const lit = Math.round((progressPct / 100) * segments);

  return (
    <div className={`cr-gladiator-hud ${tierClass}`} aria-label="Your live tournament standing">
      <div className="cr-gladiator-hud-top">
        <div className="cr-gladiator-crest">{badgeText}</div>
        <div className="cr-gladiator-copy">
          <div className="cr-gladiator-row">
            <strong>{headline}</strong>
            {chaseText && <span className="cr-gladiator-chase">{chaseText}</span>}
          </div>
          <small>{subtext}</small>
        </div>
      </div>
      <div className="cr-gladiator-meter" aria-hidden="true">
        {Array.from({ length: segments }, (_, idx) => (
          <i key={idx} className={idx < lit ? "is-lit" : ""} />
        ))}
      </div>
    </div>
  );
}

export default function Colosseum({
  event,
  active,
  clockOffset = 0,
  onStart,
}: {
  event: ColosseumView;
  active: boolean;
  clockOffset?: number;
  onStart: (event: ColosseumView) => void;
}) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [ceremonyOpen, setCeremonyOpen] = useState(false);

  const resolvedYourResult = useMemo<ColosseumViewerResult | null>(() => {
    if (event.yourResult) return event.yourResult;
    const fromTop25 = event.entries.find((e) => e.isYou);
    if (!fromTop25) return null;
    return {
      place: fromTop25.place,
      wins: fromTop25.wins,
      username: fromTop25.username,
      reward: colosseumRewardForPlace(fromTop25.place),
    };
  }, [event.yourResult, event.entries]);

  // Auto-open the placement & prize ceremony once when the tournament finishes for participating captains.
  useEffect(() => {
    if (event.status !== "finished") return;
    let forcePreview = false;
    try {
      forcePreview = new URLSearchParams(window.location.search).has("ceremony");
    } catch {
      // ignore
    }
    if (!resolvedYourResult && !forcePreview) return;
    const storageKey = `luffillion:colosseum-ceremony:v1:${event.endsAt ?? "settled"}:${resolvedYourResult?.username ?? "viewer"}`;
    try {
      if (!forcePreview && localStorage.getItem(storageKey) === "1") return;
      if (!forcePreview) localStorage.setItem(storageKey, "1");
    } catch {
      // ignore storage restrictions
    }
    const frame = requestAnimationFrame(() => {
      setCeremonyOpen(true);
      window.dispatchEvent(new Event("luffillion:pass-updated"));
    });
    return () => cancelAnimationFrame(frame);
  }, [event.status, event.endsAt, resolvedYourResult]);

  if (event.status === "unavailable" || (event.status === "active" && !active)) return null;
  if (event.status === "waiting") {
    if (event.startsAt) {
      return (
        <section className="cr-upcoming-banner" aria-label="Upcoming Colosseum Tournament countdown">
          <p className="cr-upcoming-kicker">⚔ UPCOMING 24-HOUR RANKED EVENT · DEC 7 · 6:00 PM EST ⚔</p>
          <h2 className="cr-upcoming-title">COLOSSEUM TOURNAMENT</h2>
          <ColosseumCountdown
            endsAt={event.startsAt}
            clockOffset={clockOffset}
            label="BEGINS DEC 7 AT 6:00 PM EST IN"
            ariaPrefix="Colosseum Tournament begins in"
          />
        </section>
      );
    }
    if (!event.creator) return null;
    const start = async () => {
      if (!window.confirm("Start the one-time Colosseum tournament now? It runs for exactly 24 hours and cannot be restarted.")) return;
      setBusy(true); setError("");
      try { onStart(await voyageRequest<ColosseumView>("/api/ranked/colosseum", "POST", { action: "start" })); }
      catch (e) { setError(e instanceof Error ? e.message : "Could not start tournament."); }
      finally { setBusy(false); }
    };
    return <section className="colosseum-card" aria-label="Tournament creator control">
      <h2>COLOSSEUM TOURNAMENT · CREATOR CONTROL</h2><p>Ready when you are. Starting is permanent and begins the 24-hour clock immediately.</p>
      <button type="button" className="colosseum-start" disabled={busy} onClick={() => void start()}>{busy ? "STARTING…" : "START TOURNAMENT"}</button>
      {error && <p role="alert">{error}</p>}
    </section>;
  }

  const podium = [2, 1, 3].map(place => ({ place, entry: event.entries.find(e => e.place === place) }));

  if (event.status === "finished") {
    const isTop3 = Boolean(resolvedYourResult && resolvedYourResult.place <= 3);
    return (
      <section className="cr-final-banner" aria-label="Dressrosa tournament final results">
        <div className="cr-final-top">
          <div>
            <span className="cr-final-kicker">⚔ DRESSROSA 24-HOUR TOURNAMENT · CONCLUDED ⚔</span>
            <h2 className="cr-final-heading">FINAL COLOSSEUM <span>STANDINGS &amp; PRIZES</span></h2>
          </div>
          <button
            type="button"
            className={`cr-ceremony-trigger ${isTop3 ? "is-top3" : ""}`}
            onClick={() => {
              playClick();
              setCeremonyOpen(true);
            }}
          >
            {isTop3 ? <Swords size={16} /> : <Sparkles size={16} />}
            {resolvedYourResult
              ? isTop3
                ? "WATCH CHAMPION BOXING & PRIZES"
                : "WATCH YOUR PRIZE CEREMONY"
              : "VIEW CHAMPIONS CEREMONY"}
          </button>
        </div>

        {resolvedYourResult && (
          <div className={`cr-your-placement ${isTop3 ? "is-top3" : resolvedYourResult.place <= 10 ? "is-top10" : resolvedYourResult.place <= 25 ? "is-top25" : ""}`}>
            <div className="cr-your-rank-badge">#{resolvedYourResult.place}</div>
            <div className="min-w-0 flex-1">
              <strong>
                YOU PLACED #{resolvedYourResult.place} · {resolvedYourResult.wins} {resolvedYourResult.wins === 1 ? "WIN" : "WINS"}
              </strong>
              <small>
                {resolvedYourResult.reward
                  ? `Delivered: ${summarizeReward(resolvedYourResult.place)}`
                  : "Official Dressrosa Colosseum Contender"}
              </small>
            </div>
          </div>
        )}

        {event.entries.length > 0 && (
          <div className="cr-final-podium">
            {podium.map(({ place, entry }) => (
              <div key={place} className={`cr-final-podium-card is-p${place} ${entry?.isYou ? "is-you" : ""}`}>
                <span className="cr-final-medal">{place === 1 ? <Crown size={16} /> : `#${place}`}</span>
                <strong>{entry?.username ?? "—"}</strong>
                <small>{entry ? `${entry.wins} wins` : "—"}</small>
              </div>
            ))}
          </div>
        )}

        <details className="cr-final-results">
          <summary>Dressrosa tournament · Full Top 25 standings &amp; prize breakdown</summary>
          <p>Top 3: limited Mythic Afro Luffy, K.O. victory animation, Colosseum Champion profile badge, and 1,000 berries each. Places 4–10: 1× Legendary Chest and 500 berries. Places 11–25: 1× Epic Chest and 500 berries.</p>
          <ol>{event.entries.map(e => <li key={e.place}>#{e.place} · {e.username}{e.isYou ? " (you)" : ""} · {e.wins} wins</li>)}</ol>
        </details>

        {ceremonyOpen && (
          <ColosseumCeremony
            entries={event.entries}
            yourResult={resolvedYourResult}
            onClose={() => setCeremonyOpen(false)}
          />
        )}
      </section>
    );
  }

  return <section className="cr-event" aria-label="Dressrosa tournament leaderboard and rewards">
    <div className="cr-section-heading"><div><span className="cr-kicker">THE ROAD TO GLORY</span><h2>THE COLOSSEUM <span>RANKINGS</span></h2></div><span className="cr-live"><i /> LIVE STANDINGS</span></div>
    <div className="cr-content-grid">
      <div className="cr-board">
        <div className="cr-board-header"><span><Swords size={17} /> TOP CONTENDERS</span><small>RANKED BY WINS</small></div>
        <GladiatorStandingHud
          entries={event.entries}
          yourResult={resolvedYourResult}
          signedIn={Boolean(event.signedIn || resolvedYourResult)}
        />
        <div className="cr-podium">
          {podium.map(({ place, entry }) => <div key={place} className={`cr-podium-card is-place-${place} ${entry?.isYou ? "is-you" : ""}`}>
            <div className="cr-podium-medal">{place === 1 ? <Trophy size={20} /> : `0${place}`}</div>
            <span className="cr-podium-rank">{place === 1 ? "CHAMPION" : place === 2 ? "2ND PLACE" : "3RD PLACE"}</span>
            <strong title={entry?.username}>{entry?.username ?? "OPEN SPOT"}</strong>
            {entry?.isYou && <small className="cr-you">YOU</small>}
            <div className="cr-podium-wins">{entry ? entry.wins : "—"} <small>WINS</small></div>
            <div className="cr-podium-reward">✦ TOP 3 REWARDS</div>
          </div>)}
        </div>
        <div className="cr-board-columns"><span>RANK</span><span>GLADIATOR</span><span>WINS</span></div>
        {event.entries.length > 3 ? <ol className="cr-board-list">{event.entries.slice(3).map(e => <li key={e.place} className={e.isYou ? "is-you" : ""}><b>#{String(e.place).padStart(2, "0")}</b><span>{e.username}{e.isYou && <small> · YOU</small>}</span><strong>{e.wins}</strong></li>)}</ol> : <p className="cr-board-empty">The arena awaits its next contender.</p>}
        <p className="cr-board-note">Every Ranked win counts, including bots. Friendly battles and RP boosts don&apos;t affect standings. Ties: earliest last win, then account ID.</p>
      </div>
      <aside className="cr-rewards" aria-label="Tournament rewards">
        <div className="cr-reward-heading"><span>✦ THE VICTOR&apos;S PURSE ✦</span><h3>TOP 3 <em>REWARDS</em></h3><p>Each of the top three wins all four.</p></div>
        <div className="cr-afro-showcase"><span className="cr-mythic-tag">✦ MYTHIC · LIMITED</span><CharacterPortrait characterId="afro-luffy" size={156} /><div className="cr-afro-caption"><strong>AFRO LUFFY</strong><small>EXCLUSIVE SKIN</small></div></div>
        <div className="cr-reward-row"><div className="cr-glove" aria-hidden="true"><span /></div><div><strong>K.O.</strong><small>✦ MYTHIC · VICTORY ANIMATION</small></div></div>
        <div className="cr-reward-row"><div className="cr-badge-icon" aria-hidden="true"><ColosseumChampionMedallion size={34} /></div><div><strong>COLOSSEUM WINNER BADGE</strong><small>✦ EXCLUSIVE PROFILE &amp; HONOR</small></div></div>
        <div className="cr-reward-row"><div className="cr-berry"><BerryMark size={27} /></div><div><strong>1,000 BERRIES</strong><small>AWARDED TO EACH WINNER</small></div></div>
        <div className="cr-runner-prizes" aria-label="Runner-up placement prizes">
          <div className="cr-runner-card is-legendary" data-colosseum-tier="4-10">
            <PixelChest chest="legendary" size={32} className="shrink-0" />
            <div className="min-w-0 flex-1">
              <span className="cr-runner-rank">PLACES 4–10</span>
              <strong>1× LEGENDARY CHEST</strong>
              <small>+ 500 BERRIES</small>
            </div>
          </div>
          <div className="cr-runner-card is-epic" data-colosseum-tier="11-25">
            <PixelChest chest="epic" size={32} className="shrink-0" />
            <div className="min-w-0 flex-1">
              <span className="cr-runner-rank">PLACES 11–25</span>
              <strong>1× EPIC CHEST</strong>
              <small>+ 500 BERRIES</small>
            </div>
          </div>
        </div>
      </aside>
    </div>
  </section>;
}
