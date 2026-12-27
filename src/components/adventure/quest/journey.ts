import { ADVENTURE_LEVELS } from "@/data/adventure/levels";
import { answerAdventure, suggestAdventure, type AdventureFact } from "@/data/adventure/questions";
import { acceptGuess, parseEntries, suggestGuess } from "@/lib/daily";
import { RANKED_QUESTIONS } from "@/lib/ranked-questions";
import type { RaidSound } from "@/components/ranked/raid/sound";
import { HEARTS, LEVELS, NEED, REALMS, SKIP_SECONDS, WRONG_SECONDS, secondsFor, stopOf, stormFor, type Level } from "./data";
import { LISTS, LORE } from "./lore";
import type { Voyage } from "./voyage";

export interface View { near?: string; scene: "watch" | "ask" | "won" | "lost"; level: Level; hearts: number; right: number; /** Goes up with every new question. */ asked: number; question: string; note: string; bad: number; /** How many times the clock was cut. */ cut: number; left: number; time: number; banner: { big: string; small: string; tone: string } | null }
/** When each question was last asked. This is what keeps a replay from ever being the same seven. */
export interface Ledger { seen: Record<string, number>; turn: number }
interface Ask { id: string; prompt: string; check: (s: string) => { rare: boolean } | null; near: (s: string) => string | null; one: () => string }
class Over extends Error {}
const any = <T,>(L: readonly T[]) => L[Math.floor(Math.random() * L.length)];
interface Pool { easy: Ask[]; medium: Ask[]; lists: Ask[] }
/** Every arc asks only about itself: its facts from easiest to hardest, its medium ones for the boss, and its "Name a…" questions. */
const facts: Pool[] = LORE.map((block, i) => { const one = (line: string): Ask => { const [prompt, answers] = line.split("::"), f: AdventureFact = { id: `voyage-${i}-${prompt}`, arc: ADVENTURE_LEVELS[0].arc, prompt, answers, depth: 1 }; return { id: `f${i}-${prompt.slice(0, 60)}`, prompt, check: (s) => (answerAdventure(f, s) ? { rare: false } : null), near: (s) => suggestAdventure(f, s), one: () => answers.split("|")[0] }; }, [easy, medium] = block.split("\n--\n").map((b) => b.split("\n").filter(Boolean).map(one)); return { easy, medium, lists: [] }; });
let ready = false;
/** Puts the questions together ahead of time. */
export const warmQuestions = () => void pools();
function pools(): Pool[] {
  if (ready) return facts; ready = true;
  const by = new Map(RANKED_QUESTIONS.map((q) => [q.id, q]));
  LISTS.forEach((ids, i) => { facts[i].lists = ids.split(" ").flatMap((id) => { const q = by.get(id); return q ? [{ id: `q-${q.id}`, prompt: q.prompt, check: (s: string) => { const e = acceptGuess(q, s); return e ? { rare: ["rare", "epic", "luffillion"].includes(e.tier) } : null; }, near: (s: string) => suggestGuess(q, s), one: () => parseEntries(q)[0].name }] : []; }); });
  return facts;
}
/** A slice of a sorted list that slides from its easy end to its hard end as `at` goes from 0 to 1. */
const slice = <T,>(L: readonly T[], size: number, at: number) => { const from = Math.round(Math.max(0, L.length - size) * at); return L.slice(from, from + size); };

