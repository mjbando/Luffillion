import type { CSSProperties, ReactNode } from "react";
import type { ChestRarity } from "@/lib/treasure";
import "./chests.css";

type Tier = ChestRarity | "celestial" | "creator";
/** Light that leaks from the keyhole and the seam until an opening gives it a colour of its own. */
const SHINE: Record<Tier, string> = { common: "#d5dbe4", uncommon: "#a7f3c4", rare: "#bcdcff", epic: "#f0b8ff", legendary: "#fff0b3", mythic: "#ffd27a", celestial: "#eafcff", creator: "#fff0b3" };
/** Every tier is one strip of eight layers, 160 by 118 art pixels each, three of them to a unit of the 32 by 28 box. */
const W = 160, H = 118, X = -6 - 14 / 3, Y = -8, LAYERS = { back: 0, inside: 1, body: 2, bodyGlow: 3, lid: 4, lidGlow: 5, lock: 6, mid: 7 } as const;
/** How many sparks drift round a chest at rest: none for a common one, more for every tier above it. */
const SPARKS: Record<Tier, number> = { common: 0, uncommon: 6, rare: 9, epic: 11, legendary: 14, mythic: 18, celestial: 20, creator: 20 };
const HAS_WINGS = new Set<Tier>(["epic", "mythic", "celestial", "creator"]), GRAND = new Set<Tier>(["epic", "legendary", "mythic", "celestial", "creator"]);
const at = (i: number, k: number) => { const v = Math.sin(i * 127.1 + k * 311.7) * 43758.5453; return v - Math.floor(v); };

/** A pixel-art treasure chest. The lid is its own group so it can fly open. */
export default function PixelChest({ chest, glow, size = 96, className = "", still = false }: {
  chest: Tier;
  /** Colour of the light leaking from the keyhole and seams. */
  glow?: string;
  size?: number;
  className?: string;
  /** No idle sparks or movement, for when something else is animating the chest. */
  still?: boolean;
}) {
  const light = glow ?? SHINE[chest], small = size < 72, live = !still && !small && chest !== "common";
  const layer = (name: keyof typeof LAYERS, half?: 0 | 1) => { const i = LAYERS[name], w = half === undefined ? W : W / 2, off = half ? W / 2 : 0;
    return <svg x={X + off / 3} y={Y} width={w / 3} height={H / 3} viewBox={`${i * W + off} 0 ${w} ${H}`}><image href={`/chests/${chest}.png`} width={W * 8} height={H} style={{ imageRendering: size < 90 ? "auto" : "pixelated" }} /></svg>; };
  // Small icons of the big tiers sit a little further back, so horns and wings stay in the picture.
  const box = small && GRAND.has(chest) ? "-4 -5 40 35" : "0 0 32 28";
  return (
    <svg viewBox={box} width={size} height={(size * 28) / 32} aria-hidden="true" className={`pc pc-${chest} ${live ? "is-live" : ""} ${className}`} style={{ "--pc": light } as CSSProperties}>
      {live && <g className="pc-aura"><Aura chest={chest} /></g>}
      <g className="pc-hover">
        {HAS_WINGS.has(chest) ? <><Pivot x={3} y={18} className="pc-wing is-left">{layer("back", 0)}</Pivot><Pivot x={29} y={18} className="pc-wing is-right">{layer("back", 1)}</Pivot></> : <g>{layer("back")}</g>}
        {chest === "celestial" && layer("mid")}
        <g className="pc-body">
          {layer("inside")}
          {layer("body")}
          <g className="pc-shine">{layer("bodyGlow")}</g>
          <rect x={3} y={12} width={26} height={0.66} fill={light} className="pc-seam" />
        </g>
        <g className="pc-lid">{layer("lid")}<g className="pc-shine">{layer("lidGlow")}</g></g>
        <g className="pc-lock">
          {layer("lock")}
          {(chest === "common" || chest === "uncommon") && <g fill={light} className="pc-keyhole" opacity={glow ? 0.95 : 0.5}><rect x={15.33} y={chest === "common" ? 12.33 : 14.33} width={1.33} height={1} /><rect x={15.67} y={chest === "common" ? 13.33 : 15.33} width={0.67} height={1} /></g>}
          {chest !== "common" && chest !== "uncommon" && glow && <circle cx={16} cy={13} r={1.2} fill={light} className="pc-keyhole" opacity={0.55} />}
        </g>
      </g>
      {live && <g className="pc-sparks">{Array.from({ length: SPARKS[chest] }, (_, i) => <Spark key={i} i={i} chest={chest} />)}</g>}
    </svg>
  );
}

