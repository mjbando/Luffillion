import type { Pose, RunnerSprite } from "./kit";
import {
  COLOSSEUM_BARRIER_FINISHER,
  COLOSSEUM_HADOU_FINISHER,
  COLOSSEUM_HAKUBA_FINISHER,
  COLOSSEUM_KING_PUNCH_FINISHER,
  COLOSSEUM_THOR_FINISHER,
  type ColosseumGladiatorId,
  type NewColosseumBossFinisherId,
} from "@/data/colosseum-gladiators";
import { chinjaoDrillHd, chinjaoDrillRunner } from "./chinjao-drill-hd";
import { lucyFinisherSprites, lucyPortrait, lucyRunner } from "./colosseum-lucy-hd";
import {
  COLOSSEUM_BOSS_POSES,
  type ColosseumBossPose,
  bartolomeoSprites,
  burgessSprites,
  cavendishSprites,
  diamondBossFinisherSprites,
  elizabelloSprites,
} from "./colosseum-diamond-bosses-hd";
import {
  bellamyColosseumSprites,
  blueGillyColosseumSprites,
  hajrudinColosseumSprites,
  ideoColosseumSprites,
  orlumbusColosseumSprites,
  rebeccaColosseumSprites,
  saiColosseumSprites,
  suleimanColosseumSprites,
} from "./colosseum-platinum-gold-hd";
import {
  booColosseumSprites,
  dagamaColosseumSprites,
  damaskSprites,
  hackColosseumSprites,
  jeanAngoSprites,
  jeetAbdullahDuoSprites,
  rollingLoganSprites,
  spartanSprites,
} from "./colosseum-silver-bronze-hd";

export { COLOSSEUM_BOSS_POSES, type ColosseumBossPose };

const GLADIATOR_SPRITES: Record<
  ColosseumGladiatorId,
  { hd: (frame?: number, pose?: Pose) => RunnerSprite; runner: (pose: Pose) => RunnerSprite }
> = {
  // Champion
  "chinjao-drill": { hd: chinjaoDrillHd, runner: chinjaoDrillRunner },
  "colosseum-lucy": { hd: lucyPortrait, runner: lucyRunner },
  // Diamond (4 core Colosseum bosses)
  "colosseum-elizabello": elizabelloSprites,
  "colosseum-bartolomeo": bartolomeoSprites,
  "colosseum-cavendish": cavendishSprites,
  "colosseum-burgess": burgessSprites,
  // Platinum
  "colosseum-rebecca": rebeccaColosseumSprites,
  "colosseum-sai": saiColosseumSprites,
  "colosseum-hajrudin": hajrudinColosseumSprites,
  "colosseum-ideo": ideoColosseumSprites,
  // Gold
  "colosseum-bellamy": bellamyColosseumSprites,
  "colosseum-suleiman": suleimanColosseumSprites,
  "colosseum-blue-gilly": blueGillyColosseumSprites,
  "colosseum-orlumbus": orlumbusColosseumSprites,
  // Silver (with Jeet & Abdullah rendered side-by-side as one combined duo!)
  "colosseum-hack": hackColosseumSprites,
  "colosseum-boo": booColosseumSprites,
  "colosseum-jeet": jeetAbdullahDuoSprites,
  "colosseum-dagama": dagamaColosseumSprites,
  // Bronze
  "colosseum-jean-ango": jeanAngoSprites,
  "colosseum-damask": damaskSprites,
  "colosseum-logan": rollingLoganSprites,
  "colosseum-spartan": spartanSprites,
};

export function colosseumGladiatorPortrait(id: ColosseumGladiatorId, frame = 0, pose: Pose = -1): RunnerSprite {
  return GLADIATOR_SPRITES[id].hd(frame, pose);
}

export function colosseumGladiatorRunner(id: ColosseumGladiatorId, pose: Pose = -1): RunnerSprite {
  return GLADIATOR_SPRITES[id].runner(pose);
}

export function gladiatorFinisherForCharacter(id: string | null | undefined): NewColosseumBossFinisherId | null {
  switch (id) {
    case "colosseum-lucy":
      return COLOSSEUM_THOR_FINISHER;
    case "colosseum-elizabello":
      return COLOSSEUM_KING_PUNCH_FINISHER;
    case "colosseum-bartolomeo":
      return COLOSSEUM_BARRIER_FINISHER;
    case "colosseum-cavendish":
      return COLOSSEUM_HAKUBA_FINISHER;
    case "colosseum-burgess":
      return COLOSSEUM_HADOU_FINISHER;
    default:
      return null;
  }
}

export function colosseumBossFinisherFrames(finisher: NewColosseumBossFinisherId): Record<ColosseumBossPose, RunnerSprite> {
  if (finisher === COLOSSEUM_THOR_FINISHER) {
    return lucyFinisherSprites(COLOSSEUM_BOSS_POSES).bodies;
  }
  return diamondBossFinisherSprites(finisher).bodies;
}

export function colosseumBossFinisherAuraFrames(finisher: NewColosseumBossFinisherId): Record<ColosseumBossPose, RunnerSprite> {
  if (finisher === COLOSSEUM_THOR_FINISHER) {
    return lucyFinisherSprites(COLOSSEUM_BOSS_POSES).auras;
  }
  return diamondBossFinisherSprites(finisher).auras;
}
