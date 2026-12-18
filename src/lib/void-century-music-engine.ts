/**
 * "Echoes of the Void Century": an original, fully procedural Season 2 Ranked lobby theme.
 *
 * Composed in D-Dorian (with its luminous raised-6th B natural) shifting into A-Aeolian at 76 BPM:
 * crystalline Poneglyph quartz chimes, plucked ancient lyre arpeggios, a deep Zunesha millennial
 * horn swell, warm choir-string pads, Dawn wind over sunken arches, and a hushed ceremonial
 * "Drums of Liberation" (DON-DO-TO-TO) frame-drum heartbeat in the second half of the cycle.
 *
 * Synthesized 100% with Web Audio (zero external audio files) and mixed gently underneath UI SFX.
 */

const BPM = 76;
export const VC_BEAT = 60 / BPM;
export const VC_BAR = VC_BEAT * 4;
export const VC_LOOP_BARS = 16;

// Bass note first, followed by 4-note chord voicing (MIDI numbers).
// Bars 0–7: D-Dorian (Dm9 -> G/D -> Dm7 -> Cadd9/E -> Bbmaj7 -> G/B -> Csus4 -> Am)
// Bars 8–15: A-Aeolian -> Dawn turnaround (Am9 -> Fmaj7 -> G6 -> Em7 -> Fmaj7 -> Dm7 -> Bbmaj7 -> A)
const CHORDS: readonly number[][] = [
  [38, 50, 53, 57, 64], // 0: Dm9
  [38, 50, 55, 59, 62], // 1: G/D (D-Dorian B natural)
  [38, 50, 53, 57, 60], // 2: Dm7
  [40, 48, 52, 55, 62], // 3: Cadd9/E
  [34, 46, 50, 53, 57], // 4: Bbmaj7
  [35, 50, 55, 59, 62], // 5: G/B (Dorian lift)
  [36, 48, 52, 55, 60], // 6: C
  [33, 45, 52, 57, 60], // 7: Am (pivot to A-Aeolian)
  [33, 45, 48, 52, 59], // 8: Am9 (A-Aeolian)
  [29, 45, 48, 53, 57], // 9: Fmaj7
  [31, 47, 50, 55, 59], // 10: G6
  [28, 47, 50, 55, 59], // 11: Em7
  [29, 48, 52, 57, 60], // 12: Fmaj7
  [38, 50, 53, 57, 60], // 13: Dm7
  [34, 50, 53, 57, 62], // 14: Bbmaj7
  [33, 49, 52, 57, 61], // 15: A (harmonic turnaround to Dm9)
];

// Poneglyph stone-chime melody: [beat offset (0..4), MIDI, length in beats] per bar.
const MELODY: readonly (readonly [number, number, number])[][] = [
  [[0, 69, 1.5], [1.5, 74, 1.0], [2.5, 76, 1.5]], // A4 -> D5 -> E5
  [[0, 79, 1.5], [1.5, 76, 0.5], [2.0, 71, 2.0]], // G5 -> E5 -> B4 (Dorian!)
  [[0, 74, 1.5], [1.5, 72, 0.5], [2.0, 69, 2.0]], // D5 -> C5 -> A4
  [[0, 67, 1.5], [1.5, 69, 0.5], [2.0, 72, 2.0]], // G4 -> A4 -> C5
  [[0, 70, 1.5], [1.5, 74, 1.0], [2.5, 77, 1.5]], // Bb4 -> D5 -> F5
  [[0, 79, 1.5], [1.5, 83, 1.0], [2.5, 81, 1.5]], // G5 -> B5 -> A5
  [[0, 79, 2.0], [2.0, 76, 1.0], [3.0, 72, 1.0]], // G5 -> E5 -> C5
  [[0, 74, 1.5], [1.5, 72, 0.5], [2.0, 69, 2.0]], // D5 -> C5 -> A4
  // A-Aeolian section: ancient memory & Dawn promise
  [[0, 69, 1.0], [1.0, 72, 1.0], [2.0, 76, 1.5], [3.5, 79, 0.5]], // A4 -> C5 -> E5 -> G5
  [[0, 77, 1.5], [1.5, 76, 0.5], [2.0, 72, 2.0]], // F5 -> E5 -> C5
  [[0, 74, 1.5], [1.5, 71, 0.5], [2.0, 67, 2.0]], // D5 -> B4 -> G4
  [[0, 71, 1.5], [1.5, 72, 0.5], [2.0, 76, 2.0]], // B4 -> C5 -> E5
  [[0, 81, 1.5], [1.5, 79, 0.5], [2.0, 77, 1.0], [3.0, 76, 1.0]], // A5 -> G5 -> F5 -> E5
  [[0, 74, 1.5], [1.5, 76, 0.5], [2.0, 77, 2.0]], // D5 -> E5 -> F5
  [[0, 74, 1.0], [1.0, 70, 1.0], [2.0, 74, 1.0], [3.0, 77, 1.0]], // D5 -> Bb4 -> D5 -> F5
  [[0, 76, 2.0], [2.0, 73, 2.0]], // E5 -> C#5
];

