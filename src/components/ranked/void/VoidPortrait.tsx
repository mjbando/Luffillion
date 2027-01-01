import { LOKI_RAID, raidPhase } from "@/lib/raid-boss";
import { CELESTIAL_POOL, RAID_CELESTIAL, RAID_CELESTIALS, SEASON2_CHARACTERS } from "@/data/season2-characters";
import CharacterPortrait from "../../CharacterPortrait";

export { RAID_CELESTIAL };
/** The celestials, on their own 104x92 strips. */
export const CELESTIALS = [RAID_CELESTIAL, "celestial-loki", ...CELESTIAL_POOL].map((id) => ({ id, art: id.replace("celestial-", ""), name: SEASON2_CHARACTERS.find((c) => c.id === id)!.name }));
export const CHEST_CELESTIALS = CELESTIALS.filter((c) => !(c.id in RAID_CELESTIALS));
/** Loki stays a secret until his raid opens. */
export const shownCelestials = (now: number = Date.now()) => CELESTIALS.filter((c) => c.id !== "celestial-loki" || raidPhase(LOKI_RAID, now) !== "soon");

export default CharacterPortrait;
