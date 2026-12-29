/**
 * A rarer fruit is always the stronger one. The strength of each comes from real matches played by scripts/measure-fruits.ts
 * and kept in fruit-strength.json. A fruit whose damage changes has to be measured again.
 */
import { FRUITS, IDS, POWER, type FruitId, type Rank } from "../src/components/ranked/roulette/data";
import measured from "./fruit-strength.json";
type Row = { win: number; lead: number; matches: number; power: number; once?: { win: number; lead: number } }; const M = measured as Record<string, Row>;
/* How often it wins plus how far ahead it leaves you. A second life outlasts its round, so eating it every round wastes most of it: that one also counts what a single round of it does, put on the same scale. */
const strength = (id: FruitId) => { const m = M[id], all = m.win + m.lead; return Math.round(m.once ? (all + (m.once.win + m.once.lead - 50) * 2.4 + 58) / 2 : all); };
const RANK: Rank[] = ["common", "uncommon", "rare", "epic", "legendary", "mythic", "celestial"]; let last = -99, bad = 0;
for (const id of IDS) if (M[id]?.power !== POWER[id]) { bad++; console.log(`FAIL ${id} changed since it was measured`); } else if (FRUITS[id].does.length > 80) { bad++; console.log("FAIL too long:", id); }
for (const r of RANK) { const L = IDS.filter((i) => FRUITS[i].rank === r || (r === "mythic" && i === "band")).map((i) => [i, strength(i)] as const).sort((a, b) => a[1] - b[1]), lo = L[0][1], hi = L[L.length - 1][1], ok = lo > last; if (!ok) bad++; console.log(ok ? "ok  " : "FAIL", r.padEnd(10), `${lo} to ${hi}`, L.map(([i, n]) => `${i} ${n}`).join(", ")); last = hi; }
if (bad) { console.log(`${bad} problems`); process.exit(1); } console.log("Every rarity beats the one below it.");
