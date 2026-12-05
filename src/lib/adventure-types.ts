import type { MysteryBoxRoll } from "@/data/battle-pass";
import type { Captain } from "./voyage";
import type { CharacterId } from "@/data/playable-characters";
import type { AdventureLevel } from "@/data/adventure/levels";
import type { EmblemKind } from "@/data/achievement-emblems";

export type AdventureStatus = "active" | "passed" | "failed" | "abandoned";
export interface AdventureRound { startedAt:number; attempts:number; status?:"solved"|"expired"; answer?:string; resolvedAt?:number; bossAnswers?:string[]; penaltyMs?:number }
export interface AdventureState { questionIds:string[]; cursor:number; rounds:Record<number,AdventureRound> }
export interface AdventureQuestionView { id:string; prompt:string; hint:string; depth:number }
export interface AdventureRecap { depth:number; prompt:string; answer:string|null; accepted:string[]; correct:boolean; points:number; attempts:number }
export interface AdventureAttemptView {
  id:string; level:number; status:AdventureStatus; cursor:number; score:number; correct:number; deadline:number|null;
  outcomes:("solved"|"expired"|null)[];
  bossAnswers?:string[]; bossMode?:boolean;
  question:AdventureQuestionView|null; lastResult:AdventureRecap|null; recap:AdventureRecap[]|null;
}
export interface AdventureBadge { saga:number; name:string; earned:boolean; emblem:EmblemKind; atLevel:number }
export interface AdventureProfile {
  completed:number; unlockedThrough:number;
  clears:{level:number; bestScore:number; completedAt:string}[];
  badges:AdventureBadge[];
  ultimate:{id:"adventure-pirate-king"; title:"Pirate King"; earned:boolean};
}
export interface AdventureResponse {
  captain:Captain|null; equippedCharacter:CharacterId; profile:AdventureProfile; attempt:AdventureAttemptView|null; serverNow:number;
  /** Season 1 Battle Pass Hint Tokens available to spend on the current question. */
  hintTokens?:number;
  pendingMystery?: {level:number; reward:MysteryBoxRoll|null} | null;
  feedback?:{kind:"correct"|"wrong"|"expired"|"duplicate"; suggestion?:string|null};
}
export type AdventureAction = "start" | "begin" | "guess" | "timeout" | "abandon";
export interface AdventureRequest { action:AdventureAction; level?:number; attemptId?:string; cursor?:number; guess?:string }
export type { AdventureLevel };
