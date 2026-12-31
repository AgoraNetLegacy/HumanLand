import { pathToFileURL } from 'node:url';
import { WebSocket } from 'ws';

// Read-only public endpoint check. Never accepts or sends wallet credentials.
export function checkPreviewRpc(Socket=WebSocket,timeoutMs=15000){
 return new Promise((resolve,reject)=>{
  let socket,done=false;
  const finish=(error)=>{if(done)return;done=true;clearTimeout(timer);if(socket)socket.close();error?reject(error):resolve()};
  const timer=setTimeout(()=>finish(Error('Preview RPC did not respond.')),timeoutMs);
  try{
   socket=new Socket('wss://rpc.preview.midnight.network');
   socket.on('open',()=>socket.send(JSON.stringify({jsonrpc:'2.0',method:'system_chain',params:[],id:1})));
   socket.on('message',raw=>{try{const reply=JSON.parse(String(raw));if(reply.id===1){if(typeof reply.result==='string'&&reply.result.length>0)finish();else finish(Error('Preview RPC returned an invalid response.'))}}catch{finish(Error('Preview RPC returned invalid JSON.'))}});
   socket.on('close',()=>finish(Error('Preview RPC disconnected.')));
   socket.on('error',()=>finish(Error('Preview RPC connection failed.')));
  }catch{finish(Error('Preview RPC connection failed.'))}
 });
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){try{await checkPreviewRpc();console.log('Preview RPC responded to a read-only request.')}catch(error){console.error(error.message);process.exitCode=1}}
