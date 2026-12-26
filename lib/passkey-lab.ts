import { createHash, randomBytes, randomUUID } from "node:crypto";
import { Prisma, PrismaClient } from "@prisma/client";
import { generateRegistrationOptions, verifyRegistrationResponse, generateAuthenticationOptions, verifyAuthenticationResponse } from "@simplewebauthn/server";
import type { RegistrationResponseJSON, AuthenticationResponseJSON, AuthenticatorTransport } from "@simplewebauthn/server";
import { demoEnabled } from "./demo";
import { WorkshopError } from "./workshop";
import { lockAdmission } from "./cohort-lab.mjs";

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
async function saveChallenge(db:PrismaClient|Prisma.TransactionClient,purpose:string,handle:string,challenge:string,recoveryHash:string|null=null,invitationHash:string|null=null) {
 const secret=token();
 await db.passkeyLabChallenge.create({data:{id:tokenHash(secret),purpose,handle,challenge,recoveryHash,invitationHash,expiresAt:new Date(Date.now()+ttl)}});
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
/** Admission lock must already be held by the caller. */
async function availableRegistrationInvite(tx:Prisma.TransactionClient,cohort:NonNullable<Awaited<ReturnType<typeof lockAdmission>>>,hash:string|null){
 const {id:cohortId,closedAt}=cohort;
 if(cohort.witnessed&&!cohort.releasedAt&&!closedAt)throw new WorkshopError("Enrollment is on hold for witness review.",409);
 if(closedAt)throw new WorkshopError("Fictional cohort enrollment is closed.",409);
 if(!hash)throw new WorkshopError("A valid bounded cohort invitation is required to register.",403);
 const invite=await tx.passkeyLabInvite.findUnique({where:{id:hash}});
 if(!invite||invite.cohortId!==cohortId||invite.usedAt||invite.revokedAt||invite.expiresAt<=new Date())throw new WorkshopError("This bounded cohort invitation is unavailable.",409);
 return invite;
}
export async function startLabRegistration(db:PrismaClient,rawHandle:unknown,rawCode?:unknown) {
 const {rpID}=passkeyLabConfig(),handle=validateLabHandle(rawHandle);
 return db.$transaction(async tx=>{
  const cohort=await lockAdmission(tx);
  const hash=cohort&&typeof rawCode==="string"&&/^demo_[A-Za-z0-9_-]{32}$/.test(rawCode)?tokenHash(rawCode):null;
  if(cohort)await availableRegistrationInvite(tx,cohort,hash);
  if(await tx.passkeyLabAccount.findUnique({where:{handle}}))throw new WorkshopError("That demo handle is already in use.",409);
  const options=await generateRegistrationOptions({rpName:"HumanLand local passkey lab",rpID,userName:handle,userID:new TextEncoder().encode(randomUUID()),attestationType:"none",authenticatorSelection:{residentKey:"preferred",userVerification:"required"}});
  // One outstanding registration challenge per bounded slot; retry rotates the old challenge.
  if(hash)await tx.passkeyLabChallenge.deleteMany({where:{invitationHash:hash,purpose:"REGISTER"}});
  return {options,secret:await saveChallenge(tx,"REGISTER",handle,options.challenge,null,hash)};
 });
}
export async function finishLabRegistration(db:PrismaClient,secret:unknown,response:RegistrationResponseJSON){
 const {origin,rpID}=passkeyLabConfig();
 const challenge=await consumeChallenge(db,secret,"REGISTER");
 let v;
 try {v=await verifyRegistrationResponse({response,expectedChallenge:challenge.challenge,expectedOrigin:origin,expectedRPID:rpID,requireUserVerification:true})} catch {throw new WorkshopError("Passkey registration could not be verified. Start again.",400)}
 if(!v.verified || !v.registrationInfo) throw new WorkshopError("Passkey registration could not be verified.");
 const c=v.registrationInfo.credential;
 try {await db.$transaction(async tx=>{
  const cohort=await lockAdmission(tx);
  const invite=cohort?await availableRegistrationInvite(tx,cohort,challenge.invitationHash):null;
  if(!cohort&&challenge.invitationHash)throw new WorkshopError("This bounded registration is no longer available.",409);
  const account=await tx.passkeyLabAccount.create({data:{handle:challenge.handle,credentialId:c.id,publicKey:Buffer.from(c.publicKey),counter:BigInt(c.counter),transports:c.transports||[]}});
  if(invite){
   const membership=await tx.passkeyLabMembership.create({data:{accountId:account.id}});
   await tx.passkeyLabInvite.update({where:{id:invite.id},data:{membershipId:membership.id,usedAt:new Date()}});
  }
 })}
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
  const updated=await tx.passkeyLabAccount.updateMany({where:{id:account.id,credentialId:account.credentialId,counter:account.counter},data:{counter:BigInt(verification.authenticationInfo.newCounter)}});
  if(updated.count!==1) throw new WorkshopError("The passkey changed while signing in. Try again.",409);
  await tx.passkeyLabSession.create({data:{id:tokenHash(session),accountId:account.id,expiresAt:new Date(Date.now()+3600000)}});
 });
 return session;
}
export async function getLabSession(db:Pick<PrismaClient,"passkeyLabSession">,secret:unknown){
 passkeyLabConfig();
 if(typeof secret!=="string" || !/^[A-Za-z0-9_-]{43}$/.test(secret)) return null;
 const session=await db.passkeyLabSession.findUnique({where:{id:tokenHash(secret)},select:{expiresAt:true,account:{select:{handle:true,membership:{select:{revokedAt:true}}}}}});
 return session && session.expiresAt>new Date()?{handle:session.account.handle,labMembership:session.account.membership?(session.account.membership.revokedAt?"REVOKED" as const:"ACTIVE" as const):null}:null;
}
export async function endLabSession(db:PrismaClient,secret:unknown){
 passkeyLabConfig();
 if(typeof secret==="string" && /^[A-Za-z0-9_-]{43}$/.test(secret)) await db.passkeyLabSession.deleteMany({where:{id:tokenHash(secret)}});
}

