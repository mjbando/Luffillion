"use client";
import type { CSSProperties } from "react";
import { seasonRankFor, RANK_TIERS } from "@/lib/ranked";
import type { RankedSeasonFinish } from "@/lib/ranked-types";
import "./season-badge.css";

const BASE = "/badges/", NAMES: Record<number, string> = { 1: "Curse of Davy Jones" };
const GLOW: Record<string, string> = { bronze: "#d98a4a", silver: "#c2d0de", gold: "#ffc83c", platinum: "#4ae0c0", diamond: "#6ab8ff", champion: "#ee70f4", legend: "#ff5468", legend2: "#ff5cb4", legend3: "#de5cf4", legend4: "#9a72fa", legend5: "#5c8afc", immortal: "#ffd24a" };
const tierOf = (id: string) => RANK_TIERS.find((t) => t.id === id) ?? RANK_TIERS[0];
/** How many sparks circle the big badge: more for every rank from Diamond up. */
const sparks = (tier: string) => Math.max(0, RANK_TIERS.findIndex((t) => t.id === tier) - 3) * 2;

export function SeasonEmblem({ tier, size = 64 }: { tier: string; size?: number }) {
  const n = size >= 56 ? sparks(tier) : 0;
  return <span className="sb-emblem" data-tier={tier} data-grand={RANK_TIERS.findIndex((t) => t.id === tier) >= 5 || undefined} style={{ "--sb": GLOW[tier] ?? "#fff", "--sb-r": `${Math.round(size * 0.66)}px`, width: size, height: size } as CSSProperties} aria-hidden="true">
    <i className="sb-halo" /><img src={`${BASE}${tier}.png`} alt="" width={size} height={size} draggable={false} style={{ imageRendering: size % 64 && size < 56 ? "auto" : "pixelated" }} />{size >= 40 && <i className="sb-shine" style={{ "--sb-img": `url(${BASE}${tier}.png)` } as CSSProperties} />}
    {Array.from({ length: n }, (_, i) => <u key={i} style={{ "--a": `${(360 / n) * i}deg`, "--d": `${-(i * 1.7) % 4}s` } as CSSProperties} />)}
  </span>;
}
/** The small one, worn beside a name. */
export function SeasonTag({ badge }: { badge: { season: number; tier: string } }) {
  return <span className="sb-tag" data-season-tag={badge.tier} title={`Season ${badge.season}: ${tierOf(badge.tier).name}`}><SeasonEmblem tier={badge.tier} size={28} /></span>;
}
/** The banner on a player card. */
export default function SeasonBadge({ finish, className = "" }: { finish: Pick<RankedSeasonFinish, "season" | "points" | "position" | "wins" | "losses">; className?: string }) {
  const tier = seasonRankFor(finish.season, finish.points);
  return <div className={`sb-card ${className}`} data-season-badge={tier.id} style={{ "--sb": GLOW[tier.id] } as CSSProperties}>
    <span className="sb-sea" aria-hidden="true" /><SeasonEmblem tier={tier.id} size={96} />
    <div><small>SEASON {finish.season} · {(NAMES[finish.season] ?? "").toUpperCase()}</small><strong>{tier.name}</strong><p>{finish.points.toLocaleString("en-US")} RP{finish.position ? <> · Finished <b>#{finish.position}</b></> : null} · {finish.wins}W {finish.losses}L</p></div>
  </div>;
}
