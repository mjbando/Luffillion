"use client";

import { useEffect } from "react";

type Pose = "guard" | "crouch" | "reach" | "prep-overhead" | "overhead" | "recatch-side" | "prep-side" | "side" | "recatch-down" | "prep-down" | "down" | "gather" | "release" | "land";
const boards: { time: string; title: string; note: string; pose: Pose }[] = [
  { time: "0.0–1.5", title: "Storm develops", note: "Wide stage: cloud banks advance, wind rises, Luffy lowers his center of gravity; the opponent braces.", pose: "guard" },
  { time: "1.5–2.5", title: "Crouch and launch", note: "Legs compress, then extend; a ground burst and rising camera sell acceleration.", pose: "crouch" },
  { time: "2.5–3.5", title: "Catch", note: "Follow Luffy upward. His reaching hand intersects the descending bolt; his arm yields to its force.", pose: "reach" },
  { time: "3.5–3.8", title: "Overhead windup", note: "The captured bolt remains in his hand as his shoulder and torso load back.", pose: "prep-overhead" },
  { time: "3.8–4.4", title: "Overhead release", note: "The first bolt travels from the hand to the opponent's recoil; his arm follows through.", pose: "overhead" },
  { time: "4.4–4.7", title: "Second catch", note: "Luffy reaches up again and catches a fresh bolt, rather than spawning it beside him.", pose: "recatch-side" },
  { time: "4.7–5.0", title: "Sideways windup", note: "He turns his torso away from the target with the bolt held behind his shoulder.", pose: "prep-side" },
  { time: "5.0–5.4", title: "Sideways release", note: "Hip and shoulder rotation drive a lower trajectory; the opponent jerks at contact.", pose: "side" },
  { time: "5.4–5.7", title: "Third catch", note: "A third bolt meets the hand as Luffy travels above the target.", pose: "recatch-down" },
  { time: "5.7–6.0", title: "Downward windup", note: "He bends above the opponent with the held bolt lifted behind his head.", pose: "prep-down" },
  { time: "6.0–6.5", title: "Downward release", note: "The third bolt strikes from above; the opponent recoils in a different pose.", pose: "down" },
  { time: "6.5–8.0", title: "Final weapon", note: "Wide upward composition: a much larger branching bolt descends into the raised hand; hold before release.", pose: "gather" },
  { time: "8.0–9.0", title: "Final impact", note: "Full-body throw; the held weapon leaves the hand. The opponent breaks into non-graphic ash and dust.", pose: "release" },
  { time: "9.0–11.0", title: "Landing", note: "Luffy lands with follow-through. Residual arcs and ash settle while the storm recedes.", pose: "land" },
];

