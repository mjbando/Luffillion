import { getFighterDef } from "../data/fighters";
import type {
  AnimStateId,
  ChopperFormId,
  FighterAnatomy,
  FighterDef,
  FighterPalette,
  FighterRuntimeState,
  GrandClashFighterId,
} from "../types";

export interface RigPose {
  offsetX: number;
  offsetY: number;
  scaleX: number;
  scaleY: number;
  bodyLean: number;     // radians
  headTilt: number;
  frontArmAngle: number;
  frontArmStretch: number;
  backArmAngle: number;
  backArmStretch: number;
  frontLegAngle: number;
  frontLegStretch: number;
  backLegAngle: number;
  backLegStretch: number;
  expression: "confident" | "fierce" | "hurt" | "happy" | "calm" | "shock";
  slashArc?: { startAngle: number; endAngle: number; radius: number; color: string };
  flurryFists?: boolean;
}

function defaultPose(): RigPose {
  return {
    offsetX: 0,
    offsetY: 0,
    scaleX: 1,
    scaleY: 1,
    bodyLean: 0.05,
    headTilt: 0,
    frontArmAngle: 0.45,
    frontArmStretch: 1,
    backArmAngle: -0.55,
    backArmStretch: 1,
    frontLegAngle: 0.22,
    frontLegStretch: 1,
    backLegAngle: -0.24,
    backLegStretch: 1,
    expression: "confident",
  };
}

