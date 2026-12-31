import { test } from 'node:test';
import assert from 'node:assert/strict';
import { fictionalDescriptor,scopeHex,scopeBytes,verifyScopeManifest,verifyScopeEvidence } from '../network/scope.mjs';
const descriptor=fictionalDescriptor('undeployed','fixture-instance',1);
const manifest=()=>({format:'humanland-fictional-scope-map-v1',entries:[1,2].map(round=>{const d=fictionalDescriptor('undeployed','fixture-instance',round);return {descriptor:d,scope:scopeHex(d),address:String(round).repeat(64)}})});

test('scope uses a fixed canonical namespace, independent of object key order',()=>{
 assert.equal(scopeBytes(descriptor).length,32);
 assert.equal(scopeHex(descriptor),scopeHex(Object.fromEntries(Object.entries(descriptor).reverse())));
 assert.match(scopeHex(descriptor),/^[a-f0-9]{64}$/);
});
test('changing scope boundaries changes the derived marker namespace',()=>{
 for(const [key,value] of Object.entries({network:'preview',instance:'different-instance',workshop:'different-workshop',phase:2,round:'round-2',kind:'RESPONSE',cohort:'new-cohort'}))assert.notEqual(scopeHex({...descriptor,[key]:value}),scopeHex(descriptor),key);
 assert.throws(()=>scopeHex({...descriptor,ruleVersion:2}),/Invalid/);
 assert.throws(()=>scopeHex({...descriptor,network:'mainnet'}),/Invalid/);
 assert.throws(()=>scopeHex({...descriptor,discussionText:'secret'}),/fields/);
});
test('manifest checker accepts only the two canonical fictional rounds without claiming network verification',()=>{
 assert.deepEqual(verifyScopeManifest(manifest()),{consistent:true,networkVerified:false,entries:2});
 const wrong=manifest();wrong.entries[0].scope='a'.repeat(64);
 assert.throws(()=>verifyScopeManifest(wrong),/canonical/);
 const duplicate=manifest();duplicate.entries[1].address=duplicate.entries[0].address;
 assert.throws(()=>verifyScopeManifest(duplicate),/Duplicate/);
 const altered=manifest();altered.entries[1].descriptor.instance='different-instance';altered.entries[1].scope=scopeHex(altered.entries[1].descriptor);
 assert.throws(()=>verifyScopeManifest(altered),/Unexpected/);
});

test('offline evidence checker ties transactions to scopes and detects changed addresses and replay',()=>{
 const scopeManifest=manifest(),[one,two]=scopeManifest.entries;
 let height=0;
 const accepted=(step,entry,deploy=false)=>({step,address:entry.address,...(deploy?{scope:entry.scope}:{}),status:'SucceedEntirely',txId:'tx-'+(++height),blockHeight:height});
 const evidence={network:'undeployed',fictionalCohort:true,proofOfHumanity:false,scopeManifest,events:[accepted('deploy-round-1',one,true),accepted('alice-first',one),{step:'alice-repeat',outcome:'rejected-before-confirmation'},{step:'outsider',outcome:'rejected-before-confirmation'},accepted('ben-first',one),accepted('deploy-round-2',two,true),accepted('alice-next-round',two)]};
 assert.deepEqual(verifyScopeEvidence(evidence),{consistent:true,networkVerified:false,entries:2,transactions:5});
 const bad=structuredClone(evidence);bad.events[6].address=one.address;
 assert.throws(()=>verifyScopeEvidence(bad),/mismatched/);
 const replay=structuredClone(evidence);replay.events[6].txId=replay.events[1].txId;
 assert.throws(()=>verifyScopeEvidence(replay),/mismatched/);
 const privateField=structuredClone(evidence);privateField.events[1].body='private';
 assert.throws(()=>verifyScopeEvidence(privateField),/mismatched/);
});
