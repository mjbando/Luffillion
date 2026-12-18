/**
 * LUFFILLION — GRAND CLASH
 * Core deterministic platform fighter types, physics contracts, movesets, stages, items & netcode.
 */

export const TICK_RATE = 60;
export const TICK_DT = 1 / TICK_RATE;

export const FIGHTER_IDS = [
  "luffy",
  "zoro",
  "nami",
  "usopp",
  "sanji",
  "chopper",
  "robin",
  "franky",
  "brook",
  "jinbe",
] as const;

export type GrandClashFighterId = (typeof FIGHTER_IDS)[number];

export const STAGE_IDS = [
  "marineford",
  "onigashima",
  "fishman-island",
  "thriller-bark",
  "zou",
] as const;

export type GrandClashStageId = (typeof STAGE_IDS)[number];

export const ITEM_IDS = [
  "meat",
  "cola",
  "impact-dial",
  "jet-dial",
  "smoke-dial",
  "cannonball",
  "den-den-mushi",
  "seastone-trap",
  "treasure-chest",
] as const;

export type GrandClashItemId = (typeof ITEM_IDS)[number];

export const MOVE_IDS = [
  "nlight",
  "slight",
  "ulight",
  "dlight",
  "nheavy",
  "sheavy",
  "uheavy",
  "dheavy",
  "nair",
  "fair",
  "bair",
  "uair",
  "dair",
  "dashAttack",
  "grab",
  "fthrow",
  "bthrow",
  "uthrow",
  "dthrow",
  "nspecial",
  "sspecial",
  "uspecial",
  "dspecial",
  "unique",
  "ultimate",
] as const;

export type MoveId = (typeof MOVE_IDS)[number];

export type AnimStateId =
  | "intro"
  | "idle"
  | "walk"
  | "run"
  | "dash_start"
  | "dash_stop"
  | "crouch"
  | "jumpsquat"
  | "jump_rise"
  | "jump_fall"
  | "double_jump"
  | "land"
  | "hard_land"
  | "wall_slide"
  | "ledge_hang"
  | "ledge_climb"
  | "shield"
  | "shield_break"
  | "stun"
  | "dodge_ground"
  | "dodge_air"
  | "grab_hold"
  | "grabbed"
  | "hitstun"
  | "tumble"
  | "taunt"
  | "victory"
  | "defeat"
  | "vine_swing"
  | MoveId;

export type GameModeId =
  | "quick-play"
  | "ranked-clash"
  | "free-for-all"
  | "custom-lobby"
  | "local-play"
  | "training";

export type AiDifficulty = "beginner" | "easy" | "normal" | "hard" | "expert";

export type DummyBehavior =
  | "stand"
  | "jump"
  | "crouch"
  | "shield"
  | "dodge"
  | "mash-attack"
  | "recover-only"
  | "cpu";

/** Input bitflags for compact network serialization & deterministic replay */
export const INPUT_BITS = {
  LEFT: 1 << 0,
  RIGHT: 1 << 1,
  UP: 1 << 2,
  DOWN: 1 << 3,
  JUMP: 1 << 4,
  LIGHT: 1 << 5,
  HEAVY: 1 << 6,
  SPECIAL: 1 << 7,
  UNIQUE: 1 << 8,
  BLOCK: 1 << 9,
  DODGE: 1 << 10,
  GRAB: 1 << 11,
  ULTIMATE: 1 << 12,
  TAUNT: 1 << 13,
  PICKUP: 1 << 14,
} as const;

export interface PlayerInputFrame {
  buttons: number;
  /** Analog / digital aim X (-100 .. 100) */
  aimX: number;
  /** Analog / digital aim Y (-100 .. 100, negative = up, positive = down) */
  aimY: number;
  seq?: number;
}

export interface HitboxDef {
  /** Offset relative to fighter origin (feet center), facing right (+1) */
  offsetX: number;
  offsetY: number;
  radius: number;
  damage: number;
  baseKnockback: number;
  knockbackGrowth: number;
  /** Launch angle in degrees (0 = forward, 90 = straight up, 270 = meteor spike down, 361 = Sakurai angle) */
  angleDeg: number;
  hitstop: number;
  shieldDamage: number;
  priority: number;
  meteor?: boolean;
  element?: "physical" | "slash" | "rubber" | "fire" | "electric" | "water" | "ice" | "wind" | "petal" | "laser" | "soul";
}