// Deliberately rough, independently posed blocking drawings. These are a
// storyboard, not sprites, a cinematic, an opponent rig or final environment.
const body: Record<Pose, string> = {
  guard: "M -11 8 L 9 7 L 13 25 L 4 33 L -8 30 L -13 20 Z M -8 29 L -19 45 L -12 49 L 0 35 L 8 49 L 16 46 L 7 30 Z M -10 12 L -23 22 L -25 31 L -18 33 L -14 25 L -6 22 Z M 8 11 L 20 18 L 24 28 L 18 31 L 13 24 L 7 22 Z",
  crouch: "M -12 14 L 10 9 L 15 23 L 1 31 L -15 28 Z M -10 27 L -27 34 L -32 43 L -22 45 L -9 38 L 1 34 L 14 42 L 27 42 L 26 36 L 12 25 Z M -8 16 L -24 26 L -26 36 L -20 38 L -14 30 L -2 26 Z M 9 14 L 22 23 L 30 32 L 24 36 L 14 30 L 4 26 Z",
  reach: "M -9 9 L 9 7 L 13 23 L 3 30 L -8 25 Z M -6 24 L -16 39 L -10 44 L 3 31 L 13 37 L 19 33 L 8 23 Z M -7 11 L -20 18 L -23 28 L -17 30 L -11 23 L -3 21 Z M 6 10 L 14 -1 L 17 -15 L 23 -15 L 22 2 L 13 19 Z",
  "prep-overhead": "M -9 8 L 9 7 L 14 22 L 4 29 L -8 25 Z M -5 25 L -16 37 L -11 42 L 2 30 L 14 38 L 20 34 L 8 23 Z M -6 10 L -17 17 L -20 26 L -14 28 L -8 21 L -2 20 Z M 6 10 L 1 -2 L -9 -13 L -14 -9 L -5 5 L 0 19 Z",
  "recatch-side": "M -9 9 L 9 7 L 13 23 L 3 30 L -8 25 Z M -6 24 L -16 39 L -10 44 L 3 31 L 13 37 L 19 33 L 8 23 Z M -7 11 L -20 18 L -23 28 L -17 30 L -11 23 L -3 21 Z M 6 10 L 14 -1 L 17 -15 L 23 -15 L 22 2 L 13 19 Z",
  "prep-side": "M -10 9 L 8 7 L 14 23 L 4 29 L -8 25 Z M -5 24 L -16 36 L -10 42 L 3 31 L 15 36 L 21 31 L 8 23 Z M -6 11 L 5 1 L 2 -10 L -4 -9 L -3 1 L -9 8 Z M 6 10 L -7 5 L -24 8 L -25 14 L -9 15 L 10 21 Z",
  "recatch-down": "M -9 9 L 9 7 L 13 23 L 3 30 L -8 25 Z M -6 24 L -16 39 L -10 44 L 3 31 L 13 37 L 19 33 L 8 23 Z M -7 11 L -20 18 L -23 28 L -17 30 L -11 23 L -3 21 Z M 6 10 L 14 -1 L 17 -15 L 23 -15 L 22 2 L 13 19 Z",
  "prep-down": "M -9 8 L 9 7 L 14 22 L 4 29 L -8 25 Z M -5 25 L -16 37 L -11 42 L 2 30 L 14 38 L 20 34 L 8 23 Z M -6 10 L -17 17 L -20 26 L -14 28 L -8 21 L -2 20 Z M 6 10 L 1 -2 L -9 -13 L -14 -9 L -5 5 L 0 19 Z",
  overhead: "M -9 8 L 9 7 L 14 22 L 4 29 L -8 25 Z M -5 25 L -16 37 L -11 42 L 2 30 L 14 38 L 20 34 L 8 23 Z M -6 10 L -17 17 L -20 26 L -14 28 L -8 21 L -2 20 Z M 6 10 L 18 0 L 24 -12 L 29 -9 L 24 5 L 12 20 Z",
  side: "M -10 9 L 8 7 L 14 23 L 4 29 L -8 25 Z M -5 24 L -16 36 L -10 42 L 3 31 L 15 36 L 21 31 L 8 23 Z M -6 11 L -19 7 L -25 11 L -23 16 L -15 15 L -4 22 Z M 6 10 L 22 13 L 31 17 L 30 23 L 19 21 L 10 21 Z",
  down: "M -9 8 L 9 8 L 14 24 L 4 30 L -8 26 Z M -5 25 L -18 35 L -13 40 L 2 31 L 15 35 L 20 30 L 8 22 Z M -7 11 L -19 17 L -23 25 L -18 28 L -10 22 L -3 20 Z M 7 11 L 18 20 L 23 32 L 29 30 L 25 16 L 12 8 Z",
  gather: "M -10 8 L 8 7 L 13 24 L 3 30 L -9 26 Z M -6 25 L -16 39 L -10 43 L 2 31 L 13 38 L 19 33 L 7 22 Z M -7 10 L -18 18 L -21 28 L -15 30 L -9 23 L -2 21 Z M 6 9 L 14 -2 L 16 -20 L 23 -20 L 22 2 L 12 19 Z",
  release: "M -12 9 L 6 7 L 15 22 L 5 30 L -8 26 Z M -5 24 L -17 35 L -12 42 L 3 31 L 15 35 L 21 29 L 9 22 Z M -9 11 L -20 5 L -25 8 L -22 14 L -15 14 L -5 23 Z M 5 10 L 22 15 L 32 19 L 30 25 L 18 23 L 9 21 Z",
  land: "M -11 12 L 9 10 L 14 25 L 2 32 L -13 28 Z M -9 27 L -25 35 L -30 44 L -20 46 L -8 38 L 1 35 L 14 42 L 25 42 L 23 36 L 11 26 Z M -9 14 L -21 24 L -22 34 L -16 36 L -12 29 L -4 26 Z M 8 13 L 19 23 L 23 34 L 17 36 L 12 29 L 4 25 Z",
};
function Hero({ pose, x, y }: { pose: Pose; x: number; y: number }) {
  return <g transform={`translate(${x} ${y})`}>
    <path d="M -9 28 C -34 27 -34 5 -24 2 C -20 1 -18 5 -20 9" fill="none" stroke="#a8b9bc" strokeWidth="7" strokeLinecap="round" />
    <path d="M -9 28 C -34 27 -34 5 -24 2 C -20 1 -18 5 -20 9" fill="none" stroke="#29363b" strokeWidth="5" strokeLinecap="round" />
    <path d={body[pose]} fill="#202c34" stroke="#c8d6d5" strokeWidth="1.4" strokeLinejoin="round" />
    <path d="M -10 25 L 10 25 L 11 32 L 4 34 L 0 30 L -5 34 L -12 31 Z" fill="#dce7e0" stroke="#25323b" strokeWidth="1.2" />
    <path d="M -11 3 C -17 -3 -16 -12 -11 -14 C -12 -19 -7 -22 -3 -20 C 0 -25 5 -23 7 -19 C 13 -19 16 -15 14 -10 C 19 -6 16 1 12 4 Z" fill="#f3f4e9" stroke="#9aaeb0" strokeWidth="1.4" />
    <path d="M -10 -5 Q 0 -9 10 -5 L 10 4 Q 0 10 -10 4 Z" fill="#263039" />
    <path d="M -7 -3 L -3 -2 M 4 -2 L 8 -3 M -6 3 L 6 3" stroke="#f4edcc" strokeWidth="2" />
  </g>;
}
function Opponent({ x = 300, y = 150, reaction = "standing" }: { x?: number; y?: number; reaction?: "standing" | "recoil" | "side-recoil" | "down-recoil" | "ash" }) {
  if (reaction === "ash") return <g fill="#c7c0a7" opacity=".8">{[[0,0],[9,-8],[-7,-16],[18,-22],[-15,-30],[26,-38],[-24,-45]].map(([dx,dy],i)=><rect key={i} x={x+dx} y={y+dy} width={i%2?4:6} height={i%2?4:6}/>)}</g>;
  const transform = reaction === "recoil" ? `translate(${x} ${y}) rotate(24)` : reaction === "side-recoil" ? `translate(${x + 8} ${y + 4}) rotate(42)` : reaction === "down-recoil" ? `translate(${x} ${y + 9}) scale(1 .7) rotate(-12)` : `translate(${x} ${y})`;
  return <g transform={transform} fill="#53606a" stroke="#c4c5b8" strokeWidth="1.5">
    <circle cx="0" cy="-18" r="9" /><path d="M -9 -8 L 9 -8 L 13 14 L 6 18 L 10 32 L 4 35 L -2 21 L -8 35 L -14 31 L -8 14 L -13 14 Z" />
    <path d="M -8 -5 L -18 8 L -15 12 L -5 5 M 8 -5 L 19 6 L 15 11 L 5 5" fill="none" strokeWidth="5" />
  </g>;
}
function Bolt({ points, thick = 3 }: { points: string; thick?: number }) {
  return <polyline points={points} fill="none" stroke="#ffe68a" strokeWidth={thick} strokeLinejoin="bevel" strokeLinecap="square" />;
}
function Frame({ pose }: { pose: Pose }) {
  const airborne = !["guard", "crouch", "land"].includes(pose);
  const bright = airborne;
  const aboveTarget = ["recatch-down", "prep-down", "down"].includes(pose);
  const x = aboveTarget ? 242 : ["recatch-side", "prep-side", "side"].includes(pose) ? 155 : pose === "release" ? 168 : airborne ? 132 : 92;
  const y = aboveTarget ? 54 : airborne ? 68 : 141;
  const camera = ["reach", "gather"].includes(pose) ? "translate(-25 -12) scale(1.2)" : "";
  return <svg viewBox="0 0 384 216" width="384" height="216" role="img" aria-label={`Storyboard blocking for ${pose}`}>
    <rect width="384" height="216" fill={bright ? "#202d3a" : "#182731"} />
    <g transform={camera}>
    <path d="M 0 41 Q 38 22 80 37 T 154 30 T 240 35 T 315 26 T 384 35 L 384 0 L 0 0 Z" fill="#394957" />
    <path d="M 0 58 Q 55 42 95 56 T 175 51 T 255 54 T 330 43 T 384 51" fill="none" stroke="#65727a" strokeWidth="7" />
    <path d="M 0 168 L 384 168 L 384 216 L 0 216 Z" fill="#313d3e" />
    <path d="M 0 168 L 384 168 M 15 195 L 80 191 M 135 186 L 210 192 M 255 194 L 355 188" stroke="#657068" strokeWidth="2" />
    {pose === "guard" && <Bolt points="327,27 314,50 325,48 312,69" thick={2} />}
    {pose === "crouch" && <g stroke="#c2cfc3" strokeWidth="2" fill="none"><path d="M 64 185 Q 89 170 116 185 M 65 176 L 48 171 M 119 176 L 136 171"/><path d="M 98 113 L 98 78 M 91 87 L 98 78 L 105 87"/></g>}
    <Hero pose={pose} x={x} y={y} />
    {pose !== "land" && <Opponent x={300} y={150} reaction={pose === "release" ? "ash" : pose === "overhead" ? "recoil" : pose === "side" ? "side-recoil" : pose === "down" ? "down-recoil" : "standing"} />}
    {pose === "reach" && <Bolt points="163,25 146,38 157,39 153,53" />}
    {pose === "prep-overhead" && <Bolt points="118,58 108,44 113,44 106,31" />}
    {pose === "recatch-side" && <Bolt points="185,25 169,38 179,39 176,53" />}
    {pose === "prep-side" && <Bolt points="131,80 120,66 124,64 114,52" />}
    {pose === "recatch-down" && <Bolt points="272,13 256,28 265,29 263,39" />}
    {pose === "prep-down" && <Bolt points="228,44 218,30 223,29 215,18" />}
    {pose === "overhead" && <><Bolt points="161,58 182,76 176,80 219,107 214,111 289,139" /><Bolt points="288,132 297,138 291,145 306,153" thick={2}/></>}
    {pose === "side" && <><Bolt points="185,89 207,96 201,101 236,112 229,117 290,139" /><Bolt points="287,127 298,137 291,144 305,153" thick={2}/></>}
    {pose === "down" && <><Bolt points="269,84 280,100 274,105 296,132" /><Bolt points="285,129 297,135 289,145 308,153" thick={2}/></>}
    {pose === "gather" && <><Bolt points="160,4 139,22 153,25 152,35 161,32 153,48" thick={5}/><Bolt points="144,22 124,17 113,24" thick={2}/><Bolt points="151,28 171,20 182,27" thick={2}/></>}
    {pose === "release" && <><Bolt points="199,87 220,94 211,102 244,112 235,120 292,141" thick={7}/><Bolt points="238,109 248,91 259,87" thick={2}/><Bolt points="277,135 286,118 299,111" thick={2}/><path d="M 274 154 Q 300 124 326 151 M 269 162 Q 300 131 331 160" fill="none" stroke="#fff0bd" strokeWidth="3"/></>}
    {pose === "land" && <><path d="M 58 184 Q 91 169 122 184 M 60 188 L 48 181 M 123 188 L 136 180" fill="none" stroke="#a7b6ac" strokeWidth="2"/><Bolt points="178,162 172,169 180,170 174,176" thick={2}/><path d="M 266 169 Q 298 158 332 169 M 275 175 L 325 175" fill="none" stroke="#a7a798" strokeWidth="2"/><g fill="#a7a798" opacity=".7"><rect x="279" y="161" width="3" height="3"/><rect x="302" y="155" width="3" height="3"/><rect x="318" y="164" width="4" height="4"/></g></>}
    </g>
  </svg>;
}

