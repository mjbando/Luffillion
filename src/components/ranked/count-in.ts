import { loadScore } from "@/lib/score";
import { playSoundBuffer } from "@/lib/sound";
import type { Link } from "./link";
/** Three, two, one: the same count before every battle. It draws straight into the page, so every mode can use it. */
const CSS = `.ci{position:fixed;inset:0;z-index:400;display:grid;place-items:center;overflow:hidden;pointer-events:none;font-family:"Pixelify Sans",monospace;font-weight:700;color:#fff;background:radial-gradient(circle,#05061c59,#05061c8c);animation:ci-in .12s both}.ci[data-step]{animation:none}.ci[data-go]{background:none;animation:ci-out .3s .42s both}
.ci-ray{position:absolute;width:480px;height:480px;opacity:.3;animation:ci-turn var(--beat,720ms) linear both}
.ci-ring{position:absolute;left:50%;top:50%;width:min(66vmin,440px);aspect-ratio:1;translate:-50% -50%;image-rendering:pixelated;animation:ci-ring var(--beat,720ms) cubic-bezier(.1,.8,.3,1) both}
.ci b{position:relative;font-size:min(46vmin,340px);line-height:.9;text-shadow:0 .03em 0 var(--c),0 .06em 0 var(--c),0 .09em 0 #02040a,.03em 0 0 #02040a,-.03em 0 0 #02040a,0 -.03em 0 #02040a,0 0 .5em var(--c);animation:ci-num var(--beat,720ms) cubic-bezier(.15,1.5,.4,1) both}
.ci[data-go] b{font-size:min(27vw,250px);letter-spacing:.02em;animation:ci-go .7s cubic-bezier(.15,1.6,.4,1) both}.ci[data-wait] b{font-size:min(10vw,58px);line-height:1.1;max-width:92vw;text-align:center;overflow-wrap:anywhere;animation:ci-wait .9s steps(2) infinite}
@keyframes ci-in{from{opacity:0}}@keyframes ci-out{to{opacity:0}}@keyframes ci-turn{from{transform:rotate(0deg) scale(var(--from))}to{transform:rotate(26deg) scale(var(--to))}}@keyframes ci-ring{from{scale:.3;opacity:1}70%{opacity:1}to{scale:1.5;opacity:0}}@keyframes ci-num{0%{scale:1.85;opacity:0;rotate:-10deg}30%{opacity:1}40%,78%{scale:1;rotate:0deg}100%{scale:.7;opacity:0}}@keyframes ci-go{0%{scale:.2;opacity:0}30%{opacity:1;scale:1.12}100%{scale:1.2}}@keyframes ci-wait{50%{opacity:.45}}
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
// Rasterize the burst at a fixed resolution. A masked 220vmax gradient used
// to create a new full-screen texture on every number, especially costly on phones.
function rays(color: string) {
  const c = document.createElement("canvas");
  c.width = c.height = 480;
  c.className = "ci-ray";
  const g = c.getContext("2d");
  if (!g) return c;
  g.translate(240, 240);
  const fade = g.createRadialGradient(0, 0, 28, 0, 0, 240);
  fade.addColorStop(0, color);
  fade.addColorStop(1, color + "00");
  g.fillStyle = fade;
  for (let i = 0; i < 18; i++) {
    g.beginPath();
    g.moveTo(0, 0);
    g.arc(0, 0, 240, -Math.PI / 2, -Math.PI / 2 + Math.PI / 30);
    g.fill();
    g.rotate(Math.PI / 9);
  }
  const scale = Math.max(innerWidth, innerHeight) * 2.2 / 480;
  c.style.setProperty("--from", String(scale * .4));
  c.style.setProperty("--to", String(scale));
  return c;
}

// Preserve the attack of each hit. Never seek into a late clip or replay
// a missed number when the tab resumes. Leave GO's natural tail intact.
function hit(name: string, duration: number, go: boolean) {
  const start = performance.now();
  let cancelled = false, timer = 0;
  let stop: (() => void) | undefined;
  const cancel = () => {
    cancelled = true;
    window.clearTimeout(timer);
    stop?.();
  };
  loadScore(name)?.then(buffer => {
    const late = performance.now() - start;
    if (cancelled || document.hidden || late > 120 || (!go && duration - late < 160)) return;
    stop = playSoundBuffer(buffer, 0, 2.1);
    if (!go) timer = window.setTimeout(cancel, duration - late - 110);
  }).catch(() => undefined);
  return cancel;
}

/** Shows one beat of the count, with its sound. An empty text clears it. */
export function beat(text: "3" | "2" | "1" | "GO!" | "wait" | "", quiet = false,
  mode: CountMode = "classic", note = "GET READY", duration = mode === "classic" ? 1000 : 720) {
  hush?.();
  hush = null;
  if (!text) { live?.remove(); live = null; return; }
  if (!document.getElementById("ci-css")) {
    const s = document.createElement("style");
    s.id = "ci-css";
    s.textContent = CSS;
    document.head.append(s);
  }
  const wait = text === "wait", go = text === "GO!";
  const color = TONE[text] ?? "#ffd75e";
  const e = !wait && !go && live?.hasAttribute("data-step") ? live : document.createElement("div");
  e.className = "ci";
  e.setAttribute("role", "status");
  e.style.setProperty("--c", color);
  if (go) e.dataset.go = "";
  else if (wait) e.dataset.wait = "";
  else {
    e.dataset.step = "";
    e.style.setProperty("--beat", duration + "ms");
  }
  const label = document.createElement("b");
  label.textContent = wait ? note : text;
  if (wait || matchMedia("(prefers-reduced-motion: reduce)").matches) e.replaceChildren(label);
  else {
    const image = document.createElement("img");
    image.alt = "";
    image.className = "ci-ring";
    image.src = ringArt();
    e.replaceChildren(rays(color), image, label);
  }
  if (e !== live) {
    live?.remove();
    document.body.append(e);
    live = e;
  }
  if (go) window.setTimeout(() => { e.remove(); if (live === e) live = null; }, 760);
  if (!wait && !quiet && !document.hidden) hush = hit(`count-${mode}-${go ? "go" : text}`, duration, go);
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
  // One clock for the entire count. A delayed frame must not move GO
  // or queue a burst of sounds for beats that have already passed.
  const start = performance.now();
  const steps = ["3", "2", "1"] as const;
  let shown = -1;
  while (alive()) {
    const elapsed = performance.now() - start;
    const index = Math.floor(elapsed / 720);
    if (index >= steps.length) { beat("GO!", quiet(), mode); return; }
    const deadline = start + (index + 1) * 720;
    if (index !== shown) {
      shown = index;
      const left = deadline - performance.now();
      if (left >= 160) beat(steps[index], quiet(), mode, undefined, left);
    }
    await rest(Math.max(1, Math.ceil(deadline - performance.now())));
  }
  beat("");
}
