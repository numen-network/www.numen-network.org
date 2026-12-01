import assert from 'node:assert/strict';
import {FinalityMeter} from '../src/features/poscan/finality-meter.js';
const m=new FinalityMeter();const chain=n=>Array.from({length:7},(_,i)=>({height:BigInt(n-6+i),hash:String(n-6+i)}));
assert.equal(m.observe(chain(10),8n,0),null);
for(let i=11;i<=15;i++)m.observe(chain(i),BigInt(i-2),(i-10)*10000);
assert.equal(m.observe(chain(16),14n,60000),20);
assert.equal(m.observe(chain(17),15n,100000),null);
console.log('Finality meter tests passed');
