// Read-only verifier. No secret, wallet, proving service or database.
import {pathToFileURL} from 'node:url';
import {performance} from 'node:perf_hooks';
import {WebSocket} from 'ws';
import {indexerPublicDataProvider} from '@midnightntwrk/midnight-js-indexer-public-data-provider';
import {ContractState} from '@midnightntwrk/midnight-js-protocol/v9/compact-runtime';
import {ledger} from '../managed/archive/contract/index.js';
import {chain,checkSnapshot,publicKey} from '../../lib/issues/checkpoints.ts';
import {read} from '../../scripts/issue-file.mjs';
import {assess} from './archive.mjs';

export async function lookup(address){
  if(!/^[a-f0-9]{64}$/.test(address))throw Error("Invalid deployment");
  globalThis.WebSocket=WebSocket;
  const provider=indexerPublicDataProvider("http://127.0.0.1:8088/api/v4/graphql","ws://127.0.0.1:8088/api/v4/graphql/ws");
  const result=await provider.queryContractState(address);
  if(!result)return null;
  const state=ledger(result.contractState.deserialize({v9:ContractState}).data);
  return {network:"undeployed",address,publisher:Buffer.from(state.publisher).toString("hex"),
    digest:Buffer.from(state.head).toString("hex"),sequence:Number(state.sequence)};
}

async function main([dir,address,publisher,expectedKey]){
  const start=performance.now();
  const key=await publicKey({ed25519:expectedKey});
  const candidate=await chain(read(dir+"/release.json"),key);
  await checkSnapshot(read(dir+"/library.json"),candidate);
  const signedMs=performance.now()-start;
  const before=performance.now();
  const status=assess(candidate,{address,publisher},await lookup(address));
  console.log(JSON.stringify({status,signedMs,indexerMs:performance.now()-before}));
  if(status!=="matches")throw Error();
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
  try{await main(process.argv.slice(2));process.exit(0)}
  catch{console.error("Archive could not be confirmed against the pinned local deployment.");process.exit(1)}
}
