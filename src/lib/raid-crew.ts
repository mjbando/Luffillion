/** Real captains side by side in a weekly raid: what the page and the server both need to know. */
export const CREW_MAX = 4;
/** How long the lobby stays open for others to join. */
export const CREW_SECONDS = 60;
/** With company already there, nobody new is let in for the last moments. */
export const CREW_DOOR_MS = 5_000;
/** Not heard from for this long in the lobby, or in the fight, and a captain is no longer there. */
export const LOBBY_GONE_MS = 7_000, FIGHT_GONE_MS = 15_000;
/** Once one captain has finished a step, the others get this long before it goes on without them. Two in a row and they are out. */
export const STEP_MS = 32_000, LOAD_MS = 45_000;

export interface CrewSeat { seat: number; name: string; character: string; ready: boolean; /** Left, or lost the connection, once the fight was on. */ gone: boolean }
/** One line of the crew's shared story, in the one order everybody sees. `k` is the step it answers; without it, someone left. */
export interface CrewLine { n: number; seat: number; k: number | null; d: Record<string, unknown> }
export interface CrewReply { crew: string; me: number; status: "open" | "going"; /** Milliseconds left in the lobby. */ left: number; seats: CrewSeat[]; log: CrewLine[]; /** What the others are doing this instant, such as taps in a clash. Never used to settle anything. */ now: Record<number, number> }
