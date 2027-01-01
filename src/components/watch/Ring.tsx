"use client";
import "../ranked/corrida/corrida.css";
import { useEffect, useRef, type RefObject } from "react";
import type { Act, Arena } from "../ranked/corrida/scene";
import type { FruitId } from "../ranked/roulette/data";
import type { Hall } from "../ranked/roulette/hall";
import { awake, sound } from "../ranked/corrida/audio";

/** What the viewer tells the stage to play. */
export interface Ring { hit: (i: 0 | 1, tier: string, word: string, amount?: number) => void; blow: (i: 0 | 1) => void; fruit: (i: 0 | 1, id: string | null, awake: boolean) => void; special: (i: 0 | 1, id: string) => void; rise: (i: 0 | 1) => void; end: (win: 0 | 1 | null) => void }
const sfx = (n: string, d = 0, v = 1, r = 1) => { if (awake()) sound(n, d, v, r); };
/** What a special leaves on a captain. The real fight knows when each of them ends; from the stands they all pass after a moment. */
const LASTS = ["frozen", "strung", "burn", "shield", "dark", "fog", "shade", "charm", "venom", "regen", "bounce", "soul", "ward", "rage", "nap", "gas", "tough", "thorn", "leech", "pin", "soap"] as const;
const POWER: Record<string, number> = { common: 0.15, uncommon: 0.3, rare: 0.55, epic: 0.8, luffillion: 1 };

/** The stage two captains are watched on: the Corrida's own arena, or the wheel room for a Devil Fruit Roulette. */
export default function RingStage({ wheel, act, p1, p2, inset, ring }: { wheel: boolean; act: Act; p1: { id: string; name: string }; p2: { id: string; name: string }; /** Pixels at the bottom that the panel covers. */ inset: number; ring: RefObject<Ring | null> }) {
  const wrap = useRef<HTMLDivElement>(null), scene = useRef<{ inset: number; size: () => void } | null>(null), start = useRef({ act, inset });
  useEffect(() => {
    let gone = false, off = () => undefined as void; const el = wrap.current!, bg = document.createElement("canvas"), fg = document.createElement("canvas"); el.replaceChildren(bg, fg);
    const run = (s: { frame: (dt: number, now: number) => void; size: () => void; stop: () => void }) => { let raf = 0, last = performance.now(); const loop = (n: number) => { raf = requestAnimationFrame(loop); if (document.hidden) { last = n; return; } const dt = Math.min(0.1, Math.max(0, (n - last) / 1000)); last = n; s.frame(dt, n / 1000); }; raf = requestAnimationFrame(loop); const fit = new ResizeObserver(() => s.size()); fit.observe(el); off = () => { cancelAnimationFrame(raf); fit.disconnect(); s.stop(); ring.current = null; scene.current = null; }; };
    if (wheel) void Promise.all([import("../ranked/roulette/hall"), import("../ranked/roulette/data")]).then(async ([{ Hall }, D]) => {
      if (gone) return; const h: Hall = new Hall(el, bg, fg); if (!h.sky) el.classList.add("no-gl"); h.inset = start.current.inset; h.size(); scene.current = h; run(h); const [a, b] = await Promise.all([h.player(p1.id, p1.name, "you"), h.player(p2.id, p2.name, "foe")]); if (gone) return; h.you = a; h.foe = b; const side = (i: 0 | 1) => (i ? "foe" : "you") as "you" | "foe", known = (id: string): id is FruitId => id in D.FRUITS; let busy = false; const queue: (() => void)[] = [], soon = (f: () => void) => { if (busy) queue.push(f); else f(); };
      ring.current = {
        hit: (i, tier, word, amount) => soon(() => { const d = h.hit(side(i), POWER[tier] ?? 0.2), [x, y] = h.heart(side(i ? 0 : 1)); h.later(d, () => { if (amount) h.pop(x, y - 24, String(Math.round(amount)), "#ffffff", 15 + Math.min(14, amount / 6)); if (word) h.pop(x, y - 52, word, "#ffe27a", 13, 1.5); sfx("bang", 0, 0.5, 1.3); }); }),
        blow: (i) => soon(() => { const [x, y] = h.heart(side(i)); h.boom(x, y, 2); h.knock(side(i), 1.4); sfx("bang"); }), rise: (i) => soon(() => { h.revive(side(i)); sfx("rise"); }),
        fruit: (i, id, wide) => soon(() => { const p = h.P(side(i)); if (p.fruit === id && p.awake === wide) return; const was = p.fruit; if (id && known(id)) { void h.prep(id); if (was !== id) { h.eat(side(i), id, id); sfx("heart"); } if (wide && !p.awake) h.later(1, () => { if (p.fruit) h.wake(side(i)); }); if (!wide) p.awake = false; } else { p.fruit = null; p.awake = false; } }),
        special: (i, id) => soon(() => { if (!known(id)) return; busy = true; void Promise.resolve(h.prep(id)).catch(() => undefined).then(() => { if (gone) return; const { end } = h.unleash(id, side(i), h.P(side(i)).awake, 3); sfx("sting"); sfx("bang", 1.3, 1, 0.7); h.later(end + 1.8, () => { for (const p of [h.you, h.foe]) if (p) for (const k of LASTS) if (typeof p[k] === "number") (p as unknown as Record<string, number>)[k] = 0; }); h.later(end + 0.2, () => { busy = false; for (const f of queue.splice(0, 6)) f(); queue.length = 0; }); }); }),
        end: (win) => { busy = false; queue.length = 0; sfx("bell"); if (win !== null) { h.ko(side(win ? 0 : 1)); sfx("win", 0.6); } },
      };
    }).catch(() => el.classList.add("no-gl"));
    else void import("../ranked/corrida/scene").then(async ({ Arena }) => {
      if (gone) return; const s: Arena = new Arena(el, bg, fg); if (!s.stage) el.classList.add("no-gl"); s.inset = start.current.inset; s.plain = true; s.statues = true; s.setAct(start.current.act); s.slowAt = 0.04; s.size(); scene.current = s; s.onBang = () => sfx("bang", 0, 0.35, 0.9 + Math.random() * 0.2); run(s); await s.fighters([{ ...p1, color: "#4ab8ff" }, { ...p2, color: "#ff5a5a" }], sfx); if (gone) return;
      ring.current = { hit: (i, tier, word) => s.strike(i, tier, word, sfx), blow: (i) => s.blow(i, sfx), fruit: () => undefined, special: () => undefined, rise: () => s.cheer(1), end: (win) => s.ending(win, sfx) };
    }).catch(() => el.classList.add("no-gl"));
    return () => { gone = true; off(); ring.current = null; };
  }, [wheel, p1.id, p1.name, p2.id, p2.name, ring]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { start.current.inset = inset; const s = scene.current; if (s && Math.abs(s.inset - inset) > 5) { s.inset = inset; s.size(); } }, [inset]);
  return <div className={`wt-stage ${wheel ? "is-wheel" : ""}`} aria-hidden="true"><div ref={wrap} className="cd-world" /></div>;
}
