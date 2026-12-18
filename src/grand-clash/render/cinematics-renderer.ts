import { getFighterDef } from "../data/fighters";
import type { ActiveUltimateCinematic, MatchState } from "../types";
import { drawArticulatedFighter } from "./fighter-renderer";

export function renderUltimateCinematic(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  state: MatchState,
  cin: ActiveUltimateCinematic,
  opts: { reducedMotion?: boolean; reducedFlashing?: boolean } = {},
): void {
  const p = Math.max(0, Math.min(1, cin.tick / Math.max(1, cin.durationTicks)));
  const attacker = state.fighters[cin.attackerSlot];
  const victim = state.fighters[cin.victimSlots[0]];
  const def = getFighterDef(cin.fighterId);
  const pal = def.palettes[attacker?.paletteIndex ?? 0] ?? def.palettes[0];

  ctx.save();

  // Impact B&W flash frame around climax (p = 0.72..0.76) unless reducedFlashing
  const isImpactFrame = !opts.reducedFlashing && p >= 0.72 && p <= 0.755;
  if (isImpactFrame) {
    ctx.fillStyle = cin.tick % 2 === 0 ? "#ffffff" : "#090d16";
    ctx.fillRect(0, 0, w, h);
  } else {
    renderUniqueCinematicBackdrop(ctx, w, h, cin, p, pal.aura, Boolean(opts.reducedMotion));
  }

  // Radial anime speed lines!
  if (!opts.reducedMotion && !isImpactFrame) {
    ctx.save();
    ctx.translate(w * 0.5, h * 0.5);
    const rays = 36;
    ctx.strokeStyle = "rgba(255, 255, 255, 0.16)";
    ctx.lineWidth = 2;
    for (let i = 0; i < rays; i++) {
      const a = (i / rays) * Math.PI * 2 + (cin.tick * 0.035);
      const r0 = 150 + ((i * 29 + cin.tick * 9) % 140);
      const r1 = Math.max(w, h) * 0.75;
      ctx.beginPath();
      ctx.moveTo(Math.cos(a) * r0, Math.sin(a) * r0);
      ctx.lineTo(Math.cos(a) * r1, Math.sin(a) * r1);
      ctx.stroke();
    }
    ctx.restore();
  }

  // Render Fighter Choreography in Screen Space
  if (attacker && victim) {
    const fakeAttacker = {
      ...attacker,
      x: w * (p < 0.28 ? 0.28 : 0.36),
      y: h * 0.64,
      facing: 1 as const,
      anim: (p < 0.28 ? "taunt" : "sheavy") as typeof attacker.anim,
      stateTicks: cin.tick,
      moveFrame: p < 0.7 ? 15 : 20,
    };
    const shake = opts.reducedMotion ? 0 : p > 0.35 ? Math.sin(cin.tick * 1.4) * 10 : 0;
    const fakeVictim = {
      ...victim,
      x: w * (p > 0.76 ? 0.68 + (p - 0.76) * 0.9 : 0.66) + shake,
      y: h * (p > 0.76 ? 0.62 - (p - 0.76) * 0.5 : 0.64),
      facing: -1 as const,
      anim: "hitstun" as const,
      stateTicks: cin.tick,
    };

    drawArticulatedFighter(ctx, fakeVictim, { previewScale: 2.0, showStatusAuras: false, reducedFlashing: opts.reducedFlashing });
    drawArticulatedFighter(ctx, fakeAttacker, { previewScale: 2.25, showStatusAuras: true, reducedFlashing: opts.reducedFlashing });

    // Foreground Character-Specific Climax VFX!
    renderUniqueCinematicForeground(ctx, w, h, cin, p, Boolean(opts.reducedMotion));
  }

  // Widescreen Cinema Letterbox Bars + Technique Banner
  const barH = Math.round(h * 0.11);
  ctx.fillStyle = "#05070e";
  ctx.fillRect(0, 0, w, barH);
  ctx.fillRect(0, h - barH, w, barH);

  ctx.strokeStyle = pal.aura;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(0, barH);
  ctx.lineTo(w, barH);
  ctx.moveTo(0, h - barH);
  ctx.lineTo(w, h - barH);
  ctx.stroke();

  // Ultimate Nameplate
  const slideIn = Math.min(1, p * 5);
  ctx.save();
  ctx.globalAlpha = slideIn;
  ctx.fillStyle = pal.aura;
  ctx.font = "700 14px system-ui, sans-serif";
  ctx.fillText(`${def.name.toUpperCase()} · ULTIMATE FINISHER`, 36, h - barH + 26);
  ctx.fillStyle = "#ffffff";
  ctx.font = "900 26px 'Pixelify Sans', system-ui, sans-serif";
  ctx.fillText(cin.ultimateName.toUpperCase(), 36, h - barH + 56);
  ctx.restore();

  ctx.restore();
}