/** Turns its children round one point. The point is moved to zero first, because Safari misplaces a transform-origin inside a zoomed window. */
function Pivot({ x, y, className, fill, children }: { x: number; y: number; className: string; fill?: string; children: ReactNode }) {
  return <g transform={`translate(${x} ${y})`}><g className={className} fill={fill}><g transform={`translate(${-x} ${-y})`}>{children}</g></g></g>;
}

/** The light behind the chest. */
function Aura({ chest }: { chest: Tier }): ReactNode {
  const id = `pc-g-${chest}`, stop = { uncommon: "#2fd48a", rare: "#2f8cff", epic: "#c03cff", legendary: "#ffb21e", mythic: "#ff3a1a", celestial: "#7ad8ff", creator: "#ffc832", common: "#fff" }[chest];
  return <><radialGradient id={id}><stop offset="0" stopColor={stop} stopOpacity={GRAND.has(chest) ? 0.85 : 0.5} /><stop offset=".55" stopColor={stop} stopOpacity=".22" /><stop offset="1" stopColor={stop} stopOpacity="0" /></radialGradient>
    <circle className="pc-halo" cx={16} cy={13} r={GRAND.has(chest) ? 24 : 19} fill={`url(#${id})`} />
    {(chest === "legendary" || chest === "celestial" || chest === "mythic" || chest === "creator") && <Pivot x={16} y={13} className="pc-rays" fill={stop}>{Array.from({ length: 12 }, (_, i) => <path key={i} d="M16 13L14.6 -13L17.4 -13Z" opacity={i % 2 ? 0.16 : 0.3} transform={`rotate(${i * 30} 16 13)`} />)}</Pivot>}
    {chest === "celestial" && <Pivot x={16} y={14} className="pc-orbit" fill="none"><ellipse cx={16} cy={14} rx={25} ry={6} stroke="#9fe8ff" strokeWidth={0.3} strokeDasharray="1.2 1.4" opacity={0.75} /></Pivot>}</>;
}

/** Leaves, bubbles, shards, coins of light, embers and stars. */
function Spark({ i, chest }: { i: number; chest: Tier }) {
  const a = at(i, 1), b = at(i, 2), c = at(i, 3), x = -7 + a * 46, y = 2 + b * 24, s = 0.67 * (c > 0.7 ? 2 : 1);
  const tone = { common: ["#fff"], uncommon: ["#d9ff8a", "#8dffb4", "#ffc4dc"], rare: ["#bfe6ff", "#ffffff", "#6fc0ff"], epic: ["#e6b0ff", "#ff8af0", "#a05cff"], legendary: ["#fff3b0", "#ffd24a", "#ffffff"], mythic: ["#ff7a1a", "#ffd24a", "#ff3a2a"], celestial: ["#ffffff", "#9fe8ff", "#d6b0ff"], creator: ["#ffc832", "#ffffff", "#7a9aff"] }[chest];
  const st = { "--d": `${(2.4 + c * 2.6).toFixed(2)}s`, "--o": `${(-a * 5).toFixed(2)}s`, "--sx": `${((b - 0.5) * 6).toFixed(1)}px` } as CSSProperties, f = tone[i % tone.length];
  if (chest === "rare") return <rect className="pc-spark" x={x} y={y} width={s * 1.5} height={s * 1.5} fill="none" stroke={f} strokeWidth={0.35} style={st} />;
  if (chest === "epic") return <path className="pc-spark" d={`M${x} ${y - s * 1.6}l${s * 0.8} ${s * 1.6}l${-s * 0.8} ${s * 1.6}l${-s * 0.8} ${-s * 1.6}z`} fill={f} style={st} />;
  if (chest === "legendary" || chest === "celestial" || chest === "creator") return <path className="pc-spark is-star" d={`M${x} ${y - s * 1.7}l${s * 0.4} ${s * 1.3}l${s * 1.3} ${s * 0.4}l${-s * 1.3} ${s * 0.4}l${-s * 0.4} ${s * 1.3}l${-s * 0.4} ${-s * 1.3}l${-s * 1.3} ${-s * 0.4}l${s * 1.3} ${-s * 0.4}z`} fill={f} style={st} />;
  return <rect className="pc-spark" x={x} y={y} width={s} height={s} fill={f} style={st} />;
}
