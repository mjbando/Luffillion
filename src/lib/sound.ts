"use client";

import type { Tier } from "@/data/tiers";

const MUTE_KEY = "luffillion:muted";

let audioCtx: AudioContext | null = null;
let masterOut: GainNode | null = null;
let masterAnalyser: AnalyserNode | null = null;
let noiseBuffer: AudioBuffer | null = null;
let mutedState = false;
let muteLoaded = false;
let unlockBound = false;

function bindGestureUnlock() {
  if (unlockBound || typeof window === "undefined") return;
  unlockBound = true;
  const wake = () => {
    if (audioCtx && audioCtx.state === "suspended") {
      void audioCtx.resume().catch(() => undefined);
    }
  };
  window.addEventListener("pointerdown", wake, { passive: true });
  window.addEventListener("keydown", wake, { passive: true });
  window.addEventListener("touchstart", wake, { passive: true });
}

function loadMute(): boolean {
  if (muteLoaded) return mutedState;
  muteLoaded = true;
  if (typeof window !== "undefined") {
    try {
      mutedState = localStorage.getItem(MUTE_KEY) === "1";
    } catch {
      mutedState = false;
    }
  }
  return mutedState;
}

export function isMuted(): boolean {
  return loadMute();
}

export function setMuted(muted: boolean): void {
  mutedState = muted;
  muteLoaded = true;
  if (typeof window !== "undefined") {
    try {
      localStorage.setItem(MUTE_KEY, muted ? "1" : "0");
    } catch {
      // ignore storage errors
    }
  }
  if (masterOut && audioCtx) {
    masterOut.gain.setTargetAtTime(muted ? 0 : 0.48, audioCtx.currentTime, 0.015);
  }
}

function getAudio(): { ctx: AudioContext; out: GainNode } | null {
  if (typeof window === "undefined" || loadMute()) return null;
  bindGestureUnlock();
  if (!audioCtx) {
    const Ctor =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!Ctor) return null;
    try {
      audioCtx = new Ctor();
      const compressor = audioCtx.createDynamicsCompressor();
      compressor.threshold.value = -14;
      compressor.knee.value = 18;
      compressor.ratio.value = 6;
      compressor.attack.value = 0.005;
      compressor.release.value = 0.15;

      masterAnalyser = audioCtx.createAnalyser();
      masterAnalyser.fftSize = 128;
      masterAnalyser.smoothingTimeConstant = 0.72;

      masterOut = audioCtx.createGain();
      masterOut.gain.value = 0.48;
      masterOut.connect(compressor);
      compressor.connect(masterAnalyser);
      masterAnalyser.connect(audioCtx.destination);
    } catch {
      return null;
    }
  }
  if (audioCtx.state === "suspended") {
    void audioCtx.resume().catch(() => undefined);
  }
  if (!masterOut) return null;
  return { ctx: audioCtx, out: masterOut };
}

/** Exposes the post-compressor master AnalyserNode for real-time SFX spectrum visualizers. */
export function getSoundAnalyser(): AnalyserNode | null {
  getAudio();
  return masterAnalyser;
}

function getNoiseBuffer(ctx: AudioContext): AudioBuffer {
  if (noiseBuffer && noiseBuffer.sampleRate === ctx.sampleRate) return noiseBuffer;
  const length = ctx.sampleRate * 1.5;
  const buf = ctx.createBuffer(1, length, ctx.sampleRate);
  const data = buf.getChannelData(0);
  for (let i = 0; i < length; i++) {
    data[i] = Math.random() * 2 - 1;
  }
  noiseBuffer = buf;
  return buf;
}

interface ToneOpts {
  freq: number;
  start?: number;
  dur: number;
  type?: OscillatorType;
  vol?: number;
  slideTo?: number;
  detune?: number;
  attack?: number;
  filterHz?: number;
}

function playTone(ctx: AudioContext, out: AudioNode, t0: number, opts: ToneOpts) {
  const start = t0 + (opts.start ?? 0);
  const attack = opts.attack ?? 0.008;
  const vol = opts.vol ?? 0.2;

  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = opts.type ?? "triangle";
  osc.frequency.setValueAtTime(opts.freq, start);
  if (opts.slideTo) {
    osc.frequency.exponentialRampToValueAtTime(Math.max(20, opts.slideTo), start + opts.dur);
  }
  if (opts.detune) osc.detune.setValueAtTime(opts.detune, start);

  gain.gain.setValueAtTime(0.0001, start);
  gain.gain.linearRampToValueAtTime(vol, start + Math.min(attack, opts.dur * 0.4));
  gain.gain.exponentialRampToValueAtTime(0.0001, start + opts.dur);

  if (opts.filterHz) {
    const filter = ctx.createBiquadFilter();
    filter.type = "lowpass";
    filter.frequency.setValueAtTime(opts.filterHz, start);
    osc.connect(filter);
    filter.connect(gain);
  } else {
    osc.connect(gain);
  }
  gain.connect(out);

  osc.start(start);
  osc.stop(start + opts.dur + 0.02);
}

function playNoise(
  ctx: AudioContext,
  out: AudioNode,
  t0: number,
  startOffset: number,
  dur: number,
  vol: number,
  filterType: BiquadFilterType,
  freqStart: number,
  freqEnd?: number,
) {
  const start = t0 + startOffset;
  const src = ctx.createBufferSource();
  src.buffer = getNoiseBuffer(ctx);

  const filter = ctx.createBiquadFilter();
  filter.type = filterType;
  filter.frequency.setValueAtTime(freqStart, start);
  if (freqEnd) {
    filter.frequency.exponentialRampToValueAtTime(Math.max(40, freqEnd), start + dur);
  }

  const gain = ctx.createGain();
  gain.gain.setValueAtTime(0.0001, start);
  gain.gain.linearRampToValueAtTime(vol, start + Math.min(0.02, dur * 0.3));
  gain.gain.exponentialRampToValueAtTime(0.0001, start + dur);

  src.connect(filter);
  filter.connect(gain);
  gain.connect(out);

  src.start(start);
  src.stop(start + dur + 0.02);
}

// =========================================================================
// UI Button & Game Event Sounds
// =========================================================================

/** Crisp retro pixel click for any standard button press */
export function playClick(): void {
  const a = getAudio();
  if (!a) return;
  const t = a.ctx.currentTime;
  playTone(a.ctx, a.out, t, { freq: 540, slideTo: 780, dur: 0.045, type: "triangle", vol: 0.16, attack: 0.003 });
  playTone(a.ctx, a.out, t, { freq: 1180, dur: 0.02, type: "square", vol: 0.05, attack: 0.002 });
}

/**
 * An old treasure map unrolling: a smooth papery swish as the sheet slides open, a couple of soft
 * rustles, then a gentle flap as it lays flat. Used when opening the WANTED challenger poster.
 */
export function playMapUnroll(): void {
  const a = getAudio();
  if (!a) return;
  const { ctx, out } = a;
  const t = ctx.currentTime;
  // The sheet sliding open: a warm swish that rises and fades, with a quieter airy layer on top.
  playNoise(ctx, out, t, 0, 0.55, 0.09, "bandpass", 500, 1700);
  playNoise(ctx, out, t, 0.06, 0.42, 0.025, "highpass", 2400, 3800);
  // Just a few soft, low rustles (no sharp crinkling).
  for (const [at, f] of [[0.1, 1300], [0.24, 1100], [0.38, 1500]] as const) {
    playNoise(ctx, out, t, at, 0.05, 0.03, "bandpass", f, f * 0.8);
  }
  // It lays flat: a gentle papery flap with a little body.
  playNoise(ctx, out, t, 0.54, 0.12, 0.12, "lowpass", 1100, 250);
  playTone(ctx, out, t, { freq: 140, slideTo: 75, start: 0.54, dur: 0.1, type: "sine", vol: 0.11, attack: 0.003 });
}

/** Heroic anchor-lift jingle when clicking SET SAIL */
export function playSetSail(): void {
  const a = getAudio();
  if (!a) return;
  const t = a.ctx.currentTime;
  // Bright rising adventure triad: G4 -> C5 -> E5 -> G5 + C6 shimmer
  const notes = [
    { f: 392.0, s: 0.0, d: 0.13 },
    { f: 523.25, s: 0.08, d: 0.13 },
    { f: 659.25, s: 0.16, d: 0.15 },
    { f: 783.99, s: 0.24, d: 0.38 },
  ];
  for (const n of notes) {
    playTone(a.ctx, a.out, t, { freq: n.f, start: n.s, dur: n.d, type: "triangle", vol: 0.22 });
    playTone(a.ctx, a.out, t, { freq: n.f * 0.5, start: n.s, dur: n.d, type: "sawtooth", vol: 0.07, filterHz: 1400 });
  }
  playTone(a.ctx, a.out, t, { freq: 1046.5, start: 0.26, dur: 0.42, type: "sine", vol: 0.14 });
  playNoise(a.ctx, a.out, t, 0.22, 0.25, 0.05, "bandpass", 1600, 3400);
}

/** Forward chime when clicking NEXT or SEE RESULTS */
export function playNext(): void {
  const a = getAudio();
  if (!a) return;
  const t = a.ctx.currentTime;
  playTone(a.ctx, a.out, t, { freq: 587.33, start: 0, dur: 0.07, type: "triangle", vol: 0.18, attack: 0.004 });
  playTone(a.ctx, a.out, t, { freq: 880.0, start: 0.055, dur: 0.12, type: "triangle", vol: 0.2, attack: 0.004 });
}

/** Friendly double-chirp when accepting an auto-correct suggestion */
export function playSuggest(): void {
  const a = getAudio();
  if (!a) return;
  const t = a.ctx.currentTime;
  playTone(a.ctx, a.out, t, { freq: 698.46, start: 0, dur: 0.055, type: "square", vol: 0.09, filterHz: 2400 });
  playTone(a.ctx, a.out, t, { freq: 987.77, start: 0.05, dur: 0.09, type: "triangle", vol: 0.16 });
}

/** Short soft buzz on an incorrect guess */
export function playWrong(): void {
  const a = getAudio();
  if (!a) return;
  const t = a.ctx.currentTime;
  playTone(a.ctx, a.out, t, { freq: 200, slideTo: 135, dur: 0.16, type: "sawtooth", vol: 0.15, filterHz: 680 });
  playTone(a.ctx, a.out, t, { freq: 145, slideTo: 105, dur: 0.16, start: 0.02, type: "square", vol: 0.09, filterHz: 520 });
}

/** Subtle countdown tick during the final 5 seconds */
export function playTick(urgent: boolean): void {
  const a = getAudio();
  if (!a) return;
  const t = a.ctx.currentTime;
  playTone(a.ctx, a.out, t, {
    freq: urgent ? 1080 : 820,
    dur: 0.03,
    type: "triangle",
    vol: urgent ? 0.11 : 0.07,
    attack: 0.002,
  });
}

/** A non-musical, mechanical wind-up for the vault. */
export function playMysteryCharge(): void {
  const a=getAudio();if(!a)return;
  const t=a.ctx.currentTime;
  playNoise(a.ctx,a.out,t,0,2.3,0.08,"bandpass",250,1300);
  playTone(a.ctx,a.out,t,{freq:68,slideTo:108,dur:3.6,type:"sine",vol:0.14,attack:0.4});
  playNoise(a.ctx,a.out,t,2.1,1.9,0.07,"bandpass",850,2700);
}

/** Non-melodic crack and bass impact when the vault bursts. */
export function playMysteryBurst(): void {
  const a=getAudio();if(!a)return;
  const t=a.ctx.currentTime;
  playTone(a.ctx,a.out,t,{freq:85,slideTo:35,dur:0.7,type:"sine",vol:0.3,attack:0.003});
  playNoise(a.ctx,a.out,t,0,0.65,0.13,"bandpass",800,3800);
  playNoise(a.ctx,a.out,t,0.1,0.9,0.055,"highpass",1900,4800);
}

/** A mechanical final clunk, with no correct-answer fanfare. */
export function playMysteryReveal(): void {
  const a=getAudio();if(!a)return;
  const t=a.ctx.currentTime;
  playTone(a.ctx,a.out,t,{freq:96,slideTo:48,dur:0.24,type:"sine",vol:0.17,attack:0.003});
  playNoise(a.ctx,a.out,t,0,0.2,0.065,"bandpass",700,1800);
}

/** A soft metallic ratchet as a Mystery Box reel passes each prize. */
export function playMysterySpinTick(final: boolean): void {
  const a = getAudio();
  if (!a) return;
  const t = a.ctx.currentTime;
  playTone(a.ctx, a.out, t, { freq: final ? 380 : 290, slideTo: final ? 240 : 180, dur: 0.05, type: "triangle", vol: 0.12, attack: 0.002 });
  playNoise(a.ctx, a.out, t, 0, 0.035, 0.045, "bandpass", 1200, 850);
}

/** Descending horn when the 25s timer expires */
export function playTimeout(): void {
  const a = getAudio();
  if (!a) return;
  const t = a.ctx.currentTime;
  const notes = [
    { f: 349.23, s: 0.0, d: 0.16 },
    { f: 311.13, s: 0.15, d: 0.16 },
    { f: 261.63, s: 0.3, d: 0.38 },
  ];
  for (const n of notes) {
    playTone(a.ctx, a.out, t, { freq: n.f, start: n.s, dur: n.d, type: "sawtooth", vol: 0.13, filterHz: 900 });
    playTone(a.ctx, a.out, t, { freq: n.f, start: n.s, dur: n.d, type: "triangle", vol: 0.12 });
  }
}

/** Brief triumphant horn when crossing into a new Saga */
export function playSaga(): void {
  const a = getAudio();
  if (!a) return;
  const t = a.ctx.currentTime;
  playTone(a.ctx, a.out, t, { freq: 587.33, start: 0, dur: 0.12, type: "triangle", vol: 0.16 });
  playTone(a.ctx, a.out, t, { freq: 880.0, start: 0.1, dur: 0.28, type: "triangle", vol: 0.2 });
  playTone(a.ctx, a.out, t, { freq: 440.0, start: 0.1, dur: 0.28, type: "sawtooth", vol: 0.06, filterHz: 1400 });
}

// =========================================================================
// Escalating Rarity Pull Fanfares (Common -> One in a Luffillion)
// =========================================================================

export function playPull(tier: Tier): void {
  const a = getAudio();
  if (!a) return;
  const { ctx } = a;
  let out = a.out;
  const t = ctx.currentTime;

  if (tier === "common") {
    // 10 pts — simple, clean retro two-note chime (C5 -> E5)
    playTone(ctx, out, t, { freq: 523.25, start: 0.0, dur: 0.12, type: "triangle", vol: 0.2 });
    playTone(ctx, out, t, { freq: 659.25, start: 0.09, dur: 0.24, type: "triangle", vol: 0.22 });
    playTone(ctx, out, t, { freq: 659.25, start: 0.09, dur: 0.2, type: "sine", vol: 0.1 });
    return;
  }

  if (tier === "uncommon") {
    // 25 pts — bright upbeat 4-note emerald arpeggio (C5 -> E5 -> G5 -> C6)
    const arp = [523.25, 659.25, 783.99, 1046.5];
    arp.forEach((f, i) => {
      const start = i * 0.065;
      const dur = i === arp.length - 1 ? 0.36 : 0.14;
      playTone(ctx, out, t, { freq: f, start, dur, type: "triangle", vol: 0.22 });
      playTone(ctx, out, t, { freq: f, start, dur: dur * 0.7, type: "square", vol: 0.055, filterHz: 2600 });
    });
    // Light high sparkle
    playTone(ctx, out, t, { freq: 1567.98, start: 0.24, dur: 0.22, type: "sine", vol: 0.09 });
    return;
  }

  if (tier === "rare") {
    // 45 pts — energetic heroic sapphire riff + bass punch + shimmer whoosh
    playTone(ctx, out, t, { freq: 130.81, slideTo: 65.41, dur: 0.22, type: "sine", vol: 0.32, attack: 0.004 });
    playNoise(ctx, out, t, 0.0, 0.26, 0.08, "bandpass", 900, 3800);

    const lead = [
      { f: 523.25, s: 0.02, d: 0.1 },
      { f: 587.33, s: 0.09, d: 0.1 },
      { f: 659.25, s: 0.16, d: 0.11 },
      { f: 783.99, s: 0.24, d: 0.14 },
      { f: 1046.5, s: 0.34, d: 0.52 },
    ];
    for (const n of lead) {
      playTone(ctx, out, t, { freq: n.f, start: n.s, dur: n.d, type: "triangle", vol: 0.24 });
      playTone(ctx, out, t, { freq: n.f, start: n.s, dur: n.d, type: "sawtooth", vol: 0.08, filterHz: 2400, detune: 5 });
    }
    // Harmony chord on the peak
    playTone(ctx, out, t, { freq: 659.25, start: 0.34, dur: 0.5, type: "triangle", vol: 0.14 });
    playTone(ctx, out, t, { freq: 783.99, start: 0.34, dur: 0.5, type: "triangle", vol: 0.14 });
    // Sparkling high bells
    playTone(ctx, out, t, { freq: 1318.51, start: 0.44, dur: 0.25, type: "sine", vol: 0.11 });
    playTone(ctx, out, t, { freq: 1567.98, start: 0.52, dur: 0.32, type: "sine", vol: 0.12 });
    return;
  }

  if (tier === "epic") {
    // 75 pts — grand amethyst power fanfare: impact + sweeping arpeggio + brass chords + crystal bells
    playTone(ctx, out, t, { freq: 140, slideTo: 48, dur: 0.36, type: "sine", vol: 0.4, attack: 0.004 });
    playNoise(ctx, out, t, 0.0, 0.34, 0.12, "bandpass", 600, 5200);

    // Rapid soaring run
    const run = [392.0, 493.88, 587.33, 783.99, 987.77, 1174.66];
    run.forEach((f, i) => {
      playTone(ctx, out, t, { freq: f, start: 0.04 + i * 0.045, dur: 0.16, type: "square", vol: 0.075, filterHz: 3200 });
    });

    // Schedule later brass chords & crystal chimes off Frame 0 while keeping exact AudioContext t0 timing.
    window.setTimeout(() => {
      if (isMuted()) return;
      const chords = [
        { s: 0.28, d: 0.22, freqs: [349.23, 440.0, 523.25, 698.46] },
        { s: 0.48, d: 0.22, freqs: [392.0, 493.88, 587.33, 783.99] },
        { s: 0.68, d: 0.85, freqs: [523.25, 659.25, 783.99, 1046.5] },
      ];
      for (const ch of chords) {
        playTone(ctx, out, t, { freq: ch.freqs[0] * 0.5, start: ch.s, dur: ch.d, type: "triangle", vol: 0.24 });
        for (const f of ch.freqs) {
          playTone(ctx, out, t, { freq: f, start: ch.s, dur: ch.d, type: "sawtooth", vol: 0.09, filterHz: 2600, detune: -6 });
          playTone(ctx, out, t, { freq: f, start: ch.s, dur: ch.d, type: "sawtooth", vol: 0.09, filterHz: 2600, detune: 6 });
          playTone(ctx, out, t, { freq: f, start: ch.s, dur: ch.d, type: "triangle", vol: 0.12 });
        }
      }
      [1318.51, 1567.98, 1975.53, 2093.0].forEach((f, i) => {
        playTone(ctx, out, t, { freq: f, start: 0.78 + i * 0.09, dur: 0.45, type: "sine", vol: 0.12 });
      });
    }, 110);
    return;
  }

  if (tier === "fake-luffillion") {
    // The original fanfare starts clean. Over two seconds, gradually blend in
    // a clipped, slightly warbling version of that same music; no scratch or new tune.
    const input = ctx.createGain();
    const dry = ctx.createGain();
    const wet = ctx.createGain();
    const crusher = ctx.createWaveShaper();
    const filter = ctx.createBiquadFilter();
    const wobble = ctx.createDelay(0.05);
    const lfo = ctx.createOscillator();
    const depth = ctx.createGain();
    const curve = new Float32Array(2048);
    for (let i = 0; i < curve.length; i++) {
      const x = (i / (curve.length - 1)) * 2 - 1;
      curve[i] = Math.tanh(x * 14) * 0.42;
    }
    crusher.curve = curve;
    filter.type = "lowpass";
    dry.gain.setValueAtTime(1, t);
    dry.gain.setValueAtTime(1, t + 0.45);
    dry.gain.linearRampToValueAtTime(0, t + 2.6);
    wet.gain.setValueAtTime(0, t);
    wet.gain.setValueAtTime(0, t + 0.45);
    wet.gain.linearRampToValueAtTime(0.65, t + 2.6);
    wet.gain.setValueAtTime(0.65, t + 3.0);
    wet.gain.linearRampToValueAtTime(0, t + 3.5);
    filter.frequency.setValueAtTime(6500, t + 0.45);
    filter.frequency.exponentialRampToValueAtTime(500, t + 2.8);
    wobble.delayTime.setValueAtTime(0.006, t);
    lfo.frequency.setValueAtTime(4.3, t);
    depth.gain.setValueAtTime(0, t);
    depth.gain.setValueAtTime(0, t + 0.45);
    depth.gain.linearRampToValueAtTime(0.0035, t + 2.6);
    input.connect(dry); dry.connect(a.out);
    input.connect(crusher); crusher.connect(filter); filter.connect(wobble); wobble.connect(wet); wet.connect(a.out);
    lfo.connect(depth); depth.connect(wobble.delayTime);
    lfo.start(t); lfo.stop(t + 4);
    out = input;
    window.setTimeout(() => { input.disconnect(); dry.disconnect(); crusher.disconnect(); filter.disconnect(); wobble.disconnect(); wet.disconnect(); lfo.disconnect(); depth.disconnect(); }, 5000);
  }

  // 100 pts — ONE IN A LUFFILLION! Legendary Pirate King multi-stage mega fanfare!
  // 1. Massive impact boom + golden riser
  playTone(ctx, out, t, { freq: 155, slideTo: 38, dur: 0.55, type: "sine", vol: 0.48, attack: 0.004 });
  playNoise(ctx, out, t, 0.0, 0.45, 0.15, "bandpass", 400, 6500);

  // 2. Two-octave rainbow glissando
  const gliss = [523.25, 587.33, 659.25, 783.99, 880.0, 1046.5, 1174.66, 1318.51, 1567.98, 2093.0];
  gliss.forEach((f, i) => {
    playTone(ctx, out, t, { freq: f, start: 0.03 + i * 0.032, dur: 0.18, type: "triangle", vol: 0.16 });
    playTone(ctx, out, t, { freq: f, start: 0.03 + i * 0.032, dur: 0.12, type: "square", vol: 0.06, filterHz: 4200 });
  });

  // 3 & 4. Schedule anthem + bass off Frame 0 (anchored to exact t) to avoid 85-node Frame-0 spike.
  window.setTimeout(() => {
    if (isMuted()) return;
    const anthem = [
      { f: 392.0, s: 0.34, d: 0.14 },
      { f: 523.25, s: 0.46, d: 0.14 },
      { f: 659.25, s: 0.58, d: 0.16 },
      { f: 783.99, s: 0.72, d: 0.22 },
      { f: 880.0, s: 0.92, d: 0.16 },
      { f: 783.99, s: 1.06, d: 0.16 },
      { f: 1046.5, s: 1.2, d: 1.35 },
    ];
    for (const n of anthem) {
      playTone(ctx, out, t, { freq: n.f, start: n.s, dur: n.d, type: "sawtooth", vol: 0.13, filterHz: 3200, detune: -7 });
      playTone(ctx, out, t, { freq: n.f, start: n.s, dur: n.d, type: "sawtooth", vol: 0.13, filterHz: 3200, detune: 7 });
      playTone(ctx, out, t, { freq: n.f, start: n.s, dur: n.d, type: "triangle", vol: 0.18 });
    }
    playTone(ctx, out, t, { freq: 130.81, start: 0.34, dur: 0.36, type: "sawtooth", vol: 0.2, filterHz: 600 });
    playTone(ctx, out, t, { freq: 174.61, start: 0.72, dur: 0.42, type: "sawtooth", vol: 0.2, filterHz: 600 });
    playTone(ctx, out, t, { freq: 196.0, start: 1.06, dur: 0.18, type: "sawtooth", vol: 0.22, filterHz: 700 });
  }, 150);

  // 5 & 6. Schedule 1.2s+ finale chord & firework sparkles well ahead of playback.
  window.setTimeout(() => {
    if (isMuted()) return;
    playTone(ctx, out, t, { freq: 130.81, slideTo: 65.41, start: 1.2, dur: 1.25, type: "sine", vol: 0.42 });
    playNoise(ctx, out, t, 1.2, 0.85, 0.13, "highpass", 3200, 1200);
    const finaleChord = [261.63, 392.0, 523.25, 659.25, 783.99, 987.77, 1174.66];
    for (const f of finaleChord) {
      playTone(ctx, out, t, { freq: f, start: 1.2, dur: 1.45, type: "sawtooth", vol: 0.065, filterHz: 2800, detune: -8 });
      playTone(ctx, out, t, { freq: f, start: 1.2, dur: 1.45, type: "sawtooth", vol: 0.065, filterHz: 2800, detune: 8 });
      playTone(ctx, out, t, { freq: f, start: 1.2, dur: 1.45, type: "triangle", vol: 0.08 });
    }
    const sparkles = [1567.98, 2093.0, 1975.53, 2349.32, 2637.02, 2093.0, 3135.96];
    sparkles.forEach((f, i) => {
      const st = 1.32 + i * 0.14;
      playTone(ctx, out, t, { freq: f, start: st, dur: 0.42, type: "sine", vol: 0.11 });
      if (i % 2 === 0) {
        playNoise(ctx, out, t, st, 0.09, 0.07, "bandpass", 4500, 1800);
      }
    });
  }, 850);
}

