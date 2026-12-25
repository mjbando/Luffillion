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
/** A fight that was under way can't be picked up again. In the tab it was played in that gives it up; any other tab just says where it is. */
const lost = (): Promise<void> => { let here = false; try { here = sessionStorage.getItem("arena") === given?.link; } catch { /* not allowed here */ } if (here) tell({ arena: "quit" }); else { const p = document.createElement("p"); p.textContent = "This battle is open in another tab."; p.style.cssText = "position:fixed;inset:0;z-index:999;margin:0;display:grid;place-items:center;padding:24px;text-align:center;background:#080a26;color:#ffe9a8;font:26px VT323,monospace"; document.body.append(p); } return new Promise<void>(() => {}); };
const both = link ? Promise.all([open, link.open()]).then(() => { if (link.over) return lost(); try { sessionStorage.setItem("arena", link.id); } catch { /* not allowed here */ } }, lost) : open;
if (link) window.addEventListener("beforeunload", (e) => { if (link.live) e.preventDefault(); });
const hint = purse(given ? given.hints ?? 0 : 5);
function App() {
  const [m, set] = useState(() => given ?? find()), [n, next] = useState(0);
  return <Mode key={n} username={m.you.name} sound={get} soundInfo={{ music, sfx } as never} {...{ filmUrl: (f: string) => `/ranked/finishers/${f}` } as object} arena={{ ...m, open: both, link, hint, next: given ? "CONTINUE" : "NEXT OPPONENT", onEnd: (report) => { if (given) tell({ arena: "end", report }); else { set(find(m.foe.name)); next(n + 1); } }, onQuit: () => tell({ arena: "quit" }) }} />;
}
createRoot(document.getElementById("root")!).render(<App />);
