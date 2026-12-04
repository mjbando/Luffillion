/**
 * "Locket of the Locker": an original, fully procedural Davy Jones-style background theme.
 *
 * A slow D-minor waltz with a music-box locket melody, a ghostly pipe-organ swell, a cursed
 * string pad, a tolling ship's bell, creaking timbers and the sea. Everything is synthesized
 * with Web Audio (no audio files) and is deliberately quiet so it sits under the game's SFX.
 *
 * The engine only schedules notes; callers own timing (live lookahead scheduler or an
 * OfflineAudioContext render) and the output node.
 */

const BPM = 66;
export const DJ_BEAT = 60 / BPM;
export const DJ_BAR = DJ_BEAT * 3;
export const DJ_LOOP_BARS = 16;

// Bass note first, then the chord voicing (MIDI numbers).
const CHORDS: readonly number[][] = [
  [38, 50, 53, 57], // Dm
  [38, 50, 53, 57], // Dm
  [34, 50, 53, 58], // Bb
  [31, 50, 55, 58], // Gm
  [38, 50, 53, 57], // Dm
  [34, 50, 53, 58], // Bb
  [31, 50, 55, 58], // Gm
  [33, 49, 52, 57], // A (harmonic-minor C#)
  [29, 48, 53, 57], // F
  [36, 48, 52, 55], // C
  [38, 50, 53, 57], // Dm
  [34, 50, 53, 58], // Bb
  [31, 50, 55, 58], // Gm
  [38, 50, 53, 57], // Dm
  [39, 51, 55, 58], // Eb (Neapolitan colour: the curse)
  [33, 49, 52, 57], // A
];

// Music-box locket melody: [beat offset, MIDI, length in beats] per bar.
const MELODY: readonly (readonly [number, number, number])[][] = [
  [[0, 69, 1], [1, 74, 1], [2, 77, 1]],
  [[0, 76, 2], [2, 74, 1]],
  [[0, 74, 1], [1, 70, 1], [2, 74, 1]],
  [[0, 70, 1.5], [1.5, 69, 0.5], [2, 67, 1]],
  [[0, 69, 1], [1, 74, 1], [2, 81, 1]],
  [[0, 77, 2], [2, 74, 1]],
  [[0, 76, 1], [1, 74, 1], [2, 70, 1]],
  [[0, 73, 2], [2, 69, 1]],
  [[0, 81, 1.5], [1.5, 79, 0.5], [2, 77, 1]],
  [[0, 76, 2], [2, 72, 1]],
  [[0, 74, 1], [1, 77, 1], [2, 81, 1]],
  [[0, 82, 2], [2, 81, 1]],
  [[0, 79, 1], [1, 77, 1], [2, 74, 1]],
  [[0, 77, 1.5], [1.5, 76, 0.5], [2, 74, 1]],
  [[0, 75, 1], [1, 74, 1], [2, 70, 1]],
  [[0, 73, 3]],
];

const hz = (midi: number) => 440 * Math.pow(2, (midi - 69) / 12);

export interface DavyJonesEngine {
  /** Schedule one bar (absolute bar index since start) at audio time `t`. */
  scheduleBar(barIndex: number, t: number): void;
  /** Start the continuous sea bed at time `t`. */
  startSea(t: number): void;
  /** Stop continuous sources at time `t`. */
  stopSea(t: number): void;
}

