import { getFighterDef } from "../data/fighters";
import type { CameraState } from "../engine/camera";
import type { CombatVisualEvent, FighterRuntimeState, MatchState } from "../types";
import { renderUltimateCinematic } from "./cinematics-renderer";
import { drawArticulatedFighter } from "./fighter-renderer";
import { renderStageBackdrop, renderStageWorldGeometry } from "./stage-renderer";

interface VfxParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  color: string;
  life: number;
  maxLife: number;
  kind: "spark" | "ring" | "ko-beam" | "smoke";
}

const SLOT_COLORS = ["#ef4444", "#3b82f6", "#eab308", "#22c55e"] as const;

export class GrandClashMatchRenderer {
  private particles: VfxParticle[] = [];
  private lastProcessedTick = -1;

  reset(): void {
    this.particles = [];
    this.lastProcessedTick = -1;
  }

  ingestEvents(state: MatchState, reducedMotion = false): void {
    if (state.tick === this.lastProcessedTick) return;
    this.lastProcessedTick = state.tick;

    // Step existing pooled particles
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.x += p.vx;
      p.y += p.vy;
      p.life--;
      if (p.life <= 0) this.particles.splice(i, 1);
    }

    if (reducedMotion) return;

    for (const ev of state.events) {
      this.spawnEventVfx(ev);
    }
  }

  private spawnEventVfx(ev: CombatVisualEvent): void {
    if (this.particles.length > 180) return;

    if (ev.kind === "hit" || ev.kind === "clash" || ev.kind === "parry") {
      const color = ev.kind === "parry" ? "#fde047" : ev.kind === "clash" ? "#f8fafc" : "#fb923c";
      this.particles.push({
        x: ev.x,
        y: ev.y,
        vx: 0,
        vy: 0,
        radius: 14 + (ev.power ?? 8) * 1.6,
        color,
        life: 12,
        maxLife: 12,
        kind: "ring",
      });
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * Math.PI * 2 + ev.x * 0.1;
        const sp = 2.8 + (i % 3) * 1.4;
        this.particles.push({
          x: ev.x,
          y: ev.y,
          vx: Math.cos(a) * sp,
          vy: Math.sin(a) * sp,
          radius: 3.5,
          color,
          life: 14,
          maxLife: 14,
          kind: "spark",
        });
      }
    } else if (ev.kind === "ko") {
      this.particles.push({
        x: ev.x,
        y: ev.y,
        vx: 0,
        vy: 0,
        radius: 95,
        color: SLOT_COLORS[(ev.slot ?? 0) % 4],
        life: 28,
        maxLife: 28,
        kind: "ko-beam",
      });
    } else if (ev.kind === "explosion" || ev.kind === "shield-break") {
      this.particles.push({
        x: ev.x,
        y: ev.y,
        vx: 0,
        vy: 0,
        radius: 56,
        color: ev.kind === "shield-break" ? "#f43f5e" : "#f97316",
        life: 18,
        maxLife: 18,
        kind: "ring",
      });
    } else if (ev.kind === "jump" || ev.kind === "land" || ev.kind === "dodge") {
      for (let i = -1; i <= 1; i += 2) {
        this.particles.push({
          x: ev.x + i * 8,
          y: ev.y - 2,
          vx: i * 1.4,
          vy: -0.5,
          radius: 6,
          color: "rgba(226, 232, 240, 0.65)",
          life: 12,
          maxLife: 12,
          kind: "smoke",
        });
      }
    }
  }

  render(
    ctx: CanvasRenderingContext2D,
    w: number,
    h: number,
    state: MatchState,
    cam: CameraState,
    opts: {
      showHitboxes?: boolean;
      reducedMotion?: boolean;
      reducedFlashing?: boolean;
      localSlot?: number | null;
    } = {},
  ): void {
    this.ingestEvents(state, opts.reducedMotion);

    // Full-screen Ultimate Finisher Cinematic takes over viewport cleanly!
    if (state.phase === "cinematic" && state.cinematic) {
      renderUltimateCinematic(ctx, w, h, state, state.cinematic, opts);
      return;
    }

    // 1. Stage Animated Backdrop
    renderStageBackdrop(ctx, w, h, state.stageId, state.tick, cam.cx, cam.cy, opts.reducedMotion, opts.reducedFlashing);

    // 2. World Camera Transform (Virtual 1280x720 scaled cleanly to actual canvas resolution!)
    const viewportScale = Math.min(w / 1280, h / 720) * cam.zoom;
    const shakeX = opts.reducedMotion ? 0 : (Math.sin(state.tick * 2.3) * cam.shakeMag);
    const shakeY = opts.reducedMotion ? 0 : (Math.cos(state.tick * 1.9) * cam.shakeMag);

    ctx.save();
    ctx.translate(w * 0.5 + shakeX, h * 0.5 + shakeY);
    ctx.scale(viewportScale, viewportScale);
    ctx.translate(-cam.cx, -cam.cy);

    // 3. Stage Platforms, Interactables, Zones, Items & Projectiles
    renderStageWorldGeometry(ctx, state);

    // 4. Respawn Halo Platforms & Articulated Straw Hat Fighters!
    for (const f of state.fighters) {
      if (f.eliminated) continue;
      if (f.respawnTicks > 0) {
        ctx.fillStyle = "rgba(250, 204, 21, 0.45)";
        ctx.strokeStyle = "#fef08a";
        ctx.lineWidth = 2;
        ctx.fillRect(f.x - 24, f.y, 48, 6);
        ctx.strokeRect(f.x - 24, f.y, 48, 6);
      }

      // Launch smoke ribbon when flying in high knockback!
      if (f.hitstunTicks > 6 && Math.hypot(f.vx, f.vy) > 6 && !opts.reducedMotion) {
        ctx.strokeStyle = "rgba(248, 250, 252, 0.35)";
        ctx.lineWidth = 10;
        ctx.lineCap = "round";
        ctx.beginPath();
        ctx.moveTo(f.x, f.y - 28);
        ctx.lineTo(f.x - f.vx * 3.2, f.y - 28 - f.vy * 3.2);
        ctx.stroke();
      }

      drawArticulatedFighter(ctx, f, { reducedFlashing: opts.reducedFlashing });
      this.drawOverheadTag(ctx, f, opts.localSlot === f.slot);

      if (opts.showHitboxes) {
        this.drawDebugBoxes(ctx, f);
      }
    }

    // 5. Pooled Combat VFX Particles
    for (const p of this.particles) {
      const prog = 1 - p.life / p.maxLife;
      ctx.save();
      ctx.globalAlpha = Math.max(0, 1 - prog);
      if (p.kind === "ring") {
        ctx.strokeStyle = p.color;
        ctx.lineWidth = 4 * (1 - prog * 0.5);
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.radius * (0.4 + prog * 0.8), 0, Math.PI * 2);
        ctx.stroke();
      } else if (p.kind === "ko-beam") {
        ctx.fillStyle = p.color;
        const bw = 90 * (1 - prog);
        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.rotate(Math.atan2(-p.y, -p.x));
        ctx.fillRect(0, -bw * 0.5, 900, bw);
        ctx.restore();
      } else {
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.radius, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }

    ctx.restore();

    // 6. Off-Screen Fighter Magnifier Bubbles (Smash-style edge indicators!)
    this.renderOffscreenMagnifiers(ctx, w, h, state, cam, viewportScale);

    // 7. Sudden Death Shrinking Blast-Zone Danger Walls!
    if (state.phase === "sudden-death" && state.suddenDeathShrink > 0) {
      const wallScreenW = Math.min(w * 0.32, state.suddenDeathShrink * viewportScale * 0.5);
      const dangerGradL = ctx.createLinearGradient(0, 0, wallScreenW, 0);
      dangerGradL.addColorStop(0, "rgba(220, 38, 38, 0.55)");
      dangerGradL.addColorStop(1, "rgba(220, 38, 38, 0)");
      ctx.fillStyle = dangerGradL;
      ctx.fillRect(0, 0, wallScreenW, h);

      const dangerGradR = ctx.createLinearGradient(w, 0, w - wallScreenW, 0);
      dangerGradR.addColorStop(0, "rgba(220, 38, 38, 0.55)");
      dangerGradR.addColorStop(1, "rgba(220, 38, 38, 0)");
      ctx.fillStyle = dangerGradR;
      ctx.fillRect(w - wallScreenW, 0, wallScreenW, h);
    }
  }

  private drawOverheadTag(ctx: CanvasRenderingContext2D, f: FighterRuntimeState, isLocal: boolean) {
    const def = getFighterDef(f.fighterId);
    const col = SLOT_COLORS[f.slot % 4];
    const tagY = f.y - def.hurtboxH - 18;

    ctx.save();
    ctx.fillStyle = col;
    ctx.beginPath();
    ctx.moveTo(f.x, tagY + 7);
    ctx.lineTo(f.x - 6, tagY);
    ctx.lineTo(f.x + 6, tagY);
    ctx.closePath();
    ctx.fill();

    ctx.font = "800 11px system-ui, sans-serif";
    ctx.textAlign = "center";
    ctx.fillStyle = isLocal ? "#fde047" : "#f8fafc";
    ctx.strokeStyle = "#090d16";
    ctx.lineWidth = 3;
    const label = isLocal ? `YOU (P${f.slot + 1})` : f.isBot ? `CPU ${f.slot + 1}` : `P${f.slot + 1}`;
    ctx.strokeText(label, f.x, tagY - 4);
    ctx.fillText(label, f.x, tagY - 4);
    ctx.restore();
  }

  private drawDebugBoxes(ctx: CanvasRenderingContext2D, f: FighterRuntimeState) {
    const def = getFighterDef(f.fighterId);
    // Hurtbox (cyan/yellow)
    ctx.save();
    ctx.strokeStyle = f.invulnTicks > 0 ? "#ffffff" : "#22d3ee";
    ctx.fillStyle = f.invulnTicks > 0 ? "rgba(255,255,255,0.22)" : "rgba(34, 211, 238, 0.16)";
    ctx.lineWidth = 1.8;
    ctx.fillRect(f.x - def.hurtboxW * 0.5, f.y - def.hurtboxH, def.hurtboxW, def.hurtboxH);
    ctx.strokeRect(f.x - def.hurtboxW * 0.5, f.y - def.hurtboxH, def.hurtboxW, def.hurtboxH);

    // Active Move Hitboxes (crimson/gold)
    if (f.activeMove) {
      const move = def.moves[f.activeMove];
      if (move && f.moveFrame >= move.startup && f.moveFrame < move.startup + move.active) {
        for (const hb of move.hitboxes) {
          const hx = f.x + hb.offsetX * f.facing;
          const hy = f.y + hb.offsetY;
          ctx.strokeStyle = "#ef4444";
          ctx.fillStyle = "rgba(239, 68, 68, 0.34)";
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.arc(hx, hy, hb.radius, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
        }
      }
    }
    ctx.restore();
  }

  private renderOffscreenMagnifiers(
    ctx: CanvasRenderingContext2D,
    w: number,
    h: number,
    state: MatchState,
    cam: CameraState,
    scale: number,
  ) {
    for (const f of state.fighters) {
      if (f.eliminated) continue;
      const sx = w * 0.5 + (f.x - cam.cx) * scale;
      const sy = h * 0.5 + (f.y - 32 - cam.cy) * scale;
      if (sx >= 24 && sx <= w - 24 && sy >= 24 && sy <= h - 24) continue;

      const bx = Math.max(46, Math.min(w - 46, sx));
      const by = Math.max(46, Math.min(h - 46, sy));
      const col = SLOT_COLORS[f.slot % 4];

      ctx.save();
      ctx.beginPath();
      ctx.arc(bx, by, 30, 0, Math.PI * 2);
      ctx.fillStyle = "rgba(9, 13, 24, 0.88)";
      ctx.fill();
      ctx.lineWidth = 3.5;
      ctx.strokeStyle = col;
      ctx.stroke();
      ctx.clip();

      const preview = { ...f, x: bx, y: by + 18 };
      drawArticulatedFighter(ctx, preview, { previewScale: 0.58, showStatusAuras: false });
      ctx.restore();
    }
  }
}
