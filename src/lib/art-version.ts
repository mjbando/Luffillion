import { CREATOR_FRUITS } from "./celestial-fruits";
/** Raise this with every push that adds a captain, and list them below. */
export const ART_VERSION = 3, /** Pages older than this don't know about decks, fruits and locked battles, so they have to be refreshed before another match. */ OLDEST_PAGE = 2, ART_HEADER = "x-luffillion-art";
const NEW_IN: Readonly<Record<string, number>> = { ...Object.fromEntries(CREATOR_FRUITS.map((f) => [f.skin, 1])), "celestial-lucy": 3 };
/** A page that was open before a captain existed has no drawing for them and would break, so there they look like Luffy until it is refreshed. */
export function forOldPages<T>(body: T, version: number): T {
  const missing = Object.keys(NEW_IN).filter((id) => !(version >= NEW_IN[id])); if (!missing.length) return body;
  const text = JSON.stringify(body); if (!missing.some((id) => text.includes(`"characterId":"${id}"`))) return body;
  return JSON.parse(missing.reduce((t, id) => t.replaceAll(`"characterId":"${id}"`, `"characterId":"luffy"`), text)) as T;
}
