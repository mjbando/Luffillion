import type { AdventureArc } from './levels';

export interface BossQuestion { id:string; arc:AdventureArc; prompt:string; entries:string[]; depth:1 }
const q = (id:string, arc:AdventureArc, prompt:string, entries:string[]): BossQuestion => ({id,arc,prompt,entries,depth:1});
const crew = ['Monkey D. Luffy|Luffy','Roronoa Zoro|Zoro|Roronoa Zolo|Zolo','Nami','Usopp|Ussop','Sanji|Vinsmoke Sanji'];
const skyCrew = [...crew,'Tony Tony Chopper|Chopper','Nico Robin|Robin'];

// Keep old IDs for active attempts and history, even when no longer offered.
export const BOSS_QUESTIONS:BossQuestion[] = [
  q('boss-east-blue-crew','loguetown','Name three members of the Straw Hat crew when they first entered the Grand Line.',crew),
  q('boss-monster-trio','loguetown','Name the three Straw Hats known as the Monster Trio.',[crew[0],crew[1],crew[4]]),
  q('boss-sworn-brothers','post-war','Name the three childhood friends who shared sake cups and became sworn brothers.',['Monkey D. Luffy|Luffy|Straw Hat Luffy|Lucy|Luffytaro','Portgas D. Ace|Ace|Gol D. Ace|Fire Fist Ace','Sabo|Flame Emperor Sabo']),
  q('boss-marineford-admirals','marineford','Name the three Marine Admirals serving during the Marineford war.',['Akainu|Sakazuki|Admiral Akainu','Aokiji|Kuzan|Admiral Aokiji','Kizaru|Borsalino|Admiral Kizaru']),
  q('boss-loguetown-opponents','loguetown','Name the clown pirate, slippery pirate, and Marine captain who oppose Luffy in Loguetown.',['Buggy|Buggy the Clown|Captain Buggy|Buggy the Star Clown|Emperor Buggy|Genius Jester|Buggy D. Clown','Alvida|Iron Mace Alvida|Lady Alvida|Slip-Slip Alvida','Smoker|Captain Smoker|White Hunter|Vice Admiral Smoker']),
  q('boss-alabasta-agents','alabasta','Name Crocodile, Miss All Sunday, and the ballet-dancing Mr. 2 from Baroque Works.',['Crocodile|Sir Crocodile|Mr. 0|Mr 0','Nico Robin|Robin|Miss All Sunday|Ms. All Sunday|O-Robi|Devil Child','Bentham|Bon Clay|Bon Kurei|Mr. 2|Mr 2|Mr. 2 Bon Clay|Mr. 2 Bon Kurei']),
  q('boss-alabasta-allies','alabasta','Name Vivi, her father the king, and her duck companion in Alabasta.',['Nefertari Vivi|Vivi|Princess Vivi|Miss Wednesday|Nefertari D. Vivi|Ms. Wednesday','Nefertari Cobra|Cobra|King Cobra|Nefertari D. Cobra','Karoo|Carue']),
  q('boss-skypiea-crew','skypiea','Name three Straw Hats who reached Skypiea aboard the Going Merry.',skyCrew),
  q('boss-skypiea-people','skypiea','Name the lightning god, the Shandian warrior with a bazooka, and the former god of Skypiea.',['Enel|Eneru|God Enel','Wyper|Wiper','Gan Fall|Ganfall|Gan Forr']),
  q('boss-enies-cp9','enies-lobby','Name Lucci, the giraffe Zoan, and the bubble user of CP9 at Enies Lobby.',['Rob Lucci|Lucci','Kaku','Kalifa|Califa']),
  q('boss-enies-rescue','enies-lobby','At Enies Lobby, name the archaeologist being rescued, the CP9 chief, and the ship that saves the crew.',['Nico Robin|Robin|Miss All Sunday|O-Robi|Devil Child|Ms. All Sunday','Spandam','Going Merry|Merry']),
  q('boss-thriller-villains','thriller-bark','Name three of these Thriller Bark villains: Moria, the ghost princess, the invisible man, and the doctor.',['Gecko Moria|Moria|Gekko Moria','Perona|Ghost Princess Perona','Absalom|Absalom of the Graveyard','Dr. Hogback|Hogback|Doctor Hogback']),
  q('boss-thriller-shadows','thriller-bark','Name the skeleton musician, zombie samurai, and giant zombie who receives Luffy’s shadow in Thriller Bark.',['Brook|Soul King Brook|Soul King|Bonekichi|Dead Bones Brook','Ryuma|Shimotsuki Ryuma','Oars|Oz|Odz|Ohz']),
  q('boss-marineford-pirates','marineford','Name Luffy, his imprisoned sworn brother, and the Emperor who leads a fleet to rescue him at Marineford.',['Monkey D. Luffy|Luffy|Straw Hat Luffy|Lucy|Luffytaro','Portgas D. Ace|Ace|Gol D. Ace|Fire Fist Ace','Whitebeard|Edward Newgate|Newgate']),
  q('boss-fishman-royals','fishman-island','Name the Fish-Man Island king, his mermaid princess daughter, and his late queen.',['Neptune|King Neptune|Sea God Neptune','Shirahoshi|Princess Shirahoshi|Poseidon','Otohime|Queen Otohime']),
  q('boss-fishman-antagonists','fishman-island','Name the New Fish-Man Pirates captain, the pirate who targets Shirahoshi, and the Straw Hat captain who confronts them.',['Hody Jones|Hody','Vander Decken IX|Vander Decken|Decken','Monkey D. Luffy|Luffy|Straw Hat Luffy|Lucy|Luffytaro']),
  q('boss-dressrosa-family','dressrosa','Name the string user, toy-making officer, and stone-controlling officer of the Donquixote Family in Dressrosa.',['Donquixote Doflamingo|Doflamingo|Doffy|Joker|Heavenly Yaksha|Heavenly Demon','Sugar','Pica|Picca']),
  q('boss-dressrosa-arena','dressrosa','Name Luffy’s colosseum alias, the gladiator who is Kyros’s daughter, and the brother who wins Ace’s fruit.',['Lucy|Monkey D. Luffy|Straw Hat Luffy|Luffytaro','Rebecca','Sabo|Flame Emperor Sabo']),
  q('boss-whole-cake-family','whole-cake','Name the Emperor Big Mom, the mochi fighter Luffy battles, and Sanji’s intended bride on Whole Cake Island.',['Big Mom|Charlotte Linlin|Linlin','Charlotte Katakuri|Katakuri','Charlotte Pudding|Pudding']),
  q('boss-whole-cake-rescue','whole-cake','Name the cook being rescued, the Straw Hat captain, and the rabbit Mink who travels with them to Whole Cake Island.',['Sanji|Vinsmoke Sanji|Black Leg Sanji|Sangoro|O-Soba Mask|Stealth Black|Soba Mask|Mr. Prince','Monkey D. Luffy|Luffy|Straw Hat Luffy|Lucy|Luffytaro','Carrot']),
  // Chapter 967: Roger, Rayleigh and Oden reached the final island together.
  q('boss-laugh-tale-voyagers','laugh-tale','Name Roger, his first mate, and the Wano samurai who reached Laugh Tale with him.',['Gol D. Roger|Roger|Gold Roger|Pirate King','Silvers Rayleigh|Rayleigh|Dark King|Dark King Rayleigh','Kozuki Oden|Oden']),
  // Chapter 818: the known Road Poneglyphs were on Zou, with Kaido, and with Big Mom.
  q('boss-laugh-tale-road','laugh-tale','Three Road Poneglyph holders are revealed to the Straw Hats in the New World: name the Mink homeland island and the two Emperors who possess them.',['Zou|Mokomo Dukedom','Kaido|Kaidou|Kaido of the Beasts','Big Mom|Charlotte Linlin|Linlin']),
];
export function bossQuestion(id:string) { return BOSS_QUESTIONS.find(question=>question.id===id); }

const LEVEL_BOSS_IDS:Record<number, readonly string[]> = {
  10:['boss-east-blue-crew','boss-loguetown-opponents'],
  20:['boss-alabasta-agents','boss-alabasta-allies'],
  30:['boss-skypiea-crew','boss-skypiea-people'],
  40:['boss-enies-cp9','boss-enies-rescue'],
  50:['boss-thriller-villains','boss-thriller-shadows'],
  60:['boss-marineford-admirals','boss-marineford-pirates'],
  70:['boss-fishman-royals','boss-fishman-antagonists'],
  80:['boss-dressrosa-family','boss-dressrosa-arena'],
  90:['boss-whole-cake-family','boss-whole-cake-rescue'],
  100:['boss-laugh-tale-voyagers','boss-laugh-tale-road'],
};
export function bossQuestionsForLevel(level:number) {
  return (LEVEL_BOSS_IDS[level] ?? []).map(id => {
    const found = bossQuestion(id);
    if (!found) throw new Error(`Unknown boss question ${id}`);
    return found;
  });
}
