import { FIGHTERS, getFighterDef } from "../data/fighters";
import { getStageDef } from "../data/stages";
import {
  INPUT_BITS,
  ITEM_IDS,
  type ActiveStageHazardOrZone,
  type AiDifficulty,
  type ChopperFormId,
  type DynamicPlatformState,
  type FighterDef,
  type FighterRuntimeState,
  type GrandClashFighterId,
  type GrandClashItemId,
  type GrandClashStageId,
  type HitboxDef,
  type InteractableRuntimeState,
  type MatchRules,
  type MatchState,
  type MoveDef,
  type MoveId,
  type PlayerInputFrame,
  type UsoppAmmoId,
} from "../types";

export interface MatchParticipantInit {
  playerId: string;
  username: string;
  title?: string;
  fighterId: GrandClashFighterId;
  paletteIndex?: number;
  team?: number;
  isBot?: boolean;
  botDifficulty?: AiDifficulty;
}

export function nextRand(state: MatchState): number {
  let t = (state.rngState += 0x6d2b79f5);
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  state.rngState = t >>> 0;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}

export function cloneMatchState(state: MatchState): MatchState {
  return structuredClone(state);
}

export function createMatchState(opts: {
  matchId: string;
  seed?: number;
  stageId: GrandClashStageId;
  rules: MatchRules;
  participants: MatchParticipantInit[];
  skipIntro?: boolean;
}): MatchState {
  const stage = getStageDef(opts.stageId);
  const srcPlatforms = opts.rules.competitiveStage ? stage.competitivePlatforms : stage.casualPlatforms;

  const platforms: DynamicPlatformState[] = srcPlatforms.map((p) => ({
    id: p.id,
    x: p.x,
    y: p.y,
    w: p.w,
    h: p.h,
    passthrough: p.passthrough,
    active: p.iceCycle ? p.iceCycle.phaseOffset < p.iceCycle.activeTicks : true,
    hp: p.destructibleHp ?? 9999,
    maxHp: p.destructibleHp ?? 9999,
    respawnTicks: 0,
  }));

  const interactables: InteractableRuntimeState[] = opts.rules.competitiveStage
    ? []
    : stage.interactables.map((it) => ({
        id: it.id,
        kind: it.kind,
        x: it.x,
        y: it.y,
        ammo: it.kind === "marine-cannon" ? 3 : 99,
        cooldownTicks: 0,
        activatingSlot: null,
        activationTicks: 0,
        pairId: it.pairId,
        direction: it.direction,
      }));

  const fighters: FighterRuntimeState[] = opts.participants.slice(0, 4).map((p, idx) => {
    const spawn = stage.spawns[idx % stage.spawns.length];
    return {
      slot: idx,
      playerId: p.playerId,
      username: p.username,
      title: p.title ?? FIGHTERS[p.fighterId].epithet,
      fighterId: p.fighterId,
      paletteIndex: p.paletteIndex ?? 0,
      team: opts.rules.teamsEnabled ? (p.team ?? (idx % 2) + 1) : 0,
      isBot: Boolean(p.isBot),
      botDifficulty: p.botDifficulty ?? "normal",
      connected: true,

      x: spawn.x,
      y: spawn.y,
      vx: 0,
      vy: 0,
      facing: spawn.facing,
      grounded: true,
      platformId: platforms[0]?.id ?? null,
      jumpsRemaining: 2,
      airDodgeUsed: false,
      recoveryUsed: false,
      fastFalling: false,
      ledgeId: null,
      ledgeTicks: 0,
      vineId: null,
      vineAngle: 0,
      vineAngularVel: 0,

      damage: 0,
      stocks: opts.rules.stocks,
      eliminated: false,
      shieldHp: 100,
      shielding: false,
      shieldTiltX: 0,
      shieldTiltY: 0,
      parryWindowTicks: 0,
      willpower: opts.rules.infiniteWillpower ? 100 : 0,
      ultimateReadyAnnounced: Boolean(opts.rules.infiniteWillpower),

      anim: opts.skipIntro ? "idle" : "intro",
      stateTicks: 0,
      activeMove: null,
      moveFrame: 0,
      moveHitTargets: [],
      hitstopTicks: 0,
      hitstunTicks: 0,
      invulnTicks: 0,
      respawnTicks: 0,
      grabTargetSlot: null,
      grabbedBySlot: null,
      grabEscapeProgress: 0,
      dropThroughTicks: 0,

      prevButtons: 0,
      bufferedAction: null,

      staleQueue: [],
      comboCounter: 0,
      comboTimer: 0,
      lastHitBySlot: null,
      inactivityTicks: 0,

      heldItem: null,
      bubbleShieldHits: 0,
      seastoneTicks: 0,
      colaBoostTicks: 0,
      denDenRevealTicks: 0,
      impactDialStored: 0,

      uniqueCooldownTicks: 0,
      rubberBalloonTicks: 0,
      zoroStance: "three-sword",
      usoppAmmo: "explosive",
      sanjiMomentum: 0,
      sanjiMomentumTicks: 0,
      sanjiLastMoves: [],
      chopperForm: "brain",
      chopperFormTicks: 0,
      frankyCola: 100,
      brookSoulAnchor: null,
      jinbeFlow: 0,
      jinbePassiveTicks: 0,

      stats: {
        kos: 0,
        falls: 0,
        selfDestructs: 0,
        damageDealt: 0,
        damageTaken: 0,
        longestCombo: 0,
        recoveries: 0,
        perfectBlocks: 0,
        ultimatesLanded: 0,
        stageInteractions: 0,
        uniqueUses: 0,
      },
    };
  });

  const seed = (opts.seed ?? 0x9e3779b9) >>> 0;
  const initialEvents: MatchState["events"] = opts.skipIntro
    ? [{ tick: 0, kind: "announcer", x: 0, y: 0, cue: "clash", label: "CLASH!" }]
    : [{ tick: 0, kind: "announcer", x: 0, y: 0, cue: "fighters_arrived", label: "THE FIGHTERS HAVE ARRIVED!" }];

  return {
    matchId: opts.matchId,
    seed,
    rngState: seed || 1,
    tick: 0,
    phase: opts.skipIntro ? "fighting" : "intro",
    phaseTicks: 0,
    remainingTicks: Math.max(30, opts.rules.durationSeconds) * 60,
    suddenDeathShrink: 0,
    stageId: opts.stageId,
    rules: opts.rules,
    fighters,
    platforms,
    interactables,
    projectiles: [],
    zones: [],
    items: [],
    cinematic: null,
    nextEntityId: 1,
    firstKoDone: false,
    recentKoTicks: [],
    thirtySecAnnounced: false,
    winnerSlots: [],
    finishReason: null,
    events: initialEvents,
  };
}

// ============================================================================
// EFFECTIVE FIGHTER STATS (Chopper Forms, Zoro Stance, Sanji Momentum, Cola)
// ============================================================================

export function effectiveFighterParams(f: FighterRuntimeState, def: FighterDef) {
  let weight = def.weight;
  let runSpeed = def.runSpeed;
  let walkSpeed = def.walkSpeed;
  let airSpeed = def.airSpeed;
  let jumpVel = def.jumpVelocity;
  let shortHopVel = def.shortHopVelocity;
  let doubleJumpVel = def.doubleJumpVelocity;
  let damageMult = 1.0;
  let startupDelta = 0;

  if (f.fighterId === "zoro") {
    if (f.zoroStance === "one-sword") {
      runSpeed *= 1.13;
      airSpeed *= 1.1;
      startupDelta = -2;
      damageMult = 0.9;
    } else {
      damageMult = 1.14;
    }
  } else if (f.fighterId === "sanji" && f.sanjiMomentum > 0) {
    const boost = 1 + f.sanjiMomentum * 0.052;
    runSpeed *= boost;
    walkSpeed *= boost;
    airSpeed *= 1 + f.sanjiMomentum * 0.045;
    damageMult *= 1 + f.sanjiMomentum * 0.035;
  } else if (f.fighterId === "chopper") {
    if (f.chopperForm === "heavy") {
      weight = 114;
      runSpeed *= 0.84;
      damageMult = 1.2;
    } else if (f.chopperForm === "jumping") {
      weight = 72;
      runSpeed *= 1.14;
      airSpeed *= 1.22;
      jumpVel *= 1.16;
      shortHopVel *= 1.16;
      doubleJumpVel *= 1.16;
      damageMult = 0.92;
    } else if (f.chopperForm === "guard") {
      weight = 128;
      runSpeed *= 0.72;
      damageMult = 0.88;
    }
  }

  if (f.colaBoostTicks > 0) {
    runSpeed *= 1.15;
    airSpeed *= 1.12;
  }

  return { weight, runSpeed, walkSpeed, airSpeed, jumpVel, shortHopVel, doubleJumpVel, damageMult, startupDelta };
}

function addWillpower(state: MatchState, f: FighterRuntimeState, amount: number) {
  if (!state.rules.ultimatesEnabled) return;
  if (state.rules.infiniteWillpower) {
    f.willpower = 100;
    return;
  }
  const prev = f.willpower;
  f.willpower = Math.max(0, Math.min(100, f.willpower + amount));
  if (prev < 100 && f.willpower >= 100 && !f.ultimateReadyAnnounced) {
    f.ultimateReadyAnnounced = true;
    state.events.push({
      tick: state.tick,
      kind: "announcer",
      x: f.x,
      y: f.y - 40,
      slot: f.slot,
      cue: "ultimate_ready",
      label: "ULTIMATE READY!",
    });
  }
}

function staleMultiplier(f: FighterRuntimeState, moveId: MoveId): number {
  let count = 0;
  for (const prev of f.staleQueue) {
    if (prev === moveId) count++;
  }
  // Up to ~40% reduction if spamming the exact same move repeatedly
  return Math.max(0.58, 1 - count * 0.075);
}

function recordStaleMove(f: FighterRuntimeState, moveId: MoveId) {
  f.staleQueue.push(moveId);
  if (f.staleQueue.length > 8) f.staleQueue.shift();
}

// ============================================================================
// MAIN FIXED-TIMESTEP SIMULATION TICK (60Hz)
// ============================================================================

export function stepMatchTick(state: MatchState, rawInputs: Record<number, PlayerInputFrame | undefined>): void {
  state.events = [];
  state.tick++;
  state.phaseTicks++;

  if (state.phase === "finished") {
    for (const f of state.fighters) {
      f.stateTicks++;
    }
    return;
  }

  // 1. Intro & Countdown Sequencing
  if (state.phase === "intro") {
    for (const f of state.fighters) {
      f.anim = "intro";
      f.stateTicks++;
    }
    if (state.phaseTicks >= 135) {
      state.phase = "countdown";
      state.phaseTicks = 0;
      state.events.push({ tick: state.tick, kind: "announcer", x: 0, y: 0, cue: "three", label: "THREE!" });
      for (const f of state.fighters) {
        f.anim = "idle";
        f.stateTicks = 0;
      }
    }
    return;
  }

  if (state.phase === "countdown") {
    for (const f of state.fighters) f.stateTicks++;
    if (state.phaseTicks === 55) {
      state.events.push({ tick: state.tick, kind: "announcer", x: 0, y: 0, cue: "two", label: "TWO!" });
    } else if (state.phaseTicks === 110) {
      state.events.push({ tick: state.tick, kind: "announcer", x: 0, y: 0, cue: "one", label: "ONE!" });
    } else if (state.phaseTicks >= 165) {
      state.phase = "fighting";
      state.phaseTicks = 0;
      state.events.push({ tick: state.tick, kind: "announcer", x: 0, y: 0, cue: "clash", label: "CLASH!" });
    }
    return;
  }

  // 2. Active Ultimate Cinematic Lockstep
  if (state.phase === "cinematic" && state.cinematic) {
    state.cinematic.tick++;
    if (state.cinematic.tick >= state.cinematic.durationTicks) {
      finishUltimateCinematic(state);
    }
    return;
  }

  // 3. Match Clock & Sudden Death Shrink
  if (state.phase === "fighting" && state.rules.mode !== "training") {
    state.remainingTicks = Math.max(0, state.remainingTicks - 1);
    if (state.remainingTicks === 30 * 60 && !state.thirtySecAnnounced) {
      state.thirtySecAnnounced = true;
      state.events.push({
        tick: state.tick,
        kind: "announcer",
        x: 0,
        y: 0,
        cue: "thirty_seconds",
        label: "30 SECONDS REMAINING!",
      });
    }
    if (state.remainingTicks === 0) {
      resolveTimeoutOrSuddenDeath(state);
      if ((state.phase as string) === "finished") return;
    }
  } else if (state.phase === "sudden-death") {
    state.suddenDeathShrink = Math.min(0.42, state.suddenDeathShrink + 0.00035);
  }

  // 4. Update Stage Platforms, Scheduled Hazards & Interactables
  const platDeltas = stepStageEnvironment(state);

  // 5. Spawn & Step Environmental Items
  if (state.rules.itemsEnabled && !state.rules.competitiveStage) {
    stepEnvironmentalItems(state);
  }

  // 6. Step Each Fighter's Timers, Inputs, Movement & State Machine
  for (const f of state.fighters) {
    if (f.eliminated) continue;
    const input = rawInputs[f.slot] ?? { buttons: 0, aimX: 0, aimY: 0 };
    stepFighter(state, f, input, platDeltas);
    f.prevButtons = input.buttons;
  }

  // 7. Resolve Active Melee Hitboxes (with Clash Detection, Shields, Parries, Counters & Knockback!)
  resolveMeleeCombat(state, rawInputs);

  // 8. Step & Resolve Projectiles
  stepProjectiles(state, rawInputs);

  // 9. Step Active Zones & Traps (Nami Clouds, Usopp Pop Greens, Robin Bloom, Stage Hazards)
  stepZonesAndHazards(state);

  // 10. Check Blast Zones, Stock Losses & Match Victory
  checkBlastZonesAndVictory(state);
}

