import { INPUT_BITS, type PlayerInputFrame } from "../types";

export interface KeyBindings {
  left: string;
  right: string;
  up: string;
  down: string;
  jump: string;
  light: string;
  heavy: string;
  special: string;
  unique: string;
  block: string;
  dodge: string;
  grab: string;
  ultimate: string;
  taunt: string;
  pickup: string;
}

export const DEFAULT_P1_BINDINGS: KeyBindings = {
  left: "KeyA",
  right: "KeyD",
  up: "KeyW",
  down: "KeyS",
  jump: "Space",
  light: "KeyJ",
  heavy: "KeyK",
  special: "KeyL",
  unique: "KeyU",
  block: "KeyI",
  dodge: "ShiftLeft",
  grab: "KeyO",
  ultimate: "KeyP",
  taunt: "KeyT",
  pickup: "KeyE",
};

export const DEFAULT_P2_BINDINGS: KeyBindings = {
  left: "ArrowLeft",
  right: "ArrowRight",
  up: "ArrowUp",
  down: "ArrowDown",
  jump: "Numpad0",
  light: "Numpad1",
  heavy: "Numpad2",
  special: "Numpad3",
  unique: "Numpad4",
  block: "Numpad5",
  dodge: "ShiftRight",
  grab: "Numpad6",
  ultimate: "Enter",
  taunt: "Backslash",
  pickup: "Period",
};

export interface MobileControlsConfig {
  scale: number;     // 0.75 .. 1.35
  opacity: number;   // 0.35 .. 1.0
  offsetY: number;   // 0 .. 80 px from bottom
}

export const DEFAULT_MOBILE_CONTROLS: MobileControlsConfig = {
  scale: 1.0,
  opacity: 0.82,
  offsetY: 16,
};

export interface GrandClashSettings {
  p1Bindings: KeyBindings;
  p2Bindings: KeyBindings;
  gamepadDeadzone: number; // 0.12 .. 0.45
  tapJump: boolean;
  mobileControls: MobileControlsConfig;
  reducedMotion: boolean;
  reducedFlashing: boolean;
  volumes: {
    master: number;
    announcer: number;
    music: number;
    sfx: number;
    ambience: number;
  };
}

export const DEFAULT_SETTINGS: GrandClashSettings = {
  p1Bindings: { ...DEFAULT_P1_BINDINGS },
  p2Bindings: { ...DEFAULT_P2_BINDINGS },
  gamepadDeadzone: 0.2,
  tapJump: false,
  mobileControls: { ...DEFAULT_MOBILE_CONTROLS },
  reducedMotion: false,
  reducedFlashing: false,
  volumes: {
    master: 0.85,
    announcer: 0.95,
    music: 0.65,
    sfx: 0.85,
    ambience: 0.6,
  },
};

const SETTINGS_STORAGE_KEY = "luffillion_grand_clash_settings_v1";

export function loadGrandClashSettings(): GrandClashSettings {
  if (typeof window === "undefined") return structuredClone(DEFAULT_SETTINGS);
  try {
    const raw = window.localStorage.getItem(SETTINGS_STORAGE_KEY);
    if (!raw) return structuredClone(DEFAULT_SETTINGS);
    const parsed = JSON.parse(raw) as Partial<GrandClashSettings>;
    return {
      ...structuredClone(DEFAULT_SETTINGS),
      ...parsed,
      p1Bindings: { ...DEFAULT_P1_BINDINGS, ...(parsed.p1Bindings ?? {}) },
      p2Bindings: { ...DEFAULT_P2_BINDINGS, ...(parsed.p2Bindings ?? {}) },
      mobileControls: { ...DEFAULT_MOBILE_CONTROLS, ...(parsed.mobileControls ?? {}) },
      volumes: { ...DEFAULT_SETTINGS.volumes, ...(parsed.volumes ?? {}) },
    };
  } catch {
    return structuredClone(DEFAULT_SETTINGS);
  }
}

export function saveGrandClashSettings(settings: GrandClashSettings): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(SETTINGS_STORAGE_KEY, JSON.stringify(settings));
  } catch {
    /* ignore storage quota */
  }
}