/**
 * Loop soft pixel footsteps while Luffy is travelling. Each rarity gets a
 * shorter step interval so better pulls audibly make him run faster.
 * The returned cleanup stops the loop when the travel animation ends.
 */
export function startRunSound(tier: Tier | null): () => void {
  const a = getAudio();
  if (!a) return () => undefined;

  const { ctx, out } = a;
  const runBus = ctx.createGain();
  runBus.gain.value = 0.68;
  runBus.connect(out);

  const stepSeconds: Record<Tier, number> = {
    common: 0.34,
    uncommon: 0.275,
    rare: 0.215,
    epic: 0.16,
    luffillion: 0.115,
    "fake-luffillion": 0.31,
  };
  const interval = tier ? stepSeconds[tier] : 0.23;
  let nextStep = ctx.currentTime + 0.025;
  let count = 0;
  let stopped = false;

  const timer = window.setInterval(() => {
    if (stopped || ctx.state === "closed") return;
    const now = ctx.currentTime;
    const horizon = now + 0.1;
    if (nextStep < now) nextStep = now + 0.008;

    while (nextStep < horizon) {
      const alternate = count % 2;
      const when = nextStep;
      const thumpFreq = alternate === 0 ? 102 : 88;

      // Cushioned landing plus a light shoe scuff: a low thud and filtered pixel grit.
      playTone(ctx, runBus, when, {
        freq: thumpFreq,
        slideTo: alternate === 0 ? 54 : 48,
        dur: 0.085,
        type: "sine",
        vol: 0.12,
        attack: 0.003,
      });
      playNoise(ctx, runBus, when, 0, 0.052, 0.032, "bandpass", alternate === 0 ? 760 : 620, 360);
      playTone(ctx, runBus, when, {
        freq: alternate === 0 ? 248 : 205,
        dur: 0.03,
        type: "triangle",
        vol: 0.035,
        attack: 0.002,
      });

      count++;
      nextStep += interval;
    }
  }, 24);

  return () => {
    if (stopped) return;
    stopped = true;
    window.clearInterval(timer);
    const now = ctx.currentTime;
    runBus.gain.cancelScheduledValues(now);
    runBus.gain.setTargetAtTime(0, now, 0.018);
    window.setTimeout(() => runBus.disconnect(), 150);
  };
}

/** Short fanfare for an achievement unlocking. */
export function playAchievement(): void {
  const a = getAudio();
  if (!a) return;
  const t = a.ctx.currentTime;
  [523.25, 659.25, 783.99, 1046.5, 1567.98].forEach((f, i) => {
    playTone(a.ctx, a.out, t, { freq: f, start: i * 0.07, dur: i === 4 ? 0.55 : 0.18, type: "triangle", vol: 0.2 });
    playTone(a.ctx, a.out, t, { freq: f * 2, start: i * 0.07, dur: 0.12, type: "sine", vol: 0.07 });
  });
  playNoise(a.ctx, a.out, t, 0.28, 0.5, 0.04, "bandpass", 2400, 5200);
}

// =========================================================================
// Treasure chest sounds
// =========================================================================

/** Rattle + rising note as the chest's glow climbs one rarity step (0 = common … 5 = mythic). */
export function playChestCharge(step: number): void {
  const a = getAudio();
  if (!a) return;
  const t = a.ctx.currentTime;
  const scale = [392.0, 440.0, 523.25, 659.25, 783.99, 987.77];
  const f = scale[Math.max(0, Math.min(scale.length - 1, step))];
  playNoise(a.ctx, a.out, t, 0, 0.09, 0.07 + step * 0.012, "bandpass", 700 + step * 160, 300);
  playTone(a.ctx, a.out, t, { freq: f, start: 0.02, dur: 0.2, type: "triangle", vol: 0.16 + step * 0.01 });
  playTone(a.ctx, a.out, t, { freq: f * 2, start: 0.02, dur: 0.12, type: "sine", vol: 0.05 });
  if (step === 4) {
    // The glow turns gold: a deep thump and a bright royal bell.
    const wet = getVerb(a.ctx, a.out);
    playTone(a.ctx, a.out, t, { freq: 98, slideTo: 49, dur: 0.35, type: "sine", vol: 0.34, attack: 0.002 });
    metal(a.ctx, wet, t, 1174.66, 0.02, 0.9, 0.06, [1, 2.76, 5.4]);
    coins(a.ctx, wet, t, 0.04, 6, 0.3, 0.03, 4);
  }
  if (step >= 5) {
    // The glow tears into the cosmos: a dark boom, a crackle and a reversed shimmer.
    const wet = getVerb(a.ctx, a.out);
    playTone(a.ctx, a.out, t, { freq: 72, slideTo: 30, dur: 0.6, type: "sine", vol: 0.42, attack: 0.002 });
    zap(a.ctx, pan(a.ctx, a.out, -0.6), t, 0.03, 0.08, 1.4);
    zap(a.ctx, pan(a.ctx, a.out, 0.6), t, 0.11, 0.08, 1.1);
    metal(a.ctx, wet, t, 1479.98, 0.02, 1.1, 0.05, [1, 2.4, 3.9]);
  }
}

/** Lid-burst fanfare that grows with the reward rarity (0 = common … 5 = mythic). */
export function playChestBurst(rank: number): void {
  const a = getAudio();
  if (!a) return;
  const { ctx, out } = a;
  const t = ctx.currentTime;
  if (rank === 4) return legendaryBurst(ctx, out, getVerb(ctx, out), t);
  if (rank >= 5) return mythicBurst(ctx, out, getVerb(ctx, out), t);
  // Lid pop for every chest.
  playNoise(ctx, out, t, 0, 0.18, 0.12, "lowpass", 2400, 300);
  playTone(ctx, out, t, { freq: 180, slideTo: 70, dur: 0.18, type: "sine", vol: 0.3 });

  const arp = [523.25, 659.25, 783.99, 1046.5, 1318.51, 1567.98, 2093.0];
  const notes = Math.min(arp.length, 2 + rank);
  for (let i = 0; i < notes; i++) {
    const last = i === notes - 1;
    playTone(ctx, out, t, { freq: arp[i], start: 0.05 + i * 0.07, dur: last ? 0.5 + rank * 0.08 : 0.14, type: "triangle", vol: 0.2 });
    if (rank >= 2) playTone(ctx, out, t, { freq: arp[i] / 2, start: 0.05 + i * 0.07, dur: 0.14, type: "sawtooth", vol: 0.06, filterHz: 1800 });
  }
  if (rank >= 3) {
    // Epic: sweeping whoosh and a held power chord.
    playNoise(ctx, out, t, 0.02, 0.5, 0.1, "bandpass", 500, 6000);
    const hold = 0.05 + notes * 0.07;
    for (const f of [523.25, 659.25, 783.99]) playTone(ctx, out, t, { freq: f, start: hold, dur: 0.7, type: "triangle", vol: 0.1 });
  }
}

/** Heavy chest landing on the deck. */
export function playChestThud(): void {
  const a = getAudio();
  if (!a) return;
  const t = a.ctx.currentTime;
  playTone(a.ctx, a.out, t, { freq: 120, slideTo: 45, dur: 0.22, type: "sine", vol: 0.38, attack: 0.003 });
  playNoise(a.ctx, a.out, t, 0, 0.14, 0.1, "lowpass", 900, 200);
}

/** Wood straining as light leaks from the seams: a heartbeat that quickens with rarity. */
export function playChestCrack(rank: number): void {
  const a = getAudio();
  if (!a) return;
  const { ctx, out } = a;
  const t = ctx.currentTime;
  if (rank === 4) return legendaryCrack(ctx, out, getVerb(ctx, out), t);
  if (rank >= 5) return mythicCrack(ctx, out, getVerb(ctx, out), t);
  const beats = 2 + Math.min(3, Math.floor(rank / 2));
  for (let i = 0; i < beats; i++) {
    const s = i * Math.max(0.16, 0.34 - rank * 0.03);
    playTone(ctx, out, t, { freq: 70, slideTo: 48, start: s, dur: 0.12, type: "sine", vol: 0.32 });
    playNoise(ctx, out, t, s + 0.02, 0.05, 0.05, "highpass", 2600, 0);
  }
  playNoise(ctx, out, t, 0, 0.6 + rank * 0.1, 0.04, "bandpass", 300, 4200);
}

/** The recruit's silhouette floats out of the chest. Legendary and Mythic get a full build-up. */
export function playChestRise(rank: number): void {
  const r = arena();
  if (!r) return;
  const { ctx, out, wet, t } = r;
  if (rank === 4) return legendaryRise(ctx, out, wet, t);
  if (rank >= 5) return mythicRise(ctx, out, wet, t);
  const dur = 0.9 + rank * 0.15;
  playTone(ctx, out, t, { freq: 220, slideTo: 880 + rank * 120, dur, type: "triangle", vol: 0.08 });
  playTone(ctx, out, t, { freq: 330, slideTo: 1320 + rank * 160, dur, type: "sine", vol: 0.05 });
}

/** Final reveal sting: a short chord, a royal fanfare for Legendary, an epic finale for Mythic. */
export function playChestReveal(rank: number): void {
  const r = arena();
  if (!r) return;
  const { ctx, out, wet, t } = r;
  if (rank === 4) return legendaryReveal(ctx, out, wet, t);
  if (rank >= 5) return mythicReveal(ctx, out, wet, t);
  const chord = [523.25, 659.25, 783.99];
  chord.forEach((f, i) => playTone(ctx, out, t, { freq: f, start: i * 0.03, dur: 0.6 + rank * 0.1, type: "triangle", vol: 0.1 }));
}

/* ---------- Legendary: the royal treasure vault (D major) ----------
   Phase lengths come from ChestOpening: crack 1.61s, burst 1.89s, rise 2.07s. */

function legendaryCrack(ctx: AudioContext, out: AudioNode, wet: AudioNode, t: number) {
  // Gold light leaks out: a warm hum, the wood creaking, coins starting to trickle and a harp climbing,
  // all pulled into a reversed swell that lands on the lid blast.
  drone(ctx, out, t, 0, 1.65, [73.42, 110, 146.83], 0.035, 560, 0.5);
  for (const [at, p] of [[0, -0.5], [0.45, 0.5], [0.85, -0.3], [1.15, 0.3], [1.38, 0]] as const) {
    playTone(ctx, out, t, { freq: 66, slideTo: 44, start: at, dur: 0.16, type: "sine", vol: 0.34, attack: 0.002 });
    playNoise(ctx, pan(ctx, out, p), t, at + 0.01, 0.14, 0.05, "bandpass", 420, 180); // creak
  }
  harp(ctx, wet, t, 0.1, [293.66, 369.99, 440, 587.33, 739.99, 880, 1174.66, 1479.98], 0.16, 0.06);
  coins(ctx, wet, t, 0.2, 14, 1.3, 0.028, 11);
  riseTone(ctx, out, t, 0.2, 1.4, 587.33, 1174.66, 0.035, "triangle");
  swell(ctx, wet, t, 0.75, 0.86, 0.16, 600, 9000);
  swell(ctx, out, t, 1.0, 0.61, 0.09, 2000, 10000);
}

function legendaryBurst(ctx: AudioContext, out: AudioNode, wet: AudioNode, t: number) {
  // The lid blasts off: an impact under a golden BRAAAM, a bell strike, a cymbal and an avalanche of
  // gold coins pouring left and right, then a warm glow that hangs in the air.
  impact(ctx, out, wet, t, 1.25);
  braam(ctx, out, wet, t, 0, [36.71, 73.42, 110, 146.83, 185], 1.5, 0.05, 2400);
  metal(ctx, wet, t, 587.33, 0.01, 1.8, 0.08, [1, 2.76, 5.4, 8.93]);
  metal(ctx, wet, t, 880, 0.04, 1.4, 0.05, [1, 2.76, 5.4]);
  crash(ctx, out, wet, t, 0, 0.14, 1.9);
  whoosh(ctx, out, t, 0, 0.45, 0.14, true);
  coins(ctx, out, t, 0.03, 26, 1.1, 0.034, 3);
  coins(ctx, wet, t, 0.1, 16, 1.5, 0.026, 9);
  for (let i = 0; i < 8; i++) playTone(ctx, pan(ctx, wet, i % 2 ? 0.6 : -0.6), t, { freq: 2349.32 / Math.pow(2, (i * 2) / 12), start: 0.08 + i * 0.05, dur: 0.4, type: "sine", vol: 0.04 });
  choir(ctx, out, wet, t, [293.66, 369.99, 440, 587.33], 0.2, 1.7, 0.018, 0.5);
}

function legendaryRise(ctx: AudioContext, out: AudioNode, wet: AudioNode, t: number) {
  // A royal horn call over timpani heartbeats and a swelling choir, a snare roll that builds, and a
  // reversed cymbal that ends exactly on the reveal.
  drone(ctx, out, t, 0, 2.1, [73.42, 110, 146.83], 0.045, 650, 0.6);
  taiko(ctx, out, t, 0.02, 0.44, 0.9); taiko(ctx, wet, t, 0.02, 0.2, 0.9);
  taiko(ctx, out, t, 0.7, 0.46, 0.9); taiko(ctx, wet, t, 0.7, 0.22, 0.9);
  // Horn call: A3 – D4 – F#4 – A4 … D5
  ([[220, 0.2, 0.22], [293.66, 0.44, 0.22], [369.99, 0.68, 0.22], [440, 0.92, 0.5], [587.33, 1.44, 0.55]] as const)
    .forEach(([f, at, d]) => lead(ctx, out, wet, t, at, d, f, 0.05, 2600));
  brass(ctx, out, t, [146.83, 220, 293.66], 0.92, 1.1, 0.03, 1800, 0.25);
  choir(ctx, out, wet, t, [293.66, 369.99, 440, 587.33], 0.3, 1.8, 0.026, 1.1);
  harp(ctx, wet, t, 1.0, [587.33, 739.99, 880, 1174.66, 1479.98, 1760, 2349.32], 0.08, 0.045);
  for (let i = 0; i < 14; i++) playNoise(ctx, out, t, 1.3 + i * 0.054, 0.06, 0.03 + i * 0.006, "bandpass", 2400, 1400); // snare roll
  swell(ctx, wet, t, 1.05, 1.0, 0.18, 400, 10000);
  riseTone(ctx, out, t, 0.9, 1.15, 220, 880, 0.04, "sawtooth", 3000);
}

function legendaryReveal(ctx: AudioContext, out: AudioNode, wet: AudioNode, t: number) {
  // The royal finale: a huge impact and golden BRAAAM, a gong, then a soaring brass fanfare
  // (D5 – F#5 – A5 … B5 – A5 – D6) over a full choir, timpani and a shower of gold and bells.
  impact(ctx, out, wet, t, 1.35);
  braam(ctx, out, wet, t, 0, [36.71, 73.42, 110, 146.83, 185, 220], 2.2, 0.05, 2800);
  metal(ctx, wet, t, 98, 0.02, 3, 0.12, [1, 2.4, 3.9, 5.6]);
  crash(ctx, out, wet, t, 0, 0.15, 2.2);
  whoosh(ctx, out, t, 0, 0.4, 0.12, false);
  taiko(ctx, out, t, 0, 0.55); taiko(ctx, out, t, 0.15, 0.4); taiko(ctx, out, t, 0.3, 0.45);
  for (let i = 0; i < 6; i++) taiko(ctx, out, t, 0.62 + i * 0.07, 0.22 + i * 0.05, 1.1);
  taiko(ctx, out, t, 1.14, 0.6); crash(ctx, out, wet, t, 1.14, 0.13, 2.4);
  ([[587.33, 0.15, 0.12], [739.99, 0.27, 0.12], [880, 0.39, 0.5], [987.77, 0.9, 0.12], [880, 1.02, 0.12], [1174.66, 1.14, 1.5]] as const)
    .forEach(([f, at, d]) => { lead(ctx, out, wet, t, at, d, f, 0.06, 3400); lead(ctx, out, wet, t, at, d, f / 2, 0.035, 2200); });
  brass(ctx, out, t, [293.66, 369.99, 440], 0.15, 0.7, 0.04, 2600, 0.02);
  brass(ctx, out, t, [196, 293.66, 392, 493.88], 0.9, 0.24, 0.04, 2800, 0.02);
  brass(ctx, out, t, [146.83, 293.66, 369.99, 440, 587.33], 1.14, 1.9, 0.05, 3400, 0.03);
  brass(ctx, wet, t, [587.33, 739.99, 880], 1.16, 1.7, 0.025, 3000, 0.08);
  choir(ctx, out, wet, t, [146.83, 293.66, 369.99, 440, 587.33], 0.1, 3.2, 0.03, 0.35);
  coins(ctx, out, t, 0.05, 22, 1.4, 0.03, 5);
  coins(ctx, wet, t, 1.14, 26, 1.8, 0.028, 13);
  harp(ctx, wet, t, 1.14, [587.33, 739.99, 880, 1174.66, 1479.98, 1760, 2349.32, 2959.96], 0.045, 0.05);
  [2349.32, 2959.96, 3520, 4698.63].forEach((f, i) => playTone(ctx, pan(ctx, wet, i % 2 ? 0.7 : -0.7), t, { freq: f, start: 1.2 + i * 0.09, dur: 0.9, type: "sine", vol: 0.04 }));
  playTone(ctx, out, t, { freq: 36.71, slideTo: 30, start: 1.14, dur: 2.4, type: "sine", vol: 0.3, attack: 0.01 });
}

