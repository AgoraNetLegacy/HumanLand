import { test } from 'node:test';
import assert from 'node:assert/strict';
import { exerciseFictionalTurns } from '../network/exercise.mjs';
function fakeAdapter(){let n=0;const rounds=new Map();return {
 async deploy(){const address=`contract-${++n}`;rounds.set(address,new Set());return {address,public:{address}}},
 async call(address,who){const used=rounds.get(address);if(who==='outsider')throw Error('credential not admitted');if(used.has(who))throw Error('turn already used');used.add(who);return {confirmation:'simulated'}},
 async spentCount(address){return BigInt(rounds.get(address).size)}
}}
test('the fictional network exercise tests a duplicate, outsider, peer and next round',async()=>{
 const events=await exerciseFictionalTurns(fakeAdapter());assert.deepEqual(events.map(e=>e.step),['deploy-round-1','alice-first','alice-repeat','outsider','ben-first','deploy-round-2','alice-next-round']);
 assert.ok(events.filter(e=>e.outcome).every(e=>e.outcome==='rejected-before-confirmation'));
});
test('the exercise fails if a network error is mistaken for an expected rejection',async()=>{
 const a=fakeAdapter(),real=a.call;let alice=0;a.call=async(address,who)=>{if(who==='alice'&&++alice===2)throw Error('network unavailable');return real(address,who)};
 await assert.rejects(()=>exerciseFictionalTurns(a),/Unexpected failure during alice-repeat/);
});
