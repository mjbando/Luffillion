import { ITEMS } from "../data/items";
import { getStageDef } from "../data/stages";
import type { GrandClashStageId, MatchState } from "../types";

export function renderStageBackdrop(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  stageId: GrandClashStageId,
  tick: number,
  camX: number,
  camY: number,
  reducedMotion = false,
  reducedFlashing = false,
): void {
  const stage = getStageDef(stageId);
  const sky = ctx.createLinearGradient(0, 0, 0, h);
  sky.addColorStop(0, stage.themeColors.skyTop);
  sky.addColorStop(0.55, stage.themeColors.skyMid);
  sky.addColorStop(1, stage.themeColors.skyBottom);
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, w, h);

  const px = reducedMotion ? 0 : -camX * 0.08;
  const py = reducedMotion ? 0 : -camY * 0.05;
  const t = reducedMotion ? 0 : tick;

  ctx.save();
  ctx.translate(w * 0.5 + px, h * 0.52 + py);

  switch (stageId) {
    case "marineford": {
      // Twin frozen tsunami glaciers + Towering Marine Headquarters Pagoda + Battleships!
      ctx.fillStyle = "rgba(186, 230, 253, 0.32)";
      ctx.beginPath();
      ctx.moveTo(-640, 180);
      ctx.quadraticCurveTo(-520, -210, -340, -140);
      ctx.lineTo(-280, 180);
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(640, 180);
      ctx.quadraticCurveTo(520, -210, 340, -140);
      ctx.lineTo(280, 180);
      ctx.fill();

      // Marineford Fortress silhouette
      ctx.fillStyle = "#1e293b";
      ctx.fillRect(-170, -110, 340, 230);
      ctx.fillStyle = "#0f172a";
      ctx.beginPath();
      ctx.moveTo(-200, -110);
      ctx.lineTo(0, -195);
      ctx.lineTo(200, -110);
      ctx.closePath();
      ctx.fill();

      // Animated bay waves & distant cannon flashes
      ctx.fillStyle = "#0369a1";
      ctx.fillRect(-750, 115 + Math.sin(t * 0.04) * 4, 1500, 220);
      if (!reducedMotion && !reducedFlashing && (t % 140) < 8) {
        ctx.fillStyle = "rgba(251, 146, 60, 0.55)";
        ctx.beginPath();
        ctx.arc(-360 + ((t * 17) % 720), 65, 28, 0, Math.PI * 2);
        ctx.fill();
      }
      break;
    }

    case "onigashima": {
      // Blood-violet Full Moon + Colossal Horned Skull Dome + Storm Lightning!
      ctx.fillStyle = "rgba(254, 240, 138, 0.85)";
      ctx.beginPath();
      ctx.arc(210, -165, 62, 0, Math.PI * 2);
      ctx.fill();

      // Giant Skull Horns
      ctx.fillStyle = "#1f1630";
      ctx.beginPath();
      ctx.moveTo(-160, 140);
      ctx.quadraticCurveTo(-390, -40, -310, -230);
      ctx.quadraticCurveTo(-240, -80, -80, 90);
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(160, 140);
      ctx.quadraticCurveTo(390, -40, 310, -230);
      ctx.quadraticCurveTo(240, -80, 80, 90);
      ctx.fill();

      // Lightning fork in storm clouds
      if (!reducedMotion && !reducedFlashing && t % 170 < 6) {
        ctx.strokeStyle = "#f43f5e";
        ctx.lineWidth = 3.5;
        ctx.beginPath();
        ctx.moveTo(-180, -260);
        ctx.lineTo(-145, -150);
        ctx.lineTo(-175, -130);
        ctx.lineTo(-130, -20);
        ctx.stroke();
      }
      break;
    }

    case "fishman-island": {
      // Double-layer Sunlight Dome + Coral Palace Spires + Gliding Fish!
      ctx.strokeStyle = "rgba(165, 243, 252, 0.35)";
      ctx.lineWidth = 6;
      ctx.beginPath();
      ctx.arc(0, 120, 440, Math.PI, 0);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(0, 120, 468, Math.PI, 0);
      ctx.stroke();

      // Ryugu Palace coral spires
      ctx.fillStyle = "rgba(244, 114, 182, 0.45)";
      for (const sx of [-190, -90, 0, 90, 190]) {
        const sh = sx === 0 ? 190 : 130;
        ctx.fillRect(sx - 22, 110 - sh, 44, sh);
      }

      // Rising ambient bubbles
      for (let b = 0; b < 12; b++) {
        const bx = -420 + ((b * 97) % 840);
        const by = 180 - (((t * 1.2 + b * 45) % 380));
        ctx.strokeStyle = "rgba(224, 242, 254, 0.5)";
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.arc(bx, by, 6 + (b % 6), 0, Math.PI * 2);
        ctx.stroke();
      }
      break;
    }

    case "thriller-bark": {
      // Leering Full Moon + Gothic Mansion Mast + Gnarled Trees & Rolling Fog!
      ctx.fillStyle = "#fde68a";
      ctx.beginPath();
      ctx.arc(-220, -170, 52, 0, Math.PI * 2);
      ctx.fill();

      // Gothic Mansion silhouette
      ctx.fillStyle = "#0f172a";
      ctx.fillRect(-150, -135, 300, 260);
      ctx.beginPath();
      ctx.moveTo(-175, -135);
      ctx.lineTo(0, -235);
      ctx.lineTo(175, -135);
      ctx.fill();

      // Glowing eerie windows
      ctx.fillStyle = "#a855f7";
      for (const wx of [-85, 0, 85]) {
        ctx.fillRect(wx - 12, -85, 24, 34);
      }

      // Drifting graveyard mist
      ctx.fillStyle = "rgba(148, 163, 184, 0.16)";
      const mistShift = Math.sin(t * 0.02) * 55;
      ctx.beginPath();
      ctx.ellipse(mistShift, 125, 520, 46, 0, 0, Math.PI * 2);
      ctx.fill();
      break;
    }

    case "zou": {
      // Towering Whale Tree + Sea of Clouds + Swaying Zunesha Trunk on Horizon!
      const sway = Math.sin(t * 0.018) * 6;
      ctx.translate(0, sway);

      // Distant Zunesha curved trunk silhouette
      ctx.strokeStyle = "rgba(30, 58, 138, 0.42)";
      ctx.lineWidth = 34;
      ctx.lineCap = "round";
      ctx.beginPath();
      ctx.moveTo(350, 210);
      ctx.quadraticCurveTo(430, -30, 330, -175);
      ctx.stroke();

      // Whale Tree silhouette
      ctx.fillStyle = "#14532d";
      ctx.beginPath();
      ctx.arc(-20, -90, 155, Math.PI * 0.9, Math.PI * 2.1);
      ctx.fill();
      ctx.fillRect(-65, -90, 90, 215);

      // Drifting cloud sea below
      ctx.fillStyle = "rgba(255, 255, 255, 0.55)";
      for (let c = -3; c <= 3; c++) {
        ctx.beginPath();
        ctx.ellipse(c * 170 + Math.sin(t * 0.015 + c) * 20, 175, 130, 36, 0, 0, Math.PI * 2);
        ctx.fill();
      }
      break;
    }
  }

  ctx.restore();
}

