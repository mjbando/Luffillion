// Guard the complete resolved questions (including answer tiers and aliases), not just IDs.
// Baseline captured before the proposed December 7–21 lineup was implemented.
// December 6 was intentionally re-tiered at the user’s request; its hash is the new baseline.
// This test alone does not prove originality or validate questions outside this period.
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { getDailyRun, msUntilNextDay, todayKey } from "../src/lib/daily";

const baseline: Record<string, string> = {
  "2026-11-23": "6fd910448b7a8ebef17cf094cfdd231dd6ee7a36bd367edc909b596834b1eb77",
  "2026-11-24": "d737ca3fb0be2e015966a580a5ac97b144d2b2cf3a04b568242914090be7aab1",
  "2026-11-25": "fb7b20b8da39577257084b6c747a11b8fe3adca2fd0304aa9880f1218dc08773",
  "2026-11-26": "e5f1e606c143d0b90029a08b352f8ad84d52536d6d4386a5b5d4ac0738e3ce35",
  "2026-11-27": "9f0d73121c5b13db4d9f207c1c8f24f4d01c35214b22b52d1dd1f06355034131",
  "2026-11-28": "4c1686bbecf70490d1aff25f885d307191fd078f6e53103219d99c49c8ddf9a8",
  "2026-11-29": "8aa71eb3f7a814cd0702d2ff13315f67ffd580fcdefbd19e2e8cc900283b7062",
  "2026-11-30": "79457eff89ac19d0ea05fe3e26a18101396bf31afa343a43139c24449d6219de",
  "2026-12-01": "9444a0a15dfa730107ff8c5f8ad17bba09e13f1c37adfcac7fab17d1f52aba95",
  "2026-12-02": "4f662e0425ab39a84448464099addb13908c20ce1a4f4fa5df2a59f8a3ab8a34",
  "2026-12-03": "6478cfed8013e735ba2f5dbca59c1d70562fb60e6f38b88984da77b9d29cb0b5",
  "2026-12-04": "fce5c50484bb3ac0479b4554410af16fe43cad4ee35488a8629b025b5eebdf1f",
  "2026-12-05": "8f4445d8e969329f80680f759d8a4b04b41ef347c72d6de9b56ec65e4c27fdac",
  "2026-12-06": "900dda2bb98a072e2db62abc5871055399c429f505c9b471b2019dc63edbf724",
};
for (const [day, expected] of Object.entries(baseline)) {
  const run = getDailyRun(day);
  assert.equal(run.length, 7, `${day} must resolve to seven questions`);
  const actual = createHash("sha256").update(JSON.stringify(run)).digest("hex");
  assert.equal(actual, expected, `${day} changed; historical prompts, answers, or tiers must stay frozen`);
}
// New York is on standard time at this date: midnight is 05:00 UTC.
assert.equal(todayKey(new Date("2026-11-27T04:59:59.999Z")), "2026-11-26");
assert.equal(todayKey(new Date("2026-11-27T05:00:00.000Z")), "2026-11-27");
// Check the seasonal shift as well, rather than assuming a fixed UTC offset.
assert.equal(todayKey(new Date("2026-07-01T03:59:59.999Z")), "2026-06-30");
assert.equal(todayKey(new Date("2026-07-01T04:00:00.000Z")), "2026-07-01");
// Countdown must land exactly on the next New York midnight, including on
// 23- and 25-hour days; a constant 24-hour or UTC-midnight calculation fails.
for (const [instant, nextMidnight] of [
  ["2026-11-27T04:59:59.999Z", "2026-11-27T05:00:00.000Z"],
  ["2026-11-27T05:00:00.000Z", "2026-11-28T05:00:00.000Z"],
  ["2026-03-08T05:00:00.000Z", "2026-03-09T04:00:00.000Z"],
  ["2026-03-08T06:30:00.000Z", "2026-03-09T04:00:00.000Z"],
  ["2026-11-01T04:00:00.000Z", "2026-11-02T05:00:00.000Z"],
  ["2026-11-01T05:30:00.000Z", "2026-11-02T05:00:00.000Z"],
] as const) {
  const now = new Date(instant);
  assert.equal(now.getTime() + msUntilNextDay(now), new Date(nextMidnight).getTime(), `reset after ${instant}`);
}
console.log("Historical voyage baselines, New York midnight, and DST countdown boundaries pass.");
