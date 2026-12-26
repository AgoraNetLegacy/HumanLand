import {stopIntroductions} from "./project-safety";
import { randomBytes } from "node:crypto";
import { Prisma, PrismaClient } from "@prisma/client";
import { lockLabSession,passkeyLabConfig,tokenHash } from "./passkey-lab";
import { WorkshopError } from "./workshop";
import { lockAdmission } from "./cohort-lab.mjs";

// Fictional admission only. Self-issued invitations are disabled permanently in a sealed cohort.
export async function issueLabInvite(db:PrismaClient,session:unknown){
 passkeyLabConfig();
 const code=`demo_${randomBytes(24).toString("base64url")}`;
 await db.$transaction(async tx=>{
  if(await lockAdmission(tx))throw new WorkshopError("This bounded cohort does not allow self-issued invitations.",403);
  const accountId=await lockLabSession(tx,session);
  await tx.passkeyLabInvite.create({data:{id:tokenHash(code),issuedById:accountId,expiresAt:new Date(Date.now()+86400000)}});
 });
 return code;
}
// A passkey session identifies the assigned account. Counts are immutable.
// Never accept a witness ID, expected count or release instruction from the form.
export async function recordAttendance(db:PrismaClient,session:unknown,observed:unknown){
 passkeyLabConfig();
 if(typeof observed!=="number" || !Number.isSafeInteger(observed) || observed<0 || observed>100)
  throw new WorkshopError("Enter a whole number from 0 to 100.");
 return db.$transaction(async tx=>{
  const cohort=await lockAdmission(tx);
  const accountId=await lockLabSession(tx,session);
  if(!cohort?.witnessed)throw new WorkshopError("No witness review is active.",409);
  const where={cohortId_accountId:{cohortId:cohort.id,accountId}};
  const witness=await tx.labAttendanceWitness.findUnique({where});
  if(!witness)throw new WorkshopError("Only an assigned witness can submit a count.",403);
  if(witness.observed===observed)return {replayed:true};
  if(witness.observed!==null)throw new WorkshopError("The submitted count cannot be changed.",409);
  if(cohort.closedAt || cohort.releasedAt)throw new WorkshopError("Witness review is closed.",409);
  await tx.labAttendanceWitness.update({where,data:{observed,submittedAt:new Date()}});
  return {replayed:false};
 });
}
export async function redeemLabInvite(db:PrismaClient,session:unknown,code:unknown){
 passkeyLabConfig();
 if(typeof code!=="string" || !/^demo_[A-Za-z0-9_-]{32}$/.test(code))throw new WorkshopError("Enter a valid demo invitation.");
 const id=tokenHash(code);
 return db.$transaction(async tx=>{
  const cohort=await lockAdmission(tx);
  const accountId=await lockLabSession(tx,session);
  if(cohort?.witnessed){
   if(!cohort.releasedAt)throw new WorkshopError("Enrollment is on hold for witness review.",409);
   if(await tx.labAttendanceWitness.findUnique({where:{cohortId_accountId:{cohortId:cohort.id,accountId}}}))
    throw new WorkshopError("Witness accounts cannot claim participant slots.",403);
  }
  const invites=await tx.$queryRaw<Array<{id:string;cohortId:string|null;membershipId:string|null;usedAt:Date|null;revokedAt:Date|null;expiresAt:Date}>>`SELECT "id", "cohortId", "membershipId", "usedAt", "revokedAt", "expiresAt" FROM "PasskeyLabInvite" WHERE "id"=${id} FOR UPDATE`;
  const invite=invites[0];
  if(!invite || invite.cohortId!==(cohort?.id??null))throw new WorkshopError("This demo invitation is invalid or expired.",409);
  const existing=await tx.passkeyLabMembership.findUnique({where:{accountId}});
  if(invite.usedAt){
   if(existing && invite.membershipId===existing.id)return {id:existing.id,replayed:true};
   throw new WorkshopError("This demo invitation has already been used.",409);
  }
  if(cohort?.closedAt)throw new WorkshopError("Fictional cohort enrollment is closed.",409);
  if(invite.revokedAt || invite.expiresAt<=new Date())throw new WorkshopError("This demo invitation is invalid or expired.",409);
  if(existing)throw new WorkshopError("This lab account already has a demo membership.",409);
  const membership=await tx.passkeyLabMembership.create({data:{accountId}});
  await tx.passkeyLabInvite.update({where:{id},data:{membershipId:membership.id,usedAt:new Date()}});
  return {id:membership.id,replayed:false};
 });
}

