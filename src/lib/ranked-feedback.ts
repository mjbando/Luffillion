import type { RankedLobbyResponse, RankedMatchView } from "./ranked-types";

/** Feedback belongs to the round where the guess was made. */
export interface ScopedRankedFeedback {
  matchId: string;
  roundNumber: number;
  feedback: NonNullable<RankedLobbyResponse["feedback"]>;
}

export function feedbackForRankedRound(saved: ScopedRankedFeedback | null, match: RankedMatchView | null): RankedLobbyResponse["feedback"] {
  if (!saved || match?.id !== saved.matchId) return undefined;
  if (match.round?.roundNumber === saved.roundNumber) return saved.feedback;
  // The last answer may resolve the round in the same response. Keep its
  // correct-answer effect during that round's reveal, but not the next question.
  const revealingSavedRound = match.lastReveal?.roundNumber === saved.roundNumber &&
    (match.round?.phase === "reveal" || match.status === "finished");
  return saved.feedback.kind === "correct" && revealingSavedRound ? saved.feedback : undefined;
}
