export interface CannonShot {
  x: number;
  y: number;
  vx: number;
  vy: number;
  fromLeft: boolean;
  trail: { x: number; y: number }[];
}

export interface NavalSplash {
  x: number;
  y: number;
  kind: "water" | "explosion";
  life: number;
  maxLife: number;
}

export class SunsetNavalBattleScene {
  private tick = 0;
  private shots: CannonShot[] = [];
  private splashes: NavalSplash[] = [];
  private lightningAlpha = 0;
  public pointerX = 0; // -1..1
  public pointerY = 0; // -1..1

  step(reducedMotion = false): void {
    if (reducedMotion) {
      this.tick += 0.25;
      return;
    }
    this.tick++;

    // Periodic cannon volleys exchanged between the left & right galleons!
    if (this.tick % 65 === 0) {
      const fromLeft = (this.tick / 65) % 2 === 0;
      this.shots.push({
        x: fromLeft ? -0.31 : 0.31,
        y: 0.14,
        vx: fromLeft ? 0.0095 : -0.0095,
        vy: -0.0085 - (this.tick % 3) * 0.0012,
        fromLeft,
        trail: [],
      });
    }

    for (let i = this.shots.length - 1; i >= 0; i--) {
      const s = this.shots[i];
      s.trail.push({ x: s.x, y: s.y });
      if (s.trail.length > 10) s.trail.shift();
      s.x += s.vx;
      s.y += s.vy;
      s.vy += 0.00028;

      const hitShip = s.fromLeft ? Math.abs(s.x - 0.31) < 0.045 && s.y > 0.1 : Math.abs(s.x + 0.31) < 0.045 && s.y > 0.1;
      if (hitShip || s.y > 0.22) {
        this.splashes.push({
          x: s.x,
          y: hitShip ? 0.13 : 0.22,
          kind: hitShip ? "explosion" : "water",
          life: 28,
          maxLife: 28,
        });
        this.shots.splice(i, 1);
      }
    }

    for (let i = this.splashes.length - 1; i >= 0; i--) {
      this.splashes[i].life--;
      if (this.splashes[i].life <= 0) this.splashes.splice(i, 1);
    }

    if (this.tick % 260 === 0) {
      this.lightningAlpha = 0.65;
    }
    this.lightningAlpha *= 0.86;
  }

  render(
    ctx: CanvasRenderingContext2D,
    w: number,
    h: number,
    opts: { reducedMotion?: boolean; reducedFlashing?: boolean } = {},
  ): void {
    const px = opts.reducedMotion ? 0 : this.pointerX * 22;
    const py = opts.reducedMotion ? 0 : this.pointerY * 12;

    // 1. Rich Sunset Sky Gradient
    const sky = ctx.createLinearGradient(0, 0, 0, h * 0.68);
    sky.addColorStop(0, "#0b1026");
    sky.addColorStop(0.32, "#3b1745");
    sky.addColorStop(0.68, "#b93829");
    sky.addColorStop(1, "#f59e0b");
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, w, h);

    // Distant storm lightning flash (respects reducedFlashing!)
    if (!opts.reducedFlashing && this.lightningAlpha > 0.04) {
      ctx.fillStyle = `rgba(254, 243, 199, ${this.lightningAlpha * 0.35})`;
      ctx.fillRect(0, 0, w, h * 0.65);
    }

    // 2. Blazing Setting Sun + Shimmering Ocean Reflection
    const sunX = w * 0.5 + px * 0.35;
    const sunY = h * 0.54 + py * 0.3;
    const sunGlow = ctx.createRadialGradient(sunX, sunY, 12, sunX, sunY, h * 0.36);
    sunGlow.addColorStop(0, "#fef08a");
    sunGlow.addColorStop(0.28, "rgba(251, 146, 60, 0.8)");
    sunGlow.addColorStop(1, "rgba(185, 56, 41, 0)");
    ctx.fillStyle = sunGlow;
    ctx.fillRect(0, 0, w, h);

    ctx.fillStyle = "#fef9c3";
    ctx.beginPath();
    ctx.arc(sunX, sunY, Math.min(w, h) * 0.105, 0, Math.PI * 2);
    ctx.fill();

    // 3. Distant Island Crags Silhouette
    const horizonY = h * 0.62 + py * 0.45;
    ctx.fillStyle = "#1e122b";
    ctx.beginPath();
    ctx.moveTo(0, horizonY);
    ctx.lineTo(w * 0.14, horizonY - 48);
    ctx.lineTo(w * 0.26, horizonY);
    ctx.moveTo(w * 0.76, horizonY);
    ctx.lineTo(w * 0.89, horizonY - 62);
    ctx.lineTo(w, horizonY);
    ctx.fill();

    // 4. Back Ocean Layer
    ctx.fillStyle = "#1e1b4b";
    ctx.fillRect(0, horizonY, w, h - horizonY);

    // Sun shimmer path on water
    for (let r = 0; r < 10; r++) {
      const ry = horizonY + 8 + r * 14;
      const rw = (110 - r * 7) + Math.sin(this.tick * 0.08 + r) * 16;
      ctx.fillStyle = "rgba(253, 224, 71, 0.32)";
      ctx.fillRect(sunX - rw * 0.5, ry, rw, 4);
    }