// ============================================================================
// STAGE ENVIRONMENT, MOVING PLATFORMS & INTERACTABLES
// ============================================================================

function stepStageEnvironment(state: MatchState): Map<string, { dx: number; dy: number }> {
  const stage = getStageDef(state.stageId);
  const srcPlatforms = state.rules.competitiveStage ? stage.competitivePlatforms : stage.casualPlatforms;
  const deltas = new Map<string, { dx: number; dy: number }>();

  for (let i = 0; i < state.platforms.length; i++) {
    const dyn = state.platforms[i];
    const spec = srcPlatforms[i];
    if (!spec) continue;

    const prevX = dyn.x;
    const prevY = dyn.y;

    // Destructible platform rebuild
    if (dyn.respawnTicks > 0) {
      dyn.respawnTicks--;
      if (dyn.respawnTicks === 0) {
        dyn.active = true;
        dyn.hp = dyn.maxHp;
      }
    }

    // Ice emergence cycle (Marineford)
    if (spec.iceCycle) {
      const cyclePos = (state.tick + spec.iceCycle.phaseOffset) % spec.iceCycle.periodTicks;
      dyn.active = cyclePos < spec.iceCycle.activeTicks;
    }

    // Smooth sinusoidal platform motion
    if (spec.motion && dyn.active) {
      const phase = ((state.tick + (spec.motion.phaseOffset ?? 0)) / spec.motion.periodTicks) * Math.PI * 2;
      const s = Math.sin(phase);
      if (spec.motion.axis === "x") {
        dyn.x = spec.x + s * spec.motion.amplitude;
      } else if (spec.motion.axis === "y") {
        dyn.y = spec.y + s * spec.motion.amplitude;
      } else if (spec.motion.axis === "scaleX") {
        const scale = 1 + s * spec.motion.amplitude;
        const nw = Math.max(70, spec.w * scale);
        dyn.x = spec.x + (spec.w - nw) * 0.5;
        dyn.w = nw;
      }
    }

    deltas.set(dyn.id, { dx: dyn.x - prevX, dy: dyn.y - prevY });
  }

  // Interactable cooldowns & Haunted Door teleport warmup
  for (const inter of state.interactables) {
    if (inter.cooldownTicks > 0) inter.cooldownTicks--;
    if (inter.activationTicks > 0) {
      inter.activationTicks--;
      if (inter.activationTicks === 0 && inter.kind === "haunted-door" && inter.activatingSlot !== null && inter.pairId) {
        const targetDoor = state.interactables.find((d) => d.id === inter.pairId);
        const f = state.fighters[inter.activatingSlot];
        if (targetDoor && f && !f.eliminated && Math.hypot(f.x - inter.x, f.y - inter.y) < 95) {
          f.x = targetDoor.x;
          f.y = targetDoor.y;
          f.invulnTicks = Math.max(f.invulnTicks, 16);
          inter.cooldownTicks = 210;
          targetDoor.cooldownTicks = 210;
          f.stats.stageInteractions++;
          state.events.push({ tick: state.tick, kind: "teleport", x: targetDoor.x, y: targetDoor.y - 30, slot: f.slot });
        }
        inter.activatingSlot = null;
      }
    }
  }

  // Scheduled Casual Stage Events
  if (state.rules.hazardsEnabled && !state.rules.competitiveStage) {
    if (state.stageId === "marineford" && state.tick % 480 === 240) {
      const tx = -260 + nextRand(state) * 520;
      state.zones.push({
        id: state.nextEntityId++,
        ownerSlot: null,
        kind: "bombardment-target",
        x: tx,
        y: 120,
        w: 96,
        h: 96,
        vx: 0,
        vy: 0,
        ttl: 95,
        warmupTicks: 75,
      });
    } else if (state.stageId === "onigashima") {
      if (state.tick % 420 === 180) {
        const tx = -280 + nextRand(state) * 560;
        state.zones.push({
          id: state.nextEntityId++,
          ownerSlot: null,
          kind: "falling-debris",
          x: tx,
          y: -420,
          w: 58,
          h: 58,
          vx: 0,
          vy: 0,
          ttl: 130,
          warmupTicks: 55,
        });
      }
      if (state.tick % 520 === 100) {
        const wx = nextRand(state) > 0.5 ? -360 : 360;
        state.zones.push({
          id: state.nextEntityId++,
          ownerSlot: null,
          kind: "wind-current",
          x: wx,
          y: 180,
          w: 95,
          h: 340,
          vx: 0,
          vy: -0.75,
          ttl: 240,
          warmupTicks: 25,
        });
      }
    } else if (state.stageId === "fishman-island" && state.tick % 450 === 90) {
      const dir = nextRand(state) > 0.5 ? 1 : -1;
      state.zones.push({
        id: state.nextEntityId++,
        ownerSlot: null,
        kind: "ocean-current",
        x: 0,
        y: -40,
        w: 680,
        h: 150,
        vx: dir * 0.42,
        vy: 0,
        ttl: 240,
        warmupTicks: 30,
      });
    } else if (state.stageId === "thriller-bark" && state.tick % 440 === 200) {
      const zx = -280 + nextRand(state) * 560;
      state.zones.push({
        id: state.nextEntityId++,
        ownerSlot: null,
        kind: "zombie-hands",
        x: zx,
        y: 120,
        w: 84,
        h: 36,
        vx: 0,
        vy: 0,
        ttl: 135,
        warmupTicks: 55,
      });
    } else if (state.stageId === "zou") {
      if (state.tick % 540 === 260) {
        state.events.push({ tick: state.tick, kind: "tremor", x: 0, y: 120, label: "ZUNESHA FOOTSTEP!" });
      }
      if (state.tick % 600 === 150) {
        state.zones.push({
          id: state.nextEntityId++,
          ownerSlot: null,
          kind: "eruption-rain",
          x: 0,
          y: 110,
          w: 820,
          h: 40,
          vx: nextRand(state) > 0.5 ? 0.36 : -0.36,
          vy: 0,
          ttl: 210,
          warmupTicks: 35,
        });
      }
    }
  }

  return deltas;
}

// ============================================================================
// ENVIRONMENTAL ITEMS
// ============================================================================

function stepEnvironmentalItems(state: MatchState) {
  const interval =
    state.rules.itemSpawnRate === "high" ? 300 : state.rules.itemSpawnRate === "low" ? 660 : 450;
  if (state.tick > 0 && state.tick % interval === 0 && state.items.length < 3) {
    const kind = ITEM_IDS[Math.floor(nextRand(state) * ITEM_IDS.length)];
    const x = -280 + nextRand(state) * 560;
    state.items.push({
      id: state.nextEntityId++,
      kind,
      x,
      y: -280,
      vx: 0,
      vy: 1.5,
      grounded: false,
      thrownBySlot: null,
      ttl: 900,
    });
  }

  for (let i = state.items.length - 1; i >= 0; i--) {
    const it = state.items[i];
    it.ttl--;
    if (it.ttl <= 0 || it.y > 600) {
      state.items.splice(i, 1);
      continue;
    }

    if (!it.grounded) {
      it.vy = Math.min(10, it.vy + 0.38);
      const prevY = it.y;
      it.x += it.vx;
      it.y += it.vy;

      // Platform landing
      for (const p of state.platforms) {
        if (!p.active) continue;
        if (it.vy >= 0 && it.x >= p.x && it.x <= p.x + p.w && prevY <= p.y && it.y >= p.y) {
          it.y = p.y;
          it.vy = 0;
          it.vx *= 0.4;
          it.grounded = true;
          it.thrownBySlot = null;
          break;
        }
      }
    } else {
      it.vx *= 0.8;
      it.x += it.vx;
    }

    // Thrown item collision!
    if (it.thrownBySlot !== null && Math.hypot(it.vx, it.vy) > 2.2) {
      const thrower = state.fighters[it.thrownBySlot];
      for (const target of state.fighters) {
        if (target.eliminated || target.slot === it.thrownBySlot || target.invulnTicks > 0) continue;
        if (state.rules.teamsEnabled && thrower && thrower.team === target.team) continue;
        if (Math.hypot(target.x - it.x, target.y - 30 - it.y) < 34) {
          applyThrownItemEffect(state, it, target, thrower ?? null);
          state.items.splice(i, 1);
          break;
        }
      }
    }
  }
}

function applyThrownItemEffect(
  state: MatchState,
  it: MatchState["items"][number],
  target: FighterRuntimeState,
  thrower: FighterRuntimeState | null,
) {
  if (it.kind === "smoke-dial") {
    state.zones.push({
      id: state.nextEntityId++,
      ownerSlot: thrower?.slot ?? null,
      kind: "smoke-cloud",
      x: target.x,
      y: target.y - 30,
      w: 150,
      h: 120,
      vx: 0,
      vy: 0,
      ttl: 240,
      warmupTicks: 0,
    });
  } else if (it.kind === "seastone-trap") {
    target.seastoneTicks = 210;
    applyHitToFighter(state, thrower, target, {
      offsetX: 0,
      offsetY: 0,
      radius: 24,
      damage: 6,
      baseKnockback: 28,
      knockbackGrowth: 0.45,
      angleDeg: 70,
      hitstop: 6,
      shieldDamage: 10,
      priority: 2,
      element: "water",
    }, it.vx >= 0 ? 1 : -1);
  } else if (it.kind === "treasure-chest") {
    if (thrower) addWillpower(state, thrower, 24);
    applyHitToFighter(state, thrower, target, {
      offsetX: 0,
      offsetY: 0,
      radius: 28,
      damage: 11,
      baseKnockback: 44,
      knockbackGrowth: 0.85,
      angleDeg: 45,
      hitstop: 9,
      shieldDamage: 16,
      priority: 3,
      element: "physical",
    }, it.vx >= 0 ? 1 : -1);
  } else {
    const bonus = it.kind === "impact-dial" ? 16 : 14;
    applyHitToFighter(state, thrower, target, {
      offsetX: 0,
      offsetY: 0,
      radius: 26,
      damage: bonus,
      baseKnockback: 52,
      knockbackGrowth: 1.02,
      angleDeg: 38,
      hitstop: 10,
      shieldDamage: 20,
      priority: 3,
      element: "physical",
    }, it.vx >= 0 ? 1 : -1);
  }
}

// ============================================================================
// FIGHTER STEP: TIMERS, INPUT BUFFER, MOVEMENT, LEDGES, VINES & ACTIONS
// ============================================================================