/* ---------- Mythic: reality tearing open (D minor → D major) ----------
   Phase lengths come from ChestOpening: crack 1.8s, burst 2.1s, rise 2.3s. */

function mythicCrack(ctx: AudioContext, out: AudioNode, wet: AudioNode, t: number) {
  // Something ancient wakes up: a sub drone and a growling bass, a heartbeat that races, glitches
  // crackling left and right, a ringing whine and a reversed swell that rips into the burst.
  drone(ctx, out, t, 0, 1.85, [36.71, 55, 73.42], 0.06, 280, 0.5);
  growl(ctx, out, t, 0, 1.8, 55, 0.07);
  let at = 0;
  for (let i = 0; i < 7; i++) { heartbeat(ctx, out, t, at, 0.38 + i * 0.02); at += Math.max(0.17, 0.42 - i * 0.05); }
  for (let i = 0; i < 14; i++) zap(ctx, pan(ctx, out, i % 2 ? 0.7 : -0.7), t, 0.12 + i * 0.115, 0.05 + i * 0.004, 0.8 + (i % 4) * 0.4);
  riseTone(ctx, out, t, 0, 1.78, 2637, 5274, 0.018, "sine");
  shepard(ctx, out, t, 0.2, 1.58, 55, 0.045);
  swell(ctx, wet, t, 0.8, 0.99, 0.2, 200, 10000);
  swell(ctx, out, t, 1.3, 0.49, 0.12, 1500, 12000);
}

function mythicBurst(ctx: AudioContext, out: AudioNode, wet: AudioNode, t: number) {
  // The seal shatters: thunder, breaking glass and a colossal minor BRAAAM; a second shockwave hits in
  // major, then a cosmic shimmer climbs while glitches stutter into the rise.
  impact(ctx, out, wet, t, 1.6);
  thunder(ctx, out, wet, t, 0, 0.2);
  shatter(ctx, out, wet, t, 0.02, 0.14);
  braam(ctx, out, wet, t, 0, [29.14, 36.71, 73.42, 87.31, 110, 146.83], 1.4, 0.055, 2000);
  playTone(ctx, out, t, { freq: 52, slideTo: 22, dur: 1.6, type: "sine", vol: 0.45, attack: 0.002 });
  crash(ctx, out, wet, t, 0, 0.15, 2);
  impact(ctx, out, wet, t, 1.3, 0.62);
  braam(ctx, out, wet, t, 0.62, [29.14, 58.27, 116.54, 146.83, 174.61, 233.08], 1.3, 0.05, 2600);
  crash(ctx, out, wet, t, 0.62, 0.12, 1.8);
  choir(ctx, out, wet, t, [146.83, 174.61, 220, 293.66], 0.05, 1.9, 0.03, 0.15);
  for (const f of [440, 660, 880]) riseTone(ctx, pan(ctx, wet, f === 660 ? 0 : f === 440 ? -0.6 : 0.6), t, 0.7, 1.35, f, f * 4, 0.03, "sine");
  for (let i = 0; i < 10; i++) zap(ctx, pan(ctx, out, i % 2 ? -0.8 : 0.8), t, 1.45 + i * 0.06, 0.05 + i * 0.005, 1 + (i % 3) * 0.5);
  swell(ctx, wet, t, 1.3, 0.78, 0.15, 400, 10000);
}

function mythicRise(ctx: AudioContext, out: AudioNode, wet: AudioNode, t: number) {
  // The silhouette ascends: an angelic choir climbing Dm – Bb – C, an accelerating taiko roll, a
  // brass ostinato, an endless Shepard rise and a reversed swell that cuts off a breath before the drop.
  drone(ctx, out, t, 0, 2.3, [36.71, 55], 0.08, 280, 0.7);
  choir(ctx, out, wet, t, [146.83, 220, 293.66, 349.23], 0.0, 0.9, 0.032, 0.35);
  choir(ctx, out, wet, t, [116.54, 233.08, 293.66, 349.23], 0.8, 0.8, 0.034, 0.2);
  choir(ctx, out, wet, t, [130.81, 261.63, 329.63, 392], 1.5, 0.75, 0.04, 0.2);
  let at = 0.05;
  for (let i = 0; i < 20; i++) { taiko(ctx, i % 2 ? pan(ctx, out, 0.35) : pan(ctx, out, -0.35), t, at, 0.18 + i * 0.016, 0.75 + i * 0.018); at += Math.max(0.045, 0.22 - i * 0.01); }
  for (let i = 0; i < 12; i++) brass(ctx, out, t, [i < 4 ? 73.42 : i < 8 ? 58.27 : 65.41], 0.05 + i * 0.18, 0.12, 0.05, 1200, 0.005);
  shepard(ctx, out, t, 0, 2.2, 110, 0.05);
  riseTone(ctx, out, t, 0.6, 1.62, 1760, 7040, 0.02, "sine");
  swell(ctx, wet, t, 1.2, 1.0, 0.22, 200, 11000);
  swell(ctx, out, t, 1.7, 0.5, 0.13, 2000, 12000);
}

function mythicReveal(ctx: AudioContext, out: AudioNode, wet: AudioNode, t: number) {
  // The finale: a triple cosmic impact, thunder and a world-ending BRAAAM, an epic Bb – C – D rise that
  // explodes into a D major choir chord, a soaring lead over it, celestial arpeggios spiralling through
  // the stereo field, a waterfall of sparkles and a gong that rings out for seconds.
  impact(ctx, out, wet, t, 1.7);
  impact(ctx, out, wet, t, 1.4, 0.09);
  thunder(ctx, out, wet, t, 0, 0.22);
  shatter(ctx, out, wet, t, 0.01, 0.12);
  braam(ctx, out, wet, t, 0, [29.14, 36.71, 73.42, 87.31, 110, 146.83], 0.8, 0.055, 2200);
  playTone(ctx, out, t, { freq: 46, slideTo: 21, dur: 1.8, type: "sine", vol: 0.5, attack: 0.002 });
  crash(ctx, out, wet, t, 0, 0.16, 2.2);
  // Bb – C stabs, then D major lands.
  for (const [at, notes] of [[0.25, [116.54, 233.08, 293.66, 349.23, 466.16]], [0.5, [130.81, 261.63, 329.63, 392, 523.25]]] as const) {
    brass(ctx, out, t, [...notes], at, 0.2, 0.045, 3000, 0.008);
    taiko(ctx, out, t, at, 0.55, 0.85);
  }
  const land = 0.75;
  impact(ctx, out, wet, t, 1.5, land);
  braam(ctx, out, wet, t, land, [36.71, 73.42, 110, 146.83, 185, 220, 293.66], 3, 0.055, 3200);
  metal(ctx, wet, t, 73.42, land, 4, 0.14, [1, 2.4, 3.9, 5.6, 7.3]);
  crash(ctx, out, wet, t, land, 0.16, 2.6);
  crash(ctx, out, wet, t, land + 0.02, 0.1, 2.8);
  taiko(ctx, out, t, land, 0.66, 0.8); taiko(ctx, out, t, land + 0.18, 0.5); taiko(ctx, out, t, land + 0.36, 0.55);
  brass(ctx, out, t, [146.83, 293.66, 369.99, 440, 587.33], land, 2.8, 0.05, 3800, 0.02);
  brass(ctx, wet, t, [587.33, 739.99, 880], land + 0.02, 2.4, 0.028, 3200, 0.08);
  choir(ctx, out, wet, t, [146.83, 293.66, 369.99, 440, 587.33, 739.99], land - 0.05, 3.4, 0.04, 0.2);
  // Soaring lead: A5 slides up to D6, then F#6 – E6 – D6.
  lead(ctx, out, wet, t, land, 0.9, 1174.66, 0.06, 4200, 880);
  ([[1479.98, land + 0.9, 0.28], [1318.51, land + 1.18, 0.28], [1174.66, land + 1.46, 1.4]] as const)
    .forEach(([f, at, d]) => lead(ctx, out, wet, t, at, d, f, 0.055, 4200));
  const arp = [587.33, 739.99, 880, 1174.66, 1479.98, 1760, 2349.32, 2959.96, 3520, 4698.63];
  arp.forEach((f, i) => playTone(ctx, pan(ctx, wet, Math.sin(i * 1.3) * 0.85), t, { freq: f, start: land + 0.1 + i * 0.06, dur: 0.8, type: "sine", vol: 0.055 }));
  arp.slice().reverse().forEach((f, i) => playTone(ctx, pan(ctx, wet, Math.cos(i * 1.3) * 0.85), t, { freq: f, start: land + 0.9 + i * 0.06, dur: 0.7, type: "sine", vol: 0.04 }));
  coins(ctx, wet, t, land + 0.3, 34, 2.2, 0.03, 21);
  playTone(ctx, out, t, { freq: 880, slideTo: 3520, start: land - 0.3, dur: 1.4, type: "sine", vol: 0.04 });
  playTone(ctx, out, t, { freq: 36.71, slideTo: 32, start: land, dur: 3.2, type: "sine", vol: 0.32, attack: 0.01 });
}

/* ---------- Chest sound building blocks ---------- */

const panCache = new WeakMap<AudioNode, Map<number, AudioNode>>();
/** A cached stereo position feeding `out` (falls back to `out` where panning is unsupported). */
function pan(ctx: AudioContext, out: AudioNode, p: number): AudioNode {
  if (typeof ctx.createStereoPanner !== "function") return out;
  const key = Math.round(Math.max(-1, Math.min(1, p)) * 5) / 5;
  let byPos = panCache.get(out);
  if (!byPos) { byPos = new Map(); panCache.set(out, byPos); }
  let node = byPos.get(key);
  if (!node) { const sp = ctx.createStereoPanner(); sp.pan.value = key; sp.connect(out); node = sp; byPos.set(key, node); }
  return node;
}

/** Filtered noise whose volume swells up to a hard stop: a reversed cymbal leading into a hit. */
function swell(ctx: AudioContext, out: AudioNode, t: number, at: number, dur: number, vol: number, f0: number, f1: number) {
  const start = t + at, end = start + dur;
  const src = ctx.createBufferSource(); src.buffer = getNoiseBuffer(ctx); src.loop = true;
  const f = ctx.createBiquadFilter(); f.type = "bandpass"; f.Q.value = 0.8;
  f.frequency.setValueAtTime(f0, start); f.frequency.exponentialRampToValueAtTime(f1, end);
  const g = ctx.createGain(); g.gain.setValueAtTime(0.0001, start); g.gain.exponentialRampToValueAtTime(vol, end); g.gain.linearRampToValueAtTime(0.0001, end + 0.03);
  src.connect(f); f.connect(g); g.connect(out); src.start(start); src.stop(end + 0.05);
}

/** A tone that keeps getting louder while it glides (risers and whines). */
function riseTone(ctx: AudioContext, out: AudioNode, t: number, at: number, dur: number, f0: number, f1: number, vol: number, type: OscillatorType, filterHz?: number) {
  const start = t + at, end = start + dur;
  const o = ctx.createOscillator(); o.type = type;
  o.frequency.setValueAtTime(f0, start); o.frequency.exponentialRampToValueAtTime(f1, end);
  const g = ctx.createGain(); g.gain.setValueAtTime(0.0001, start); g.gain.exponentialRampToValueAtTime(vol, end); g.gain.linearRampToValueAtTime(0.0001, end + 0.04);
  if (filterHz) { const f = ctx.createBiquadFilter(); f.type = "lowpass"; f.frequency.value = filterHz; o.connect(f); f.connect(g); } else o.connect(g);
  g.connect(out); o.start(start); o.stop(end + 0.06);
}

/** An "endless" rise: three octave-stacked glides, loudest in the middle, so it feels like it never tops out. */
function shepard(ctx: AudioContext, out: AudioNode, t: number, at: number, dur: number, base: number, vol: number) {
  for (let k = 0; k < 3; k++) riseTone(ctx, out, t, at, dur, base * 2 ** k, base * 2 ** (k + 1.5), vol * (k === 1 ? 1 : 0.6), "sawtooth", 2600);
}

/** The cinematic "BRAAAM": a stack of detuned saws whose filter rips open and slowly closes again. */
function braam(ctx: AudioContext, out: AudioNode, wet: AudioNode, t: number, at: number, notes: number[], dur: number, vol: number, peakHz = 2600) {
  const start = t + at;
  const f = ctx.createBiquadFilter(); f.type = "lowpass"; f.Q.value = 3;
  f.frequency.setValueAtTime(160, start); f.frequency.exponentialRampToValueAtTime(peakHz, start + 0.1); f.frequency.exponentialRampToValueAtTime(420, start + dur);
  const g = ctx.createGain(); g.gain.setValueAtTime(0.0001, start); g.gain.linearRampToValueAtTime(vol, start + 0.025);
  g.gain.setValueAtTime(vol, start + dur * 0.3); g.gain.exponentialRampToValueAtTime(0.0001, start + dur);
  const send = ctx.createGain(); send.gain.value = 0.7;
  f.connect(g); g.connect(out); g.connect(send); send.connect(wet);
  for (const n of notes) for (const d of [-14, 0, 13]) {
    const o = ctx.createOscillator(); o.type = "sawtooth"; o.frequency.value = n; o.detune.value = d;
    o.connect(f); o.start(start); o.stop(start + dur + 0.05);
  }
}

/** A brassy lead line with a little vibrato; `from` glides up into the note. */
function lead(ctx: AudioContext, out: AudioNode, wet: AudioNode, t: number, at: number, dur: number, freq: number, vol: number, filterHz: number, from?: number) {
  const start = t + at;
  const f = ctx.createBiquadFilter(); f.type = "lowpass"; f.frequency.setValueAtTime(filterHz * 0.5, start); f.frequency.linearRampToValueAtTime(filterHz, start + 0.06);
  const g = ctx.createGain(); g.gain.setValueAtTime(0.0001, start); g.gain.linearRampToValueAtTime(vol, start + 0.02);
  g.gain.setValueAtTime(vol, start + Math.max(0.03, dur - 0.08)); g.gain.exponentialRampToValueAtTime(0.0001, start + dur + 0.12);
  const send = ctx.createGain(); send.gain.value = 0.5;
  f.connect(g); g.connect(out); g.connect(send); send.connect(wet);
  const vib = ctx.createOscillator(), vg = ctx.createGain(); vib.frequency.value = 5.6;
  vg.gain.setValueAtTime(0, start); vg.gain.linearRampToValueAtTime(dur > 0.3 ? 14 : 4, start + Math.min(0.3, dur));
  vib.connect(vg);
  for (const [type, d] of [["sawtooth", -6], ["square", 6]] as const) {
    const o = ctx.createOscillator(); o.type = type; o.detune.value = d;
    o.frequency.setValueAtTime(from ?? freq, start); if (from) o.frequency.exponentialRampToValueAtTime(freq, start + Math.min(0.25, dur * 0.4));
    vg.connect(o.detune); o.connect(f); o.start(start); o.stop(start + dur + 0.15);
  }
  vib.start(start); vib.stop(start + dur + 0.15);
}

/** Gold coins and glitter: short metallic pings scattered across the stereo field (seeded, so repeatable). */
function coins(ctx: AudioContext, out: AudioNode, t: number, at: number, count: number, span: number, vol: number, seed = 1) {
  let s = seed * 9301 + 49297;
  const rnd = () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
  for (let i = 0; i < count; i++) {
    const when = at + span * Math.pow(i / count, 0.85) + rnd() * 0.03;
    const f = 2000 + rnd() * 4200, node = pan(ctx, out, rnd() * 1.8 - 0.9);
    playTone(ctx, node, t, { freq: f, start: when, dur: 0.16 + rnd() * 0.12, type: "sine", vol, attack: 0.001 });
    playTone(ctx, node, t, { freq: f * 2.76, start: when, dur: 0.07, type: "sine", vol: vol * 0.4, attack: 0.001 });
  }
}

/** Breaking glass: a bright noise burst with a spray of high shards. */
function shatter(ctx: AudioContext, out: AudioNode, wet: AudioNode, t: number, at: number, vol: number) {
  playNoise(ctx, out, t, at, 0.3, vol, "highpass", 4500, 9000);
  playNoise(ctx, wet, t, at + 0.02, 0.5, vol * 0.6, "bandpass", 6000, 3000);
  coins(ctx, wet, t, at, 20, 0.45, vol * 0.3, 7);
}

/** A thunder crack with a long rolling rumble. */
function thunder(ctx: AudioContext, out: AudioNode, wet: AudioNode, t: number, at: number, vol: number) {
  playNoise(ctx, out, t, at, 0.09, vol * 1.3, "highpass", 1800, 700);
  playNoise(ctx, out, t, at + 0.02, 1.45, vol, "lowpass", 1400, 70);
  for (let i = 0; i < 4; i++) playNoise(ctx, wet, t, at + 0.15 + i * 0.27, 0.6, vol * (0.7 - i * 0.12), "lowpass", 500, 90);
}

/** A two-beat heartbeat ("lub-dub"). */
function heartbeat(ctx: AudioContext, out: AudioNode, t: number, at: number, vol: number) {
  playTone(ctx, out, t, { freq: 62, slideTo: 40, start: at, dur: 0.14, type: "sine", vol, attack: 0.002 });
  playTone(ctx, out, t, { freq: 56, slideTo: 38, start: at + 0.12, dur: 0.12, type: "sine", vol: vol * 0.75, attack: 0.002 });
}

/** A menacing low growl: detuned saws with a wobbling filter. */
function growl(ctx: AudioContext, out: AudioNode, t: number, at: number, dur: number, freq: number, vol: number) {
  const start = t + at;
  const f = ctx.createBiquadFilter(); f.type = "lowpass"; f.Q.value = 6; f.frequency.value = 260;
  const lfo = ctx.createOscillator(), lg = ctx.createGain(); lfo.frequency.setValueAtTime(3, start); lfo.frequency.linearRampToValueAtTime(11, start + dur); lg.gain.value = 180;
  lfo.connect(lg); lg.connect(f.frequency);
  const g = ctx.createGain(); g.gain.setValueAtTime(0.0001, start); g.gain.exponentialRampToValueAtTime(vol, start + dur * 0.8); g.gain.linearRampToValueAtTime(0.0001, start + dur);
  f.connect(g); g.connect(out);
  for (const d of [-20, 0, 17]) { const o = ctx.createOscillator(); o.type = "sawtooth"; o.frequency.value = freq; o.detune.value = d; o.connect(f); o.start(start); o.stop(start + dur + 0.05); }
  lfo.start(start); lfo.stop(start + dur + 0.05);
}

/** A held low drone of detuned saws through a lowpass, swelling in. */
function drone(ctx: AudioContext, out: AudioNode, t: number, at: number, dur: number, notes: number[], vol: number, filterHz: number, attack = 0.4) {
  for (const f of notes) {
    playTone(ctx, out, t, { freq: f, start: at, dur, type: "sawtooth", vol, attack, filterHz, detune: -7 });
    playTone(ctx, out, t, { freq: f, start: at, dur, type: "sawtooth", vol: vol * 0.8, attack, filterHz, detune: 7 });
  }
}

/** A harp glissando: plucked triangle notes with a quick decay, one after another. */
function harp(ctx: AudioContext, out: AudioNode, t: number, at: number, notes: number[], step: number, vol: number) {
  notes.forEach((f, i) => {
    playTone(ctx, out, t, { freq: f, start: at + i * step, dur: 0.7, type: "triangle", vol, attack: 0.003 });
    playTone(ctx, out, t, { freq: f * 2, start: at + i * step, dur: 0.35, type: "sine", vol: vol * 0.3, attack: 0.003 });
  });
}

/** An electric crackle: a short bright noise snap with a falling squelch. */
function zap(ctx: AudioContext, out: AudioNode, t: number, at: number, vol: number, pitch = 1) {
  playNoise(ctx, out, t, at, 0.06, vol, "bandpass", 3200 * pitch, 900);
  playTone(ctx, out, t, { freq: 1400 * pitch, slideTo: 160, start: at, dur: 0.07, type: "square", vol: vol * 0.5, attack: 0.001, filterHz: 4200 });
}

