import { pathToFileURL } from 'node:url';
import { resolveNetworkConfig } from './config.mjs';

// Exposed separately so timeout and polling behaviour can be tested without a network.
export async function waitForPositiveBalance(readBalance,{timeoutMs=1200000,pollMs=10000,now=()=>Date.now(),delay=ms=>new Promise(resolve=>setTimeout(resolve,ms))}={}){
 const deadline=now()+timeoutMs;
 while(true){if(await readBalance()>0n)return;if(now()>=deadline)throw Error('Testnet funding was not observed before the deadline.');await delay(Math.min(pollMs,Math.max(1,deadline-now())))}
}
async function main(){
 const {secret,...environment}=await resolveNetworkConfig(process.env);
 if(environment.networkId!=='preview')throw Error('Only the Preview testnet is supported by this funding wait.');
 const [testkit,{LedgerParameters,unshieldedToken},{default:pino},{WebSocket}]=await Promise.all([import('@midnightntwrk/testkit-js'),import('@midnightntwrk/midnight-js-protocol/v9'),import('pino'),import('ws')]);
 globalThis.WebSocket=WebSocket;testkit.logger.level='silent';const logger=pino({level:'silent'});
 const builder=testkit.FluentWalletBuilder.forEnvironment(environment).withDustOptions({ledgerParams:LedgerParameters.initialParameters(),additionalFeeOverhead:1000n,feeBlocksMargin:5});
 const built=await (secret.kind==='seed'?builder.withSeed(secret.value):builder.withMnemonic(secret.value)).buildWithoutStarting();
 const wallet=await testkit.MidnightWalletProvider.withWallet(logger,environment,built.wallet,built.seeds,built.keystore);
 try{
  await wallet.start(false);await testkit.syncWallet(wallet.wallet,1000,600000);
  const token=unshieldedToken().raw;
  await waitForPositiveBalance(async()=>{const state=await wallet.wallet.waitForSyncedState();return state.unshielded.balances[token]??0n});
  console.log('Preview test tokens were observed.');
 }finally{await wallet.stop()}
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){try{await main()}catch{console.error('Preview funding was not observed. Check the dedicated test wallet and retry.');process.exitCode=1}}
