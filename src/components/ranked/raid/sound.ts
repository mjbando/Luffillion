/** The raid's score and effects: four looping themes that follow his form, and one sheet of effects. */
export type SoundSource = (name: string) => Promise<ArrayBuffer>;
export interface SoundInfo { music: Record<string, [number, number]>; sfx: Record<string, [number, number]> }
/** Small sounds sit under the big ones. */
const LEVEL: Record<string, number> = { tick: 0.22, pick: 0.3, good: 0.42, bad: 0.4, perfect: 0.42, jump: 0.45, dodge: 0.5, low: 0.62, above: 0.5, all: 0.62, eye: 0.5, round: 0.4, warn: 0.7, join: 0.6, cut1: 0.75, cut2: 0.8, guard: 0.7, hurt: 0.85 };
export class RaidSound {
  ctx: AudioContext | null = null; private out!: GainNode; private mus!: GainNode; private fx!: GainNode; private lp!: BiquadFilterNode;
  private buf: Record<string, AudioBuffer> = {}; private cur: { n: string; src: AudioBufferSourceNode; g: GainNode } | null = null; private want = ""; private live = new Map<string, AudioBufferSourceNode>();
  /** Settles once every theme and effect is here. */
  all: Promise<unknown> = Promise.resolve(); muted = false; ready = false; onStart: (bpm: number, inSeconds: number) => void = () => undefined;
  constructor(private get: SoundSource, private info: SoundInfo, private level: Record<string, number> = LEVEL, private tracks: string[] = ["m1", "m2", "m3", "m4"]) {}
  /** Must be called from a tap, so phones let the sound start. */
  async start() {
    if (this.ctx) { void this.ctx.resume(); return; }
    const C = window.AudioContext ?? (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext; if (!C) return;
    const c = (this.ctx = new C({ latencyHint: "interactive" })); void c.resume();
    this.out = c.createGain(); const cmp = c.createDynamicsCompressor(); cmp.threshold.value = -10; cmp.ratio.value = 5; cmp.attack.value = 0.003; cmp.release.value = 0.2; this.out.connect(cmp).connect(c.destination); this.out.gain.value = this.muted ? 0 : 0.95;
    this.mus = c.createGain(); this.lp = c.createBiquadFilter(); this.lp.type = "lowpass"; this.lp.frequency.value = 18000; this.mus.connect(this.lp).connect(this.out); this.mus.gain.value = 0.62; this.fx = c.createGain(); this.fx.gain.value = 0.72; this.fx.connect(this.out);
    const one = async (n: string) => { this.buf[n] = await c.decodeAudioData(await this.get(n)); if (n === this.want) this.music(n, 0.6); };
    const first = Promise.all([one("sfx"), one("m1")]).catch(() => undefined).then(() => { this.ready = true; }); this.all = first.then(() => Promise.all(this.tracks.filter((n) => n !== "m1").map(one))).catch(() => undefined);
    // A slow line never holds up a battle: whatever isn't here in time joins in when it lands.
    await Promise.race([first, new Promise((ok) => window.setTimeout(ok, 1500))]);
  }
  mute(m: boolean) { this.muted = m; if (this.ctx) this.out.gain.setTargetAtTime(m ? 0 : 0.95, this.ctx.currentTime, 0.03); }
  private asked = new Set<string>();
  /** Some effects have a file of their own. It is fetched when it is about to be needed. */
  async need(n: string) { const c = this.ctx; if (!c || this.info.sfx[n] || this.asked.has(n)) return; this.asked.add(n); try { this.buf[n] = await c.decodeAudioData(await this.get(n)); } catch { this.asked.delete(n); } }
  /** A sound that will not play never stops the fight. */
  play(n: string, vol = 1, rate = 1, delay = 0) { try { this.hit(n, vol, rate, delay); } catch { /* this phone would not play it */ } }
  private hit(n: string, vol: number, rate: number, delay: number) {
    const own = this.buf[n], at = this.info.sfx[n] ?? (own ? [0, own.duration] : null), c = this.ctx, b = this.info.sfx[n] ? this.buf.sfx : own; if (!at || !c || !b) return; const s = c.createBufferSource(), g = c.createGain(); s.buffer = b; s.playbackRate.value = rate; g.gain.value = vol * (this.level[n] ?? 1); s.connect(g).connect(this.fx); s.start(c.currentTime + delay, at[0] + 0.0, at[1] + 0.05); this.live.set(n, s); s.onended = () => { if (this.live.get(n) === s) this.live.delete(n); };
  }
  cut(n: string) { try { this.live.get(n)?.stop(); } catch { /* already over */ } }
  music(n: string, fade = 0.5) { try { this.tune(n, fade); } catch { this.cur = null; } }
  private tune(n: string, fade: number) {
    this.want = n; const c = this.ctx; if (!c) return; if (this.cur && (this.cur.n !== n || !n)) { const o = this.cur; o.g.gain.setTargetAtTime(0, c.currentTime, fade / 3); o.src.stop(c.currentTime + fade * 2 + 0.1); this.cur = null; }
    const b = this.buf[n]; if (!n || !b || this.cur) return; const [L, bpm] = this.info.music[n], s = c.createBufferSource(), g = c.createGain(), t = c.currentTime + 0.05; s.buffer = b; s.loop = true; s.loopStart = 0.5; s.loopEnd = 0.5 + L; g.gain.value = 0; g.gain.setTargetAtTime(1, t, fade / 4); s.connect(g).connect(this.mus); s.start(t, 0.5); this.cur = { n, src: s, g }; this.onStart(bpm, 0.05 + (c.outputLatency || 0.02));
  }
  /** Pulls the score down so a moment can speak; `muffle` closes it off as if under water. */
  duck(level: number, d: number, muffle = false) { const c = this.ctx; if (!c) return; const t = c.currentTime, g = this.mus.gain; g.cancelScheduledValues(t); g.setTargetAtTime(0.62 * level, t, 0.06); g.setTargetAtTime(0.62, t + d, 0.25); if (muffle) { this.lp.frequency.cancelScheduledValues(t); this.lp.frequency.setTargetAtTime(420, t, 0.08); this.lp.frequency.setTargetAtTime(18000, t + d, 0.3); } }
  stop() { void this.ctx?.close(); this.ctx = null; }
}
