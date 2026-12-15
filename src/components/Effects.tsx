"use client";

import { memo, useEffect, useMemo, useRef, useState } from "react";
import { TIER_CONFIG, type Tier } from "@/data/tiers";

interface Particle {
  dx: number;
  dy: number;
  color: string;
  size: number;
  delayMs: number;
  durMs: number;
  rotRad: number;
  star: boolean;
}

interface Confetti {
  leftRatio: number;
  swayPx: number;
  color: string;
  rgb: [number, number, number];
  ashPattern: number[];
  decayOffset: number;
  delayMs: number;
  durMs: number;
}

// Stable per-celebration variation avoids changing particle positions during render.
function variation(seed: number, index: number, channel: number) {
  const value = Math.sin(seed * 0.001 + index * 127.1 + channel * 311.7) * 43758.5453;
  return value - Math.floor(value);
}

const easeOutBurst = (t: number) => 1 - Math.pow(1 - t, 3.2);

function createParticleStamp(color: string, star: boolean): HTMLCanvasElement {
  const S = 36;
  const off = document.createElement("canvas");
  off.width = S;
  off.height = S;
  const g = off.getContext("2d");
  if (!g) return off;
  const half = S / 2;

  // Soft outer glow (replaces 260 expensive CSS box-shadow layers).
  const glow = g.createRadialGradient(half, half, 1, half, half, half);
  glow.addColorStop(0, color);
  glow.addColorStop(0.42, `${color}88`);
  glow.addColorStop(1, "rgba(0,0,0,0)");
  g.fillStyle = glow;
  g.fillRect(0, 0, S, S);

  g.fillStyle = color;
  if (star) {
    const outerR = S * 0.34;
    const innerR = outerR * 0.42;
    g.beginPath();
    for (let i = 0; i < 10; i++) {
      const a = -Math.PI / 2 + (i * Math.PI) / 5;
      const r = i % 2 === 0 ? outerR : innerR;
      const x = half + Math.cos(a) * r;
      const y = half + Math.sin(a) * r;
      if (i === 0) g.moveTo(x, y);
      else g.lineTo(x, y);
    }
    g.closePath();
    g.fill();
  } else {
    g.beginPath();
    g.arc(half, half, S * 0.24, 0, Math.PI * 2);
    g.fill();
  }
  return off;
}