export class Quest {
  v: View; level: Level; clock = 0; dead = false; q: Ask | null = null; private waits: { t: number; go: () => void; no: (e: Error) => void }[] = []; private n = 0; private open = false; private right: { rare: boolean } | null = null; private mine = new Set<string>();
  constructor(public s: Voyage, public a: RaidSound, public no: number, public voyage: number, public ledger: Ledger, private change: () => void) { this.level = LEVELS[no - 1]; this.v = { scene: "watch", level: this.level, hearts: HEARTS, right: 0, asked: 0, question: "", note: "", bad: 0, cut: 0, left: 1, time: 0, banner: null }; }
  private set(p: Partial<View>) { Object.assign(this.v, p); this.change(); }
  private wait(d: number) { return new Promise<void>((go, no) => { if (this.dead) no(new Over()); else this.waits.push({ t: this.clock + d, go, no }); }); }
  tick(dt: number) { this.clock += Math.min(dt, 0.1); const L = this.waits.filter((w) => w.t <= this.clock); if (!L.length) return; this.waits = this.waits.filter((w) => w.t > this.clock); for (const w of L) w.go(); }
  stop() { this.dead = true; for (const w of this.waits) w.no(new Over()); this.waits = []; }
  private banner(big: string, small: string, tone: string, d: number) { const b = { big, small, tone }; this.set({ banner: b }); void this.wait(d).then(() => { if (this.v.banner === b) this.set({ banner: null }); }, () => undefined); }
  /** Something you have never been asked, or failing that, whatever you were asked longest ago. */
  private draw(): Ask {
    // Levels one to five of an arc climb through its easy questions; the boss asks its medium ones.
    const { level: l, ledger: L } = this, P = pools()[l.realm], step = (this.no - 1) % 6, at = step / 4, list = this.n++ % 3 === 2, pick = l.boss ? (list ? slice(P.lists, 5, 1) : P.medium) : list ? slice(P.lists, 5, at) : slice(P.easy, 20, at);
    let pool = pick.filter((q) => !this.mine.has(q.id)); if (!pool.length) pool = (l.boss ? P.medium : P.easy).filter((q) => !this.mine.has(q.id));
    const fresh = pool.filter((q) => !L.seen[q.id]), old = [...pool].sort((a, b) => L.seen[a.id] - L.seen[b.id]), q = fresh.length ? any(fresh) : any(old.slice(0, Math.max(1, Math.floor(old.length / 4))));
    this.mine.add(q.id); L.seen[q.id] = ++L.turn; return q;
  }

