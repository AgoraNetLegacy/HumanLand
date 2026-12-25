import {test} from 'node:test';
import assert from 'node:assert/strict';
import {examples,assess,comparison} from './archive.mjs';
import {publicKey,chain,checkSnapshot} from '../../lib/issues/checkpoints.ts';

const fixture=await examples();
const {one,two,fork,key,bundle}=fixture;
const pin={address:"a".repeat(64),publisher:"b".repeat(64)};
const state={...pin,network:"undeployed",sequence:2,digest:two.digest};

test("an old retained checkpoint permits either signed successor",()=>{
  const rows=comparison(fixture,pin,state);
  assert.equal(rows[1].savedFirst,rows[2].savedFirst);
  assert.match(rows[2].savedLatest,/Conflicting/);
  assert.deepEqual(rows.map(r=>r.indexed),["newer checkpoint known","matches","conflict"]);
});
test("unavailable, delayed and unrelated views never confirm the successor",()=>{
  assert.equal(assess(two,pin,null),"unavailable");
  assert.equal(assess(two,pin,{...state,sequence:1,digest:one.digest}),"pending");
  for(const change of [{network:"preview"},{address:pin.publisher},{publisher:pin.address},{sequence:0},{digest:null}])
    assert.equal(assess(two,pin,{...state,...change}),"untrusted");
  assert.equal(assess(two,pin,{...state,digest:fork.digest}),"conflict");
});
test("verify the content and publisher separately from the checkpoint",async()=>{
  const pub=await publicKey(key);
  await checkSnapshot(bundle,await chain(two.releases,pub));
  await assert.rejects(checkSnapshot(bundle,fork));
  const changed=structuredClone(two.releases);
  changed[1].signature="0".repeat(128);
  await assert.rejects(chain(changed,pub));
  const missing=structuredClone(bundle);
  missing.histories.pop();
  await assert.rejects(checkSnapshot(missing,two));
});