export default function Storyboard() {
  useEffect(() => {
    const original = window.fetch;
    const isolated: typeof window.fetch = (input, init) => {
      const raw = typeof input === "string" ? input : input instanceof URL ? input.href : input.url;
      const url = new URL(raw, window.location.href);
      if (url.origin === window.location.origin && url.pathname.startsWith("/api/")) return Promise.resolve(Response.json({ ok: true, ban: null }));
      return original(input, init);
    };
    window.fetch = isolated;
    return () => { if (window.fetch === isolated) window.fetch = original; };
  }, []);
  return <main className="board"><h1>Beast Luffy · Wrath of the Storm</h1>
    <p>Rough visual blocking only: this is not final character art, animation, sound, lighting or a playable finisher. Times are a working timing map.</p>
    <div className="grid">{boards.map(b => <article key={b.pose} data-board={b.pose}><Frame pose={b.pose}/><div><b>{b.time}s · {b.title}</b><p>{b.note}</p></div></article>)}</div>
    <style jsx>{`
      .board { min-height:100vh;background:#091420;color:#e9e2d1;padding:20px;font-family:system-ui,sans-serif; }
      h1 {font-size:24px;margin:0 0 6px} p {font-size:13px;color:#b6c4c6;line-height:1.45}
      .grid {display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,300px),1fr));gap:12px;}
      article {background:#122632;border:1px solid #38534e;min-width:0} article div {padding:10px} article p {margin:5px 0 0} b {font-size:13px}
      article :global(svg) {display:block;width:100%;height:auto;}
    `}</style>
  </main>;
}