function stepFighter(
  state: MatchState,
  f: FighterRuntimeState,
  input: PlayerInputFrame,
  platDeltas: Map<string, { dx: number; dy: number }>,
) {
  const def = getFighterDef(f.fighterId);
  const eff = effectiveFighterParams(f, def);

  // Respawn platform countdown
  if (f.respawnTicks > 0) {
    f.respawnTicks--;
    f.vx = 0;
    f.vy = 0;
    f.invulnTicks = 90;
    f.anim = "idle";
    if (input.buttons !== 0 && f.respawnTicks < 100) {
      f.respawnTicks = 0;
    }
    return;
  }

  if (input.buttons === 0) f.inactivityTicks++;
  else f.inactivityTicks = 0;

  if (f.invulnTicks > 0) f.invulnTicks--;
  if (f.dropThroughTicks > 0) f.dropThroughTicks--;
  if (f.seastoneTicks > 0) f.seastoneTicks--;
  if (f.colaBoostTicks > 0) f.colaBoostTicks--;
  if (f.denDenRevealTicks > 0) f.denDenRevealTicks--;
  if (f.uniqueCooldownTicks > 0) f.uniqueCooldownTicks--;
  if (f.rubberBalloonTicks > 0) f.rubberBalloonTicks--;
  if (f.parryWindowTicks > 0) f.parryWindowTicks--;

  if (f.comboTimer > 0) {
    f.comboTimer--;
    if (f.comboTimer === 0) f.comboCounter = 0;
  }

  // Unique timers
  if (f.sanjiMomentumTicks > 0) {
    f.sanjiMomentumTicks--;
    if (f.sanjiMomentumTicks === 0 && f.sanjiMomentum > 0) {
      f.sanjiMomentum--;
      f.sanjiMomentumTicks = f.sanjiMomentum > 0 ? 180 : 0;
    }
  }
  if (f.fighterId === "franky" && f.frankyCola < 100 && state.tick % 18 === 0) {
    f.frankyCola = Math.min(100, f.frankyCola + 1);
  }
  if (f.brookSoulAnchor) {
    f.brookSoulAnchor.ticks--;
    if (f.brookSoulAnchor.ticks <= 0) f.brookSoulAnchor = null;
  }
  if (f.fighterId === "jinbe") {
    f.jinbePassiveTicks++;
    if (f.jinbePassiveTicks > 480 && f.jinbeFlow > 0) {
      f.jinbeFlow--;
      f.jinbePassiveTicks = 240;
    }
  }

  // Passive shield regen when not shielding
  if (!f.shielding && f.anim !== "shield_break" && f.anim !== "stun") {
    f.shieldHp = Math.min(100, f.shieldHp + 0.16);
  }

  // Capture input edges even during hitstop. prevButtons is updated by the caller
  // every tick, so returning before buffering would silently lose a tap.
  // Buffer fresh button presses (8-frame window)
  const pressed = input.buttons & ~f.prevButtons;
  const aimX =
    input.aimX !== 0
      ? input.aimX
      : (input.buttons & INPUT_BITS.RIGHT ? 100 : 0) - (input.buttons & INPUT_BITS.LEFT ? 100 : 0);
  const aimY =
    input.aimY !== 0
      ? input.aimY
      : (input.buttons & INPUT_BITS.DOWN ? 100 : 0) - (input.buttons & INPUT_BITS.UP ? 100 : 0);

  if (pressed & INPUT_BITS.ULTIMATE) f.bufferedAction = { action: "ultimate", aimX, aimY, ttl: 8 };
  else if (pressed & INPUT_BITS.SPECIAL) f.bufferedAction = { action: "special", aimX, aimY, ttl: 8 };
  else if (pressed & INPUT_BITS.UNIQUE) f.bufferedAction = { action: "unique", aimX, aimY, ttl: 8 };
  else if (pressed & INPUT_BITS.HEAVY) f.bufferedAction = { action: "heavy", aimX, aimY, ttl: 8 };
  else if (pressed & INPUT_BITS.LIGHT) f.bufferedAction = { action: "light", aimX, aimY, ttl: 8 };
  else if (pressed & INPUT_BITS.GRAB) f.bufferedAction = { action: "grab", aimX, aimY, ttl: 8 };
  else if (pressed & INPUT_BITS.DODGE) f.bufferedAction = { action: "dodge", aimX, aimY, ttl: 8 };
  else if (pressed & INPUT_BITS.JUMP) f.bufferedAction = { action: "jump", aimX, aimY, ttl: 8 };
  else if (pressed & INPUT_BITS.TAUNT) f.bufferedAction = { action: "taunt", aimX, aimY, ttl: 6 };
  else if (f.bufferedAction && f.hitstopTicks === 0) {
    f.bufferedAction.ttl--;
    if (f.bufferedAction.ttl <= 0) f.bufferedAction = null;
  }

  // Freeze the fighter's action and physics, but retain the input until hitstop ends.
  if (f.hitstopTicks > 0) {
    f.hitstopTicks--;
    return;
  }

  f.stateTicks++;

  // Ride moving platform if grounded on it
  if (f.grounded && f.platformId) {
    const delta = platDeltas.get(f.platformId);
    if (delta) {
      f.x += delta.dx;
      f.y += delta.dy;
    }
  }

  // Grabbed victim state (mash buttons to escape faster at low %, slower at high %!)
  if (f.grabbedBySlot !== null) {
    const holder = state.fighters[f.grabbedBySlot];
    if (!holder || holder.eliminated || holder.grabTargetSlot !== f.slot) {
      f.grabbedBySlot = null;
      f.anim = "idle";
    } else {
      f.x = holder.x + holder.facing * 32;
      f.y = holder.y;
      f.vx = 0;
      f.vy = 0;
      f.anim = "grabbed";
      if (pressed !== 0) f.grabEscapeProgress += 14;
      f.grabEscapeProgress += 1.2;
      const threshold = 55 + f.damage * 0.48;
      if (f.grabEscapeProgress >= threshold) {
        f.grabbedBySlot = null;
        holder.grabTargetSlot = null;
        holder.anim = "idle";
        f.vx = -holder.facing * 5.5;
        f.vy = -4.5;
        f.grounded = false;
        f.invulnTicks = 12;
      }
      return;
    }
  }

  // Grab holder state -> directional throw or pummel/forward throw
  if (f.grabTargetSlot !== null) {
    const victim = state.fighters[f.grabTargetSlot];
    if (!victim || victim.eliminated) {
      f.grabTargetSlot = null;
      f.anim = "idle";
    } else {
      f.vx = 0;
      if (aimY < -45 || (pressed & INPUT_BITS.UP)) {
        executeThrow(state, f, victim, "uthrow");
      } else if (aimY > 45 || (pressed & INPUT_BITS.DOWN)) {
        executeThrow(state, f, victim, "dthrow");
      } else if ((aimX < -35 && f.facing === 1) || (aimX > 35 && f.facing === -1)) {
        executeThrow(state, f, victim, "bthrow");
      } else if (pressed & (INPUT_BITS.LIGHT | INPUT_BITS.HEAVY | INPUT_BITS.GRAB) || f.stateTicks > 48) {
        executeThrow(state, f, victim, "fthrow");
      }
      return;
    }
  }

  // Vine Swing state (Zou)
  if (f.vineId) {
    const vine = state.interactables.find((v) => v.id === f.vineId);
    if (!vine) {
      f.vineId = null;
    } else {
      const ropeLen = 145;
      const drive = (aimX / 100) * 0.0045;
      f.vineAngularVel += -0.0085 * Math.sin(f.vineAngle) + drive;
      f.vineAngularVel *= 0.992;
      f.vineAngle = Math.max(-1.15, Math.min(1.15, f.vineAngle + f.vineAngularVel));
      f.x = vine.x + Math.sin(f.vineAngle) * ropeLen;
      f.y = vine.y + Math.cos(f.vineAngle) * ropeLen;
      f.vx = 0;
      f.vy = 0;
      f.anim = "vine_swing";
      f.jumpsRemaining = 2;
      f.recoveryUsed = false;
      if ((pressed & (INPUT_BITS.JUMP | INPUT_BITS.DODGE | INPUT_BITS.LIGHT)) || f.stateTicks > 180) {
        f.vineId = null;
        f.vx = f.vineAngularVel * ropeLen * 1.45 + (aimX / 100) * 5.2;
        f.vy = -12.6;
        f.grounded = false;
        f.anim = "jump_rise";
        f.stateTicks = 0;
      }
      return;
    }
  }

  // Ledge Hang state
  if (f.ledgeId) {
    f.vx = 0;
    f.vy = 0;
    f.ledgeTicks++;
    f.anim = "ledge_hang";
    const towardStage = (f.facing === 1 && aimX > 35) || (f.facing === -1 && aimX < -35);
    const awayFromStage = (f.facing === 1 && aimX < -35) || (f.facing === -1 && aimX > 35);

    if (pressed & INPUT_BITS.JUMP) {
      f.ledgeId = null;
      f.vy = eff.jumpVel * 1.04;
      f.vx = f.facing * 3.2;
      f.invulnTicks = 14;
      f.anim = "jump_rise";
      f.stateTicks = 0;
      return;
    }
    if (towardStage || (pressed & (INPUT_BITS.LIGHT | INPUT_BITS.HEAVY))) {
      f.ledgeId = null;
      f.x += f.facing * 36;
      f.y -= 4;
      f.grounded = true;
      f.invulnTicks = 16;
      f.anim = "ledge_climb";
      f.stateTicks = 0;
      return;
    }
    if (pressed & (INPUT_BITS.DODGE | INPUT_BITS.BLOCK)) {
      f.ledgeId = null;
      f.x += f.facing * 68;
      f.y -= 4;
      f.grounded = true;
      f.invulnTicks = 18;
      f.anim = "dodge_ground";
      f.stateTicks = 0;
      return;
    }
    if (awayFromStage || aimY > 55 || f.ledgeTicks > 180) {
      f.ledgeId = null;
      f.vy = 1.5;
      f.vx = -f.facing * 2.2;
      f.grounded = false;
      f.anim = "jump_fall";
      f.stateTicks = 0;
      return;
    }
    return;
  }

  // Hitstun / Tumble state
  if (f.hitstunTicks > 0) {
    f.hitstunTicks--;
    // Directional Influence (subtle aerial drift while launched)
    f.vx += (aimX / 100) * 0.14;
    applyAirAndPlatformPhysics(state, f, def, eff, aimX, aimY, true);
    if (f.hitstunTicks === 0) {
      f.anim = f.grounded ? "idle" : "jump_fall";
      f.stateTicks = 0;
    }
    return;
  }

  // Shield Break / Dizzy Stun state
  if (f.anim === "shield_break" || f.anim === "stun") {
    applyAirAndPlatformPhysics(state, f, def, eff, 0, 0, false);
    if (f.anim === "shield_break" && f.grounded && f.stateTicks > 24) {
      f.anim = "stun";
      f.stateTicks = 0;
    } else if (f.anim === "stun") {
      if (pressed !== 0) f.stateTicks += 4;
      if (f.stateTicks >= 165) {
        f.shieldHp = 65;
        f.anim = "idle";
        f.stateTicks = 0;
      }
    }
    return;
  }

  // Dodge states
  if (f.anim === "dodge_ground" || f.anim === "dodge_air") {
    const dur = f.anim === "dodge_ground" ? 22 : 27;
    if (f.anim === "dodge_ground") {
      f.vx *= 0.88;
      applyAirAndPlatformPhysics(state, f, def, eff, 0, 0, false);
    } else {
      f.vx *= 0.92;
      f.vy *= 0.92;
      applyAirAndPlatformPhysics(state, f, def, eff, 0, 0, false);
      if (f.grounded) {
        f.anim = "land";
        f.stateTicks = 0;
        return;
      }
    }
    if (f.stateTicks >= dur) {
      f.anim = f.grounded ? "idle" : "jump_fall";
      f.stateTicks = 0;
    }
    return;
  }

  // Landing lag / Ledge climb
  if (f.anim === "land" || f.anim === "hard_land" || f.anim === "ledge_climb") {
    f.vx *= def.traction;
    applyAirAndPlatformPhysics(state, f, def, eff, 0, 0, false);
    const limit = f.anim === "hard_land" ? 11 : f.anim === "ledge_climb" ? 12 : 6;
    if (f.stateTicks >= limit) {
      f.anim = "idle";
      f.stateTicks = 0;
    }
    return;
  }

  // 3-Frame Jump Squat -> Short Hop vs Full Hop!
  if (f.anim === "jumpsquat") {
    f.vx *= 0.9;
    if (f.stateTicks >= 3) {
      const heldJump = Boolean(input.buttons & INPUT_BITS.JUMP);
      f.vy = heldJump ? eff.jumpVel : eff.shortHopVel;
      if (Math.abs(aimX) > 25) f.vx = Math.max(-eff.runSpeed, Math.min(eff.runSpeed, f.vx + (aimX / 100) * 2.4));
      f.grounded = false;
      f.platformId = null;
      f.jumpsRemaining = Math.max(0, f.jumpsRemaining - 1);
      f.anim = "jump_rise";
      f.stateTicks = 0;
      state.events.push({ tick: state.tick, kind: "jump", x: f.x, y: f.y, slot: f.slot });
      // Allow immediate buffered aerial on frame 1 of jump!
      if (f.bufferedAction && (f.bufferedAction.action === "light" || f.bufferedAction.action === "heavy" || f.bufferedAction.action === "special")) {
        tryConsumeActionBuffer(state, f, def, eff, input);
      }
    }
    return;
  }

  // Active Move Execution (Startup -> Active -> Recovery + Cancel Windows!)
  if (f.activeMove) {
    const move = def.moves[f.activeMove];
    const effectiveStartup = Math.max(2, move.startup + eff.startupDelta);
    const totalFrames = effectiveStartup + move.active + move.recovery;
    f.moveFrame++;

    // Apply impulse frame
    if (move.impulseFrame !== undefined && f.moveFrame === Math.max(1, move.impulseFrame + eff.startupDelta)) {
      const ivx = (move.impulseVx ?? 0) * f.facing;
      const ivy = move.impulseVy ?? 0;
      if (move.setVelocity) {
        f.vx = ivx;
        f.vy = ivy;
      } else {
        f.vx += ivx;
        f.vy += ivy;
      }
      if (ivy < 0) {
        f.grounded = false;
        f.platformId = null;
      }
    }

    // Invulnerability window
    if (move.invulnStart !== undefined && move.invulnEnd !== undefined) {
      if (f.moveFrame >= move.invulnStart && f.moveFrame <= move.invulnEnd) {
        f.invulnTicks = Math.max(f.invulnTicks, 2);
      }
    }

    // Spawn projectile on exact frame
    if (move.projectile && f.moveFrame === Math.max(1, move.projectile.spawnFrame + eff.startupDelta)) {
      spawnMoveProjectile(state, f, move, eff.damageMult);
    }

    // Unique move side-effects on active frame 1
    if (f.activeMove === "unique" && f.moveFrame === effectiveStartup) {
      triggerUniqueAbilityEffect(state, f);
    }

    // Multi-hit reset so multi-hit moves (Gatling, Spectre, Limb Barrage, Twister, Polka) connect cleanly!
    if (
      move.multiHitEvery &&
      f.moveFrame > effectiveStartup &&
      f.moveFrame < effectiveStartup + move.active &&
      (f.moveFrame - effectiveStartup) % move.multiHitEvery === 0
    ) {
      f.moveHitTargets = [];
    }

    // Cancel-on-hit window (enables fluid combos & Sanji Momentum routes!)
    const canCancel =
      f.moveHitTargets.length > 0 &&
      ((move.cancelOnHitFrame && f.moveFrame >= move.cancelOnHitFrame) ||
        (f.fighterId === "sanji" && f.sanjiMomentum >= 3 && f.moveFrame >= effectiveStartup + move.active + 2));
    if (canCancel && f.bufferedAction) {
      f.activeMove = null;
      f.moveFrame = 0;
      if (tryConsumeActionBuffer(state, f, def, eff, input)) return;
    }

    // Physics during move
    const isAerial =
      f.activeMove === "nair" ||
      f.activeMove === "fair" ||
      f.activeMove === "bair" ||
      f.activeMove === "uair" ||
      f.activeMove === "dair";
    const wasGrounded = f.grounded;
    if (f.grounded) {
      f.vx *= 0.82;
    }
    applyAirAndPlatformPhysics(state, f, def, eff, aimX * 0.65, aimY, false);

    // Landing during an aerial cancels into crisp landingLag!
    if (isAerial && !wasGrounded && f.grounded) {
      f.activeMove = null;
      f.moveFrame = 0;
      f.anim = (move.landingLag ?? 8) >= 11 ? "hard_land" : "land";
      f.stateTicks = 0;
      state.events.push({ tick: state.tick, kind: "land", x: f.x, y: f.y, slot: f.slot });
      return;
    }

    // End of move!
    if (f.moveFrame >= totalFrames) {
      const finishedMove = f.activeMove;
      f.activeMove = null;
      f.moveFrame = 0;
      // Whiffed ultimate activation spends 35% Willpower (fair risk/reward!)
      if (finishedMove === "ultimate" && f.moveHitTargets.length === 0 && !state.rules.infiniteWillpower) {
        f.willpower = Math.max(0, f.willpower - 35);
        f.ultimateReadyAnnounced = false;
      }
      f.anim = f.grounded ? "idle" : "jump_fall";
      f.stateTicks = 0;
    }
    return;
  }

  // Taunt (cancellable after 20 frames)
  if (f.anim === "taunt") {
    f.vx *= def.traction;
    if (f.stateTicks >= 38 || (f.stateTicks >= 18 && f.bufferedAction)) {
      f.anim = "idle";
      f.stateTicks = 0;
    } else {
      return;
    }
  }

  // Stage Interactable / Item Pickup check (`PICKUP` button OR tapping `GRAB` while standing on item/cannon/door!)
  if ((pressed & INPUT_BITS.PICKUP) || ((pressed & INPUT_BITS.GRAB) && canActivateInteractableOrItem(state, f))) {
    if (tryInteractOrPickupItem(state, f, aimX, aimY)) return;
  }

  // Shielding (`BLOCK` held on ground)
  if (f.grounded && (input.buttons & INPUT_BITS.BLOCK) && f.shieldHp > 4) {
    if (!f.shielding) {
      f.shielding = true;
      f.parryWindowTicks = 5; // 5-frame Perfect Guard window on shield raise!
    }
    f.anim = "shield";
    f.vx *= 0.75;
    f.shieldTiltX = aimX / 100;
    f.shieldTiltY = aimY / 100;
    f.shieldHp -= 0.22;
    if (f.shieldHp <= 0) {
      triggerShieldBreak(state, f);
      return;
    }
    // Out-of-shield options: Jump, Dodge/Roll, Grab, or Up-Special!
    if (pressed & INPUT_BITS.DODGE) {
      f.shielding = false;
      startDodge(state, f, aimX, aimY);
      return;
    }
    if (pressed & INPUT_BITS.JUMP) {
      f.shielding = false;
      f.anim = "jumpsquat";
      f.stateTicks = 0;
      return;
    }
    if (pressed & INPUT_BITS.GRAB) {
      f.shielding = false;
      startMove(state, f, "grab");
      return;
    }
    if ((pressed & INPUT_BITS.SPECIAL) && aimY < -40 && f.seastoneTicks === 0) {
      f.shielding = false;
      startMove(state, f, "uspecial");
      return;
    }
    applyAirAndPlatformPhysics(state, f, def, eff, 0, 0, false);
    return;
  } else if (f.shielding) {
    f.shielding = false;
    f.parryWindowTicks = 4; // Smash Ultimate-style parry on shield release too!
  }

  // Consume buffered combat/jump/dodge action!
  if (tryConsumeActionBuffer(state, f, def, eff, input)) {
    return;
  }

  // Neutral Ground & Air Movement
  if (f.grounded) {
    // Platform drop-through (`DOWN` on passthrough platform)
    if (aimY > 65 && f.platformId) {
      const p = state.platforms.find((pl) => pl.id === f.platformId);
      if (p?.passthrough && (pressed & INPUT_BITS.DOWN)) {
        f.dropThroughTicks = 12;
        f.grounded = false;
        f.platformId = null;
        f.y += 4;
        f.vy = 2.2;
        f.anim = "jump_fall";
        f.stateTicks = 0;
        return;
      }
    }

    if (aimY > 60 && Math.abs(aimX) < 35) {
      f.vx *= def.traction;
      f.anim = "crouch";
    } else if (Math.abs(aimX) > 18) {
      const dir: 1 | -1 = aimX > 0 ? 1 : -1;
      const isRunInput = Math.abs(aimX) > 62;
      if (f.facing !== dir && Math.abs(f.vx) > eff.walkSpeed * 1.1) {
        f.facing = dir;
        f.anim = "dash_stop";
        f.stateTicks = 0;
        f.vx *= 0.45;
      } else {
        f.facing = dir;
        if (isRunInput && (f.anim === "idle" || f.anim === "crouch" || f.anim === "walk")) {
          f.anim = "dash_start";
          f.stateTicks = 0;
          f.vx = dir * Math.min(def.dashSpeed, eff.runSpeed * 1.16);
          state.events.push({ tick: state.tick, kind: "dodge", x: f.x, y: f.y, slot: f.slot });
        } else {
          const target = dir * (isRunInput ? eff.runSpeed : eff.walkSpeed);
          f.vx += (target - f.vx) * 0.34;
          if (f.anim !== "dash_start" || f.stateTicks >= def.dashFrames) {
            f.anim = isRunInput ? "run" : "walk";
          }
        }
      }
    } else {
      f.vx *= def.traction;
      if (Math.abs(f.vx) < 0.25) f.vx = 0;
      f.anim = Math.abs(f.vx) > 2.2 ? "dash_stop" : "idle";
    }
  } else {
    f.anim = f.vy < 0 ? (f.jumpsRemaining === 0 ? "double_jump" : "jump_rise") : "jump_fall";
  }

  applyAirAndPlatformPhysics(state, f, def, eff, aimX, aimY, false);
}

