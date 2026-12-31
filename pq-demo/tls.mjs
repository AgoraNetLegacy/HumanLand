import tls from "node:tls";
import { mkdtemp,readFile,writeFile,rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { execFileSync } from "node:child_process";

const GROUP="X25519MLKEM768";
const TLS_OPTIONS={minVersion:"TLSv1.3",maxVersion:"TLSv1.3"};
/** Real loopback TLS negotiation. Uses temporary classical certificate
 * authentication to isolate the hybrid key-agreement test. */
export async function probeHybridTls(){
 const dir=await mkdtemp(join(tmpdir(),"humanland-pq-tls-"));
 let server;const sockets=new Set();
 try{
  const keyPath=join(dir,"ephemeral.key"),certPath=join(dir,"ephemeral.pem"),config=join(dir,"openssl.cnf");
  await writeFile(config,"[req]\ndistinguished_name=dn\nprompt=no\nx509_extensions=ext\n[dn]\nCN=localhost\n[ext]\nsubjectAltName=DNS:localhost\n",{mode:0o600});
  // External OpenSSL only generates a one-day fictional classical test certificate;
  // Node's own TLS is the implementation under test.
  execFileSync("openssl",["req","-x509","-newkey","ec","-pkeyopt","ec_paramgen_curve:P-256","-nodes","-days","1","-keyout",keyPath,"-out",certPath,"-config",config],{stdio:"ignore",timeout:10000});
  const ca=await readFile(certPath);
  server=tls.createServer({...TLS_OPTIONS,key:await readFile(keyPath),cert:ca,ecdhCurve:GROUP,handshakeTimeout:5000},socket=>socket.end("fictional"));
  server.on("connection",socket=>{sockets.add(socket);socket.once("close",()=>sockets.delete(socket))});
  server.on("tlsClientError",()=>undefined);
  await new Promise((resolve,reject)=>{server.once("error",reject);server.listen(0,"127.0.0.1",resolve)});
  const port=server.address().port;
  function client(curve){
   return new Promise((resolve,reject)=>{
    const socket=tls.connect({...TLS_OPTIONS,ecdhCurve:curve,host:"127.0.0.1",port,servername:"localhost",ca,rejectUnauthorized:true},()=>{
     const result={connected:true,authorized:socket.authorized,protocol:socket.getProtocol(),group:socket.getEphemeralKeyInfo()?.name??null};
     socket.resume();
     socket.once("end",()=>{socket.destroy();resolve(result)});
    });
    socket.setTimeout(6000,()=>{socket.destroy();reject(Error("TLS lab handshake timed out."))});
    socket.on("error",error=>{socket.destroy();resolve({connected:false,errorCode:error.code})});
   });
  }
  const accepted=await client(GROUP);
  if(!accepted.connected||!accepted.authorized||accepted.protocol!=="TLSv1.3"||accepted.group!==GROUP)throw Error("The client did not report an authenticated hybrid TLS handshake.");
  const classical=await client("X25519");
  if(classical.connected||!["ERR_SSL_SSL/TLS_ALERT_HANDSHAKE_FAILURE","ERR_SSL_TLSV1_ALERT_HANDSHAKE_FAILURE","ERR_SSL_NO_SUITABLE_KEY_SHARE"].includes(classical.errorCode))throw Error("The classical-only negative control did not fail with the expected handshake error.");
  return {protocol:accepted.protocol,negotiatedGroup:accepted.group,authenticatedCertificate:accepted.authorized,classicalOnlyRejected:true,certificateSignature:"classical ECDSA P-256 test certificate",deploymentProtected:false};
 }finally{
  for(const s of sockets)s.destroy();
  if(server?.listening)await new Promise(resolve=>server.close(resolve));
  await rm(dir,{recursive:true,force:true});
 }
}
