/**
 * The two rarest devil fruits in Devil Fruit Roulette. Nobody finds them by luck: each has to be won first, and from
 * then on it can turn up on that captain's own wheel, all by itself. Nothing has to be equipped.
 */
export type CelestialFruit = "joy" | "akuma";
export const NIKA_TIER = 48;
export const CELESTIAL_FRUITS: readonly { id: CelestialFruit; name: string; full: string; how: string; does: string; tag: string }[] = [
  { id: "joy", name: "Nika Fruit", full: "Hito Hito no Mi, Model: Nika", how: `Reach tier ${NIKA_TIER} on the Season II pass`, tag: `PASS TIER ${NIKA_TIER}`, does: "The biggest hit in the game, and you bounce back with some health." },
  { id: "akuma", name: "Akuma no Mi", full: "Imu’s devil fruit", how: "Defeat Imu in the weekly raid", tag: "BEAT IMU", does: "A crushing hit that steals half their power and turns their screen upside down." },
];

/**
 * A creator's own devil fruit: as strong as a Mythic, and one of a kind. It belongs to whoever owns the matching
 * one-of-one skin (see ONE_OF_ONE), and nobody else can find it, copy it or be handed it.
 */
export type CreatorFruit = "band";
export const CREATOR_FRUITS: readonly { id: CreatorFruit; skin: string; name: string; full: string; does: string }[] = [
  { id: "band", skin: "headband-captain", name: "Headband Fruit", full: "JackTheBus’s devil fruit", does: "Ties them up and spins them out. Then you lock in: your power bar starts again a third full." },
];
/** A devil fruit won in a tournament, and nowhere else. It is the captain's for good, as long as they have the skin that came with it. */
export type PrizeFruit = "flame";
export const PRIZE_FRUITS: readonly { id: PrizeFruit; name: string; full: string; how: string; does: string; tag: string }[] = [
  { id: "flame", name: "Flame Fruit", full: "Mera Mera no Mi", how: "Finish in the top 3 of the Grand Corrida", tag: "TOP 3 OF THE CORRIDA", does: "A fist of fire as big as you are. They keep burning, and for a while every hit of yours burns them too." },
];
/** A creator's own victory animation, filmed (see scripts/art). It plays by itself when they win wearing their skin. */
export const CREATOR_FILMS: readonly { skin: string; name: string; film: string; at: number; does: string }[] = [
  { skin: "headband-captain", name: "Last Stop", film: "last-stop", at: 15.55, does: "Your headband ties them up, becomes a road across the sky, and your bus comes down it." },
];
/** Every fruit a captain has to own before it can turn up on their wheel. */
export type WonFruit = CelestialFruit | CreatorFruit | PrizeFruit;
