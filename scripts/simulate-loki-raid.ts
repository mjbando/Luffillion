/** Plays the Loki raid thousands of times with made-up captains, to see how many of them win. Run `npx tsx scripts/simulate-loki-raid.ts`. */
import * as R from "../src/components/ranked/loki/rules";
interface Player { name: string; /** chance of each tier, then of no answer */ p: number[]; speed: number; read: number; fooled: number; lane: number; mirror: number; runes: number; clash: number }
const PLAYERS: Player[] = [
  { name: "casual", p: [0.42, 0.24, 0.12, 0.02, 0, 0.2], speed: 0.25, read: 0.6, fooled: 0.5, lane: 0.72, mirror: 0.45, runes: 0.5, clash: 0.4 },
  { name: "regular", p: [0.28, 0.28, 0.26, 0.08, 0, 0.1], speed: 0.35, read: 0.78, fooled: 0.35, lane: 0.86, mirror: 0.62, runes: 0.7, clash: 0.6 },
  { name: "strong", p: [0.12, 0.24, 0.38, 0.2, 0.001, 0.06], speed: 0.45, read: 0.88, fooled: 0.22, lane: 0.93, mirror: 0.76, runes: 0.85, clash: 0.78 },
  { name: "expert", p: [0.05, 0.15, 0.42, 0.345, 0.005, 0.03], speed: 0.5, read: 0.94, fooled: 0.12, lane: 0.965, mirror: 0.86, runes: 0.93, clash: 0.9 },
];
const rnd = Math.random;
function play(P: Player) {
  let hp = R.BOSS_HP, hearts = R.HEARTS, form: R.Form = 0, storm = 0, streak = 0, shatter = 0, ward = false, healed = false, lastTurn: R.Turn | "" = ""; const last: string[] = [];
  const hurt = (n = 1) => { streak = 0; if (ward) { ward = false; return; } hearts -= n; }, hit = (d: number) => { hp = Math.max(R.floorOf(form), hp - d); };
  const tier = (): R.Tier | null => { let x = rnd(); for (let i = 0; i < 5; i++) { if (x < P.p[i]) return R.TIERS[i]; x -= P.p[i]; } return null; };
  const change = () => { while (form < 3 && hp <= R.floorOf(form)) { form = (form + 1) as R.Form; let ok = 0; for (let i = 0; i < R.CLASH_BEATS[form]; i++) if (rnd() < P.clash) ok++; if (ok / R.CLASH_BEATS[form] >= R.CLASH_NEED) hp -= Math.round(R.BOSS_HP * R.CLASH_DAMAGE); else { ward = false; hurt(); } } };
  for (let round = 1; round <= R.ROUND_LIMIT; round++) {
    let sp: R.Special | null = null; if (R.isSpecial(round)) { const o = R.dealSpecials(healed, hearts < R.HEARTS, rnd); sp = o[2] === "apple" ? "apple" : o[2] === "ward" && (hearts < 2 || storm > 3) ? "ward" : o[2] === "shatter" && rnd() < 0.2 ? "shatter" : rnd() < 0.5 ? "blow" : "tempest"; }
    if (hp <= 0) return { won: true, round, hp, form };
    const t = tier(), pw = shatter > 0 ? R.SHATTER_POWER : 1;
    if (!t) { hurt(); storm += R.MISS_STORM; } else {
      if (sp === "tempest") { let n = 1, d = R.answerDamage(t, P.speed, streak, R.TEMPEST_POWER * pw); while (n < R.TEMPEST_MAX && rnd() < 0.35 + P.speed) { const x = tier(); if (!x) break; d += R.answerDamage(x, P.speed, streak, R.TEMPEST_POWER * pw); n++; } hit(d); }
      else hit(R.answerDamage(t, P.speed, streak, pw * (sp === "blow" ? R.BLOW_POWER : sp ? 0.6 : 1)));
      if (sp === "ward") { ward = true; storm -= 3; } if (sp === "apple") { hearts++; healed = true; } if (sp === "shatter") shatter = R.SHATTER_ROUNDS + 1; streak++; storm += R.TIER_STORM[t];
    }
    shatter--; storm = Math.max(0, Math.min(R.STORM_FULL, storm)); if (hearts <= 0) return { won: false, round, hp, form }; change(); if (hearts <= 0) return { won: false, round, hp, form };
    if (hp > 0 && (R.lokiMoves(round) || storm >= R.STORM_FULL)) {
      const turn = R.planTurn(form, storm, lastTurn, rnd); lastTurn = turn;
      if (turn === "storm") { storm = 0; let n = 0; for (const v of R.planStorm(form, rnd)) if (rnd() > (v.length > 1 ? P.lane : 1 - (1 - P.lane) * 0.5) && n < R.STORM_MAX_HITS) { n++; hurt(); } if (!n) hit(R.STORM_FLAWLESS); }
      else if (turn === "mirror") { if (rnd() < P.mirror - form * 0.05) hit(R.MIRROR_DAMAGE); else hurt(); }
      else for (const a of R.planCombo(form, last, rnd)) {
        const A = R.attackById(a.id); last.push(a.id); const skill = (a.feint ? P.read * (1 - P.fooled) : P.read) - form * 0.015;
        if (rnd() < skill) { if (A.move === "strike") hit(R.STRIKE_DAMAGE); else if (rnd() < 0.5) hit(A.move === "parry" ? R.PARRY_DAMAGE : R.COUNTER_DAMAGE); }
        else if (A.alt && rnd() < 0.3) storm = Math.min(R.STORM_FULL, storm + 1); else if (A.freeze) { if (rnd() > P.runes) hurt(); } else hurt(A.heavy ? 2 : 1);
        if (hearts <= 0 || hp <= R.floorOf(form)) break;
      }
      if (hearts <= 0) return { won: false, round, hp, form }; change(); if (hearts <= 0) return { won: false, round, hp, form };
    }
    if (hp <= 0) { const f = tier(); if (f && R.FINISH_TIERS.includes(f)) return { won: true, round, hp, form }; if (!f) hurt(); hp = Math.round(R.BOSS_HP * R.FINISH_HEAL); if (hearts <= 0) return { won: false, round, hp, form }; }
  }
  return { won: false, round: R.ROUND_LIMIT, hp, form };
}
const N = Number(process.argv[2] ?? 20000);
for (const P of PLAYERS) { const L = Array.from({ length: N }, () => play(P)), w = L.filter((x) => x.won), av = (f: (x: (typeof L)[0]) => number, M = L) => (M.reduce((s, x) => s + f(x), 0) / (M.length || 1)).toFixed(1); console.log(P.name.padEnd(8), `wins ${((w.length / N) * 100).toFixed(2)}%`, `rounds ${av((x) => x.round)}`, `winning in ${av((x) => x.round, w)}`, `left ${av((x) => (Math.max(0, x.hp) / R.BOSS_HP) * 100)}%`, "ends in form", [0, 1, 2, 3].map((f) => Math.round((L.filter((x) => x.form === f).length / N) * 100) + "%").join(" ")); }
