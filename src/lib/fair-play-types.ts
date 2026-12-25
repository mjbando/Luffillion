import type { CharacterId } from "@/data/playable-characters";

export const REPORT_MESSAGE_MAX = 500, REPORTS_PER_DAY = 5;
export interface FairPlayFlag {
  accountId: string; username: string; characterId: CharacterId; points: number; banned: boolean;
  /** "high": something only a script or two accounts working together can do. "watch": unusual, but not proof. */
  level: "high" | "watch"; reasons: { text: string; proof?: string[] }[]; matches: number; lastSeenAt: string; reports: number;
}
export interface FairPlayReport {
  id: string; reporter: string; targetId: string; target: string; characterId: CharacterId; message: string; createdAt: string; done: boolean; banned: boolean;
  /** Open reports against this player by different people. */
  others: number;
}
export interface InboxMessage { id: string; season: number; from: string; characterId: CharacterId | null; skin: import("./skin-request").SkinRequest; sentAt: string; done: boolean }
export interface FairPlayDeskData { messages?: InboxMessage[]; flags: FairPlayFlag[]; reports: FairPlayReport[]; checkedAt: string; /** The match check is still running. */ checking?: boolean; checkFailed?: boolean }
