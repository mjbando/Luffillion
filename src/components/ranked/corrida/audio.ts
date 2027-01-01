/** The Colosseum's own band and its crowd: one theme for each act, and one sheet of effects. */
import { RaidSound, type SoundInfo } from "../raid/sound";
import music from "./music.json";
import sfx from "./sfx.json";

const LEVEL: Record<string, number> = { steps: 0.6, chain: 0.75, roar: 0.62, land: 0.85, sting: 0.7, title: 0.85, roll: 0.6, rise: 0.7, heart: 0.9, champion: 0.95, bang: 0.24, win: 0.8, climb: 0.45, fall: 0.6, bell: 0.7, act: 0.75, tap: 0.35, cage: 0.6 };
const INFO = { music, sfx } as unknown as SoundInfo;
const get = async (n: string) => { const r = await fetch(`${(globalThis as { CORRIDA_SND?: string }).CORRIDA_SND ?? "/arena/snd/corrida/"}${n}.mp3`); if (!r.ok) throw new Error(n); return r.arrayBuffer(); };
let S: RaidSound | null = null, muted = false, beat: (bpm: number, inSeconds: number) => void = () => undefined, track = "";
export const actTrack = (act: number) => `m${act + 1}`;
/** Phones only let sound begin inside a tap, so this has to be called from one. */
export async function wake(first: string) { if (!S) { S = new RaidSound(get, INFO, LEVEL, [first]); S.mute(muted); S.onStart = (b, d) => beat(b, d); } await S.start(); if (track) theme(track); }
export const awake = () => !!S?.ctx;
export function theme(n: string, fade = 1.2) { track = n; if (!S?.ctx) return; S.music(n, fade); if (n) void S.need(n).catch(() => undefined); }
export const sound = (n: string, delay = 0, vol = 1, rate = 1) => S?.play(n, vol, rate, delay);
export const hush = (level: number, d: number, muffle = false) => S?.duck(level, d, muffle);
export function setMute(m: boolean) { muted = m; S?.mute(m); }
export function onBeat(f: typeof beat) { beat = f; }
export function sleep() { S?.stop(); S = null; track = ""; }