// ============================================================================
// ACTION RESOLUTION & BUFFER CONSUMPTION
// ============================================================================

function tryConsumeActionBuffer(
  state: MatchState,
  f: FighterRuntimeState,
  def: FighterDef,
  eff: ReturnType<typeof effectiveFighterParams>,
  input: PlayerInputFrame,
): boolean {
  const buf = f.bufferedAction;
  if (!buf) return false;

  const { action, aimX, aimY } = buf;
  f.bufferedAction = null;

  if (action === "jump") {
    if (f.grounded) {
      f.anim = "jumpsquat";
      f.stateTicks = 0;
      return true;
    }
    // Wall jump check!
    if (def.canWallJump && f.anim === "wall_slide") {
      f.vy = eff.jumpVel * 0.96;
      f.vx = -f.facing * eff.airSpeed * 1.15;
      f.facing = (f.facing * -1) as 1 | -1;
      f.anim = "jump_rise";
      f.stateTicks = 0;
      state.events.push({ tick: state.tick, kind: "jump", x: f.x, y: f.y - 20, slot: f.slot });
      return true;
    }
    if (f.jumpsRemaining > 0) {
      f.jumpsRemaining--;
      f.fastFalling = false;
      f.vy = eff.doubleJumpVel;
      if (Math.abs(aimX) > 20) {
        f.vx = (aimX > 0 ? 1 : -1) * eff.airSpeed * 0.92;
        f.facing = aimX > 0 ? 1 : -1;
      }
      f.anim = "double_jump";
      f.stateTicks = 0;
      state.events.push({ tick: state.tick, kind: "double-jump", x: f.x, y: f.y, slot: f.slot });
      return true;
    }
    return false;
  }

  if (action === "dodge") {
    if (!f.grounded && f.airDodgeUsed) return false;
    startDodge(state, f, aimX, aimY);
    return true;
  }

  if (action === "ultimate") {
    if (state.rules.ultimatesEnabled && f.willpower >= 100 && f.seastoneTicks === 0) {
      if (Math.abs(aimX) > 25) f.facing = aimX > 0 ? 1 : -1;
      startMove(state, f, "ultimate");
      return true;
    }
    return false;
  }

  if (action === "unique") {
    if (f.seastoneTicks > 0 || f.uniqueCooldownTicks > 0) return false;
    if (Math.abs(aimX) > 25) f.facing = aimX > 0 ? 1 : -1;
    startMove(state, f, "unique");
    return true;
  }

  if (action === "special") {
    if (f.seastoneTicks > 0) return false;
    let moveId: MoveId = "nspecial";
    if (aimY < -42) {
      if (!f.grounded && f.recoveryUsed) return false;
      if (!f.grounded) {
        f.recoveryUsed = true;
        if (Math.abs(f.x) > 360 || f.y > 140) f.stats.recoveries++;
      }
      if (Math.abs(aimX) > 25) f.facing = aimX > 0 ? 1 : -1;
      moveId = "uspecial";
    } else if (aimY > 48) {
      moveId = "dspecial";
    } else if (Math.abs(aimX) > 40) {
      f.facing = aimX > 0 ? 1 : -1;
      moveId = "sspecial";
    }
    startMove(state, f, moveId);
    return true;
  }

  if (action === "grab") {
    if (f.heldItem) {
      activateOrThrowHeldItem(state, f, aimX, aimY);
      return true;
    }
    if (f.grounded) {
      if (Math.abs(aimX) > 30) f.facing = aimX > 0 ? 1 : -1;
      startMove(state, f, "grab");
      return true;
    }
    // Air grab acts as zair/nair
    startMove(state, f, "nair");
    return true;
  }

  if (action === "light" || action === "heavy") {
    // If holding a throwable item on Heavy, throw it!
    if (action === "heavy" && f.heldItem) {
      activateOrThrowHeldItem(state, f, aimX, aimY);
      return true;
    }

    if (!f.grounded) {
      let aerial: MoveId = "nair";
      if (aimY < -45) aerial = "uair";
      else if (aimY > 45) aerial = "dair";
      else if (Math.abs(aimX) > 32) {
        const sameDir = (aimX > 0 && f.facing === 1) || (aimX < 0 && f.facing === -1);
        aerial = sameDir ? "fair" : "bair";
      }
      startMove(state, f, aerial);
      return true;
    }

    // Grounded attacks
    if (action === "light" && (f.anim === "run" || f.anim === "dash_start") && Math.abs(aimY) < 40) {
      startMove(state, f, "dashAttack");
      return true;
    }

    if (aimY < -45) {
      startMove(state, f, action === "heavy" ? "uheavy" : "ulight");
    } else if (aimY > 45 || (input.buttons & INPUT_BITS.DOWN)) {
      startMove(state, f, action === "heavy" ? "dheavy" : "dlight");
    } else if (Math.abs(aimX) > 35) {
      f.facing = aimX > 0 ? 1 : -1;
      startMove(state, f, action === "heavy" ? "sheavy" : "slight");
    } else {
      startMove(state, f, action === "heavy" ? "nheavy" : "nlight");
    }
    return true;
  }

  if (action === "taunt" && f.grounded) {
    f.anim = "taunt";
    f.stateTicks = 0;
    return true;
  }

  return false;
}

function startMove(state: MatchState, f: FighterRuntimeState, moveId: MoveId) {
  f.activeMove = moveId;
  f.moveFrame = 0;
  f.moveHitTargets = [];
  f.anim = moveId;
  f.stateTicks = 0;
  f.shielding = false;

  // Franky Cola consumption on specials
  if (
    f.fighterId === "franky" &&
    (moveId === "nspecial" || moveId === "sspecial" || moveId === "dspecial" || moveId === "uspecial")
  ) {
    f.frankyCola = Math.max(0, f.frankyCola - 18);
  }
}

function startDodge(state: MatchState, f: FighterRuntimeState, aimX: number, aimY: number) {
  if (f.grounded) {
    f.anim = "dodge_ground";
    f.stateTicks = 0;
    f.invulnTicks = 13;
    if (Math.abs(aimX) > 25) {
      const dir = aimX > 0 ? 1 : -1;
      f.vx = dir * 8.6;
      f.facing = (dir * -1) as 1 | -1;
    } else {
      f.vx = 0;
    }
  } else {
    f.anim = "dodge_air";
    f.stateTicks = 0;
    f.airDodgeUsed = true;
    f.invulnTicks = 15;
    const mag = Math.hypot(aimX, aimY);
    if (mag > 25) {
      f.vx = (aimX / mag) * 8.8;
      f.vy = (aimY / mag) * 8.8;
    } else {
      f.vx *= 0.3;
      f.vy *= 0.3;
    }
  }
  addWillpower(state, f, 2.5);
  state.events.push({ tick: state.tick, kind: "dodge", x: f.x, y: f.y - 24, slot: f.slot });
}

// ============================================================================
// CONTINUOUS PHYSICS, COLLISIONS, WALLS & LEDGE GRAB
// ============================================================================

