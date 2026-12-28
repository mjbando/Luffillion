import type { CrewReply, CrewSeat } from "@/lib/raid-crew";

/** What a fight needs from the captains beside you. */
export interface CrewLine_ { /** Null when they are gone. */ d: Record<string, unknown> | null; seat: number }
const rest = (ms: number) => new Promise<void>((r) => window.setTimeout(r, ms));
const digest = (s: string) => { let h = 2166136261; for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619); return h >>> 0; };
class Stop extends Error {}
type Ask = (body: Record<string, unknown>) => Promise<{ status: number; data: CrewReply & { error?: string } }>;
const http: Ask = async (body) => { const r = await fetch("/api/raid/crew", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body), keepalive: body.action === "leave" }); return { status: r.status, data: await r.json().catch(() => ({})) }; };

/** The line to your crew: the lobby first, then everyone's part in each step of the fight, in the one order all screens share. */
export class CrewLink {
  id = ""; me = 0; status: "open" | "going" = "open"; seats: CrewSeat[] = []; /** Set when you can't go on with them. */ over = ""; /** The others' taps this instant. */ now: Record<number, number> = {};
  private endsAt = 0; private from = 0; private out: { k: number; d: Record<string, unknown> }[] = []; private want: Record<string, unknown> = {}; private got = new Map<number, Map<number, Record<string, unknown>>>(); private left = new Set<number>(); private dead = false; private kick: (() => void) | null = null; private okAt = 0; private taps = -1; private screen = Math.random().toString(36).slice(2, 14) + Date.now().toString(36);
  constructor(private fight: number, private build: string, private ask: Ask = http) {}
  private take(r: CrewReply) {
    this.id = r.crew; this.me = r.me; this.status = r.status; this.seats = r.seats; this.endsAt = performance.now() + r.left; this.now = r.now; this.okAt = performance.now();
    for (const l of r.log) if (l.n === this.from + 1) { this.from = l.n; if (l.k === null) this.left.add(l.seat); else { let m = this.got.get(l.k); if (!m) this.got.set(l.k, (m = new Map())); m.set(l.seat, l.d); } }
  }
  async join() { const { status, data } = await this.ask({ action: "join", screen: this.screen, fight: this.fight, build: this.build }); if (status !== 200) throw new Error(data.error ?? "The lobby couldn't open. Try again."); this.take(data); void this.listen(); void this.speak(); window.addEventListener("pagehide", this.bye); }
  private bye = () => { void this.leave(); };
  private get face() { return `${this.status}${this.seats.map((s) => `${s.seat}${s.name}${s.ready ? 1 : 0}${s.gone ? 1 : 0}`).join()}`; }
  private async poll(extra: Record<string, unknown>) {
    const { status, data } = await this.ask({ action: "poll", crew: this.id, screen: this.screen, from: this.from, seen: this.face, ...extra }); if (this.dead) throw new Stop();
    if (status === 410 || status === 404 || status === 401) { this.over = data.error ?? "You lost touch with your crew."; throw new Stop(); } if (status !== 200) throw new Error(String(status)); this.take(data);
  }
  private async listen() { let bad = 0; while (!this.dead && !this.over) try { await this.poll({ wait: 900 }); bad = 0; await rest(20); } catch (e) { if (e instanceof Stop) return; if (performance.now() - this.okAt > 25_000) { this.over = "Your connection dropped, and the raid went on without you."; return; } await rest(Math.min(2000, 250 * ++bad)); } }
  private async speak() {
    while (!this.dead && !this.over) {
      const L = this.out.slice(0, 20), w = this.want, t = this.taps; if (!L.length && !Object.keys(w).length && t < 0) { await new Promise<void>((ok) => { this.kick = ok; window.setTimeout(ok, 1000); }); this.kick = null; continue; }
      this.want = {}; this.taps = -1; try { await this.poll({ ...w, ...(L.length ? { send: L } : {}), ...(t >= 0 ? { now: t } : {}) }); this.out = this.out.filter((m) => !L.includes(m)); if (t >= 0) await rest(250); } catch (e) { if (e instanceof Stop) return; this.want = { ...w, ...this.want }; await rest(350); }
    }
  }
  private tell(w: Record<string, unknown>) { this.want = { ...this.want, ...w }; this.kick?.(); }
  /** Milliseconds until the lobby closes. */
  get closesIn() { return Math.max(0, this.endsAt - performance.now()); }
  ready(on: boolean) { const s = this.seats.find((x) => x.seat === this.me); if (s) s.ready = on; this.tell({ ready: on }); }
  more() { this.endsAt = performance.now() + 60_000; this.tell({ more: true }); }
  /** The same dice on every screen. */
  rng() { let a = digest(this.id); return () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
  /** Your part of step `k`. Only the first one counts. */
  put(k: number, d: Record<string, unknown>) { this.out.push({ k, d }); this.kick?.(); }
  has(k: number, seat: number) { return !!this.got.get(k)?.has(seat); }
  /** Everyone's part of step `k`, once it is complete. Someone who left without one is null. */
  all(k: number, seats: number[]): CrewLine_[] | null { const m = this.got.get(k), L: CrewLine_[] = []; for (const seat of seats) { const d = m?.get(seat); if (d) L.push({ seat, d }); else if (this.left.has(seat)) L.push({ seat, d: null }); else return null; } return L; }
  tap(n: number) { if (n === this.taps) return; this.taps = n; this.kick?.(); }
  /** Seconds without a word from the server. */
  get silence() { return (performance.now() - this.okAt) / 1000; }
  async leave() { if (this.dead) return; this.dead = true; window.removeEventListener("pagehide", this.bye); this.kick?.(); if (this.id && !this.over) await this.ask({ action: "leave", crew: this.id, screen: this.screen }).catch(() => undefined); }
}