export async function revokeLabInvite(db:PrismaClient,session:unknown,code:unknown){
 passkeyLabConfig();
 if(typeof code!=="string" || !/^demo_[A-Za-z0-9_-]{32}$/.test(code))throw new WorkshopError("Enter a valid demo invitation.");
 const id=tokenHash(code);
 return db.$transaction(async tx=>{
  await lockAdmission(tx);
  const accountId=await lockLabSession(tx,session);
  const rows=await tx.$queryRaw<Array<{id:string;issuedById:string|null;usedAt:Date|null;revokedAt:Date|null}>>`SELECT "id", "issuedById", "usedAt", "revokedAt" FROM "PasskeyLabInvite" WHERE "id"=${id} FOR UPDATE`;
  const invite=rows[0];
  if(!invite || invite.issuedById!==accountId)throw new WorkshopError("Demo invitation not found.",404);
  if(invite.usedAt)throw new WorkshopError("An already redeemed demo invitation cannot be revoked.",409);
  if(invite.revokedAt)return {replayed:true};
  await tx.passkeyLabInvite.update({where:{id},data:{revokedAt:new Date()}});
  return {replayed:false};
 });
}

/** A demo revocation retains the same record to prevent automatic re-enrollment. */
export async function revokeLabMembership(db:PrismaClient,session:unknown){
 passkeyLabConfig();
 return db.$transaction(async tx=>{
  const accountId=await lockLabSession(tx,session);
  const membership=await tx.passkeyLabMembership.findUnique({where:{accountId}});
  if(!membership)throw new WorkshopError("No demo membership exists for this account.",404);
  if(membership.revokedAt)return {replayed:true};
  await tx.passkeyLabMembership.update({where:{id:membership.id},data:{revokedAt:new Date()}});
  await stopIntroductions(tx,{membershipId:membership.id});
  return {replayed:false};
 });
}

/** Aggregate demo counts from one consistent snapshot; no invitation codes are returned. */
export async function reconcileLabInvitations(db:PrismaClient,session:unknown){
 passkeyLabConfig();
 return db.$transaction(async tx=>{
  const accountId=await lockLabSession(tx,session);
  const now=new Date();
  const [invites,memberships,cohort]=await Promise.all([
   tx.passkeyLabInvite.findMany({select:{membershipId:true,usedAt:true,revokedAt:true,expiresAt:true,cohortId:true,slot:true}}),
   tx.passkeyLabMembership.findMany({select:{id:true,revokedAt:true}}),
   tx.labAdmissionCohort.findUnique({where:{id:"bounded-fictional"}})
  ]);
  let redeemed=0,revoked=0,expired=0,available=0,closed=0,discrepancies=0;
  const held=!!cohort?.witnessed && !cohort.releasedAt;
  const witness=cohort?.witnessed?await tx.labAttendanceWitness.findUnique({
   where:{cohortId_accountId:{cohortId:cohort.id,accountId}},select:{observed:true}
  }):null;
  if(cohort && invites.length!==(held?0:cohort.capacity))discrepancies++;
  const linked=new Set<string>();
  for(const i of invites){
   if(i.usedAt){redeemed++;if(i.membershipId)linked.add(i.membershipId)}
   else if(i.revokedAt)revoked++;
   else if(i.expiresAt<=now)expired++;
   else if(cohort?.closedAt)closed++;
   else available++;
   if(i.cohortId!==(cohort?.id??null) || (cohort && (i.slot===null || i.slot<1 || i.slot>cohort.capacity)))discrepancies++;
   if((i.usedAt && i.revokedAt) || (!!i.usedAt!==!!i.membershipId))discrepancies++;
  }
  for(const m of memberships)if(!linked.has(m.id))discrepancies++;
  return {witness,held,issued:invites.length,redeemed,revoked,expired,available,closed,cohort:cohort?{capacity:held?null:cohort.capacity,closed:!!cohort.closedAt}:null,memberships:memberships.length,revokedMemberships:memberships.filter(m=>m.revokedAt).length,discrepancies};
 },{isolationLevel:Prisma.TransactionIsolationLevel.RepeatableRead});
}

