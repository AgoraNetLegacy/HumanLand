import { test } from 'node:test';
import assert from 'node:assert/strict';
import { networkConfig,resolveNetworkConfig } from '../network/config.mjs';
test('network configuration refuses mainnet, missing settings and ambiguous wallet secrets',()=>{
 for(const n of [undefined,'mainnet',''])assert.throws(()=>networkConfig({HUMANLAND_MIDNIGHT_NETWORK:n}));
 assert.throws(()=>networkConfig({HUMANLAND_MIDNIGHT_NETWORK:'preprod'}));
 assert.throws(()=>networkConfig({HUMANLAND_MIDNIGHT_NETWORK:'preprod',BLOCKFROST_PROJECT_ID:'example',MIDNIGHT_PREPROD_ALICE_SEED:'a'.repeat(64),MIDNIGHT_PREPROD_ALICE_MNEMONIC:'words'}));
});
test('the selected testnet reads only its own local wallet when no explicit secret is set',async()=>{
 const requested=[];const read=async network=>{requested.push(network);return 'a'.repeat(64)};
 const result=await resolveNetworkConfig({HUMANLAND_MIDNIGHT_NETWORK:'preview'},read);
 assert.equal(result.networkId,'preview');assert.deepEqual(requested,['preview']);
 await resolveNetworkConfig({HUMANLAND_MIDNIGHT_NETWORK:'preview',MIDNIGHT_PREVIEW_ALICE_SEED:'b'.repeat(64)},read);
 assert.deepEqual(requested,['preview']);
 await assert.rejects(()=>resolveNetworkConfig({HUMANLAND_MIDNIGHT_NETWORK:'mainnet'},read));
 assert.deepEqual(requested,['preview']);
});
test('local, Preview, and Preprod use a loopback proof server and the expected network',()=>{
 const local=networkConfig({HUMANLAND_MIDNIGHT_NETWORK:'local'});assert.equal(local.networkId,'undeployed');assert.equal(local.proofServer,'http://127.0.0.1:6300');
 const preview=networkConfig({HUMANLAND_MIDNIGHT_NETWORK:'preview',MIDNIGHT_PREVIEW_ALICE_SEED:'a'.repeat(64)});
 assert.equal(preview.networkId,'preview');assert.equal(preview.proofServer,'http://127.0.0.1:6300');assert.ok(preview.indexer.startsWith('https://indexer.preview.midnight.network/'));
 const preprod=networkConfig({HUMANLAND_MIDNIGHT_NETWORK:'preprod',BLOCKFROST_PROJECT_ID:'test-project',MIDNIGHT_PREPROD_ALICE_SEED:'a'.repeat(64)});
 assert.equal(preprod.networkId,'preprod');assert.equal(preprod.proofServer,'http://127.0.0.1:6300');assert.ok(preprod.indexer.startsWith('https://midnight-preprod.blockfrost.io/'));
});