export function solveFighterPose(
  fighterId: GrandClashFighterId,
  anim: AnimStateId,
  stateTicks: number,
  moveFrame: number,
  def: FighterDef,
): RigPose {
  const p = defaultPose();
  const t = stateTicks;
  const isSanji = fighterId === "sanji";

  // Sanji keeps his hands in his pockets during neutral/movement & fights 100% with his legs!
  if (isSanji) {
    p.frontArmAngle = 1.38;
    p.backArmAngle = 1.42;
  }

  switch (anim) {
    case "intro": {
      const drop = Math.max(0, 1 - t / 36);
      p.offsetY = -drop * 90;
      p.bodyLean = drop > 0.05 ? 0.22 : -0.06;
      p.frontArmAngle = t > 45 ? -0.85 : 0.6;
      p.expression = t > 45 ? "fierce" : "confident";
      return p;
    }
    case "idle": {
      const breath = Math.sin(t * 0.11);
      p.offsetY = breath * 1.6;
      p.scaleY = 1 + breath * 0.02;
      p.scaleX = 1 - breath * 0.015;
      if (!isSanji) {
        p.frontArmAngle = 0.42 + breath * 0.08;
        p.backArmAngle = -0.48 - breath * 0.08;
      }
      if (fighterId === "zoro") {
        p.bodyLean = 0.14;
        p.frontArmAngle = 0.25;
      } else if (fighterId === "jinbe") {
        p.frontLegAngle = 0.42;
        p.backLegAngle = -0.42;
        p.offsetY += 3;
      }
      return p;
    }
    case "walk": {
      const cyc = Math.sin(t * 0.24);
      p.bodyLean = 0.14;
      p.offsetY = -Math.abs(cyc) * 2.5;
      p.frontLegAngle = cyc * 0.62;
      p.backLegAngle = -cyc * 0.62;
      if (!isSanji) {
        p.frontArmAngle = -cyc * 0.52;
        p.backArmAngle = cyc * 0.52;
      }
      return p;
    }
    case "run":
    case "dash_start": {
      const cyc = Math.sin(t * 0.44);
      p.bodyLean = fighterId === "brook" ? 0.62 : 0.36; // Brook's signature 45-degree lean!
      p.offsetY = -Math.abs(cyc) * 4.5;
      p.frontLegAngle = cyc * 0.98;
      p.backLegAngle = -cyc * 0.98;
      if (!isSanji) {
        p.frontArmAngle = -0.9 - cyc * 0.45;
        p.backArmAngle = -1.1 + cyc * 0.45;
      }
      p.expression = "fierce";
      return p;
    }
    case "dash_stop": {
      p.bodyLean = -0.26;
      p.frontLegAngle = 0.55;
      p.backLegAngle = -0.15;
      p.scaleY = 0.94;
      p.scaleX = 1.06;
      return p;
    }
    case "crouch": {
      p.offsetY = 10;
      p.scaleY = 0.78;
      p.scaleX = 1.12;
      p.bodyLean = 0.22;
      p.frontLegAngle = 0.78;
      p.backLegAngle = -0.68;
      return p;
    }
    case "jumpsquat": {
      p.offsetY = 8;
      p.scaleY = 0.76;
      p.scaleX = 1.18;
      p.bodyLean = 0.2;
      return p;
    }
    case "jump_rise": {
      p.scaleY = 1.1;
      p.scaleX = 0.92;
      p.bodyLean = 0.12;
      p.frontLegAngle = 0.48;
      p.backLegAngle = -0.18;
      if (!isSanji) {
        p.frontArmAngle = -0.75;
        p.backArmAngle = -0.95;
      }
      return p;
    }
    case "double_jump": {
      const spin = Math.min(Math.PI * 2, t * 0.42);
      p.bodyLean = spin;
      p.frontLegAngle = 0.6;
      p.backLegAngle = 0.4;
      return p;
    }
    case "jump_fall": {
      p.scaleY = 1.04;
      p.bodyLean = -0.08;
      p.frontLegAngle = 0.18;
      p.backLegAngle = -0.35;
      if (!isSanji) {
        p.frontArmAngle = -0.4;
        p.backArmAngle = -0.65;
      }
      return p;
    }
    case "land":
    case "hard_land": {
      const heavy = anim === "hard_land";
      p.offsetY = heavy ? 11 : 6;
      p.scaleY = heavy ? 0.74 : 0.85;
      p.scaleX = heavy ? 1.2 : 1.1;
      p.bodyLean = 0.25;
      return p;
    }
    case "wall_slide": {
      p.bodyLean = -0.22;
      p.frontArmAngle = -1.2;
      p.frontLegAngle = 0.55;
      return p;
    }
    case "ledge_hang": {
      p.offsetY = 14;
      p.frontArmAngle = -1.48;
      p.backArmAngle = -1.35;
      p.frontLegAngle = 0.15;
      p.backLegAngle = -0.08;
      return p;
    }
    case "ledge_climb": {
      p.bodyLean = 0.35;
      p.offsetY = Math.max(0, 10 - t);
      return p;
    }
    case "vine_swing": {
      p.frontArmAngle = -1.52;
      p.backArmAngle = -1.42;
      p.bodyLean = Math.sin(t * 0.15) * 0.25;
      p.frontLegAngle = 0.35;
      return p;
    }
    case "shield": {
      p.bodyLean = -0.1;
      p.scaleY = 0.92;
      p.frontArmAngle = 0.15;
      p.backArmAngle = 0.3;
      p.expression = "fierce";
      return p;
    }
    case "shield_break": {
      p.bodyLean = t * 0.35;
      p.expression = "shock";
      return p;
    }
    case "stun": {
      const sway = Math.sin(t * 0.16);
      p.bodyLean = sway * 0.28;
      p.headTilt = -sway * 0.25;
      p.expression = "shock";
      return p;
    }
    case "dodge_ground":
    case "dodge_air": {
      p.bodyLean = 0.45;
      p.scaleX = 0.9;
      p.scaleY = 1.06;
      return p;
    }
    case "grab_hold": {
      p.frontArmAngle = 0.05;
      p.frontArmStretch = fighterId === "luffy" ? 1.5 : 1.18;
      p.expression = "fierce";
      return p;
    }
    case "grabbed": {
      p.bodyLean = -0.2;
      p.expression = "shock";
      return p;
    }
    case "hitstun": {
      p.bodyLean = -0.42;
      p.headTilt = -0.3;
      p.frontArmAngle = -0.8;
      p.backArmAngle = 0.8;
      p.scaleX = 1.1;
      p.scaleY = 0.92;
      p.expression = "hurt";
      return p;
    }
    case "tumble": {
      p.bodyLean = -t * 0.32;
      p.expression = "hurt";
      return p;
    }
    case "taunt": {
      const wave = Math.sin(t * 0.3);
      p.expression = "happy";
      if (fighterId === "franky") {
        // SUUUPER! overhead twin-forearm star pose!
        p.frontArmAngle = -1.25;
        p.backArmAngle = -1.9;
      } else if (fighterId === "luffy") {
        p.frontArmAngle = -1.1 + wave * 0.2;
      } else {
        p.frontArmAngle = -0.9 + wave * 0.25;
      }
      return p;
    }
    case "victory": {
      const bounce = Math.abs(Math.sin(t * 0.12));
      p.offsetY = -bounce * 6;
      p.frontArmAngle = -1.25;
      p.backArmAngle = fighterId === "franky" ? -1.9 : 0.5;
      p.expression = "happy";
      return p;
    }
    case "defeat": {
      p.offsetY = 12;
      p.scaleY = 0.82;
      p.bodyLean = 0.38;
      p.headTilt = 0.35;
      p.expression = "hurt";
      return p;
    }
    default:
      break;
  }

  // Active Move Keyframe Choreography (Anticipation -> Smear/Extension -> Follow-through!)
  const move = def.moves[anim];
  if (!move) return p;
  const f = moveFrame;
  const inStartup = f < move.startup;
  const inActive = f >= move.startup && f < move.startup + move.active;
  const isElastic = fighterId === "luffy";
  const palette = def.palettes[0];

  p.expression = "fierce";

  if (anim === "dlight" || anim === "dheavy" || anim === "dair") {
    if (inStartup) {
      p.bodyLean = -0.25;
      p.frontLegAngle = -0.8;
      if (anim === "dair") p.offsetY = -8;
    } else if (inActive) {
      p.bodyLean = 0.35;
      p.frontLegAngle = anim === "dair" ? 1.48 : 0.95;
      p.frontLegStretch = isElastic ? 2.15 : 1.3;
      p.slashArc = {
        startAngle: -0.3,
        endAngle: 1.5,
        radius: 56,
        color: palette.aura,
      };
    } else {
      p.bodyLean = 0.18;
      p.frontLegAngle = 0.45;
    }
    return p;
  }

  if (anim === "ulight" || anim === "uheavy" || anim === "uair" || anim === "uspecial") {
    if (inStartup) {
      p.offsetY = 6;
      p.scaleY = 0.86;
      p.frontArmAngle = 0.9;
    } else if (inActive) {
      p.scaleY = 1.14;
      if (isSanji) {
        p.frontLegAngle = -1.45;
        p.frontLegStretch = 1.35;
      } else {
        p.frontArmAngle = -1.48;
        p.frontArmStretch = isElastic ? 2.1 : 1.28;
      }
      p.slashArc = {
        startAngle: -2.3,
        endAngle: -0.6,
        radius: 62,
        color: palette.aura,
      };
    } else {
      p.frontArmAngle = -0.8;
    }
    return p;
  }

  if (anim === "bair" || anim === "bthrow") {
    if (inStartup) {
      p.bodyLean = 0.25;
    } else if (inActive) {
      p.bodyLean = -0.38;
      if (isSanji || isElastic) {
        p.backLegAngle = -2.65;
        p.backLegStretch = isElastic ? 2.0 : 1.35;
      } else {
        p.backArmAngle = -2.85;
        p.backArmStretch = 1.25;
      }
      p.slashArc = { startAngle: 2.2, endAngle: 3.7, radius: 58, color: palette.aura };
    }
    return p;
  }

  // Forward / Neutral Attacks, Specials, Unique & Ultimate!
  if (inStartup) {
    // Coil back with clear visual anticipation!
    p.bodyLean = -0.32;
    p.scaleX = 1.08;
    p.scaleY = 0.92;
    if (isSanji) {
      p.frontLegAngle = -0.85;
    } else {
      p.frontArmAngle = -2.35;
      p.backArmAngle = -2.1;
    }
  } else if (inActive) {
    // Explosive extension + smear arc!
    p.bodyLean = 0.36;
    p.scaleX = 1.12;
    p.scaleY = 0.95;
    if (isSanji) {
      p.frontLegAngle = -0.15;
      p.frontLegStretch = 1.42;
      p.slashArc = { startAngle: -0.7, endAngle: 0.65, radius: 56, color: "#fb923c" };
    } else {
      p.frontArmAngle = -0.04;
      p.frontArmStretch = isElastic ? (anim === "nspecial" ? 2.75 : 2.25) : 1.28;
      if (move.multiHitEvery) p.flurryFists = true;
      p.slashArc = {
        startAngle: -0.85,
        endAngle: 0.75,
        radius: anim.includes("heavy") || anim === "ultimate" ? 68 : 52,
        color: palette.aura,
      };
    }
  } else {
    // Follow-through recovery
    p.bodyLean = 0.16;
    if (!isSanji) p.frontArmAngle = 0.32;
  }

  return p;
}