export function createDavyJonesEngine(ctx: BaseAudioContext, dest: AudioNode): DavyJonesEngine {
  // ---- shared buses ----
  const dry = ctx.createGain();
  dry.gain.value = 1;
  dry.connect(dest);

  // Long, dark cave reverb (generated impulse).
  const seconds = 3.4;
  const len = Math.floor(ctx.sampleRate * seconds);
  const impulse = ctx.createBuffer(2, len, ctx.sampleRate);
  let seed = 7;
  const rand = () => {
    seed = (seed * 16807) % 2147483647;
    return seed / 2147483647;
  };
  for (let ch = 0; ch < 2; ch++) {
    const data = impulse.getChannelData(ch);
    for (let i = 0; i < len; i++) data[i] = (rand() * 2 - 1) * Math.pow(1 - i / len, 2.6);
  }
  const verb = ctx.createConvolver();
  verb.buffer = impulse;
  const verbTone = ctx.createBiquadFilter();
  verbTone.type = "lowpass";
  verbTone.frequency.value = 2600;
  const wet = ctx.createGain();
  wet.gain.value = 0.55;
  const verbIn = ctx.createGain();
  verbIn.connect(verb);
  verb.connect(verbTone);
  verbTone.connect(wet);
  wet.connect(dest);

  // Echo for the music box (dotted, filtered, slowly dying).
  const echo = ctx.createDelay(2);
  echo.delayTime.value = DJ_BEAT * 0.75;
  const echoFb = ctx.createGain();
  echoFb.gain.value = 0.34;
  const echoTone = ctx.createBiquadFilter();
  echoTone.type = "lowpass";
  echoTone.frequency.value = 2200;
  const echoOut = ctx.createGain();
  echoOut.gain.value = 0.42;
  echo.connect(echoTone);
  echoTone.connect(echoFb);
  echoFb.connect(echo);
  echoTone.connect(echoOut);
  echoOut.connect(dry);
  echoOut.connect(verbIn);

  // Shared noise buffer for the sea and the creaks.
  const noise = ctx.createBuffer(1, ctx.sampleRate * 4, ctx.sampleRate);
  {
    const d = noise.getChannelData(0);
    let b0 = 0, b1 = 0, b2 = 0;
    for (let i = 0; i < d.length; i++) {
      const w = rand() * 2 - 1;
      // Pinkish noise: softer and more "ocean" than white noise.
      b0 = 0.99765 * b0 + w * 0.099046;
      b1 = 0.963 * b1 + w * 0.2965164;
      b2 = 0.57 * b2 + w * 1.0526913;
      d[i] = (b0 + b1 + b2 + w * 0.1848) * 0.22;
    }
  }

  const env = (g: GainNode, t: number, peak: number, attack: number, hold: number, release: number) => {
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(peak, t + attack);
    g.gain.setValueAtTime(peak, t + attack + hold);
    g.gain.linearRampToValueAtTime(0, t + attack + hold + release);
  };

  // ---- voices ----
  function pad(t: number, notes: number[], dur: number, vol: number) {
    const lp = ctx.createBiquadFilter();
    lp.type = "lowpass";
    lp.frequency.setValueAtTime(380, t);
    lp.frequency.linearRampToValueAtTime(720, t + dur * 0.5);
    lp.frequency.linearRampToValueAtTime(420, t + dur + 1.4);
    lp.Q.value = 0.6;
    const g = ctx.createGain();
    env(g, t, vol, 1.1, Math.max(0, dur - 1.1), 1.6);
    lp.connect(g);
    g.connect(dry);
    g.connect(verbIn);
    for (const n of notes) {
      for (const cents of [-7, 6]) {
        const o = ctx.createOscillator();
        o.type = "sawtooth";
        o.frequency.value = hz(n);
        o.detune.value = cents;
        o.connect(lp);
        o.start(t);
        o.stop(t + dur + 1.8);
      }
    }
  }

  function bass(t: number, midi: number, vol: number) {
    const g = ctx.createGain();
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(vol, t + 0.03);
    g.gain.exponentialRampToValueAtTime(0.0001, t + DJ_BEAT * 2.2);
    const lp = ctx.createBiquadFilter();
    lp.type = "lowpass";
    lp.frequency.value = 340;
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
    g2.gain.value = 0.35;
    o1.connect(g);
    o2.connect(g2);
    g2.connect(g);
    for (const o of [o1, o2]) {
      o.start(t);
      o.stop(t + DJ_BEAT * 2.4);
    }
  }

  function pluckChord(t: number, notes: number[], vol: number) {
    const lp = ctx.createBiquadFilter();
    lp.type = "lowpass";
    lp.frequency.value = 1500;
    lp.connect(dry);
    lp.connect(verbIn);
    for (const n of notes) {
      const o = ctx.createOscillator();
      o.type = "triangle";
      o.frequency.value = hz(n + 12);
      const g = ctx.createGain();
      g.gain.setValueAtTime(0, t);
      g.gain.linearRampToValueAtTime(vol, t + 0.012);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 0.7);
      o.connect(g);
      g.connect(lp);
      o.start(t);
      o.stop(t + 0.75);
    }
  }

  function musicBox(t: number, midi: number, vol: number) {
    const f = hz(midi);
    const out = ctx.createGain();
    out.gain.value = 1;
    out.connect(dry);
    out.connect(echo);
    out.connect(verbIn);
    // Comb-tine partials: a bright, slightly inharmonic metallic ping.
    const partials: [number, number, number][] = [
      [1, 1, 1.7],
      [3.01, 0.22, 0.45],
      [5.43, 0.1, 0.22],
      [8.1, 0.04, 0.1],
    ];
    for (const [ratio, amp, decay] of partials) {
      const o = ctx.createOscillator();
      o.type = "sine";
      o.frequency.value = f * ratio;
      const g = ctx.createGain();
      g.gain.setValueAtTime(0, t);
      g.gain.linearRampToValueAtTime(vol * amp, t + 0.004);
      g.gain.setTargetAtTime(0, t + 0.006, decay / 3.2);
      o.connect(g);
      g.connect(out);
      o.start(t);
      o.stop(t + decay * 1.6 + 0.1);
    }
  }

  function organ(t: number, notes: number[], dur: number, vol: number) {
    const lp = ctx.createBiquadFilter();
    lp.type = "lowpass";
    lp.frequency.value = 1900;
    const g = ctx.createGain();
    env(g, t, vol, 1.6, Math.max(0, dur - 1.6), 2.4);
    // Slow tremolo, like air through old pipes.
    const trem = ctx.createOscillator();
    trem.frequency.value = 4.6;
    const tremDepth = ctx.createGain();
    tremDepth.gain.value = vol * 0.18;
    trem.connect(tremDepth);
    tremDepth.connect(g.gain);
    trem.start(t);
    trem.stop(t + dur + 4.2);
    lp.connect(g);
    const dryPart = ctx.createGain();
    dryPart.gain.value = 0.45;
    g.connect(dryPart);
    dryPart.connect(dry);
    g.connect(verbIn);
    const drawbars: [number, number][] = [[0.5, 0.5], [1, 1], [2, 0.55], [3, 0.3], [4, 0.2], [6, 0.08]];
    for (const n of notes) {
      for (const [ratio, amp] of drawbars) {
        const o = ctx.createOscillator();
        o.type = "sine";
        o.frequency.value = hz(n) * ratio;
        const og = ctx.createGain();
        og.gain.value = amp;
        o.connect(og);
        og.connect(lp);
        o.start(t);
        o.stop(t + dur + 4.2);
      }
    }
  }

  function bell(t: number, vol: number) {
    const f = hz(50); // D3: a distant tolling ship's bell
    const out = ctx.createGain();
    out.gain.value = 0.35;
    out.connect(dry);
    const send = ctx.createGain();
    send.gain.value = 1;
    out.connect(send);
    send.connect(verbIn);
    const partials: [number, number, number][] = [[0.5, 0.6, 6], [1, 1, 5], [2.0, 0.5, 3.6], [2.76, 0.35, 2.6], [5.4, 0.18, 1.4], [8.93, 0.08, 0.8]];
    for (const [ratio, amp, decay] of partials) {
      const o = ctx.createOscillator();
      o.type = "sine";
      o.frequency.value = f * ratio;
      const g = ctx.createGain();
      g.gain.setValueAtTime(0, t);
      g.gain.linearRampToValueAtTime(vol * amp, t + 0.006);
      g.gain.setTargetAtTime(0, t + 0.01, decay / 3.5);
      o.connect(g);
      g.connect(send);
      o.start(t);
      o.stop(t + decay * 1.4);
    }
  }

  function creak(t: number, vol: number, pitch: number) {
    const src = ctx.createBufferSource();
    src.buffer = noise;
    const bp = ctx.createBiquadFilter();
    bp.type = "bandpass";
    bp.Q.value = 14;
    bp.frequency.setValueAtTime(420 * pitch, t);
    bp.frequency.exponentialRampToValueAtTime(250 * pitch, t + 0.9);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(vol, t + 0.25);
    g.gain.linearRampToValueAtTime(vol * 0.6, t + 0.6);
    g.gain.linearRampToValueAtTime(0, t + 1.05);
    src.connect(bp);
    bp.connect(g);
    g.connect(dry);
    g.connect(verbIn);
    src.start(t, rand() * 3);
    src.stop(t + 1.1);
  }

  // ---- the sea (continuous) ----
  const seaNodes: AudioScheduledSourceNode[] = [];
  function startSea(t: number) {
    const layers: { lp: number; hp: number; base: number; depth: number; rate: number; phaseDelay: number }[] = [
      { lp: 520, hp: 60, base: 0.05, depth: 0.04, rate: 0.071, phaseDelay: 0 },
      { lp: 2400, hp: 900, base: 0.008, depth: 0.007, rate: 0.053, phaseDelay: 3.1 },
    ];
    for (const layer of layers) {
      const src = ctx.createBufferSource();
      src.buffer = noise;
      src.loop = true;
      const lp = ctx.createBiquadFilter();
      lp.type = "lowpass";
      lp.frequency.value = layer.lp;
      const hp = ctx.createBiquadFilter();
      hp.type = "highpass";
      hp.frequency.value = layer.hp;
      const g = ctx.createGain();
      g.gain.value = layer.base;
      const lfo = ctx.createOscillator();
      lfo.frequency.value = layer.rate;
      const depth = ctx.createGain();
      depth.gain.value = layer.depth;
      lfo.connect(depth);
      depth.connect(g.gain);
      src.connect(hp);
      hp.connect(lp);
      lp.connect(g);
      g.connect(dry);
      g.connect(verbIn);
      src.start(t, layer.phaseDelay % 4);
      lfo.start(t + layer.phaseDelay);
      seaNodes.push(src, lfo);
    }
  }
  function stopSea(t: number) {
    for (const n of seaNodes.splice(0)) {
      try {
        n.stop(t);
      } catch {
        /* already stopped */
      }
    }
  }

  // ---- arrangement ----
  function scheduleBar(barIndex: number, t: number) {
    const bar = barIndex % DJ_LOOP_BARS;
    const loop = Math.floor(barIndex / DJ_LOOP_BARS);
    const chord = CHORDS[bar];
    const [root, ...voicing] = chord;
    const intro = loop === 0 && bar < 2;

    // Cursed strings: always there, very soft.
    pad(t, voicing, DJ_BAR, 0.011);

    // Waltz bass on the downbeat.
    if (!intro) bass(t, root, 0.16);

    // Soft "oom-pah-pah" plucks on beats 2 and 3 once the theme is underway.
    if (bar >= 4 && !(loop % 2 === 1 && bar >= 12)) {
      pluckChord(t + DJ_BEAT, voicing, 0.012);
      pluckChord(t + DJ_BEAT * 2, voicing, 0.009);
    }

    // The locket melody. Odd loops thin out so it never wears thin.
    const mel = MELODY[bar];
    const playMelody = loop % 2 === 0 ? true : bar < 4 || (bar >= 8 && bar < 12);
    if (playMelody && !intro) {
      const lift = loop % 2 === 1 ? 12 : 0;
      const vol = loop % 2 === 1 ? 0.05 : 0.075;
      for (const [beat, midi] of mel) musicBox(t + beat * DJ_BEAT, midi + lift, vol);
    } else if (loop % 2 === 1 && !intro) {
      // Ghost fragments: only the first note of the bar, far away.
      musicBox(t, mel[0][1] + 12, 0.028);
    }

    // Pipe-organ swells: Davy Jones at his organ.
    const organBars = loop % 2 === 0 ? [8, 12] : [0, 4, 8, 12];
    if (organBars.includes(bar)) {
      const nextVoicing = CHORDS[(bar + 1) % DJ_LOOP_BARS].slice(1);
      organ(t, voicing.map((n) => n + 12), DJ_BAR, 0.0065);
      organ(t + DJ_BAR, nextVoicing.map((n) => n + 12), DJ_BAR, 0.0055);
      organ(t, [root + 12], DJ_BAR * 2, 0.008);
    }

    // A ship's bell tolls at the top of every other loop, and creaking timbers drift in.
    if (bar === 0 && loop % 2 === 1) bell(t, 0.05);
    if (bar === 0 && loop === 0) bell(t + 0.2, 0.035);
    if (bar % 5 === 2) creak(t + DJ_BEAT * (0.5 + (barIndex % 3) * 0.6), 0.03, 0.85 + (barIndex % 4) * 0.08);
  }

  return { scheduleBar, startSea, stopSea };
}