function renderUniqueCinematicBackdrop(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  cin: ActiveUltimateCinematic,
  p: number,
  aura: string,
  reducedMotion: boolean,
) {
  const grad = ctx.createLinearGradient(0, 0, w, h);
  switch (cin.fighterId) {
    case "luffy":
      grad.addColorStop(0, "#450a0a");
      grad.addColorStop(0.5, "#991b1b");
      grad.addColorStop(1, "#f59e0b");
      break;
    case "zoro":
      grad.addColorStop(0, "#05050a");
      grad.addColorStop(0.55, "#1e1b4b");
      grad.addColorStop(1, "#064e3b");
      break;
    case "nami":
      grad.addColorStop(0, "#082f49");
      grad.addColorStop(0.6, "#1e3a8a");
      grad.addColorStop(1, "#0ea5e9");
      break;
    case "usopp":
      grad.addColorStop(0, "#052e16");
      grad.addColorStop(0.5, "#14532d");
      grad.addColorStop(1, "#ca8a04");
      break;
    case "sanji":
      grad.addColorStop(0, "#1c1917");
      grad.addColorStop(0.55, "#9a3412");
      grad.addColorStop(1, "#facc15");
      break;
    case "chopper":
      grad.addColorStop(0, "#3b0764");
      grad.addColorStop(0.55, "#831843");
      grad.addColorStop(1, "#fb7185");
      break;
    case "robin":
      grad.addColorStop(0, "#1e1b4b");
      grad.addColorStop(0.55, "#701a75");
      grad.addColorStop(1, "#f472b6");
      break;
    case "franky":
      grad.addColorStop(0, "#020617");
      grad.addColorStop(0.5, "#0f172a");
      grad.addColorStop(1, "#0284c7");
      break;
    case "brook":
      grad.addColorStop(0, "#020617");
      grad.addColorStop(0.55, "#134e4a");
      grad.addColorStop(1, "#06b6d4");
      break;
    case "jinbe":
      grad.addColorStop(0, "#042f2e");
      grad.addColorStop(0.5, "#0369a1");
      grad.addColorStop(1, "#38bdf8");
      break;
  }
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, w, h);

  // Subtle ambient glow pulse
  if (!reducedMotion) {
    const rad = ctx.createRadialGradient(w * 0.55, h * 0.52, 20, w * 0.55, h * 0.52, w * 0.55);
    rad.addColorStop(0, `${aura}55`);
    rad.addColorStop(1, "rgba(0,0,0,0)");
    ctx.fillStyle = rad;
    ctx.fillRect(0, 0, w, h);
  }
}