/** A synthetic "aah" choir: stacked detuned saws through two vowel formants, with a slow swell. */
function choir(ctx: AudioContext, out: AudioNode, wet: AudioNode, t: number, notes: number[], at: number, dur: number, vol: number, attack: number) {
  const start = t + at;
  const bus = ctx.createGain();
  bus.gain.setValueAtTime(0.0001, start);
  bus.gain.linearRampToValueAtTime(vol, start + attack);
  bus.gain.setValueAtTime(vol, start + Math.max(attack, dur - 0.6));
  bus.gain.exponentialRampToValueAtTime(0.0001, start + dur);
  for (const [hz, q, g] of [[800, 5, 1], [1150, 6, 0.6], [2900, 8, 0.25]] as const) {
    const f = ctx.createBiquadFilter();
    f.type = "bandpass"; f.frequency.value = hz; f.Q.value = q;
    const fg = ctx.createGain(); fg.gain.value = g;
    bus.connect(f); f.connect(fg); fg.connect(out); fg.connect(wet);
  }
  for (const n of notes) for (const d of [-12, 0, 11]) {
    const o = ctx.createOscillator();
    o.type = "sawtooth"; o.frequency.value = n; o.detune.value = d;
    const vib = ctx.createOscillator(), vg = ctx.createGain();
    vib.frequency.value = 5 + (d % 3); vg.gain.value = 6;
    vib.connect(vg); vg.connect(o.detune);
    o.connect(bus);
    o.start(start); vib.start(start); o.stop(start + dur + 0.05); vib.stop(start + dur + 0.05);
  }
}

/**
 * Shared output for long-running background music. Returns null when sound is muted or
 * unavailable. Music routed here obeys the global mute button through the master gain.
 */
export function getMusicOutput(): { ctx: AudioContext; out: GainNode } | null {
  return getAudio();
}

/* ---------- Ranked battle ---------- */

let verbCtx: AudioContext | null = null;
let verbSend: GainNode | null = null;

/** A shared hall reverb (generated impulse) so ranked hits ring out like an arena. */
function getVerb(ctx: AudioContext, out: AudioNode): AudioNode {
  if (verbSend && verbCtx === ctx) return verbSend;
  const seconds = 1.8;
  const length = Math.floor(ctx.sampleRate * seconds);
  const impulse = ctx.createBuffer(2, length, ctx.sampleRate);
  for (let ch = 0; ch < 2; ch++) {
    const data = impulse.getChannelData(ch);
    for (let i = 0; i < length; i++) data[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / length, 3.2);
  }
  const conv = ctx.createConvolver();
  conv.buffer = impulse;
  const wet = ctx.createGain();
  wet.gain.value = 0.5;
  const tone = ctx.createBiquadFilter();
  tone.type = "lowpass";
  tone.frequency.value = 4200;
  verbSend = ctx.createGain();
  verbSend.connect(conv);
  conv.connect(tone);
  tone.connect(wet);
  wet.connect(out);
  verbCtx = ctx;
  return verbSend;
}

/** Audio plus a reverb send: `dry` for the punch, `wet` for the arena tail. */
function arena() {
  const a = getAudio();
  if (!a) return null;
  return { ctx: a.ctx, out: a.out, wet: getVerb(a.ctx, a.out), t: a.ctx.currentTime };
}

/** A big cinematic impact: sub drop, body thump, transient click and a crunchy noise burst. */
function impact(ctx: AudioContext, out: AudioNode, wet: AudioNode, t: number, size = 1, at = 0) {
  playTone(ctx, out, t, { freq: 62 * (1.15 - size * 0.15), slideTo: 28, start: at, dur: 0.45 + size * 0.45, type: "sine", vol: 0.5, attack: 0.002 });
  playTone(ctx, out, t, { freq: 190, slideTo: 52, start: at, dur: 0.16 + size * 0.08, type: "sine", vol: 0.42, attack: 0.001 });
  playTone(ctx, out, t, { freq: 1600, slideTo: 220, start: at, dur: 0.035, type: "square", vol: 0.1, attack: 0.001, filterHz: 5000 });
  playNoise(ctx, out, t, at, 0.12 + size * 0.18, 0.22, "lowpass", 5200, 260);
  playNoise(ctx, wet, t, at, 0.3 + size * 0.3, 0.12 * size, "bandpass", 1400, 300);
}

/** Air ripping past: a band-passed noise sweep. */
function whoosh(ctx: AudioContext, out: AudioNode, t: number, at = 0, dur = 0.22, vol = 0.14, up = true) {
  playNoise(ctx, out, t, at, dur, vol, "bandpass", up ? 400 : 3600, up ? 3600 : 400);
  playNoise(ctx, out, t, at + dur * 0.3, dur * 0.7, vol * 0.5, "highpass", 2200, 6000);
}

/** A cymbal crash: long bright noise with a shimmering tail. */
function crash(ctx: AudioContext, out: AudioNode, wet: AudioNode, t: number, at = 0, vol = 0.12, dur = 1.4) {
  playNoise(ctx, out, t, at, dur, vol, "highpass", 5200, 3200);
  playNoise(ctx, wet, t, at, dur * 0.8, vol * 0.6, "bandpass", 7000, 2600);
}

/** Thick detuned brass: two saws per note through a lowpass, swelling in. */
function brass(ctx: AudioContext, out: AudioNode, t: number, notes: number[], at: number, dur: number, vol = 0.05, filterHz = 2200, attack = 0.03) {
  for (const f of notes) {
    playTone(ctx, out, t, { freq: f, start: at, dur, type: "sawtooth", vol, attack, filterHz, detune: -9 });
    playTone(ctx, out, t, { freq: f, start: at, dur, type: "sawtooth", vol: vol * 0.8, attack, filterHz, detune: 9 });
  }
}

/** Taiko drum: deep pitched body with a skin slap. */
function taiko(ctx: AudioContext, out: AudioNode, t: number, at: number, vol = 0.4, pitch = 1) {
  playTone(ctx, out, t, { freq: 105 * pitch, slideTo: 52 * pitch, start: at, dur: 0.38, type: "sine", vol, attack: 0.002 });
  playTone(ctx, out, t, { freq: 210 * pitch, slideTo: 120 * pitch, start: at, dur: 0.08, type: "triangle", vol: vol * 0.35, attack: 0.001 });
  playNoise(ctx, out, t, at, 0.07, vol * 0.3, "bandpass", 900, 400);
}

/** Inharmonic bell/metal partials (gongs, blades, the KO bell). */
function metal(ctx: AudioContext, out: AudioNode, t: number, base: number, at: number, dur: number, vol: number, ratios = [1, 2.76, 5.4, 8.93]) {
  ratios.forEach((r, i) => playTone(ctx, out, t, { freq: base * r, start: at, dur: dur / (1 + i * 0.4), type: i ? "sine" : "triangle", vol: vol / (1 + i * 0.6), attack: 0.001 }));
}

/** "VS" splash: both name plates whoosh in, then the VS slams down with a metal crash and thunder. */
export function playVersus(): void {
  const a = arena();
  if (!a) return;
  const { ctx, out, wet, t } = a;
  whoosh(ctx, out, t, 0, 0.28, 0.13);
  whoosh(ctx, out, t, 0.1, 0.28, 0.13, false);
  playTone(ctx, out, t, { freq: 300, slideTo: 2400, start: 0.2, dur: 0.28, type: "sawtooth", vol: 0.035, attack: 0.2, filterHz: 3000 }); // rising shing
  const slam = 0.48;
  impact(ctx, out, wet, t, 1.1, slam);
  metal(ctx, out, t, 440, slam, 0.8, 0.06, [1, 2.4, 3.9, 5.6]);
  metal(ctx, wet, t, 220, slam, 1.6, 0.08, [1, 1.48, 2.02, 2.74]);
  playNoise(ctx, out, t, slam, 0.12, 0.22, "highpass", 1800, 700); // thunder crack
  playNoise(ctx, out, t, slam + 0.05, 0.9, 0.14, "lowpass", 1800, 90); // rumble
  brass(ctx, out, t, [73.42, 110, 146.83], slam, 0.7, 0.05, 1200, 0.01);
}

/** "ROUND N" callout: a double boxing-bell ding, a drum hit and a rising brass call. Round 1 gets the full version. */
export function playRoundCall(first = true): void {
  const a = arena();
  if (!a) return;
  const { ctx, out, wet, t } = a;
  metal(ctx, out, t, 1568, 0, 0.7, 0.06, [1, 2.76, 5.4]);
  metal(ctx, wet, t, 1568, 0.16, 0.9, 0.05, [1, 2.76, 5.4]);
  taiko(ctx, out, t, 0, 0.36, 1);
  brass(ctx, out, t, [196, 293.66], 0.06, 0.18, 0.04, 2200, 0.01);
  brass(ctx, out, t, [261.63, 392], 0.24, first ? 0.5 : 0.32, 0.045, 2600, 0.015);
  if (first) {
    taiko(ctx, out, t, 0.24, 0.4, 0.8);
    crash(ctx, out, wet, t, 0.24, 0.07, 1);
  }
}

/** "FIGHT!" — a reverse swell slams into a sub boom, crash, gong and a brass power chord. */
export function playFight(): void {
  const a = arena();
  if (!a) return;
  const { ctx, out, wet, t } = a;
  playNoise(ctx, out, t, 0, 0.42, 0.12, "bandpass", 300, 5200); // rising swell
  playTone(ctx, out, t, { freq: 110, slideTo: 440, dur: 0.42, type: "sawtooth", vol: 0.04, attack: 0.3, filterHz: 1400 });
  const hit = 0.42;
  impact(ctx, out, wet, t, 1.3, hit);
  crash(ctx, out, wet, t, hit, 0.14, 1.8);
  metal(ctx, wet, t, 98, hit, 2.2, 0.14, [1, 1.48, 2.02, 2.74, 3.76]); // gong bloom
  brass(ctx, out, t, [82.41, 123.47, 164.81, 196], hit, 0.9, 0.05, 1800, 0.01);
  brass(ctx, wet, t, [329.63, 493.88], hit + 0.02, 1.0, 0.03, 2600, 0.02);
}

/** Lunge: the fighters dash at each other. */
export function playLunge(): void {
  const a = arena();
  if (!a) return;
  whoosh(a.ctx, a.out, a.t, 0, 0.3, 0.16);
}

/** A punch landing: whoosh into a layered impact. Heavy = the opponent got hit (more boom, longer tail). */
export function playHit(heavy = false): void {
  const a = arena();
  if (!a) return;
  const { ctx, out, wet, t } = a;
  impact(ctx, out, wet, t, heavy ? 1 : 0.65);
  playTone(ctx, out, t, { freq: heavy ? 520 : 440, slideTo: 120, dur: 0.1, type: "square", vol: 0.06, filterHz: 1800 });
  if (heavy) {
    // Rubbery Gomu "boing" snap-back and a shockwave tail.
    playTone(ctx, out, t, { freq: 180, slideTo: 620, start: 0.06, dur: 0.16, type: "triangle", vol: 0.07 });
    playNoise(ctx, wet, t, 0.04, 0.5, 0.1, "lowpass", 1800, 120);
  }
}

/** Two blades meeting: a ringing metallic clang with flying sparks. */
export function playClash(): void {
  const a = arena();
  if (!a) return;
  const { ctx, out, wet, t } = a;
  playNoise(ctx, out, t, 0, 0.05, 0.22, "highpass", 2400, 6000);
  metal(ctx, out, t, 1046.5, 0, 0.7, 0.08);
  metal(ctx, wet, t, 1174.7, 0.004, 1.1, 0.05);
  playTone(ctx, out, t, { freq: 2600, slideTo: 4200, start: 0.02, dur: 0.24, type: "sine", vol: 0.03 }); // "shing"
  for (let i = 0; i < 5; i++) playNoise(ctx, out, t, 0.05 + i * 0.045, 0.03, 0.05 / (1 + i * 0.4), "highpass", 6000 + i * 600, 9000);
  playTone(ctx, out, t, { freq: 140, slideTo: 60, dur: 0.18, type: "sine", vol: 0.24, attack: 0.002 });
}

/** Knockout: a colossal slam, slow-motion sub drop, power-down and the triple KO bell. */
export function playKO(): void {
  const a = arena();
  if (!a) return;
  const { ctx, out, wet, t } = a;
  impact(ctx, out, wet, t, 1.6);
  crash(ctx, out, wet, t, 0, 0.16, 2.2);
  playTone(ctx, out, t, { freq: 90, slideTo: 22, dur: 1.6, type: "sine", vol: 0.38, attack: 0.01 });
  playTone(ctx, out, t, { freq: 620, slideTo: 55, start: 0.12, dur: 1.1, type: "sawtooth", vol: 0.05, filterHz: 1600 });
  [0.7, 0.92, 1.14].forEach((at) => metal(ctx, wet, t, 1320, at, 0.9, 0.07));
  [0.7, 0.92, 1.14].forEach((at) => metal(ctx, out, t, 1320, at, 0.5, 0.05));
}

/** Showdown announced: thunder rolls, war drums accelerate, a minor brass swell erupts. */
export function playShowdown(): void {
  const a = arena();
  if (!a) return;
  const { ctx, out, wet, t } = a;
  // Thunder: crack, then a long rolling rumble.
  playNoise(ctx, out, t, 0, 0.18, 0.24, "highpass", 1800, 600);
  playNoise(ctx, out, t, 0.04, 1.4, 0.2, "lowpass", 2400, 90);
  playNoise(ctx, wet, t, 0.1, 1.2, 0.12, "lowpass", 900, 80);
  // War drums speeding up.
  [0.2, 0.48, 0.7, 0.86, 0.98, 1.08, 1.16, 1.24].forEach((at, i) => taiko(ctx, out, t, at, 0.3 + i * 0.03, i % 2 ? 0.86 : 1));
  // Eruption.
  const hit = 1.34;
  impact(ctx, out, wet, t, 1.2, hit);
  crash(ctx, out, wet, t, hit, 0.12, 1.6);
  brass(ctx, out, t, [110, 164.81, 220, 261.63, 329.63], hit, 1.3, 0.04, 2000, 0.04);
  brass(ctx, wet, t, [440, 523.25, 659.25], hit + 0.04, 1.2, 0.022, 3000, 0.08);
}

/** Showdown decided: a crackling Haki charge-up, then the beam detonates. */
export function playBeam(): void {
  const a = arena();
  if (!a) return;
  const { ctx, out, wet, t } = a;
  playTone(ctx, out, t, { freq: 140, slideTo: 1400, dur: 0.38, type: "sawtooth", vol: 0.07, attack: 0.2, filterHz: 3200 });
  playTone(ctx, out, t, { freq: 147, slideTo: 1480, dur: 0.38, type: "square", vol: 0.03, attack: 0.2, filterHz: 2400 });
  playNoise(ctx, out, t, 0, 0.4, 0.1, "bandpass", 500, 6000);
  for (let i = 0; i < 6; i++) playNoise(ctx, out, t, 0.04 + i * 0.055, 0.02, 0.09, "highpass", 3000, 7000); // electric crackle
  impact(ctx, out, wet, t, 1.3, 0.38);
  crash(ctx, out, wet, t, 0.38, 0.1, 1.2);
  playNoise(ctx, out, t, 0.38, 0.7, 0.14, "bandpass", 3000, 200); // blast roar
}

/**
 * Ranked victory: a timpani roll, a cymbal-crashing brass fanfare (da-da-da-DAAA, then a
 * triumphant answer phrase), a roaring crowd cheer and a sparkle of treasure bells.
 */
export function playVictory(): void {
  const a = arena();
  if (!a) return;
  const { ctx, out, wet, t } = a;
  // Timpani roll building into the first hit.
  for (let i = 0; i < 10; i++) taiko(ctx, out, t, i * 0.04, 0.12 + i * 0.025, 0.9);
  impact(ctx, out, wet, t, 0.9, 0.4);
  crash(ctx, out, wet, t, 0.4, 0.13, 2.2);
  // Call: B3 – E4 – G#4 – B4 (held).
  const call: [number, number, number][] = [[246.94, 0.4, 0.15], [329.63, 0.56, 0.15], [415.3, 0.72, 0.15], [493.88, 0.88, 0.62]];
  // Answer: C#5 – B4 – E5 (big final note).
  const answer: [number, number, number][] = [[554.37, 1.52, 0.14], [493.88, 1.68, 0.14], [659.25, 1.84, 1.5]];
  for (const [f, at, d] of [...call, ...answer]) {
    brass(ctx, out, t, [f, f / 2], at, d, 0.06, 2800, 0.015);
    playTone(ctx, wet, t, { freq: f * 2, start: at, dur: d, type: "triangle", vol: 0.05 });
  }
  brass(ctx, out, t, [164.81, 246.94, 329.63, 415.3], 0.88, 0.62, 0.032, 2200, 0.04); // E major
  brass(ctx, out, t, [220, 277.18, 329.63, 440], 1.52, 0.3, 0.03, 2200, 0.03); // A major lift
  // Final chord: E major, full and wide, with a second cymbal and timpani hits.
  taiko(ctx, out, t, 1.48, 0.38, 1);
  taiko(ctx, out, t, 1.66, 0.38, 1);
  impact(ctx, out, wet, t, 1, 1.84);
  crash(ctx, out, wet, t, 1.84, 0.14, 2.6);
  brass(ctx, out, t, [82.41, 164.81, 246.94, 329.63, 415.3, 493.88], 1.84, 1.6, 0.036, 2600, 0.04);
  brass(ctx, wet, t, [659.25, 830.61, 987.77], 1.88, 1.5, 0.02, 3400, 0.08);
  playTone(ctx, wet, t, { freq: 1318.51, start: 1.9, dur: 1.6, type: "sine", vol: 0.05 });
  // Crowd cheer: a swelling, filtered roar under the fanfare.
  playNoise(ctx, out, t, 0.42, 2.6, 0.07, "bandpass", 900, 1500);
  playNoise(ctx, wet, t, 0.5, 2.8, 0.06, "bandpass", 1600, 2400);
  // Treasure sparkle: rising bells over the last chord.
  [1318.51, 1661.22, 1975.53, 2637.02].forEach((f, i) => {
    playTone(ctx, wet, t, { freq: f, start: 2.0 + i * 0.07, dur: 0.6, type: "sine", vol: 0.045, attack: 0.003 });
    playTone(ctx, out, t, { freq: f * 2, start: 2.0 + i * 0.07, dur: 0.18, type: "triangle", vol: 0.015, attack: 0.002 });
  });
}

/** Ranked defeat: a heavy toll and a sinking minor brass line. */
export function playDefeat(): void {
  const a = arena();
  if (!a) return;
  const { ctx, out, wet, t } = a;
  metal(ctx, wet, t, 196, 0, 2.2, 0.1, [1, 1.48, 2.02, 2.74]);
  taiko(ctx, out, t, 0, 0.42, 0.8);
  const line: [number, number][] = [[329.63, 0.3], [311.13, 0.62], [293.66, 0.94], [246.94, 1.26]];
  for (const [f, at] of line) brass(ctx, out, t, [f, f / 2], at, 0.5, 0.04, 1500, 0.04);
  brass(ctx, out, t, [82.41, 123.47, 164.81, 196], 1.26, 1.4, 0.03, 900, 0.1);
}

/**
 * Ranked promotion ceremony: a 0.62s crystal power-up charge as the old shield trembles,
 * then a thunderous emblem slam at 0.64s into a soaring brass & bell promotion fanfare.
 */
export function playRankUp(rankIndex = 1): void {
  const a = arena();
  if (!a) return;
  const { ctx, out, wet, t } = a;
  const lift = Math.min(6, Math.max(1, rankIndex));
  // 0.00–0.60s: rising XP ticks + upward air sweep while the old shield supercharges.
  whoosh(ctx, out, t, 0.02, 0.58, 0.14, true);
  playTone(ctx, out, t, { freq: 240, slideTo: 1320, start: 0.04, dur: 0.58, type: "sawtooth", vol: 0.035, attack: 0.25, filterHz: 3400 });
  const chargeLadder = [329.63, 392, 440, 493.88, 587.33, 659.25, 783.99, 880, 987.77, 1174.66];
  chargeLadder.forEach((f, i) => {
    playTone(ctx, wet, t, { freq: f, start: i * 0.055, dur: 0.12, type: "square", vol: 0.028, attack: 0.003, filterHz: 3200 });
  });
  // 0.64s: shield evolution slam + radiant major chord + heroic ascending fanfare.
  const slam = 0.64;
  impact(ctx, out, wet, t, 1.15, slam);
  crash(ctx, out, wet, t, slam, 0.14, 2.4);
  metal(ctx, wet, t, 523.25, slam, 1.4, 0.06, [1, 2.0, 3.01, 4.5]);
  const fanfare: [number, number, number][] = [
    [523.25, slam, 0.16],
    [659.25, slam + 0.15, 0.16],
    [783.99, slam + 0.3, 0.18],
    [1046.5, slam + 0.46, 0.95 + lift * 0.08],
  ];
  for (const [f, at, d] of fanfare) {
    brass(ctx, out, t, [f / 2, f / 4], at, d, 0.055, 2900, 0.015);
    playTone(ctx, wet, t, { freq: f, start: at, dur: d, type: "triangle", vol: 0.055, attack: 0.005 });
  }
  // Full C-major → G/B → Cmaj9 royal brass bed underneath.
  brass(ctx, out, t, [130.81, 196, 261.63, 329.63, 392], slam + 0.46, 1.4, 0.036, 2700, 0.04);
  // Crystal crown sparkles cascading over the held crest.
  [1046.5, 1318.51, 1567.98, 2093, 2637.02].forEach((f, i) => {
    playTone(ctx, wet, t, { freq: f, start: slam + 0.54 + i * 0.075, dur: 0.65, type: "sine", vol: 0.048, attack: 0.003 });
  });
}

