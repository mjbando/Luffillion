/** Checks the Loki raid's rules and the server's grading of a win. Run `npx tsx scripts/test-loki-raid.ts [report.json]`. */
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
process.env.DATABASE_URL ??= "postgres://nobody@127.0.0.1:1/none"; // imported, never asked
import * as R from "../src/components/ranked/loki/rules";
import { CELESTIAL_POOL, season2Character } from "../src/data/season2-characters";
import { CHEST_POOLS } from "../src/data/chest-characters";
import { currentRaid, IMU_RAID_ENDS_AT, LOKI_RAID, LOKI_RAID_OPENS_AT, lokiDates, raidPhase } from "../src/lib/raid-boss";
import { RANKED_QUESTIONS } from "../src/lib/ranked-questions";
import { portraitSprite } from "../src/components/pixel/runners";

async function main() {
  const { faultIn } = await import("../src/lib/loki-raid-server");
  // the calendar: shut, with no date, until one is set; then open for a week
  if (LOKI_RAID_OPENS_AT === null) for (const t of [Date.now(), IMU_RAID_ENDS_AT, IMU_RAID_ENDS_AT + 400 * 86_400_000]) assert.equal(raidPhase(LOKI_RAID, t), "soon", "he never opens by himself");
  const day = Date.parse("2027-01-08T18:00:00-05:00"), D = lokiDates(day); assert.equal(D.opensText, "January 8, 6:00 PM ET"); assert.equal(D.endsText, "January 15, 6:00 PM ET");
  assert.equal(raidPhase(D, day - 1), "soon"); assert.equal(raidPhase(D, day), "open"); assert.equal(raidPhase(D, D.ends), "over"); assert.equal(currentRaid(IMU_RAID_ENDS_AT - 1), "imu"); assert.equal(currentRaid(IMU_RAID_ENDS_AT), "loki");
  // the reward only comes from the raid
  assert.equal(season2Character("celestial-loki")?.how, "raid"); assert.ok(!(CELESTIAL_POOL as readonly string[]).includes("celestial-loki")); assert.ok(!Object.values(CHEST_POOLS).flat().some((c) => (c as string) === "celestial-loki")); assert.ok(portraitSprite("celestial-loki").rows.length > 80);
  // his turns
  for (const f of [0, 1, 2, 3] as const) for (let i = 0, last: string[] = []; i < 4000; i++) {
    const plan = R.planCombo(f, last, Math.random); assert.equal(plan.length, R.COMBO[f]); for (const p of plan) { const a = R.attackById(p.id); assert.ok(a.forms.includes(f)); assert.notEqual(p.id, last[last.length - 1]); if (p.feint) assert.notEqual(R.attackById(p.feint).move, a.move); last = [...last, p.id]; }
    assert.ok(R.planStorm(f, Math.random).every((v) => v.length >= 1 && v.length <= 2 && new Set(v).size === v.length));
  }
  for (const a of R.ATTACKS) assert.notEqual(a.alt, a.move);
  // a win is graded again on the server
  const rare = RANKED_QUESTIONS.filter((q) => (q.tiers.epic?.length ?? 0) >= 4), name = (s: string) => s.split("|")[0], log = (n: number, tier: "epic" | "common") => rare.slice(0, n).map((q, i) => ({ q: q.id, a: name(q.tiers[tier][0]), r: i + 1 })), finish = { q: rare[60].id, a: name(rare[60].tiers.epic[0]), r: 26 };
  assert.equal(faultIn(undefined), "log"); assert.equal(faultIn({ log: log(26, "epic"), finish, rounds: 26 }), null); assert.equal(faultIn({ log: log(20, "common"), finish: { ...finish, r: 20 }, rounds: 20 }), "damage"); assert.equal(faultIn({ log: log(26, "epic"), finish: null, rounds: 26 }), "finish");
  assert.equal(faultIn({ log: log(26, "epic").map((x) => ({ ...x, a: "Nobody At All" })), finish, rounds: 26 }), "answer"); assert.equal(faultIn({ log: log(26, "epic").map((x) => ({ ...x, q: rare[0].id, a: name(rare[0].tiers.epic[0]) })), finish, rounds: 26 }), "repeat"); assert.equal(faultIn({ log: log(8, "epic"), finish, rounds: 8 }), "damage");
  const file = process.argv[2]; if (file && existsSync(file)) { const r = JSON.parse(readFileSync(file, "utf8")); assert.equal(faultIn(r), null); console.log("played report accepted:", r.log.length, "answers,", JSON.stringify(r).length, "bytes"); }
  console.log("Loki raid: calendar, reward, attacks and win checks all hold."); process.exit(0);
}
void main();
