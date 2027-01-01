"use client";
import type { CSSProperties, ReactNode } from "react";
import { FRUITS, RANKS, type FruitId, type Rank } from "../roulette/data";
import FruitIcon from "../roulette/FruitIcon";
import "./fruits.css";

export const FART = "/art/fruits/";
export const tone = (r: string) => RANKS[r as Rank]?.color ?? "#cbd8ea";
/** The biggest the words can be, in hundredths of the page's width, and still sit inside the paper. */
const fits = (t: string) => { for (let s = 10.6; s > 6; s -= 0.2) { const room = Math.floor(65 / (s * 0.41)); let lines = 1, at = 0; for (const w of t.split(" ")) { if (at && at + 1 + w.length > room) { lines++; at = w.length; } else at += (at ? 1 : 0) + w.length; } if (lines * s * 0.92 <= 29) return s; } return 6; };
/** What the book calls it. */
const called = (id: FruitId) => (id === "akuma" ? "Akuma no Mi" : FRUITS[id].name);
/** One devil fruit on its page of the book. The paper, metal and leaves follow its rarity. Without a `size` it fills its box. */
export default function FruitPage({ id, size, down = false, hidden = false, children }: { id: FruitId; size?: number; /** Shut, showing the cover. */ down?: boolean; /** Not in the book yet: only its shape. */ hidden?: boolean; children?: ReactNode }) {
  const f = FRUITS[id]; return <span className="fp" data-rank={f.rank} data-down={down || undefined} data-hidden={hidden || undefined} style={{ ...(size ? { width: size } : {}), "--page": `url(${FART}page-${down ? "back" : f.rank}.png)`, "--glow": f.hue.mid, "--rank": tone(f.rank), "--does": fits(f.does), "--called": Math.min(12.6, 112 / called(id).length) } as CSSProperties}>
    <i className="fp-paper" aria-hidden="true" />{!down && <><span className="fp-fruit" aria-hidden="true"><FruitIcon id={id} size={88} /></span><b>{hidden ? "???" : called(id)}</b><small>{RANKS[f.rank].name}</small><em>{hidden ? "" : f.does}</em></>}{children}
  </span>;
}
export const pageLabel = (id: FruitId) => `${id === "akuma" ? called(id) : `${called(id)} Fruit`}, ${RANKS[FRUITS[id].rank].name}. ${FRUITS[id].does}`;
