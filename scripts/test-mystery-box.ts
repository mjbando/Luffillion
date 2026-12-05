import assert from 'node:assert/strict';
import { MYSTERY_OPTIONS, MYSTERY_BOX_TICKETS, mysteryOption } from '../src/lib/mystery-box';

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
console.log('Mystery Box exact weights, berry odds, and every ticket boundary verified.');
