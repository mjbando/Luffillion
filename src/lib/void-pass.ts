export type SeasonPassTrack = "free" | "paid";
/** Where a captain stands on the Season II pass. `claimed` holds "free:7", "paid:12" and so on. */
export interface SeasonPassState { signedIn: boolean; premium: boolean; xp: number; tier: number; claimed: string[]; /** Season 1 rewards that were still waiting and were just handed over. */ fromSeason1: number }
