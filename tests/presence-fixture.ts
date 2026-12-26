// A software-only test credential in the WebAuthn ES256 format. No human is
// involved, even when the fixture reports both UP and UV.
import {createHash,generateKeyPairSync,randomBytes,sign} from "node:crypto";
import {isoCBOR} from "@simplewebauthn/server/helpers";

export function presenceFixture(){
 const {publicKey,privateKey}=generateKeyPairSync("ec",{namedCurve:"prime256v1"});
 const {x,y}=publicKey.export({format:"jwk"});
 const key=isoCBOR.encode(new Map<number,number|Uint8Array>([
  [1,2],[3,-7],[-1,1],[-2,Buffer.from(x!,"base64url")],[-3,Buffer.from(y!,"base64url")]
 ]));
 const credentialId=randomBytes(18).toString("base64url");
 function assertion(challenge:string,{flags=5,origin="http://localhost:3000",rp="localhost",counter=1}={}){
  const client=Buffer.from(JSON.stringify({type:"webauthn.get",challenge,origin,crossOrigin:false}));
  const data=Buffer.alloc(37);
  createHash("sha256").update(rp).digest().copy(data);
  data[32]=flags;
  data.writeUInt32BE(counter,33);
  const signature=sign("sha256",Buffer.concat([data,createHash("sha256").update(client).digest()]),privateKey);
  return {id:credentialId,rawId:credentialId,type:"public-key",clientExtensionResults:{},
   response:{clientDataJSON:client.toString("base64url"),authenticatorData:data.toString("base64url"),signature:signature.toString("base64url")}};
 }
 return {credentialId,publicKey:Buffer.from(key),assertion};
}