function renderUniqueCinematicForeground(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  cin: ActiveUltimateCinematic,
  p: number,
  reducedMotion: boolean,
) {
  const t = cin.tick;
  switch (cin.fighterId) {
    case "luffy": {
      // Storm of Gatling fists -> Colossal Grand Bazooka shockwave!
      if (p >= 0.25 && p < 0.72) {
        const count = reducedMotion ? 8 : 22;
        for (let i = 0; i < count; i++) {
          const fx = w * 0.42 + ((i * 53 + t * 19) % Math.floor(w * 0.34));
          const fy = h * 0.32 + ((i * 41 + t * 11) % Math.floor(h * 0.36));
          ctx.fillStyle = i % 2 === 0 ? "#ef4444" : "#f4b993";
          ctx.strokeStyle = "#0d111a";
          ctx.lineWidth = 3;
          ctx.beginPath();
          ctx.arc(fx, fy, 18 + (i % 8), 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
        }
      } else if (p >= 0.75) {
        const r = (p - 0.75) * w * 1.6;
        ctx.strokeStyle = "#fde047";
        ctx.lineWidth = 14;
        ctx.beginPath();
        ctx.arc(w * 0.66, h * 0.54, Math.max(10, r), 0, Math.PI * 2);
        ctx.stroke();
      }
      break;
    }
    case "zoro": {
      // Rapid Demon Slashes tearing the screen -> Giant Cross Cleave!
      ctx.strokeStyle = "#34d399";
      ctx.lineWidth = 7;
      const slashCount = Math.min(9, Math.floor(p * 12));
      for (let i = 0; i < slashCount; i++) {
        const y0 = h * (0.2 + ((i * 0.17) % 0.6));
        const y1 = h * (0.8 - ((i * 0.13) % 0.6));
        ctx.beginPath();
        ctx.moveTo(w * 0.15, y0);
        ctx.lineTo(w * 0.9, y1);
        ctx.stroke();
      }
      if (p >= 0.7) {
        ctx.strokeStyle = "#a855f7";
        ctx.lineWidth = 18;
        ctx.beginPath();
        ctx.moveTo(w * 0.38, h * 0.22);
        ctx.lineTo(w * 0.88, h * 0.82);
        ctx.moveTo(w * 0.88, h * 0.22);
        ctx.lineTo(w * 0.38, h * 0.82);
        ctx.stroke();
      }
      break;
    }
    case "nami": {
      // Swirling storm clouds overhead -> Giant Heaven's Thunderbolt pillar!
      ctx.fillStyle = "#1e293b";
      for (let c = 0; c < 5; c++) {
        ctx.beginPath();
        ctx.ellipse(w * (0.25 + c * 0.14), h * 0.2, 110, 42, 0, 0, Math.PI * 2);
        ctx.fill();
      }
      if (p >= 0.38) {
        const beamW = p >= 0.72 ? 120 : 48;
        ctx.fillStyle = "rgba(125, 211, 252, 0.85)";
        ctx.fillRect(w * 0.66 - beamW * 0.5, h * 0.12, beamW, h * 0.76);
        ctx.fillStyle = "#fef08a";
        ctx.fillRect(w * 0.66 - beamW * 0.22, h * 0.12, beamW * 0.44, h * 0.76);
      }
      break;
    }
    case "usopp": {
      // Sniper Scope Reticle locking onto target -> Firebird explosion!
      const cx = w * 0.66;
      const cy = h * 0.52;
      ctx.strokeStyle = "#bef264";
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(cx, cy, 115 - Math.min(45, p * 60), 0, Math.PI * 2);
      ctx.moveTo(cx - 140, cy);
      ctx.lineTo(cx + 140, cy);
      ctx.moveTo(cx, cy - 140);
      ctx.lineTo(cx, cy + 140);
      ctx.stroke();
      if (p >= 0.58) {
        const rad = (p - 0.58) * 340;
        ctx.fillStyle = "rgba(249, 115, 22, 0.78)";
        ctx.beginPath();
        ctx.arc(cx, cy, Math.max(12, rad), 0, Math.PI * 2);
        ctx.fill();
      }
      break;
    }
    case "sanji": {
      // Blazing zig-zag Sky Walk fire trails -> Overhead Inferno Concassé crater!
      ctx.strokeStyle = "#fb923c";
      ctx.lineWidth = 10;
      ctx.beginPath();
      const pts = [
        [0.32, 0.65],
        [0.74, 0.34],
        [0.45, 0.26],
        [0.78, 0.52],
        [0.66, 0.18],
        [0.66, 0.68],
      ];
      const maxIdx = Math.min(pts.length, Math.ceil(p * pts.length));
      for (let i = 0; i < maxIdx; i++) {
        const [px, py] = pts[i];
        if (i === 0) ctx.moveTo(w * px, h * py);
        else ctx.lineTo(w * px, h * py);
      }
      ctx.stroke();
      break;
    }
    case "chopper": {
      // Towering Monster Point silhouette & twin colossal palm slams!
      ctx.save();
      ctx.globalAlpha = 0.55;
      ctx.fillStyle = "#451a03";
      ctx.beginPath();
      ctx.arc(w * 0.42, h * 0.38, 165, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#38bdf8";
      ctx.beginPath();
      ctx.arc(w * 0.46, h * 0.34, 12, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
      if (p >= 0.55) {
        const slamY = h * Math.min(0.62, 0.18 + (p - 0.55) * 1.8);
        ctx.fillStyle = "#92400e";
        ctx.strokeStyle = "#fde047";
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.arc(w * 0.66, slamY, 68, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }
      break;
    }
    case "robin": {
      // Giant Gigantesco Hands clamping inward amidst swirling petals!
      const squeeze = Math.min(1, p * 1.45);
      const lx = w * (0.35 + squeeze * 0.24);
      const rx = w * (0.95 - squeeze * 0.24);
      ctx.fillStyle = "#f7c7a8";
      ctx.strokeStyle = "#ec4899";
      ctx.lineWidth = 4;
      ctx.fillRect(lx - 36, h * 0.32, 46, 150);
      ctx.strokeRect(lx - 36, h * 0.32, 46, 150);
      ctx.fillRect(rx - 10, h * 0.32, 46, 150);
      ctx.strokeRect(rx - 10, h * 0.32, 46, 150);
      break;
    }
    case "franky": {
      // Blinding Cyan-Gold Radical Beam!
      if (p >= 0.32) {
        const bh = p >= 0.68 ? 130 : 54;
        const grad = ctx.createLinearGradient(0, h * 0.52 - bh * 0.5, 0, h * 0.52 + bh * 0.5);
        grad.addColorStop(0, "#22d3ee");
        grad.addColorStop(0.5, "#ffffff");
        grad.addColorStop(1, "#38bdf8");
        ctx.fillStyle = grad;
        ctx.fillRect(w * 0.4, h * 0.52 - bh * 0.5, w * 0.6, bh);
      }
      break;
    }
    case "brook": {
      // Musical staff & shattering Underworld glacier crystals!
      ctx.strokeStyle = "rgba(45, 212, 191, 0.55)";
      ctx.lineWidth = 2;
      for (let s = 0; s < 5; s++) {
        ctx.beginPath();
        ctx.moveTo(0, h * 0.44 + s * 10);
        ctx.lineTo(w, h * 0.44 + s * 10);
        ctx.stroke();
      }
      if (p >= 0.62) {
        ctx.fillStyle = "rgba(165, 243, 252, 0.85)";
        ctx.beginPath();
        ctx.moveTo(w * 0.6, h * 0.72);
        ctx.lineTo(w * 0.66, h * 0.2);
        ctx.lineTo(w * 0.73, h * 0.72);
        ctx.closePath();
        ctx.fill();
      }
      break;
    }
    case "jinbe": {
      // Spiraling Ocean Whirlpool split cleanly down the center!
      ctx.strokeStyle = "#7dd3fc";
      ctx.lineWidth = 8;
      for (let ring = 1; ring <= 4; ring++) {
        ctx.beginPath();
        ctx.arc(w * 0.66, h * 0.54, ring * 44 + (reducedMotion ? 0 : (t * 3) % 30), 0, Math.PI * 2);
        ctx.stroke();
      }
      if (p >= 0.68) {
        ctx.fillStyle = "#ffffff";
        ctx.fillRect(w * 0.35, h * 0.5, w * 0.62, 22);
      }
      break;
    }
  }
}
