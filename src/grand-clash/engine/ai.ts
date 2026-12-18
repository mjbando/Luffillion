import {
  INPUT_BITS,
  type AiDifficulty,
  type DummyBehavior,
  type FighterRuntimeState,
  type MatchState,
  type PlayerInputFrame,
} from "../types";

const DIFFICULTY_PROFILE: Record<
  AiDifficulty,
  { decisionInterval: number; aggression: number; defenseSkill: number; comboSkill: number; recoverySkill: number }
> = {
  beginner: { decisionInterval: 24, aggression: 0.28, defenseSkill: 0.1, comboSkill: 0.15, recoverySkill: 0.55 },
  easy: { decisionInterval: 17, aggression: 0.45, defenseSkill: 0.25, comboSkill: 0.32, recoverySkill: 0.72 },
  normal: { decisionInterval: 11, aggression: 0.65, defenseSkill: 0.48, comboSkill: 0.58, recoverySkill: 0.88 },
  hard: { decisionInterval: 7, aggression: 0.82, defenseSkill: 0.72, comboSkill: 0.8, recoverySkill: 0.96 },
  expert: { decisionInterval: 4, aggression: 0.94, defenseSkill: 0.88, comboSkill: 0.95, recoverySkill: 1.0 },
};

function pseudoHash(seed: number): number {
  let x = Math.imul(seed ^ (seed >>> 16), 0x45d9f3b);
  x = Math.imul(x ^ (x >>> 16), 0x45d9f3b);
  return ((x ^ (x >>> 16)) >>> 0) / 4294967296;
}

export function computeTrainingDummyInput(
  state: MatchState,
  bot: FighterRuntimeState,
  behavior: DummyBehavior,
  cpuDiff: AiDifficulty,
): PlayerInputFrame {
  if (behavior === "cpu") {
    return computeAiInput(state, bot, cpuDiff);
  }
  if (isOffStage(state, bot)) {
    return computeRecoveryInput(state, bot);
  }

  switch (behavior) {
    case "stand":
      return { buttons: 0, aimX: 0, aimY: 0 };
    case "crouch":
      return { buttons: INPUT_BITS.DOWN, aimX: 0, aimY: 100 };
    case "shield":
      return { buttons: bot.shieldHp > 20 ? INPUT_BITS.BLOCK : 0, aimX: 0, aimY: 0 };
    case "jump":
      return {
        buttons: state.tick % 48 === 0 ? INPUT_BITS.JUMP : 0,
        aimX: 0,
        aimY: 0,
      };
    case "dodge":
      return {
        buttons: state.tick % 42 === 0 ? INPUT_BITS.DODGE : 0,
        aimX: state.tick % 84 < 42 ? 80 : -80,
        aimY: 0,
      };
    case "mash-attack":
      return {
        buttons: state.tick % 16 === 0 ? INPUT_BITS.LIGHT : 0,
        aimX: 0,
        aimY: 0,
      };
    case "recover-only":
      return { buttons: 0, aimX: 0, aimY: 0 };
  }
}

function isOffStage(state: MatchState, bot: FighterRuntimeState): boolean {
  const mainPlat = state.platforms.find((p) => !p.passthrough && p.active) ?? state.platforms[0];
  if (!mainPlat) return false;
  return bot.x < mainPlat.x - 24 || bot.x > mainPlat.x + mainPlat.w + 24 || bot.y > mainPlat.y + 45;
}

function computeRecoveryInput(state: MatchState, bot: FighterRuntimeState): PlayerInputFrame {
  const mainPlat = state.platforms.find((p) => !p.passthrough && p.active) ?? state.platforms[0];
  const targetX = mainPlat
    ? bot.x < mainPlat.x + mainPlat.w * 0.5
      ? mainPlat.x + 28
      : mainPlat.x + mainPlat.w - 28
    : 0;
  const dir = targetX >= bot.x ? 1 : -1;
  let buttons = dir > 0 ? INPUT_BITS.RIGHT : INPUT_BITS.LEFT;
  let aimY = 0;

  if (bot.ledgeId) {
    if (bot.ledgeTicks > 10) buttons |= INPUT_BITS.JUMP;
    return { buttons, aimX: dir * 100, aimY: 0 };
  }

  if (bot.vy > 1.5 && bot.y > (mainPlat?.y ?? 120) - 10) {
    if (bot.jumpsRemaining > 0 && state.tick % 12 === 0) {
      buttons |= INPUT_BITS.JUMP;
    } else if (!bot.recoveryUsed && bot.y > (mainPlat?.y ?? 120) + 25) {
      buttons |= INPUT_BITS.SPECIAL | INPUT_BITS.UP;
      aimY = -100;
    }
  }
  return { buttons, aimX: dir * 100, aimY };
}

