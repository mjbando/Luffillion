import { loadScore, playScore } from "@/lib/score";
import type { Link } from "./link";
/** Three, two, one: the same count before every battle. It draws straight into the page, so every mode can use it. */
const CSS = `.ci{position:fixed;inset:0;z-index:400;display:grid;place-items:center;overflow:hidden;pointer-events:none;font-family:"Pixelify Sans",monospace;font-weight:700;color:#fff;background:radial-gradient(circle,#05061c59,#05061c8c);animation:ci-in .2s both}.ci[data-go]{background:none;animation:ci-out .3s .42s both}
.ci-ray{position:absolute;left:50%;top:50%;width:220vmax;height:220vmax;margin:-110vmax;background:repeating-conic-gradient(var(--c) 0 6deg,#0000 6deg 20deg);opacity:.3;-webkit-mask:radial-gradient(circle,#000 5%,#0000 42%);mask:radial-gradient(circle,#000 5%,#0000 42%);animation:ci-turn .72s linear both}
.ci-ring{position:absolute;left:50%;top:50%;width:min(66vmin,440px);aspect-ratio:1;translate:-50% -50%;image-rendering:pixelated;animation:ci-ring .72s cubic-bezier(.1,.8,.3,1) both}
.ci b{position:relative;font-size:min(46vmin,340px);line-height:.9;text-shadow:0 .03em 0 var(--c),0 .06em 0 var(--c),0 .09em 0 #02040a,.03em 0 0 #02040a,-.03em 0 0 #02040a,0 -.03em 0 #02040a,0 0 .5em var(--c);animation:ci-num .72s cubic-bezier(.15,1.5,.4,1) both}
.ci[data-go] b{font-size:min(27vw,250px);letter-spacing:.02em;animation:ci-go .7s cubic-bezier(.15,1.6,.4,1) both}.ci[data-wait] b{font-size:min(10vw,58px);line-height:1.1;max-width:92vw;text-align:center;overflow-wrap:anywhere;animation:ci-wait .9s steps(2) infinite}
@keyframes ci-in{from{opacity:0}}@keyframes ci-out{to{opacity:0}}@keyframes ci-turn{from{rotate:0deg;scale:.4}to{rotate:26deg;scale:1}}@keyframes ci-ring{from{scale:.3;opacity:1}70%{opacity:1}to{scale:1.5;opacity:0}}@keyframes ci-num{0%{scale:3.4;opacity:0;rotate:-10deg}30%{opacity:1}40%,78%{scale:1;rotate:0deg}100%{scale:.7;opacity:0}}@keyframes ci-go{0%{scale:.2;opacity:0}30%{opacity:1;scale:1.12}100%{scale:1.2}}@keyframes ci-wait{50%{opacity:.45}}
@media(prefers-reduced-motion:reduce){.ci,.ci *{animation-duration:.01s!important}.ci-ray{display:none}.ci-ring{display:none}.ci:not([data-go]) b{animation:none}}`;
const TONE: Record<string, string> = { "3": "#3f8cff", "2": "#ffb21e", "1": "#ff3b3b", "GO!": "#3fe07a" };
let ring = "";
function ringArt() { if (ring) return ring; const c = document.createElement("canvas"), n = 96, m = 48; c.width = c.height = n; const g = c.getContext("2d")!; for (let i = 0; i < 48; i++) { const a = (i / 48) * Math.PI * 2; for (let r = 40; r < (i % 4 ? 43 : 47); r++) { g.fillStyle = r > 44 ? "#ffd75e" : "#ffffff"; g.fillRect(Math.round(m + Math.cos(a) * r) - 1, Math.round(m + Math.sin(a) * r) - 1, 2, 2); } } return (ring = c.toDataURL()); }
let live: HTMLElement | null = null, hush: (() => void) | null = null;
/** Each battle has a countdown of its own. */
export type CountMode = "classic" | "showdown" | "davy" | "roulette" | "raid";
const BEATS = ["3", "2", "1", "go"];
/** Fetches a battle's countdown early, so the first beat lands on time. */
export const loadCount = (mode: CountMode) => Promise.all(BEATS.map((n) => loadScore(`count-${mode}-${n}`)?.catch(() => undefined)));
/** Shows one beat of the count, with its sound. An empty text clears it. */
export function beat(text: "3" | "2" | "1" | "GO!" | "wait" | "", quiet = false, mode: CountMode = "classic", note = "GET READY") {
  live?.remove(); live = null; hush?.(); hush = null; if (!text) return; if (!document.getElementById("ci-css")) { const s = document.createElement("style"); s.id = "ci-css"; s.textContent = CSS; document.head.append(s); }
  const e = document.createElement("div"), wait = text === "wait", go = text === "GO!"; e.className = "ci"; e.setAttribute("role", "status"); e.style.setProperty("--c", TONE[text] ?? "#ffd75e"); if (go) e.dataset.go = ""; if (wait) e.dataset.wait = "";
  e.innerHTML = `${wait ? "" : `<span class="ci-ray"></span><img class="ci-ring" alt="" src="${ringArt()}">`}<b></b>`; e.querySelector("b")!.textContent = wait ? note : text; document.body.append(e); live = e; if (go) window.setTimeout(() => { e.remove(); if (live === e) live = null; }, 760);
  if (!wait && !quiet) hush = playScore(`count-${mode}-${go ? "go" : text}`, 0, 2.1);
}
const rest = (ms: number) => new Promise<void>((r) => window.setTimeout(r, ms));
/** The longest one screen spends on its own loading. Past this it plays with what it has. */
const PATIENCE = 20_000;
/** Waits until everything is loaded, on both screens when there are two captains, then counts and comes back on GO so nobody starts into a pause. */
export async function countIn(mode: CountMode, ready: Promise<unknown> = Promise.resolve(), quiet: () => boolean = () => false, alive: () => boolean = () => true, link?: Link) {
  beat("wait"); const seated = link?.loading();
  await Promise.all([Promise.race([Promise.all([ready.catch(() => undefined), quiet() ? undefined : loadCount(mode)]), rest(PATIENCE)]), rest(200)]);
  // The scene has really been drawn, not just fetched.
  await Promise.race([new Promise<void>((ok) => requestAnimationFrame(() => requestAnimationFrame(() => ok()))), rest(400)]);
  // The page around a bigger battle lifts its loading screen now.
  if (window.parent !== window) window.parent.postMessage({ pv: 1, arena: "ready" }, window.location.origin);
  if (link) { const late = window.setTimeout(() => { if (alive()) beat("wait", true, mode, `WAITING FOR ${link.foe}`); }, 700); await link.loaded(); window.clearTimeout(late); seated?.(); }
  for (const n of ["3", "2", "1"] as const) { if (!alive()) { beat(""); return; } beat(n, quiet(), mode); await rest(720); }
  if (alive()) beat("GO!", quiet(), mode); else beat("");
}
