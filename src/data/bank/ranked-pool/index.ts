import type { Question } from "../../questions";
import { POOL_FIGHTS_EVENTS } from "./fights-events";
import { POOL_PLACES_SAGAS } from "./places-sagas";
import { POOL_FRUITS_TECHNIQUES } from "./fruits-techniques";
import { POOL_PEOPLE } from "./people";
import { POOL_WORLD } from "./world";
import { POOL_MISC } from "./misc";
import { POOL_EXPANSION_CREWS } from "./expansion-crews";
import { POOL_EXPANSION_BATTLES } from "./expansion-battles";
import { POOL_EXPANSION_POWERS } from "./expansion-powers";
import { POOL_EXPANSION_WORLD } from "./expansion-world";
import { POOL_EXPANSION_DEC_A } from "./expansion-dec-a";
import { POOL_EXPANSION_DEC_B } from "./expansion-dec-b";
import { POOL_EXPANSION_DEC_C } from "./expansion-dec-c";
import { POOL_EXPANSION_DEC_D } from "./expansion-dec-d";
import { POOL_EXPANSION_DEC_E } from "./expansion-dec-e";

/** Every question written for the Ranked pool (ids start with "rk-"). Not part of the Daily Voyage. */
export const RANKED_POOL_QUESTIONS: Question[] = [
  ...POOL_FIGHTS_EVENTS,
  ...POOL_PLACES_SAGAS,
  ...POOL_FRUITS_TECHNIQUES,
  ...POOL_PEOPLE,
  ...POOL_WORLD,
  ...POOL_MISC,
  ...POOL_EXPANSION_CREWS,
  ...POOL_EXPANSION_BATTLES,
  ...POOL_EXPANSION_POWERS,
  ...POOL_EXPANSION_WORLD,
  ...POOL_EXPANSION_DEC_A,
  ...POOL_EXPANSION_DEC_B,
  ...POOL_EXPANSION_DEC_C,
  ...POOL_EXPANSION_DEC_D,
  ...POOL_EXPANSION_DEC_E,
];
