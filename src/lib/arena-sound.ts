/** Browsers keep these files for a day, so a sheet that gains new sounds also needs a new address. Raise its number whenever it changes. */
const VERSION: Record<string, number> = { "roulette/sfx": 2 };
export const soundUrl = (id: string, name: string) => { const v = VERSION[`${id}/${name}`]; return `/arena/snd/${id}/${name}.mp3${v ? `?v=${v}` : ""}`; };