/* ---------- Ranked battle music ---------- */

interface BattleMusic { ctx: AudioContext; bus: GainNode; tone: BiquadFilterNode; intensity: number; step: number; next: number; rig?: ShowdownRig }
let battleMusic: BattleMusic | null = null;
const MUSIC_LEVEL = 0.24;

// E minor, four bars: Em – C – D – B (the B major turn makes it feel like a duel).
const MUSIC_ROOTS = [82.41, 65.41, 73.42, 61.74];
const MUSIC_CHORDS = [
  [329.63, 392, 493.88],
  [261.63, 329.63, 392],
  [293.66, 369.99, 440],
  [246.94, 311.13, 369.99],
];
// The lead hook (semitones from E5, null = rest) over the second half of each 8-bar phrase.
const E5 = 659.25;
const HOOK: (number | null)[][] = [
  [0, null, -5, null, 0, 2, 3, null, 2, null, 0, null, -2, null, -5, null],
  [-4, null, -4, -2, 0, null, -2, null, -4, null, -5, null, -4, null, null, null],
  [-2, null, -2, 0, 2, null, 3, null, 5, null, 3, 2, 0, null, -2, null],
  [-1, null, null, -1, 0, null, 2, null, 3, null, 2, null, -1, null, null, null],
];
const semis = (n: number) => E5 * Math.pow(2, n / 12);

// ---------- Showdown theme ----------
// A slow, heavy standoff theme at 96 BPM in D minor: i – VI – iv – V (Dm – Bb – Gm – A).
// Half-time drums with a huge backbeat, ringing distorted power chords, a choir and a ticking
// hi-hat. Bars 1–4 build the tension with chugs and taiko; bars 5–8 add a slow, wailing lead
// over brass swells. Every phrase lands on a crash + orchestra hit.
const SD_BPM = 96, FIGHT_BPM = 144;
const SD_ROOTS = [73.42, 58.27, 49, 55]; // D2 Bb1 G1 A1
const SD_TRIADS = [
  [293.66, 349.23, 440], // Dm
  [233.08, 293.66, 349.23], // Bb
  [196, 233.08, 293.66], // Gm
  [220, 277.18, 329.63], // A
];
const D5 = 587.33;
// Lead melody for bars 5–8 as [step, semitones from D5, length in 16ths].
const SD_LEAD: [number, number, number][][] = [
  [[0, 7, 8], [8, 5, 4], [12, 3, 4]], // A5 … G5 F5
  [[0, 2, 8], [8, 3, 4], [12, 5, 4]], // D5 … F5 G5
  [[0, 8, 8], [8, 12, 4], [12, 10, 4]], // Bb5 … D6 Bb5  (Gm)
  [[0, 11, 10], [10, 7, 6]], // C#6 … A5  (A — the turnaround)
];

interface ShowdownRig { guitar: GainNode; lead: GainNode }

/** Distorted "guitar" bus and an echoing lead bus, built once per music instance. */
function showdownRig(m: BattleMusic): ShowdownRig {
  if (m.rig) return m.rig;
  const { ctx, bus } = m;
  const guitar = ctx.createGain();
  guitar.gain.value = 0.55;
  const drive = ctx.createWaveShaper();
  const curve = new Float32Array(1024);
  for (let i = 0; i < curve.length; i++) {
    const x = (i / (curve.length - 1)) * 2 - 1;
    curve[i] = ((3 + 40) * x * 20 * (Math.PI / 180)) / (Math.PI + 40 * Math.abs(x));
  }
  drive.curve = curve;
  drive.oversample = "2x";
  const cab = ctx.createBiquadFilter();
  cab.type = "lowpass";
  cab.frequency.value = 3400;
  cab.Q.value = 0.8;
  const level = ctx.createGain();
  level.gain.value = 0.32;
  guitar.connect(drive); drive.connect(cab); cab.connect(level); level.connect(bus);
  // Lead: dry plus a dotted-eighth echo.
  const lead = ctx.createGain();
  lead.gain.value = 1;
  const delay = ctx.createDelay(1);
  delay.delayTime.value = (60 / SD_BPM) * 0.75; // dotted eighth
  const feedback = ctx.createGain();
  feedback.gain.value = 0.32;
  const echo = ctx.createGain();
  echo.gain.value = 0.35;
  lead.connect(bus);
  lead.connect(delay); delay.connect(feedback); feedback.connect(delay); delay.connect(echo); echo.connect(bus);
  m.rig = { guitar, lead };
  return m.rig;
}

/** A singing lead note: detuned saw + square with delayed vibrato. */
function leadNote(ctx: AudioContext, out: AudioNode, t: number, freq: number, dur: number, vol: number) {
  const g = ctx.createGain();
  g.gain.setValueAtTime(0.0001, t);
  g.gain.linearRampToValueAtTime(vol, t + 0.015);
  g.gain.setValueAtTime(vol * 0.8, t + dur * 0.7);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  const f = ctx.createBiquadFilter();
  f.type = "lowpass";
  f.frequency.setValueAtTime(4200, t);
  const lfo = ctx.createOscillator();
  const depth = ctx.createGain();
  lfo.frequency.value = 6;
  depth.gain.setValueAtTime(0, t);
  depth.gain.linearRampToValueAtTime(freq * 0.012, t + Math.min(0.25, dur * 0.6));
  lfo.connect(depth);
  for (const [type, det, v] of [["sawtooth", -7, 1], ["square", 7, 0.5]] as const) {
    const o = ctx.createOscillator();
    o.type = type;
    o.frequency.setValueAtTime(freq, t);
    o.detune.value = det;
    depth.connect(o.frequency);
    const og = ctx.createGain();
    og.gain.value = v;
    o.connect(og); og.connect(f);
    o.start(t); o.stop(t + dur + 0.02);
  }
  f.connect(g); g.connect(out);
  lfo.start(t); lfo.stop(t + dur + 0.02);
}

/** Power chord (root, fifth, octave) into the distortion. */
function powerChord(ctx: AudioContext, rig: ShowdownRig, t: number, root: number, dur: number, vol: number) {
  for (const [mult, det] of [[1, -6], [1.5, 6], [2, 0]] as const)
    playTone(ctx, rig.guitar, t, { freq: root * 2 * mult, dur, type: "sawtooth", vol, attack: 0.003, detune: det });
}

function showdownStep(m: BattleMusic, step: number, t: number, len: number) {
  const { ctx, bus } = m;
  const rig = showdownRig(m);
  const s = step % 16, bar = Math.floor(step / 16) % 8, chordIx = bar % 4, lifted = bar >= 4;
  const root = SD_ROOTS[chordIx], triad = SD_TRIADS[chordIx];
  const fillBar = bar === 3 || bar === 7;

  // --- Drums: half-time. Kick on 1 (and a syncopated push), a massive snare on 3, ticking hats.
  const kick = s === 0 || s === 10 || (lifted && s === 6) || (fillBar && s === 14);
  if (kick) {
    playTone(ctx, bus, t, { freq: 120, slideTo: 36, dur: 0.38, type: "sine", vol: 0.62, attack: 0.002 });
    playTone(ctx, bus, t, { freq: 900, slideTo: 120, dur: 0.02, type: "square", vol: 0.035, attack: 0.001 });
  }
  if (s === 8) { // big room snare
    playNoise(ctx, bus, t, 0, 0.55, 0.26, "bandpass", 1800, 700);
    playTone(ctx, bus, t, { freq: 200, slideTo: 150, dur: 0.16, type: "triangle", vol: 0.22, attack: 0.001 });
  }
  if (s % 2 === 0 && s !== 8) playNoise(ctx, bus, t, 0, 0.04, s % 4 === 0 ? 0.03 : 0.018, "highpass", 8500); // tick
  if (fillBar && s >= 12) { // descending taiko fill into the next bar
    const f = [150, 125, 105, 88][s - 12];
    playTone(ctx, bus, t, { freq: f, slideTo: f * 0.7, dur: 0.3, type: "sine", vol: 0.34, attack: 0.002 });
    playNoise(ctx, bus, t, 0, 0.12, 0.08, "lowpass", 900);
  } else if (!lifted && (s === 4 || s === 14)) {
    playTone(ctx, bus, t, { freq: 82, slideTo: 60, dur: 0.45, type: "sine", vol: 0.26, attack: 0.002 }); // low taiko
  }
  if (s === 0 && (bar === 0 || bar === 4)) {
    playNoise(ctx, bus, t, 0, 2.6, 0.12, "highpass", 5000, 2500); // crash
    brass(ctx, bus, t, [triad[0] / 2, triad[0], triad[1], triad[2]], 0, len * 5, 0.032, 2800, 0.004); // orchestra hit
    playTone(ctx, bus, t, { freq: root * 2, slideTo: root * 1.5, dur: 0.9, type: "sine", vol: 0.34, attack: 0.002 }); // timpani
  }

  // --- Guitar: a ringing power chord each bar; muted chugs push the tension in bars 1–4.
  if (s === 0) powerChord(ctx, rig, t, root, len * 15, lifted ? 0.1 : 0.12);
  if (lifted && s === 8) powerChord(ctx, rig, t, root, len * 7.5, 0.07);
  if (!lifted && [3, 6, 7, 11, 12].includes(s)) playTone(ctx, rig.guitar, t, { freq: root * 2, dur: len * 0.55, type: "sawtooth", vol: 0.12, attack: 0.002 });

  // --- Bass: a sustained low root + sub.
  if (s === 0) {
    playTone(ctx, bus, t, { freq: root, dur: len * 15.5, type: "sawtooth", vol: 0.11, attack: 0.01, filterHz: 420 });
    playTone(ctx, bus, t, { freq: root / 2, dur: len * 15.5, type: "sine", vol: 0.2, attack: 0.02 });
  }

  // --- Choir pad on every bar; brass swells into the turnaround.
  if (s === 0) for (const f of triad) {
    playTone(ctx, bus, t, { freq: f, dur: len * 16, type: "sine", vol: 0.034, attack: len * 4, detune: -9 });
    playTone(ctx, bus, t, { freq: f * 2, dur: len * 16, type: "triangle", vol: lifted ? 0.012 : 0.008, attack: len * 6, detune: 8 });
  }
  if (fillBar && s === 0) brass(ctx, bus, t, [triad[0] / 2, triad[0], triad[2]], 0, len * 16, 0.02, 1600, len * 12); // swell

  // --- Lead: a slow wailing melody in bars 5–8; a lonely bell motif in bars 1–4.
  if (lifted) {
    const note = SD_LEAD[chordIx].find(([at]) => at === s);
    if (note) leadNote(ctx, rig.lead, t, D5 * Math.pow(2, note[1] / 12), len * note[2] * 0.97, 0.055);
  } else if (s === 0 || s === 6 || s === 12) {
    const bell = [triad[2] * 2, triad[1] * 2, triad[0] * 2][s / 6];
    playTone(ctx, bus, t, { freq: bell, dur: len * 5, type: "triangle", vol: 0.022, attack: 0.003 });
    playTone(ctx, bus, t, { freq: bell * 2.01, dur: len * 2, type: "sine", vol: 0.008, attack: 0.003 });
  }
  if (bar === 7 && s === 0) playNoise(ctx, bus, t, 0, len * 16, 0.06, "bandpass", 250, 6000); // riser
}

function musicStep(m: BattleMusic, step: number, t: number, len: number) {
  const { ctx, bus } = m;
  const s = step % 16, bar = Math.floor(step / 16) % 4, phrase = Math.floor(step / 64) % 2;
  const root = MUSIC_ROOTS[bar], chord = MUSIC_CHORDS[bar];
  // Drums: taiko-style kick pattern, snare backbeat, driving hats.
  const kicks = [0, 6, 8, 10];
  if (kicks.includes(s)) {
    playTone(ctx, bus, t, { freq: 150, slideTo: 44, dur: 0.2, type: "sine", vol: 0.55, attack: 0.002 });
    playTone(ctx, bus, t, { freq: 900, slideTo: 120, dur: 0.02, type: "square", vol: 0.05, attack: 0.001 });
  }
  if (s === 4 || s === 12) {
    playNoise(ctx, bus, t, 0, 0.16, 0.22, "bandpass", 2000, 900);
    playTone(ctx, bus, t, { freq: 220, slideTo: 150, dur: 0.09, type: "triangle", vol: 0.16, attack: 0.001 });
  }
  if (s % 2 === 0) playNoise(ctx, bus, t, 0, s % 4 === 2 ? 0.06 : 0.025, s % 4 === 2 ? 0.05 : 0.03, "highpass", 7600);
  // Tom fill to close every loop.
  if (bar === 3 && s >= 12) playTone(ctx, bus, t, { freq: 180 - (s - 12) * 26, slideTo: 70, dur: 0.16, type: "sine", vol: 0.3, attack: 0.002 });
  if (step % 64 === 0) playNoise(ctx, bus, t, 0, 1.1, 0.05, "highpass", 5600, 3400);
  // Galloping bass ostinato: root-root-root-octave.
  const bassHits = [0, 2, 3, 4, 6, 8, 10, 11, 12, 14];
  if (bassHits.includes(s)) {
    const octave = s === 4 || s === 12;
    playTone(ctx, bus, t, { freq: root * (octave ? 2 : 1), dur: len * 1.7, type: "sawtooth", vol: 0.13, attack: 0.004, filterHz: 700 });
    if (s === 0 || s === 8) playTone(ctx, bus, t, { freq: root / 2, dur: len * 6, type: "sine", vol: 0.2, attack: 0.01 });
  }
  // Syncopated brass stabs.
  const stabs: Record<number, number> = { 0: 3, 3: 1.2, 6: 1.2, 10: 2, 13: 1.2 };
  if (stabs[s]) brass(ctx, bus, t, chord, 0, len * stabs[s], 0.022, 2000, 0.006);
  // 16th-note arpeggio sparkle up top.
  const arp = [0, 1, 2, 1, 0, 2, 1, 2];
  if (phrase === 0 || s % 2 === 0) playTone(ctx, bus, t, { freq: chord[arp[s % 8]] * 2, dur: len * 0.8, type: "square", vol: 0.014, attack: 0.002, filterHz: 3400 });
  // Lead hook on the second phrase.
  if (phrase === 1) {
    const note = HOOK[bar][s];
    if (note !== null) {
      playTone(ctx, bus, t, { freq: semis(note), dur: len * 1.9, type: "sawtooth", vol: 0.04, attack: 0.01, filterHz: 3000, detune: -6 });
      playTone(ctx, bus, t, { freq: semis(note), dur: len * 1.9, type: "square", vol: 0.02, attack: 0.01, filterHz: 2400, detune: 6 });
    }
  }
}

/**
 * Starts the looping ranked fight theme (procedural, 144 BPM). Returns a stop function that fades it out.
 * The theme runs on its own bus under the master volume, so muting silences it too.
 */
export function startBattleMusic(): () => void {
  const a = getAudio();
  if (!a) return () => undefined;
  const { ctx, out } = a;
  battleMusic?.bus.gain.setTargetAtTime(0.0001, ctx.currentTime, 0.1);
  const bus = ctx.createGain();
  bus.gain.setValueAtTime(0.0001, ctx.currentTime);
  bus.gain.exponentialRampToValueAtTime(MUSIC_LEVEL, ctx.currentTime + 1.4);
  const tone = ctx.createBiquadFilter();
  tone.type = "lowpass";
  tone.frequency.value = 5200;
  bus.connect(tone);
  tone.connect(out);
  const music: BattleMusic = { ctx, bus, tone, intensity: 0, step: 0, next: ctx.currentTime + 0.08 };
  battleMusic = music;

  let stopped = false;
  const timer = window.setInterval(() => {
    if (stopped || ctx.state === "closed") return;
    if (music.next < ctx.currentTime) music.next = ctx.currentTime + 0.02;
    while (music.next < ctx.currentTime + 0.16) {
      const len = 60 / (music.intensity ? SD_BPM : FIGHT_BPM) / 4;
      if (music.intensity) showdownStep(music, music.step, music.next, len);
      else musicStep(music, music.step, music.next, len);
      music.next += len;
      music.step++;
    }
  }, 25);

  return () => {
    if (stopped) return;
    stopped = true;
    window.clearInterval(timer);
    const now = ctx.currentTime;
    bus.gain.cancelScheduledValues(now);
    bus.gain.setTargetAtTime(0.0001, now, 0.35);
    window.setTimeout(() => { bus.disconnect(); music.rig?.guitar.disconnect(); music.rig?.lead.disconnect(); }, 2500);
    if (battleMusic === music) battleMusic = null;
  };
}

/** 0 = the fight theme, 1 = the Showdown theme (faster, heavier, its own key). Switching restarts the phrase. */
export function setBattleMusicIntensity(level: 0 | 1): void {
  const m = battleMusic;
  if (!m || m.intensity === level) return;
  m.intensity = level;
  m.step = 0;
  m.tone.frequency.setTargetAtTime(level ? 9000 : 5200, m.ctx.currentTime, 0.2);
  if (level) {
    // Slam into the Showdown theme.
    const t = Math.max(m.next, m.ctx.currentTime);
    playTone(m.ctx, m.bus, t, { freq: 70, slideTo: 30, dur: 0.9, type: "sine", vol: 0.5, attack: 0.002 });
    playNoise(m.ctx, m.bus, t, 0, 1.4, 0.12, "highpass", 5000, 2600);
  }
}

/** Briefly dips the music so a big moment (KO, Showdown stinger) cuts through. */
export function duckBattleMusic(seconds = 1.4): void {
  const m = battleMusic;
  if (!m) return;
  const now = m.ctx.currentTime;
  m.bus.gain.cancelScheduledValues(now);
  m.bus.gain.setTargetAtTime(MUSIC_LEVEL * 0.3, now, 0.05);
  m.bus.gain.setTargetAtTime(MUSIC_LEVEL, now + seconds, 0.3);
}

/** Matchmaking search: a soft sonar ping with a faint echo. */
export function playSonar(): void {
  const a = getAudio();
  if (!a) return;
  const t = a.ctx.currentTime;
  playTone(a.ctx, a.out, t, { freq: 1180, slideTo: 1040, dur: 0.5, type: "sine", vol: 0.05, attack: 0.004 });
  playTone(a.ctx, a.out, t, { freq: 1180, slideTo: 1040, start: 0.32, dur: 0.45, type: "sine", vol: 0.018 });
}

/** Opening the lobby search: anchor chain rattle and a horn blast. */
export function playQueueHorn(): void {
  const a = getAudio();
  if (!a) return;
  const t = a.ctx.currentTime;
  playNoise(a.ctx, a.out, t, 0, 0.35, 0.05, "bandpass", 2400, 900);
  playTone(a.ctx, a.out, t, { freq: 146.8, start: 0.12, dur: 0.7, type: "sawtooth", vol: 0.09, attack: 0.05, filterHz: 900 });
  playTone(a.ctx, a.out, t, { freq: 220, start: 0.12, dur: 0.7, type: "sawtooth", vol: 0.05, attack: 0.05, filterHz: 900 });
}

/**
 * Level 4 (Common) Drown finisher: knocked overboard over the ship rail -> big ocean plunge into
 * the battle sea -> frantic surface thrashing sloshes -> muffled sink & rising air bubbles.
 */
export function playDrownFinish(): void {
  const a = arena();
  if (!a) return;
  const { ctx, out, wet, t } = a;
  // 0.02s: Knocked overboard off the deck rail + brief air whoosh.
  playTone(ctx, out, t, { freq: 165, slideTo: 62, start: 0.01, dur: 0.14, type: "triangle", vol: 0.32, attack: 0.002 });
  whoosh(ctx, out, t, 0.04, 0.28, 0.16);
  // 0.34s: Heavy body plunge into the sea behind the ship + foaming splash.
  impact(ctx, out, wet, t, 0.75, 0.34);
  playTone(ctx, out, t, { freq: 118, slideTo: 34, start: 0.34, dur: 0.42, type: "sine", vol: 0.42, attack: 0.004 });
  playNoise(ctx, out, t, 0.33, 0.52, 0.28, "bandpass", 2300, 320);
  playNoise(ctx, wet, t, 0.35, 0.72, 0.2, "lowpass", 2800, 240);
  // 0.78s & 1.12s: Frantic surface thrashing sloshes in the sea.
  playNoise(ctx, pan(ctx, out, -0.35), t, 0.78, 0.28, 0.16, "bandpass", 1550, 520);
  playNoise(ctx, pan(ctx, out, 0.35), t, 1.12, 0.28, 0.15, "bandpass", 1350, 460);
  // 1.48s–2.42s: Underwater undertow + resonant rising air bubbles ("bloop-glug").
  playNoise(ctx, wet, t, 1.45, 1.0, 0.11, "lowpass", 440, 110);
  const bubbles: [number, number, number][] = [
    [1.48, 240, 540],
    [1.62, 300, 660],
    [1.77, 225, 500],
    [1.92, 350, 780],
    [2.08, 275, 610],
    [2.24, 395, 860],
    [2.38, 320, 720],
  ];
  for (const [at, f0, f1] of bubbles) {
    playTone(ctx, wet, t, { freq: f0, slideTo: f1, start: at, dur: 0.11, type: "sine", vol: 0.095, attack: 0.005 });
  }
}

