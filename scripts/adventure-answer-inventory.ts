// Rebuild the inventory when the bank changes. It is not a source audit.
import { ADVENTURE_FACTS } from '../src/data/adventure/questions';
import { BOSS_QUESTIONS } from '../src/data/adventure/boss-questions';
const clean=(value:string)=>value.replace(/[\t\r\n]+/g,' ');
console.log('id\tarc\tprompt\taccepted entries and aliases\tverification');
for(const q of ADVENTURE_FACTS) console.log([q.id,q.arc,q.prompt,q.answers,'not reviewed'].map(clean).join('\t'));
for(const q of BOSS_QUESTIONS) console.log([q.id,q.arc,q.prompt,q.entries.join(' ; '),'wiki overview only; primary-source review pending'].map(clean).join('\t'));
