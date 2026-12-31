import { test } from 'node:test';
import { existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import assert from 'node:assert/strict';
import { checkSdkArtifacts,publicReceipt } from '../network/run.mjs';
const manifest=fileURLToPath(new URL('../managed/fictional-turn/compiler/contract-manifest.json',import.meta.url));
test('official SDK loads the compiled fictional contract and checks its artifacts',{skip:process.env.HUMANLAND_REQUIRE_ARTIFACTS!=='1'&&!existsSync(manifest)},async()=>{await checkSdkArtifacts()});
test('the network receipt exporter includes only selected public finalized fields',()=>{
 const result=publicReceipt({public:{status:'SucceedEntirely',txId:'fictional-transaction',blockHeight:123,other:'not exported'},private:{secret:'never export'}});
 assert.deepEqual(result,{status:'SucceedEntirely',txId:'fictional-transaction',blockHeight:123});
 assert.throws(()=>publicReceipt({public:{status:'FailEntirely',txId:'bad',blockHeight:1}}));
 assert.throws(()=>publicReceipt({public:{status:'SucceedEntirely',txId:'missing-height'}}));
});
