/** Plays the Imu raid thousands of times with made-up crews of one to four, to set his health. `npx tsx scripts/simulate-imu-crew.ts [games]`. */
import * as R from "../src/components/ranked/raid/rules";
interface P { p: number[]; speed: number; read: number; fooled: number; same: number; tap: number }
const KIND: Record<string, P> = {
  casual: { p: [0.42, 0.24, 0.12, 0.02, 0, 0.2], speed: 0.25, read: 0.6, fooled: 0.5, same: 0.3, tap: 5 },
  regular: { p: [0.28, 0.28, 0.26, 0.08, 0, 0.1], speed: 0.35, read: 0.78, fooled: 0.35, same: 0.24, tap: 5.8 },
  strong: { p: [0.12, 0.24, 0.38, 0.2, 0.001, 0.06], speed: 0.45, read: 0.88, fooled: 0.22, same: 0.18, tap: 6.4 },
  expert: { p: [0.05, 0.15, 0.42, 0.345, 0.005, 0.03], speed: 0.5, read: 0.94, fooled: 0.12, same: 0.12, tap: 7 },
};
const TIERS = Object.keys(R.TIER_DAMAGE) as R.Tier[], rnd = Math.random;
interface F { k: P; hearts: number; thrall: boolean; will: number; returns: number; streak: number }
function play(crew: P[], HP: number) {
  const L: F[] = crew.map((k) => ({ k, hearts: R.HEARTS, thrall: false, will: 0, returns: 0, streak: 0 })); let hp = HP, form: R.Form = 0, ward = false, healed = false; const last: string[] = [];
  const up = () => L.filter((f) => !f.thrall), floor = () => (form < 3 ? Math.ceil(HP * R.FORM_AT[form + 1]) : 0), hit = (d: number) => { hp = Math.max(floor(), hp - d); };
  const hurt = (f: F, n = 1) => { f.streak = 0; f.hearts -= n; }, fall = () => { for (const f of L) if (!f.thrall && f.hearts <= 0) { f.thrall = true; f.will = 0; f.streak = 0; } return !up().length; };
  const after = () => { if (hp <= 0) return true; if (fall()) return true; if (form < 3 && hp <= floor()) { form = (form + 1) as R.Form; const U = up(); if (U.reduce((n, f) => n + f.k.tap * (0.85 + 0.3 * rnd()), 0) > U.length * 5.6) hp = Math.max(1, hp - Math.round(HP * 0.03)); else for (const f of U) hurt(f); if (fall()) return true; } return false; };
  for (let r = 1; r <= R.ROUND_LIMIT; r++) {
    const special = r % R.SPECIAL_EVERY === 0, wait = L.filter((f) => f.thrall && f.will >= R.WILL_NEEDED && f.returns < R.MAX_RETURNS), back = special && wait.length > 0 && rnd() < R.LIBERATE_CHANCE, heal = special && !healed && rnd() < R.HEAL_CHANCE;
    const U = up(), A = L.map((f) => { let x = rnd(); for (let i = 0; i < 5; i++) { if (x < f.k.p[i]) return i; x -= f.k.p[i]; } return -1; }); const pop = L.map((f, i) => A[i] >= 0 && L.some((g, j) => j !== i && A[j] === A[i] && !g.thrall && rnd() < f.k.same));
    const unison = U.length > 1 && U.every((f) => A[L.indexOf(f)] >= 0) && !U.some((f) => pop[L.indexOf(f)]); let lent = false;
    for (const f of U) { const i = L.indexOf(f), t = A[i]; if (t < 0) { hurt(f); continue; } let d = R.answerDamage(TIERS[t], f.k.speed, f.streak, pop[i], unison); f.streak++; if (special) { if (back && !lent) { lent = true; const g = wait[0]; g.thrall = false; g.hearts = R.RETURN_HEARTS; g.will = 0; g.returns++; d *= 0.6; } else if (heal && !healed && U.some((x) => x.hearts < R.HEARTS)) { healed = true; for (const x of U) x.hearts = Math.min(R.HEARTS, x.hearts + 1); d *= 0.6; } else d *= R.SPECIAL_POWER; } hit(d); if (hp <= 0) return { won: true, r, hp: 0 }; }
    for (const [i, f] of L.entries()) if (f.thrall && A[i] >= 0 && f.returns < R.MAX_RETURNS) f.will = Math.min(R.WILL_NEEDED, f.will + R.TIER_WILL[TIERS[A[i]]]);
    if (after()) return { won: hp <= 0, r, hp };
    if (R.imuMoves(r)) {
      const plan = R.planCombo(form, last, rnd); for (const p of plan) { const a = R.attackById(p.id); last.push(p.id); for (const f of up()) { const s = (p.feint ? f.k.read * (1 - f.k.fooled) : f.k.read) - form * 0.015; if (rnd() < s) { if (a.move === "strike") hit(R.STRIKE_DAMAGE); else if (rnd() < 0.5) hit(R.COUNTER_DAMAGE); } else if (ward) ward = false; else hurt(f, a.heavy ? 2 : 1); } if (hp <= floor()) break; if (fall()) return { won: false, r, hp }; }
      const thr = L.some((f) => f.thrall); if (thr && hp > floor()) { const U2 = up(), f = U2[Math.floor(rnd() * U2.length)]; if (f && rnd() > f.k.read) hurt(f); }
      if (after()) return { won: hp <= 0, r, hp };
    }
  }
  return { won: false, r: R.ROUND_LIMIT, hp };
}
const N = Number(process.argv[2] ?? 6000), HPS = process.argv[3] ? process.argv[3].split(",").map(Number) : null;
const crews: [string, string[]][] = [["1 expert", ["expert"]], ["1 strong", ["strong"]], ["2 experts", ["expert", "expert"]], ["2 strong", ["strong", "strong"]], ["2 regular", ["regular", "regular"]], ["3 experts", Array(3).fill("expert")], ["3 strong", Array(3).fill("strong")], ["3 regular", Array(3).fill("regular")], ["4 experts", Array(4).fill("expert")], ["4 strong", Array(4).fill("strong")], ["4 mixed", ["expert", "strong", "regular", "casual"]], ["4 regular", Array(4).fill("regular")]];
for (const [n, c] of crews) { const HP = HPS?.[c.length - 1] ?? R.CREW_HP[c.length], G = Array.from({ length: N }, () => play(c.map((k) => KIND[k]), HP)), w = G.filter((g) => g.won); console.log(n.padEnd(10), String(HP).padEnd(6), `wins ${((w.length / N) * 100).toFixed(1)}%`.padEnd(12), `left ${((G.reduce((s, g) => s + g.hp, 0) / N / HP) * 100).toFixed(0)}%`, `rounds ${(G.reduce((s, g) => s + g.r, 0) / N).toFixed(1)}`, w.length ? `winning in ${(w.reduce((s, g) => s + g.r, 0) / w.length).toFixed(1)}` : ""); }