const LYRE_PATTERN: readonly [number, number][] = [
  [0.0, 0],
  [0.5, 1],
  [1.0, 2],
  [1.5, 3],
  [2.0, 1],
  [2.5, 2],
  [3.0, 3],
  [3.5, 2],
];

const hz = (midi: number) => 440 * Math.pow(2, (midi - 69) / 12);

export interface VoidCenturyEngine {
  /** Schedule one 4-beat bar (absolute bar index since start) at audio time `t`. */
  scheduleBar(barIndex: number, t: number): void;
  /** Start continuous Void wind & crystal resonance bed at time `t`. */
  startAmbience(t: number): void;
  /** Stop continuous sources at time `t`. */
  stopAmbience(t: number): void;
}

export function createVoidCenturyEngine(ctx: BaseAudioContext, dest: AudioNode): VoidCenturyEngine {
  const dry = ctx.createGain();
  dry.gain.value = 1;
  dry.connect(dest);

  // Resonant sunken-sanctuary stone reverb (seeded stereo impulse).
  const seconds = 3.8;
  const len = Math.floor(ctx.sampleRate * seconds);
  const impulse = ctx.createBuffer(2, len, ctx.sampleRate);
  let seed = 800; // 800 years since the Void Century
  const rand = () => {
    seed = (seed * 16807) % 2147483647;
    return seed / 2147483647;
  };
  for (let ch = 0; ch < 2; ch++) {
    const data = impulse.getChannelData(ch);
    for (let i = 0; i < len; i++) {
      data[i] = (rand() * 2 - 1) * Math.pow(1 - i / len, 2.4);
    }
  }
  const verb = ctx.createConvolver();
  verb.buffer = impulse;
  const verbTone = ctx.createBiquadFilter();
  verbTone.type = "lowpass";
  verbTone.frequency.value = 2800;
  const wet = ctx.createGain();
  wet.gain.value = 0.58;
  const verbIn = ctx.createGain();
  verbIn.connect(verb);
  verb.connect(verbTone);
  verbTone.connect(wet);
  wet.connect(dest);

  // Dotted-eighth crystal echo for Poneglyph chimes & lyre.
  const echo = ctx.createDelay(2);
  echo.delayTime.value = VC_BEAT * 0.75;
  const echoFb = ctx.createGain();
  echoFb.gain.value = 0.32;
  const echoTone = ctx.createBiquadFilter();
  echoTone.type = "lowpass";
  echoTone.frequency.value = 2400;
  const echoOut = ctx.createGain();
  echoOut.gain.value = 0.36;
  echo.connect(echoTone);
  echoTone.connect(echoFb);
  echoFb.connect(echo);
  echoTone.connect(echoOut);
  echoOut.connect(dry);
  echoOut.connect(verbIn);

  // Shared pink-noise buffer for Dawn wind & frame-drum skin texture.
  const noise = ctx.createBuffer(1, ctx.sampleRate * 4, ctx.sampleRate);
  {
    const d = noise.getChannelData(0);
    let b0 = 0;
    let b1 = 0;
    let b2 = 0;
    for (let i = 0; i < d.length; i++) {
      const w = rand() * 2 - 1;
      b0 = 0.99765 * b0 + w * 0.099046;
      b1 = 0.963 * b1 + w * 0.2965164;
      b2 = 0.57 * b2 + w * 1.0526913;
      d[i] = (b0 + b1 + b2 + w * 0.1848) * 0.2;
    }
  }

  const env = (g: GainNode, t: number, peak: number, attack: number, hold: number, release: number) => {
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(peak, t + attack);
    g.gain.setValueAtTime(peak, t + attack + hold);
    g.gain.linearRampToValueAtTime(0, t + attack + hold + release);
  };

  function voidPad(t: number, notes: readonly number[], dur: number, vol: number) {
    const lp = ctx.createBiquadFilter();
    lp.type = "lowpass";
    lp.frequency.setValueAtTime(420, t);
    lp.frequency.linearRampToValueAtTime(860, t + dur * 0.52);
    lp.frequency.linearRampToValueAtTime(440, t + dur + 1.5);
    lp.Q.value = 0.7;
    const g = ctx.createGain();
    env(g, t, vol, 1.2, Math.max(0, dur - 1.2), 1.7);
    lp.connect(g);
    g.connect(dry);
    g.connect(verbIn);
    for (const n of notes) {
      for (const [type, cents] of [["sawtooth", -6], ["triangle", 6]] as const) {
        const o = ctx.createOscillator();
        o.type = type;
        o.frequency.value = hz(n);
        o.detune.value = cents;
        o.connect(lp);
        o.start(t);
        o.stop(t + dur + 1.9);
      }
    }
  }

  function zuneshaHorn(t: number, rootMidi: number, dur: number, vol: number) {
    const lp = ctx.createBiquadFilter();
    lp.type = "lowpass";
    lp.frequency.setValueAtTime(240, t);
    lp.frequency.linearRampToValueAtTime(540, t + dur * 0.45);
    lp.frequency.linearRampToValueAtTime(260, t + dur + 1.2);
    lp.Q.value = 1.1;
    const g = ctx.createGain();
    env(g, t, vol, 1.0, Math.max(0, dur - 1.0), 1.4);
    lp.connect(g);
    g.connect(dry);
    g.connect(verbIn);
    for (const [semi, amp] of [[0, 1], [7, 0.45], [12, 0.3]] as const) {
      const o = ctx.createOscillator();
      o.type = "sawtooth";
      o.frequency.setValueAtTime(hz(rootMidi + semi) * 0.992, t);
      o.frequency.linearRampToValueAtTime(hz(rootMidi + semi), t + 0.35);
      const og = ctx.createGain();
      og.gain.value = amp;
      o.connect(og);
      og.connect(lp);
      o.start(t);
      o.stop(t + dur + 1.6);
    }
  }

  function deepBass(t: number, midi: number, durBeats: number, vol: number) {
    const dur = VC_BEAT * durBeats;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(vol, t + 0.04);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    const lp = ctx.createBiquadFilter();
    lp.type = "lowpass";
    lp.frequency.value = 320;
    g.connect(lp);
    lp.connect(dry);
    lp.connect(verbIn);

    const o1 = ctx.createOscillator();
    o1.type = "sine";
    o1.frequency.value = hz(midi);
    const o2 = ctx.createOscillator();
    o2.type = "triangle";
    o2.frequency.value = hz(midi + 12);
    const g2 = ctx.createGain();
    g2.gain.value = 0.28;
    o1.connect(g);
    o2.connect(g2);
    g2.connect(g);
    o1.start(t);
    o2.start(t);
    o1.stop(t + dur + 0.1);
    o2.stop(t + dur + 0.1);
  }

  function ancientLyre(t: number, midi: number, vol: number) {
    const f = hz(midi + 12);
    const lp = ctx.createBiquadFilter();
    lp.type = "lowpass";
    lp.frequency.setValueAtTime(2200, t);
    lp.frequency.exponentialRampToValueAtTime(680, t + 0.65);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(vol, t + 0.008);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.85);
    lp.connect(g);
    g.connect(dry);
    g.connect(echo);
    g.connect(verbIn);

    const o1 = ctx.createOscillator();
    o1.type = "triangle";
    o1.frequency.value = f;
    const o2 = ctx.createOscillator();
    o2.type = "sine";
    o2.frequency.value = f * 2;
    const g2 = ctx.createGain();
    g2.gain.value = 0.22;
    o1.connect(lp);
    o2.connect(g2);
    g2.connect(lp);
    o1.start(t);
    o2.start(t);
    o1.stop(t + 0.9);
    o2.stop(t + 0.9);
  }

  function poneglyphChime(t: number, midi: number, lenBeats: number, vol: number) {
    const f = hz(midi);
    const hold = Math.max(0.4, lenBeats * VC_BEAT);
    const out = ctx.createGain();
    out.gain.value = 1;
    out.connect(dry);
    out.connect(echo);
    out.connect(verbIn);

    // Quartz-stone bell partials: pure fundamental + crystalline upper shimmer.
    const partials: readonly [number, number, number][] = [
      [1, 1.0, hold * 1.15],
      [2.0, 0.28, hold * 0.7],
      [2.756, 0.16, 0.42],
      [5.404, 0.06, 0.2],
    ];
    for (const [ratio, amp, decay] of partials) {
      const o = ctx.createOscillator();
      o.type = "sine";
      o.frequency.value = f * ratio;
      const g = ctx.createGain();
      g.gain.setValueAtTime(0, t);
      g.gain.linearRampToValueAtTime(vol * amp, t + 0.006);
      g.gain.setTargetAtTime(0, t + 0.012, decay / 3.0);
      o.connect(g);
      g.connect(out);
      o.start(t);
      o.stop(t + decay * 1.8 + 0.12);
    }
  }

  /** Ceremonial muffled frame-drum ("DON - DO - TO - TO") echoing softly from antiquity. */
  function frameDrum(t: number, pitchHz: number, vol: number, accent: boolean) {
    const o = ctx.createOscillator();
    o.type = "sine";
    o.frequency.setValueAtTime(pitchHz * (accent ? 1.32 : 1.18), t);
    o.frequency.exponentialRampToValueAtTime(pitchHz * 0.58, t + (accent ? 0.26 : 0.18));
    const g = ctx.createGain();
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(vol, t + 0.005);
    g.gain.exponentialRampToValueAtTime(0.0001, t + (accent ? 0.34 : 0.22));
    const lp = ctx.createBiquadFilter();
    lp.type = "lowpass";
    lp.frequency.value = accent ? 360 : 480;
    o.connect(lp);
    lp.connect(g);
    g.connect(dry);
    g.connect(verbIn);
    o.start(t);
    o.stop(t + 0.38);

    // Soft felt-mallet skin brush
    const src = ctx.createBufferSource();
    src.buffer = noise;
    src.loop = true;
    const bp = ctx.createBiquadFilter();
    bp.type = "bandpass";
    bp.frequency.value = accent ? 620 : 980;
    bp.Q.value = 1.8;
    const ng = ctx.createGain();
    ng.gain.setValueAtTime(0, t);
    ng.gain.linearRampToValueAtTime(vol * 0.16, t + 0.003);
    ng.gain.exponentialRampToValueAtTime(0.0001, t + 0.07);
    src.connect(bp);
    bp.connect(ng);
    ng.connect(verbIn);
    src.start(t, (t * 0.37) % 3.5);
    src.stop(t + 0.09);
  }

  // ---- Continuous Void wind & Dawn crystal drone ----
  let windSrc: AudioBufferSourceNode | null = null;
  let windLfo: OscillatorNode | null = null;
  let windGain: GainNode | null = null;
  let crystalA: OscillatorNode | null = null;
  let crystalB: OscillatorNode | null = null;

  function startAmbience(t: number) {
    if (windSrc) return;
    const src = ctx.createBufferSource();
    src.buffer = noise;
    src.loop = true;

    const bp = ctx.createBiquadFilter();
    bp.type = "bandpass";
    bp.frequency.value = 340;
    bp.Q.value = 1.4;

    const lfo = ctx.createOscillator();
    lfo.type = "sine";
    lfo.frequency.value = 0.075; // ~13.3 s slow breeze across the ruins
    const lfoDepth = ctx.createGain();
    lfoDepth.gain.value = 150;
    lfo.connect(lfoDepth);
    lfoDepth.connect(bp.frequency);

    const g = ctx.createGain();
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(0.042, t + 3.2);

    // Subtle D3 + A3 glassy harmonic shimmer
    const c1 = ctx.createOscillator();
    c1.type = "sine";
    c1.frequency.value = hz(50);
    const c2 = ctx.createOscillator();
    c2.type = "sine";
    c2.frequency.value = hz(57);
    const cg = ctx.createGain();
    cg.gain.value = 0.009;
    c1.connect(cg);
    c2.connect(cg);
    cg.connect(verbIn);

    src.connect(bp);
    bp.connect(g);
    g.connect(dry);
    g.connect(verbIn);

    src.start(t);
    lfo.start(t);
    c1.start(t);
    c2.start(t);

    windSrc = src;
    windLfo = lfo;
    windGain = g;
    crystalA = c1;
    crystalB = c2;
  }

  function stopAmbience(t: number) {
    if (!windSrc || !windLfo || !windGain) return;
    windGain.gain.cancelScheduledValues(t);
    windGain.gain.setValueAtTime(windGain.gain.value, t);
    windGain.gain.linearRampToValueAtTime(0, t + 1.0);
    try {
      windSrc.stop(t + 1.1);
      windLfo.stop(t + 1.1);
      crystalA?.stop(t + 1.1);
      crystalB?.stop(t + 1.1);
    } catch {
      /* already stopped */
    }
    windSrc = null;
    windLfo = null;
    windGain = null;
    crystalA = null;
    crystalB = null;
  }

  // ---- Bar scheduler ----
  function scheduleBar(barIndex: number, t: number) {
    const i = barIndex % VC_LOOP_BARS;
    const cycle = Math.floor(barIndex / VC_LOOP_BARS);
    const [bassNote, ...voicing] = CHORDS[i];

    // Warm Void Century choir-string pad + deep root bass
    voidPad(t, voicing, VC_BAR, 0.017);
    deepBass(t, bassNote, 3.6, 0.078);
    if (i % 2 === 1) {
      deepBass(t + VC_BEAT * 2.5, bassNote + 7, 1.4, 0.042);
    }

    // Ancient Lyre 8th-note arpeggio
    for (const [beatOff, voiceIdx] of LYRE_PATTERN) {
      const note = voicing[voiceIdx % voicing.length];
      ancientLyre(t + beatOff * VC_BEAT, note, beatOff % 1 === 0 ? 0.022 : 0.015);
    }

    // Zunesha's millennial horn call on structural pillars
    if (i === 0 || i === 4 || i === 8 || i === 12 || i === 14) {
      zuneshaHorn(t, bassNote, VC_BAR * 0.92, 0.016);
    }

    // Poneglyph stone-chime lead melody
    for (const [beat, midi, lenBeats] of MELODY[i]) {
      poneglyphChime(t + beat * VC_BEAT, midi, lenBeats, 0.046);
      // Shimmering octave-above celesta grace on repeat cycles in the A-Aeolian uplift
      if (cycle >= 1 && i >= 8 && beat === 0) {
        poneglyphChime(t + beat * VC_BEAT + 0.03, midi + 12, lenBeats * 0.75, 0.016);
      }
    }

    // Distant ceremonial "Drums of Liberation" (DON - DO - TO - TO) in bars 8–15 (or softly from cycle 1+)
    if (i >= 8 || cycle >= 1) {
      const drumScale = i >= 8 ? 1 : 0.65;
      // DON (beat 0.0) - DO (beat 1.5) - TO (beat 2.5) - TO (beat 3.25)
      frameDrum(t + 0.0 * VC_BEAT, 82, 0.052 * drumScale, true);
      frameDrum(t + 1.5 * VC_BEAT, 98, 0.038 * drumScale, false);
      frameDrum(t + 2.5 * VC_BEAT, 134, 0.028 * drumScale, false);
      frameDrum(t + 3.25 * VC_BEAT, 146, 0.031 * drumScale, false);
    }
  }

  return { scheduleBar, startAmbience, stopAmbience };
}
