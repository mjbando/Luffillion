import { AWAY_MS } from "@/lib/arena-link";

/** One move sent to the other captain. `k` says what kind it is. */
export interface Move { k: string; [x: string]: unknown }
export type Outcome = import("@/lib/ranked-vote").ArenaReport;
interface Reply { role: "p1" | "p2"; moves: { n: number; d: Move }[]; away: number; live: boolean }

const CSS = `.al{position:fixed;left:50%;top:max(84px,14vh);translate:-50% 0;z-index:380;max-width:min(92vw,520px);padding:10px 18px;background:#04061f;color:#ffe9a8;font:400 21px/1.15 "VT323",monospace;text-align:center;box-shadow:0 0 0 3px #ffd84a,0 0 0 6px #04061f;pointer-events:none}.al[data-bad]{color:#ffd0c8;box-shadow:0 0 0 3px #ff6a5a,0 0 0 6px #04061f}`;
const digest = (s: string) => { let h = 2166136261; for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619); return h >>> 0; };
const rest = (ms: number) => new Promise<void>((r) => window.setTimeout(r, ms));

/**
 * The line between two captains in the same battle. Both screens play the whole fight; this carries what each
 * captain does, deals both the same cards from the same seed, and lets one wait for the other between rounds.
 */
export class Link {
  role: "p1" | "p2" = "p1"; live = true; away = 0; dead = false;
  /** Set when the battle can't go on: the other captain left, or it was already open somewhere else. */
  over = ""; private n = 1; private from = 0; private out: { n: number; d: Move }[] = []; private box: Move[] = []; private met = new Set<string>(); private told: Outcome | null = null; private reported = false; private ticked = performance.now(); private note: HTMLElement | null = null; private waitedFrom = 0; private wake: (() => void) | null = null; private fails = 0; private lastOk = performance.now(); private screen = Math.random().toString(36).slice(2) + Date.now().toString(36);
  constructor(public id: string, public foe: string) {}
  /** The first captain settles anything the two screens could see differently. */
  get host() { return this.role === "p1"; }
  /** The same dice on both screens, one set for each named moment. */
  rng(key: string) { let a = digest(`${this.id}/${key}`); return () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
  private async ask(extra: Record<string, unknown>): Promise<Reply> {
    const r = await fetch("/api/ranked/arena", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ match: this.id, screen: this.screen, from: this.from, on: performance.now() - this.ticked < 4000, ...extra }) });
    if (r.status === 410) { this.over = "This battle is open in another tab, or the page was reloaded."; this.live = false; throw new Error(this.over); }
    if (!r.ok) throw new Error(String(r.status)); const d = (await r.json()) as Reply; this.role = d.role; this.away = d.away; this.live = d.live; this.lastOk = performance.now(); this.fails = 0;
    for (const m of d.moves) if (m.n === this.from + 1) { this.from = m.n; if (m.d.k === "sync") this.met.add(String(m.d.at)); else if (m.d.k !== "eye") this.box.push(m.d); } return d;
  }
  /** Takes the seat, then keeps talking until the battle is put away. */
  async open() { for (;;) { this.ticked = performance.now(); try { await this.ask({ join: true, send: [{ n: 1, d: { k: "sync", at: "in" } }] }); break; } catch (e) { if (this.over || this.dead) throw e; await rest(700); } } void this.listen(); void this.speak(); }
  /** Tells the other captain this screen has everything, then waits until theirs does too. A captain who leaves instead stops being waited for. */
  async loaded() { this.arrive("loaded"); while (!this.meet("loaded") && !this.box.length && this.live && !this.dead && !this.over) { this.ticked = performance.now(); await rest(30); } }
  /** Keeps the seat while the battle is still loading, however long that takes on a slow phone. */
  loading() { const id = window.setInterval(() => { this.ticked = performance.now(); }, 500); return () => window.clearInterval(id); }
  private async listen() { while (!this.dead) { try { const d = await this.ask({ wait: 900, claim: this.away > AWAY_MS }); if (!d.moves.length && !d.live) await rest(700); else if (d.moves.length) await rest(30); } catch { this.fails++; if (this.over) return; await rest(Math.min(2500, 300 * this.fails)); } } }
  private async speak() { while (!this.dead) { const tell = this.told && !this.reported && this.live; if (!this.out.length && !tell) { await new Promise<void>((ok) => { this.wake = ok; window.setTimeout(ok, 500); }); this.wake = null; continue; } const L = this.out.slice(0, 40); try { await this.ask({ send: L, ...(tell ? { report: this.told } : {}) }); this.out = this.out.filter((m) => m.n > (L.at(-1)?.n ?? 0)); if (tell) this.reported = true; } catch { if (this.over) return; await rest(400); } } }
  send(m: Move) { if (this.dead) return; this.out.push({ n: ++this.n, d: m }); this.wake?.(); }
  private eyed = 0; private eyeWas = "";
  /** What people watching should see: the score and the question, about once a second and only when something moved. One screen speaks for both, and the fight itself never reads it. */
  eye(make: () => Record<string, unknown>) { if (!this.host || this.dead) return; const now = performance.now(); if (now - this.eyed < 1000) return; this.eyed = now; const e = make(), s = JSON.stringify(e); if (s === this.eyeWas) return; this.eyeWas = s; this.send({ ...e, k: "eye" }); }
  /** Everything the other captain has done since the last call. The fight calls this every frame, which also shows it is running. */
  take() { this.ticked = performance.now(); if (!this.box.length) return []; const L = this.box; this.box = []; return L; }
  /** Says this captain has reached a point. `meet` is true once both have. */
  arrive(at: string) { this.send({ k: "sync", at }); }
  meet(at: string) { return this.met.has(at); }
  report(r: Outcome) { this.told ??= r; this.wake?.(); }
  /** Called while the fight is held up, or with false when it moves again. */
  hold(on: boolean) {
    const now = performance.now(); if (!on) { this.waitedFrom = 0; if (this.note) { this.note.remove(); this.note = null; } return; } this.waitedFrom ||= now; if (now - this.waitedFrom < 1200) return;
    const lost = now - this.lastOk > 5000, left = Math.max(0, Math.ceil((AWAY_MS - this.away) / 1000)), text = lost ? "Your connection dropped. Trying to get back…" : this.away > 5000 ? `${this.foe} lost connection. ${left > 0 ? `${left}s to come back.` : "You win!"}` : `Waiting for ${this.foe}…`;
    if (!document.getElementById("al-css")) { const s = document.createElement("style"); s.id = "al-css"; s.textContent = CSS; document.head.append(s); }
    if (!this.note) { this.note = document.createElement("p"); this.note.className = "al"; this.note.setAttribute("role", "status"); document.body.append(this.note); } if (this.note.textContent !== text) this.note.textContent = text; this.note.toggleAttribute("data-bad", lost || this.away > 5000);
  }
  /** Lets the server know what went wrong on this screen, a few times at most. */
  private notes = 0;
  tellServer(what: string) { if (this.dead || this.notes++ > 3) return; void this.ask({ note: what.slice(0, 220) }).catch(() => undefined); }
  close() { this.dead = true; this.hold(false); this.wake?.(); }
}
