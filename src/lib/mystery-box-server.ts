import { randomInt } from 'node:crypto';
import { eq, sql } from 'drizzle-orm';
import type { db } from '@/db';
import { achievementUnlocks, captainProgression, characterUnlocks, rewardChests } from '@/db/schema';
import { characterById } from '@/data/playable-characters';
import { rosterEntry } from '@/data/roster';
import type { MysteryBoxRoll } from '@/data/battle-pass';
import { CHARACTER_POOLS } from './treasure';
import { creditCoins } from './currency-server';
import { UPDATE_LIVE } from './release';
import { mysteryOption, MYSTERY_BOX_TICKETS } from './mystery-box';

type Tx = Parameters<Parameters<typeof db.transaction>[0]>[0];
const excluded = new Set(['davy-jones','maccus','koleniko','gear-6','luffy']);

/** Called while the account row is locked. The caller stores the result atomically. */
export async function rollMysteryBoxReward(tx:Tx, accountId:string, ref:string, ticket=randomInt(MYSTERY_BOX_TICKETS)):Promise<MysteryBoxRoll> {
  const option=mysteryOption(ticket);
  const title=option.rarity[0].toUpperCase()+option.rarity.slice(1);
  if(option.kind==='character') {
    const ownedRows=await tx.select({id:characterUnlocks.characterId}).from(characterUnlocks).where(eq(characterUnlocks.accountId,accountId));
    const achievements=await tx.select({id:achievementUnlocks.achievementId}).from(achievementUnlocks).where(eq(achievementUnlocks.accountId,accountId));
    const owned=new Set(ownedRows.map(r=>r.id)), earned=new Set(achievements.map(r=>r.id));
    const candidates=CHARACTER_POOLS[option.rarity].filter(id=>!excluded.has(id)&&!owned.has(id)&&!(rosterEntry(id)?.legacyAchievementId && earned.has(rosterEntry(id)!.legacyAchievementId!)));
    if(candidates.length) {
      const picked=candidates[randomInt(candidates.length)];
      await tx.insert(characterUnlocks).values({accountId,characterId:picked,source:'mystery_box'}).onConflictDoNothing();
      return {kind:'character',characterId:picked,label:characterById(picked).name,sublabel:`${title} Character Recruit`,rarity:option.rarity};
    }
    // Preserve the rolled rarity even when every eligible character is owned.
    await tx.insert(rewardChests).values({accountId,chestRarity:option.rarity,source:'mystery_box',ref}).onConflictDoNothing();
    return {kind:'chest',chestRarity:option.rarity,label:`${title} Chest`,sublabel:'All eligible recruits owned · sent to Unopened Chests',rarity:option.rarity};
  }
  if(option.kind==='chest') {
    await tx.insert(rewardChests).values({accountId,chestRarity:option.rarity,source:'mystery_box',ref}).onConflictDoNothing();
    return {kind:'chest',chestRarity:option.rarity,label:`${title} Chest`,sublabel:'Sent to Unopened Chests',rarity:option.rarity};
  }
  if(option.kind==='berries') {
    // Never report a paid reward if the currency ledger is disabled.
    if(!UPDATE_LIVE) throw new Error('Mystery Box berries are not available yet. Please try again later.');
    await creditCoins(tx,accountId,{source:'pass',ref:`mystery:${ref}`,amount:option.amount!});
    return {kind:'berries',amount:option.amount,label:`${option.amount!.toLocaleString()} Berries`,sublabel:'Credited to your Berry pouch',rarity:option.rarity};
  }
  await tx.insert(captainProgression).values({accountId}).onConflictDoNothing();
  if(option.kind==='hint_token') {
    await tx.update(captainProgression).set({hintTokens:sql`${captainProgression.hintTokens} + ${option.amount}`,updatedAt:new Date()}).where(eq(captainProgression.accountId,accountId));
    return {kind:'hint_token',amount:option.amount,label:`${option.amount}× Hint Token${option.amount===1?'':'s'}`,sublabel:'Suggested answers in any mode',rarity:option.rarity};
  }
  if(option.kind==='double_xp') {
    await tx.update(captainProgression).set({doubleXpTokens:sql`${captainProgression.doubleXpTokens} + 1`,updatedAt:new Date()}).where(eq(captainProgression.accountId,accountId));
    return {kind:'double_xp',amount:1,label:'2× XP Boost',sublabel:'60 minutes of double XP',rarity:option.rarity};
  }
  await tx.update(captainProgression).set({doubleRpTokens:sql`${captainProgression.doubleRpTokens} + 1`,updatedAt:new Date()}).where(eq(captainProgression.accountId,accountId));
  return {kind:'double_rp',amount:1,label:'2× RP Boost',sublabel:'30 minutes · doubles RP on Ranked wins',rarity:option.rarity};
}
