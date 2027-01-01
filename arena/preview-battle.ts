/** Made-up battles for the preview's stands: they play by the clock, like real ones, but nobody is in them. */
import { WATCH_DELAY_MS, type WatchCard, type WatchMode, type WatchMove, type WatchRound, type WatchSide, type WatchView } from "@/lib/watch";
import type { HallRoom } from "@/lib/hall";

const side = (username: string, characterId: string, rank: string, rankName: string, place: number, points: number, block: 0 | 1 | 2 | 3): WatchSide => ({ username, characterId, rank, rankName, place, points, block });
const card = (id: string, mode: WatchMode, p1: WatchSide, p2: WatchSide, watching: number): WatchCard => ({ id, mode, p1, p2, final: true, lives: mode === "classic" ? [3, 3] : null, since: Date.now(), watching });
export const battles: WatchCard[] = [
  card("pv-wheel", "roulette", side("Emberjaw", "celestial-lucy", "legend", "Legend", 1, 342, 0), side("Nightjar", "celestial-imu", "champion", "Champion", 3, 296, 2), 41),
  card("pv-classic", "classic", side("Pearl Diver", "celestial-kong", "champion", "Champion", 2, 311, 1), side("Saltlace", "celestial-ryuma", "diamond", "Diamond", 7, 215, 3), 18),
  card("pv-exec", "showdown", side("Old Vane", "zoro", "platinum", "Platinum", 12, 168, 1), side("Gull Haven", "doflamingo", "diamond", "Diamond", 9, 190, 0), 6),
];
const SAY = [["Name a character who appears in the Wano Country Arc.", [["Kozuki Oden", "common"], ["Yamato", "common"], ["Tonoyasu", "epic"], ["Hyogoro", "uncommon"], ["Tokikake", "rare"], ["O-Tama", "common"], ["Ashura Doji", "rare"], ["Omasa", "luffillion"]]], ["Name a ship that has sailed the Grand Line.", [["Thousand Sunny", "common"], ["Red Force", "uncommon"], ["Polar Tang", "uncommon"], ["Saber of Xebec", "luffillion"], ["Moby Dick", "common"], ["Going Merry", "common"], ["Victoria Punk", "epic"], ["Oro Jackson", "uncommon"]]]] as const;
const HURT: Record<string, number> = { common: 34, uncommon: 44, rare: 62, epic: 84, luffillion: 150 };
/** The whole wheel battle, written down once: two rounds, a fruit each, two specials and a knockout. */
function wheel(t0: number): { moves: WatchMove[]; end: number } {
  const L: WatchMove[] = [], hp = [1400, 1400], fruit: (string | null)[] = [null, null], awake = [false, false]; let t = 0, round = 1, q = ""; const put = (r: "p1" | "p2", d: WatchMove["d"]) => L.push({ r, t: t0 + t, d }), eye = () => put("p1", { k: "eye", hp: hp.map((h) => Math.max(0, Math.round(h))), of: 1400, round, q, fruit: [...fruit], awake: [...awake] });
  const hit = (i: 0 | 1, [name, tier]: readonly [string, string], k: number) => { const amt = HURT[tier] * k; put(i ? "p2" : "p1", { k: "hit", t: name, tier, amt, kind: "hit" }); hp[1 - i] -= amt; t += 250; eye(); }, ult = (i: 0 | 1, id: string, d: number) => { put(i ? "p2" : "p1", { k: "ult", id }); t += 2600; hp[1 - i] -= d; eye(); t += 900; };
  eye(); t += 2600; fruit[0] = "flame"; eye(); t += 1100; fruit[1] = "ice"; eye(); t += 1500; q = SAY[0][0]; eye(); t += 900;
  SAY[0][1].forEach((w, n) => { hit(n % 2 ? 1 : 0, w, 1.3); t += 1250; if (n === 4) ult(0, "flame", 260); }); ult(1, "ice", 240); round = 2; q = ""; eye(); t += 2400; fruit[1] = "thunder"; awake[0] = true; eye(); t += 2200; q = SAY[1][0]; eye(); t += 800;
  SAY[1][1].forEach((w, n) => { hit(n % 2 ? 0 : 1, w, 1.7); t += 1150; if (n === 3) ult(1, "thunder", 250); }); ult(0, "flame", 2000); return { moves: L, end: t0 + t };
}
function exec(t0: number): { moves: WatchMove[]; end: number } {
  const L: WatchMove[] = [], hp = [3, 3]; let t = 0, q = ""; const put = (r: "p1" | "p2", d: WatchMove["d"]) => L.push({ r, t: t0 + t, d }), eye = (round: number) => put("p1", { k: "eye", hp: [...hp], of: 3, round, q, side: 0 }); eye(1); t += 2500;
  [1, 0, 1, 1].forEach((loser, n) => { q = SAY[n % 2][0]; eye(n + 1); t += 1200; SAY[n % 2][1].slice(n, n + 4).forEach(([name, tier], i) => { put((i + loser) % 2 ? "p2" : "p1", { k: "pass", name, tier }); t += 1500; }); put(loser ? "p2" : "p1", { k: "boom" }); t += 700; hp[loser]--; q = ""; eye(n + 1); t += 2400; }); return { moves: L, end: t0 + t };
}
const ROUNDS: [string, [string, string, number] | null, [string, string, number] | null, WatchRound["loser"]][] = [["Name a Warlord of the Sea.", ["Mihawk", "common", 2.1], ["Gecko Moria", "uncommon", 3.4], null], ["Name a captain in the Worst Generation.", ["Urouge", "rare", 4.2], null, "p2"], ["Name a marine who has been an admiral.", ["Sengoku", "uncommon", 3.3], ["Kizaru", "common", 1.9], null], ["Name a giant.", null, ["Oimo", "epic", 5.1], "p1"], ["Name a member of the Roger Pirates.", ["Scopper Gaban", "epic", 4], null, "p2"], ["Name a sky island resident.", ["Pagaya", "luffillion", 6.2], null, "p2"]];
/** What the server would say about this battle at this moment. */
export function feedFor(c: WatchCard): (from: number) => Promise<WatchView> {
  const t0 = Date.now() - WATCH_DELAY_MS - 1200, script = c.mode === "roulette" ? wheel(t0) : c.mode === "showdown" ? exec(t0) : null, STEP = 7600, R0 = Date.now() + 2500;
  return async (from) => {
    const now = Date.now(), base = { ...c, now, since: t0, watching: c.watching + Math.round(2 * Math.sin(now / 9000)) };
    if (script) { const ready = script.moves.filter((m) => m.t <= now - WATCH_DELAY_MS), over = now - WATCH_DELAY_MS > script.end; return { ...base, phase: over ? "over" : "live", moves: ready.slice(from), next: ready.length, rounds: [], round: null, result: over ? { winner: "p1", forfeit: false } : null }; }
    const at = Math.floor((now - R0) / STEP), done = Math.max(0, Math.min(ROUNDS.length, at + ((now - R0) % STEP > 5600 ? 1 : 0))), rounds = ROUNDS.slice(0, done).map(([prompt, a, b, loser], i): WatchRound => ({ n: i + 1, prompt, p1: a && { answer: a[0], tier: a[1] as never, seconds: a[2] }, p2: b && { answer: b[0], tier: b[1] as never, seconds: b[2] }, loser, showdown: false }));
    const lives: [number, number] = [3 - rounds.filter((r) => r.loser === "p1").length, 3 - rounds.filter((r) => r.loser === "p2").length], i = Math.max(0, Math.min(ROUNDS.length - 1, at)), start = R0 + i * STEP, over = done === ROUNDS.length, [prompt, a, b] = ROUNDS[i], past = (now - start) / 1000;
    return { ...base, lives, phase: over ? "over" : "live", moves: [], next: 0, rounds, round: over || done > i ? null : { n: i + 1, prompt: now >= start ? prompt : "", startsAt: start, endsAt: start + STEP - 1500, locked: [!!a && past > a[2], !!b && past > b[2]], showdown: false }, result: over ? { winner: "p1", forfeit: false } : null };
  };
}
export const hallRooms = (from: string, to: string, over: boolean): HallRoom[] => [
  { id: "corrida", number: "II", name: "The Grand Corrida", format: "48 hours, four blocks and a final 100", from, to, status: over ? "finished" : "waiting", unit: "points", field: null, top: over ? [{ place: 1, username: "Emberjaw", characterId: "celestial-lucy", score: 388, wins: 19, block: 0 }, { place: 2, username: "You", characterId: "luffy", score: 367, wins: 17, block: 2 }, { place: 3, username: "Nightjar", characterId: "celestial-imu", score: 341, wins: 16, block: 3 }] : [] },
  { id: "dressrosa", number: "I", name: "Dressrosa Colosseum", format: "24 hours, most wins takes it", from: "2026-12-07T23:00:00.000Z", to: "2026-12-08T23:00:00.000Z", status: "finished", unit: "wins", field: null, top: [["Emberjaw", "celestial-kong", 61], ["Nightjar", "celestial-ryuma", 58], ["Pearl Diver", "celestial-king-harald", 52]].map(([u, c, w], i) => ({ place: i + 1, username: String(u), characterId: String(c), score: Number(w), wins: Number(w) })) },
];