export function computeAiInput(
  state: MatchState,
  bot: FighterRuntimeState,
  difficulty: AiDifficulty = bot.botDifficulty,
): PlayerInputFrame {
  if (state.phase !== "fighting" && state.phase !== "sudden-death") {
    return { buttons: 0, aimX: 0, aimY: 0 };
  }

  const prof = DIFFICULTY_PROFILE[difficulty];

  // 1. Ledge recovery & Off-stage survival
  if (bot.ledgeId || isOffStage(state, bot)) {
    const r = pseudoHash(state.tick * 31 + bot.slot * 97);
    if (r <= prof.recoverySkill) {
      return computeRecoveryInput(state, bot);
    }
  }

  // 2. Escape when grabbed
  if (bot.grabbedBySlot !== null) {
    const mash = state.tick % Math.max(3, 12 - Math.round(prof.defenseSkill * 8)) === 0;
    return { buttons: mash ? INPUT_BITS.LIGHT | INPUT_BITS.JUMP : 0, aimX: 80, aimY: -80 };
  }

  // 3. Directional Influence while in hitstun
  if (bot.hitstunTicks > 0) {
    const towardCenter = bot.x > 0 ? -85 : 85;
    return { buttons: 0, aimX: towardCenter, aimY: -55 };
  }

  // 4. Pick nearest valid opponent
  let target: FighterRuntimeState | null = null;
  let bestDist = Infinity;
  for (const other of state.fighters) {
    if (other.eliminated || other.slot === bot.slot || other.respawnTicks > 0) continue;
    if (state.rules.teamsEnabled && other.team === bot.team) continue;
    const d = Math.hypot(other.x - bot.x, other.y - bot.y);
    if (d < bestDist) {
      bestDist = d;
      target = other;
    }
  }
  if (!target) return { buttons: 0, aimX: 0, aimY: 0 };

  const dx = target.x - bot.x;
  const dy = target.y - bot.y;
  const absX = Math.abs(dx);
  const dirToTarget: 1 | -1 = dx >= 0 ? 1 : -1;

  // Quantize AI decision bucket by difficulty reaction speed
  const bucket = Math.floor((state.tick + bot.slot * 5) / prof.decisionInterval);
  const roll = pseudoHash(bucket * 131 + bot.slot * 17);
  const subRoll = pseudoHash(bucket * 977 + bot.slot * 53);
  const pulseTick = (state.tick + bot.slot * 5) % prof.decisionInterval === 0;

  // 5. Defensive reaction to incoming close attacks or projectiles
  const incomingProjectile = state.projectiles.find(
    (p) =>
      p.ownerSlot !== bot.slot &&
      (!state.rules.teamsEnabled || p.team !== bot.team) &&
      Math.abs(p.x - bot.x) < 120 &&
      Math.abs(p.y - (bot.y - 30)) < 55 &&
      Math.sign(p.vx) === Math.sign(bot.x - p.x),
  );

  if ((incomingProjectile || (target.activeMove && absX < 88 && Math.abs(dy) < 60)) && roll < prof.defenseSkill) {
    if (bot.fighterId === "luffy" && incomingProjectile && bot.uniqueCooldownTicks === 0 && pulseTick) {
      return { buttons: INPUT_BITS.UNIQUE, aimX: dirToTarget * 100, aimY: 0 };
    }
    if (bot.fighterId === "jinbe" && pulseTick && subRoll < 0.45) {
      return { buttons: INPUT_BITS.SPECIAL | INPUT_BITS.DOWN, aimX: 0, aimY: 100 };
    }
    if (subRoll < 0.48 && bot.grounded && bot.shieldHp > 35) {
      return { buttons: INPUT_BITS.BLOCK, aimX: 0, aimY: 0 };
    }
    if (pulseTick) {
      return { buttons: INPUT_BITS.DODGE, aimX: -dirToTarget * 100, aimY: 0 };
    }
  }

  // 6. Ultimate Finisher opportunity!
  if (
    state.rules.ultimatesEnabled &&
    bot.willpower >= 100 &&
    absX < 74 &&
    Math.abs(dy) < 42 &&
    target.invulnTicks === 0 &&
    pulseTick &&
    roll < prof.aggression
  ) {
    return { buttons: INPUT_BITS.ULTIMATE, aimX: dirToTarget * 100, aimY: 0 };
  }

  // 7. Character Archetype Tactics!
  const isZoner = bot.fighterId === "usopp" || bot.fighterId === "nami";
  const isGrappler = bot.fighterId === "robin";

  // Franky Cola recharge when safe at long range
  if (bot.fighterId === "franky" && bot.frankyCola < 45 && absX > 220 && bot.uniqueCooldownTicks === 0 && pulseTick) {
    return { buttons: INPUT_BITS.UNIQUE, aimX: 0, aimY: 0 };
  }

  // Chopper form management & Usopp ammo / Zoro stance / Nami clouds / Robin Bloom
  if (absX > 155 && bot.uniqueCooldownTicks === 0 && pulseTick && subRoll < 0.34) {
    if (
      bot.fighterId === "nami" ||
      bot.fighterId === "robin" ||
      bot.fighterId === "usopp" ||
      (bot.fighterId === "chopper" && state.tick % 240 < 30) ||
      (bot.fighterId === "zoro" && state.tick % 300 < 30)
    ) {
      return { buttons: INPUT_BITS.UNIQUE, aimX: dirToTarget * 100, aimY: 0 };
    }
  }

  // Zoner spacing (keep ~170-260px away & fire projectiles/traps!)
  if (isZoner) {
    if (absX < 95 && bot.grounded && subRoll < 0.55) {
      // Retreat or defensive poke
      if (pulseTick && subRoll < 0.28) {
        return { buttons: INPUT_BITS.LIGHT, aimX: dirToTarget * 100, aimY: 0 };
      }
      const retreatDir = -dirToTarget;
      return { buttons: retreatDir > 0 ? INPUT_BITS.RIGHT : INPUT_BITS.LEFT, aimX: retreatDir * 100, aimY: 0 };
    }
    if (absX >= 115 && absX <= 340 && Math.abs(dy) < 65 && pulseTick && roll < prof.aggression) {
      if (subRoll < 0.6) {
        return { buttons: INPUT_BITS.SPECIAL, aimX: dirToTarget * 20, aimY: 0 };
      }
      return { buttons: INPUT_BITS.SPECIAL, aimX: dirToTarget * 100, aimY: 0 };
    }
  }

  // Grappler Robin mid-range Clutch / Ocho Fleur Grab
  if (isGrappler && absX >= 36 && absX <= 74 && Math.abs(dy) < 35 && bot.grounded && pulseTick && roll < prof.aggression) {
    if (target.shielding || subRoll < 0.45) {
      return { buttons: INPUT_BITS.GRAB, aimX: dirToTarget * 100, aimY: 0 };
    }
    return { buttons: INPUT_BITS.SPECIAL, aimX: dirToTarget * 100, aimY: 0 };
  }

  // 8. Close-Range Combat & Juggling!
  if (absX < 76 && Math.abs(dy) < 75) {
    if (!pulseTick) {
      return { buttons: dirToTarget > 0 ? INPUT_BITS.RIGHT : INPUT_BITS.LEFT, aimX: dirToTarget * 65, aimY: 0 };
    }
    if (roll > prof.aggression) {
      return { buttons: 0, aimX: dirToTarget * 50, aimY: 0 };
    }

    // Opponent above us -> Up Light / Up Heavy / Jump Up-Air!
    if (dy < -36) {
      if (subRoll < 0.45 && bot.grounded) {
        return { buttons: INPUT_BITS.JUMP, aimX: dirToTarget * 60, aimY: -100 };
      }
      const useHeavy = target.damage >= 95 && subRoll > 0.5;
      return {
        buttons: (useHeavy ? INPUT_BITS.HEAVY : INPUT_BITS.LIGHT) | INPUT_BITS.UP,
        aimX: 0,
        aimY: -100,
      };
    }

    // Grab vs shielding foe!
    if (target.shielding && bot.grounded && subRoll < prof.comboSkill) {
      return { buttons: INPUT_BITS.GRAB, aimX: dirToTarget * 100, aimY: 0 };
    }

    // High damage finisher vs combo starter
    if (target.damage >= 95 && subRoll < 0.52) {
      return {
        buttons: INPUT_BITS.HEAVY,
        aimX: subRoll < 0.35 ? dirToTarget * 100 : 0,
        aimY: 0,
      };
    }

    if (subRoll < 0.32) {
      return { buttons: INPUT_BITS.LIGHT | INPUT_BITS.DOWN, aimX: 0, aimY: 100 };
    }
    if (subRoll < 0.68) {
      return { buttons: INPUT_BITS.LIGHT, aimX: dirToTarget * 100, aimY: 0 };
    }
    return { buttons: INPUT_BITS.LIGHT, aimX: 0, aimY: 0 };
  }

  // 9. Approach & Vertical Platform Navigation
  let buttons = dirToTarget > 0 ? INPUT_BITS.RIGHT : INPUT_BITS.LEFT;
  let aimY = 0;

  if (dy < -65 && bot.grounded && pulseTick && subRoll < 0.65) {
    buttons |= INPUT_BITS.JUMP;
  } else if (dy > 65 && bot.grounded && pulseTick) {
    buttons |= INPUT_BITS.DOWN;
    aimY = 100;
  } else if (absX >= 100 && absX <= 170 && pulseTick && subRoll < 0.28 && roll < prof.aggression) {
    // Approach with Side Special or short-hop Fair!
    if (subRoll < 0.14 && bot.seastoneTicks === 0) {
      buttons |= INPUT_BITS.SPECIAL;
    } else if (bot.grounded) {
      buttons |= INPUT_BITS.JUMP;
    }
  }

  return { buttons, aimX: dirToTarget * 100, aimY };
}
