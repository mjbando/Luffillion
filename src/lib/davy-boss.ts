import { JOBS, PIRATES } from "@/data/davy-roster";

/** Every week one Celestial sails in with four Mythics. Whoever beats them wins that Celestial. */
export interface Boss { id: string; ship: string; line: string; tone: string; crew: readonly string[]; hello: string; win: readonly string[]; lose: readonly string[]; steal: readonly string[]; end: readonly [string, string] }
export const BOSSES: readonly Boss[] = [
  { id: "celestial-king-harald", ship: "The Giants' Oath", line: "The king of giants does not row for anybody.", tone: "#ffc86a", crew: ["prime-rayleigh", "loki", "rocks-d-xebec", "joy-boy"], hello: "Small sails. Brave, for something so small.", win: ["The earth remembers my name.", "Kneel, and be spared."], lose: ["Ha! It bites!", "You swing like a giant."], steal: ["You will drink in my hall.", "Come. Elbaph has room."], end: ["Row home, little ones.", "Then take my oath with you, captain."] },
  { id: "celestial-kong", ship: "The Iron Verdict", line: "He ran the whole navy. Your raft is not a problem.", tone: "#8ce8ff", crew: ["saint-ju-peter", "saint-garling", "sengoku", "saint-saturn"], hello: "You are in the way of an order.", win: ["As expected.", "Next."], lose: ["A lapse. It won't happen twice.", "Noted."], steal: ["You are being transferred.", "Report to my deck."], end: ["Case closed.", "...File this one under defeat."] },
  { id: "celestial-ryuma", ship: "The Dragon's Edge", line: "He cut a dragon out of the sky. He is not here to talk.", tone: "#ff9ad0", crew: ["mihawk-strongest", "zoro-conqueror", "kaido-hybrid", "blackbeard-full"], hello: "Draw.", win: ["One stroke.", "Your guard was open."], lose: ["Good steel.", "Again. Faster."], steal: ["You have a swordsman's eyes.", "Walk with me."], end: ["A clean cut.", "So this is how the dragon felt."] },
  { id: "celestial-imu", ship: "The Empty Throne", line: "The throne was never empty. He was only waiting.", tone: "#d08cff", crew: ["saint-nusjuro", "saint-garling", "shanks-divine", "saint-warcury"], hello: "You may stop existing now.", win: ["It was written.", "Erase them."], lose: ["This is not in the record.", "Who allowed that?"], steal: ["They belong to the throne.", "Another light goes out."], end: ["Nobody will remember your flag.", "Impossible. Burn the page."] },
];
/** One pirate for every job, whoever is listed. */
const five = (b: Boss) => JOBS.map((j) => [b.id, ...b.crew].find((id) => PIRATES.get(id)?.job === j)!);
export const bossCrew = (id: string) => { const b = BOSSES.find((x) => x.id === id); return b ? five(b) : null; };

const WEEK = 7 * 86_400_000;
/** Monday at midnight in New York. A new crew comes in every week after it. */
const FIRST = Date.parse("2026-12-28T00:00:00-05:00");
export const bossWeek = (now = Date.now()) => Math.floor((now - FIRST) / WEEK);
export const bossOf = (week: number) => BOSSES[((week % BOSSES.length) + BOSSES.length) % BOSSES.length];
export const bossLeaves = (week: number) => FIRST + (week + 1) * WEEK;
/** Tries a day, for everybody. */
export const BOSS_TRIES = 2;
export interface BossView { id: string; week: number; /** When the crew sails on. */ ends: number; /** Tries left today. */ left: number; /** Beaten already this week. */ won: boolean }
