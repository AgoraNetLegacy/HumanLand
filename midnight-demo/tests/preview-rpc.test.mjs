import { test } from 'node:test';
import assert from 'node:assert/strict';
import { EventEmitter } from 'node:events';
import { checkPreviewRpc } from '../network/check-preview-rpc.mjs';

function fake(response){return class extends EventEmitter{
 constructor(url){super();assert.equal(url,'wss://rpc.preview.midnight.network');queueMicrotask(()=>this.emit('open'))}
 send(data){assert.equal(JSON.parse(data).method,'system_chain');queueMicrotask(()=>response(this))}
 close(){}
}}
test('accepts a read-only RPC response',async()=>{await checkPreviewRpc(fake(ws=>ws.emit('message',JSON.stringify({id:1,result:'Preview'}))),100)});
test('rejects a disconnected RPC',async()=>{await assert.rejects(checkPreviewRpc(fake(ws=>ws.emit('close')),100),/disconnected/)});
test('rejects malformed and stalled RPC responses',async()=>{
 await assert.rejects(checkPreviewRpc(fake(ws=>ws.emit('message','not json')),100),/invalid JSON/);
 await assert.rejects(checkPreviewRpc(fake(()=>{}),10),/did not respond/);
});
