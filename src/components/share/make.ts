import { rankTierFor } from "@/lib/ranked";
import type { RankedMatchView } from "@/lib/ranked-types";
import type { ColosseumView } from "@/lib/colosseum";
import type { Card } from "./card";

const BEST = ["rare", "epic", "luffillion"] as const;
export type FindTier = (typeof BEST)[number];
/** The rarest answer worth showing off, if there is one. */
export function rarest<T extends { tier?: string | null; answer?: string }>(L: readonly T[]): (T & { tier: FindTier; answer: string }) | null { let best: T | null = null, at = -1; for (const a of L) { const i = BEST.indexOf(a.tier as FindTier); if (i > at && a.answer) { best = a; at = i; } } return best as (T & { tier: FindTier; answer: string }) | null; }
export const FIND_WORD: Record<FindTier, string> = { rare: "RARE ANSWER", epic: "EPIC ANSWER", luffillion: "ONE IN A LUFFILLION" };
const tier = (points: number) => { const t = rankTierFor(points); return { id: t.id, name: t.name, color: t.color }; };

export const rankCard = (p: { username: string; characterId: string; rankPoints: number; bounty: number; wins: number; losses: number; winStreak: number }, place: number | null): Card => ({ kind: "rank", name: p.username, character: p.characterId, tier: tier(p.rankPoints), points: p.rankPoints, place, bounty: p.bounty, wins: p.wins, losses: p.losses, streak: p.winStreak });
/** Your rank as the match left it. */
export function resultCard(m: RankedMatchView): Card { const r = m.result!, y = m.you, won = r.outcome === "win"; return rankCard({ ...y, rankPoints: r.you.newPoints, bounty: y.bounty + (r.you.bountyGain ?? 0), wins: y.wins + (won ? 1 : 0), losses: y.losses + (r.outcome === "loss" ? 1 : 0), winStreak: r.you.newStreak }, null); }
export function matchFind(m: RankedMatchView) { const b = rarest(m.history.map((h) => ({ tier: h.yourPick?.tier, answer: h.yourPick?.answer, prompt: h.prompt }))); return b && { tier: b.tier, card: (): Card => ({ kind: "find", name: m.you.username, tier: b.tier, answer: b.answer, question: b.prompt, today: false }) }; }
/** Where you stand in the tournament, or where you ended up. */
export function placeCard(e: ColosseumView): (() => Card) | null {
  const y = e.you, c = e.captain; if (!y || !c) return null; const base = { kind: "place" as const, name: c.username, character: c.characterId, block: y.block };
  if (e.status === "finished") { const r = e.yourResult; return r ? () => ({ ...base, place: r.place, points: r.points, wins: y.wins, stage: "over", badge: badgePicture() }) : null; }
  return y.place && (e.stage === 1 || y.finalist) ? () => ({ ...base, place: y.place!, points: y.points, wins: y.wins, stage: e.stage === 1 ? "blocks" : "finals" }) : null;
}
/** The King of the Corrida badge as it is drawn on this page, turned into a picture. */
function badgePicture(): string | undefined { const svg = document.querySelector<SVGSVGElement>("[data-corrida-badge] svg, svg[data-corrida-badge]"); if (!svg) return; const c = svg.cloneNode(true) as SVGSVGElement; c.setAttribute("xmlns", "http://www.w3.org/2000/svg"); c.setAttribute("width", "400"); c.setAttribute("height", "400"); return `data:image/svg+xml;utf8,${encodeURIComponent(new XMLSerializer().serializeToString(c))}`; }