export interface ProjectileSpawnDef {
  kind:
    | "slash-wave"
    | "thunder-orb"
    | "heat-cool-orb"
    | "cyclone-boomerang"
    | "slingshot-pellet"
    | "fire-star"
    | "explosive-star"
    | "smoke-star"
    | "pop-green-seed"
    | "bind-star"
    | "strong-right"
    | "weapons-left"
    | "coup-burst"
    | "music-note"
    | "ice-wave"
    | "water-shot"
    | "shark-wave"
    | "cannon-shot";
  spawnFrame: number;
  offsetX: number;
  offsetY: number;
  vx: number;
  vy: number;
  gravity: number;
  radius: number;
  lifetime: number;
  damage: number;
  baseKnockback: number;
  knockbackGrowth: number;
  angleDeg: number;
  element: HitboxDef["element"];
  piercing?: boolean;
  bounces?: boolean;
  placesTrap?: "weather-cloud" | "pop-green" | "bloom-zone";
}

export interface MoveDef {
  id: MoveId;
  name: string;
  description: string;
  startup: number;
  active: number;
  recovery: number;
  /** Earliest frame on hit from which a cancel/jump is permitted (0 = none) */
  cancelOnHitFrame?: number;
  landingLag?: number;
  /** Optional velocity burst applied during startup/active */
  impulseFrame?: number;
  impulseVx?: number;
  impulseVy?: number;
  setVelocity?: boolean;
  invulnStart?: number;
  invulnEnd?: number;
  superArmorHits?: number;
  counterWindow?: [number, number];
  reflectWindow?: [number, number];
  multiHitEvery?: number;
  hitboxes: HitboxDef[];
  projectile?: ProjectileSpawnDef;
}

export interface FighterPalette {
  id: string;
  name: string;
  primary: string;
  secondary: string;
  accent: string;
  skin: string;
  hair: string;
  outline: string;
  aura: string;
  unlockedByDefault?: boolean;
}

export interface FighterStatsSummary {
  power: number;      // 1-10
  speed: number;      // 1-10
  range: number;      // 1-10
  recovery: number;   // 1-10
  defense: number;    // 1-10
  weightClass: "Featherweight" | "Lightweight" | "Middleweight" | "Heavyweight" | "Super Heavy";
}

export interface FighterAnatomy {
  heightScale: number;
  widthScale: number;
  headRadius: number;
  torsoW: number;
  torsoH: number;
  legLen: number;
  armLen: number;
  shoulderW: number;
}

export interface FighterDef {
  id: GrandClashFighterId;
  number: string;
  name: string;
  shortName: string;
  epithet: string;
  announcerCallout: string;
  fighterClass: string;
  difficulty: 1 | 2 | 3 | 4 | 5;
  playstyle: string;
  strengths: string[];
  weaknesses: string[];
  uniqueName: string;
  uniqueSummary: string;
  ultimateName: string;
  ultimateSummary: string;
  ultimateDurationTicks: number;
  stats: FighterStatsSummary;
  // Core deterministic physics
  weight: number;            // ~72 (Chopper/Nami/Brook) -> ~122 (Franky/Jinbe)
  walkSpeed: number;
  runSpeed: number;
  dashSpeed: number;
  dashFrames: number;
  traction: number;
  airSpeed: number;
  airAccel: number;
  gravity: number;
  maxFallSpeed: number;
  fastFallSpeed: number;
  jumpVelocity: number;
  shortHopVelocity: number;
  doubleJumpVelocity: number;
  canWallJump: boolean;
  hurtboxW: number;
  hurtboxH: number;
  anatomy: FighterAnatomy;
  palettes: FighterPalette[];
  moves: Record<MoveId, MoveDef>;
}

export interface StagePlatform {
  id: string;
  x: number;
  y: number;
  w: number;
  h: number;
  passthrough: boolean;
  /** Optional dynamic motion pattern */
  motion?: {
    axis: "x" | "y" | "scaleX";
    amplitude: number;
    periodTicks: number;
    phaseOffset?: number;
  };
  destructibleHp?: number;
  iceCycle?: {
    periodTicks: number;
    activeTicks: number;
    phaseOffset: number;
  };
}

