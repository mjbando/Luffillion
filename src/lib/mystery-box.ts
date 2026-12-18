import { TOURNAMENT_EXCLUSIVE_CHARACTER_IDS } from '@/data/chest-characters';
import type { CharacterId } from '@/data/playable-characters';
import { CHARACTER_POOLS, type TreasureRarity } from './treasure';

/** Characters that must never drop from Mystery Boxes (Battle Pass, creator, starter, and Colosseum Top 3 exclusives). */
export const MYSTERY_BOX_EXCLUDED_CHARACTER_IDS: ReadonlySet<string> = new Set([
  'davy-jones',
  'maccus',
  'koleniko',
  'zunesha',
  'emet',
  'beast-luffy',
  'nika',
  'gear-6',
  'luffy',
  'afro-luffy',
  ...TOURNAMENT_EXCLUSIVE_CHARACTER_IDS,
]);

export function eligibleMysteryCharacterPool(rarity: TreasureRarity): CharacterId[] {
  return CHARACTER_POOLS[rarity].filter(
    (id) => !MYSTERY_BOX_EXCLUDED_CHARACTER_IDS.has(id) && !TOURNAMENT_EXCLUSIVE_CHARACTER_IDS.has(id),
  );
}

// Berry odds stay exact. Other original weights (78%) are scaled to 82%.
// 780,000 tickets preserves the requested proportional scaling without rounding.
export const MYSTERY_BOX_TICKETS = 780_000;
export type MysteryOption = { kind:'character'|'chest'|'berries'|'hint_token'|'double_xp'|'double_rp'; rarity:TreasureRarity; amount?:number; weight:number };
const scaled = (weight:number) => weight * 82;
export const MYSTERY_OPTIONS: readonly MysteryOption[] = [
  {kind:'character',rarity:'mythic',weight:scaled(25)},
  {kind:'chest',rarity:'mythic',weight:scaled(25)},
  {kind:'double_rp',rarity:'mythic',amount:1,weight:scaled(50)},
  {kind:'character',rarity:'legendary',weight:scaled(500)},
  {kind:'chest',rarity:'legendary',weight:scaled(500)},
  {kind:'double_xp',rarity:'legendary',amount:1,weight:scaled(250)},
  {kind:'hint_token',rarity:'legendary',amount:3,weight:scaled(250)},
  {kind:'hint_token',rarity:'rare',amount:2,weight:scaled(750)},
  {kind:'hint_token',rarity:'common',amount:1,weight:scaled(1500)},
  {kind:'chest',rarity:'epic',weight:scaled(1000)},
  {kind:'character',rarity:'epic',weight:scaled(1000)},
  {kind:'chest',rarity:'rare',weight:scaled(1000)},
  {kind:'character',rarity:'rare',weight:scaled(500)},
  {kind:'chest',rarity:'uncommon',weight:scaled(250)},
  {kind:'character',rarity:'uncommon',weight:scaled(100)},
  {kind:'chest',rarity:'common',weight:scaled(50)},
  {kind:'character',rarity:'common',weight:scaled(50)},
  {kind:'berries',rarity:'common',amount:100,weight:39_000},
  {kind:'berries',rarity:'uncommon',amount:250,weight:58_500},
  {kind:'berries',rarity:'rare',amount:500,weight:39_000},
  {kind:'berries',rarity:'legendary',amount:1000,weight:3_900},
];
export function mysteryOption(ticket:number): MysteryOption {
  if(!Number.isInteger(ticket)||ticket<0||ticket>=MYSTERY_BOX_TICKETS) throw new RangeError('Invalid Mystery Box ticket');
  for(const option of MYSTERY_OPTIONS){if(ticket<option.weight)return option;ticket-=option.weight;}
  throw new Error('Mystery Box odds do not total 100%');
}
