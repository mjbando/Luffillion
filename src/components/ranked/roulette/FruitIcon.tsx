"use client";
import { useEffect, useState } from "react";
import type { FruitId } from "./data";
import { makeFruit } from "./art";
import "./fruit.css";

/** Fruits that never sit still, and how many pictures it takes. */
const MOVES: Partial<Record<FruitId, number>> = { flame: 12 };
const made = new Map<string, string>();
function paint(id: FruitId) {
  const n = MOVES[id]; if (!n) return makeFruit(id).toDataURL();
  const c = document.createElement("canvas"); c.width = 44 * n; c.height = 48; const g = c.getContext("2d")!; for (let i = 0; i < n; i++) g.drawImage(makeFruit(id, i / n), i * 44, 0); return c.toDataURL();
}
/** A devil fruit, exactly as it looks on the wheel. */
export default function FruitIcon({ id, size, dim = false }: { id: FruitId; size: number; dim?: boolean }) {
  const [src, setSrc] = useState(made.get(id) ?? ""), n = MOVES[id];
  useEffect(() => { const t = requestAnimationFrame(() => { if (!made.has(id)) made.set(id, paint(id)); setSrc(made.get(id)!); }); return () => cancelAnimationFrame(t); }, [id]);
  return <span className={n ? "fruit-icon is-alive" : "fruit-icon"} data-fruit={id} aria-hidden="true" style={{ width: size, height: Math.round((size * 48) / 44), backgroundImage: src ? `url(${src})` : undefined, ...(n ? { ["--n" as string]: n } : {}), ...(dim ? { opacity: 0.45 } : {}) }} />;
}