/**
 * Level 18 (Rare) Walk the Plank finisher: gleaming cutlass prod -> 3 wooden boot steps & creaking plank ->
 * tumbling air whistle -> massive splash into the battle sea.
 */
export function playPlankFinish(): void {
  const a = arena();
  if (!a) return;
  const { ctx, out, wet, t } = a;
  // 0.02s: Pirate cutlass "shing!" prod.
  metal(ctx, out, t, 1318.5, 0.01, 0.48, 0.085);
  playTone(ctx, out, t, { freq: 2400, slideTo: 4200, start: 0.02, dur: 0.18, type: "sine", vol: 0.045 });
  // 0.24s, 0.56s, 0.88s: Boot thuds + strained oak plank creaks.
  for (const [stepAt, pitch] of [[0.24, 132], [0.56, 120], [0.88, 108]] as const) {
    playTone(ctx, out, t, { freq: pitch, slideTo: 48, start: stepAt, dur: 0.11, type: "sine", vol: 0.26, attack: 0.002 });
    playNoise(ctx, out, t, stepAt + 0.03, 0.18, 0.08, "bandpass", 540, 260);
    playTone(ctx, out, t, { freq: pitch * 1.9, slideTo: pitch * 1.42, start: stepAt + 0.04, dur: 0.16, type: "sawtooth", vol: 0.035, filterHz: 700 });
  }
  // 1.18s: Plank spring-back snap + accelerating freefall air whistle.
  playTone(ctx, out, t, { freq: 195, slideTo: 330, start: 1.18, dur: 0.12, type: "triangle", vol: 0.12 });
  playTone(ctx, wet, t, { freq: 740, slideTo: 185, start: 1.18, dur: 0.44, type: "sine", vol: 0.075, attack: 0.015 });
  whoosh(ctx, out, t, 1.18, 0.44, 0.18);
  // 1.62s: Heavy plunge into the battle sea + foaming spray + bubbles.
  impact(ctx, out, wet, t, 0.95, 1.62);
  playNoise(ctx, out, t, 1.62, 0.65, 0.28, "bandpass", 2400, 280);
  playNoise(ctx, wet, t, 1.64, 0.88, 0.21, "lowpass", 2800, 200);
  for (const [at, f0, f1] of [[1.98, 260, 580], [2.16, 325, 710], [2.34, 285, 640]] as const) {
    playTone(ctx, wet, t, { freq: f0, slideTo: f1, start: at, dur: 0.11, type: "sine", vol: 0.085 });
  }
}

/** Afro Luffy's boxing finisher: triple bell, stance change, flurry and knockout. */
export function playBoxingFinish(): void {
  const a = arena();
  if (!a) return;
  const { ctx, out, wet, t } = a;
  // Stadium spotlight snap + ringside crowd swell as the boxing arena spawns.
  playTone(ctx, out, t, { freq: 145, slideTo: 58, start: 0.005, dur: 0.14, type: "triangle", vol: 0.18, attack: 0.002 });
  playNoise(ctx, wet, t, 0.01, 0.52, 0.055, "bandpass", 960, 620);
  // Three distinct rings BEFORE any punch or wind-up.
  for (const at of [0.03, 0.18, 0.33]) {
    metal(ctx, out, t, 1047, at, 0.65, 0.115, [1, 2.01, 2.83, 4.18]);
    metal(ctx, wet, t, 1047, at, 0.85, 0.06, [1, 2.01, 2.83]);
    playNoise(ctx, out, t, at, 0.025, 0.05, "highpass", 4200, 2500);
  }
  whoosh(ctx, out, t, 0.55, 0.32, 0.18);
  // Short foot plants ground the approach before the hands start firing.
  playNoise(ctx, out, t, 0.64, 0.045, 0.045, "lowpass", 700, 250);
  playNoise(ctx, out, t, 0.86, 0.055, 0.065, "lowpass", 700, 250);
  // The cross hits harder than the jab; all impacts line up with the glove and recoil.
  for (const [at, pitch, force] of [[1.14, 550, 0.42], [1.28, 620, 0.62], [1.42, 710, 0.52], [1.56, 780, 0.72], [1.70, 845, 0.52], [1.84, 915, 0.78]] as const) {
    whoosh(ctx, out, t, at - 0.11, 0.13, 0.16);
    impact(ctx, out, wet, t, force, at);
    playTone(ctx, out, t, { freq: pitch, slideTo: 125, start: at, dur: 0.09, type: "square", vol: 0.08, filterHz: 2300 });
  }
  // Wind up with the whole body, then land the knockout uppercut.
  riseTone(ctx, out, t, 2.00, 0.25, 130, 580, 0.085, "sawtooth", 1900);
  whoosh(ctx, out, t, 2.21, 0.19, 0.25);
  impact(ctx, out, wet, t, 1.5, 2.34);
  crash(ctx, out, wet, t, 2.34, 0.13, 1.0);
  playTone(ctx, out, t, { freq: 90, slideTo: 26, start: 2.34, dur: 0.8, type: "sine", vol: 0.38, attack: 0.002 });
  // Roaring championship arena crowd cheer after the K.O. lands on the canvas.
  playNoise(ctx, wet, t, 2.42, 1.45, 0.11, "bandpass", 1180, 720);
  playNoise(ctx, out, t, 2.46, 1.10, 0.06, "bandpass", 1640, 960);
  playNoise(ctx, wet, t, 3.15, 0.52, 0.12, "lowpass", 1000, 180);
}

let hakiDriveCurve: Float32Array<ArrayBuffer> | null = null;
function getHakiDriveCurve(): Float32Array<ArrayBuffer> {
  if (hakiDriveCurve) return hakiDriveCurve;
  const n = 1024;
  const curve = new Float32Array(new ArrayBuffer(n * 4));
  const k = 14;
  for (let i = 0; i < n; i++) {
    const x = (i * 2) / (n - 1) - 1;
    curve[i] = Math.tanh(x * k) / Math.tanh(k);
  }
  hakiDriveCurve = curve;
  return curve;
}

/**
 * Iconic One Piece Busoshoku Koka ("BWOOOOM-VWING-SHING!!") FM liquid-obsidian hardening synth:
 * inharmonic FM bell-warp + sweeping high-Q resonant filter + forged-anvil metallic lock!
 */
function busoshokuKokaWarp(ctx: AudioContext, out: AudioNode, wet: AudioNode, t0: number, at: number) {
  const start = t0 + at;
  const dur = 0.56;
  const end = start + dur;

  const carrier = ctx.createOscillator();
  const mod = ctx.createOscillator();
  const modGain = ctx.createGain();
  const res = ctx.createBiquadFilter();
  const drive = ctx.createWaveShaper();
  const gain = ctx.createGain();

  carrier.type = "triangle";
  carrier.frequency.setValueAtTime(165, start);
  carrier.frequency.exponentialRampToValueAtTime(460, start + 0.11);
  carrier.frequency.exponentialRampToValueAtTime(235, end);

  mod.type = "sine";
  mod.frequency.setValueAtTime(462, start);
  mod.frequency.exponentialRampToValueAtTime(1180, start + 0.11);
  mod.frequency.exponentialRampToValueAtTime(520, end);

  modGain.gain.setValueAtTime(420, start);
  modGain.gain.exponentialRampToValueAtTime(34, end);

  res.type = "bandpass";
  res.Q.setValueAtTime(6.2, start);
  res.frequency.setValueAtTime(360, start);
  res.frequency.exponentialRampToValueAtTime(2650, start + 0.12);
  res.frequency.exponentialRampToValueAtTime(740, end);

  drive.curve = getHakiDriveCurve();
  drive.oversample = "2x";

  gain.gain.setValueAtTime(0.0001, start);
  gain.gain.linearRampToValueAtTime(0.24, start + 0.025);
  gain.gain.setValueAtTime(0.22, start + 0.16);
  gain.gain.exponentialRampToValueAtTime(0.0001, end);

  mod.connect(modGain);
  modGain.connect(carrier.frequency);
  carrier.connect(res);
  res.connect(drive);
  drive.connect(gain);
  gain.connect(out);
  gain.connect(wet);

  mod.start(start);
  carrier.start(start);
  mod.stop(end + 0.03);
  carrier.stop(end + 0.03);
}

/**
 * Screaming 3,500-RPM spinning Black Drill Meteor turbine (`2.02s -> 2.66s`):
 * LFO-chopped dual detuned rotor oscillators + sweeping StereoPanner + re-entry Doppler whistle!
 */
function drillTurbineDive(
  ctx: AudioContext,
  out: AudioNode,
  wet: AudioNode,
  t0: number,
  at: number,
  dur: number,
  fromPan: number,
  toPan: number,
) {
  const start = t0 + at;
  const end = start + dur;

  // Dynamic stereo panner sweeping diagonally from sky apex straight into the opponent!
  let dest: AudioNode = out;
  if (typeof ctx.createStereoPanner === "function") {
    const sp = ctx.createStereoPanner();
    sp.pan.setValueAtTime(fromPan, start);
    sp.pan.linearRampToValueAtTime(toPan, end);
    sp.connect(out);
    dest = sp;
  }

  // Rotor filter + LFO-modulated chopper VCA ("VRRRR-ZRRRR-WRRRRRRRRR!!")
  const bp = ctx.createBiquadFilter();
  bp.type = "bandpass";
  bp.Q.setValueAtTime(4.2, start);
  bp.frequency.setValueAtTime(720, start);
  bp.frequency.exponentialRampToValueAtTime(3600, end);

  const chop = ctx.createGain();
  chop.gain.setValueAtTime(0.18, start);
  const lfo = ctx.createOscillator();
  const lfoDepth = ctx.createGain();
  lfo.type = "sawtooth";
  lfo.frequency.setValueAtTime(28, start);
  lfo.frequency.exponentialRampToValueAtTime(64, end);
  lfoDepth.gain.setValueAtTime(0.14, start);
  lfo.connect(lfoDepth);
  lfoDepth.connect(chop.gain);

  const env = ctx.createGain();
  env.gain.setValueAtTime(0.0001, start);
  env.gain.linearRampToValueAtTime(0.85, start + 0.08);
  env.gain.exponentialRampToValueAtTime(1.15, end - 0.02);
  env.gain.linearRampToValueAtTime(0.0001, end + 0.03);

  for (const [oscType, det, f0, f1] of [
    ["sawtooth", -14, 210, 940],
    ["sawtooth", 14, 214, 960],
    ["square", 0, 420, 1880],
  ] as const) {
    const o = ctx.createOscillator();
    o.type = oscType;
    o.detune.setValueAtTime(det, start);
    o.frequency.setValueAtTime(f0, start);
    o.frequency.exponentialRampToValueAtTime(f1, end);
    o.connect(bp);
    o.start(start);
    o.stop(end + 0.04);
  }

  bp.connect(chop);
  chop.connect(env);
  env.connect(dest);
  env.connect(wet);
  lfo.start(start);
  lfo.stop(end + 0.04);

  // High-altitude atmospheric re-entry Doppler meteor scream!
  playTone(ctx, dest, t0, { freq: 2780, slideTo: 310, start: at, dur, type: "sine", vol: 0.14, attack: 0.015 });
  playTone(ctx, wet, t0, { freq: 1390, slideTo: 195, start: at + 0.02, dur: dur - 0.02, type: "triangle", vol: 0.1, attack: 0.02 });
  whoosh(ctx, dest, t0, at, dur, 0.34, false);
  playNoise(ctx, dest, t0, at + 0.08, dur - 0.06, 0.18, "highpass", 4200, 1800);
}

/**
 * Waveshaper-saturated anime bass drop (`120Hz -> 21Hz`): generates warm 2nd/3rd harmonics so
 * the seismic impact shakes big subwoofers AND punches fiercely on small laptop/phone speakers!
 */
function seismicKokusenDrop(ctx: AudioContext, out: AudioNode, t0: number, at: number, dur: number, vol: number) {
  const start = t0 + at;
  const end = start + dur;
  const sub = ctx.createOscillator();
  const harm = ctx.createOscillator();
  const drive = ctx.createWaveShaper();
  const lp = ctx.createBiquadFilter();
  const gain = ctx.createGain();

  sub.type = "sine";
  sub.frequency.setValueAtTime(124, start);
  sub.frequency.exponentialRampToValueAtTime(21, end);

  harm.type = "triangle";
  harm.frequency.setValueAtTime(248, start);
  harm.frequency.exponentialRampToValueAtTime(42, end);
  const harmGain = ctx.createGain();
  harmGain.gain.setValueAtTime(0.42, start);
  harmGain.gain.exponentialRampToValueAtTime(0.08, end);

  drive.curve = getHakiDriveCurve();
  drive.oversample = "2x";
  lp.type = "lowpass";
  lp.frequency.setValueAtTime(460, start);
  lp.frequency.exponentialRampToValueAtTime(95, end);

  gain.gain.setValueAtTime(0.0001, start);
  gain.gain.linearRampToValueAtTime(vol, start + 0.004);
  gain.gain.exponentialRampToValueAtTime(0.0001, end);

  sub.connect(drive);
  harm.connect(harmGain);
  harmGain.connect(drive);
  drive.connect(lp);
  lp.connect(gain);
  gain.connect(out);

  sub.start(start);
  harm.start(start);
  sub.stop(end + 0.03);
  harm.stop(end + 0.03);
}

/**
 * Mythic Don Chinjao ("Black Drill Meteor" / Kiri Kugi) 5-Act Cinematic Finisher SFX:
 * Stereo-imaged across the stage (`targetSide = "right"` sweeps Left -> Sky -> Right;
 * `targetSide = "left"` mirrors Right -> Sky -> Left!).
 *
 * - Act I  (0.01s–1.05s): Conqueror's Haki pressure growl + FM liquid-metal Busoshoku Koka black hardening!
 * - Act II (1.12s–1.94s): Ice-cracking Hasshoken sky-rocket launch + storm-cloud thunder & reticle lock!
 * - Act III(2.02s–2.66s): Screaming 3,500-RPM LFO-chopped drill turbine & Doppler meteor dive!
 * - Act IV (2.66s–3.03s): Direct drill-pierce slam + 7 accelerating armor-piercing sparks + 50ms vacuum drop!
 * - Act V  (3.04s–4.60s): Continent-splitting Kokusen detonation, Jewel Ice shatter, treasure chimes & roar!
 */
export function playChinjaoDrillFinish(targetSide: "left" | "right" = "right"): void {
  const a = getAudio();
  if (!a) return;

  const schedule = () => {
    const env = arena();
    if (!env) return;
    const { ctx, out, wet, t } = env;
    const dir = targetSide === "right" ? 1 : -1;
    const originNode = pan(ctx, out, -0.62 * dir);
    const apexNode = pan(ctx, out, -0.08 * dir);
    const targetNode = pan(ctx, out, 0.68 * dir);

    // =====================================================================
    // ACT I (0.01s–1.05s): CONQUEROR'S AWAKENING & BUSOSHOKU KOKA HARDENING
    // =====================================================================
    braam(ctx, originNode, wet, t, 0.01, [41.2, 61.74, 82.41, 123.47], 1.04, 0.052, 1080);
    growl(ctx, originNode, t, 0.02, 0.96, 41.2, 0.16);
    // Kung-fu horse-stance cloth whip & heavy boot plant
    whoosh(ctx, originNode, t, 0.06, 0.22, 0.16, false);
    taiko(ctx, originNode, t, 0.12, 0.42, 0.88);
    // Rising internal Haki coil leading into Koka hardening at 0.48s
    swell(ctx, originNode, t, 0.18, 0.30, 0.18, 320, 3400);

    // 0.46s–0.96s: Iconic One Piece FM Liquid-Metal Busoshoku Koka ("BWOOOOM-VWING-SHING!!")
    busoshokuKokaWarp(ctx, originNode, wet, t, 0.46);
    metal(ctx, originNode, t, 392, 0.49, 0.78, 0.15, [1, 1.48, 2.19, 3.41]);
    metal(ctx, wet, t, 784, 0.50, 0.92, 0.09, [1, 1.73, 2.62]);
    // Crisp specular drill-tip star glint ("TING!") synced to .rk-chinjao-koka-glint at 0.48s
    metal(ctx, wet, t, 2637.02, 0.49, 0.55, 0.075, [1, 1.5, 2.02]);
    playTone(ctx, originNode, t, { freq: 340, slideTo: 58, start: 0.49, dur: 0.26, type: "sawtooth", vol: 0.24, attack: 0.002, filterHz: 1950 });
    // Crackling crimson-black Haki static lightning arcs around the blackened drill!
    for (const [at, p] of [[0.51, 1.25], [0.62, 0.95], [0.74, 1.38], [0.88, 1.12]] as const) {
      zap(ctx, originNode, t, at, 0.15, p);
    }

    // =====================================================================
    // ACT II (1.12s–1.96s): SUPERSONIC SKY-ROCKET LAUNCH & APEX TARGET LOCK
    // =====================================================================
    impact(ctx, originNode, wet, t, 1.45, 1.12);
    taiko(ctx, originNode, t, 1.12, 0.52, 0.78);
    shatter(ctx, originNode, wet, t, 1.12, 0.09); // Hairline ice-floor fracture under launch stomp!
    seismicKokusenDrop(ctx, originNode, t, 1.12, 0.46, 0.34);
    whoosh(ctx, originNode, t, 1.12, 0.60, 0.34, true);
    riseTone(ctx, apexNode, t, 1.13, 0.60, 155, 1920, 0.14, "sawtooth", 3800);
    shepard(ctx, wet, t, 1.13, 0.60, 146.83, 0.055);
    // 3 rapid Mach shock-ring sonic pops climbing the launch pillar!
    for (const [at, f] of [[1.18, 520], [1.31, 780], [1.45, 1140]] as const) {
      playNoise(ctx, apexNode, t, at, 0.07, 0.18, "bandpass", f * 2.2, f * 0.8);
      playTone(ctx, apexNode, t, { freq: f, slideTo: f * 0.42, start: at, dur: 0.065, type: "triangle", vol: 0.12, attack: 0.002 });
    }

    // 1.70s: Punching into the black storm clouds — thunderclap + Conqueror's Star ping + reticle lock!
    thunder(ctx, apexNode, wet, t, 1.70, 0.24);
    metal(ctx, apexNode, t, 1760, 1.72, 0.65, 0.11, [1, 1.5, 2.02, 3.01]);
    playTone(ctx, wet, t, { freq: 3520, slideTo: 5274, start: 1.72, dur: 0.28, type: "sine", vol: 0.075, attack: 0.003 });
    // Tactical crimson target-reticle double lock-on pulse beneath the opponent's feet!
    playTone(ctx, targetNode, t, { freq: 1318.51, start: 1.80, dur: 0.075, type: "square", vol: 0.055, attack: 0.002, filterHz: 3600 });
    playTone(ctx, targetNode, t, { freq: 1760.0, start: 1.90, dur: 0.095, type: "square", vol: 0.07, attack: 0.002, filterHz: 4200 });

    // =====================================================================
    // ACT III (2.02s–2.66s): SCREAMING 3,500-RPM BLACK DRILL METEOR DIVE
    // =====================================================================
    drillTurbineDive(ctx, out, wet, t, 2.02, 0.64, -0.08 * dir, 0.68 * dir);

    // =====================================================================
    // ACT IV (2.66s–3.035s): ARMOR-PIERCING DRILL IMPACT, 7-HIT GRIND & VACUUM
    // =====================================================================
    impact(ctx, targetNode, wet, t, 1.85, 2.66);
    crash(ctx, targetNode, wet, t, 2.66, 0.19, 1.85);
    seismicKokusenDrop(ctx, targetNode, t, 2.66, 0.68, 0.44);
    zap(ctx, targetNode, t, 2.665, 0.24, 0.85);

    // 7 accelerating high-RPM armor-piercing drill-bore bites ("KIRI-KIRI-KIRI-KIRI-KIRI!!")
    const grindHits = [
      [2.705, 680, 1120],
      [2.750, 770, 1260],
      [2.795, 870, 1420],
      [2.838, 980, 1580],
      [2.880, 1110, 1760],
      [2.920, 1260, 1960],
      [2.958, 1440, 2220],
    ] as const;
    for (const [at, sawHz, sparkHz] of grindHits) {
      impact(ctx, targetNode, wet, t, 0.62, at);
      playTone(ctx, targetNode, t, { freq: sawHz, slideTo: 175, start: at, dur: 0.052, type: "sawtooth", vol: 0.14, attack: 0.001, filterHz: 3800 });
      metal(ctx, targetNode, t, sparkHz, at, 0.14, 0.075, [1, 1.62, 2.43]);
      playNoise(ctx, targetNode, t, at, 0.042, 0.19, "highpass", 4400, 2100);
    }
    zap(ctx, pan(ctx, out, 0.4 * dir), t, 2.78, 0.18, 1.15);
    zap(ctx, pan(ctx, out, 0.85 * dir), t, 2.90, 0.20, 1.35);

    // 2.985s–3.035s: Classic One Piece / Fire Force 50ms reverse-suction vacuum gasp before detonation!
    playNoise(ctx, targetNode, t, 2.985, 0.048, 0.22, "bandpass", 3600, 160);
    playTone(ctx, targetNode, t, { freq: 580, slideTo: 72, start: 2.985, dur: 0.048, type: "sine", vol: 0.22, attack: 0.002 });

    // =====================================================================
    // ACT V (3.04s–4.60s): "KIRI KUGI!!" CONTINENT-SPLITTING KOKUSEN & ICE RIFT
    // =====================================================================
    impact(ctx, targetNode, wet, t, 2.0, 3.04);
    impact(ctx, out, wet, t, 1.5, 3.07);
    seismicKokusenDrop(ctx, out, t, 3.04, 1.35, 0.52);
    thunder(ctx, out, wet, t, 3.04, 0.28);
    crash(ctx, out, wet, t, 3.04, 0.20, 2.35);
    braam(ctx, out, wet, t, 3.04, [36.71, 55, 73.42, 110, 146.83], 1.45, 0.058, 1650);

    // Stereo-whipping black-crimson Kokusen Haki lightning bolts ripping across both speakers!
    for (const [at, p, pitch] of [
      [3.045, -0.78, 0.92],
      [3.095, 0.82, 1.18],
      [3.160, -0.45, 1.35],
      [3.230, 0.62, 1.05],
    ] as const) {
      zap(ctx, pan(ctx, out, p * dir), t, at, 0.22, pitch);
    }

    // Jewel Ice Continent splitting open: tectonic glacier groan + shattering ice boulders + golden treasure chimes!
    growl(ctx, targetNode, t, 3.08, 0.92, 46.25, 0.17);
    shatter(ctx, targetNode, wet, t, 3.06, 0.22);
    shatter(ctx, pan(ctx, out, 0.35 * dir), wet, t, 3.18, 0.14);
    coins(ctx, wet, t, 3.16, 18, 0.85, 0.042, 12); // Happo Navy's buried golden treasure vault glinting!
    for (const [at, f] of [[3.10, 2093], [3.18, 2637.02], [3.27, 3135.96], [3.38, 3951.07]] as const) {
      metal(ctx, wet, t, f, at, 0.72, 0.068, [1, 1.34, 2.04]);
    }

    // 3.70s: Grandmaster vault landing back on origin + Happo Navy heroic fifth roar stinger!
    taiko(ctx, originNode, t, 3.70, 0.44, 0.92);
    playNoise(ctx, originNode, t, 3.70, 0.08, 0.10, "lowpass", 950, 260);
    brass(ctx, out, t, [146.83, 220, 293.66, 440], 3.70, 0.72, 0.042, 2600, 0.015);
    choir(ctx, out, wet, t, [146.83, 293.66, 369.99, 440], 3.70, 0.78, 0.032, 0.08);
  };

  if (a.ctx.state === "running") {
    schedule();
  } else {
    void a.ctx.resume().then(schedule).catch(() => undefined);
  }
}

