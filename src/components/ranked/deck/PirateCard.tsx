"use client";
import type { CSSProperties, ReactNode } from "react";
import CharacterPortrait from "../../CharacterPortrait";
import { EDGE, PIRATES, type Rarity, type Role } from "@/data/davy-roster";
import "./deck.css";

export const ART = "/art/deck/";
export const JOB_NAME: Record<Role, string> = { racer: "Racer", shooter: "Shooter", brawler: "Brawler", gunner: "Gunner", trickster: "Trickster" };
export const JOB_COLOR: Record<Role, string> = { racer: "#5ad8ff", shooter: "#8ae65a", brawler: "#ff7a5a", gunner: "#ffc83c", trickster: "#d08cff" };
export const JOB_DOES: Record<Role, string> = { racer: "Best in the Donut Race and Mast Climb", shooter: "Best in the Groggy Ring and Treasure Dive", brawler: "Best in the Combat Ring", gunner: "Best in Cannon Call and Serpent Spell", trickster: "Best in Memory Deck, and starts other events with a trick ready" };
export const capital = (s: string) => s[0].toUpperCase() + s.slice(1);
export const bonus = (r: Rarity) => (EDGE[r] ? `+${Math.round(EDGE[r] * 100)}% in every event` : "No bonus");
export const Badge = ({ job, size = 23 }: { job: Role; size?: number }) => <i className="dk-badge" aria-hidden="true" style={{ width: size, height: size, backgroundImage: `url(${ART}badge-${job}.png)` }} />;

/** One pirate on a card: their job's scene behind them, a frame for their rarity. `size` is its width; without one it fills its box. */
export default function PirateCard({ id, size, down = false, hidden = false, children }: { id: string; size?: number; /** Face down, showing the back of its own rarity. */ down?: boolean; /** Only a shape: nobody has them yet. */ hidden?: boolean; children?: ReactNode }) {
  const p = PIRATES.get(id); if (!p) return null; const name = hidden ? "???" : p.name;
  return <span className="dk-card" data-rarity={p.rarity} data-down={down || undefined} data-hidden={hidden || undefined} style={{ ...(size ? { width: size } : {}), "--job": `url(${ART}job-${p.job}.png)`, "--frame": `url(${ART}frame-${p.rarity}.png)`, "--back": `url(${ART}back-${p.rarity}.png)`, "--badge": `url(${ART}badge-${p.job}.png)`, "--len": Math.max(7, name.length) } as CSSProperties}>
    {down ? <i className="dk-back" aria-hidden="true" /> : <><i className="dk-scene" aria-hidden="true" /><span className="dk-who" aria-hidden="true"><CharacterPortrait characterId={id} size={96} /></span><i className="dk-frame" aria-hidden="true" /><i className="dk-shine" aria-hidden="true" /><i className="dk-job" aria-hidden="true" /><b>{name}</b><small>{JOB_NAME[p.job]}</small></>}{children}
  </span>;
}
export const cardLabel = (id: string) => { const p = PIRATES.get(id)!; return `${p.name}, ${p.rarity} ${JOB_NAME[p.job]}`; };
