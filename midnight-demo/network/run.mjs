// Fictional network demo only. No production identities, real credentials, or
// discussion text are accepted. Uses the official Midnight SDK and local proving.
import { existsSync } from 'node:fs';
import { dirname,join } from 'node:path';
import { fileURLToPath,pathToFileURL } from 'node:url';
import { resolveNetworkConfig } from './config.mjs';
import { exerciseFictionalTurns } from './exercise.mjs';

const root=join(dirname(fileURLToPath(import.meta.url)),'..');
const assets=join(root,'managed','fictional-turn');
const fixture={alice:new Uint8Array(32).fill(1),ben:new Uint8Array(32).fill(2),casey:new Uint8Array(32).fill(3),outsider:new Uint8Array(32).fill(4)};
export function publicReceipt(data){
 const p=data?.public;if(!p||p.status!=='SucceedEntirely'||typeof p.txId!=='string'||!/^[A-Za-z0-9:_-]{1,200}$/.test(p.txId)||!Number.isSafeInteger(p.blockHeight)||p.blockHeight<0)throw Error('A transaction did not return a successful finalized receipt.');
 return {txId:p.txId,blockHeight:p.blockHeight,status:p.status};
}
export async function checkSdkArtifacts(){
 if(!existsSync(join(assets,'compiler','contract-manifest.json')))throw Error('Compile the fictional contract with Compact 0.37.0 first.');
 const [{NodeZkConfigProvider},{CompiledContract},contract]=await Promise.all([
  import('@midnightntwrk/midnight-js-node-zk-config-provider'),import('@midnightntwrk/midnight-js-protocol/v9/compact-js'),import('../managed/fictional-turn/contract/index.js')
 ]);
 const zk=new NodeZkConfigProvider(assets);
 if(await zk.getArtifactRuntimeVersion()!=='0.22.0')throw Error('Contract artifacts use an unsupported runtime.');
 await zk.getVerifierKey('useTurn');await zk.getZKIR('useTurn');
 const witnesses={secretKey:({privateState})=>[privateState,privateState.secret],findAuthPath:({privateState,ledger},key)=>{const path=ledger.admitted.findPathForLeaf(key);if(!path)throw Error('credential not admitted');return [privateState,path]}};
 const compiled=CompiledContract.make('humanland-fictional-turn',contract.Contract).pipe(CompiledContract.withWitnesses(witnesses),CompiledContract.withCompiledFileAssets(assets));
 return {zk,compiled,contract};
}
async function run(){
 // Validate the target before loading wallet credentials or making network calls.
 const {secret,...environment}=await resolveNetworkConfig(process.env);
 const {zk,compiled,contract}=await checkSdkArtifacts();
 const [{deployContract,submitCallTx},{indexerPublicDataProvider},{httpClientProofProvider},{ContractState},{LedgerParameters},testkit,{default:pino},{WebSocket}]=await Promise.all([
  import('@midnightntwrk/midnight-js-contracts'),import('@midnightntwrk/midnight-js-indexer-public-data-provider'),import('@midnightntwrk/midnight-js-http-client-proof-provider'),import('@midnightntwrk/midnight-js-protocol/v9/compact-runtime'),import('@midnightntwrk/midnight-js-protocol/v9'),import('@midnightntwrk/testkit-js'),import('pino'),import('ws')
 ]);
 globalThis.WebSocket=WebSocket;
 // The SDK testkit has a shared logger; suppress it so it cannot print wallet data.
 testkit.logger.level='silent';const logger=pino({level:'silent'});
 const builder=testkit.FluentWalletBuilder.forEnvironment(environment).withDustOptions({ledgerParams:LedgerParameters.initialParameters(),additionalFeeOverhead:1000n,feeBlocksMargin:5});
 const built=await (secret.kind==='seed'?builder.withSeed(secret.value):builder.withMnemonic(secret.value)).buildWithoutStarting();
 const wallet=await testkit.MidnightWalletProvider.withWallet(logger,environment,built.wallet,built.seeds,built.keystore);
 try{
  await wallet.start(false);let state=await testkit.syncWallet(wallet.wallet,1000,environment.networkId==='undeployed'?600000:3600000);
  if(state.dust.balance(new Date())===0n){
   await testkit.waitForFunds(wallet.wallet,environment,false,wallet.unshieldedKeystore);
   const deadline=Date.now()+180000;
   while(Date.now()<deadline){state=await wallet.wallet.waitForSyncedState();if(state.dust.balance(new Date())>0n)break;await new Promise(resolve=>setTimeout(resolve,5000))}
  }
  if(state.dust.balance(new Date())===0n)throw Error('The selected test wallet has no spendable DUST.');
  const privateStateProvider=testkit.inMemoryPrivateStateProvider();
  const providers={privateStateProvider,publicDataProvider:indexerPublicDataProvider(environment.indexer,environment.indexerWS),zkConfigProvider:zk,proofProvider:httpClientProofProvider(environment.proofServer,zk),walletProvider:wallet,midnightProvider:wallet,config:{networkId:environment.networkId,ttlSeconds:3600}};
  const adapter={
   async deploy(round){const d=await deployContract(providers,{compiledContract:compiled,privateStateId:'alice',initialPrivateState:{secret:fixture.alice},args:[contract.pureCircuits.publicKey(fixture.alice),contract.pureCircuits.publicKey(fixture.ben),contract.pureCircuits.publicKey(fixture.casey),new Uint8Array(32).fill(round)]});const address=d.deployTxData.public.contractAddress;if(typeof address!=='string'||!/^[a-fA-F0-9]{64}$/.test(address))throw Error('The deployment did not return a contract address.');const receipt=publicReceipt(d.deployTxData);for(const name of ['ben','outsider'])await privateStateProvider.forContract(address).set(name,{secret:fixture[name]});return {address,public:{address,...receipt}}},
   async call(address,name){const data=await submitCallTx(providers,{compiledContract:compiled,contractAddress:address,privateStateId:name,circuitId:'useTurn',args:[]});return publicReceipt(data)},
   async spentCount(address){const state=await providers.publicDataProvider.queryContractState(address);if(!state)throw Error('Confirmed contract state is unavailable.');return contract.ledger(state.contractState.deserialize({v9:ContractState}).data).spent.size()}
  };
  const events=await exerciseFictionalTurns(adapter);
  // Only the selected public transaction fields are returned; never serialize SDK tx data.
  return {network:environment.networkId,fictionalCohort:true,proofOfHumanity:false,events};
 }finally{await wallet.stop()}
}
async function main(){
 if(process.argv.slice(2).includes('--check-artifacts')){await checkSdkArtifacts();console.log('Compatible fictional contract artifacts loaded and checked.');return}
 const result=await run();console.log(JSON.stringify(result,null,2));
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){try{await main()}catch(error){console.error('Midnight fictional demo could not complete. Check local prerequisites and the documented network setup.');if(process.env.HUMANLAND_MIDNIGHT_NETWORK==='local')console.error(error);process.exitCode=1}}
