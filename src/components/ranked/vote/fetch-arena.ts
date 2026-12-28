import { soundUrl } from "@/lib/arena-sound";
import { loadCount, type CountMode } from "../count-in";
import type { VoteMode } from "@/lib/ranked-vote";

const PAGES = { showdown: ["showdown", "showdown"], davyback: ["davy-back", "davy"], roulette: ["roulette", "roulette"] } as const satisfies Partial<Record<VoteMode, readonly [string, CountMode]>>;
type Page = keyof typeof PAGES;
const code = new Map<Page, Promise<void>>(), sound = new Set<Page>();
const get = async (url: string) => { const r = await fetch(url); if (!r.ok) throw new Error(url); return r; };
/** Puts a battle's page and its code in the browser's store. The page names the exact version of the code. */
function page(id: Page) {
  let p = code.get(id); if (!p) { const url = `/arena/${PAGES[id][0]}.html`; p = get(url).then((r) => r.text()).then(async (html) => { const src = /<script src="([^"]+)"/.exec(html)?.[1]; if (src) await (await get(src)).arrayBuffer(); }).catch(() => { code.delete(id); }); code.set(id, p); } return p;
}
async function full(id: Page) { if (sound.has(id)) return; sound.add(id); await page(id); await Promise.all([...["sfx", "m1"].map((n) => get(soundUrl(PAGES[id][0], n)).then((r) => r.arrayBuffer())), loadCount(PAGES[id][1])]).catch(() => { sound.delete(id); }); }
/** Called while the vote is open: everything for the battle this captain leans to, and the code of the others. */
export function fetchArena(lean: VoteMode | null) {
  if (lean && lean in PAGES) void full(lean as Page).then(() => (Object.keys(PAGES) as Page[]).reduce((p, id) => p.then(() => page(id)), Promise.resolve()));
  else if (!lean) void (Object.keys(PAGES) as Page[]).reduce((p, id) => p.then(() => page(id)), Promise.resolve());
}
