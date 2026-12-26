import { useState } from "react"; import { createRoot } from "react-dom/client";
import type { ArenaReport } from "@/lib/ranked-vote"; import type { ArenaMatch } from "@/components/ranked/vote/ArenaFrame";
import type { HintPurse } from "@/components/ranked/ArenaHint"; import Mode from "ARENA_MODE"; import music from "ARENA_SND/music.json"; import sfx from "ARENA_SND/sfx.json"; import { sound } from "./tell"; import { Link } from "@/components/ranked/link";
declare const ARENA_ID: string;
const get = sound(ARENA_ID);
const tell = (d: { arena: "end"; report: ArenaReport } | { arena: "quit" }) => window.parent.postMessage({ pv: 1, ...d }, window.location.origin);
const given = ((): ArenaMatch | null => { try { const m = /[#&]m=([^&]+)/.exec(location.hash); return m ? JSON.parse(decodeURIComponent(m[1])) : null; } catch { return null; } })();
// Opened by itself there is no match, so it finds a sample captain each time.
const CREW = [["CoralQueen", "boa-hancock"], ["ReefRunner", "marco"], ["Brinehook", "crocodile"], ["SaltBeard", "ace"], ["TideReaper", "law"], ["LogPoseLeo", "sabo"], ["StormPetrel", "yamato"], ["BilgeKing", "doflamingo"], ["MoonlitMara", "perona"], ["AnchorAnnie", "carrot"]];
const find = (not = ""): ArenaMatch => { const L = CREW.filter((c) => c[0] !== not), [name, character] = L[Math.floor(Math.random() * L.length)]; return { you: { name: "You", character: "luffy" }, foe: { name, character, skill: 0.15 + Math.random() * 0.45 }, muted: false }; };
/** Loaded behind the vote: wait for the word before counting in. */
const open = given && /[#&]hold=1/.test(location.hash) ? new Promise<void>((ok) => { window.addEventListener("message", (e) => { if (e.source === window.parent && e.data?.arena === "go") ok(); }); window.parent.postMessage({ pv: 1, arena: "here" }, window.location.origin); }) : undefined;
/** In a real match the page that opened this one pays for the hint. Opened by itself, it has a few to practise with. */
const purse = (left: number): HintPurse => { let n = left; return { left, spend: () => (given ? new Promise<number>((ok, no) => { const end = () => { window.removeEventListener("message", hear); clearTimeout(late); }, hear = (e: MessageEvent) => { if (e.source !== window.parent || e.data?.arena !== "hint") return; end(); if (typeof e.data.left === "number") ok(e.data.left); else no(new Error(e.data.error)); }, late = window.setTimeout(() => { end(); no(new Error("The hint didn't arrive. Try again.")); }, 9000); window.addEventListener("message", hear); window.parent.postMessage({ pv: 1, arena: "hint" }, window.location.origin); }) : Promise.resolve(--n)) }; };
/** Two captains: each takes a seat here, and the count waits until both screens have loaded everything. */
const link = given?.link ? new Link(given.link, given.foe.name) : undefined;
/**
 * A fight that was under way can't be picked up again. In the tab it was played in that gives it up by itself. Anywhere
 * else nobody can tell a second tab from a phone that closed the page, so it says so and always offers a way out.
 */
const OUT = `.lo{position:fixed;inset:0;z-index:999;display:grid;place-content:center;justify-items:center;gap:18px;padding:24px;text-align:center;background:#080a26;color:#ffe9a8;font:23px/1.2 VT323,monospace}.lo p{margin:0;max-width:440px}.lo b{font:400 30px/1.1 "Pixelify Sans",VT323,monospace;color:#ffd84a}.lo button{min-height:52px;padding:10px 26px;border:0;background:#ffd84a;color:#04061f;font:400 24px "Pixelify Sans",VT323,monospace;box-shadow:inset 0 -5px #c98a1e,0 0 0 3px #04061f,0 0 0 6px #ffd84a;cursor:pointer}.lo button:disabled{opacity:.6}.lo button:focus-visible{outline:4px solid #fff;outline-offset:8px}`;
function wayOut() {
  window.parent.postMessage({ pv: 1, arena: "lost" }, window.location.origin);
  const box = document.createElement("div"), css = document.createElement("style"), head = document.createElement("b"), say = document.createElement("p"), go = document.createElement("button");
  box.className = "lo"; box.setAttribute("role", "alertdialog"); css.textContent = OUT; head.textContent = "You left this battle"; say.textContent = "A fight can't be picked up halfway, so leaving counts as a loss. If it's still open in another tab, go back there to finish it."; go.textContent = "LEAVE THE BATTLE";
  go.onclick = () => { go.disabled = true; go.textContent = "LEAVING…"; tell({ arena: "quit" }); window.setTimeout(() => { go.disabled = false; go.textContent = "TRY AGAIN"; }, 6000); };
  box.append(css, head, say, go); document.body.append(box); go.focus();
}
const lost = (): Promise<void> => { let here = false; try { here = sessionStorage.getItem("arena") === given?.link; } catch { /* not allowed here */ } if (here) { tell({ arena: "quit" }); window.setTimeout(wayOut, 5000); } else wayOut(); return new Promise<void>(() => {}); };
const seat = link?.open().then(() => { try { sessionStorage.setItem("arena", link.id); } catch { /* not allowed here */ } });
const both = link ? Promise.all([open, seat]).then(() => { if (link.over) return lost(); }, lost) : open;
if (link) window.addEventListener("beforeunload", (e) => { if (link.live) e.preventDefault(); });
if (link) {
  window.addEventListener("arena-note", (e) => link.tellServer(`${ARENA_ID} ${String((e as CustomEvent).detail)}`));
  window.addEventListener("unhandledrejection", (e) => link.tellServer(`${ARENA_ID} stopped: ${e.reason?.name ?? ""} ${e.reason?.message ?? e.reason}`));
  window.addEventListener("error", (e) => link.tellServer(`${ARENA_ID} error: ${e.message}`));
}
const hint = purse(given ? given.hints ?? 0 : 5);
function App() {
  const [m, set] = useState(() => given ?? find()), [n, next] = useState(0);
  return <Mode key={n} username={m.you.name} sound={get} soundInfo={{ music, sfx } as never} {...{ filmUrl: (f: string) => `/ranked/finishers/${f}` } as object} arena={{ ...m, open: both, link, hint, next: given ? "CONTINUE" : "NEXT OPPONENT", onEnd: (report) => { if (given) tell({ arena: "end", report }); else { set(find(m.foe.name)); next(n + 1); } }, onQuit: () => tell({ arena: "quit" }) }} />;
}
createRoot(document.getElementById("root")!).render(<App />);
