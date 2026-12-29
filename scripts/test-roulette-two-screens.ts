/** Plays whole Roulette matches on two screens with a slow line between them, and checks both saw the same fight. `npx tsx scripts/test-roulette-two-screens.ts` */
import assert from "node:assert/strict";
import * as D from "../src/components/ranked/roulette/data";
import { Duel, type Options } from "../src/components/ranked/roulette/duel";
import { Link } from "../src/components/ranked/link";
type Any = any; // eslint-disable-line @typescript-eslint/no-explicit-any
const stub = (own: Any = {}): Any => new Proxy(own, { get: (t, k) => (k in t ? t[k] : () => undefined), set: (t, k, v) => { t[k] = v; return true; } });
const pause = () => new Promise((r) => setImmediate(r)), G = 40; let stones = 0, specials = 0, draws = 0;
void (async () => {
  for (let g = 0; g < G; g++) {
    let now = 0; const logs: string[][] = [[], []], out: Any[] = [null, null], ends: Any[] = [];
    const wire = [[], []] as { at: number; d: Any }[][], met = [new Set<string>(), new Set<string>()];
    const links = [0, 1].map((i) => { const L = new Link(`game${g}`, "x") as Any; L.role = i ? "p2" : "p1"; L.last = 0; L.send = (d: Any) => { L.last = Math.max(L.last, now + 0.05 + Math.random() * 0.35); wire[1 - i].push({ at: L.last, d }); };
      L.pull = () => { const box: Any[] = []; while (wire[i].length && wire[i][0].at <= now) { const { d } = wire[i].shift()!; if (d.k === "sync") met[i].add(d.at); else box.push(d); } return box; }; L.box = []; L.take = () => { const b = L.box; L.box = []; return b; }; L.meet = (at: string) => met[i].has(at) && true; L.arrive = (at: string) => L.send({ k: "sync", at }); L.hold = () => undefined; L.report = (r: Any) => { out[i] = r; }; return L; });
    const duels = [0, 1].map((i) => {
      const log = (side: string, id: string, what: string) => logs[i].push(`${(side === "you") === (i === 0) ? "A" : "B"} ${id} ${what}`), body = () => ({ x: 0, lift: 0, big: 1 }), s: Any = stub({ wheel: { a: 0, inner: 0 }, balls: { you: {}, foe: {} }, st: {}, cam: {}, sun: { n: 0 }, star: { hp: 1 }, bomb: {}, motes: stub(), pockets: [], look: "full", heart: () => [0, 0], at: () => [0, 0], P: () => body(), player: async () => body(), supernova: () => 0.1, later: () => undefined,
        // Plenty of sea stone, so that it matters.
        deal: (p: Any[]) => { s.pockets = p.map((x, j) => (j % 3 === 0 ? "stone" : x)); }, unleash: (id: string, side: string) => { log(side, id, "lands"); return { land: 0.8, end: 1.6 }; }, nullify: (side: string, id: string) => { log(side, id, "cancelled"); return { land: 0.62, end: 1.37 }; } });
      return new Duel(s, stub(), { rival: D.RIVALS[0], player: D.PLAYERS[0], fruit: null, link: links[i] } as Options, () => undefined) as Any;
    });
    duels.forEach((d, i) => { void d.run().then(() => { ends[i] = true; }); }); const next = [0, 0], fire = [0, 0];
    for (let n = 0; n < 60000 && !(out[0] && out[1]); n++) {
      now += 0.03; duels.forEach((d, i) => { links[i].box.push(...links[i].pull()); d.tick(0.03); const v = d.v; if (v.stage === "choose") d.choose(Math.random() < 0.3 ? "stay" : "spin"); if (v.stage === "nudge") d.choose([-1, 0, 1][Math.floor(Math.random() * 3)]); if (v.stage === "jackpot") d.choose(v.prizes[0]); if (v.stage === "throw") d.hold(v.hold < 0.4);
        if (d.playing && !d.busy && now > next[i]) { next[i] = now + 0.7 + Math.random() * 1.4; d.strike("you", 27, D.PICK_FILL); } if (v.you.gauge >= 1 && v.you.fruit) { fire[i] ||= now + Math.random(); if (now > fire[i]) { fire[i] = 0; d.fire(); } } }); await pause();
    }
    assert.ok(out[0] && out[1], `game ${g} finished on both screens`);
    // Each captain's own specials came out the same, and in the same order, on both screens (the very last may be cut off by the end).
    for (const who of ["A", "B"]) { const [a, b] = logs.map((L) => L.filter((x) => x.startsWith(who))), n = Math.min(a.length, b.length); assert.ok(Math.abs(a.length - b.length) <= 1, `game ${g} ${who}: ${a.length} v ${b.length}`); assert.deepEqual(a.slice(0, n), b.slice(0, n), `game ${g}`); specials += n; stones += a.filter((x) => x.endsWith("cancelled")).length; }
    if (out[0].draw) { draws++; assert.ok(out[1].draw); } else assert.notEqual(out[0].won, out[1].won, `game ${g}: one winner`); duels.forEach((d) => d.stop());
  }
  console.log(`${G} matches on two screens: ${specials} specials, ${stones} cancelled by sea stone, ${draws} draws. Both screens always agreed.`); process.exit(0);
})();
