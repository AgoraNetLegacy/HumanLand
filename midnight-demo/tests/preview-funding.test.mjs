import { test } from 'node:test';
import assert from 'node:assert/strict';
import { waitForPositiveBalance } from '../network/wait-for-preview.mjs';
test('funding wait proceeds only after a positive balance',async()=>{
 let clock=0,calls=0;await waitForPositiveBalance(async()=>++calls===3?1n:0n,{timeoutMs:100,pollMs:10,now:()=>clock,delay:async ms=>{clock+=ms}});
 assert.equal(calls,3);assert.equal(clock,20);
});
test('funding wait fails when the deadline passes',async()=>{
 let clock=0;await assert.rejects(()=>waitForPositiveBalance(async()=>0n,{timeoutMs:20,pollMs:10,now:()=>clock,delay:async ms=>{clock+=ms}}),/not observed/);
});
