import { loadSoundFile, playSoundBuffer } from "./sound";
/** Recorded sounds: the chest scenes, the vote and the count-in. Made by art/sounds, kept in public/sounds. */
const BASE = process.env.NEXT_PUBLIC_SOUNDS ?? "/sounds/";
export const loadScore = (name: string) => loadSoundFile(`${BASE}${name}.mp3`);
/** Plays one from `offset` seconds in, catching up if it had to be fetched first. Returns a function that fades it out. */
export function playScore(name: string, offset = 0, volume = 1.7): () => void {
  const asked = performance.now(); let gone = false, stop: (() => void) | null = null;
  loadScore(name)?.then((b) => { if (!gone) stop = playSoundBuffer(b, offset + Math.max(0, (performance.now() - asked) / 1000 - 0.03), volume); }).catch(() => undefined);
  return () => { gone = true; stop?.(); };
}
