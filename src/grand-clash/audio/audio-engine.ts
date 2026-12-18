import type {
  CombatVisualEvent,
  GrandClashFighterId,
  GrandClashStageId,
} from "../types";
import {
  ANNOUNCER_ATLAS_URL,
  ANNOUNCER_CUES,
  type AnnouncerCueId,
} from "./announcer-manifest";

export type MusicTrackId =
  | "none"
  | "menu"
  | "marineford"
  | "onigashima"
  | "fishman-island"
  | "thriller-bark"
  | "zou";

const CUE_PRIORITY: Partial<Record<AnnouncerCueId, number>> = {
  game: 100,
  victory: 98,
  defeat: 98,
  clash: 95,
  sudden_death: 94,
  three: 90,
  two: 90,
  one: 90,
  ultimate_ready: 85,
  triple_ko: 84,
  double_ko: 82,
  incredible_comeback: 80,
  unstoppable: 78,
  first_ko: 75,
  final_stock: 74,
  shield_break: 70,
  perfect_guard: 68,
  thirty_seconds: 66,
};

const TRACK_SCALES: Record<Exclude<MusicTrackId, "none">, { bpm: number; bass: number[]; lead: number[] }> = {
  menu: {
    bpm: 128,
    bass: [110, 110, 146.83, 164.81, 130.81, 146.83, 164.81, 196.0],
    lead: [440, 523.25, 587.33, 659.25, 587.33, 523.25, 783.99, 659.25],
  },
  marineford: {
    bpm: 138,
    bass: [98, 98, 130.81, 146.83, 116.54, 130.81, 146.83, 110],
    lead: [392, 466.16, 523.25, 587.33, 622.25, 587.33, 523.25, 466.16],
  },
  onigashima: {
    bpm: 148,
    bass: [82.41, 82.41, 98, 110, 123.47, 110, 98, 92.5],
    lead: [329.63, 392, 440, 493.88, 587.33, 493.88, 440, 369.99],
  },
  "fishman-island": {
    bpm: 122,
    bass: [130.81, 164.81, 196, 174.61, 146.83, 174.61, 196, 220],
    lead: [523.25, 659.25, 783.99, 698.46, 659.25, 587.33, 659.25, 783.99],
  },
  "thriller-bark": {
    bpm: 132,
    bass: [110, 103.83, 98, 92.5, 110, 123.47, 116.54, 92.5],
    lead: [440, 466.16, 523.25, 493.88, 440, 415.3, 440, 554.37],
  },
  zou: {
    bpm: 126,
    bass: [110, 146.83, 164.81, 146.83, 130.81, 164.81, 196, 164.81],
    lead: [440, 587.33, 659.25, 783.99, 659.25, 587.33, 523.25, 587.33],
  },
};

