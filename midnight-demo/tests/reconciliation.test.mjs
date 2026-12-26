import { test } from 'node:test';
import assert from 'node:assert/strict';
import { reconcileFictionalReceipts } from '../reconciliation.mjs';
const fixture=()=>({scope:'fictional-round-1',receipts:[{id:'r1',scope:'fictional-round-1',status:'CONFIRMED'},{id:'r2',scope:'fictional-round-1',status:'CONFIRMED'}],contributions:[{id:'c1',scope:'fictional-round-1',receiptId:'r1'},{id:'c2',scope:'fictional-round-1',receiptId:'r2'}]});
test('matches a fictional one-to-one fixture without claiming network verification',()=>{
 const result=reconcileFictionalReceipts(fixture());assert.equal(result.consistent,true);assert.equal(result.networkVerified,false);assert.equal(result.simulation,true);
});
test('flags duplicate use, missing and omitted receipts and wrong scopes',()=>{
 const input=fixture();input.receipts.push({...input.receipts[0]});input.receipts[1].scope='another-round';input.contributions[1].receiptId='r1';input.contributions.push({id:'c3',scope:'fictional-round-1',receiptId:'missing'});input.receipts.push({id:'r3',scope:'fictional-round-1',status:'CONFIRMED'});
 const kinds=reconcileFictionalReceipts(input).issues.map(x=>x.kind);for(const k of ['duplicate_receipt','wrong_receipt_scope','receipt_reused','missing_receipt','omitted_receipt'])assert.ok(kinds.includes(k),k);
});
test('refuses fixtures containing extra fields such as discussion text',()=>{
 const input=fixture();input.contributions[0].body='private fictional text';assert.throws(()=>reconcileFictionalReceipts(input),/fixture fields/);
});
test('reports unconfirmed and differently scoped records without accepting them as consistent',()=>{
 const input=fixture();input.receipts[0].status='PENDING';input.contributions[0].scope='another-round';const result=reconcileFictionalReceipts(input);
 assert.equal(result.consistent,false);assert.ok(result.issues.some(x=>x.kind==='unconfirmed_receipt'));assert.ok(result.issues.some(x=>x.kind==='wrong_contribution_scope'));
});
