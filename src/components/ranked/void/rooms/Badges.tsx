"use client";
import { LocalText } from "../../../LocalTime";
import { useCallback, useEffect, useState } from "react";
import RankedUsername from "../../RankedUsername";
import { ColosseumChampionMedallion } from "../../ColosseumChampionBadge";
import { CorridaMedallion } from "../../CorridaBadge";
import { LaughTaleMedallion } from "../../LaughTaleBadge";
import { RaidBossMedallion } from "../../RaidBossBadge";
import { SeasonEmblem } from "../../SeasonBadge";
import { Notice, Section } from "../VoidWindow";
import { BADGES, MAX_BADGES, type BadgeId } from "@/lib/badges";
import { RANK_TIERS } from "@/lib/ranked";
import type { RankedSeasonFinish } from "@/lib/ranked-types";
import type { Captain } from "@/lib/voyage";
import { voyageRequest } from "@/lib/voyage-client";
import { DEFAULT_EQUIPPED_COSMETICS } from "@/data/battle-pass";
import { playClick, playSuggest } from "@/lib/sound";

interface State { finishes: RankedSeasonFinish[]; season: number | null; byName: boolean; onProfile: boolean; owned: BadgeId[]; worn: BadgeId[]; place: 1 | 2 | 3 }
/** Pick up to three badges to wear, and say where the one from an earlier season shows. */
export default function Badges({ captain, color, onChanged }: { captain: Captain; color?: string; onChanged?: () => void }) {
  const [s, set] = useState<State | null>(null), [error, setError] = useState(""), [ok, setOk] = useState(""), [busy, setBusy] = useState(false);
  const load = useCallback(async () => { try { set(await voyageRequest<State>("/api/ranked/badges")); setError(""); } catch (e) { setError(e instanceof Error ? e.message : "Could not load your badges."); } }, []);
  useEffect(() => { const id = window.setTimeout(() => void load(), 0); return () => window.clearTimeout(id); }, [load]);
  async function save(want: { worn?: BadgeId[]; byName?: boolean; onProfile?: boolean }, say = "") { if (busy) return; playClick(); setBusy(true); setOk(""); setError(""); try { set(await voyageRequest<State>("/api/ranked/badges", "POST", want)); setOk(say); playSuggest(); window.dispatchEvent(new CustomEvent("luffillion:pass-updated")); onChanged?.(); } catch (e) { setError(e instanceof Error ? e.message : "That didn't work. Try again."); } finally { setBusy(false); } }
  const mine = s?.finishes.find((f) => f.season === s.season) ?? null, full = (s?.worn.length ?? 0) >= MAX_BADGES;
  const nameOf = (id: BadgeId) => (id === "season" && mine ? `Season ${mine.season}: ${RANK_TIERS.find((t) => t.id === mine.tier)?.name ?? ""}` : BADGES.find((b) => b.id === id)!.name);
  const art = (id: BadgeId, off: boolean) => id === "corrida" ? <CorridaMedallion size={64} dim={off} /> : id === "colosseum" ? <ColosseumChampionMedallion size={64} dim={off} /> : id === "laugh-tale" ? <LaughTaleMedallion size={64} dim={off} /> : id === "raid-boss" ? <RaidBossMedallion size={64} dim={off} /> : <SeasonEmblem tier={mine?.tier ?? "bronze"} size={64} />;
  return <><Notice error={error} ok={ok} onRetry={() => void load()} />
    {!s && !error && <p className="vr-load" role="status">Raising your badges…</p>}
    {s && <Section title="Your badges" note={`Wear up to ${MAX_BADGES} at once. They show next to your name and on your player card.`} right={<b className="vr-count" data-badges-worn={s.worn.length}>{s.worn.length}/{MAX_BADGES}</b>}>
      <p className="sb-try"><RankedUsername username={captain.username} cosmetics={{ ...DEFAULT_EQUIPPED_COSMETICS, nameColor: color ?? "default", colosseumWinner: s.worn.includes("colosseum"), colosseumPlace: s.place, laughTale: s.worn.includes("laugh-tale"), raidBoss: s.worn.includes("raid-boss"), corrida: s.worn.includes("corrida"), ...(mine && s.byName && s.worn.includes("season") ? { seasonBadge: { season: mine.season, tier: mine.tier } } : {}) }} /></p>
      <ul className="sb-wear">{BADGES.map((b) => { const have = s.owned.includes(b.id), on = s.worn.includes(b.id); return <li key={b.id} data-badge={b.id} data-on={on || undefined} data-off={!have || undefined}>
        {art(b.id, !have)}<div><strong>{have ? nameOf(b.id) : b.name}</strong><small><LocalText>{have ? b.detail : `Not earned · ${b.detail}`}</LocalText></small></div>
        <button type="button" className={`vr-btn ${have && !on && !full ? "is-gold" : ""}`} disabled={!have || busy || (!on && full)} aria-pressed={on} onClick={() => void save({ worn: on ? s.worn.filter((x) => x !== b.id) : [...s.worn, b.id] }, on ? `${nameOf(b.id)} taken off.` : `${nameOf(b.id)} equipped.`)}>{!have ? "LOCKED" : on ? "TAKE OFF" : full ? "FULL" : "EQUIP"}</button></li>; })}</ul>
      {full && s.owned.length > MAX_BADGES && <p className="vr-fine">You are wearing {MAX_BADGES}. Take one off to equip another.</p>}
    </Section>}
    {s && mine && s.worn.includes("season") && <Section title="Where the season badge shows"><div className="sb-where"><button type="button" className="sb-switch" aria-pressed={s.onProfile} disabled={busy} onClick={() => void save({ onProfile: !s.onProfile })}><span>Show on my profile<small>On your player card</small></span><i aria-hidden="true" /></button><button type="button" className="sb-switch" aria-pressed={s.byName} disabled={busy} onClick={() => void save({ byName: !s.byName })}><span>Show next to my name<small>In battles, friends and the leaderboard</small></span><i aria-hidden="true" /></button></div></Section>}
    {s && <Section title="Every Season 1 badge" note={mine ? "Yours for good, for the rank you reached in Season 1." : "These went to captains who played Ranked in Season 1."}>
      <ul className="sb-row">{RANK_TIERS.map((t) => <li key={t.id} data-off={mine?.tier !== t.id || undefined} data-mine={mine?.tier === t.id || undefined}><SeasonEmblem tier={t.id} size={64} />{t.name}</li>)}</ul></Section>}
  </>;
}
