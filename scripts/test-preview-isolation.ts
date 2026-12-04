import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { BOT_OFFER_SECONDS, botOfferAvailable } from "../src/lib/ranked";

const now = 100_000;
assert.equal(BOT_OFFER_SECONDS, 20);
assert.equal(botOfferAvailable(null, now), false);
assert.equal(botOfferAvailable(now + 1, now), false);
assert.equal(botOfferAvailable(now - 19_999, now), false);
assert.equal(botOfferAvailable(now - 20_000, now), true);

// The original testing override must not stop either planning or executing bot answers.
const server = readFileSync("src/lib/ranked-server.ts", "utf8");
assert.ok(!server.includes("BOT_NEVER_ANSWERS_FOR_TESTING"));
assert.match(server, /state\.mode === "bot" && r\.botPick && !r\.p2/g);
assert.match(server, /botOfferAvailable\(profile\?\.queuedAt/);
const lobby = readFileSync("src/components/ranked/RankedLobby.tsx", "utf8");
assert.ok(!lobby.includes("BOT READY · PLAY A BOT"));
assert.match(lobby, /inQueue && !seasonOver && elapsed >= BOT_OFFER_SECONDS/);
const pass = readFileSync("src/lib/battle-pass-server.ts", "utf8");
const backfill = pass.slice(pass.indexOf("export async function ensureCaptainXpBackfilled"), pass.indexOf("export async function", pass.indexOf("export async function ensureCaptainXpBackfilled") + 1));
assert.ok(!backfill.includes('usernameKey === "luffy"'));

// At a seven-win streak, the real planner guarantees a valid answer.
async function main() {
  const { planBotPick } = await import("../src/lib/ranked-server");
  const { RANKED_QUESTIONS } = await import("../src/lib/ranked-questions");
  const { checkGuess } = await import("../src/lib/daily");
  const question = RANKED_QUESTIONS.find((q) => q.tiers.rare.length > 0);
  assert.ok(question);
  for (let i = 0; i < 25; i++) {
    const pick = planBotPick(question.id, now, now + 10_000, false, 0.5, undefined, 7);
    assert.ok(pick, "bot must plan an answer at a seven-win streak");
    assert.equal(checkGuess(question, pick.answer)?.tier, pick.tier);
    assert.ok(["rare", "epic", "luffillion"].includes(pick.tier));
    assert.ok(pick.answeredAt >= now && pick.answeredAt < now + 10_000);
  }
  console.log("Preview isolation: normal bot planning, queue wait, and no automatic preview pass grant verified.");
}
void main();