function applyAirAndPlatformPhysics(
  state: MatchState,
  f: FighterRuntimeState,
  def: FighterDef,
  eff: ReturnType<typeof effectiveFighterParams>,
  aimX: number,
  aimY: number,
  inHitstun: boolean,
) {
  const prevX = f.x;
  const prevY = f.y;

  if (!f.grounded) {
    if (!inHitstun && Math.abs(aimX) > 15) {
      const targetVx = (aimX / 100) * eff.airSpeed;
      f.vx += Math.max(-def.airAccel, Math.min(def.airAccel, targetVx - f.vx));
    } else if (inHitstun) {
      f.vx *= 0.985;
    } else {
      f.vx *= 0.97;
    }

    // Fast-fall after apex
    if (!inHitstun && f.vy >= -0.5 && aimY > 68 && !f.fastFalling) {
      f.fastFalling = true;
      f.vy = Math.max(f.vy, def.fastFallSpeed);
    }

    const termVel = f.fastFalling ? def.fastFallSpeed : def.maxFallSpeed;
    if (inHitstun && f.vy < termVel) {
      f.vy += def.gravity * 0.85;
    } else {
      f.vy = Math.min(termVel, f.vy + def.gravity);
    }
  }

  f.x += f.vx;
  f.y += f.vy;

  // Check if still supported when grounded
  if (f.grounded) {
    let supported = false;
    for (const p of state.platforms) {
      if (!p.active) continue;
      if (p.passthrough && f.dropThroughTicks > 0) continue;
      if (f.x >= p.x - 10 && f.x <= p.x + p.w + 10 && Math.abs(f.y - p.y) <= 8) {
        f.y = p.y;
        f.platformId = p.id;
        supported = true;
        break;
      }
    }
    if (!supported) {
      f.grounded = false;
      f.platformId = null;
    }
  }

  // Airborne collision with platforms, walls, ceilings & ledges!
  if (!f.grounded) {
    for (const p of state.platforms) {
      if (!p.active) continue;

      // Top surface landing
      if (f.vy >= 0 && !(p.passthrough && f.dropThroughTicks > 0)) {
        if (f.x >= p.x - 8 && f.x <= p.x + p.w + 8 && prevY <= p.y + 6 && f.y >= p.y) {
          // Meteor / hitstun bounce vs normal land
          if (inHitstun && f.vy > 9.5) {
            f.y = p.y;
            f.vy = -f.vy * 0.62;
            state.events.push({ tick: state.tick, kind: "land", x: f.x, y: f.y, power: 2, slot: f.slot });
          } else {
            const hard = f.vy > def.maxFallSpeed * 1.15;
            f.y = p.y;
            f.vy = 0;
            f.grounded = true;
            f.platformId = p.id;
            f.jumpsRemaining = 2;
            f.airDodgeUsed = false;
            f.recoveryUsed = false;
            f.fastFalling = false;
            if (!inHitstun && !f.activeMove) {
              f.anim = hard ? "hard_land" : "land";
              f.stateTicks = 0;
            }
            state.events.push({ tick: state.tick, kind: "land", x: f.x, y: f.y, slot: f.slot });
          }
          break;
        }
      }

      // Solid block side walls, underside & Ledge Snap!
      if (!p.passthrough) {
        // Ledge Snap when falling or recovering near top corners!
        if (!inHitstun && f.vy > -4.5 && aimY < 50) {
          const nearLeftLip = Math.abs(f.x - p.x) < 28 && Math.abs(f.y - 26 - p.y) < 30 && prevX <= p.x + 6;
          const nearRightLip = Math.abs(f.x - (p.x + p.w)) < 28 && Math.abs(f.y - 26 - p.y) < 30 && prevX >= p.x + p.w - 6;
          if (nearLeftLip || nearRightLip) {
            f.ledgeId = `${p.id}:${nearLeftLip ? "L" : "R"}`;
            f.ledgeTicks = 0;
            f.x = nearLeftLip ? p.x - 12 : p.x + p.w + 12;
            f.y = p.y + 28;
            f.facing = nearLeftLip ? 1 : -1;
            f.vx = 0;
            f.vy = 0;
            f.jumpsRemaining = 2;
            f.airDodgeUsed = false;
            f.recoveryUsed = false;
            f.activeMove = null;
            f.invulnTicks = Math.max(f.invulnTicks, 25);
            f.anim = "ledge_hang";
            f.stateTicks = 0;
            f.stats.recoveries++;
            addWillpower(state, f, 5);
            state.events.push({ tick: state.tick, kind: "ledge-grab", x: f.x, y: p.y, slot: f.slot });
            return;
          }
        }

        // Solid wall collision
        const halfW = def.hurtboxW * 0.45;
        if (f.y > p.y + 8 && f.y - def.hurtboxH < p.y + p.h) {
          if (prevX + halfW <= p.x + 4 && f.x + halfW > p.x) {
            f.x = p.x - halfW;
            if (inHitstun && Math.abs(f.vx) > 6) {
              f.vx = -f.vx * 0.65;
            } else {
              f.vx = 0;
              if (def.canWallJump && f.vy > 0 && aimX > 25 && !f.activeMove) {
                f.vy = Math.min(f.vy, 2.4);
                f.facing = 1;
                f.anim = "wall_slide";
              }
            }
          } else if (prevX - halfW >= p.x + p.w - 4 && f.x - halfW < p.x + p.w) {
            f.x = p.x + p.w + halfW;
            if (inHitstun && Math.abs(f.vx) > 6) {
              f.vx = -f.vx * 0.65;
            } else {
              f.vx = 0;
              if (def.canWallJump && f.vy > 0 && aimX < -25 && !f.activeMove) {
                f.vy = Math.min(f.vy, 2.4);
                f.facing = -1;
                f.anim = "wall_slide";
              }
            }
          }
        }

        // Underside ceiling bonk
        if (f.vy < 0 && f.x > p.x && f.x < p.x + p.w && prevY - def.hurtboxH >= p.y + p.h - 4 && f.y - def.hurtboxH < p.y + p.h) {
          f.y = p.y + p.h + def.hurtboxH;
          f.vy = inHitstun ? -f.vy * 0.5 : 0;
        }
      }
    }

    // Automatic Vine Catch if airborne near a Zou vine and pressing UP/JUMP!
    if (!inHitstun && (aimY < -35 || f.activeMove === "uspecial")) {
      for (const inter of state.interactables) {
        if (inter.kind !== "vine-anchor") continue;
        const dx = f.x - inter.x;
        const dy = f.y - (inter.y + 130);
        if (Math.hypot(dx, dy) < 52) {
          f.vineId = inter.id;
          f.vineAngle = Math.max(-0.9, Math.min(0.9, Math.atan2(f.x - inter.x, Math.max(40, f.y - inter.y))));
          f.vineAngularVel = f.vx * 0.008;
          f.activeMove = null;
          f.anim = "vine_swing";
          f.stateTicks = 0;
          f.stats.stageInteractions++;
          break;
        }
      }
    }
  }
}

// ============================================================================
// UNIQUE ABILITIES, ITEMS & INTERACTABLES
// ============================================================================

function triggerUniqueAbilityEffect(state: MatchState, f: FighterRuntimeState) {
  f.stats.uniqueUses++;
  switch (f.fighterId) {
    case "luffy":
      f.rubberBalloonTicks = 32;
      f.uniqueCooldownTicks = 120;
      break;
    case "zoro":
      f.zoroStance = f.zoroStance === "three-sword" ? "one-sword" : "three-sword";
      f.uniqueCooldownTicks = 45;
      break;
    case "nami": {
      // Limit active weather clouds owned by Nami to 3; if already 3, detonate oldest!
      const clouds = state.zones.filter((z) => z.kind === "weather-cloud" && z.ownerSlot === f.slot);
      if (clouds.length >= 3) {
        detonateWeatherCloud(state, clouds[0], f);
      }
      f.uniqueCooldownTicks = 55;
      break;
    }
    case "usopp": {
      const order: UsoppAmmoId[] = ["explosive", "binding", "smoke"];
      f.usoppAmmo = order[(order.indexOf(f.usoppAmmo) + 1) % order.length];
      f.uniqueCooldownTicks = 24;
      break;
    }
    case "sanji":
      f.sanjiMomentum = Math.min(5, Math.max(1, f.sanjiMomentum));
      f.sanjiMomentumTicks = 240;
      f.uniqueCooldownTicks = 150;
      break;
    case "chopper": {
      const forms: ChopperFormId[] = ["brain", "heavy", "jumping", "guard"];
      f.chopperForm = forms[(forms.indexOf(f.chopperForm) + 1) % forms.length];
      f.chopperFormTicks = 420;
      f.uniqueCooldownTicks = 90;
      break;
    }
    case "robin": {
      // Remove any existing bloom zone for this Robin so max 1 active zone
      for (let i = state.zones.length - 1; i >= 0; i--) {
        if (state.zones[i].kind === "bloom-zone" && state.zones[i].ownerSlot === f.slot) {
          state.zones.splice(i, 1);
        }
      }
      f.uniqueCooldownTicks = 160;
      break;
    }
    case "franky":
      f.frankyCola = Math.min(100, f.frankyCola + 35);
      f.uniqueCooldownTicks = 95;
      break;
    case "brook":
      f.brookSoulAnchor = { x: f.x - f.facing * 90, y: f.y, ticks: 26 };
      f.uniqueCooldownTicks = 330; // 5.5s clear cooldown!
      break;
    case "jinbe":
      f.jinbeFlow = Math.min(3, f.jinbeFlow + 1);
      f.jinbePassiveTicks = 0;
      f.uniqueCooldownTicks = 110;
      break;
  }
}

function canActivateInteractableOrItem(state: MatchState, f: FighterRuntimeState): boolean {
  if (!f.heldItem) {
    for (const it of state.items) {
      if (Math.hypot(it.x - f.x, it.y - f.y) < 48) return true;
    }
  }
  for (const inter of state.interactables) {
    if (inter.cooldownTicks > 0) continue;
    if (Math.hypot(inter.x - f.x, inter.y - f.y) < 58) return true;
  }
  return false;
}

function tryInteractOrPickupItem(state: MatchState, f: FighterRuntimeState, aimX: number, aimY: number): boolean {
  // 1. Pickup nearby stage item
  if (!f.heldItem) {
    for (let i = 0; i < state.items.length; i++) {
      const it = state.items[i];
      if (Math.hypot(it.x - f.x, it.y - f.y) < 48) {
        state.items.splice(i, 1);
        state.events.push({ tick: state.tick, kind: "item-pickup", x: f.x, y: f.y - 28, slot: f.slot, label: it.kind.toUpperCase() });
        if (it.kind === "meat") {
          f.damage = Math.max(0, f.damage - 30);
        } else if (it.kind === "cola") {
          f.colaBoostTicks = 360;
          f.frankyCola = 100;
          f.uniqueCooldownTicks = 0;
        } else if (it.kind === "jet-dial") {
          const dx = Math.abs(aimX) > 20 ? Math.sign(aimX) : f.facing;
          const dy = aimY < -25 ? -1 : -0.45;
          f.vx = dx * 13.5;
          f.vy = dy * 14.5;
          f.grounded = false;
          f.anim = "jump_rise";
        } else if (it.kind === "den-den-mushi") {
          f.denDenRevealTicks = 600;
          addWillpower(state, f, 18);
        } else {
          f.heldItem = it.kind;
        }
        return true;
      }
    }
  }

  // 2. Activate stage interactable
  for (const inter of state.interactables) {
    if (inter.cooldownTicks > 0) continue;
    if (Math.hypot(inter.x - f.x, inter.y - f.y) < 60) {
      if (inter.kind === "marine-cannon" && inter.ammo > 0) {
        inter.ammo--;
        inter.cooldownTicks = inter.ammo > 0 ? 150 : 540;
        if (inter.ammo === 0) inter.ammo = 3;
        const dir = inter.direction ?? f.facing;
        state.projectiles.push({
          id: state.nextEntityId++,
          ownerSlot: f.slot,
          team: f.team,
          kind: "cannon-shot",
          x: inter.x + dir * 32,
          y: inter.y - 26,
          vx: dir * 13.2,
          vy: -3.2,
          gravity: 0.16,
          radius: 17,
          ttl: 85,
          damage: 15,
          baseKnockback: 54,
          knockbackGrowth: 1.05,
          angleDeg: 38,
          element: "fire",
          piercing: false,
          bounces: false,
          reflectedCount: 0,
        });
        f.stats.stageInteractions++;
        state.events.push({ tick: state.tick, kind: "explosion", x: inter.x + dir * 30, y: inter.y - 26, slot: f.slot });
        return true;
      }
      if (inter.kind === "bubble-shield-pod") {
        f.bubbleShieldHits = 1;
        inter.cooldownTicks = 480;
        f.stats.stageInteractions++;
        return true;
      }
      if (inter.kind === "haunted-door" && inter.activationTicks === 0) {
        inter.activatingSlot = f.slot;
        inter.activationTicks = 28; // Visible activation delay!
        return true;
      }
    }
  }

  return false;
}

function activateOrThrowHeldItem(state: MatchState, f: FighterRuntimeState, aimX: number, aimY: number) {
  const kind: GrandClashItemId | null = f.heldItem;
  if (!kind) return;
  f.heldItem = null;
  const dir = Math.abs(aimX) > 25 ? Math.sign(aimX) : f.facing;
  const vy = aimY < -35 ? -9.5 : aimY > 35 ? 6.5 : -2.6;
  state.items.push({
    id: state.nextEntityId++,
    kind,
    x: f.x + dir * 26,
    y: f.y - 30,
    vx: dir * 12.8,
    vy,
    grounded: false,
    thrownBySlot: f.slot,
    ttl: 360,
  });
}