    // 5. Rival Warships Pitching on the Swells & Exchanging Broadsides!
    this.drawWarship(ctx, w * 0.21 + px * 0.7, horizonY + 26, 1, w);
    this.drawWarship(ctx, w * 0.79 + px * 0.7, horizonY + 26, -1, w);

    // 6. Live Arcing Cannonballs + Smoke Trails + Explosions / Water Plumes!
    for (const s of this.shots) {
      ctx.strokeStyle = "rgba(251, 146, 60, 0.55)";
      ctx.lineWidth = 3;
      ctx.beginPath();
      s.trail.forEach((pt, idx) => {
        const sx = w * (0.5 + pt.x) + px * 0.7;
        const sy = h * (0.5 + pt.y) + py * 0.45;
        if (idx === 0) ctx.moveTo(sx, sy);
        else ctx.lineTo(sx, sy);
      });
      ctx.stroke();

      const bx = w * (0.5 + s.x) + px * 0.7;
      const by = h * (0.5 + s.y) + py * 0.45;
      ctx.fillStyle = "#fde047";
      ctx.beginPath();
      ctx.arc(bx, by, 5.5, 0, Math.PI * 2);
      ctx.fill();
    }

    for (const sp of this.splashes) {
      const sx = w * (0.5 + sp.x) + px * 0.7;
      const sy = h * (0.5 + sp.y) + py * 0.45;
      const prog = 1 - sp.life / sp.maxLife;
      ctx.save();
      ctx.globalAlpha = 1 - prog;
      if (sp.kind === "explosion") {
        ctx.fillStyle = "#f97316";
        ctx.beginPath();
        ctx.arc(sx, sy, 14 + prog * 34, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = "#fef08a";
        ctx.beginPath();
        ctx.arc(sx, sy, 7 + prog * 16, 0, Math.PI * 2);
        ctx.fill();
      } else {
        ctx.fillStyle = "#bae6fd";
        ctx.fillRect(sx - 8, sy - prog * 44, 16, prog * 44);
      }
      ctx.restore();
    }

    // 7. Rolling Multi-Sine Foreground Waves
    this.drawWaveBand(ctx, w, h, horizonY + 46, "#0f172a", 0.045, 9, px * 0.9);
    this.drawWaveBand(ctx, w, h, horizonY + 95, "#060b19", 0.065, 13, px * 1.25);

    // 8. Drifting Golden Battle Embers
    if (!opts.reducedMotion) {
      for (let e = 0; e < 24; e++) {
        const ex = ((e * 137 + this.tick * (1.2 + (e % 3) * 0.4)) % (w + 80)) - 40;
        const ey = h - ((e * 89 + this.tick * 1.1) % h);
        ctx.fillStyle = e % 2 === 0 ? "rgba(251, 191, 36, 0.75)" : "rgba(248, 113, 113, 0.65)";
        ctx.beginPath();
        ctx.arc(ex, ey, 2 + (e % 2), 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }

  private drawWarship(ctx: CanvasRenderingContext2D, x: number, y: number, dir: 1 | -1, vw: number) {
    const scale = Math.max(0.68, Math.min(1.15, vw / 1280));
    const bob = Math.sin(this.tick * 0.045 + dir) * 5;
    const tilt = Math.sin(this.tick * 0.035 + dir) * 0.045;

    ctx.save();
    ctx.translate(x, y + bob);
    ctx.rotate(tilt);
    ctx.scale(dir * scale, scale);

    // Hull silhouette
    ctx.fillStyle = "#0b0f1d";
    ctx.strokeStyle = "rgba(251, 146, 60, 0.45)";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(-115, -18);
    ctx.lineTo(105, -18);
    ctx.lineTo(135, -36);
    ctx.lineTo(82, 22);
    ctx.lineTo(-92, 22);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Main & Fore Masts + Billowing Sails
    for (const mx of [-38, 32]) {
      ctx.fillStyle = "#0b0f1d";
      ctx.fillRect(mx - 3, -135, 6, 120);
      ctx.beginPath();
      ctx.moveTo(mx, -124);
      ctx.quadraticCurveTo(mx + 42, -78, mx, -34);
      ctx.lineTo(mx - 12, -78);
      ctx.closePath();
      ctx.fill();
    }

    // Silhouetted Fighters Clashing on the Quarterdeck!
    const clashShift = Math.sin(this.tick * 0.22) * 8;
    ctx.fillStyle = "#f59e0b";
    ctx.beginPath();
    ctx.arc(-6 + clashShift, -30, 5, 0, Math.PI * 2);
    ctx.arc(14 - clashShift, -30, 5, 0, Math.PI * 2);
    ctx.fill();

    // Broadside Cannon Ports Glow
    for (let c = -60; c <= 50; c += 28) {
      ctx.fillStyle = "#fb923c";
      ctx.fillRect(c, -4, 7, 5);
    }

    ctx.restore();
  }

  private drawWaveBand(
    ctx: CanvasRenderingContext2D,
    w: number,
    h: number,
    baseY: number,
    color: string,
    speed: number,
    amp: number,
    parallaxX: number,
  ) {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(0, h);
    for (let x = 0; x <= w + 32; x += 32) {
      const wy = baseY + Math.sin((x + parallaxX) * 0.012 + this.tick * speed) * amp;
      ctx.lineTo(x, wy);
    }
    ctx.lineTo(w, h);
    ctx.closePath();
    ctx.fill();
  }
}
