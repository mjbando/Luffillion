import assert from "node:assert/strict";
import { feedbackForRankedRound, type ScopedRankedFeedback } from "@/lib/ranked-feedback";
import type { RankedMatchView } from "@/lib/ranked-types";

const match = (id: string, roundNumber: number | null) => ({
  id,
  round: roundNumber === null ? null : { roundNumber },
}) as RankedMatchView;

for (const tier of ["common", "uncommon", "rare", "epic", "luffillion"] as const) {
  const feedback: ScopedRankedFeedback["feedback"] = { kind: "correct", pick: { answer: "Example", tier, answeredAt: 123 } };
  const saved: ScopedRankedFeedback = { matchId: "first", roundNumber: 1, feedback };
  // The same object prevents a sound effect re-trigger on same-round polls.
  assert.equal(feedbackForRankedRound(saved, match("first", 1)), feedback);
  // A round transition must not resurrect feedback on later polls of the new round.
  assert.equal(feedbackForRankedRound(saved, match("first", 2)), undefined);
  assert.equal(feedbackForRankedRound(saved, match("first", 2)), undefined);
  assert.equal(feedbackForRankedRound(saved, match("second", 1)), undefined);
  assert.equal(feedbackForRankedRound(saved, match("first", null)), undefined);
  assert.equal(feedbackForRankedRound(saved, null), undefined);
}
const wrong: ScopedRankedFeedback = { matchId: "first", roundNumber: 2, feedback: { kind: "wrong", suggestion: "Example" } };
assert.equal(feedbackForRankedRound(wrong, match("first", 2)), wrong.feedback);
assert.equal(feedbackForRankedRound(wrong, match("first", 3)), undefined);
console.log("Ranked feedback stays in its original round for all rarities and wrong guesses.");