export function renderStageWorldGeometry(ctx: CanvasRenderingContext2D, state: MatchState): void {
  const stage = getStageDef(state.stageId);

  // 1. Render Active Zones / Hazards Behind or Around Platforms
  for (const z of state.zones) {
    ctx.save();
    if (z.kind === "wind-current") {
      ctx.fillStyle = "rgba(192, 132, 252, 0.22)";
      ctx.fillRect(z.x - z.w * 0.5, z.y - z.h, z.w, z.h);
    } else if (z.kind === "ocean-current" || z.kind === "eruption-rain") {
      ctx.fillStyle = "rgba(56, 189, 248, 0.22)";
      ctx.fillRect(z.x - z.w * 0.5, z.y - z.h * 0.5, z.w, z.h);
    } else if (z.kind === "bombardment-target") {
      ctx.strokeStyle = z.warmupTicks > 0 ? "rgba(248, 113, 113, 0.85)" : "#ef4444";
      ctx.lineWidth = 3;
      ctx.setLineDash([6, 4]);
      ctx.beginPath();
      ctx.arc(z.x, z.y - 6, 44, 0, Math.PI * 2);
      ctx.stroke();
    } else if (z.kind === "weather-cloud") {
      ctx.fillStyle = "#334155";
      ctx.strokeStyle = "#38bdf8";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.ellipse(z.x, z.y, 34, 18, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    } else if (z.kind === "bloom-zone") {
      ctx.fillStyle = "rgba(244, 114, 182, 0.26)";
      ctx.strokeStyle = "#f472b6";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.ellipse(z.x, z.y, z.w * 0.5, 10, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    } else if (z.kind === "pop-green") {
      ctx.fillStyle = "#22c55e";
      ctx.strokeStyle = "#14532d";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(z.x, z.y - 8, 14, Math.PI, 0);
      ctx.fill();
      ctx.stroke();
    } else if (z.kind === "zombie-hands") {
      ctx.fillStyle = z.warmupTicks > 0 ? "rgba(168, 85, 247, 0.4)" : "#7e22ce";
      for (let h = -2; h <= 2; h++) {
        ctx.fillRect(z.x + h * 14 - 3, z.y - (z.warmupTicks > 0 ? 8 : 22), 6, z.warmupTicks > 0 ? 8 : 22);
      }
    } else if (z.kind === "falling-debris" || z.kind === "falling-chandelier") {
      // Warning reticle on main floor + falling rock/chandelier!
      ctx.strokeStyle = "rgba(251, 146, 60, 0.8)";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(z.x - 18, 118);
      ctx.lineTo(z.x + 18, 118);
      ctx.stroke();
      ctx.fillStyle = z.kind === "falling-chandelier" ? "#facc15" : "#7f1d1d";
      ctx.beginPath();
      ctx.arc(z.x, z.y, 20, 0, Math.PI * 2);
      ctx.fill();
    } else if (z.kind === "smoke-cloud") {
      ctx.fillStyle = "rgba(148, 163, 184, 0.48)";
      ctx.beginPath();
      ctx.ellipse(z.x, z.y, z.w * 0.5, z.h * 0.5, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  // 2. Render Stage Platforms
  for (const p of state.platforms) {
    if (!p.active) continue;
    ctx.save();
    const isIce = p.id.includes("ice");
    const isCloud = p.id.includes("cloud") || p.id.includes("ghost");

    if (p.passthrough) {
      ctx.fillStyle = isCloud
        ? p.id.includes("ghost")
          ? "rgba(192, 132, 252, 0.78)"
          : "rgba(244, 63, 94, 0.85)"
        : stage.themeColors.groundTrim;
      ctx.strokeStyle = "#0d111a";
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.roundRect(p.x, p.y, p.w, p.h, 6);
      ctx.fill();
      ctx.stroke();
    } else {
      ctx.fillStyle = isIce ? "#7dd3fc" : stage.themeColors.groundFill;
      ctx.strokeStyle = "#0d111a";
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.roundRect(p.x, p.y, p.w, p.h, 8);
      ctx.fill();
      ctx.stroke();

      // Crisp top lip highlight for ledge readability!
      ctx.fillStyle = isIce ? "#e0f2fe" : stage.themeColors.groundTrim;
      ctx.fillRect(p.x + 3, p.y + 2, p.w - 6, 7);
    }

    // Destructible platform crack indicator
    if (p.maxHp < 9000 && p.hp < p.maxHp) {
      ctx.strokeStyle = "#0f172a";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(p.x + p.w * 0.4, p.y);
      ctx.lineTo(p.x + p.w * 0.48, p.y + p.h * 0.7);
      ctx.stroke();
    }
    ctx.restore();
  }

  // 3. Render Stage Interactables (Cannons, Doors, Vines, Bubble Launchers, Chandeliers!)
  for (const inter of state.interactables) {
    ctx.save();
    if (inter.kind === "marine-cannon") {
      const dir = inter.direction ?? 1;
      ctx.fillStyle = inter.cooldownTicks > 0 ? "#475569" : "#1e293b";
      ctx.strokeStyle = "#f8fafc";
      ctx.lineWidth = 2;
      ctx.fillRect(inter.x - 16, inter.y - 26, 32, 22);
      ctx.fillRect(inter.x + (dir > 0 ? 8 : -30), inter.y - 24, 22, 10);
      // Ammo pips
      for (let a = 0; a < inter.ammo; a++) {
        ctx.fillStyle = "#fbbf24";
        ctx.beginPath();
        ctx.arc(inter.x - 10 + a * 9, inter.y - 33, 3, 0, Math.PI * 2);
        ctx.fill();
      }
    } else if (inter.kind === "haunted-door") {
      ctx.fillStyle = inter.activationTicks > 0 ? "#a855f7" : inter.cooldownTicks > 0 ? "#1e293b" : "#4c1d95";
      ctx.strokeStyle = "#e9d5ff";
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.roundRect(inter.x - 18, inter.y - 54, 36, 54, [16, 16, 0, 0]);
      ctx.fill();
      ctx.stroke();
    } else if (inter.kind === "chandelier" && inter.cooldownTicks === 0) {
      ctx.strokeStyle = "#94a3b8";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(inter.x, inter.y - 60);
      ctx.lineTo(inter.x, inter.y);
      ctx.stroke();
      ctx.fillStyle = "#facc15";
      ctx.beginPath();
      ctx.arc(inter.x, inter.y, 14, 0, Math.PI * 2);
      ctx.fill();
    } else if (inter.kind === "vine-anchor") {
      ctx.strokeStyle = "#4ade80";
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.moveTo(inter.x, inter.y);
      ctx.quadraticCurveTo(inter.x + Math.sin(state.tick * 0.04) * 14, inter.y + 70, inter.x, inter.y + 145);
      ctx.stroke();
    } else if (inter.kind === "bubble-launcher" || inter.kind === "water-geyser") {
      ctx.fillStyle = "rgba(103, 232, 249, 0.55)";
      ctx.strokeStyle = "#cffafe";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(inter.x, inter.y - ((state.tick * 2) % 36), 20, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    } else if (inter.kind === "bubble-shield-pod" && inter.cooldownTicks === 0) {
      ctx.fillStyle = "rgba(244, 114, 182, 0.45)";
      ctx.strokeStyle = "#fdf2f8";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(inter.x, inter.y - 16, 14, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
    ctx.restore();
  }

  // 4. Render Spawned Environmental Items!
  for (const it of state.items) {
    const spec = ITEMS[it.kind];
    ctx.save();
    ctx.translate(it.x, it.y - 12);
    ctx.fillStyle = spec.color;
    ctx.strokeStyle = spec.accent;
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.arc(0, 0, 12, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }

  // 5. Render Active Projectiles!
  for (const pr of state.projectiles) {
    ctx.save();
    ctx.translate(pr.x, pr.y);
    ctx.fillStyle =
      pr.element === "electric"
        ? "#38bdf8"
        : pr.element === "fire"
        ? "#f97316"
        : pr.element === "slash"
        ? "#34d399"
        : pr.element === "water"
        ? "#0ea5e9"
        : pr.element === "ice"
        ? "#a5f3fc"
        : pr.element === "soul"
        ? "#2dd4bf"
        : "#facc15";
    ctx.strokeStyle = "#ffffff";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(0, 0, pr.radius, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }
}
