import { RANKED_MODES, type VoteMode } from "./ranked-vote";
/**
 * A creator's own things have to be earned, one after the other: a One in a Luffillion for the devil fruit, a win in
 * every Ranked battle for the skin, then another One in a Luffillion for the victory animation. Nothing done before a
 * step opens counts towards it.
 */
export type CreatorPart = "fruit" | "skin" | "film";
export const CREATOR_PARTS: readonly { id: CreatorPart; kick: string; ask: string; how: string }[] = [
  { id: "fruit", kick: "YOUR DEVIL FRUIT", ask: "Get a One in a Luffillion", how: "In a Classic Ranked battle or the Daily Voyage." },
  { id: "skin", kick: "YOUR SKIN", ask: "Win every Ranked gamemode", how: "One win in each. Friendly battles don’t count." },
  { id: "film", kick: "YOUR VICTORY ANIMATION", ask: "Get one more One in a Luffillion", how: "In a Classic Ranked battle or the Daily Voyage." },
];
export interface CreatorQuest { skin: string; accountId: string; /** Which of the three are earned, in order. */ earned: CreatorPart[]; /** Ranked battles won since the second step opened. */ won: VoteMode[]; /** Has been told about it. */ seen: boolean }
export const questStep = (earned: readonly CreatorPart[]) => CREATOR_PARTS.findIndex((p) => !earned.includes(p.id));
export const QUEST_MODES: readonly VoteMode[] = RANKED_MODES.map((m) => m.id);