  async run() {
    const { v, s, a, no, level: l } = this, stop = stopOf(no), R = REALMS[l.realm], each = secondsFor(this.voyage), whole = stormFor(this.voyage); let clock = 0; try {
      a.music("", 0.4); await s.show(l); if (this.dead) return; a.play("whoosh", 0.7); a.music(l.boss ? "m6" : l.storm ? "m5" : R.song, 0.6); const first = no === stop.from; this.banner(first ? stop.name.toUpperCase() : l.storm ? "STORM LEVEL" : l.foe[1].toUpperCase(), first ? l.foe[1] : l.storm ? "7 answers before the clock runs out!" : l.boss ? `Boss of ${R.name}` : stop.name, l.boss ? "#ff7a6a" : l.storm ? "#c8a8ff" : "#ffe08a", 1.7); await this.wait(0.9); a.play(l.boss ? "bossin" : "hit1", 0.8); await this.wait(l.boss ? 1.3 : 0.6);
      while (v.right < NEED && v.hearts > 0) {
        const q = (this.q = this.draw()), t0 = this.clock, room = l.storm ? whole - clock : each; let low = 6, end = t0 + room; this.lost = 0; this.right = null; this.skipped = false; this.open = true; this.missed = ""; this.v.asked++; this.set({ scene: "ask", question: q.prompt, note: "", near: "" });
        while (!this.right && !this.skipped && this.clock < end) { await this.wait(0.04); end = t0 + room - this.lost; v.left = Math.max(0, (end - this.clock) / (l.storm ? whole : each)); const n = Math.ceil(end - this.clock); if (n <= 5 && n < low) { low = n; a.play("count", 0.6); } this.change(); }
        this.open = false; const calm = l.storm && this.skipped && whole - clock - (this.clock - t0) - this.lost > SKIP_SECONDS; clock += this.clock - t0 + this.lost + (calm ? SKIP_SECONDS : 0); if (calm) v.left = Math.max(0, (whole - clock) / whole); v.time += this.clock - t0; const hit = this.right as { rare: boolean } | null;
        if (hit) { const n = hit.rare && v.right + 1 < NEED ? 2 : 1; if (hit.rare) { s.cheer(n > 1 ? "RARE! DOUBLE HIT" : "RARE!", "#ffe04a"); a.play("crit", 0.9); } else a.play("good", 0.9, 1 + v.right * 0.05); for (let i = 0; i < n; i++) { const end1 = v.right + 1 >= NEED; await this.wait(i ? 0.2 : 0.1); a.play("whoosh", 0.7); await this.wait(s.hit(v.right, end1)); a.play(end1 ? "hitbig" : ["hit1", "hit2"][v.right % 2], 0.95); v.right++; this.change(); } if (v.right >= NEED) { a.play(l.boss ? "bossko" : "kobig", 0.9); await this.wait(l.boss ? 1.8 : 1.2); } else await this.wait(l.storm ? 0.2 : 0.5); }
        else if (calm) { this.banner("SKIPPED!", `${q.prompt.startsWith("Name") ? "One answer" : "It was"}: ${q.one()}`, "#c8a8ff", 1.6); this.set({ scene: "watch" }); a.play("whoosh", 0.6); await this.wait(1.3); }
        else { this.set({ scene: "watch" }); this.banner(this.skipped ? "SKIPPED!" : "TIME'S UP!", `${q.prompt.startsWith("Name") ? "One answer" : "It was"}: ${q.one()}`, "#ff9a8a", 2); a.play("tell", 0.8); s.lunge(); await this.wait(0.5); a.play("hurt", 0.9); v.hearts = l.storm ? 0 : v.hearts - 1; this.change(); try { navigator.vibrate?.(80); } catch { /* not here */ } await this.wait(1.6); }
      }
      const won = v.hearts > 0; if (won && l.storm) v.hearts = v.left > 0.5 ? 3 : v.left > 0.2 ? 2 : 1; a.music("", 0.4); a.play(won ? "win" : "lose", 1); s.finish(won); this.set({ scene: "watch", question: "", note: "" }); await this.wait(0.9); this.set({ scene: won ? "won" : "lost" }); if (won) for (let i = 0; i < v.hearts; i++) { await this.wait(0.35); a.play("star", 0.9, 1 + i * 0.12); } await this.wait(1.8); a.music("m1", 1);
    } catch (e) { if (!(e instanceof Over)) throw e; }
  }
  /** Type anything and send it. A wrong answer takes three seconds off the clock; a near miss only offers the right spelling. */
  private missed = ""; private lost = 0;
  /** What a hint would say now. */
  hint(): string | null { return this.open && this.q ? this.q.one() : null; }
  private skipped = false;
  /** What giving up on this question would end: the last heart, or the last of the storm's clock. */
  lastChance(room = this.level.storm ? stormFor(this.voyage) * this.v.left : 0) { return this.level.storm ? room <= SKIP_SECONDS : this.v.hearts <= 1; }
  /** Gives up on the question for a heart, or for some of the storm's clock, instead of sitting out the time. */
  skip(): boolean { if (!this.open || !this.q || this.right) return false; this.open = false; this.skipped = true; Object.assign(this.v, { note: "", near: "" }); this.change(); return true; }
  answer(typed: string): boolean { const v = this.v, t = typed.trim(), text = v.near && (!t || t.toLowerCase() === this.missed) ? v.near : t; if (!this.open || !this.q || !text) return false; v.near = ""; const r = this.q.check(text); if (r) { this.open = false; this.right = r; v.note = ""; return true; } v.bad++; this.missed = t.toLowerCase(); v.near = this.q.near(text) ?? ""; if (!v.near) { this.lost += WRONG_SECONDS; v.cut++; } v.note = v.near ? `${v.near}? Press Enter` : `Not it. -${WRONG_SECONDS} seconds!`; this.a.play("bad", 0.9); this.change(); return true; }
}
