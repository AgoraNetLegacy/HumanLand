import {generateAuthenticationOptions,verifyAuthenticationResponse} from "@simplewebauthn/server";
import type {AuthenticationResponseJSON,AuthenticatorTransport} from "@simplewebauthn/server";
import type {Prisma} from "@prisma/client";
import {passkeyLabConfig,tokenHash} from "./passkey-lab";
import {CheckpointFailure} from "./observe-lab";
import {WorkshopError} from "./workshop-error";

// Call only after locking the current session, account and active membership.
// Only the existing server-side session digest is stored on a pending check.
export function presenceSession(secret:unknown){
 if(typeof secret!=="string" || !/^[A-Za-z0-9_-]{43}$/.test(secret))throw new WorkshopError("Sign in to the local lab first.",401);
 return tokenHash(secret);
}
async function credentialFor(tx:Prisma.TransactionClient,sessionId:string,memberId:string){
 const session=await tx.passkeyLabSession.findUnique({where:{id:sessionId},select:{
  expiresAt:true,account:{select:{id:true,credentialId:true,publicKey:true,counter:true,transports:true,
    membership:{select:{memberId:true,revokedAt:true}}}}
 }});
 const membership=session?.account.membership;
 if(!session||session.expiresAt<=new Date()||membership?.memberId!==memberId||membership.revokedAt)
  throw new WorkshopError("Sign in again with the active workshop account.",403);
 return session;
}

export async function presenceOptions(tx:Prisma.TransactionClient,memberId:string,sessionId:string,nonce:string){
 const {rpID}=passkeyLabConfig();
 const {account}=await credentialFor(tx,sessionId,memberId);
 return generateAuthenticationOptions({rpID,challenge:Buffer.from(nonce,"base64url"),userVerification:"required",
  allowCredentials:[{id:account.credentialId,transports:account.transports as AuthenticatorTransport[]}]});
}

// The caller has resolved a live, unused action and matched the session and
// nonce. Only local signature verification runs under these transaction locks.
export async function verifyPresence(tx:Prisma.TransactionClient,memberId:string,sessionId:string,nonce:string,response:unknown){
 const {origin,rpID}=passkeyLabConfig();
 const {account,expiresAt}=await credentialFor(tx,sessionId,memberId);
 const assertion=response as AuthenticationResponseJSON;
 const denied=()=>new CheckpointFailure("Could not verify this passkey. Start a new check. Your action is still available.",403,"proofRejected");
 if(assertion?.id!==account.credentialId)throw denied();
 let result;
 try{
  result=await verifyAuthenticationResponse({
   response:assertion,expectedChallenge:nonce,expectedOrigin:origin,expectedRPID:rpID,requireUserVerification:true,
   credential:{id:account.credentialId,publicKey:new Uint8Array(account.publicKey),counter:Number(account.counter),
    transports:account.transports as AuthenticatorTransport[]}
  });
 }catch{throw denied()}
 if(!result.verified||!result.authenticationInfo.userVerified)throw denied();
 if(expiresAt<=new Date())throw new WorkshopError("Sign in again to continue.",401);
 const updated=await tx.passkeyLabAccount.updateMany({
  where:{id:account.id,credentialId:account.credentialId,counter:account.counter},
  data:{counter:BigInt(result.authenticationInfo.newCounter)}
 });
 if(updated.count!==1)throw new WorkshopError("The passkey changed. Start a new check.",409);
 return expiresAt;
}
