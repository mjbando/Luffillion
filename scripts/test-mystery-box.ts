import assert from 'node:assert/strict';
import { eligibleMysteryCharacterPool, MYSTERY_BOX_EXCLUDED_CHARACTER_IDS, MYSTERY_OPTIONS, MYSTERY_BOX_TICKETS, mysteryOption } from '../src/lib/mystery-box';
import { TREASURE_RARITIES } from '../src/lib/treasure';

assert.equal(MYSTERY_OPTIONS.reduce((n,o)=>n+o.weight,0),MYSTERY_BOX_TICKETS);
let ticket=0;
for(const option of MYSTERY_OPTIONS){
  assert.deepEqual(mysteryOption(ticket),option);
  assert.deepEqual(mysteryOption(ticket+option.weight-1),option);
  ticket+=option.weight;
}
for(const [amount,weight] of [[100,39000],[250,58500],[500,39000],[1000,3900]] as const)
  assert.equal(MYSTERY_OPTIONS.find(o=>o.kind==='berries'&&o.amount===amount)?.weight,weight);
assert.throws(()=>mysteryOption(-1));
assert.throws(()=>mysteryOption(MYSTERY_BOX_TICKETS));
assert.equal(MYSTERY_BOX_EXCLUDED_CHARACTER_IDS.has('afro-luffy'), true, 'Afro Luffy must never drop from Mystery Boxes');
for (const rarity of TREASURE_RARITIES) {
  assert.equal(eligibleMysteryCharacterPool(rarity).includes('afro-luffy'), false, `Afro Luffy excluded from ${rarity} Mystery Box pool`);
}
console.log('Mystery Box exact weights, berry odds, Afro Luffy exclusion, and every ticket boundary verified.');