/**
 * Level 24 (Legendary) Cannon Shot finisher: heavy iron cannon rolls out & stuffs foe into muzzle ->
 * crackling gunpowder fuse sizzle -> earth-shattering broadside BOOM -> Doppler sky whistle -> distant star TING!
 */
export function playCannonFinish(): void {
  const a = arena();
  if (!a) return;
  const { ctx, out, wet, t } = a;
  // 0.02s: Wheeled oak carriage roll + cast-iron barrel clank as foe is stuffed inside.
  playNoise(ctx, out, t, 0.01, 0.22, 0.14, "lowpass", 620, 180);
  metal(ctx, out, t, 440, 0.12, 0.32, 0.08, [1, 1.58, 2.34]);
  playTone(ctx, out, t, { freq: 180, slideTo: 68, start: 0.18, dur: 0.16, type: "triangle", vol: 0.32, attack: 0.003 });
  playTone(ctx, out, t, { freq: 110, slideTo: 195, start: 0.3, dur: 0.12, type: "sine", vol: 0.16 });
  // 0.44s–1.05s: Burning gunpowder fuse sizzle + rising barrel pressure whine.
  playNoise(ctx, out, t, 0.44, 0.62, 0.15, "bandpass", 5200, 2800);
  playNoise(ctx, out, t, 0.46, 0.6, 0.09, "highpass", 6500, 3800);
  riseTone(ctx, out, t, 0.46, 0.6, 95, 290, 0.12, "sawtooth", 900);
  // 1.08s: COLOSSAL PIRATE CANNON BLAST + shockwave + carriage recoil rattle!
  impact(ctx, out, wet, t, 1.65, 1.08);
  crash(ctx, out, wet, t, 1.08, 0.16, 1.9);
  playTone(ctx, out, t, { freq: 108, slideTo: 22, start: 1.08, dur: 0.95, type: "sine", vol: 0.48, attack: 0.002 });
  playNoise(ctx, out, t, 1.08, 0.72, 0.34, "lowpass", 2600, 140);
  playNoise(ctx, wet, t, 1.1, 1.1, 0.22, "bandpass", 1400, 180);
  // 1.14s–2.22s: Classic Doppler whistling sky launch screaming into the distant horizon!
  playTone(ctx, wet, t, { freq: 1620, slideTo: 280, start: 1.14, dur: 1.08, type: "sine", vol: 0.11, attack: 0.02 });
  playTone(ctx, out, t, { freq: 810, slideTo: 140, start: 1.14, dur: 1.04, type: "triangle", vol: 0.05, attack: 0.02 });
  whoosh(ctx, out, t, 1.12, 0.75, 0.22);
  // 2.28s: Crisp crystalline distant horizon star-twinkle ("TING!").
  metal(ctx, wet, t, 2637.02, 2.28, 0.85, 0.085, [1, 1.335, 2]);
  playTone(ctx, wet, t, { freq: 3520, slideTo: 5274, start: 2.28, dur: 0.34, type: "sine", vol: 0.08, attack: 0.003 });
}

/**
 * Level 27 (Mythic) Davy Jones Kraken Victory: thunderclap & hurricane rain -> deep Leviathan bellow ->
 * surging tentacles & lightning strike -> crushing jaw chomp & abyssal maelstrom plunge.
 */
export function playKrakenFinish(): void {
  const a = arena();
  if (!a) return;
  const { ctx, out, wet, t } = a;
  // Act I (0.0s): Storm thunderclap + continuous driving rain & howling sea wind.
  thunder(ctx, out, wet, t, 0.01, 0.24);
  playNoise(ctx, out, t, 0.02, 0.18, 0.26, "highpass", 1900, 650);
  playNoise(ctx, out, t, 0.06, 1.6, 0.22, "lowpass", 1800, 85);
  playNoise(ctx, wet, t, 0.1, 4.9, 0.1, "bandpass", 1100, 650);
  // Act II (0.50s): Deep sub-bass Leviathan horn/bellow rising from the abyss.
  braam(ctx, out, wet, t, 0.48, [36.71, 55, 73.42, 110], 2.1, 0.048, 920);
  drone(ctx, out, t, 0.45, 2.6, [55, 82.41, 110], 0.065, 420, 0.4);
  playTone(ctx, out, t, { freq: 94, slideTo: 32, start: 0.65, dur: 1.8, type: "sawtooth", vol: 0.11, attack: 0.22, filterHz: 360 });
  // 1.15s: Giant tentacles bursting out of the maelstrom & coiling around prey.
  playNoise(ctx, out, t, 1.12, 0.78, 0.24, "bandpass", 1800, 320);
  whoosh(ctx, pan(ctx, out, -0.45), t, 1.25, 0.44, 0.2);
  whoosh(ctx, pan(ctx, out, 0.45), t, 1.48, 0.44, 0.2);
  // Act III (2.88s): Blinding lightning bolt + monstrous Kraken jaws clamping shut!
  playNoise(ctx, out, t, 2.86, 0.14, 0.3, "highpass", 2200, 900);
  impact(ctx, out, wet, t, 1.65, 2.92);
  crash(ctx, out, wet, t, 2.92, 0.16, 2.2);
  playTone(ctx, out, t, { freq: 98, slideTo: 22, start: 2.92, dur: 1.4, type: "sine", vol: 0.46, attack: 0.004 });
  // 3.45s: Dragged beneath the midnight sea — colossal tidal splash & deep bubbles.
  playNoise(ctx, out, t, 3.42, 1.28, 0.28, "bandpass", 2200, 190);
  playNoise(ctx, wet, t, 3.48, 1.65, 0.21, "lowpass", 1900, 140);
  for (const [at, f0, f1] of [[4.15, 190, 430], [4.35, 240, 520], [4.58, 210, 480], [4.82, 280, 610]] as const) {
    playTone(ctx, wet, t, { freq: f0, slideTo: f1, start: at, dur: 0.13, type: "sine", vol: 0.085 });
  }
}

/** Colosseum tournament finale: brass horn, rapid drumroll, and thunderous placement reveal slam. */
export function playColosseumPlacementReveal(isTop3: boolean): void {
  const a = arena();
  if (!a) return;
  const { ctx, out, wet, t } = a;
  // Opening Dressrosa brass swell
  braam(ctx, out, wet, t, 0.02, isTop3 ? [130.81, 196.0, 261.63, 329.63] : [110, 164.81, 220], 0.85, 0.05, 1400);
  // Accelerating snare/timpani roll leading into the final rank slam at ~0.92s
  for (let i = 0; i < 12; i++) {
    const at = 0.08 + i * 0.068;
    const gain = 0.035 + i * 0.006;
    playNoise(ctx, out, t, at, 0.04, gain, "bandpass", 900 + i * 90, 420);
    playTone(ctx, out, t, { freq: 120 + i * 12, slideTo: 62, start: at, dur: 0.05, type: "triangle", vol: gain * 1.4, attack: 0.002 });
  }
  // Rank emblem slam + triumphant chord
  impact(ctx, out, wet, t, isTop3 ? 1.35 : 0.95, 0.94);
  if (isTop3) {
    crash(ctx, out, wet, t, 0.94, 0.12, 1.3);
    metal(ctx, wet, t, 1047, 0.96, 0.75, 0.085, [1, 2.01, 2.83]);
  }
  const chord = isTop3 ? [261.63, 329.63, 392.0, 523.25] : [220, 277.18, 329.63, 440];
  chord.forEach((freq, idx) => {
    playTone(ctx, wet, t, { freq, start: 0.96 + idx * 0.045, dur: 0.95, type: "triangle", vol: 0.085, attack: 0.01 });
  });
  playNoise(ctx, wet, t, 1.0, 1.1, isTop3 ? 0.09 : 0.055, "bandpass", 1240, 680);
}

/** Colosseum prize vault drop: chest/pedestal slam + rarity fanfare arpeggio + berry coin cascade. */
export function playColosseumPrizeReveal(tier: "top3" | "top10" | "top25" | "contender"): void {
  const a = arena();
  if (!a) return;
  const { ctx, out, wet, t } = a;
  impact(ctx, out, wet, t, tier === "top3" ? 1.25 : 0.85, 0.04);
  whoosh(ctx, out, t, 0.02, 0.28, 0.16);
  const notes = tier === "top3"
    ? [523.25, 659.25, 783.99, 1046.5, 1318.51]
    : tier === "top10"
      ? [440, 554.37, 659.25, 880]
      : tier === "top25"
        ? [392, 493.88, 587.33, 783.99]
        : [329.63, 392, 523.25];
  notes.forEach((freq, i) => {
    const at = 0.08 + i * 0.09;
    playTone(ctx, wet, t, { freq, start: at, dur: 0.55, type: "triangle", vol: 0.09, attack: 0.006 });
    metal(ctx, wet, t, freq * 2, at, 0.45, 0.035, [1, 1.5, 2]);
  });
  // Shimmering berry coins
  if (tier !== "contender") {
    for (let i = 0; i < (tier === "top3" ? 6 : 4); i++) {
      metal(ctx, wet, t, 1760 + i * 180, 0.42 + i * 0.065, 0.35, 0.045, [1, 1.34, 2]);
    }
  }
}

/**
 * 5-Act Stereo Procedural WebAudio Synthesizer for all 5 Corrida Colosseum Diamond & Champion
 * Tournament Boss Finishers (4.80s master clock matching Chinjao's "Black Drill Meteor").
 */
export function playColosseumBossFinish(
  finisher:
    | "colosseum-thor-elephant"
    | "colosseum-king-punch"
    | "colosseum-barrier-crash"
    | "colosseum-hakuba-blitz"
    | "colosseum-hadou-elbow",
  targetSide: "left" | "right" = "right",
): void {
  const a = arena();
  if (!a) return;

  const schedule = () => {
    const { ctx, out, wet } = a;
    const t = ctx.currentTime + 0.01;
    const dir = targetSide === "right" ? 1 : -1;
    const originNode = pan(ctx, out, -0.58 * dir);
    const midNode = pan(ctx, out, 0.08 * dir);
    const targetNode = pan(ctx, out, 0.68 * dir);

    if (finisher === "colosseum-thor-elephant") {
      // ACT I: Gear 3 Bone Balloon rubber inflation + steam hiss + Busoshoku Koka clang!
      playTone(ctx, originNode, t, { freq: 115, slideTo: 245, start: 0.08, dur: 0.45, type: "sine", vol: 0.22, attack: 0.02 });
      playNoise(ctx, originNode, t, 0.16, 0.52, 0.14, "bandpass", 3400, 1400);
      metal(ctx, originNode, t, 587.33, 0.52, 0.48, 0.11, [1, 1.52, 2.38]);
      zap(ctx, originNode, t, 0.56, 0.18, 0.95);
      // ACT II: Elastic sky launch into boiling storm clouds + overhead Thor thunder!
      impact(ctx, originNode, wet, t, 1.35, 1.12);
      whoosh(ctx, midNode, t, 1.14, 0.55, 0.28);
      thunder(ctx, midNode, wet, t, 1.62, 0.26);
      for (let i = 0; i < 4; i++) zap(ctx, pan(ctx, out, (i % 2 ? 0.55 : -0.55) * dir), t, 1.66 + i * 0.08, 0.14, 1.0 + i * 0.15);
      // ACT III: Giant Haki-Thunder Elephant Fist hurtling down from the clouds!
      riseTone(ctx, midNode, t, 2.02, 0.62, 620, 140, 0.18, "sawtooth", 1800);
      swell(ctx, targetNode, t, 2.04, 0.60, 0.24, 400, 6800);
      // ACT IV/V: Sky-splitting THOR ELEPHANT GUN detonation!
      impact(ctx, targetNode, wet, t, 2.0, 2.66);
      seismicKokusenDrop(ctx, out, t, 2.66, 1.35, 0.52);
      thunder(ctx, out, wet, t, 2.66, 0.32);
      crash(ctx, out, wet, t, 2.66, 0.20, 2.3);
      braam(ctx, out, wet, t, 2.68, [36.71, 73.42, 110, 146.83], 1.4, 0.056, 1800);
      for (let i = 0; i < 6; i++) zap(ctx, pan(ctx, out, (i % 2 ? 0.82 : -0.78) * dir), t, 2.68 + i * 0.075, 0.22, 0.9 + (i % 3) * 0.25);
      shatter(ctx, targetNode, wet, t, 2.82, 0.20);
      taiko(ctx, originNode, t, 3.70, 0.45, 0.95);
      brass(ctx, out, t, [146.83, 220, 293.66, 440, 587.33], 3.70, 0.78, 0.045, 2800, 0.015);
      return;
    }

    if (finisher === "colosseum-king-punch") {
      // ACT I: Prodence royal horn + accelerating warm-up heartbeat & steam!
      braam(ctx, originNode, wet, t, 0.04, [55, 110, 164.81], 0.95, 0.048, 1200);
      for (let i = 0; i < 5; i++) heartbeat(ctx, originNode, t, 0.14 + i * 0.17, 0.36 + i * 0.04);
      // ACT II: 1-Hour Warm-Up Singularity implosion!
      shepard(ctx, originNode, t, 1.08, 0.90, 82.41, 0.055);
      swell(ctx, originNode, t, 1.18, 0.80, 0.24, 240, 8400);
      // ACT III: Corkscrew shockwave cannon breach sweeping across the stadium!
      impact(ctx, originNode, wet, t, 1.65, 2.02);
      playNoise(ctx, midNode, t, 2.02, 0.64, 0.30, "lowpass", 2800, 220);
      whoosh(ctx, targetNode, t, 2.12, 0.54, 0.32);
      // ACT IV/V: Emperor-Felling KING PUNCH double shockwave cataclysm!
      impact(ctx, targetNode, wet, t, 2.1, 2.66);
      impact(ctx, out, wet, t, 1.6, 2.78);
      seismicKokusenDrop(ctx, out, t, 2.66, 1.45, 0.55);
      crash(ctx, out, wet, t, 2.66, 0.22, 2.5);
      braam(ctx, out, wet, t, 2.66, [36.71, 73.42, 146.83, 220, 293.66], 1.65, 0.062, 2400);
      growl(ctx, targetNode, t, 2.82, 0.95, 43.65, 0.18);
      shatter(ctx, targetNode, wet, t, 2.76, 0.22);
      brass(ctx, out, t, [146.83, 220, 293.66, 369.99, 587.33], 3.68, 0.85, 0.048, 3000, 0.02);
      return;
    }

    if (finisher === "colosseum-barrier-crash") {
      // ACT I: Crisp finger-cross snap + shimmering emerald Bari-Bari harmonic chimes!
      playNoise(ctx, originNode, t, 0.18, 0.045, 0.22, "highpass", 3200, 1800);
      for (const [at, f] of [[0.22, 1046.5], [0.30, 1318.51], [0.38, 1567.98], [0.48, 2093.0]] as const) {
        metal(ctx, originNode, t, f, at, 0.65, 0.085, [1, 1.41, 2.02]);
      }
      // ACT II: Towering crystalline hexagonal Barrier Wall materializes!
      choir(ctx, originNode, wet, t, [261.63, 329.63, 392.0, 523.25], 1.10, 0.88, 0.04, 0.12);
      swell(ctx, midNode, t, 1.24, 0.74, 0.20, 600, 9200);
      // ACT III: Bari Bari no Pistol punch + supersonic glass bulldozer rush!
      impact(ctx, originNode, wet, t, 1.35, 2.02);
      whoosh(ctx, midNode, t, 2.04, 0.58, 0.28);
      riseTone(ctx, targetNode, t, 2.04, 0.60, 440, 1760, 0.085, "triangle", 4200);
      // ACT IV/V: Monumental BARRIER CRASH prism-anvil smash!
      impact(ctx, targetNode, wet, t, 1.95, 2.66);
      seismicKokusenDrop(ctx, targetNode, t, 2.66, 1.15, 0.46);
      shatter(ctx, targetNode, wet, t, 2.66, 0.28);
      shatter(ctx, pan(ctx, out, -0.45 * dir), wet, t, 2.78, 0.20);
      for (const [at, f] of [[2.68, 1567.98], [2.76, 2093], [2.86, 2637.02], [2.98, 3135.96]] as const) {
        metal(ctx, wet, t, f, at, 0.85, 0.09, [1, 1.5, 2.04]);
      }
      brass(ctx, out, t, [130.81, 196.0, 261.63, 392.0, 523.25], 3.68, 0.80, 0.046, 2800, 0.015);
      return;
    }

    if (finisher === "colosseum-hakuba-blitz") {
      // ACT I: Delicate music-box lullaby fading into dark Rommel sleep drone!
      for (const [at, f] of [[0.10, 1318.51], [0.26, 1174.66], [0.44, 987.77], [0.64, 783.99]] as const) {
        playTone(ctx, originNode, t, { freq: f, start: at, dur: 0.32, type: "sine", vol: 0.065, attack: 0.005 });
      }
      drone(ctx, out, t, 0.55, 1.45, [46.25, 69.3], 0.065, 340, 0.35);
      // ACT II: Demonic Hakuba awakens — Meito Durandal unsheathe shriek!
      metal(ctx, originNode, t, 2349.32, 1.14, 0.72, 0.11, [1, 1.35, 2.08, 2.92]);
      riseTone(ctx, originNode, t, 1.16, 0.78, 880, 3520, 0.055, "sawtooth", 5400);
      // ACT III: 12 Hyper-speed stereo-whipping Kamaitachi vacuum wind slashes!
      for (let i = 0; i < 12; i++) {
        const at = 2.00 + i * 0.054;
        const p = (i % 2 === 0 ? 0.82 : -0.78) * dir;
        const node = pan(ctx, out, p);
        whoosh(ctx, node, t, at, 0.09, 0.22);
        playTone(ctx, node, t, { freq: 1900 + (i % 4) * 320, slideTo: 420, start: at, dur: 0.065, type: "sawtooth", vol: 0.095, attack: 0.001, filterHz: 6200 });
        metal(ctx, node, t, 2400 + i * 110, at, 0.14, 0.055, [1, 1.42]);
      }
      // ACT IV/V: All 12 vacuum slashes detonate at once + calm Durandal sheathe click!
      impact(ctx, targetNode, wet, t, 1.9, 2.68);
      thunder(ctx, out, wet, t, 2.68, 0.25);
      shatter(ctx, targetNode, wet, t, 2.68, 0.24);
      seismicKokusenDrop(ctx, targetNode, t, 2.68, 1.05, 0.44);
      // 3.62s: Crisp rapier click into scabbard + sparkling Pirate Prince harp flourish!
      metal(ctx, originNode, t, 3135.96, 3.62, 0.42, 0.11, [1, 1.5, 2.02]);
      [587.33, 739.99, 880, 1174.66, 1479.98, 1760].forEach((f, idx) => {
        playTone(ctx, pan(ctx, wet, (idx - 2.5) * 0.25), t, { freq: f, start: 3.68 + idx * 0.055, dur: 0.55, type: "sine", vol: 0.055 });
      });
      return;
    }

    // "colosseum-hadou-elbow" — Champion Jesus Burgess!
    // ACT I: Heavy iron elbow-guard lock + WIIIIHAHAHA sub-bass roar + Haki surge!
    metal(ctx, originNode, t, 329.63, 0.12, 0.45, 0.11, [1, 1.58, 2.41]);
    growl(ctx, originNode, t, 0.16, 0.88, 55, 0.16);
    zap(ctx, originNode, t, 0.54, 0.20, 0.85);
    // ACT II: Accelerating Champion taiko war-drums + swirling Hadou vortex!
    for (let i = 0; i < 6; i++) taiko(ctx, originNode, t, 1.10 + i * 0.13, 0.34 + i * 0.04, 0.82 + i * 0.04);
    shepard(ctx, originNode, t, 1.12, 0.86, 73.42, 0.052);
    // ACT III: Spiraling purple-black Hadou Elbow shockwave vortex roaring into target!
    impact(ctx, originNode, wet, t, 1.5, 2.02);
    for (let i = 0; i < 6; i++) {
      const at = 2.04 + i * 0.095;
      const node = pan(ctx, out, (-0.45 + i * 0.22) * dir);
      whoosh(ctx, node, t, at, 0.14, 0.24);
      playTone(ctx, node, t, { freq: 320 + i * 65, slideTo: 95, start: at, dur: 0.11, type: "sawtooth", vol: 0.13, attack: 0.002, filterHz: 2200 });
    }
    // ACT IV/V: Arena-piercing HADOU ELBOW shockwave cannon blowing out the Colosseum stands!
    impact(ctx, targetNode, wet, t, 2.0, 2.66);
    seismicKokusenDrop(ctx, out, t, 2.66, 1.38, 0.52);
    crash(ctx, out, wet, t, 2.66, 0.20, 2.3);
    braam(ctx, out, wet, t, 2.66, [32.7, 65.41, 98.0, 130.81, 196.0], 1.55, 0.06, 1900);
    for (let i = 0; i < 4; i++) zap(ctx, pan(ctx, out, (i % 2 ? 0.78 : -0.75) * dir), t, 2.70 + i * 0.08, 0.20, 0.95 + i * 0.12);
    shatter(ctx, targetNode, wet, t, 2.80, 0.22);
    taiko(ctx, originNode, t, 3.68, 0.52, 0.95);
    brass(ctx, out, t, [130.81, 196.0, 261.63, 311.13, 392.0], 3.68, 0.82, 0.048, 2600, 0.015);
  };

  if (a.ctx.state === "running") {
    schedule();
  } else {
    void a.ctx.resume().then(schedule).catch(() => undefined);
  }
}

