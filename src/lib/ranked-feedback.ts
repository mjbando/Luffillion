import type { RankedLobbyResponse, RankedMatchView } from "./ranked-types";

/** A guess's feedback can only be retained while polling the same match and round. */
export interface ScopedRankedFeedback {
  matchId: string;
  roundNumber: number;
  feedback: NonNullable<RankedLobbyResponse["feedback"]>;
}

export function feedbackForRankedRound(saved: ScopedRankedFeedback | null, match: RankedMatchView | null): RankedLobbyResponse["feedback"] {
  return saved && match?.id === saved.matchId && match.round?.roundNumber === saved.roundNumber
    ? saved.feedback
    : undefined;
}