// ============================================================================
// ARTICULATED CEL-SHADED LUFFILLION FIGHTER RENDERER
// ============================================================================

function effectiveAnatomy(def: FighterDef, chopperForm: ChopperFormId): FighterAnatomy {
  if (def.id !== "chopper") return def.anatomy;
  if (chopperForm === "heavy") {
    return { heightScale: 1.18, widthScale: 1.26, headRadius: 12, torsoW: 28, torsoH: 26, legLen: 20, armLen: 24, shoulderW: 34 };
  }
  if (chopperForm === "jumping") {
    return { heightScale: 1.02, widthScale: 0.88, headRadius: 12.5, torsoW: 17, torsoH: 20, legLen: 26, armLen: 18, shoulderW: 20 };
  }
  if (chopperForm === "guard") {
    return { heightScale: 1.05, widthScale: 1.35, headRadius: 11, torsoW: 38, torsoH: 36, legLen: 10, armLen: 10, shoulderW: 36 };
  }
  return def.anatomy;
}

export function drawArticulatedFighter(
  ctx: CanvasRenderingContext2D,
  f: FighterRuntimeState,
  opts: { previewScale?: number; showStatusAuras?: boolean; reducedFlashing?: boolean } = {},
): void {
  const def = getFighterDef(f.fighterId);
  const pal: FighterPalette = def.palettes[f.paletteIndex % def.palettes.length] ?? def.palettes[0];
  const anat = effectiveAnatomy(def, f.chopperForm);
  const pose = solveFighterPose(f.fighterId, f.anim, f.stateTicks, f.moveFrame, def);
  const scale = opts.previewScale ?? 1.0;

  // Brook's Soul Step leaves a spectral translucent body anchor behind!
  if (f.brookSoulAnchor && opts.showStatusAuras !== false) {
    ctx.save();
    ctx.globalAlpha = 0.42;
    ctx.translate(f.brookSoulAnchor.x, f.brookSoulAnchor.y);
    ctx.fillStyle = "#2dd4bf";
    ctx.beginPath();
    ctx.arc(0, -34, 20, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  ctx.save();
  ctx.translate(f.x, f.y);

  // Ground contact shadow
  if (f.grounded) {
    ctx.fillStyle = "rgba(5, 8, 18, 0.42)";
    ctx.beginPath();
    ctx.ellipse(0, 2, 20 * anat.widthScale * scale, 5 * scale, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  // Invulnerability blink shimmer
  if (!opts.reducedFlashing && f.invulnTicks > 0 && Math.floor(f.invulnTicks / 3) % 2 === 0) {
    ctx.globalAlpha = 0.68;
  }

  // Willpower MAX golden-aura flame ring!
  if (f.willpower >= 100 && opts.showStatusAuras !== false) {
    ctx.save();
    const pulse = 0.7 + 0.3 * Math.sin(f.stateTicks * 0.25);
    const grad = ctx.createRadialGradient(0, -32 * scale, 6, 0, -32 * scale, 48 * scale);
    grad.addColorStop(0, `${pal.aura}66`);
    grad.addColorStop(1, "rgba(0,0,0,0)");
    ctx.fillStyle = grad;
    ctx.globalAlpha = pulse;
    ctx.beginPath();
    ctx.arc(0, -32 * scale, 48 * scale, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // Jinbe Ocean Flow orbiting water spheres!
  if (f.fighterId === "jinbe" && f.jinbeFlow > 0 && opts.showStatusAuras !== false) {
    for (let i = 0; i < f.jinbeFlow; i++) {
      const ang = f.stateTicks * 0.08 + (i * Math.PI * 2) / 3;
      const ox = Math.cos(ang) * 34 * scale;
      const oy = -34 * scale + Math.sin(ang) * 14 * scale;
      ctx.fillStyle = "#38bdf8";
      ctx.strokeStyle = "#e0f2fe";
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(ox, oy, 6 * scale, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
  }

  // Flip & squash/stretch transform
  ctx.scale(f.facing * scale * pose.scaleX, scale * pose.scaleY);
  ctx.translate(pose.offsetX, pose.offsetY);

  // Luffy Rubber Body inflated Balloon sphere!
  const balloon = f.rubberBalloonTicks > 0 ? 1.65 : 1.0;

  const hipY = -anat.legLen;
  const torsoTopY = hipY - anat.torsoH;

  // 1. Back Leg & Back Arm
  drawLimb(ctx, -4, hipY, anat.legLen * pose.backLegStretch, 7.5 * anat.widthScale, Math.PI * 0.5 + pose.backLegAngle, pal.secondary, pal.outline, f.fighterId === "sanji" && f.sanjiMomentum > 0);
  drawFighterArm(ctx, f, -anat.shoulderW * 0.35, torsoTopY + 5, anat.armLen * pose.backArmStretch, pose.backArmAngle, pal, false);

  // 2. Flowing Cape / Coat-Tails (Jinbe cloak, Zoro coat, Brook boa, Robin sarong)
  drawBackAccessory(ctx, f, torsoTopY, hipY, anat, pal);

  // 3. Torso (with cel-shaded rim & outfit details)
  ctx.save();
  ctx.translate(0, hipY);
  ctx.rotate(pose.bodyLean);

  if (f.fighterId === "chopper" && f.chopperForm === "guard") {
    // Fluffy round Guard Point dome!
    ctx.fillStyle = pal.skin;
    ctx.strokeStyle = pal.outline;
    ctx.lineWidth = 2.8;
    ctx.beginPath();
    ctx.arc(0, -20, 26, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  } else {
    const tw = anat.torsoW * balloon;
    const th = anat.torsoH * (balloon > 1 ? 1.25 : 1);
    drawRoundedRect(ctx, -tw * 0.5, -th, tw, th, 6, pal.primary, pal.outline, 2.6);
    drawTorsoDetails(ctx, f, tw, th, pal);
  }

  // 4. Character Head, Hair, Hat & Facial Expression!
  ctx.save();
  ctx.translate(2, -anat.torsoH - anat.headRadius * 0.78);
  ctx.rotate(pose.headTilt);
  drawFighterHead(ctx, f, anat.headRadius, pal, pose.expression);
  ctx.restore();

  ctx.restore(); // end torso lean

  // 5. Front Leg
  const fireLeg = f.fighterId === "sanji" && (f.sanjiMomentum >= 2 || f.anim.includes("heavy") || f.anim.includes("special"));
  drawLimb(ctx, 4, hipY, anat.legLen * pose.frontLegStretch, 8 * anat.widthScale, Math.PI * 0.5 + pose.frontLegAngle, pal.secondary, pal.outline, fireLeg);

  // 6. Front Arm + Signature Weapon / Prop!
  drawFighterArm(ctx, f, anat.shoulderW * 0.32, torsoTopY + 5, anat.armLen * pose.frontArmStretch, pose.frontArmAngle, pal, true);

  // 7. Flurry Fists (Luffy Gatling / Robin Limb Barrage)
  if (pose.flurryFists) {
    for (let k = 0; k < 4; k++) {
      const fx = 34 + ((f.stateTicks * 13 + k * 19) % 28);
      const fy = -anat.legLen - 6 - ((k * 13 + f.stateTicks * 7) % 24);
      ctx.fillStyle = f.fighterId === "robin" ? "#f472b6" : pal.skin;
      ctx.strokeStyle = pal.outline;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(fx, fy, 6.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
  }

  // 8. Attack Smear / Slash Arc!
  if (pose.slashArc) {
    ctx.save();
    ctx.translate(8, -anat.legLen - anat.torsoH * 0.5);
    ctx.strokeStyle = pose.slashArc.color;
    ctx.lineWidth = 7;
    ctx.lineCap = "round";
    ctx.globalAlpha = 0.78;
    ctx.beginPath();
    ctx.arc(0, 0, pose.slashArc.radius * 0.72, pose.slashArc.startAngle, pose.slashArc.endAngle);
    ctx.stroke();
    ctx.strokeStyle = "#ffffff";
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(0, 0, pose.slashArc.radius * 0.74, pose.slashArc.startAngle + 0.12, pose.slashArc.endAngle);
    ctx.stroke();
    ctx.restore();
  }

  ctx.restore();

  // 9. Shield Bubble or Fish-Man Bubble Shield Overlay (in unflipped world orientation)
  if (f.shielding) {
    const r = Math.max(12, 36 * (f.shieldHp / 100));
    ctx.save();
    ctx.translate(f.x + f.shieldTiltX * 8, f.y - 32 + f.shieldTiltY * 8);
    ctx.fillStyle = f.shieldHp < 35 ? "rgba(244, 63, 94, 0.36)" : "rgba(56, 189, 248, 0.32)";
    ctx.strokeStyle = f.shieldHp < 35 ? "#fb7185" : "#7dd3fc";
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.arc(0, 0, r * scale, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  } else if (f.bubbleShieldHits > 0) {
    ctx.save();
    ctx.translate(f.x, f.y - 32);
    ctx.strokeStyle = "rgba(103, 232, 249, 0.85)";
    ctx.fillStyle = "rgba(103, 232, 249, 0.14)";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(0, 0, 38 * scale, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }

  // 10. Dizzy Stars during Shield Break Stun!
  if (f.anim === "stun") {
    for (let s = 0; s < 3; s++) {
      const ang = f.stateTicks * 0.12 + (s * Math.PI * 2) / 3;
      const sx = f.x + Math.cos(ang) * 20;
      const sy = f.y - def.hurtboxH - 12 + Math.sin(ang) * 5;
      ctx.fillStyle = "#fde047";
      ctx.beginPath();
      ctx.arc(sx, sy, 4, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
  fill: string,
  stroke: string,
  lw: number,
) {
  ctx.fillStyle = fill;
  ctx.strokeStyle = stroke;
  ctx.lineWidth = lw;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
  ctx.fill();
  ctx.stroke();
}

function drawLimb(
  ctx: CanvasRenderingContext2D,
  ox: number,
  oy: number,
  len: number,
  thickness: number,
  angle: number,
  color: string,
  outline: string,
  flaming = false,
) {
  ctx.save();
  ctx.translate(ox, oy);
  ctx.rotate(angle);
  drawRoundedRect(ctx, -thickness * 0.5, 0, thickness, len, thickness * 0.45, color, outline, 2.2);
  // Boot / shoe tip
  ctx.fillStyle = outline;
  ctx.beginPath();
  ctx.ellipse(2, len, thickness * 0.65, 4, 0, 0, Math.PI * 2);
  ctx.fill();
  if (flaming) {
    ctx.fillStyle = "rgba(251, 146, 60, 0.85)";
    ctx.beginPath();
    ctx.arc(2, len - 2, thickness * 0.85, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function drawFighterArm(
  ctx: CanvasRenderingContext2D,
  f: FighterRuntimeState,
  ox: number,
  oy: number,
  len: number,
  angle: number,
  pal: FighterPalette,
  isFront: boolean,
) {
  ctx.save();
  ctx.translate(ox, oy);
  ctx.rotate(angle);

  if (f.fighterId === "franky") {
    // Giant boxy cybernetic forearm with blue star!
    drawRoundedRect(ctx, 0, -4, 10, 9, 3, pal.skin, pal.outline, 2);
    drawRoundedRect(ctx, 8, -9, len * 0.88, 18, 4, pal.secondary, pal.outline, 2.4);
    ctx.fillStyle = pal.accent;
    ctx.fillRect(13, -3, 7, 6);
  } else {
    const armColor = f.fighterId === "sanji" || f.fighterId === "brook" ? pal.primary : pal.skin;
    drawRoundedRect(ctx, 0, -3.5, len, 7, 3.5, armColor, pal.outline, 2.1);
    // Fist
    ctx.fillStyle = f.fighterId === "brook" ? "#f1eee6" : pal.skin;
    ctx.strokeStyle = pal.outline;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(len, 0, 5, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }

  // Signature Weapons on Front / Back Hands!
  if (f.fighterId === "zoro") {
    if (isFront || f.zoroStance === "three-sword") {
      // Katana blade!
      ctx.fillStyle = "#e2e8f0";
      ctx.strokeStyle = pal.outline;
      ctx.lineWidth = 1.8;
      ctx.fillRect(len + 2, -2, 28, 3.5);
      ctx.strokeRect(len + 2, -2, 28, 3.5);
      ctx.fillStyle = "#facc15";
      ctx.fillRect(len, -5, 3, 10);
    }
  } else if (f.fighterId === "nami" && isFront) {
    // Blue Sorcery Clima-Tact!
    ctx.fillStyle = "#0ea5e9";
    ctx.strokeStyle = pal.outline;
    ctx.lineWidth = 1.8;
    ctx.fillRect(len - 4, -22, 4, 42);
    ctx.strokeRect(len - 4, -22, 4, 42);
    ctx.fillStyle = "#7dd3fc";
    ctx.beginPath();
    ctx.arc(len - 2, -23, 5, 0, Math.PI * 2);
    ctx.fill();
  } else if (f.fighterId === "usopp" && isFront) {
    // Black Kabuto Slingshot!
    ctx.strokeStyle = "#14532d";
    ctx.lineWidth = 3.2;
    ctx.beginPath();
    ctx.moveTo(len, 8);
    ctx.lineTo(len + 6, 0);
    ctx.lineTo(len + 12, -9);
    ctx.moveTo(len + 6, 0);
    ctx.lineTo(len + 12, 9);
    ctx.stroke();
  } else if (f.fighterId === "brook" && isFront) {
    // Soul Solid Cane-Rapier!
    ctx.fillStyle = "#cbd5e1";
    ctx.fillRect(len + 2, -1.5, 30, 2.6);
    ctx.strokeStyle = "#a855f7";
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.arc(len, -3, 4, Math.PI * 0.5, Math.PI * 1.6);
    ctx.stroke();
  }

  ctx.restore();
}

function drawBackAccessory(
  ctx: CanvasRenderingContext2D,
  f: FighterRuntimeState,
  torsoTopY: number,
  hipY: number,
  anat: FighterAnatomy,
  pal: FighterPalette,
) {
  const sway = Math.max(-14, Math.min(14, -f.vx * 1.4));
  if (f.fighterId === "jinbe") {
    // Helmsman dark shoulder cloak
    ctx.fillStyle = "#1e293b";
    ctx.strokeStyle = pal.outline;
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(-anat.torsoW * 0.45, torsoTopY + 3);
    ctx.lineTo(-anat.torsoW * 0.72 + sway, hipY + 14);
    ctx.lineTo(anat.torsoW * 0.25, hipY + 10);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } else if (f.fighterId === "brook") {
    // Feathery rockstar boa
    ctx.strokeStyle = pal.accent;
    ctx.lineWidth = 6;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(-6, torsoTopY + 4);
    ctx.quadraticCurveTo(-18 + sway, torsoTopY + 18, -14 + sway * 1.2, hipY + 12);
    ctx.stroke();
  }
}

function drawTorsoDetails(
  ctx: CanvasRenderingContext2D,
  f: FighterRuntimeState,
  tw: number,
  th: number,
  pal: FighterPalette,
) {
  if (f.fighterId === "luffy") {
    // Yellow sash & X scar
    ctx.fillStyle = pal.accent;
    ctx.fillRect(-tw * 0.5, -5, tw, 5);
    ctx.strokeStyle = "#b91c1c";
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(-3, -th + 7);
    ctx.lineTo(3, -th + 13);
    ctx.moveTo(3, -th + 7);
    ctx.lineTo(-3, -th + 13);
    ctx.stroke();
  } else if (f.fighterId === "zoro") {
    // Haramaki crimson waist sash
    ctx.fillStyle = pal.accent;
    ctx.fillRect(-tw * 0.52, -7, tw * 1.04, 7);
  } else if (f.fighterId === "sanji") {
    // Golden tie & double-breasted buttons
    ctx.fillStyle = pal.accent;
    ctx.fillRect(-1.5, -th + 3, 3, th * 0.55);
  } else if (f.fighterId === "jinbe") {
    // Sun & diamond kimono belt
    ctx.fillStyle = pal.secondary;
    ctx.fillRect(-tw * 0.5, -7, tw, 6);
    ctx.fillStyle = pal.accent;
    ctx.beginPath();
    ctx.arc(0, -th * 0.52, 4.5, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawFighterHead(
  ctx: CanvasRenderingContext2D,
  f: FighterRuntimeState,
  r: number,
  pal: FighterPalette,
  expr: RigPose["expression"],
) {
  // Back hair for Nami / Robin / Usopp / Jinbe
  if (f.fighterId === "nami" || f.fighterId === "robin") {
    ctx.fillStyle = pal.hair;
    ctx.strokeStyle = pal.outline;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(-r * 0.55, r * 0.45, r * 0.7, r * 1.15, 0.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  } else if (f.fighterId === "brook") {
    // Giant Soul King Afro!
    ctx.fillStyle = pal.hair;
    ctx.strokeStyle = pal.outline;
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.arc(-2, -r * 0.55, r * 1.55, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    // Golden Crown!
    ctx.fillStyle = "#facc15";
    ctx.fillRect(-7, -r * 2.05, 14, 6);
  }

  // Head base
  ctx.fillStyle = pal.skin;
  ctx.strokeStyle = pal.outline;
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.arc(0, 0, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Usopp's iconic long nose!
  if (f.fighterId === "usopp") {
    ctx.fillStyle = pal.skin;
    ctx.strokeStyle = pal.outline;
    ctx.lineWidth = 2;
    ctx.fillRect(r - 2, -2, 10, 4.5);
    ctx.strokeRect(r - 2, -2, 10, 4.5);
  }

  // Jinbe's lower tusks & topknot!
  if (f.fighterId === "jinbe") {
    ctx.fillStyle = "#fef3c7";
    ctx.beginPath();
    ctx.moveTo(r * 0.45, r * 0.55);
    ctx.lineTo(r * 0.65, r * 0.1);
    ctx.lineTo(r * 0.8, r * 0.55);
    ctx.fill();
    ctx.fillStyle = pal.hair;
    ctx.beginPath();
    ctx.arc(-4, -r - 3, 5, 0, Math.PI * 2);
    ctx.fill();
  }

  // Zoro's Wado Ichimonji gripped in his mouth in Three-Sword Style!
  if (f.fighterId === "zoro" && f.zoroStance === "three-sword") {
    ctx.fillStyle = "#f8fafc";
    ctx.strokeStyle = pal.outline;
    ctx.lineWidth = 1.5;
    ctx.fillRect(-22, r * 0.3, 28, 3);
    ctx.strokeRect(-22, r * 0.3, 28, 3);
  }

  // Eyes & Expression
  if (f.fighterId === "franky") {
    // Cool triangular cyborg shades + blue pompadour!
    ctx.fillStyle = "#0f172a";
    ctx.fillRect(1, -4, r * 0.85, 5);
    ctx.fillStyle = pal.hair;
    ctx.strokeStyle = pal.outline;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(-r * 0.7, -r * 0.6);
    ctx.lineTo(r * 1.25, -r * 1.45);
    ctx.lineTo(r * 0.75, -r * 0.35);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } else if (f.fighterId === "brook") {
    // Dark skull eye sockets
    ctx.fillStyle = "#0f172a";
    ctx.beginPath();
    ctx.arc(r * 0.35, -2, 3.2, 0, Math.PI * 2);
    ctx.fill();
  } else {
    ctx.fillStyle = pal.outline;
    if (expr === "hurt" || expr === "shock") {
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(r * 0.2, -4);
      ctx.lineTo(r * 0.55, -1);
      ctx.moveTo(r * 0.55, -4);
      ctx.lineTo(r * 0.2, -1);
      ctx.stroke();
    } else {
      ctx.beginPath();
      ctx.arc(r * 0.38, -2, 2.2, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // Signature Headgear / Hair Tops!
  if (f.fighterId === "luffy") {
    // Iconic Straw Hat!
    ctx.fillStyle = "#facc15";
    ctx.strokeStyle = pal.outline;
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.arc(0, -r * 0.35, r * 0.98, Math.PI, 0);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = "#dc2626";
    ctx.fillRect(-r * 0.92, -r * 0.52, r * 1.84, 3.5);
    ctx.fillStyle = "#facc15";
    ctx.fillRect(-r * 1.45, -r * 0.32, r * 2.9, 4);
    ctx.strokeRect(-r * 1.45, -r * 0.32, r * 2.9, 4);
  } else if (f.fighterId === "zoro") {
    ctx.fillStyle = pal.hair;
    ctx.beginPath();
    ctx.arc(-1, -r * 0.35, r * 1.02, Math.PI * 0.95, Math.PI * 2.05);
    ctx.fill();
  } else if (f.fighterId === "sanji") {
    ctx.fillStyle = pal.hair;
    ctx.beginPath();
    ctx.arc(1, -r * 0.3, r * 1.02, Math.PI * 0.9, Math.PI * 2.15);
    ctx.fill();
  } else if (f.fighterId === "chopper") {
    // Branched antlers + Pink/Blue Doctor Cap with white X!
    ctx.strokeStyle = "#78350f";
    ctx.lineWidth = 3.2;
    ctx.beginPath();
    ctx.moveTo(-r * 0.7, -r * 0.6);
    ctx.lineTo(-r * 1.35, -r * 1.4);
    ctx.moveTo(r * 0.7, -r * 0.6);
    ctx.lineTo(r * 1.35, -r * 1.4);
    ctx.stroke();

    ctx.fillStyle = pal.primary;
    ctx.strokeStyle = pal.outline;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(0, -r * 0.45, r * 1.02, Math.PI, 0);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = pal.secondary;
    ctx.fillRect(-r * 1.25, -r * 0.45, r * 2.5, 4);
    // White cross
    ctx.strokeStyle = "#ffffff";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(-3, -r * 1.05);
    ctx.lineTo(3, -r * 0.65);
    ctx.moveTo(3, -r * 1.05);
    ctx.lineTo(-3, -r * 0.65);
    ctx.stroke();
  } else if (f.fighterId === "usopp") {
    // Sniper goggles on brow
    ctx.fillStyle = "#eab308";
    ctx.fillRect(-r * 0.6, -r * 0.75, r * 1.35, 5);
  } else if (f.fighterId === "nami" || f.fighterId === "robin") {
    ctx.fillStyle = pal.hair;
    ctx.beginPath();
    ctx.arc(0, -r * 0.35, r * 1.02, Math.PI, 0);
    ctx.fill();
  }
}
