import { pathToFileURL } from 'node:url';
import { ApiPromise,WsProvider } from '@polkadot/api';

// Exercises the same public, read-only API initialization used by the wallet.
// It accepts no wallet, seed, personal information, or transaction data.
export async function checkPreviewSdk(Api=ApiPromise,Provider=WsProvider,timeoutMs=20000){
 const provider=new Provider('wss://rpc.preview.midnight.network');
 let timer,api;
 try{
  api=await Promise.race([
   Api.create({provider,noInitWarn:true}),
   new Promise((_,reject)=>{timer=setTimeout(()=>reject(Error('Preview SDK handshake timed out.')),timeoutMs)})
  ]);
 }catch{throw Error('Preview SDK handshake failed; no wallet was created or funded.')}
 finally{clearTimeout(timer);if(api)await api.disconnect();else await provider.disconnect()}
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){try{await checkPreviewSdk();console.log('Preview SDK handshake succeeded.')}catch(error){console.error(error.message);process.exitCode=1}}
