import type { RankedMatchState } from "./ranked-types";

/** Rare things that can happen in a Ranked battle. Each is kept forever once it does. Friendly battles don't count. */
export const LEGENDARY_MOMENTS = [
  { id: "moment-odds", name: "Against All Odds", how: "Win a Classic battle after falling to 1 life against 3" },
  { id: "moment-thread", name: "By a Thread", how: "Answer correctly in the last quarter second of a Classic round" },
  { id: "moment-impossible", name: "Impossible Knowledge", how: "Find three One in a Luffillion answers in ranked battles and raids" },
  { id: "moment-unbreakable", name: "Unbreakable", how: "Win a Classic battle without losing a life" },
  { id: "moment-escape", name: "The Great Escape", how: "Win at the Execution Grounds without being hit" },
  { id: "moment-heartbreaker", name: "Heartbreaker", how: "Win a Davy Back Fight after stealing three crewmates" },
] as const;
export type MomentId = (typeof LEGENDARY_MOMENTS)[number]["id"];
export const LAST_QUARTER_MS = 250, IMPOSSIBLE_FINDS = 3;
/** One in a Luffillion answers this captain gave in one battle. */
export const luffillionFinds = (s: RankedMatchState, side: "p1" | "p2") => Object.values(s.rounds ?? {}).filter((r) => r[side]?.tier === "luffillion").length + (s.arena?.[side]?.gold ?? 0);

/** Every moment one finished battle earned a captain. `finds` counts their One in a Luffillion answers, this battle included. */
export function momentsEarned(s: RankedMatchState, side: "p1" | "p2", won: boolean, forfeit: boolean, finds: number): MomentId[] {
  const mode = s.gameMode ?? "classic", me = s[side], out: MomentId[] = [];
  if (finds >= IMPOSSIBLE_FINDS && luffillionFinds(s, side) > 0) out.push("moment-impossible");
  if (mode === "classic") {
    if (won && !forfeit && s.comeback?.[side]) out.push("moment-odds");
    if (Object.values(s.rounds ?? {}).some((r) => { const p = r[side], end = (side === "p1" ? r.p1EndsAt : r.p2EndsAt) ?? r.endsAt; return !!p && end - p.answeredAt <= LAST_QUARTER_MS && end >= p.answeredAt; })) out.push("moment-thread");
    if (won && !forfeit && me.lives >= 3) out.push("moment-unbreakable");
  }
  const report = s.arena?.[side];
  if (mode === "showdown" && won && !forfeit && (report?.lives ?? 0) >= 3) out.push("moment-escape");
  if (mode === "davyback" && won && !forfeit && (report?.stolen ?? 0) >= 3) out.push("moment-heartbreaker");
  return out;
}