// Single-canvas celebration that scales with rarity without mounting hundreds of
// blurred/clipped DOM layers or giant 200vmax conic-gradient textures.
const Effects = memo(function Effects({ tier, seed }: { tier: Tier; seed: number }) {
  const fake = tier === "fake-luffillion";
  const visualTier = fake ? "luffillion" : tier;
  const fx = TIER_CONFIG[visualTier].fx;
  const [visible, setVisible] = useState(true);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  const particles = useMemo<Particle[]>(() => {
    return Array.from({ length: fx.particles }, (_, i) => {
      const angle = variation(seed, i, 0) * Math.PI * 2;
      const dist = fx.spread * (0.45 + variation(seed, i, 1) * 0.55);
      return {
        dx: Math.cos(angle) * dist,
        dy: Math.sin(angle) * dist,
        color: fx.colors[i % fx.colors.length],
        size: 5 + variation(seed, i, 2) * fx.size,
        delayMs: variation(seed, i, 3) * 250,
        durMs: fx.particleDur * (0.7 + variation(seed, i, 4) * 0.6) * 1000,
        rotRad: ((variation(seed, i, 5) * 720 - 360) * Math.PI) / 180,
        star: visualTier === "uncommon" || visualTier === "epic" || visualTier === "luffillion" ? i % 3 === 0 : false,
      };
    });
  }, [fx, visualTier, seed]);

  const confetti = useMemo<Confetti[]>(() => {
    return Array.from({ length: fx.confetti }, (_, i) => {
      const color = fx.colors[i % fx.colors.length];
      return {
        leftRatio: variation(seed, i, 6),
        swayPx: variation(seed, i, 7) * 160 - 80,
        color,
        rgb: [1, 3, 5].map((start) => parseInt(color.slice(start, start + 2), 16)) as [number, number, number],
        ashPattern: Array.from({ length: 24 }, (_, cell) => variation(seed, i * 24 + cell, 11)),
        decayOffset: variation(seed, i, 10) * 220,
        delayMs: variation(seed, i, 8) * 800,
        durMs: (2.2 + variation(seed, i, 9) * 1.6) * 1000,
      };
    });
  }, [fx, seed]);

  useEffect(() => {
    const t = setTimeout(() => setVisible(false), fx.duration);
    return () => clearTimeout(t);
  }, [fx.duration]);

  // Shake only the GPU-isolated card wrapper (never #game-root, which holds position:fixed layers).
  useEffect(() => {
    if (!fx.shake) return;
    if (typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const el = document.getElementById("voyage-card-shake");
    el?.classList.add("fx-shake");
    const t = setTimeout(() => el?.classList.remove("fx-shake"), fx.shakeMs);
    return () => {
      clearTimeout(t);
      el?.classList.remove("fx-shake");
    };
  }, [fx.shake, fx.shakeMs]);

  useEffect(() => {
    if (!visible) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reducedMotion) return;

    // Pre-bake tiny glow+shape stamps per unique (color, star) pair (~3 to 14 stamps total).
    const stamps = new Map<string, HTMLCanvasElement>();
    for (const p of particles) {
      const key = `${p.color}|${p.star ? 1 : 0}`;
      if (!stamps.has(key)) stamps.set(key, createParticleStamp(p.color, p.star));
    }

    let W = window.innerWidth;
    let H = window.innerHeight;
    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      W = window.innerWidth;
      H = window.innerHeight;
      canvas.width = Math.max(1, Math.round(W * dpr));
      canvas.height = Math.max(1, Math.round(H * dpr));
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();
    window.addEventListener("resize", resize);

    const startAt = performance.now();
    let raf = 0;

    const draw = (now: number) => {
      const elapsed = now - startAt;
      ctx.clearRect(0, 0, W, H);
      if (elapsed >= fx.duration) return;

      const cx = W * 0.5;
      const cy = H * 0.5;
      const maxDim = Math.hypot(W, H);

      // 1. Radial flash (plus multi-hue shimmer bursts for luffillion without CSS filter passes)
      if (fx.flash && elapsed < 720) {
        const p = elapsed / 720;
        const alpha = Math.pow(1 - p, 1.8);
        const grad = ctx.createRadialGradient(cx, cy, 0, cx, cy, maxDim * 0.55);
        if (tier === "rare") {
          grad.addColorStop(0, `rgba(96, 165, 250, ${0.58 * alpha})`);
          grad.addColorStop(0.68, `rgba(30, 64, 175, ${0.18 * alpha})`);
        } else if (tier === "epic") {
          grad.addColorStop(0, `rgba(192, 132, 252, ${0.65 * alpha})`);
          grad.addColorStop(0.68, `rgba(88, 28, 135, ${0.24 * alpha})`);
        } else {
          const pulseIdx = Math.floor(elapsed / 90) % 3;
          const core =
            pulseIdx === 0
              ? `rgba(253, 224, 71, ${0.72 * alpha})`
              : pulseIdx === 1
                ? `rgba(56, 189, 248, ${0.56 * alpha})`
                : `rgba(244, 114, 182, ${0.6 * alpha})`;
          grad.addColorStop(0, core);
          grad.addColorStop(0.62, `rgba(244, 63, 94, ${0.22 * alpha})`);
        }
        grad.addColorStop(1, "rgba(0, 0, 0, 0)");
        ctx.fillStyle = grad;
        ctx.fillRect(0, 0, W, H);
      }

      // 2. Rotating sunburst rays (drawn directly in viewport coords — zero 200vmax texture upload)
      if (fx.sunburst && elapsed < 2600) {
        const sp = elapsed / 2600;
        const eased = 1 - Math.pow(1 - sp, 2.2);
        const alpha = 0.2 * (1 - sp);
        const rot = (140 * eased * Math.PI) / 180;
        const scale = 0.25 + 0.85 * eased;
        const rayLen = maxDim * 0.72 * scale;
        const rayCount = 18;
        const halfSweep = (3.5 * Math.PI) / 180;
        ctx.save();
        ctx.translate(cx, cy);
        ctx.rotate(rot);
        ctx.fillStyle = tier === "epic" ? `rgba(240, 171, 252, ${alpha})` : `rgba(253, 224, 71, ${alpha})`;
        ctx.beginPath();
        for (let r = 0; r < rayCount; r++) {
          const a = (r * Math.PI * 2) / rayCount;
          ctx.moveTo(0, 0);
          ctx.lineTo(Math.cos(a - halfSweep) * rayLen, Math.sin(a - halfSweep) * rayLen);
          ctx.lineTo(Math.cos(a + halfSweep) * rayLen, Math.sin(a + halfSweep) * rayLen);
          ctx.closePath();
        }
        ctx.fill();
        ctx.restore();
      }

      // 3. Expanding shockwave rings
      for (let i = 0; i < fx.rings; i++) {
        const ringElapsed = elapsed - i * 180;
        if (ringElapsed <= 0 || ringElapsed >= 1100) continue;
        const rp = ringElapsed / 1100;
        const eased = 1 - Math.pow(1 - rp, 2.4);
        const radius = 20 + eased * 460;
        ctx.save();
        ctx.globalAlpha = 1 - rp;
        ctx.strokeStyle = fx.colors[i % fx.colors.length];
        ctx.lineWidth = Math.max(1.5, 4 * (1 - rp * 0.55));
        ctx.beginPath();
        ctx.arc(cx, cy, radius, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }

      // 4. Radial burst particles & stars (fast stamp blits)
      for (let i = 0; i < particles.length; i++) {
        const p = particles[i];
        const pe = elapsed - p.delayMs;
        if (pe <= 0 || pe >= p.durMs) continue;
        const t = pe / p.durMs;
        const move = easeOutBurst(t);
        const alpha = t < 0.78 ? 1 : 1 - (t - 0.78) / 0.22;
        const scale = 0.25 + 0.75 * Math.min(1, t * 2.5);
        const x = cx + p.dx * move;
        const y = cy + p.dy * move;
        const drawSize = p.size * 2.1 * scale;
        const stamp = stamps.get(`${p.color}|${p.star ? 1 : 0}`);
        if (!stamp) continue;

        ctx.save();
        ctx.globalAlpha = alpha;
        if (p.star) {
          ctx.translate(x, y);
          ctx.rotate(p.rotRad * move);
          ctx.drawImage(stamp, -drawSize * 0.5, -drawSize * 0.5, drawSize, drawSize);
        } else {
          ctx.drawImage(stamp, x - drawSize * 0.5, y - drawSize * 0.5, drawSize, drawSize);
        }
        ctx.restore();
      }

      // 5. Tumbling confetti
      for (let i = 0; i < confetti.length; i++) {
        const c = confetti[i];
        const ce = elapsed - c.delayMs;
        if (ce <= 0 || ce >= c.durMs) continue;
        const t = ce / c.durMs;
        const x = c.leftRatio * W + Math.sin(t * Math.PI * 2.2) * (c.swayPx * 0.35) + c.swayPx * t * 0.65;
        const y = -24 + t * (H * 1.12);
        const spin = t * Math.PI * 5;
        const tiltScaleX = Math.max(0.22, Math.abs(Math.cos(spin * 1.3)));
        // Age the existing pieces in place: no extra confetti or new particles.
        // Their color darkens to ash as each one shrivels and fades.
        const decay = fake ? Math.max(0, Math.min(1, (elapsed - 150 - c.decayOffset) / 850)) : 0;
        ctx.save();
        ctx.globalAlpha = (t > 0.85 ? 0.8 * (1 - (t - 0.85) / 0.15) : 0.92) * (1 - decay * 0.12);
        ctx.translate(x, y);
        ctx.rotate(spin * 0.45);
        ctx.scale(tiltScaleX, 1);
        if (decay > 0) {
          const ash = [20, 20, 20];
          const rgb = c.rgb.map((channel, j) => Math.round(channel + (ash[j] - channel) * decay));
          ctx.fillStyle = `rgb(${rgb.join(",")})`;
        } else {
          ctx.fillStyle = c.color;
        }
        // Hold the dark pieces at full size first, then let them slowly shrink.
        const shrink = fake ? Math.max(0, Math.min(1, (elapsed - 1500 - c.decayOffset) / 1600)) : 0;
        const width = 10 * (1 - shrink * 0.5);
        const height = 16 * (1 - shrink * 0.55);
        const wear = fake ? Math.max(0, Math.min(1, (elapsed - 500 - c.decayOffset) / 1200)) : 0;
        if (wear === 0) {
          ctx.fillRect(-width / 2, -height / 2, width, height);
        } else {
          // The original piece is eaten away, rather than spawning new scraps.
          const w = width / 2;
          const h = height / 2;
          ctx.beginPath();
          ctx.moveTo(-w, -h);
          ctx.lineTo(-w * 0.15, -h);
          ctx.lineTo(w * 0.08, -h + h * 0.42 * wear);
          ctx.lineTo(w * 0.32, -h);
          ctx.lineTo(w, -h);
          ctx.lineTo(w, -h * 0.3);
          ctx.lineTo(w - w * 0.5 * wear, 0);
          ctx.lineTo(w, h * 0.3);
          ctx.lineTo(w, h);
          ctx.lineTo(w * 0.25, h);
          ctx.lineTo(0, h - h * 0.45 * wear);
          ctx.lineTo(-w * 0.25, h);
          ctx.lineTo(-w, h);
          ctx.lineTo(-w, h * 0.35);
          ctx.lineTo(-w + w * 0.45 * wear, h * 0.08);
          ctx.lineTo(-w, -h * 0.16);
          ctx.closePath();
          const hole = wear * Math.min(width, height) * 0.16;
          ctx.rect(-w * 0.45, -h * 0.32, hole, hole * 1.4);
          ctx.rect(w * 0.2 - hole * 0.5, h * 0.28, hole * 0.7, hole);

          // Dissolve this same piece into ash within its original footprint.
          // The flecks move with it; no new falling confetti is spawned.
          const ash = Math.max(0, (wear - 0.35) / 0.65);
          const alpha = ctx.globalAlpha;
          ctx.globalAlpha = alpha * (1 - ash);
          ctx.fill("evenodd");
          if (ash > 0) {
            ctx.globalAlpha = alpha * ash;
            ctx.clip("evenodd");
            ctx.beginPath();
            const cellW = width / 4;
            const cellH = height / 6;
            const fleckScale = 1 - 0.65 * ash;
            for (let row = 0; row < 6; row++) {
              for (let col = 0; col < 4; col++) {
                if (c.ashPattern[row * 4 + col] < ash * 0.78) continue;
                const fleckW = cellW * fleckScale;
                const fleckH = cellH * fleckScale;
                ctx.rect(-w + (col + 0.5) * cellW - fleckW / 2, -h + (row + 0.5) * cellH - fleckH / 2, fleckW, fleckH);
              }
            }
            ctx.fill("nonzero");
          }
        }
        ctx.restore();
      }

      raf = requestAnimationFrame(draw);
    };

    raf = requestAnimationFrame(draw);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("resize", resize);
    };
  }, [visible, fx, tier, particles, confetti]);

  if (!visible) return null;

  return (
    <div className="fx-root" aria-hidden="true">
      <canvas ref={canvasRef} className="fx-canvas" />
      {fx.banner && (
        <div className="fx-banner" style={{ color: fx.bannerColor }}>
          {fake ? "NOT ONE IN A LUFFILLION!" : fx.banner}
        </div>
      )}
    </div>
  );
});

export default Effects;
