import { test } from 'node:test';
import assert from 'node:assert/strict';
import { chmodSync,lstatSync,mkdtempSync,readFileSync,rmSync,symlinkSync } from 'node:fs';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { createTestWallet,readTestSeed } from '../network/test-wallet.mjs';
import { faucetAddress } from '../network/faucet-address.mjs';
test('creates a private testnet wallet without overwriting it or printing its seed',()=>{
 const dir=mkdtempSync(join(tmpdir(),'humanland-test-wallet-'));
 try{const created=createTestWallet('preview',dir),seed=readTestSeed('preview',dir);
  assert.equal(lstatSync(created.path).mode&0o777,0o600);assert.equal(faucetAddress('preview',seed),created.address);
  assert.ok(!JSON.stringify(created).includes(seed));assert.throws(()=>createTestWallet('preview',dir));assert.equal(readTestSeed('preview',dir),seed);
  assert.throws(()=>createTestWallet('mainnet',dir));assert.throws(()=>createTestWallet('local',dir));
 }finally{rmSync(dir,{recursive:true,force:true})}
});
test('rejects an exposed or symlinked seed file',()=>{
 const dir=mkdtempSync(join(tmpdir(),'humanland-test-wallet-'));
 try{const created=createTestWallet('preview',dir);chmodSync(created.path,0o644);assert.throws(()=>readTestSeed('preview',dir));
  const target=join(dir,'preprod.seed');symlinkSync(created.path,target);assert.throws(()=>readTestSeed('preprod',dir));
  assert.match(readFileSync(created.path,'utf8'),/^[a-f0-9]{64}\n$/);
 }finally{rmSync(dir,{recursive:true,force:true})}
});
