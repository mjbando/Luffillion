import type { Place } from "./sea";
import { seaScene, wheelScene } from "./sea";
import { paintScene } from "./paint";

/*
 * One loading screen for the whole game. Anything that needs time asks for it by name and lets go when it is done;
 * it stays up until nobody needs it. It lives outside React, so it carries on across a change of page.
 */
const TITLE: Record<Place, readonly [string, string]> = {
  home: ["SETTING COURSE FOR", "Daily Voyage"], ranked: ["SETTING COURSE FOR", "Online Ranked"], voyage: ["SETTING COURSE FOR", "The Lost Voyage"],
  davyback: ["NEXT BATTLE", "Davy Back Fight"], showdown: ["NEXT BATTLE", "Execution Grounds"], roulette: ["NEXT BATTLE", "Devil Fruit Roulette"], raid: ["WEEKLY RAID", "Imu"],
};
const TIPS: Record<Place, readonly string[]> = {
  home: ["Everyone sails the same seven questions each day.", "The rarer your answer, the more it scores.", "Small typos are forgiven. Type fast."],
  ranked: ["Rare answers add seconds to your next question.", "When both captains answer five in a row, a Showdown begins.", "In a Showdown, the rarer answer wins the round."],
  voyage: ["Sixty levels, twenty places, ten relics.", "Lose a level and you can try it again as often as you like."],
  davyback: ["Draft a crew, then steal theirs.", "Three wild events. The winner takes everyone."],
  showdown: ["Every right answer cools the bomb. The fuse keeps getting shorter.", "Say it before the cannon does."],
  roulette: ["Eat what you land on, and use it before the next spin.", "Every fruit has a power. Find its moment."],
  raid: ["LOW means jump. ABOVE means dodge. EVERYWHERE means guard.", "When a gold eye opens, strike.", "Two crewmates with the same answer deal half the damage."],
};
const BACK: Record<Place, string> = { home: "#081434,#0a2444", ranked: "#0a0830,#1a0f42", davyback: "#341240,#38143c", showdown: "#0b1119,#0f1c24", roulette: "#18082e,#260e3e", raid: "#14030c,#200612", voyage: "#28407c,#104068" };
const CSS = `.ld{position:fixed;inset:0;z-index:300;overflow:hidden;display:grid;place-items:end center;color:#fff;font-family:VT323,monospace;font-variant-ligatures:none;text-align:center;animation:ld-in .16s both;--ix:56%;--iy:44%}
.ld canvas{image-rendering:pixelated}.ld-sea{position:absolute;inset:0;width:100%;height:100%;opacity:0;transition:opacity .25s}.ld[data-up] .ld-sea{opacity:1}
.ld::after{content:"";position:absolute;inset:0;pointer-events:none;background:linear-gradient(transparent 56%,#02040cb8 82%,#02040cf0),radial-gradient(ellipse at 50% 45%,transparent 52%,#02040c99)}
.ld-text{position:relative;z-index:1;width:min(100%,760px);box-sizing:border-box;padding:0 20px max(4.5vh,env(safe-area-inset-bottom))}.ld-wheel{display:block;width:92px;height:92px;margin:0 auto 2px;filter:drop-shadow(0 5px 0 #0009)}
.ld-kick{margin:0;font-size:20px;letter-spacing:.18em;color:#bfe6ff;text-shadow:0 2px 0 #02040a}.ld-name{margin:2px 0 0;font:700 clamp(34px,6.4vw,68px)/1 "Pixelify Sans",monospace;color:#ffd75e;text-shadow:0 3px 0 #a8621a,0 6px 0 #5a2c0c,0 9px 0 #02040a}
.ld-tip{min-height:2.3em;margin:18px auto 0;max-width:30em;font-size:clamp(19px,2.2vw,23px);line-height:1.12;color:#f4f8ff;text-shadow:0 2px 0 #02040a;animation:ld-tip .35s both}
.ld-bar{position:relative;height:8px;margin:12px auto 0;max-width:340px;overflow:hidden;background:#02040a;box-shadow:0 0 0 2px #b8761c,0 0 0 4px #02040a}.ld-bar i{position:absolute;inset:0 auto 0 0;width:34%;background:linear-gradient(90deg,transparent,#ffd75e 40%,#fff6c8);animation:ld-bar 1.25s steps(28) infinite}
.ld[data-off]{animation:ld-off .48s cubic-bezier(.6,0,.8,.4) both;pointer-events:none}
@keyframes ld-in{from{opacity:0}}@keyframes ld-tip{from{opacity:0;transform:translateY(6px)}}@keyframes ld-bar{from{left:-34%}to{left:100%}}@keyframes ld-off{from{clip-path:circle(120vmax at var(--ix) var(--iy))}to{clip-path:circle(0 at var(--ix) var(--iy))}}
@media (min-width:700px){.ld-wheel{width:69px;height:69px}.ld-tip{min-height:1.2em}}@media (max-height:520px){.ld-wheel{width:46px;height:46px}.ld-tip{margin-top:9px;min-height:1.2em}}@media (prefers-reduced-motion:reduce){.ld,.ld *{animation-duration:.01s!important}.ld-bar{display:none}}`;
const STAY = 450;
interface Live { el: HTMLElement; place: Place; at: number; /** When the ship first showed. */ seen: number; stop: () => void }
let live: Live | null = null, closing = 0, helper: Worker | null | undefined; const wants = new Map<string, Place>();
/** Fetched while nothing is happening, so the ship is there the instant it is needed. */
export function warmLoading() { if (helper !== undefined || typeof Worker === "undefined" || typeof HTMLCanvasElement.prototype.transferControlToOffscreen !== "function") return; try { helper = new Worker(new URL("./sea.worker.ts", import.meta.url)); helper.onerror = () => { helper = null; }; } catch { helper = null; } }