// ============================================================================
// MELEE HITBOX RESOLUTION, CLASHES, PARRY, SHIELD & KNOCKBACK
// ============================================================================

interface ActiveHitboxInstance {
  attacker: FighterRuntimeState;
  move: MoveDef;
  hb: HitboxDef;
  wx: number;
  wy: number;
  damageMult: number;
}

function collectActiveHitboxes(state: MatchState): ActiveHitboxInstance[] {
  const list: ActiveHitboxInstance[] = [];
  for (const f of state.fighters) {
    if (f.eliminated || !f.activeMove) continue;
    const def = getFighterDef(f.fighterId);
    const eff = effectiveFighterParams(f, def);
    const move = def.moves[f.activeMove];
    const start = Math.max(2, move.startup + eff.startupDelta);
    if (f.moveFrame < start || f.moveFrame >= start + move.active) continue;

    let extraMult = eff.damageMult;
    if (f.fighterId === "franky" && f.frankyCola > 20 && f.activeMove.includes("special")) {
      extraMult *= 1.18;
    }
    if (f.fighterId === "jinbe" && f.jinbeFlow > 0 && f.activeMove.includes("special")) {
      extraMult *= 1 + f.jinbeFlow * 0.14;
    }

    for (const h of move.hitboxes) {
      list.push({
        attacker: f,
        move,
        hb: h,
        wx: f.x + h.offsetX * f.facing,
        wy: f.y + h.offsetY,
        damageMult: extraMult,
      });

      // Robin's Bloom Field sprouts a bonus echoing hitbox from her marked Fleur Zone!
      if (f.fighterId === "robin" && f.activeMove !== "ultimate" && f.activeMove !== "unique") {
        const bloom = state.zones.find((z) => z.kind === "bloom-zone" && z.ownerSlot === f.slot);
        if (bloom) {
          list.push({
            attacker: f,
            move,
            hb: { ...h, damage: h.damage * 0.72, radius: h.radius * 0.92 },
            wx: bloom.x + h.offsetX * 0.45 * f.facing,
            wy: bloom.y - 24,
            damageMult: extraMult,
          });
        }
      }
    }
  }
  return list;
}

function resolveMeleeCombat(state: MatchState, rawInputs: Record<number, PlayerInputFrame | undefined>) {
  const active = collectActiveHitboxes(state);
  if (active.length === 0) return;

  const clashedAttackers = new Set<number>();

  // 1. Attack Clash check (grounded non-grab/non-ultimate attacks with priority diff <= 1)
  for (let i = 0; i < active.length; i++) {
    for (let j = i + 1; j < active.length; j++) {
      const a = active[i];
      const b = active[j];
      if (a.attacker.slot === b.attacker.slot) continue;
      if (state.rules.teamsEnabled && a.attacker.team === b.attacker.team) continue;
      if (a.move.id === "grab" || b.move.id === "grab" || a.move.id === "ultimate" || b.move.id === "ultimate") continue;
      if (!a.attacker.grounded || !b.attacker.grounded) continue;
      const dist = Math.hypot(a.wx - b.wx, a.wy - b.wy);
      if (dist <= a.hb.radius + b.hb.radius && Math.abs(a.hb.priority - b.hb.priority) <= 1) {
        clashedAttackers.add(a.attacker.slot);
        clashedAttackers.add(b.attacker.slot);
        a.attacker.activeMove = null;
        b.attacker.activeMove = null;
        a.attacker.vx = -a.attacker.facing * 5.2;
        b.attacker.vx = -b.attacker.facing * 5.2;
        a.attacker.hitstopTicks = 8;
        b.attacker.hitstopTicks = 8;
        state.events.push({ tick: state.tick, kind: "clash", x: (a.wx + b.wx) * 0.5, y: (a.wy + b.wy) * 0.5 });
      }
    }
  }

  // 2. Hitbox vs Hurtbox, Destructible Platforms, Chandeliers & Weather Clouds
  for (const inst of active) {
    const { attacker, move, hb: h, wx, wy, damageMult } = inst;
    if (clashedAttackers.has(attacker.slot)) continue;

    // Electric moves near Nami's Weather Clouds chain-detonate them!
    if (h.element === "electric") {
      for (const z of state.zones) {
        if (z.kind === "weather-cloud" && Math.hypot(z.x - wx, z.y - wy) < h.radius + 55) {
          detonateWeatherCloud(state, z, attacker);
        }
      }
    }

    // Strike Haunted Chandeliers (Thriller Bark)
    for (const inter of state.interactables) {
      if (inter.kind === "chandelier" && inter.cooldownTicks === 0 && Math.hypot(inter.x - wx, inter.y - wy) < h.radius + 32) {
        inter.cooldownTicks = 600;
        attacker.stats.stageInteractions++;
        state.zones.push({
          id: state.nextEntityId++,
          ownerSlot: attacker.slot,
          kind: "falling-chandelier",
          x: inter.x,
          y: inter.y,
          w: 64,
          h: 48,
          vx: 0,
          vy: 2.5,
          ttl: 90,
          warmupTicks: 0,
        });
      }
    }

    // Damage destructible platforms & dispel rival Robin's Bloom Zone core
    for (const p of state.platforms) {
      if (p.active && p.maxHp < 9000 && attacker.moveHitTargets.indexOf(-100) === -1) {
        if (wx + h.radius > p.x && wx - h.radius < p.x + p.w && wy + h.radius > p.y && wy - h.radius < p.y + p.h) {
          p.hp -= h.damage;
          attacker.moveHitTargets.push(-100);
          if (p.hp <= 0) {
            p.active = false;
            p.respawnTicks = 480;
            state.events.push({ tick: state.tick, kind: "explosion", x: p.x + p.w * 0.5, y: p.y });
          }
        }
      }
    }
    for (let zi = state.zones.length - 1; zi >= 0; zi--) {
      const z = state.zones[zi];
      if (z.kind === "bloom-zone" && z.ownerSlot !== attacker.slot && Math.hypot(z.x - wx, z.y - wy) < h.radius + 26) {
        state.zones.splice(zi, 1);
      }
    }

    // Check against rival fighters
    for (const defender of state.fighters) {
      if (defender.eliminated || defender.slot === attacker.slot) continue;
      if (state.rules.teamsEnabled && defender.team === attacker.team) continue;
      if (attacker.moveHitTargets.includes(defender.slot)) continue;
      if (defender.invulnTicks > 0 || defender.respawnTicks > 0) continue;

      const defSpec = getFighterDef(defender.fighterId);
      const hurtCenterX = defender.x;
      const hurtCenterY = defender.y - defSpec.hurtboxH * 0.5;
      const dx = Math.max(0, Math.abs(wx - hurtCenterX) - defSpec.hurtboxW * 0.5);
      const dy = Math.max(0, Math.abs(wy - hurtCenterY) - defSpec.hurtboxH * 0.5);
      if (dx * dx + dy * dy > h.radius * h.radius) continue;

      attacker.moveHitTargets.push(defender.slot);

      // Grab connect! (bypasses normal shield!)
      if (move.id === "grab") {
        if (defender.grabbedBySlot === null && defender.hitstunTicks === 0) {
          attacker.activeMove = null;
          attacker.grabTargetSlot = defender.slot;
          attacker.anim = "grab_hold";
          attacker.stateTicks = 0;
          defender.grabbedBySlot = attacker.slot;
          defender.grabEscapeProgress = 0;
          defender.shielding = false;
          defender.activeMove = null;
          defender.anim = "grabbed";
        }
        continue;
      }

      // Ultimate Activation connect -> Lock into Synchronized Full-Screen Cinematic!
      if (move.id === "ultimate") {
        if (defender.shielding && defender.parryWindowTicks === 0) {
          // Shield blocks ultimate opening but takes massive shield damage!
          defender.shieldHp -= 55;
          if (defender.shieldHp <= 0) triggerShieldBreak(state, defender);
          if (!state.rules.infiniteWillpower) {
            attacker.willpower = 35;
            attacker.ultimateReadyAnnounced = false;
          }
          continue;
        }
        startUltimateCinematic(state, attacker, defender);
        return;
      }

      // Defender Counter Window check (Rubber Body, Zoro Parry, Nami Mirage, Chopper Guard, Robin Web, Brook Lullaby, Jinbe Samehada!)
      if (defender.activeMove) {
        const dMove = defSpec.moves[defender.activeMove];
        if (
          dMove.counterWindow &&
          defender.moveFrame >= dMove.counterWindow[0] &&
          defender.moveFrame <= dMove.counterWindow[1]
        ) {
          if (defender.fighterId === "jinbe") {
            defender.jinbeFlow = Math.min(3, defender.jinbeFlow + 1);
            defender.jinbePassiveTicks = 0;
          }
          addWillpower(state, defender, 10);
          state.events.push({ tick: state.tick, kind: "parry", x: defender.x, y: defender.y - 32, slot: defender.slot });
          applyHitToFighter(
            state,
            defender,
            attacker,
            {
              offsetX: 0,
              offsetY: 0,
              radius: 30,
              damage: Math.max(11, h.damage * 1.25),
              baseKnockback: 50,
              knockbackGrowth: 1.02,
              angleDeg: 40,
              hitstop: 11,
              shieldDamage: 20,
              priority: 4,
              element: dMove.hitboxes[0]?.element ?? "physical",
            },
            attacker.x >= defender.x ? 1 : -1,
            rawInputs[attacker.slot],
          );
          defender.activeMove = null;
          defender.anim = "idle";
          continue;
        }
      }

      // Defender Perfect Guard (Parry) or Regular Shield!
      if (defender.parryWindowTicks > 0) {
        defender.parryWindowTicks = 0;
        defender.stats.perfectBlocks++;
        if (defender.fighterId === "jinbe") {
          defender.jinbeFlow = Math.min(3, defender.jinbeFlow + 1);
          defender.jinbePassiveTicks = 0;
        }
        addWillpower(state, defender, 12);
        attacker.hitstopTicks = 14;
        defender.hitstopTicks = 5; // Defender gets +9 frame advantage!
        defender.invulnTicks = 12;
        state.events.push({ tick: state.tick, kind: "parry", x: defender.x, y: defender.y - 32, slot: defender.slot });
        state.events.push({ tick: state.tick, kind: "announcer", x: defender.x, y: defender.y - 50, cue: "perfect_guard", label: "PERFECT GUARD!" });
        continue;
      }

      if (defender.shielding && !(attacker.fighterId === "robin" && move.id === "sspecial")) {
        defender.shieldHp -= h.shieldDamage;
        defender.vx = (defender.x >= attacker.x ? 1 : -1) * 4.5;
        attacker.hitstopTicks = Math.max(3, Math.floor(h.hitstop * 0.6));
        defender.hitstopTicks = Math.max(4, Math.floor(h.hitstop * 0.8));
        if (defender.fighterId === "jinbe" && h.damage >= 10) {
          defender.jinbeFlow = Math.min(3, defender.jinbeFlow + 1);
          defender.jinbePassiveTicks = 0;
        }
        state.events.push({ tick: state.tick, kind: "shield-hit", x: defender.x, y: defender.y - 30, slot: defender.slot });
        if (defender.shieldHp <= 0) {
          triggerShieldBreak(state, defender);
        }
        continue;
      }

      // Apply full hit!
      const scaledHb: HitboxDef = { ...h, damage: h.damage * damageMult };
      applyHitToFighter(state, attacker, defender, scaledHb, attacker.facing, rawInputs[defender.slot], move.id);

      // Consume Jinbe Ocean Flow on special hit
      if (attacker.fighterId === "jinbe" && move.id.includes("special") && attacker.jinbeFlow > 0) {
        attacker.jinbeFlow = 0;
      }
    }
  }
}

function executeThrow(state: MatchState, attacker: FighterRuntimeState, victim: FighterRuntimeState, throwId: MoveId) {
  attacker.grabTargetSlot = null;
  victim.grabbedBySlot = null;
  const def = getFighterDef(attacker.fighterId);
  const move = def.moves[throwId];
  const h = move.hitboxes[0];
  attacker.activeMove = throwId;
  attacker.moveFrame = move.startup;
  attacker.moveHitTargets = [victim.slot];
  attacker.anim = throwId;
  if (h) {
    applyHitToFighter(state, attacker, victim, h, attacker.facing, undefined, throwId);
  }
}

