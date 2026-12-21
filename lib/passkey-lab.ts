import { createHash, randomBytes, randomUUID } from "node:crypto";
import { Prisma, PrismaClient } from "@prisma/client";
import { generateRegistrationOptions, verifyRegistrationResponse, generateAuthenticationOptions, verifyAuthenticationResponse } from "@simplewebauthn/server";
import type { RegistrationResponseJSON, AuthenticationResponseJSON, AuthenticatorTransport } from "@simplewebauthn/server";
import { demoEnabled } from "./demo";
import { WorkshopError } from "./workshop";

// This experiment is isolated from Member and workshop authorization.
const ttl=5*60*1000;
export function passkeyLabConfig() {
 if(!demoEnabled()) throw new WorkshopError("Passkey Lab is available only in local demo mode.",403);
 const origin=process.env.HUMANLAND_PASSKEY_LAB_ORIGIN || "http://localhost:3000";
 let url:URL;
 try {url=new URL(origin)} catch {throw new WorkshopError("Invalid passkey lab origin.",500)}
 if(url.protocol!=="http:" || url.hostname!=="localhost" || url.username || url.password || url.pathname!=="/" || url.search || url.hash || url.origin!==origin) throw new WorkshopError("Passkey Lab requires an explicit http://localhost origin.",500);
 return {origin, rpID:"localhost"};
}
export function validateLabHandle(value:unknown) {
 if(typeof value!=="string" || !/^[a-z0-9][a-z0-9_-]{2,23}$/.test(value)) throw new WorkshopError("Use 3–24 lowercase letters, digits, underscores or hyphens.");
 return value;
}
export function tokenHash(token:string){return createHash("sha256").update(token).digest("hex")}
function token(){return randomBytes(32).toString("base64url")}
async function saveChallenge(db:PrismaClient,purpose:string,handle:string,challenge:string) {
 const secret=token();
 await db.passkeyLabChallenge.create({data:{id:tokenHash(secret),purpose,handle,challenge,expiresAt:new Date(Date.now()+ttl)}});
 return secret;
}
async function consumeChallenge(db:PrismaClient,secret:unknown,purpose:string){
 if(typeof secret!=="string" || !/^[A-Za-z0-9_-]{43}$/.test(secret)) throw new WorkshopError("Start the passkey step again.",400);
 const id=tokenHash(secret);
 return db.$transaction(async tx=>{
  const c=await tx.passkeyLabChallenge.findUnique({where:{id}});
  if(!c || c.purpose!==purpose || c.expiresAt<=new Date()) throw new WorkshopError("This passkey step expired. Start again.",400);
  const consumed=await tx.passkeyLabChallenge.deleteMany({where:{id,purpose,expiresAt:{gt:new Date()}}});
  if(consumed.count!==1) throw new WorkshopError("This passkey step was already used. Start again.",400);
  return c;
 });
}
export async function startLabRegistration(db:PrismaClient,rawHandle:unknown) {
 const {rpID}=passkeyLabConfig(),handle=validateLabHandle(rawHandle);
 if(await db.passkeyLabAccount.findUnique({where:{handle}})) throw new WorkshopError("That demo handle is already in use.",409);
 const options=await generateRegistrationOptions({rpName:"HumanLand local passkey lab",rpID,userName:handle,userID:new TextEncoder().encode(randomUUID()),attestationType:"none",authenticatorSelection:{residentKey:"preferred",userVerification:"required"}});
 return {options,secret:await saveChallenge(db,"REGISTER",handle,options.challenge)};
}
export async function finishLabRegistration(db:PrismaClient,secret:unknown,response:RegistrationResponseJSON){
 const {origin,rpID}=passkeyLabConfig();
 const challenge=await consumeChallenge(db,secret,"REGISTER");
 let v;
 try {v=await verifyRegistrationResponse({response,expectedChallenge:challenge.challenge,expectedOrigin:origin,expectedRPID:rpID,requireUserVerification:true})} catch {throw new WorkshopError("Passkey registration could not be verified. Start again.",400)}
 if(!v.verified || !v.registrationInfo) throw new WorkshopError("Passkey registration could not be verified.");
 const c=v.registrationInfo.credential;
 try {await db.passkeyLabAccount.create({data:{handle:challenge.handle,credentialId:c.id,publicKey:Buffer.from(c.publicKey),counter:BigInt(c.counter),transports:c.transports||[]}})}
 catch(e){if(e instanceof Prisma.PrismaClientKnownRequestError && e.code==="P2002")throw new WorkshopError("That handle or passkey is already registered.",409);throw e}
}
export async function startLabAuthentication(db:PrismaClient,rawHandle:unknown){
 const {rpID}=passkeyLabConfig(),handle=validateLabHandle(rawHandle);
 const account=await db.passkeyLabAccount.findUnique({where:{handle}});
 if(!account) throw new WorkshopError("No demo passkey exists for this handle.",404);
 const options=await generateAuthenticationOptions({rpID,userVerification:"required",allowCredentials:[{id:account.credentialId,transports:account.transports as AuthenticatorTransport[]}]});
 return {options,secret:await saveChallenge(db,"AUTHENTICATE",handle,options.challenge)};
}
export async function finishLabAuthentication(db:PrismaClient,secret:unknown,response:AuthenticationResponseJSON){
 const {origin,rpID}=passkeyLabConfig();
 const challenge=await consumeChallenge(db,secret,"AUTHENTICATE");
 const account=await db.passkeyLabAccount.findUnique({where:{handle:challenge.handle}});
 if(!account || response?.id!==account.credentialId) throw new WorkshopError("Passkey sign-in could not be verified.",400);
 let verification;
 try {verification=await verifyAuthenticationResponse({response,expectedChallenge:challenge.challenge,expectedOrigin:origin,expectedRPID:rpID,requireUserVerification:true,credential:{id:account.credentialId,publicKey:new Uint8Array(account.publicKey),counter:Number(account.counter),transports:account.transports as AuthenticatorTransport[]}})} catch {throw new WorkshopError("Passkey sign-in could not be verified. Start again.",400)}
 if(!verification.verified) throw new WorkshopError("Passkey sign-in could not be verified.");
 const session=token();
 await db.$transaction(async tx=>{
  const updated=await tx.passkeyLabAccount.updateMany({where:{id:account.id,counter:account.counter},data:{counter:BigInt(verification.authenticationInfo.newCounter)}});
  if(updated.count!==1) throw new WorkshopError("The passkey changed while signing in. Try again.",409);
  await tx.passkeyLabSession.create({data:{id:tokenHash(session),accountId:account.id,expiresAt:new Date(Date.now()+3600000)}});
 });
 return session;
}
export async function getLabSession(db:PrismaClient,secret:unknown){
 passkeyLabConfig();
 if(typeof secret!=="string" || !/^[A-Za-z0-9_-]{43}$/.test(secret)) return null;
 const session=await db.passkeyLabSession.findUnique({where:{id:tokenHash(secret)},include:{account:{include:{membership:true}}}});
 return session && session.expiresAt>new Date()?{handle:session.account.handle,labMembership:session.account.membership?(session.account.membership.revokedAt?"REVOKED" as const:"ACTIVE" as const):null}:null;
}
export async function endLabSession(db:PrismaClient,secret:unknown){
 passkeyLabConfig();
 if(typeof secret==="string" && /^[A-Za-z0-9_-]{43}$/.test(secret)) await db.passkeyLabSession.deleteMany({where:{id:tokenHash(secret)}});
}