// Prisma stores UTC in a PostgreSQL timestamp without a time zone. Read
// it as a Date like getLabSession instead of coercing it through the
// database connection's local time zone. Check again after lock waits.
export async function lockLabSession(tx:Prisma.TransactionClient,secret:unknown){
 if(typeof secret!=="string" || !/^[A-Za-z0-9_-]{43}$/.test(secret))
  throw new WorkshopError("Sign in to the local lab first.",401);
 const [session]=await tx.$queryRaw<Array<{accountId:string;expiresAt:Date}>>`
  SELECT "accountId","expiresAt" FROM "PasskeyLabSession"
  WHERE "id"=${tokenHash(secret)} FOR UPDATE`;
 if(!session || !(session.expiresAt>new Date()))throw new WorkshopError("Your local lab session expired. Sign in again.",401);
 const accounts=await tx.$queryRaw<Array<{id:string}>>`
  SELECT "id" FROM "PasskeyLabAccount" WHERE "id"=${session.accountId} FOR UPDATE`;
 if(!accounts.length)throw new WorkshopError("Lab account not found.",401);
 if(!(session.expiresAt>new Date()))throw new WorkshopError("Your local lab session expired. Sign in again.",401);
 return session.accountId;
}

/** One local recovery code per account; it is unrelated to human verification. */
export async function issueLabRecoveryCode(db:PrismaClient,session:unknown){
 passkeyLabConfig();
 const code=`recovery_${randomBytes(24).toString("base64url")}`;
 await db.$transaction(async tx=>{
  const accountId=await lockLabSession(tx,session);
  await tx.passkeyLabRecoveryCode.upsert({where:{accountId},create:{id:tokenHash(code),accountId,expiresAt:new Date(Date.now()+30*86400000)},update:{id:tokenHash(code),expiresAt:new Date(Date.now()+30*86400000)}});
 });
 return code;
}
export async function startLabRecovery(db:PrismaClient,rawHandle:unknown,rawCode:unknown){
 const {rpID}=passkeyLabConfig(),handle=validateLabHandle(rawHandle);
 if(typeof rawCode!=="string" || !/^recovery_[A-Za-z0-9_-]{32}$/.test(rawCode))throw new WorkshopError("Invalid demo handle or recovery code.",400);
 const hash=tokenHash(rawCode);
 const record=await db.passkeyLabRecoveryCode.findUnique({where:{id:hash},include:{account:true}});
 if(!record || record.account.handle!==handle || record.expiresAt<=new Date())throw new WorkshopError("Invalid demo handle or recovery code.",400);
 const options=await generateRegistrationOptions({rpName:"HumanLand local passkey lab",rpID,userName:handle,userID:new TextEncoder().encode(record.accountId),attestationType:"none",authenticatorSelection:{residentKey:"preferred",userVerification:"required"}});
 return {options,secret:await saveChallenge(db,"RECOVER",handle,options.challenge,hash)};
}
export async function finishLabRecovery(db:PrismaClient,secret:unknown,response:RegistrationResponseJSON){
 const {origin,rpID}=passkeyLabConfig();
 const challenge=await consumeChallenge(db,secret,"RECOVER");
 if(!challenge.recoveryHash)throw new WorkshopError("Recovery request is invalid. Start again.",400);
 let verification;
 try {verification=await verifyRegistrationResponse({response,expectedChallenge:challenge.challenge,expectedOrigin:origin,expectedRPID:rpID,requireUserVerification:true})}catch{throw new WorkshopError("Replacement passkey could not be verified. Start again.",400)}
 if(!verification.verified || !verification.registrationInfo)throw new WorkshopError("Replacement passkey could not be verified.");
 const c=verification.registrationInfo.credential;
 try {
  await db.$transaction(async tx=>{
   const current=await tx.passkeyLabAccount.findUnique({where:{handle:challenge.handle},select:{id:true}});
   if(!current)throw new WorkshopError("Recovery is no longer available.",409);
   // Other lab mutations lock their session before the account. Lock all existing
   // sessions in a stable order first so recovery follows the same order.
   await tx.$queryRaw`SELECT "id" FROM "PasskeyLabSession" WHERE "accountId"=${current.id} ORDER BY "id" FOR UPDATE`;
   const accounts=await tx.$queryRaw<Array<{id:string;credentialId:string}>>`SELECT "id", "credentialId" FROM "PasskeyLabAccount" WHERE "id"=${current.id} FOR UPDATE`;
   const account=accounts[0];
   if(!account)throw new WorkshopError("Recovery is no longer available.",409);
   if(account.credentialId===c.id)throw new WorkshopError("A replacement must use a new passkey.",409);
   const recovery=await tx.passkeyLabRecoveryCode.findUnique({where:{id:challenge.recoveryHash!}});
   if(!recovery || recovery.accountId!==account.id || recovery.expiresAt<=new Date())throw new WorkshopError("Recovery code was used, replaced or expired.",409);
   await tx.passkeyLabAccount.update({where:{id:account.id},data:{credentialId:c.id,publicKey:Buffer.from(c.publicKey),counter:BigInt(c.counter),transports:c.transports||[]}});
   await tx.passkeyLabRecoveryCode.delete({where:{id:recovery.id}});
   await tx.passkeyLabSession.deleteMany({where:{accountId:account.id}});
   await tx.passkeyLabChallenge.deleteMany({where:{handle:challenge.handle,purpose:{in:["AUTHENTICATE","RECOVER"]}}});
  });
 }catch(e){if(e instanceof Prisma.PrismaClientKnownRequestError && e.code==="P2002")throw new WorkshopError("That replacement passkey is already registered.",409);throw e}
}