function applyHitToFighter(
  state: MatchState,
  attacker: FighterRuntimeState | null,
  defender: FighterRuntimeState,
  h: HitboxDef,
  dirSign: 1 | -1,
  defenderInput?: PlayerInputFrame,
  moveId?: MoveId,
) {
  // Fish-Man Island Bubble Shield absorbs 1 hit!
  if (defender.bubbleShieldHits > 0) {
    defender.bubbleShieldHits--;
    state.events.push({ tick: state.tick, kind: "shield-hit", x: defender.x, y: defender.y - 30, slot: defender.slot });
    return;
  }

  // Impact Dial passive absorption
  if (defender.heldItem === "impact-dial") {
    defender.impactDialStored = Math.min(25, defender.impactDialStored + h.damage * 0.5);
  }

  const stale = attacker && moveId ? staleMultiplier(attacker, moveId) : 1.0;
  const rawDmg = h.damage * stale * state.rules.damageMultiplier;
  defender.damage = Math.min(999, defender.damage + rawDmg);
  defender.stats.damageTaken += rawDmg;

  if (attacker) {
    attacker.stats.damageDealt += rawDmg;
    defender.lastHitBySlot = attacker.slot;
    if (moveId) {
      recordStaleMove(attacker, moveId);
      // Sanji Black Leg Momentum: rewards varied consecutive moves, ignores repeats!
      if (attacker.fighterId === "sanji") {
        if (!attacker.sanjiLastMoves.includes(moveId)) {
          attacker.sanjiMomentum = Math.min(5, attacker.sanjiMomentum + 1);
          attacker.sanjiMomentumTicks = 240;
        }
        attacker.sanjiLastMoves.push(moveId);
        if (attacker.sanjiLastMoves.length > 2) attacker.sanjiLastMoves.shift();
      }
    }
    // Combo tracking & Willpower gain (diminished if stale!)
    attacker.comboCounter++;
    attacker.comboTimer = 95;
    if (attacker.comboCounter > attacker.stats.longestCombo) {
      attacker.stats.longestCombo = attacker.comboCounter;
    }
    addWillpower(state, attacker, Math.max(1.5, rawDmg * 0.68 * stale));
  }
  addWillpower(state, defender, Math.max(1.5, rawDmg * 0.52));

  // Super armor check on defender
  const defSpec = getFighterDef(defender.fighterId);
  const defEff = effectiveFighterParams(defender, defSpec);
  if (defender.activeMove) {
    const dm = defSpec.moves[defender.activeMove];
    if (dm.superArmorHits && rawDmg < 18) {
      defender.hitstopTicks = h.hitstop;
      if (attacker) attacker.hitstopTicks = h.hitstop;
      state.events.push({ tick: state.tick, kind: "hit", x: defender.x, y: defender.y - 30, power: rawDmg, element: h.element });
      return;
    }
  }

  // Smash-inspired Knockback Formula
  const p = defender.damage;
  const d = rawDmg;
  const w = defEff.weight;
  const kbUnits =
    ((((p / 10 + (p * d) / 20) * (200 / (w + 100)) * 1.38 + 16) * h.knockbackGrowth + h.baseKnockback) *
      state.rules.knockbackMultiplier) /
    10;

  let deg = h.angleDeg === 361 ? (kbUnits > 8 ? 42 : 24) : h.angleDeg;
  // Grounded meteor bounce flips 270° into upward pop-up!
  if (h.meteor && defender.grounded) {
    deg = 80;
  }

  // Directional Influence (±16° based on defender stick perpendicular component)
  if (defenderInput && (defenderInput.aimX !== 0 || defenderInput.aimY !== 0)) {
    const diShift = (defenderInput.aimY / 100) * -12 + (defenderInput.aimX / 100) * (dirSign === 1 ? -8 : 8);
    deg += Math.max(-16, Math.min(16, diShift));
  }

  const rad = (deg * Math.PI) / 180;
  const vxMag = Math.cos(rad) * kbUnits * dirSign;
  const vyMag = -Math.sin(rad) * kbUnits;

  defender.vx = vxMag;
  defender.vy = vyMag;
  if (vyMag < -1.5 || !defender.grounded) {
    defender.grounded = false;
    defender.platformId = null;
  }

  // Underworld ice chill adds minor extra hitstun
  const iceBonus = h.element === "ice" ? 5 : 0;
  defender.hitstunTicks = Math.max(8, Math.min(68, Math.round(kbUnits * 2.55) + iceBonus));
  defender.hitstopTicks = h.hitstop;
  if (attacker) attacker.hitstopTicks = h.hitstop;

  defender.activeMove = null;
  defender.shielding = false;
  defender.anim = kbUnits >= 11 ? "tumble" : "hitstun";
  defender.stateTicks = 0;

  state.events.push({
    tick: state.tick,
    kind: "hit",
    x: defender.x,
    y: defender.y - 30,
    angleDeg: deg,
    power: kbUnits,
    element: h.element,
    slot: defender.slot,
  });
}

function triggerShieldBreak(state: MatchState, f: FighterRuntimeState) {
  f.shieldHp = 0;
  f.shielding = false;
  f.activeMove = null;
  f.vy = -12.8;
  f.vx = 0;
  f.grounded = false;
  f.anim = "shield_break";
  f.stateTicks = 0;
  state.events.push({ tick: state.tick, kind: "shield-break", x: f.x, y: f.y - 30, slot: f.slot });
  state.events.push({ tick: state.tick, kind: "announcer", x: f.x, y: f.y - 50, cue: "shield_break", label: "SHIELD BREAK!" });
}

// ============================================================================
// PROJECTILES, TRAPS & STAGE HAZARDS
// ============================================================================

function spawnMoveProjectile(state: MatchState, f: FighterRuntimeState, move: MoveDef, damageMult: number) {
  const spec = move.projectile;
  if (!spec) return;

  let kind = spec.kind;
  let dmg = spec.damage * damageMult;
  let bkb = spec.baseKnockback;
  let kbg = spec.knockbackGrowth;
  let element = spec.element;

  // Usopp Trick Shot Arsenal modifies Neutral Special projectile!
  if (f.fighterId === "usopp" && move.id === "nspecial") {
    if (f.usoppAmmo === "binding") {
      kind = "bind-star";
      dmg *= 0.7;
      bkb = 18;
      kbg = 0.25;
      element = "petal";
    } else if (f.usoppAmmo === "smoke") {
      kind = "smoke-star";
      dmg *= 0.8;
      bkb = 26;
      element = "wind";
    }
  }

  state.projectiles.push({
    id: state.nextEntityId++,
    ownerSlot: f.slot,
    team: f.team,
    kind,
    x: f.x + spec.offsetX * f.facing,
    y: f.y + spec.offsetY,
    vx: spec.vx * f.facing,
    vy: spec.vy,
    gravity: spec.gravity,
    radius: spec.radius,
    ttl: spec.lifetime,
    damage: dmg,
    baseKnockback: bkb,
    knockbackGrowth: kbg,
    angleDeg: spec.angleDeg,
    element,
    piercing: Boolean(spec.piercing),
    bounces: Boolean(spec.bounces),
    placesTrap: spec.placesTrap,
    reflectedCount: 0,
  });
}

function stepProjectiles(state: MatchState, rawInputs: Record<number, PlayerInputFrame | undefined>) {
  for (let i = state.projectiles.length - 1; i >= 0; i--) {
    const pr = state.projectiles[i];
    pr.ttl--;

    // Boomerang curve for Nami's Cyclone Tempo
    if (pr.kind === "cyclone-boomerang" && pr.ttl === 32) {
      pr.vx = -pr.vx * 0.92;
    }

    // Ocean Current influence on Fish-Man Island
    for (const z of state.zones) {
      if (z.kind === "ocean-current" && Math.abs(pr.x - z.x) < z.w * 0.5 && Math.abs(pr.y - z.y) < z.h * 0.5) {
        pr.vx += z.vx * 0.18;
      }
    }

    pr.vy += pr.gravity;
    pr.x += pr.vx;
    pr.y += pr.vy;

    // Chain Nami's Thunder Orb into her Weather Clouds!
    if (pr.element === "electric") {
      for (const z of state.zones) {
        if (z.kind === "weather-cloud" && Math.hypot(z.x - pr.x, z.y - pr.y) < pr.radius + 42) {
          const owner = state.fighters[pr.ownerSlot] ?? null;
          detonateWeatherCloud(state, z, owner);
        }
      }
    }

    // Trap placement on expiry or ground contact
    let hitGround = false;
    for (const p of state.platforms) {
      if (!p.active) continue;
      if (pr.vy >= 0 && pr.x >= p.x && pr.x <= p.x + p.w && pr.y >= p.y && pr.y - pr.vy <= p.y + 8) {
        hitGround = true;
        pr.y = p.y;
        break;
      }
    }

    if ((pr.ttl <= 0 || hitGround) && pr.placesTrap) {
      state.zones.push({
        id: state.nextEntityId++,
        ownerSlot: pr.ownerSlot,
        kind: pr.placesTrap,
        x: pr.x,
        y: pr.y,
        w: pr.placesTrap === "bloom-zone" ? 120 : 68,
        h: pr.placesTrap === "weather-cloud" ? 48 : 36,
        vx: 0,
        vy: 0,
        ttl: pr.placesTrap === "bloom-zone" ? 420 : 480,
        warmupTicks: 10,
      });
      state.projectiles.splice(i, 1);
      continue;
    }

    if (pr.ttl <= 0 || (hitGround && !pr.bounces)) {
      state.projectiles.splice(i, 1);
      continue;
    }

    // Fighter collision & Luffy Rubber Body Reflection!
    let consumed = false;
    for (const target of state.fighters) {
      if (target.eliminated || target.slot === pr.ownerSlot || target.invulnTicks > 0) continue;
      if (state.rules.teamsEnabled && target.team === pr.team && pr.team !== 0) continue;
      const defSpec = getFighterDef(target.fighterId);
      if (Math.hypot(pr.x - target.x, pr.y - (target.y - defSpec.hurtboxH * 0.5)) > pr.radius + defSpec.hurtboxW * 0.55) {
        continue;
      }

      // Reflect check (Luffy Balloon / Rubber Body!)
      let reflecting = target.rubberBalloonTicks > 0;
      if (target.activeMove) {
        const tm = defSpec.moves[target.activeMove];
        if (tm.reflectWindow && target.moveFrame >= tm.reflectWindow[0] && target.moveFrame <= tm.reflectWindow[1]) {
          reflecting = true;
        }
      }
      if (reflecting && pr.reflectedCount < 3) {
        pr.ownerSlot = target.slot;
        pr.team = target.team;
        pr.vx = -pr.vx * 1.32;
        pr.vy = -pr.vy * 0.6;
        pr.damage *= 1.25;
        pr.ttl = Math.max(pr.ttl, 45);
        pr.reflectedCount++;
        addWillpower(state, target, 8);
        state.events.push({ tick: state.tick, kind: "parry", x: pr.x, y: pr.y, slot: target.slot });
        break;
      }

      const attacker = state.fighters[pr.ownerSlot] ?? null;

      if (pr.kind === "bind-star") {
        target.vx *= 0.15;
        target.vy = 0;
        target.hitstunTicks = Math.max(target.hitstunTicks, 34);
      } else if (pr.kind === "smoke-star") {
        state.zones.push({
          id: state.nextEntityId++,
          ownerSlot: pr.ownerSlot,
          kind: "smoke-cloud",
          x: target.x,
          y: target.y - 28,
          w: 130,
          h: 105,
          vx: 0,
          vy: 0,
          ttl: 200,
          warmupTicks: 0,
        });
      }

      if (target.shielding && target.parryWindowTicks === 0) {
        target.shieldHp -= pr.damage * 1.1;
        state.events.push({ tick: state.tick, kind: "shield-hit", x: target.x, y: target.y - 30, slot: target.slot });
        if (target.shieldHp <= 0) triggerShieldBreak(state, target);
      } else if (target.parryWindowTicks > 0) {
        target.parryWindowTicks = 0;
        target.stats.perfectBlocks++;
        addWillpower(state, target, 10);
        state.events.push({ tick: state.tick, kind: "parry", x: target.x, y: target.y - 30, slot: target.slot });
      } else {
        applyHitToFighter(
          state,
          attacker,
          target,
          {
            offsetX: 0,
            offsetY: 0,
            radius: pr.radius,
            damage: pr.damage,
            baseKnockback: pr.baseKnockback,
            knockbackGrowth: pr.knockbackGrowth,
            angleDeg: pr.angleDeg,
            hitstop: 7,
            shieldDamage: 12,
            priority: 2,
            element: pr.element,
          },
          pr.vx >= 0 ? 1 : -1,
          rawInputs[target.slot],
        );
      }

      if (!pr.piercing) {
        consumed = true;
        break;
      }
    }

    if (consumed) {
      state.projectiles.splice(i, 1);
    }
  }
}

function detonateWeatherCloud(state: MatchState, cloud: ActiveStageHazardOrZone, owner: FighterRuntimeState | null) {
  if (cloud.triggered) return;
  cloud.triggered = true;
  cloud.ttl = 1;
  state.events.push({ tick: state.tick, kind: "lightning", x: cloud.x, y: cloud.y, slot: owner?.slot });
  for (const target of state.fighters) {
    if (target.eliminated || (owner && target.slot === owner.slot)) continue;
    if (state.rules.teamsEnabled && owner && target.team === owner.team) continue;
    if (Math.hypot(target.x - cloud.x, target.y - 28 - cloud.y) < 88) {
      applyHitToFighter(
        state,
        owner,
        target,
        {
          offsetX: 0,
          offsetY: 0,
          radius: 85,
          damage: 13.5,
          baseKnockback: 48,
          knockbackGrowth: 1.04,
          angleDeg: 78,
          hitstop: 10,
          shieldDamage: 18,
          priority: 3,
          element: "electric",
        },
        target.x >= cloud.x ? 1 : -1,
      );
    }
  }
}

