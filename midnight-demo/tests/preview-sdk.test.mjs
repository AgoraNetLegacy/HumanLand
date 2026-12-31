import { test } from 'node:test';
import assert from 'node:assert/strict';
import { checkPreviewSdk } from '../network/check-preview-sdk.mjs';
let disconnected;
class Provider {constructor(url){assert.equal(url,'wss://rpc.preview.midnight.network');disconnected=false}async disconnect(){disconnected=true}}
test('disconnects after a successful SDK handshake',async()=>{await checkPreviewSdk({create:async({provider})=>({disconnect:()=>provider.disconnect()})},Provider,100);assert.equal(disconnected,true)});
test('stops before wallet creation on SDK failure or timeout',async()=>{
 await assert.rejects(checkPreviewSdk({create:async()=>{throw Error('provider error')}},Provider,100),/handshake failed/);assert.equal(disconnected,true);
 await assert.rejects(checkPreviewSdk({create:async()=>new Promise(()=>{})},Provider,10),/handshake failed/);assert.equal(disconnected,true);
});