export interface VirtualTouchInput {
  aimX: number;
  aimY: number;
  buttons: number;
}

export class GrandClashInputManager {
  private heldCodes = new Set<string>();
  public touch: VirtualTouchInput = { aimX: 0, aimY: 0, buttons: 0 };
  public onPauseToggle?: () => void;
  private boundDown: (e: KeyboardEvent) => void;
  private boundUp: (e: KeyboardEvent) => void;
  private boundBlur: () => void;

  constructor(private getSettings: () => GrandClashSettings) {
    this.boundDown = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement || e.target instanceof HTMLSelectElement || (e.target instanceof HTMLElement && e.target.isContentEditable)) {
        return;
      }
      if (e.code === "Escape") {
        e.preventDefault();
        if (!e.repeat) this.onPauseToggle?.();
        return;
      }
      const s = this.getSettings();
      const gameKeys = new Set([...Object.values(s.p1Bindings), ...Object.values(s.p2Bindings)]);
      if (gameKeys.has(e.code)) {
        e.preventDefault();
      }
      this.heldCodes.add(e.code);
    };
    this.boundUp = (e: KeyboardEvent) => {
      this.heldCodes.delete(e.code);
    };
    this.boundBlur = () => {
      this.heldCodes.clear();
      this.touch = { aimX: 0, aimY: 0, buttons: 0 };
    };
  }

  attach(): void {
    if (typeof window === "undefined") return;
    window.addEventListener("keydown", this.boundDown, { passive: false });
    window.addEventListener("keyup", this.boundUp);
    window.addEventListener("blur", this.boundBlur);
  }

  detach(): void {
    if (typeof window === "undefined") return;
    window.removeEventListener("keydown", this.boundDown);
    window.removeEventListener("keyup", this.boundUp);
    window.removeEventListener("blur", this.boundBlur);
    this.heldCodes.clear();
    this.touch = { aimX: 0, aimY: 0, buttons: 0 };
  }

  samplePlayerInput(localIndex: number): PlayerInputFrame {
    const settings = this.getSettings();
    const bind = localIndex === 0 ? settings.p1Bindings : localIndex === 1 ? settings.p2Bindings : null;

    let buttons = 0;
    let aimX = 0;
    let aimY = 0;

    if (bind) {
      const left = this.heldCodes.has(bind.left);
      const right = this.heldCodes.has(bind.right);
      const up = this.heldCodes.has(bind.up);
      const down = this.heldCodes.has(bind.down);

      if (left) {
        buttons |= INPUT_BITS.LEFT;
        aimX -= 100;
      }
      if (right) {
        buttons |= INPUT_BITS.RIGHT;
        aimX += 100;
      }
      if (up) {
        buttons |= INPUT_BITS.UP;
        aimY -= 100;
        if (settings.tapJump) buttons |= INPUT_BITS.JUMP;
      }
      if (down) {
        buttons |= INPUT_BITS.DOWN;
        aimY += 100;
      }
      if (this.heldCodes.has(bind.jump)) buttons |= INPUT_BITS.JUMP;
      if (this.heldCodes.has(bind.light)) buttons |= INPUT_BITS.LIGHT;
      if (this.heldCodes.has(bind.heavy)) buttons |= INPUT_BITS.HEAVY;
      if (this.heldCodes.has(bind.special)) buttons |= INPUT_BITS.SPECIAL;
      if (this.heldCodes.has(bind.unique)) buttons |= INPUT_BITS.UNIQUE;
      if (this.heldCodes.has(bind.block)) buttons |= INPUT_BITS.BLOCK;
      if (this.heldCodes.has(bind.dodge)) buttons |= INPUT_BITS.DODGE;
      if (this.heldCodes.has(bind.grab)) buttons |= INPUT_BITS.GRAB;
      if (this.heldCodes.has(bind.ultimate)) buttons |= INPUT_BITS.ULTIMATE;
      if (this.heldCodes.has(bind.taunt)) buttons |= INPUT_BITS.TAUNT;
      if (this.heldCodes.has(bind.pickup)) buttons |= INPUT_BITS.PICKUP;
    }

    // Merge Touch controls for Player 1
    if (localIndex === 0 && (this.touch.buttons !== 0 || this.touch.aimX !== 0 || this.touch.aimY !== 0)) {
      buttons |= this.touch.buttons;
      if (this.touch.aimX !== 0) aimX = this.touch.aimX;
      if (this.touch.aimY !== 0) aimY = this.touch.aimY;
      if (aimX < -35) buttons |= INPUT_BITS.LEFT;
      if (aimX > 35) buttons |= INPUT_BITS.RIGHT;
      if (aimY < -35) buttons |= INPUT_BITS.UP;
      if (aimY > 35) buttons |= INPUT_BITS.DOWN;
    }

    // Merge HTML5 Gamepad for matching controller slot
    if (typeof navigator !== "undefined" && navigator.getGamepads) {
      const pads = navigator.getGamepads();
      const pad = pads[localIndex];
      if (pad && pad.connected) {
        const dz = settings.gamepadDeadzone;
        const gx = Math.abs(pad.axes[0] ?? 0) > dz ? (pad.axes[0] ?? 0) : 0;
        const gy = Math.abs(pad.axes[1] ?? 0) > dz ? (pad.axes[1] ?? 0) : 0;
        if (gx !== 0) {
          aimX = Math.round(gx * 100);
          if (gx < -dz) buttons |= INPUT_BITS.LEFT;
          if (gx > dz) buttons |= INPUT_BITS.RIGHT;
        }
        if (gy !== 0) {
          aimY = Math.round(gy * 100);
          if (gy < -dz) {
            buttons |= INPUT_BITS.UP;
            if (settings.tapJump && gy < -0.65) buttons |= INPUT_BITS.JUMP;
          }
          if (gy > dz) buttons |= INPUT_BITS.DOWN;
        }
        // D-pad
        if (pad.buttons[14]?.pressed) { buttons |= INPUT_BITS.LEFT; aimX = -100; }
        if (pad.buttons[15]?.pressed) { buttons |= INPUT_BITS.RIGHT; aimX = 100; }
        if (pad.buttons[12]?.pressed) { buttons |= INPUT_BITS.UP; aimY = -100; }
        if (pad.buttons[13]?.pressed) { buttons |= INPUT_BITS.DOWN; aimY = 100; }

        // Standard face & shoulder layout (Smash/Brawlhalla inspired):
        // A/Cross(0) or Y(3) = Jump, X/Square(2) = Light, B/Circle(1) = Special, R1(5) = Heavy, L1(4) = Unique,
        // LT(6) = Dodge, RT(7) = Shield/Block, R2+L2 or R3(11) = Ultimate, Select/Back(8) = Taunt, Y/L3 = Grab
        if (pad.buttons[0]?.pressed || pad.buttons[3]?.pressed) buttons |= INPUT_BITS.JUMP;
        if (pad.buttons[2]?.pressed) buttons |= INPUT_BITS.LIGHT;
        if (pad.buttons[1]?.pressed) buttons |= INPUT_BITS.SPECIAL;
        if (pad.buttons[5]?.pressed) buttons |= INPUT_BITS.HEAVY;
        if (pad.buttons[4]?.pressed) buttons |= INPUT_BITS.UNIQUE;
        if (pad.buttons[7]?.pressed) buttons |= INPUT_BITS.BLOCK;
        if (pad.buttons[6]?.pressed) buttons |= INPUT_BITS.DODGE;
        if (pad.buttons[10]?.pressed) buttons |= INPUT_BITS.GRAB;
        if (pad.buttons[11]?.pressed || (pad.buttons[4]?.pressed && pad.buttons[5]?.pressed)) {
          buttons |= INPUT_BITS.ULTIMATE;
        }
        if (pad.buttons[8]?.pressed) buttons |= INPUT_BITS.TAUNT;
      }
    }

    return {
      buttons,
      aimX: Math.max(-100, Math.min(100, aimX)),
      aimY: Math.max(-100, Math.min(100, aimY)),
    };
  }
}
