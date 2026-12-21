import { existsSync,readFileSync } from 'node:fs';
import { connect } from 'node:net';
import { spawnSync } from 'node:child_process';
import { dirname,join } from 'node:path';
import { fileURLToPath,pathToFileURL } from 'node:url';

// This checks configuration presence only. It never prints credentials, contacts a
// public network, verifies funding, or claims that the experimental harness has passed a network test.
export function summarizePreflight({nodeVersion,compilerVersion,manifest,hasProverKey,hasVerifierKey,proofPortListening,hasWalletConfig,hasBlockfrostProject}) {
 const [major=0,minor=0]=nodeVersion.replace(/^v/,'').split('.').map(Number);
 return {
  nodeSupported:major===22?minor>=12:major===24,
  compilerVersionSupported:/\b0\.37\.0\b/.test(compilerVersion),
  artifactsPresent:manifest?.['compiler-version']==='0.37.0'&&manifest?.['runtime-version']==='0.22.0'&&hasProverKey&&hasVerifierKey,
  localProofPortListening:proofPortListening,
  walletConfigurationPresent:hasWalletConfig,
  blockfrostProjectPresent:hasBlockfrostProject,
  walletFunded:'not checked',networkReachability:'not checked',proofServerProtocol:'not checked',
  experimentalNetworkHarnessPresent:true,
  networkExecutionVerified:false,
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
 const report=summarizePreflight({nodeVersion:process.versions.node,compilerVersion:compact.status===0?compact.stdout:'',manifest,hasProverKey:existsSync(join(managed,'keys','useTurn.prover')),hasVerifierKey:existsSync(join(managed,'keys','useTurn.verifier')),proofPortListening:await localProofPort(),hasWalletConfig:Boolean(process.env.MIDNIGHT_PREPROD_ALICE_SEED||process.env.MIDNIGHT_PREPROD_ALICE_MNEMONIC),hasBlockfrostProject:Boolean(process.env.BLOCKFROST_PROJECT_ID)});
 console.log(JSON.stringify(report,null,2));
 if(!report.readyForTestnetDemonstration)process.exitCode=1;
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href)await main();
