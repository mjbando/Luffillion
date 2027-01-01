import { ARENA_CELESTIAL, CELESTIAL_POOL, RAID_CELESTIAL, SEASON2_CHARACTERS } from "@/data/season2-characters";
import CharacterPortrait from "../../CharacterPortrait";

export { ARENA_CELESTIAL, RAID_CELESTIAL };
/** The celestials, on their own 104x92 strips. */
export const CELESTIALS = [RAID_CELESTIAL, ARENA_CELESTIAL, ...CELESTIAL_POOL].map((id) => ({ id, art: id.replace("celestial-", ""), name: SEASON2_CHARACTERS.find((c) => c.id === id)!.name }));
export const CHEST_CELESTIALS = CELESTIALS.filter((c) => c.id !== RAID_CELESTIAL && c.id !== ARENA_CELESTIAL);

export default CharacterPortrait;