function stepZonesAndHazards(state: MatchState) {
  // Bubble Launchers & Water Geysers
  for (const inter of state.interactables) {
    if (inter.kind === "bubble-launcher" || inter.kind === "water-geyser") {
      for (const f of state.fighters) {
        if (f.eliminated) continue;
        if (Math.abs(f.x - inter.x) < 42 && Math.abs(f.y - inter.y) < 55) {
          if (inter.kind === "bubble-launcher" || state.tick % 240 < 90) {
            f.vy = -15.6;
            f.grounded = false;
            f.jumpsRemaining = 2;
            f.recoveryUsed = false;
            f.stats.stageInteractions++;
            state.events.push({ tick: state.tick, kind: "splash", x: inter.x, y: inter.y, slot: f.slot });
          }
        }
      }
    }
  }

  for (let i = state.zones.length - 1; i >= 0; i--) {
    const z = state.zones[i];
    z.ttl--;
    if (z.warmupTicks > 0) z.warmupTicks--;

    if (z.kind === "falling-debris" && z.warmupTicks === 0) {
      z.vy = Math.min(12, z.vy + 0.45);
      z.y += z.vy;
    } else if (z.kind === "falling-chandelier") {
      z.vy = Math.min(13, z.vy + 0.5);
      z.y += z.vy;
    }

    if (z.warmupTicks === 0) {
      // Marineford Bombardment strike frame!
      if (z.kind === "bombardment-target" && z.ttl === 18) {
        state.events.push({ tick: state.tick, kind: "explosion", x: z.x, y: z.y });
        for (const f of state.fighters) {
          if (!f.eliminated && f.invulnTicks === 0 && Math.hypot(f.x - z.x, f.y - z.y) < 76) {
            applyHitToFighter(state, null, f, {
              offsetX: 0,
              offsetY: 0,
              radius: 75,
              damage: 16,
              baseKnockback: 54,
              knockbackGrowth: 1.05,
              angleDeg: 75,
              hitstop: 10,
              shieldDamage: 24,
              priority: 3,
              element: "fire",
            }, f.x >= z.x ? 1 : -1);
          }
        }
      }

      // Pop Green snare/chomp
      if (z.kind === "pop-green") {
        const owner = z.ownerSlot !== null ? state.fighters[z.ownerSlot] : null;
        for (const f of state.fighters) {
          if (f.eliminated || f.slot === z.ownerSlot || f.invulnTicks > 0) continue;
          if (state.rules.teamsEnabled && owner && f.team === owner.team) continue;
          if (Math.hypot(f.x - z.x, f.y - z.y) < 46) {
            applyHitToFighter(state, owner, f, {
              offsetX: 0,
              offsetY: 0,
              radius: 46,
              damage: 10.5,
              baseKnockback: 42,
              knockbackGrowth: 0.85,
              angleDeg: 80,
              hitstop: 8,
              shieldDamage: 15,
              priority: 2,
              element: "physical",
            }, f.x >= z.x ? 1 : -1);
            z.ttl = 0;
            break;
          }
        }
      }

      // Falling Debris / Chandelier impact
      if (z.kind === "falling-debris" || z.kind === "falling-chandelier") {
        const owner = z.ownerSlot !== null ? state.fighters[z.ownerSlot] : null;
        for (const f of state.fighters) {
          if (f.eliminated || f.invulnTicks > 0) continue;
          if (Math.hypot(f.x - z.x, f.y - 28 - z.y) < 48) {
            applyHitToFighter(state, owner, f, {
              offsetX: 0,
              offsetY: 0,
              radius: 48,
              damage: 14,
              baseKnockback: 50,
              knockbackGrowth: 0.98,
              angleDeg: 65,
              hitstop: 9,
              shieldDamage: 20,
              priority: 3,
              element: "fire",
            }, f.x >= z.x ? 1 : -1);
            z.ttl = 0;
            break;
          }
        }
        if (z.y >= 120) {
          state.events.push({ tick: state.tick, kind: "explosion", x: z.x, y: 120 });
          z.ttl = 0;
        }
      }

      // Wind Currents, Ocean Currents, Eruption Rain & Zombie Hands
      for (const f of state.fighters) {
        if (f.eliminated) continue;
        const inside = Math.abs(f.x - z.x) < z.w * 0.5 && Math.abs(f.y - 25 - z.y) < z.h * 0.5;
        if (!inside) continue;
        if (z.kind === "wind-current") {
          f.vy = Math.max(-13.5, f.vy + z.vy);
          f.grounded = false;
        } else if (z.kind === "ocean-current" || z.kind === "eruption-rain") {
          f.x += z.vx * 3.2;
        } else if (z.kind === "zombie-hands" && !f.shielding && f.invulnTicks === 0 && f.grounded) {
          f.vx *= 0.2;
          if (state.tick % 25 === 0) f.damage = Math.min(999, f.damage + 2);
        }
      }
    }

    if (z.ttl <= 0) {
      state.zones.splice(i, 1);
    }
  }
}

// ============================================================================
// ULTIMATE CINEMATIC START & FINISH
// ============================================================================

function startUltimateCinematic(state: MatchState, attacker: FighterRuntimeState, primaryVictim: FighterRuntimeState) {
  const def = getFighterDef(attacker.fighterId);
  const victims = [primaryVictim.slot];
  for (const other of state.fighters) {
    if (other.eliminated || other.slot === attacker.slot || other.slot === primaryVictim.slot) continue;
    if (state.rules.teamsEnabled && other.team === attacker.team) continue;
    if (Math.hypot(other.x - primaryVictim.x, other.y - primaryVictim.y) < 110) {
      victims.push(other.slot);
    }
  }

  if (!state.rules.infiniteWillpower) {
    attacker.willpower = 0;
    attacker.ultimateReadyAnnounced = false;
  }
  attacker.activeMove = null;
  attacker.vx = 0;
  attacker.vy = 0;

  state.cinematic = {
    attackerSlot: attacker.slot,
    victimSlots: victims,
    fighterId: attacker.fighterId,
    ultimateName: def.ultimateName,
    tick: 0,
    durationTicks: def.ultimateDurationTicks,
    originX: primaryVictim.x,
    originY: primaryVictim.y,
    facing: attacker.facing,
  };
  state.phase = "cinematic";
}

function finishUltimateCinematic(state: MatchState) {
  const cin = state.cinematic;
  state.cinematic = null;
  state.phase = state.suddenDeathShrink > 0 ? "sudden-death" : "fighting";
  if (!cin) return;

  const attacker = state.fighters[cin.attackerSlot];
  if (!attacker) return;
  const def = getFighterDef(attacker.fighterId);
  const ultHb = def.moves.ultimate.hitboxes[0];
  attacker.stats.ultimatesLanded++;
  attacker.invulnTicks = 24;

  for (const vSlot of cin.victimSlots) {
    const victim = state.fighters[vSlot];
    if (!victim || victim.eliminated) continue;
    applyHitToFighter(state, attacker, victim, ultHb, cin.facing);
  }
}

// ============================================================================
// BLAST ZONES, STOCKS, COMEBACK CALLOUTS & VICTORY
// ============================================================================

function checkBlastZonesAndVictory(state: MatchState) {
  const stage = getStageDef(state.stageId);
  const shrink = state.suddenDeathShrink;
  const left = stage.blastZone.left * (1 - shrink);
  const right = stage.blastZone.right * (1 - shrink);
  const top = stage.blastZone.top * (1 - shrink);
  const bottom = stage.blastZone.bottom * (1 - shrink * 0.65);

  for (const f of state.fighters) {
    if (f.eliminated || f.respawnTicks > 0) continue;
    const outHoriz = f.x < left || f.x > right;
    const outTop = f.y < top && f.hitstunTicks > 0; // Top blast zone KOs only while in hitstun (classic Smash rule!)
    const outBottom = f.y > bottom;

    if (outHoriz || outTop || outBottom) {
      handleFighterKo(state, f);
    }
  }

  if (state.rules.mode === "training") return;

  // Check alive players / teams
  const alive = state.fighters.filter((f) => !f.eliminated);
  const distinctGroups = new Set(alive.map((f) => (state.rules.teamsEnabled ? f.team : f.slot)));

  if (distinctGroups.size <= 1) {
    state.phase = "finished";
    state.finishReason = state.suddenDeathShrink > 0 ? "sudden-death" : "stocks";
    if (alive.length > 0) {
      const winGroup = state.rules.teamsEnabled ? alive[0].team : alive[0].slot;
      state.winnerSlots = state.fighters
        .filter((f) => (state.rules.teamsEnabled ? f.team === winGroup : f.slot === winGroup))
        .map((f) => f.slot);
    } else {
      state.winnerSlots = [0];
    }
    for (const f of state.fighters) {
      f.activeMove = null;
      f.vx = 0;
      f.vy = 0;
      f.anim = state.winnerSlots.includes(f.slot) ? "victory" : "defeat";
      f.stateTicks = 0;
    }
    state.events.push({ tick: state.tick, kind: "announcer", x: 0, y: 0, cue: "game", label: "GAME!" });
  }
}

function handleFighterKo(state: MatchState, victim: FighterRuntimeState) {
  state.events.push({ tick: state.tick, kind: "ko", x: victim.x, y: victim.y, slot: victim.slot });

  const killer = victim.lastHitBySlot !== null ? state.fighters[victim.lastHitBySlot] : null;
  if (killer && killer.slot !== victim.slot) {
    killer.stats.kos++;
  } else {
    victim.stats.selfDestructs++;
  }
  victim.stats.falls++;

  // Announcer KO milestones!
  if (!state.firstKoDone && state.rules.mode !== "training") {
    state.firstKoDone = true;
    state.events.push({ tick: state.tick, kind: "announcer", x: 0, y: 0, cue: "first_ko", label: "FIRST KNOCKOUT!" });
  } else if (killer) {
    state.recentKoTicks = state.recentKoTicks.filter((t) => state.tick - t < 240);
    state.recentKoTicks.push(state.tick);
    if (state.recentKoTicks.length >= 3) {
      state.events.push({ tick: state.tick, kind: "announcer", x: 0, y: 0, cue: "triple_ko", label: "TRIPLE KNOCKOUT!" });
    } else if (state.recentKoTicks.length === 2) {
      state.events.push({ tick: state.tick, kind: "announcer", x: 0, y: 0, cue: "double_ko", label: "DOUBLE KNOCKOUT!" });
    } else if (killer.stats.kos >= 3 && killer.stocks === state.rules.stocks) {
      state.events.push({ tick: state.tick, kind: "announcer", x: 0, y: 0, cue: "unstoppable", label: "UNSTOPPABLE!" });
    }
  }

  // Training mode: infinite stocks & instant respawn!
  if (state.rules.mode === "training") {
    respawnFighter(state, victim, 30);
    return;
  }

  victim.stocks = Math.max(0, victim.stocks - 1);
  if (victim.stocks <= 0) {
    victim.eliminated = true;
    victim.anim = "defeat";
    if (killer && killer.stocks === 1 && killer.damage >= 110) {
      state.events.push({
        tick: state.tick,
        kind: "announcer",
        x: 0,
        y: 0,
        cue: "incredible_comeback",
        label: "INCREDIBLE COMEBACK!",
      });
    }
  } else {
    if (victim.stocks === 1) {
      state.events.push({ tick: state.tick, kind: "announcer", x: 0, y: 0, cue: "final_stock", label: "FINAL STOCK!" });
    }
    respawnFighter(state, victim, 120);
  }
}

function respawnFighter(state: MatchState, f: FighterRuntimeState, respawnTicks: number) {
  const stage = getStageDef(state.stageId);
  const spawn = stage.spawns[f.slot % stage.spawns.length];
  f.x = spawn.x;
  f.y = -85;
  f.vx = 0;
  f.vy = 0;
  f.damage = state.phase === "sudden-death" ? 300 : 0;
  f.shieldHp = 100;
  f.shielding = false;
  f.activeMove = null;
  f.hitstunTicks = 0;
  f.hitstopTicks = 0;
  f.jumpsRemaining = 2;
  f.airDodgeUsed = false;
  f.recoveryUsed = false;
  f.ledgeId = null;
  f.vineId = null;
  f.lastHitBySlot = null;
  f.respawnTicks = respawnTicks;
  f.invulnTicks = respawnTicks + 90;
}

function resolveTimeoutOrSuddenDeath(state: MatchState) {
  const alive = state.fighters.filter((f) => !f.eliminated);
  if (alive.length <= 1) return;

  let bestStocks = -1;
  for (const f of alive) {
    if (f.stocks > bestStocks) bestStocks = f.stocks;
  }
  const leaders = alive.filter((f) => f.stocks === bestStocks);

  if (leaders.length === 1) {
    state.phase = "finished";
    state.finishReason = "timeout";
    state.winnerSlots = [leaders[0].slot];
    for (const f of state.fighters) {
      f.anim = state.winnerSlots.includes(f.slot) ? "victory" : "defeat";
      f.stateTicks = 0;
    }
    state.events.push({ tick: state.tick, kind: "announcer", x: 0, y: 0, cue: "game", label: "GAME!" });
    return;
  }

  // Tied on stocks -> Trigger Sudden Death (300% damage, 1 stock, shrinking blast zones!)
  state.phase = "sudden-death";
  state.phaseTicks = 0;
  state.suddenDeathShrink = 0.05;
  for (const f of state.fighters) {
    if (leaders.some((l) => l.slot === f.slot)) {
      f.stocks = 1;
      respawnFighter(state, f, 35);
      f.damage = 300;
    } else {
      f.stocks = 0;
      f.eliminated = true;
    }
  }
  state.events.push({ tick: state.tick, kind: "announcer", x: 0, y: 0, cue: "sudden_death", label: "SUDDEN DEATH!" });
}
