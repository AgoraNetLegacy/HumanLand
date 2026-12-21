import { createHash,randomBytes } from 'node:crypto';

export const COHORT_ID='bounded-fictional';
const hash=code=>createHash('sha256').update(code).digest('hex');
export function assertLocalCohort(){
 if(process.env.NODE_ENV==='production'||process.env.DEMO_MODE!=='true')throw Error('Bounded admission is available only in local demo mode.');
}
// Serialize admission changes, including the initial seal, across application processes.
export async function lockAdmission(tx){
 await tx.$executeRaw`SELECT pg_advisory_xact_lock(481516,2342)`;
 return tx.labAdmissionCohort.findUnique({where:{id:COHORT_ID}});
}
export async function createCohort(db,capacity){
 assertLocalCohort();
 if(!Number.isSafeInteger(capacity)||capacity<1||capacity>100)throw Error('Choose a capacity from 1 to 100.');
 const codes=Array.from({length:capacity},(_,index)=>({slot:index+1,code:`demo_${randomBytes(24).toString('base64url')}`}));
 await db.$transaction(async tx=>{
  if(await lockAdmission(tx))throw Error('A bounded cohort has already been sealed.');
  if(await tx.passkeyLabInvite.count()||await tx.passkeyLabMembership.count())throw Error('Use a fresh fictional database with no invitations or memberships.');
  await tx.labAdmissionCohort.create({data:{id:COHORT_ID,capacity}});
  const expiresAt=new Date(Date.now()+86400000);
  await tx.passkeyLabInvite.createMany({data:codes.map(({slot,code})=>({id:hash(code),cohortId:COHORT_ID,slot,expiresAt}))});
 });
 return codes;
}
export async function closeCohort(db){
 assertLocalCohort();
 return db.$transaction(async tx=>{
  const cohort=await lockAdmission(tx);if(!cohort)throw Error('No bounded cohort exists.');
  if(!cohort.closedAt)await tx.labAdmissionCohort.update({where:{id:COHORT_ID},data:{closedAt:new Date()}});
 });
}
export async function cancelCohortSlot(db,slot){
 assertLocalCohort();
 if(!Number.isSafeInteger(slot)||slot<1||slot>100)throw Error('Choose a valid slot number.');
 return db.$transaction(async tx=>{
  if(!await lockAdmission(tx))throw Error('No bounded cohort exists.');
  const invite=await tx.passkeyLabInvite.findUnique({where:{cohortId_slot:{cohortId:COHORT_ID,slot}}});
  if(!invite)throw Error('Slot not found.');
  if(invite.usedAt)throw Error('A redeemed slot cannot be cancelled.');
  if(!invite.revokedAt)await tx.passkeyLabInvite.update({where:{id:invite.id},data:{revokedAt:new Date()}});
 });
}