function raise(place: Place) {
  if (!document.getElementById("ld-css")) { const s = document.createElement("style"); s.id = "ld-css"; s.textContent = CSS; document.head.append(s); }
  const el = document.createElement("div"), still = window.matchMedia("(prefers-reduced-motion: reduce)").matches, [kick, name] = TITLE[place], tips = TIPS[place]; let tip = Math.floor(Math.random() * tips.length); el.className = "ld"; el.style.background = `linear-gradient(${BACK[place]})`; el.setAttribute("role", "status"); el.setAttribute("aria-label", `Loading ${name}`);
  el.innerHTML = `<canvas class="ld-sea" aria-hidden="true"></canvas><div class="ld-text"><canvas class="ld-wheel" width="46" height="46" aria-hidden="true"></canvas><p class="ld-kick"></p><p class="ld-name"></p><div class="ld-bar" aria-hidden="true"><i></i></div><p class="ld-tip"></p></div>`;
  el.querySelector(".ld-kick")!.textContent = kick; el.querySelector(".ld-name")!.textContent = name; const say = () => { const p = el.querySelector(".ld-tip")!, n = p.cloneNode() as HTMLElement; n.textContent = tips[tip++ % tips.length]; p.replaceWith(n); }; say(); document.body.append(el);
  const W = el.clientWidth, H = el.clientHeight, px = Math.max(2, Math.round(Math.max(W / 470, Math.min(H / 300, W / 200)))), sea = el.querySelector<HTMLCanvasElement>(".ld-sea")!, up = () => { el.dataset.up = ""; if (live?.el === el && !live.seen) live.seen = performance.now(); }; sea.width = Math.ceil(W / px); sea.height = Math.ceil(H / px);
  const talk = window.setInterval(say, 4200), wheel = paintScene(el.querySelector<HTMLCanvasElement>(".ld-wheel")!.getContext("2d")!, 46, 46, () => wheelScene(46), 24, still); let quit = () => {};
  warmLoading(); if (helper) { const w = helper; w.onmessage = up; const c = sea.transferControlToOffscreen(); w.postMessage({ canvas: c, place, still }, [c]); quit = () => w.postMessage({}); }
  else { const id = window.setTimeout(() => { const g = sea.getContext("2d"); if (g) quit = paintScene(g, sea.width, sea.height, (w, h) => seaScene(w, h, place), 16, still, up); }, 30); quit = () => window.clearTimeout(id); }
  live = { el, place, at: performance.now(), seen: 0, stop: () => { window.clearInterval(talk); wheel(); quit(); } };
}
function drop() {
  const L = live; if (!L) return; live = null; L.el.dataset.off = ""; window.setTimeout(() => { L.stop(); L.el.remove(); }, 500);
}
/** Puts the loading screen up for `key`, or changes where it is headed. */
export function showLoading(place: Place, key: string) {
  wants.set(key, place); window.clearTimeout(closing); if (live?.place === place) return;
  const old = live; live = null; raise(place); if (old) window.setTimeout(() => { old.stop(); old.el.remove(); }, 180);
}
/** Lets go of it. It stays a moment so it never just flashes, unless something is about to start behind it. */
export function hideLoading(key: string, now = false) {
  if (!wants.delete(key) || wants.size || !live) return; window.clearTimeout(closing); closing = window.setTimeout(() => { if (!wants.size) drop(); }, now || !live.seen ? 60 : Math.max(60, STAY - (performance.now() - live.seen)));
}
export type { Place };
