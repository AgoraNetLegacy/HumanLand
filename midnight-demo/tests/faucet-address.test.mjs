import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { faucetAddress } from '../network/faucet-address.mjs';
const fictionalSeed='01'.repeat(32);
test('derives stable network-specific public addresses from a fictional test seed',()=>{
 const preview=faucetAddress('preview',fictionalSeed),preprod=faucetAddress('preprod',fictionalSeed);
 assert.match(preview,/^mn_addr_preview1/);assert.match(preprod,/^mn_addr_preprod1/);
 // Checked against SDK FluentWalletBuilder using this public fictional seed.
 assert.equal(preview,'mn_addr_preview13gn5semyxq8w3cd9fv0av5v4crkzcfmt7mlmvh83wwu6gtc8w3sqx482g8');
 assert.equal(faucetAddress('preview',fictionalSeed),preview);assert.notEqual(preview,preprod);
 assert.notEqual(faucetAddress('preview','02'.repeat(32)),preview);
 assert.ok(!preview.includes(fictionalSeed));
});
test('rejects mainnet, missing seeds and malformed inputs',()=>{
 assert.throws(()=>faucetAddress('mainnet',fictionalSeed));assert.throws(()=>faucetAddress('preview','not-a-seed'));assert.throws(()=>faucetAddress('preview',undefined));
});
test('the address helper refuses mnemonic mode without printing the secret',()=>{
 const sentinel='fictional words that must not appear';
 const cli=fileURLToPath(new URL('../network/faucet-address.mjs',import.meta.url));
 const result=spawnSync(process.execPath,[cli],{encoding:'utf8',env:{...process.env,HUMANLAND_MIDNIGHT_NETWORK:'preview',MIDNIGHT_PREVIEW_ALICE_MNEMONIC:sentinel}});
 assert.equal(result.status,1);assert.equal(result.stdout,'');assert.ok(!result.stderr.includes(sentinel));
});
