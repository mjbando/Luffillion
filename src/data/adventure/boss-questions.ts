import type { AdventureArc } from './levels';

// Closed, time-specific sets keep the answers fair and avoid future manga changes.
// Sources: https://onepiece.fandom.com/wiki/One_Piece_(Manga) (East Blue overview)
// and https://onepiece.fandom.com/wiki/Straw_Hat_Pirates (Monster Trio).
export interface BossQuestion { id:string; arc:AdventureArc; prompt:string; entries:string[]; depth:1 }
export const BOSS_QUESTIONS:BossQuestion[] = [
  {id:'boss-east-blue-crew',arc:'loguetown',depth:1,prompt:'Name three members of the Straw Hat crew when they first entered the Grand Line.',entries:['Monkey D. Luffy|Luffy','Roronoa Zoro|Zoro|Roronoa Zolo|Zolo','Nami','Usopp|Ussop','Sanji|Vinsmoke Sanji']},
  {id:'boss-monster-trio',arc:'loguetown',depth:1,prompt:'Name the three Straw Hats known as the Monster Trio.',entries:['Monkey D. Luffy|Luffy','Roronoa Zoro|Zoro|Roronoa Zolo|Zolo','Sanji|Vinsmoke Sanji']},
  // Chapter 585: https://onepiece.fandom.com/wiki/Chapter_585
  {id:'boss-sworn-brothers',arc:'post-war',depth:1,prompt:'Name the three childhood friends who shared sake cups and became sworn brothers.',entries:['Monkey D. Luffy|Luffy','Portgas D. Ace|Ace','Sabo']},
  // Chapter 319: https://onepiece.fandom.com/wiki/Chapter_319
  {id:'boss-marineford-admirals',arc:'marineford',depth:1,prompt:'Name the three Marine Admirals serving during the Marineford war.',entries:['Akainu|Sakazuki','Aokiji|Kuzan','Kizaru|Borsalino']},
];
export function bossQuestion(id:string) { return BOSS_QUESTIONS.find(question=>question.id===id); }

// Avoid introducing later story characters in the earliest sagas.
export function bossQuestionsForLevel(level:number) { return level<60?BOSS_QUESTIONS.slice(0,2):BOSS_QUESTIONS; }
