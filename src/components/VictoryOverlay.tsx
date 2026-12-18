"use client";

import { useMemo } from "react";

/**
 * Cosmetic victory animations for end-of-battle / end-of-voyage results screens.
 * Deterministic particles: no state, no effect loops — respects `prefers-reduced-motion`.
 * Animation ids match the Season 1 VICTORY_ANIMATIONS catalog.
 */
export default function VictoryOverlay({ animationId, title = "VICTORY" }: { animationId: string; title?: string }) {
  const particles = useMemo(() => buildParticles(animationId), [animationId]);
  if (particles.kind === "none") return null;
  if (typeof window !== "undefined" && window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) {
    return <div className="bp-victory-overlay" aria-hidden />;
  }

  return (
    <div className="bp-victory-overlay" aria-hidden>
      <div className={`bp-victory-title anim-${particles.kind}`}>{title}</div>
      {particles.items.map((p, i) => (
        <span key={i} className={p.className} style={p.style} />
      ))}
    </div>
  );
}

type Particle = { className: string; style: React.CSSProperties };
type Built = { kind: "none" | "festival" | "lion" | "flame" | "cursed" | "haki"; items: Particle[] };

function buildParticles(animationId: string): Built {
  const seed = hash(animationId);
  const rand = mulberry(seed);
  switch (animationId) {
    case "paper-confetti":
      return {
        kind: "festival",
        items: Array.from({ length: 20 }, () => ({
          className: "bp-petal",
          style: {
            left: `${rand() * 100}%`,
            background: ["#93c5fd", "#fda4af", "#fde68a", "#a7f3d0"][Math.floor(rand() * 4)],
            animationDuration: `${5 + rand() * 5}s`,
            animationDelay: `${-rand() * 8}s`,
            transform: `scale(${.6 + rand() * .7})`,
          },
        })),
      };
    case "cannon-salute":
      return {
        kind: "lion",
        items: Array.from({ length: 18 }, () => ({
          className: "bp-ember",
          style: {
            left: `${rand() * 100}%`,
            animationDuration: `${2.6 + rand() * 3}s`,
            animationDelay: `${-rand() * 5}s`,
            transform: `scale(${.7 + rand()})`,
          },
        })),
      };
    case "red-hawk":
      return {
        kind: "flame",
        items: Array.from({ length: 18 }, () => ({
          className: "bp-ember",
          style: {
            left: `${rand() * 100}%`,
            background: "radial-gradient(circle, #fecaca, #ef4444 55%, transparent 75%)",
            animationDuration: `${2 + rand() * 2.4}s`,
            animationDelay: `${-rand() * 4}s`,
            transform: `scale(${.8 + rand() * 1.1})`,
          },
        })),
      };
    case "haki-shockwave":
      return {
        kind: "haki",
        items: Array.from({ length: 16 }, () => ({
          className: "bp-haki-bolt",
          style: {
            left: `${rand() * 100}%`,
            animationDuration: `${1.8 + rand() * 2.6}s`,
            animationDelay: `${-rand() * 4}s`,
            transform: `scale(${.7 + rand()})`,
          },
        })),
      };
    case "kraken-maelstrom":
    case "summon-kraken":
      return {
        kind: "cursed",
        items: Array.from({ length: 22 }, () => ({
          className: "bp-curse-drop",
          style: {
            left: `${rand() * 100}%`,
            animationDuration: `${2.8 + rand() * 4}s`,
            animationDelay: `${-rand() * 6}s`,
            transform: `scale(${.5 + rand()})`,
          },
        })),
      };
    case "emet-haki-knot":
    case "beast-storm-wrath":
      return {
        kind: "haki",
        items: Array.from({ length: 20 }, () => ({
          className: "bp-haki-bolt",
          style: {
            left: `${rand() * 100}%`,
            animationDuration: `${1.6 + rand() * 2.2}s`,
            animationDelay: `${-rand() * 4}s`,
            transform: `scale(${.8 + rand()})`,
          },
        })),
      };
    case "nika-bonfire-dance":
      return {
        kind: "lion",
        items: Array.from({ length: 22 }, () => ({
          className: "bp-ember",
          style: {
            left: `${rand() * 100}%`,
            animationDuration: `${2.2 + rand() * 2.8}s`,
            animationDelay: `${-rand() * 5}s`,
            transform: `scale(${.8 + rand()})`,
          },
        })),
      };
    default:
      return { kind: "none", items: [] };
  }
}

function hash(str: string): number {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function mulberry(seed: number): () => number {
  let a = seed;
  return () => {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
