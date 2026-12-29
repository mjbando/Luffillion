/**
 * How strong every Devil Fruit really is: whole matches in the real fight, on two screens. One captain has the fruit every
 * round, the other plays an ordinary starting wheel, and both answer, tap, cut and wipe at a person's speed.
 * `npx tsx scripts/measure-fruits.ts 200 [fruit,fruit] [part/parts] [once]` prints how often each one wins and by how much.
 * With `once` the fruit is only there for one of the first three rounds.
 */
import * as D from "../src/components/ranked/roulette/data";
import { Duel, type Options } from "../src/components/ranked/roulette/duel";
import { Link } from "../src/components/ranked/link";
import { loanBag } from "../src/lib/fruit-tree";
type Any = any;  
const stub = (own: Any = {}): Any => new Proxy(own, { get: (t, k) => (k in t ? t[k] : () => undefined), set: (t, k, v) => { t[k] = v; return true; } });
const pause = () => new Promise((r) => setImmediate(r)), any = <T,>(L: readonly T[]) => L[Math.floor(Math.random() * L.length)], span = (a: number, b: number) => a + Math.random() * (b - a), silent = stub(), [G = "200", only = "", part = "0/1", mode = ""] = process.argv.slice(2), [mine, parts] = part.split("/").map(Number);
/** A person's typed answer: mostly easy ones, now and then a rare one. */
const word = () => { const r = Math.random(); return r < 0.58 ? "common" : r < 0.83 ? "uncommon" : r < 0.95 ? "rare" : "epic"; };
/** One match. Returns 1 for a win, 0 for a loss, a half for a draw, and the health left between them. */
async function match(id: D.FruitId | null, g: string): Promise<[number, number]> {
  let now = 0; const out: Any[] = [null, null], wire = [[], []] as { at: number; d: Any }[][], met = [new Set<string>(), new Set<string>()], bag = loanBag(), once = mode === "once" ? 1 + Math.floor(Math.random() * 3) : 0, own = loanBag(), hold: D.FruitId[] = !id ? own : once ? [...own, id] : [id];
  const links = [0, 1].map((i) => { const L = new Link(g, "x") as Any; L.role = i ? "p2" : "p1"; L.send = (d: Any) => wire[1 - i].push({ at: now + 0.1, d }); L.box = []; L.take = () => { const b = L.box; L.box = []; return b; }; L.meet = (at: string) => met[i].has(at); L.arrive = (at: string) => L.send({ k: "sync", at }); L.hold = () => undefined; L.report = (r: Any) => { out[i] = r; }; return L; });
  const duels = [0, 1].map((i) => { const P = { you: { x: 0, lift: 0, big: 1 }, foe: { x: 0, lift: 0, big: 1 } } as Any, s: Any = stub({ wheel: { a: 0, inner: 0 }, balls: { you: {}, foe: {} }, st: {}, cam: {}, sun: { n: 0 }, star: { hp: 1 }, bomb: {}, motes: silent, pockets: [], look: "full", heart: () => [0, 0], at: () => [0, 0], P: (q: string) => P[q], player: async () => P.you, supernova: () => 0.1, hit: () => 0.25, deal: (p: Any[]) => { s.pockets = [...p]; s.star.hp = 1; s.sun.n = 0; }, bear: () => undefined, unleash: (f: string) => (f === "fury" ? { land: 3.6, end: 4.2 } : { land: 0.8, end: 1.4 }), nullify: () => ({ land: 0.6, end: 1.3 }) });
    const d = new Duel(s, silent, { rival: D.RIVALS[0], player: D.PLAYERS[0], fruit: null, link: links[i], owned: !i && id ? D.WON : [], foeOwned: i && id ? D.WON : [] } as Options, () => undefined) as Any;
    d.pack = async () => { d.bags = i ? { you: bag, foe: hold } : { you: hold, foe: bag }; }; if (!i && id) { d.deal = () => (!once || d.v.round === once ? Array(12).fill(id) : D.dealWheel(own)); } return d; });
  duels.forEach((d) => { void d.run(); }); const next = [0, 0], fire = [0, 0], tap = [0, 0], wipe = [0, 0], up = [0, 0], star = [false, false];
  for (let n = 0; n < 40000 && !(out[0] && out[1]); n++) {
    const fight = duels[0].playing || duels[1].playing, dt = fight ? 0.05 : 0.1; now += dt;
    for (const i of [0, 1]) { const d = duels[i], v = d.v, y = v.you, f = v.foe; while (wire[i].length && wire[i][0].at <= now) { const m = wire[i].shift()!.d; if (m.k === "sync") met[i].add(m.at); else links[i].box.push(m); } d.tick(dt);
      if (v.star && !star[i]) d.s.star.hp = 1; star[i] = !!v.star; if (v.stage === "choose") d.choose("spin"); else if (v.stage === "nudge") { const w = v.near.map((p: Any) => (p === "stone" ? -1 : p === "jackpot" ? 9 : D.RANKS[D.FRUITS[p as D.FruitId].rank].n)), top = Math.max(...w); d.choose(any([0, 1, 2].filter((k) => w[k] === top)) - 1); } else if (v.stage === "jackpot") d.choose(v.prizes[0]); else if (v.stage === "throw") d.hold(v.hold < 0.2);
      if (v.mash) { if (now > tap[i]) { tap[i] = now + 0.12; d.mash(); } } if (!d.playing || d.busy) { if (!d.playing) { next[i] = now + span(1, 2.2); fire[i] = 0; } continue; }
      // Ice: a moment to see it, then tap, tap, tap. Strings: they stop answering and cut. Goo: they wipe it off first.
      if (y.frozen > 0) { up[i] ||= now + 0.5; if (now > up[i] && now > tap[i]) { tap[i] = now + 0.2; d.tap(); } next[i] = Math.max(next[i], now + 0.5); continue; } up[i] = 0;
      if (y.strung > 0) { if (now > tap[i]) { tap[i] = now + 0.42; d.cut(); } if (Math.random() > 0.35) next[i] = Math.max(next[i], now + 0.3); }
      if (y.goo > 0) { wipe[i] ||= now + 2.6; if (now > wipe[i]) { wipe[i] = 0; d.wiped(); } next[i] = Math.max(next[i], now + 0.4); } else wipe[i] = 0;
      if (now > next[i]) { const slow = (y.flip > 0 ? 1.6 : 1) * (y.dark > 0 ? 1.4 : 1) * (y.crack > 0 ? 1.3 : 1); if (v.style === "name") { const t = word(); next[i] = now + span(2.1, 4.3) * slow; d.strike("you", D.HIT[t], D.FILL[t]); } else if (Math.random() < 0.87) { next[i] = now + span(1.4, 2.5) * slow; d.strike("you", 27, D.PICK_FILL); } else { next[i] = now + 1.1 + span(1.2, 2.2) * slow; y.combo = 0; if (y.venom) y.cure = 3; } }
      // Specials go off as soon as they are ready, except the ones anybody would save for when they are hurt.
      if (y.gauge >= 1 && y.fruit) { const lost = D.HEALTH - y.hp, k = d.stake, wait = v.left > 5 && ((y.fruit === "room" && f.hp - y.hp < 150) || (["phoenix", "qilin", "bloom"].includes(y.fruit) && lost < 120 * k) || (["time", "paw"].includes(y.fruit) && Math.max(0, ...d.past.you.map((x: number[]) => x[1])) - y.hp < 90 * k)); if (wait) fire[i] = 0; else { fire[i] ||= now + span(0.3, 1.1); if (now > fire[i]) { fire[i] = 0; d.fire(); } } } } await pause();
  }
  const a = duels[0].v.you.hp, b = duels[1].v.you.hp; duels.forEach((d) => d.stop()); return [out[0]?.draw ? 0.5 : out[0]?.won ? 1 : 0, (out[0]?.won ? a : out[0]?.draw ? 0 : -b) / D.HEALTH];
}
void (async () => {
  const L = (only ? only.split(",").map((x) => (x === "none" ? null : (x as D.FruitId))) : [null, ...D.IDS]).filter((_, i) => i % parts === mine);
  for (const id of L) { let w = 0, m = 0; for (let g = 0; g < +G; g++) { const [a, b] = await match(id, `${id}-${g}-${Math.random()}`); w += a; m += b; } console.log(JSON.stringify({ id: id ?? "ordinary wheel", rank: id ? D.FRUITS[id].rank : "", win: Math.round((w / +G) * 1000) / 10, lead: Math.round((m / +G) * 1000) / 10, n: +G })); } process.exit(0);
})();
