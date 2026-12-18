import type { GrandClashItemId } from "../types";

export interface ItemSpec {
  id: GrandClashItemId;
  name: string;
  description: string;
  throwable: boolean;
  color: string;
  accent: string;
}

export const ITEMS: Record<GrandClashItemId, ItemSpec> = {
  meat: {
    id: "meat",
    name: "Pirate Meat on the Bone",
    description: "Heals 30% accumulated damage immediately upon pickup.",
    throwable: false,
    color: "#ea580c",
    accent: "#fef3c7",
  },
  cola: {
    id: "cola",
    name: "Super Cola Bottle",
    description: "Restores ability resources, refills Franky's Cola, and boosts speed for 6s.",
    throwable: false,
    color: "#ef4444",
    accent: "#38bdf8",
  },
  "impact-dial": {
    id: "impact-dial",
    name: "Skypiea Impact Dial",
    description: "Absorbs incoming damage while held and unleashes a point-blank shockwave when thrown/used.",
    throwable: true,
    color: "#fef08a",
    accent: "#f59e0b",
  },
  "jet-dial": {
    id: "jet-dial",
    name: "Jet Dial",
    description: "Blasts the user violently in their aimed direction for explosive recovery or engage.",
    throwable: false,
    color: "#e2e8f0",
    accent: "#38bdf8",
  },
  "smoke-dial": {
    id: "smoke-dial",
    name: "Smoke Dial",
    description: "Throws a tactical smoke screen that obscures silhouettes without hiding HUD tags.",
    throwable: true,
    color: "#94a3b8",
    accent: "#cbd5e1",
  },
  cannonball: {
    id: "cannonball",
    name: "Iron Cannonball",
    description: "Heavy throwable projectile with crushing horizontal knockback.",
    throwable: true,
    color: "#334155",
    accent: "#f97316",
  },
  "den-den-mushi": {
    id: "den-den-mushi",
    name: "Scout Den Den Mushi",
    description: "Highlights upcoming stage hazards, trajectories, and +18 Willpower.",
    throwable: false,
    color: "#f472b6",
    accent: "#fde047",
  },
  "seastone-trap": {
    id: "seastone-trap",
    name: "Seastone Net",
    description: "Deploys a brief field that suppresses Special & Unique abilities for 3.5s.",
    throwable: true,
    color: "#0f766e",
    accent: "#5eead4",
  },
  "treasure-chest": {
    id: "treasure-chest",
    name: "Grand Line Chest",
    description: "Bursts open into a random item or Willpower shower!",
    throwable: true,
    color: "#d97706",
    accent: "#fde047",
  },
};

export const ITEM_LIST: ItemSpec[] = Object.values(ITEMS);