/**
 * Season Two · Emet's Legendary match victory cinematic ("Joy Boy's Haki Knot" · 10.20s):
 * - 0.08s–1.40s: Colossal iron footsteps + ancient Void Century furnace ignition drone.
 * - 1.45s–2.80s: Rusted twin boiler-chest latches unclamp + iron hinge groan + warm steam hiss.
 * - 2.80s–4.70s: Articulated ring-arm ratchets into chest & retrieves Joy Boy's braided Haki Knot.
 * - 4.70s–6.40s: Twin bell-gauntlets clamp rope ends + straining hemp fiber creak + Shepard tension riser.
 * - 6.40s–8.80s: Braided knot snaps apart -> colossal 800-year Conqueror's Haki roar, sub-bass Kokusen
 *   shockwaves, sweeping black-crimson lightning, and crystalline energy-dust dissolution.
 * - 8.80s–10.20s: Reverberant ancient bronze tail & quiet settling embers.
 */
export function playEmetHakiKnotFinish(targetSide: "left" | "right" = "right"): void {
  const a = arena();
  if (!a) return;
  const schedule = () => {
    const { ctx, out, wet } = a;
    const t = ctx.currentTime;
    const dir = targetSide === "right" ? 1 : -1;
    const originNode = pan(ctx, out, -0.52 * dir);
    const targetNode = pan(ctx, out, 0.62 * dir);

    // 1. Ancient Awakening & Heavy Iron Footsteps (0.08s – 1.40s)
    impact(ctx, originNode, wet, t, 1.25, 0.16);
    metal(ctx, originNode, t, 110, 0.16, 0.65, 0.09, [1, 1.52, 2.38]);
    impact(ctx, originNode, wet, t, 1.35, 0.82);
    metal(ctx, originNode, t, 98, 0.82, 0.72, 0.10, [1, 1.48, 2.31]);
    drone(ctx, out, t, 0.18, 2.6, [36.71, 55.0, 73.42], 0.07, 360, 0.35);

    // 2. Boiler Chest Hatch Unlatches & Steam Hiss (1.45s – 2.80s)
    metal(ctx, originNode, t, 392, 1.52, 0.36, 0.11, [1, 1.62, 2.74]);
    metal(ctx, originNode, t, 349.23, 1.84, 0.42, 0.11, [1, 1.58, 2.68]);
    playTone(ctx, originNode, t, { freq: 148, slideTo: 84, start: 1.92, dur: 0.68, type: "sawtooth", vol: 0.065, attack: 0.04, filterHz: 460 });
    playNoise(ctx, originNode, t, 2.02, 0.72, 0.11, "bandpass", 2400, 950);

    // 3. Articulated Hand Reaches Inside & Retrieves Braided Knot (2.80s – 4.70s)
    for (let i = 0; i < 6; i++) {
      metal(ctx, originNode, t, 520 + i * 34, 2.86 + i * 0.11, 0.12, 0.055, [1, 1.9]);
    }
    taiko(ctx, originNode, t, 3.18, 0.24, 0.72);
    taiko(ctx, originNode, t, 3.48, 0.28, 0.78);
    playNoise(ctx, originNode, t, 3.76, 0.45, 0.08, "bandpass", 1350, 620);
    metal(ctx, originNode, t, 220, 4.14, 0.38, 0.085, [1, 1.45, 2.2]);
    drone(ctx, wet, t, 3.75, 2.55, [73.42, 110.0, 164.81, 220.0], 0.055, 980, 0.45);

    // 4. Two-Hand Mechanical Grip & Rope Pulled Taut (4.70s – 6.40s)
    impact(ctx, originNode, wet, t, 0.85, 4.82);
    metal(ctx, originNode, t, 261.63, 4.82, 0.32, 0.09, [1, 1.66, 2.4]);
    impact(ctx, originNode, wet, t, 0.90, 5.12);
    metal(ctx, originNode, t, 293.66, 5.12, 0.32, 0.09, [1, 1.66, 2.4]);
    for (let i = 0; i < 8; i++) {
      playTone(ctx, originNode, t, {
        freq: 290 + i * 32,
        slideTo: 340 + i * 38,
        start: 5.60 + i * 0.09,
        dur: 0.075,
        type: "sawtooth",
        vol: 0.052,
        attack: 0.004,
        filterHz: 1450,
      });
    }
    shepard(ctx, originNode, t, 5.58, 0.80, 73.42, 0.058);
    zap(ctx, originNode, t, 5.92, 0.14, 0.85);
    zap(ctx, originNode, t, 6.16, 0.16, 0.95);

    // 5. KNOT PULLED APART -> 800-YEAR CONQUEROR'S HAKI BURST (6.40s – 8.80s)
    playNoise(ctx, originNode, t, 6.40, 0.07, 0.28, "highpass", 3200, 1400);
    playTone(ctx, originNode, t, { freq: 1850, slideTo: 160, start: 6.40, dur: 0.11, type: "sawtooth", vol: 0.14, attack: 0.001, filterHz: 5200 });
    impact(ctx, out, wet, t, 2.15, 6.44);
    seismicKokusenDrop(ctx, out, t, 6.44, 1.85, 0.56);
    thunder(ctx, out, wet, t, 6.46, 0.28);
    braam(ctx, out, wet, t, 6.46, [36.71, 73.42, 110.0, 146.83, 220.0], 2.15, 0.068, 2100);
    for (let i = 0; i < 9; i++) {
      const progress = i / 8;
      const pNode = pan(ctx, out, (-0.5 + progress * 1.15) * dir);
      zap(ctx, pNode, t, 6.50 + i * 0.18, 0.20, 0.88 + (i % 3) * 0.14);
    }
    shatter(ctx, targetNode, wet, t, 7.18, 0.24);
    playNoise(ctx, targetNode, t, 7.25, 1.35, 0.10, "bandpass", 3800, 1600);

    // 6. Solemn Bronze Aftermath Tail (8.80s – 10.20s)
    metal(ctx, wet, t, 146.83, 8.82, 1.35, 0.075, [1, 1.498, 2.0, 2.996]);
    brass(ctx, wet, t, [73.42, 146.83, 220.0, 293.66], 8.85, 1.20, 0.036, 1600, 0.12);
  };

  if (a.ctx.state === "running") {
    schedule();
  } else {
    void a.ctx.resume().then(schedule).catch(() => undefined);
  }
}

/**
 * Season Two · Beast Luffy's Mythic match victory cinematic ("Wrath of the Storm" · 10.80s):
 * - 0.05s–1.25s: Void-storm thunder + primal feral growl.
 * - 1.25s–2.05s: Deck-cracking sky launch into the thunderheads.
 * - 2.05s–6.25s: Three distinct sky-lightning catches, coils, whip-throws, and synchronized target electrocutions.
 * - 6.25s–7.65s: Two-handed colossal Void-Thunder Great-Lance harmonic charge.
 * - 7.65s–9.05s: Cataclysmic downward Great-Lance detonation + opponent ash shatter.
 * - 9.05s–10.80s: Heavy scorched-earth three-point landing & storm brass resolve.
 */
export function playBeastStormWrathFinish(targetSide: "left" | "right" = "right"): void {
  const a = arena();
  if (!a) return;
  const schedule = () => {
    const { ctx, out, wet } = a;
    const t = ctx.currentTime;
    const dir = targetSide === "right" ? 1 : -1;
    const originNode = pan(ctx, out, -0.52 * dir);
    const targetNode = pan(ctx, out, 0.62 * dir);

    // 1. Storm Gathers & Primal Crouch (0.05s – 1.25s)
    thunder(ctx, out, wet, t, 0.08, 0.20);
    growl(ctx, originNode, t, 0.24, 0.88, 52, 0.17);
    zap(ctx, originNode, t, 0.72, 0.14, 0.85);

    // 2. Explosive Sky Launch (1.25s – 2.05s)
    impact(ctx, originNode, wet, t, 1.45, 1.26);
    whoosh(ctx, originNode, t, 1.28, 0.52, 0.24);
    riseTone(ctx, originNode, t, 1.30, 0.68, 120, 740, 0.055, "sawtooth", 2400);

    // 3–5. Three Distinct Sky-Bolt Catches, Coils, Hurls & Synchronized Target Shocks (2.05s – 6.25s)
    const bolts = [
      { catchAt: 2.12, coilAt: 2.52, hurlAt: 2.92, hitAt: 3.08, pitch: 1.0 },
      { catchAt: 3.52, coilAt: 3.92, hurlAt: 4.32, hitAt: 4.48, pitch: 1.14 },
      { catchAt: 4.92, coilAt: 5.32, hurlAt: 5.72, hitAt: 5.88, pitch: 1.28 },
    ] as const;

    for (const b of bolts) {
      // Physical sky-bolt catch in raised hand
      zap(ctx, originNode, t, b.catchAt, 0.18, 0.92 * b.pitch);
      metal(ctx, originNode, t, 784 * b.pitch, b.catchAt, 0.22, 0.06, [1, 1.5]);
      // Coil windup
      riseTone(ctx, originNode, t, b.coilAt, 0.36, 240 * b.pitch, 680 * b.pitch, 0.05, "sawtooth", 3200);
      // Whip-crack throw across arena
      whoosh(ctx, pan(ctx, out, -0.15 * dir), t, b.hurlAt, 0.18, 0.25);
      playTone(ctx, originNode, t, { freq: 1600 * b.pitch, slideTo: 240, start: b.hurlAt, dur: 0.14, type: "sawtooth", vol: 0.10, attack: 0.001, filterHz: 4800 });
      // Synchronized target shock & thunderclap
      impact(ctx, targetNode, wet, t, 1.25 * b.pitch, b.hitAt);
      thunder(ctx, targetNode, wet, t, b.hitAt, 0.18);
      for (let z = 0; z < 3; z++) {
        zap(ctx, targetNode, t, b.hitAt + z * 0.075, 0.17, (0.95 + z * 0.1) * b.pitch);
      }
    }

    // 6. Two-Handed Colossal Void-Thunder Great-Lance Hoist (6.25s – 7.65s)
    shepard(ctx, originNode, t, 6.28, 1.32, 82.41, 0.064);
    braam(ctx, out, wet, t, 6.32, [55.0, 110.0, 164.81, 220.0], 1.30, 0.052, 2200);
    for (let i = 0; i < 6; i++) {
      zap(ctx, originNode, t, 6.36 + i * 0.20, 0.19, 1.05 + i * 0.06);
    }

    // 7. Cataclysmic Lance Strike & Opponent Ash Shatter (7.65s – 9.05s)
    whoosh(ctx, out, t, 7.66, 0.22, 0.28);
    playTone(ctx, out, t, { freq: 2400, slideTo: 110, start: 7.66, dur: 0.20, type: "sawtooth", vol: 0.14, attack: 0.001, filterHz: 5800 });
    impact(ctx, targetNode, wet, t, 2.25, 7.85);
    seismicKokusenDrop(ctx, out, t, 7.85, 1.65, 0.55);
    thunder(ctx, out, wet, t, 7.85, 0.30);
    crash(ctx, out, wet, t, 7.85, 0.20, 2.1);
    shatter(ctx, targetNode, wet, t, 7.92, 0.25);
    playNoise(ctx, targetNode, t, 8.05, 0.95, 0.11, "bandpass", 2800, 1200);

    // 8. Scorched-Earth Three-Point Hero Landing (9.05s – 10.80s)
    impact(ctx, originNode, wet, t, 1.35, 9.12);
    taiko(ctx, originNode, t, 9.12, 0.48, 0.92);
    zap(ctx, originNode, t, 9.28, 0.14, 0.90);
    brass(ctx, out, t, [73.42, 146.83, 220.0, 293.66, 369.99], 9.18, 1.35, 0.048, 2500, 0.02);
  };

  if (a.ctx.state === "running") {
    schedule();
  } else {
    void a.ctx.resume().then(schedule).catch(() => undefined);
  }
}

/**
 * Season Two · Sun God Nika's Mythic match victory cinematic ("Bonfire Dance of Liberation" · 10.40s):
 * - 0.05s–1.15s: Central stacked-log bonfire ignites + opening heartbeat & rubber dash.
 * - 1.15s–2.65s: Physical opponent grab + playful overhead spin-hoist marimba/slide run.
 * - 2.65s–3.45s: Elastic parabolic launch arcing into the central bonfire.
 * - 3.45s–4.30s: Roaring bonfire fireball plunge & sparkling ash plume.
 * - 4.32s–10.40s: Synchronized 125 BPM (0.48s beat) Drums of Liberation ("DON-DO-TO-TO")
 *   taiko + djembe + festival handclaps + warm fire crackle + joyful Skypiea horn celebration!
 */
export function playNikaBonfireDanceFinish(targetSide: "left" | "right" = "right"): void {
  const a = arena();
  if (!a) return;
  const schedule = () => {
    const { ctx, out, wet } = a;
    const t = ctx.currentTime;
    const dir = targetSide === "right" ? 1 : -1;
    const originNode = pan(ctx, out, -0.50 * dir);
    const targetNode = pan(ctx, out, 0.58 * dir);

    // 1. Stacked Log Bonfire Ignites & Liberation Rush (0.05s – 1.15s)
    whoosh(ctx, out, t, 0.08, 0.45, 0.18);
    playNoise(ctx, out, t, 0.10, 1.05, 0.07, "bandpass", 650, 520);
    taiko(ctx, originNode, t, 0.16, 0.38, 0.92);
    taiko(ctx, originNode, t, 0.54, 0.34, 1.08);
    playTone(ctx, originNode, t, { freq: 185, slideTo: 590, start: 0.66, dur: 0.22, type: "triangle", vol: 0.09 });

    // 2. Physical Opponent Grab (1.15s – 1.85s)
    impact(ctx, targetNode, wet, t, 0.85, 1.22);
    playTone(ctx, targetNode, t, { freq: 520, slideTo: 240, start: 1.22, dur: 0.12, type: "triangle", vol: 0.09 });
    metal(ctx, targetNode, t, 987.77, 1.24, 0.14, 0.05, [1, 1.41]);

    // 3. Joyful Overhead Spin-Hoist (1.85s – 2.65s)
    const spinNotes = [293.66, 369.99, 440.0, 587.33, 739.99];
    spinNotes.forEach((f, idx) => {
      playTone(ctx, targetNode, t, { freq: f, start: 1.88 + idx * 0.13, dur: 0.18, type: "triangle", vol: 0.08, attack: 0.004 });
    });
    whoosh(ctx, targetNode, t, 1.94, 0.26, 0.16);
    whoosh(ctx, targetNode, t, 2.28, 0.26, 0.18);

    // 4. Parabolic Toss Toward Central Bonfire (2.65s – 3.45s)
    playTone(ctx, targetNode, t, { freq: 210, slideTo: 780, start: 2.68, dur: 0.18, type: "triangle", vol: 0.11 });
    playTone(ctx, out, t, { freq: 980, slideTo: 280, start: 2.74, dur: 0.68, type: "sine", vol: 0.075, attack: 0.02 });

    // 5. Central Bonfire Plunge, Fireball & Ash Plume (3.45s – 4.30s)
    impact(ctx, out, wet, t, 1.75, 3.45);
    playNoise(ctx, out, t, 3.45, 0.82, 0.20, "bandpass", 520, 480);
    playNoise(ctx, wet, t, 3.50, 0.95, 0.12, "highpass", 2800, 1800);

    // Warm crackling bonfire ember bed throughout the circle dance (4.30s – 10.20s)
    playNoise(ctx, out, t, 4.30, 5.85, 0.045, "bandpass", 780, 620);
    for (let p = 0; p < 18; p++) {
      playNoise(ctx, pan(ctx, out, ((p % 5) - 2) * 0.15), t, 4.40 + p * 0.31, 0.035, 0.055, "highpass", 3600, 2200);
    }

    // 6–8. THE DRUMS OF LIBERATION ("DON - DO - TO - TO") · 125 BPM (beat = 0.48s, bar = 1.92s)
    for (let bar = 0; bar < 3; bar++) {
      const b0 = 4.32 + bar * 1.92;
      // Beat 1 (0.00s): Deep resonant O-daiko "DON!"
      taiko(ctx, out, t, b0, 0.50, 0.86);
      playTone(ctx, out, t, { freq: 73.42, slideTo: 48.99, start: b0, dur: 0.34, type: "sine", vol: 0.26, attack: 0.002 });
      // Beat 2 (0.48s): Mid taiko "DO!" + festival handclap
      taiko(ctx, out, t, b0 + 0.48, 0.42, 1.02);
      playNoise(ctx, wet, t, b0 + 0.48, 0.065, 0.12, "bandpass", 1650, 750);
      // Beat 3a (0.96s): Crisp high djembe/shime "TO!"
      taiko(ctx, pan(ctx, out, -0.28), t, b0 + 0.96, 0.34, 1.42);
      playNoise(ctx, out, t, b0 + 0.96, 0.045, 0.09, "highpass", 2800, 1400);
      // Syncopated "TO!" (1.24s) + Beat 4 (1.44s) festival clap & shaker!
      taiko(ctx, pan(ctx, out, 0.28), t, b0 + 1.24, 0.34, 1.52);
      taiko(ctx, out, t, b0 + 1.44, 0.38, 1.15);
      playNoise(ctx, wet, t, b0 + 1.44, 0.07, 0.13, "bandpass", 1750, 800);
      playNoise(ctx, out, t, b0 + 1.68, 0.05, 0.08, "highpass", 4200, 2200);

      // Warm Skypiea festival horns joining on bars 2 & 3!
      if (bar >= 1) {
        const chord = bar === 1 ? [146.83, 220.0, 293.66, 369.99] : [146.83, 220.0, 293.66, 440.0, 587.33];
        brass(ctx, wet, t, chord, b0, 0.85, 0.036 + bar * 0.008, 2600, 0.02);
        brass(ctx, wet, t, [196.0, 293.66, 392.0], b0 + 0.96, 0.78, 0.034 + bar * 0.008, 2600, 0.02);
      }
    }

    // Grand Finale "DON!!" slam at 10.08s
    taiko(ctx, out, t, 10.08, 0.58, 0.84);
    impact(ctx, out, wet, t, 1.25, 10.08);
    crash(ctx, out, wet, t, 10.08, 0.13, 1.3);
    brass(ctx, out, t, [146.83, 220.0, 293.66, 369.99, 587.33], 10.08, 0.95, 0.048, 2900, 0.015);
  };

  if (a.ctx.state === "running") {
    schedule();
  } else {
    void a.ctx.resume().then(schedule).catch(() => undefined);
  }
}


