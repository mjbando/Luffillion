"use client";
import type { CSSProperties, ReactNode } from "react";
import { FRUITS, RANKS, type FruitId, type Rank } from "../roulette/data";
import FruitIcon from "../roulette/FruitIcon";
import "./fruits.css";

export const FART = "/art/fruits/";
export const tone = (r: string) => RANKS[r as Rank]?.color ?? "#cbd8ea";
/** One devil fruit on its page of the book. The paper, metal and leaves follow its rarity. Without a `size` it fills its box. */
export default function FruitPage({ id, size, down = false, hidden = false, children }: { id: FruitId; size?: number; /** Shut, showing the cover. */ down?: boolean; /** Not in the book yet: only its shape. */ hidden?: boolean; children?: ReactNode }) {
  const f = FRUITS[id]; return <span className="fp" data-rank={f.rank} data-down={down || undefined} data-hidden={hidden || undefined} style={{ ...(size ? { width: size } : {}), "--page": `url(${FART}page-${down ? "back" : f.rank}.png)`, "--glow": f.hue.mid, "--rank": tone(f.rank) } as CSSProperties}>
    <i className="fp-paper" aria-hidden="true" />{!down && <><span className="fp-fruit" aria-hidden="true"><FruitIcon id={id} size={88} /></span><b>{hidden ? "???" : f.name}</b><small>{RANKS[f.rank].name}</small><em>{hidden ? "" : f.does}</em></>}{children}
  </span>;
}
export const pageLabel = (id: FruitId) => `${FRUITS[id].name} Fruit, ${RANKS[FRUITS[id].rank].name}. ${FRUITS[id].does}`;