export interface StageInteractableDef {
  id: string;
  kind:
    | "marine-cannon"
    | "bubble-launcher"
    | "bubble-shield-pod"
    | "haunted-door"
    | "chandelier"
    | "vine-anchor"
    | "water-geyser";
  x: number;
  y: number;
  pairId?: string;
  direction?: 1 | -1;
}

export interface StageDef {
  id: GrandClashStageId;
  name: string;
  subtitle: string;
  announcerCue: string;
  musicTrack: string;
  themeColors: {
    skyTop: string;
    skyMid: string;
    skyBottom: string;
    accent: string;
    groundFill: string;
    groundTrim: string;
  };
  mechanicSummary: string[];
  blastZone: {
    left: number;
    right: number;
    top: number;
    bottom: number;
  };
  cameraBounds: {
    left: number;
    right: number;
    top: number;
    bottom: number;
  };
  spawns: Array<{ x: number; y: number; facing: 1 | -1 }>;
  casualPlatforms: StagePlatform[];
  competitivePlatforms: StagePlatform[];
  interactables: StageInteractableDef[];
}

export type ChopperFormId = "brain" | "heavy" | "jumping" | "guard";
export type UsoppAmmoId = "explosive" | "binding" | "smoke";
export type ZoroStanceId = "three-sword" | "one-sword";

export interface FighterRuntimeState {
  slot: number; // 0..3
  playerId: string;
  username: string;
  title: string;
  fighterId: GrandClashFighterId;
  paletteIndex: number;
  team: number; // 0 = FFA, 1..4 = team
  isBot: boolean;
  botDifficulty: AiDifficulty;
  connected: boolean;

  // Spatial & physics
  x: number;
  y: number;
  vx: number;
  vy: number;
  facing: 1 | -1;
  grounded: boolean;
  platformId: string | null;
  jumpsRemaining: number;
  airDodgeUsed: boolean;
  recoveryUsed: boolean;
  fastFalling: boolean;
  ledgeId: string | null;
  ledgeTicks: number;
  vineId: string | null;
  vineAngle: number;
  vineAngularVel: number;

  // Damage, stocks, shield, meters
  damage: number;
  stocks: number;
  eliminated: boolean;
  shieldHp: number; // 0..100
  shielding: boolean;
  shieldTiltX: number;
  shieldTiltY: number;
  parryWindowTicks: number;
  willpower: number; // 0..100
  ultimateReadyAnnounced: boolean;

  // State machine & frame counters
  anim: AnimStateId;
  stateTicks: number;
  activeMove: MoveId | null;
  moveFrame: number;
  moveHitTargets: number[];
  hitstopTicks: number;
  hitstunTicks: number;
  invulnTicks: number;
  respawnTicks: number;
  grabTargetSlot: number | null;
  grabbedBySlot: number | null;
  grabEscapeProgress: number;
  dropThroughTicks: number;

  // Input edge tracking & buffer
  prevButtons: number;
  bufferedAction: {
    action: "jump" | "light" | "heavy" | "special" | "unique" | "dodge" | "grab" | "ultimate" | "taunt";
    aimX: number;
    aimY: number;
    ttl: number;
  } | null;

  // Stale-move queue & combo tracking
  staleQueue: MoveId[];
  comboCounter: number;
  comboTimer: number;
  lastHitBySlot: number | null;
  inactivityTicks: number;

  // Held environmental item
  heldItem: GrandClashItemId | null;
  bubbleShieldHits: number;
  seastoneTicks: number;
  colaBoostTicks: number;
  denDenRevealTicks: number;
  impactDialStored: number;

  // Unique Fighter Mechanics State
  uniqueCooldownTicks: number;
  rubberBalloonTicks: number;
  zoroStance: ZoroStanceId;
  usoppAmmo: UsoppAmmoId;
  sanjiMomentum: number; // 0..5
  sanjiMomentumTicks: number;
  sanjiLastMoves: MoveId[];
  chopperForm: ChopperFormId;
  chopperFormTicks: number;
  frankyCola: number; // 0..100
  brookSoulAnchor: { x: number; y: number; ticks: number } | null;
  jinbeFlow: number; // 0..3
  jinbePassiveTicks: number;

  // Match telemetry for Results & Mastery
  stats: {
    kos: number;
    falls: number;
    selfDestructs: number;
    damageDealt: number;
    damageTaken: number;
    longestCombo: number;
    recoveries: number;
    perfectBlocks: number;
    ultimatesLanded: number;
    stageInteractions: number;
    uniqueUses: number;
  };
}

