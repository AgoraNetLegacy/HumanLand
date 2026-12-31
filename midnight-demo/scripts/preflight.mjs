import { existsSync,readFileSync } from 'node:fs';
import { connect } from 'node:net';
import { spawnSync } from 'node:child_process';
import { dirname,join } from 'node:path';
import { fileURLToPath,pathToFileURL } from 'node:url';

// This checks configuration presence only. It never prints credentials, contacts a
// public network, verifies funding, or claims that the experimental harness has passed a network test.
export function summarizePreflight({nodeVersion,compilerVersion,manifest,hasProverKey,hasVerifierKey,proofPortListening,hasWalletConfig,hasBlockfrostProject,targetNetwork='preprod'}) {
 const [major=0,minor=0]=nodeVersion.replace(/^v/,'').split('.').map(Number);
 return {
  nodeSupported:major===22?minor>=12:major===24,
  compilerVersionSupported:/\b0\.37\.0\b/.test(compilerVersion),
  artifactsPresent:manifest?.['compiler-version']==='0.37.0'&&manifest?.['runtime-version']==='0.22.0'&&hasProverKey&&hasVerifierKey,
  localProofPortListening:proofPortListening,
  targetNetwork,
  walletConfigurationPresent:hasWalletConfig,
  blockfrostProjectPresent:hasBlockfrostProject,
  blockfrostRequired:targetNetwork==='preprod',
  walletFunded:'not checked',networkReachability:'not checked',proofServerProtocol:'not checked',
  experimentalNetworkHarnessPresent:true,
  localDevnetExecution:"historically passed for a specific revision; see README",
  publicTestnetExecutionVerified:false,
  readyForTestnetDemonstration:false
 };
}
function localProofPort(){return new Promise(resolve=>{
 const socket=connect({host:'127.0.0.1',port:6300});let settled=false;
 function finish(ok){if(settled)return;settled=true;socket.destroy();resolve(ok)}
 socket.setTimeout(500,()=>finish(false));socket.once('connect',()=>finish(true));socket.once('error',()=>finish(false));
})}
async function main(){
 const root=join(dirname(fileURLToPath(import.meta.url)),'..'),managed=join(root,'managed','fictional-turn');
 let manifest=null;try{manifest=JSON.parse(readFileSync(join(managed,'compiler','contract-manifest.json'),'utf8'))}catch{}
 const compact=spawnSync('compact',['compile','--version'],{encoding:'utf8',timeout:5000});
 const requested=process.env.HUMANLAND_MIDNIGHT_NETWORK||'preprod';
 const targetNetwork=['local','preview','preprod'].includes(requested)?requested:'unsupported';
 const prefix=targetNetwork==='preview'?'PREVIEW':'PREPROD';
 let localTestWalletPresent=false;
 if(targetNetwork==='preview'||targetNetwork==='preprod'){try{(await import('../network/test-wallet.mjs')).readTestSeed(targetNetwork);localTestWalletPresent=true}catch{}}
 const report=summarizePreflight({nodeVersion:process.versions.node,compilerVersion:compact.status===0?compact.stdout:'',manifest,hasProverKey:existsSync(join(managed,'keys','useTurn.prover')),hasVerifierKey:existsSync(join(managed,'keys','useTurn.verifier')),proofPortListening:await localProofPort(),hasWalletConfig:targetNetwork==='local'||localTestWalletPresent||Boolean(process.env[`MIDNIGHT_${prefix}_ALICE_SEED`]||process.env[`MIDNIGHT_${prefix}_ALICE_MNEMONIC`]),hasBlockfrostProject:Boolean(process.env.BLOCKFROST_PROJECT_ID),targetNetwork});
 console.log(JSON.stringify(report,null,2));
 if(!report.readyForTestnetDemonstration)process.exitCode=1;
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href)await main();
