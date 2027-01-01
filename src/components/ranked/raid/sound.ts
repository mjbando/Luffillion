/** The raid's score and effects: four looping themes that follow her form, and one sheet of effects. */
export type SoundSource = (name: string) => Promise<ArrayBuffer>;
export interface SoundInfo { music: Record<string, [number, number]>; sfx: Record<string, [number, number]>; /** A second sheet, for raids that have one: where each sound starts, how long it is, and whether it goes round. */ more?: Record<string, number[]> }
/** Small sounds sit under the big ones. */
const LEVEL: Record<string, number> = { tick: 0.22, pick: 0.3, good: 0.42, bad: 0.4, perfect: 0.42, jump: 0.45, dodge: 0.5, low: 0.62, above: 0.5, all: 0.62, eye: 0.5, round: 0.4, warn: 0.7, join: 0.6, cut1: 0.75, cut2: 0.8, guard: 0.7, hurt: 0.85 };
export class RaidSound {
  ctx: AudioContext | null = null; private out!: GainNode; private mus!: GainNode; private fx!: GainNode; private lp!: BiquadFilterNode;
  private buf: Record<string, AudioBuffer> = {}; private cur: { n: string; src: AudioBufferSourceNode; g: GainNode } | null = null; private want = ""; private live = new Map<string, { s: AudioBufferSourceNode; g: GainNode }>(); private beds = new Map<string, { n: string; s: AudioBufferSourceNode; g: GainNode }>(); private wish = new Map<string, [string, number, number]>();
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
    const first = Promise.all([one("sfx"), one(this.tracks[0])]).catch(() => undefined).then(() => { this.ready = true; if (this.info.more) void one("more").then(() => { for (const [k, w] of this.wish) this.bed(k, ...w); }).catch(() => undefined); }); this.all = first.then(() => Promise.all(this.tracks.slice(1).map(one))).catch(() => undefined);
    // A slow line never holds up a battle: whatever isn't here in time joins in when it lands.
    await Promise.race([first, new Promise((ok) => window.setTimeout(ok, 1500))]);
  }
  /** Fetches one more theme, for when the scene changes under it. */
  async need(n: string) { if (this.ctx && !this.buf[n]) { this.buf[n] = await this.ctx.decodeAudioData(await this.get(n)); if (n === this.want) this.music(n, 0.6); } }
  mute(m: boolean) { this.muted = m; if (this.ctx) this.out.gain.setTargetAtTime(m ? 0 : 0.95, this.ctx.currentTime, 0.03); }
  play(n: string, vol = 1, rate = 1, delay = 0, pan = 0) {
    const c = this.ctx, two = this.info.more?.[n], at = two ?? this.info.sfx[n], b = two ? this.buf.more : this.buf.sfx; if (!at || !c || !b) return; const s = c.createBufferSource(), g = c.createGain(); s.buffer = b; s.playbackRate.value = rate; g.gain.value = vol * (this.level[n] ?? 1); if (pan && c.createStereoPanner) { const p = c.createStereoPanner(); p.pan.value = Math.max(-1, Math.min(1, pan)); s.connect(g).connect(p).connect(this.fx); } else s.connect(g).connect(this.fx); s.start(c.currentTime + delay, at[0] + 0.0, at[1] + 0.05); const e = { s, g }; this.live.set(n, e); s.onended = () => { if (this.live.get(n) === e) this.live.delete(n); };
  }
  /** Ends a sound early, over `fade` seconds. */
  cut(n: string, fade = 0) { const e = this.live.get(n), c = this.ctx; if (!e || !c) return; try { if (fade) { e.g.gain.setTargetAtTime(0, c.currentTime, fade / 3); e.s.stop(c.currentTime + fade * 1.5); } else e.s.stop(); } catch { /* already over */ } }
  /** A sound that goes round under everything, one for each `slot`: weather, a charge being held. An empty name lets it die away. */
  bed(slot: string, n: string, vol = 0.3, fade = 0.6) {
    this.wish.set(slot, [n, vol, fade]); const c = this.ctx; if (!c) return; const o = this.beds.get(slot); if (o && o.n === n) { o.g.gain.setTargetAtTime(vol, c.currentTime, fade / 3); return; }
    if (o) { o.g.gain.setTargetAtTime(0, c.currentTime, fade / 3); o.s.stop(c.currentTime + fade * 2 + 0.1); this.beds.delete(slot); } const at = this.info.more?.[n], b = this.buf.more; if (!n || !at || !b) return;
    const s = c.createBufferSource(), g = c.createGain(); s.buffer = b; s.loop = true; s.loopStart = at[0]; s.loopEnd = at[0] + at[1]; g.gain.value = 0; g.gain.setTargetAtTime(vol, c.currentTime, fade / 3); s.connect(g).connect(this.fx); s.start(c.currentTime, at[0] + Math.random() * at[1]); this.beds.set(slot, { n, s, g });
  }
  music(n: string, fade = 0.5) {
    this.want = n; const c = this.ctx; if (!c) return; if (this.cur && (this.cur.n !== n || !n)) { const o = this.cur; o.g.gain.setTargetAtTime(0, c.currentTime, fade / 3); o.src.stop(c.currentTime + fade * 2 + 0.1); this.cur = null; }
    const b = this.buf[n]; if (!n || !b || this.cur) return; const [L, bpm] = this.info.music[n], s = c.createBufferSource(), g = c.createGain(), t = c.currentTime + 0.05; s.buffer = b; s.loop = true; s.loopStart = 0.5; s.loopEnd = 0.5 + L; g.gain.value = 0; g.gain.setTargetAtTime(1, t, fade / 4); s.connect(g).connect(this.mus); s.start(t, 0.5); this.cur = { n, src: s, g }; this.onStart(bpm, 0.05 + (c.outputLatency || 0.02));
  }
  /** Pulls the score down so a moment can speak; `muffle` closes it off as if under water. */
  duck(level: number, d: number, muffle = false) { const c = this.ctx; if (!c) return; const t = c.currentTime, g = this.mus.gain; g.cancelScheduledValues(t); g.setTargetAtTime(0.62 * level, t, 0.06); g.setTargetAtTime(0.62, t + d, 0.25); if (muffle) { this.lp.frequency.cancelScheduledValues(t); this.lp.frequency.setTargetAtTime(420, t, 0.08); this.lp.frequency.setTargetAtTime(18000, t + d, 0.3); } }
  stop() { void this.ctx?.close(); this.ctx = null; }
}