export interface ActiveProjectile {
  id: number;
  ownerSlot: number;
  team: number;
  kind: ProjectileSpawnDef["kind"];
  x: number;
  y: number;
  vx: number;
  vy: number;
  gravity: number;
  radius: number;
  ttl: number;
  damage: number;
  baseKnockback: number;
  knockbackGrowth: number;
  angleDeg: number;
  element: HitboxDef["element"];
  piercing: boolean;
  bounces: boolean;
  placesTrap?: ProjectileSpawnDef["placesTrap"];
  reflectedCount: number;
}

export interface ActiveStageHazardOrZone {
  id: number;
  ownerSlot: number | null;
  kind:
    | "weather-cloud"
    | "pop-green"
    | "bloom-zone"
    | "smoke-cloud"
    | "seastone-field"
    | "bombardment-target"
    | "falling-debris"
    | "wind-current"
    | "ocean-current"
    | "zombie-hands"
    | "falling-chandelier"
    | "ghost-platform"
    | "eruption-rain";
  x: number;
  y: number;
  w: number;
  h: number;
  vx: number;
  vy: number;
  ttl: number;
  warmupTicks: number;
  charged?: boolean;
  triggered?: boolean;
}

export interface SpawnedStageItem {
  id: number;
  kind: GrandClashItemId;
  x: number;
  y: number;
  vx: number;
  vy: number;
  grounded: boolean;
  thrownBySlot: number | null;
  ttl: number;
}

export interface DynamicPlatformState {
  id: string;
  x: number;
  y: number;
  w: number;
  h: number;
  passthrough: boolean;
  active: boolean;
  hp: number;
  maxHp: number;
  respawnTicks: number;
}

export interface InteractableRuntimeState {
  id: string;
  kind: StageInteractableDef["kind"];
  x: number;
  y: number;
  ammo: number;
  cooldownTicks: number;
  activatingSlot: number | null;
  activationTicks: number;
  pairId?: string;
  direction?: 1 | -1;
}

export interface CombatVisualEvent {
  tick: number;
  kind:
    | "hit"
    | "parry"
    | "shield-hit"
    | "shield-break"
    | "clash"
    | "ko"
    | "jump"
    | "double-jump"
    | "land"
    | "dodge"
    | "ledge-grab"
    | "item-pickup"
    | "explosion"
    | "lightning"
    | "teleport"
    | "splash"
    | "tremor"
    | "announcer";
  x: number;
  y: number;
  angleDeg?: number;
  power?: number;
  element?: HitboxDef["element"];
  slot?: number;
  cue?: string;
  label?: string;
}

export interface ActiveUltimateCinematic {
  attackerSlot: number;
  victimSlots: number[];
  fighterId: GrandClashFighterId;
  ultimateName: string;
  tick: number;
  durationTicks: number;
  originX: number;
  originY: number;
  facing: 1 | -1;
}

export interface MatchRules {
  mode: GameModeId;
  stocks: number;
  durationSeconds: number;
  competitiveStage: boolean;
  hazardsEnabled: boolean;
  itemsEnabled: boolean;
  itemSpawnRate: "low" | "medium" | "high";
  ultimatesEnabled: boolean;
  teamsEnabled: boolean;
  damageMultiplier: number;
  knockbackMultiplier: number;
  infiniteWillpower?: boolean;
}

export interface MatchState {
  matchId: string;
  seed: number;
  rngState: number;
  tick: number;
  phase: "intro" | "countdown" | "fighting" | "cinematic" | "sudden-death" | "finished";
  phaseTicks: number;
  remainingTicks: number;
  suddenDeathShrink: number; // 0..1 shrinks blast zones during Sudden Death
  stageId: GrandClashStageId;
  rules: MatchRules;
  fighters: FighterRuntimeState[];
  platforms: DynamicPlatformState[];
  interactables: InteractableRuntimeState[];
  projectiles: ActiveProjectile[];
  zones: ActiveStageHazardOrZone[];
  items: SpawnedStageItem[];
  cinematic: ActiveUltimateCinematic | null;
  nextEntityId: number;
  firstKoDone: boolean;
  recentKoTicks: number[];
  thirtySecAnnounced: boolean;
  winnerSlots: number[];
  finishReason: "stocks" | "timeout" | "sudden-death" | "forfeit" | null;
  events: CombatVisualEvent[];
}
