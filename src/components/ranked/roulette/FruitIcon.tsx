"use client";
import { useEffect, useState } from "react";
import type { CelestialFruit } from "@/lib/celestial-fruits";
import { makeFruit } from "./art";

const made = new Map<string, string>();
/** A devil fruit, exactly as it looks on the wheel. */
export default function FruitIcon({ id, size, dim = false }: { id: CelestialFruit; size: number; dim?: boolean }) {
  const [src, setSrc] = useState(made.get(id) ?? "");
  useEffect(() => { const t = requestAnimationFrame(() => { if (!made.has(id)) made.set(id, makeFruit(id).toDataURL()); setSrc(made.get(id)!); }); return () => cancelAnimationFrame(t); }, [id]);
  return <span className="fruit-icon" data-fruit={id} aria-hidden="true" style={{ width: size, height: Math.round((size * 48) / 44), backgroundImage: src ? `url(${src})` : undefined, ...(dim ? { opacity: 0.45 } : {}) }} />;
}
