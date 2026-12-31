import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
test('the recorded devnet evidence states its network, scope, and actual outcomes',async()=>{
 const r=JSON.parse(await readFile(new URL('../evidence/devnet-2026-12-21.json',import.meta.url),'utf8'));
 assert.equal(r.network,'undeployed');assert.equal(r.publicNetwork,false);assert.equal(r.proofOfHumanity,false);
 assert.equal(r.events.filter(e=>e.status==='SucceedEntirely').length,5);
 assert.deepEqual(r.events.filter(e=>e.outcome==='rejected-before-confirmation').map(e=>e.step),['alice-repeat','outsider']);
 assert.ok(r.events.filter(e=>e.txId).every(e=>/^[a-f0-9]+$/.test(e.txId)&&Number.isSafeInteger(e.blockHeight)));
});