export class GrandClashAudioEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private announcerGain: GainNode | null = null;
  private musicGain: GainNode | null = null;
  private sfxGain: GainNode | null = null;
  private ambienceGain: GainNode | null = null;

  private atlasBuffer: AudioBuffer | null = null;
  private atlasLoading = false;
  private activeVoiceSource: AudioBufferSourceNode | null = null;
  private activeVoicePriority = 0;
  private activeVoiceUntil = 0;

  private currentTrack: MusicTrackId = "none";
  private musicTimer: ReturnType<typeof setInterval> | null = null;
  private musicStep = 0;
  private ambienceNode: AudioBufferSourceNode | null = null;

  private volumes = {
    master: 0.85,
    announcer: 0.95,
    music: 0.65,
    sfx: 0.85,
    ambience: 0.6,
  };

  unlock(): void {
    if (typeof window === "undefined") return;
    if (!this.ctx) {
      const AudioCtor = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtor) return;
      this.ctx = new AudioCtor();

      this.masterGain = this.ctx.createGain();
      this.announcerGain = this.ctx.createGain();
      this.musicGain = this.ctx.createGain();
      this.sfxGain = this.ctx.createGain();
      this.ambienceGain = this.ctx.createGain();

      // Stadium Announcer presence EQ + compressor chain
      const hp = this.ctx.createBiquadFilter();
      hp.type = "highpass";
      hp.frequency.value = 105;

      const presence = this.ctx.createBiquadFilter();
      presence.type = "peaking";
      presence.frequency.value = 2850;
      presence.gain.value = 3.2;

      const comp = this.ctx.createDynamicsCompressor();
      comp.threshold.value = -16;
      comp.ratio.value = 3.5;

      this.announcerGain.connect(hp);
      hp.connect(presence);
      presence.connect(comp);
      comp.connect(this.masterGain);

      this.musicGain.connect(this.masterGain);
      this.sfxGain.connect(this.masterGain);
      this.ambienceGain.connect(this.masterGain);
      this.masterGain.connect(this.ctx.destination);

      this.syncVolumeNodes();
      this.startOceanAmbience();
    }

    if (this.ctx.state === "suspended") {
      void this.ctx.resume();
    }
    if (!this.atlasBuffer && !this.atlasLoading) {
      void this.loadAnnouncerAtlas();
    }
  }

  setVolumes(vols: Partial<typeof this.volumes>): void {
    this.volumes = { ...this.volumes, ...vols };
    this.syncVolumeNodes();
  }

  private syncVolumeNodes(): void {
    if (!this.ctx || !this.masterGain || !this.announcerGain || !this.musicGain || !this.sfxGain || !this.ambienceGain) return;
    const t = this.ctx.currentTime;
    this.masterGain.gain.setTargetAtTime(this.volumes.master, t, 0.02);
    this.announcerGain.gain.setTargetAtTime(this.volumes.announcer * 1.15, t, 0.02);
    this.musicGain.gain.setTargetAtTime(this.volumes.music * 0.22, t, 0.04);
    this.sfxGain.gain.setTargetAtTime(this.volumes.sfx * 0.42, t, 0.02);
    this.ambienceGain.gain.setTargetAtTime(this.volumes.ambience * 0.09, t, 0.05);
  }

  private async loadAnnouncerAtlas(): Promise<void> {
    if (!this.ctx) return;
    this.atlasLoading = true;
    try {
      const res = await fetch(ANNOUNCER_ATLAS_URL);
      const arr = await res.arrayBuffer();
      this.atlasBuffer = await this.ctx.decodeAudioData(arr);
    } catch {
      /* Graceful fallback if offline before cache */
    } finally {
      this.atlasLoading = false;
    }
  }

  playAnnouncer(cueId: AnnouncerCueId): void {
    this.unlock();
    if (!this.ctx || !this.announcerGain || this.volumes.announcer <= 0.01) return;

    const prio = CUE_PRIORITY[cueId] ?? 50;
    const now = this.ctx.currentTime;
    if (now < this.activeVoiceUntil && prio < this.activeVoicePriority) {
      return;
    }

    if (this.activeVoiceSource) {
      try {
        this.activeVoiceSource.stop();
      } catch {
        /* already ended */
      }
      this.activeVoiceSource = null;
    }

    const cue = ANNOUNCER_CUES[cueId];
    if (!cue) return;

    if (this.atlasBuffer) {
      const src = this.ctx.createBufferSource();
      src.buffer = this.atlasBuffer;
      src.connect(this.announcerGain);
      src.start(0, cue.offset, cue.duration);
      this.activeVoiceSource = src;
      this.activeVoicePriority = prio;
      this.activeVoiceUntil = now + cue.duration * 0.92;
    }
  }

  announceFighter(fighterId: GrandClashFighterId): void {
    const map: Record<GrandClashFighterId, AnnouncerCueId> = {
      luffy: "fighter_luffy",
      zoro: "fighter_zoro",
      nami: "fighter_nami",
      usopp: "fighter_usopp",
      sanji: "fighter_sanji",
      chopper: "fighter_chopper",
      robin: "fighter_robin",
      franky: "fighter_franky",
      brook: "fighter_brook",
      jinbe: "fighter_jinbe",
    };
    this.playAnnouncer(map[fighterId]);
  }

  announceStage(stageId: GrandClashStageId): void {
    const map: Record<GrandClashStageId, AnnouncerCueId> = {
      marineford: "stage_marineford",
      onigashima: "stage_onigashima",
      "fishman-island": "stage_fishman_island",
      "thriller-bark": "stage_thriller_bark",
      zou: "stage_zou",
    };
    this.playAnnouncer(map[stageId]);
  }

  setMusicTrack(track: MusicTrackId): void {
    if (this.currentTrack === track) return;
    this.currentTrack = track;
    if (this.musicTimer) {
      clearInterval(this.musicTimer);
      this.musicTimer = null;
    }
    if (track === "none") return;

    const spec = TRACK_SCALES[track];
    const stepMs = Math.round((60 / spec.bpm / 2) * 1000);
    this.musicStep = 0;

    this.musicTimer = setInterval(() => {
      if (!this.ctx || !this.musicGain || this.ctx.state !== "running" || this.volumes.music <= 0.01) return;
      const idx = this.musicStep % spec.lead.length;
      const now = this.ctx.currentTime;

      // Bass pulse on eighth notes
      if (this.musicStep % 2 === 0) {
        const bOsc = this.ctx.createOscillator();
        const bEnv = this.ctx.createGain();
        bOsc.type = "triangle";
        bOsc.frequency.setValueAtTime(spec.bass[idx], now);
        bEnv.gain.setValueAtTime(0.32, now);
        bEnv.gain.exponentialRampToValueAtTime(0.001, now + stepMs / 1000 * 1.7);
        bOsc.connect(bEnv);
        bEnv.connect(this.musicGain);
        bOsc.start(now);
        bOsc.stop(now + stepMs / 1000 * 1.8);
      }

      // Heroic melody synth voice
      const lOsc = this.ctx.createOscillator();
      const lEnv = this.ctx.createGain();
      lOsc.type = track === "thriller-bark" ? "sine" : "sawtooth";
      lOsc.frequency.setValueAtTime(spec.lead[idx], now);
      lEnv.gain.setValueAtTime(0.14, now);
      lEnv.gain.exponentialRampToValueAtTime(0.001, now + stepMs / 1000 * 0.9);
      lOsc.connect(lEnv);
      lEnv.connect(this.musicGain);
      lOsc.start(now);
      lOsc.stop(now + stepMs / 1000);

      this.musicStep++;
    }, stepMs);
  }

  private startOceanAmbience(): void {
    if (!this.ctx || !this.ambienceGain || this.ambienceNode) return;
    const len = this.ctx.sampleRate * 3;
    const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const ch = buf.getChannelData(0);
    let last = 0;
    for (let i = 0; i < len; i++) {
      const white = Math.random() * 2 - 1;
      last = (last + 0.02 * white) / 1.02;
      ch[i] = last * 1.8 * (0.65 + 0.35 * Math.sin((i / len) * Math.PI * 2));
    }
    const src = this.ctx.createBufferSource();
    src.buffer = buf;
    src.loop = true;
    const lp = this.ctx.createBiquadFilter();
    lp.type = "lowpass";
    lp.frequency.value = 420;
    src.connect(lp);
    lp.connect(this.ambienceGain);
    src.start();
    this.ambienceNode = src;
  }

  playCombatEvents(events: CombatVisualEvent[]): void {
    for (const ev of events) {
      if (ev.kind === "announcer" && ev.cue && ev.cue in ANNOUNCER_CUES) {
        this.playAnnouncer(ev.cue as AnnouncerCueId);
      } else if (ev.kind === "hit") {
        this.playSfx((ev.power ?? 7) >= 11 ? "hit-heavy" : "hit-light");
      } else if (ev.kind === "parry") {
        this.playSfx("parry");
      } else if (ev.kind === "shield-break") {
        this.playSfx("shield-break");
      } else if (ev.kind === "ko") {
        this.playSfx("ko");
      } else if (ev.kind === "explosion") {
        this.playSfx("explosion");
      } else if (ev.kind === "jump") {
        this.playSfx("jump");
      } else if (ev.kind === "dodge") {
        this.playSfx("dodge");
      }
    }
  }

  playSfx(kind: "ui-click" | "ui-confirm" | "hit-light" | "hit-heavy" | "jump" | "dodge" | "parry" | "shield-break" | "ko" | "explosion"): void {
    this.unlock();
    if (!this.ctx || !this.sfxGain || this.volumes.sfx <= 0.01) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.connect(g);
    g.connect(this.sfxGain);

    switch (kind) {
      case "ui-click":
        osc.type = "sine";
        osc.frequency.setValueAtTime(660, now);
        osc.frequency.exponentialRampToValueAtTime(880, now + 0.05);
        g.gain.setValueAtTime(0.2, now);
        g.gain.exponentialRampToValueAtTime(0.001, now + 0.06);
        osc.start(now);
        osc.stop(now + 0.06);
        break;
      case "ui-confirm":
        osc.type = "triangle";
        osc.frequency.setValueAtTime(523.25, now);
        osc.frequency.setValueAtTime(783.99, now + 0.06);
        g.gain.setValueAtTime(0.28, now);
        g.gain.exponentialRampToValueAtTime(0.001, now + 0.18);
        osc.start(now);
        osc.stop(now + 0.18);
        break;
      case "jump":
        osc.type = "sine";
        osc.frequency.setValueAtTime(220, now);
        osc.frequency.exponentialRampToValueAtTime(480, now + 0.1);
        g.gain.setValueAtTime(0.18, now);
        g.gain.exponentialRampToValueAtTime(0.001, now + 0.11);
        osc.start(now);
        osc.stop(now + 0.11);
        break;
      case "dodge":
        osc.type = "triangle";
        osc.frequency.setValueAtTime(420, now);
        osc.frequency.exponentialRampToValueAtTime(170, now + 0.1);
        g.gain.setValueAtTime(0.2, now);
        g.gain.exponentialRampToValueAtTime(0.001, now + 0.11);
        osc.start(now);
        osc.stop(now + 0.11);
        break;
      case "hit-light":
        osc.type = "sawtooth";
        osc.frequency.setValueAtTime(210, now);
        osc.frequency.exponentialRampToValueAtTime(85, now + 0.08);
        g.gain.setValueAtTime(0.34, now);
        g.gain.exponentialRampToValueAtTime(0.001, now + 0.09);
        osc.start(now);
        osc.stop(now + 0.09);
        break;
      case "hit-heavy":
        osc.type = "square";
        osc.frequency.setValueAtTime(150, now);
        osc.frequency.exponentialRampToValueAtTime(48, now + 0.18);
        g.gain.setValueAtTime(0.48, now);
        g.gain.exponentialRampToValueAtTime(0.001, now + 0.19);
        osc.start(now);
        osc.stop(now + 0.19);
        break;
      case "parry":
        osc.type = "sine";
        osc.frequency.setValueAtTime(1046.5, now);
        osc.frequency.exponentialRampToValueAtTime(1567.98, now + 0.16);
        g.gain.setValueAtTime(0.38, now);
        g.gain.exponentialRampToValueAtTime(0.001, now + 0.18);
        osc.start(now);
        osc.stop(now + 0.18);
        break;
      case "shield-break":
      case "explosion":
      case "ko":
        osc.type = "sawtooth";
        osc.frequency.setValueAtTime(kind === "ko" ? 190 : 120, now);
        osc.frequency.exponentialRampToValueAtTime(32, now + 0.36);
        g.gain.setValueAtTime(0.55, now);
        g.gain.exponentialRampToValueAtTime(0.001, now + 0.38);
        osc.start(now);
        osc.stop(now + 0.38);
        break;
    }
  }

  dispose(): void {
    if (this.musicTimer) clearInterval(this.musicTimer);
    if (this.ambienceNode) {
      try { this.ambienceNode.stop(); } catch { /* ignore */ }
    }
    if (this.ctx) {
      void this.ctx.close();
      this.ctx = null;
    }
  }
}

export const grandClashAudio = new GrandClashAudioEngine();