const labRound="fictional-round-one";
export async function submitLabTurn(db:PrismaClient,session:unknown,body:unknown,requestId:unknown){
 passkeyLabConfig();
 if(typeof body!=="string" || !body.trim() || body.trim().length>1000)throw new WorkshopError("Write a fictional contribution of up to 1,000 characters.");
 if(typeof requestId!=="string" || !/^[A-Za-z0-9-]{8,100}$/.test(requestId))throw new WorkshopError("Invalid demo request.");
 const text=body.trim();
 return db.$transaction(async tx=>{
  const accountId=await lockLabSession(tx,session);
  const membership=await tx.passkeyLabMembership.findUnique({where:{accountId}});
  if(!membership || membership.revokedAt)throw new WorkshopError("An active demo membership is required for this fictional turn.",403);
  const prior=await tx.passkeyLabTurn.findUnique({where:{membershipId_requestId:{membershipId:membership.id,requestId}}});
  if(prior){if(prior.body!==text || prior.roundId!==labRound)throw new WorkshopError("This request was used for a different contribution.",409);return {replayed:true}}
  const used=await tx.passkeyLabTurn.findUnique({where:{roundId_membershipId:{roundId:labRound,membershipId:membership.id}}});
  if(used)throw new WorkshopError("This demo membership has already used its turn.",409);
  await tx.passkeyLabRound.upsert({where:{id:labRound},update:{},create:{id:labRound}});
  await tx.passkeyLabTurn.create({data:{roundId:labRound,membershipId:membership.id,requestId,body:text}});
  return {replayed:false};
 });
}
export async function getLabTurn(db:PrismaClient,session:unknown){
 passkeyLabConfig();
 return db.$transaction(async tx=>{
  const accountId=await lockLabSession(tx,session);
  const membership=await tx.passkeyLabMembership.findUnique({where:{accountId}});
  if(!membership || membership.revokedAt)return null;
  const turn=await tx.passkeyLabTurn.findUnique({where:{roundId_membershipId:{roundId:labRound,membershipId:membership.id}}});
  return turn?{body:turn.body}:null;
 });
}

// The guided local flow issues and redeems one fictional invitation in a
// single transaction. No transferable code or additional account is created.
export async function activateDemoMembership(db:PrismaClient,session:unknown,handle:unknown) {
 passkeyLabConfig();
 return db.$transaction(async tx=>{
  if(await lockAdmission(tx))throw new WorkshopError("This cohort requires organizer admission.",403);
  const accountId=await lockLabSession(tx,session);
  const account=await tx.passkeyLabAccount.findUnique({where:{id:accountId},
   select:{handle:true,membership:{select:{revokedAt:true}}}});
  if(!account || account.handle!==handle)throw new WorkshopError("Account changed. Reload before continuing.",409);
  if(account.membership?.revokedAt)throw new WorkshopError("This demo membership was revoked.",403);
  if(account.membership)return {replayed:true};
  const now=new Date();
  const membership=await tx.passkeyLabMembership.create({data:{accountId}});
  await tx.passkeyLabInvite.create({data:{id:tokenHash(randomBytes(32).toString("base64url")),issuedById:accountId,
   expiresAt:new Date(now.getTime()+86400000),usedAt:now,membershipId:membership.id}});
  return {replayed:false};
 });
}
