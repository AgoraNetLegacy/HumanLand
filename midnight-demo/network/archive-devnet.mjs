import {randomBytes} from 'node:crypto';
import {join,dirname} from 'node:path';
import {fileURLToPath} from 'node:url';
import {mkdirSync,writeFileSync} from 'node:fs';
import {execFileSync} from 'node:child_process';
import assert from 'node:assert/strict';
import {NodeZkConfigProvider} from '@midnightntwrk/midnight-js-node-zk-config-provider';
import * as ledger from '@midnightntwrk/midnight-js-protocol/v9';
import {CompiledContract} from '@midnightntwrk/midnight-js-protocol/v9/compact-js';
import {deployContract,submitCallTx} from '@midnightntwrk/midnight-js-contracts';
import * as contract from '../managed/archive/contract/index.js';
import {lookup} from './archive-reader.mjs';
import {examples,assess,comparison} from './archive.mjs';
import {localArchive,publicReceipt} from './run.mjs';

const here=dirname(fileURLToPath(import.meta.url));
const assets=join(here,"../managed/archive");
const zk=new NodeZkConfigProvider(assets);
const witnesses={operatorSecret:({privateState})=>[privateState,privateState.secret]};
const compiled=CompiledContract.make("humanland-archive",contract.Contract).pipe(
  CompiledContract.withWitnesses(witnesses),CompiledContract.withCompiledFileAssets(assets));
const bytes=hex=>Uint8Array.from(Buffer.from(hex,"hex"));

async function experiment(providers,dir){
  assert.equal(providers.config.networkId,"undeployed");
  const fixture=await examples();
  const {one,two,fork,bundle,key}=fixture;
  const secret=Uint8Array.from(randomBytes(32));
  const authority=contract.pureCircuits.publisherKey(secret);
  const publisher=Buffer.from(authority).toString("hex");
  const costs=[];
  const wallet=providers.walletProvider;
  // Read declared SPECK on the balanced transaction. Never retain wallet
  // data, a serialized transaction or individual spend details.
  providers.walletProvider=new Proxy(wallet,{get(target,prop){
    if(prop==="balanceTx")return async(...args)=>{
      const balanced=await target.balanceTx(...args);
      const tx=balanced.intents?balanced:ledger.Transaction.deserialize("signature","proof","binding",balanced.serialize());
      let fee=0n;
      for(const [,intent] of tx.intents??[]){
        for(const spend of intent.dustActions?.spends??[])fee+=spend.vFee;
      }
      assert.ok(fee>0n,"Expected a funded devnet transaction");
      costs.push(fee.toString());
      return balanced;
    };
    const value=target[prop];
    return typeof value==="function"?value.bind(target):value;
  }});
  const start=performance.now();
  const deployed=await deployContract(providers,{compiledContract:compiled,privateStateId:"operator",
    initialPrivateState:{secret},args:[authority,bytes(one.digest)]});
  const deployment=publicReceipt(deployed.deployTxData);
  const deployMs=performance.now()-start;
  const address=deployed.deployTxData.public.contractAddress;
  const pin={address,publisher};
  const initial=await lookup(address);
  assert.equal(assess(one,pin,initial),"matches");
  assert.equal(assess(two,pin,initial),"pending");
  const call=(id,digest)=>submitCallTx(providers,{compiledContract:compiled,contractAddress:address,
    privateStateId:id,circuitId:"advance",args:[1n,bytes(one.digest),bytes(digest)]});
  await providers.privateStateProvider.forContract(address).set("other",{secret:Uint8Array.from(randomBytes(32))});
  const before=costs.length;
  await assert.rejects(call("other",two.digest),/wrong archive publisher/i);
  assert.equal(costs.length,before);
  const t=performance.now();
  const advance=publicReceipt(await call("operator",two.digest));
  const advanceMs=performance.now()-t;
  const state=await lookup(address);
  const rows=comparison(fixture,pin,state);
  assert.deepEqual(rows.map(r=>r.indexed),["newer checkpoint known","matches","conflict"]);
  const count=costs.length;
  await assert.rejects(call("operator",two.digest),/stale sequence/i);
  await assert.rejects(call("operator",fork.digest),/stale sequence/i);
  assert.equal(costs.length,count);
  assert.deepEqual(await lookup(address),state);
  const write=(name,value)=>writeFileSync(join(dir,name),JSON.stringify(value),{flag:"wx",mode:0o600});
  write("library.json",bundle);
  write("release.json",two.releases);
  const verification=JSON.parse(execFileSync(process.execPath,["--experimental-strip-types",join(here,"archive-reader.mjs"),
    dir,address,publisher,key.ed25519],{encoding:"utf8",timeout:60000,env:{NODE_NO_WARNINGS:"1"}}));
  assert.equal(costs.length,2);
  const report={format:"humanland-archive-devnet-v1",network:"undeployed",fictional:true,
    address,publisher,ed25519:key.ed25519,deployment,advance,deployMs,advanceMs,
    declaredSpeck:costs,first:one.digest,second:two.digest,verification,rows,
    rejectedBeforeBalancing:["other publisher","duplicate","competing successor"]};
  write("report.json",report);
  console.log("ARCHIVE_RESULT",JSON.stringify(report));
}

try{
  if(process.env.HUMANLAND_MIDNIGHT_NETWORK!=="local"||process.argv.length!==3)throw Error("Local devnet and fresh output directory required");
  const dir=process.argv[2];
  mkdirSync(dir,{mode:0o700});
  await localArchive(zk,providers=>experiment(providers,dir));
  process.exit(0);
}catch(error){
  console.error("Archive exercise failed",error.name,error.code??"",error.stack?.split("\n").filter(s=>s.includes("archive-devnet.mjs")).slice(0,2));
  if(error.code==="ERR_ASSERTION")console.error("Assertion",error.operator,error.expected);
  process.exit(1);
}
