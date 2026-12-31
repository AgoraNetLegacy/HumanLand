import {hasMembershipModels} from "./community-models.mjs";
import { createHash,randomBytes } from 'node:crypto';

export const COHORT_ID='bounded-fictional';
const hash=code=>createHash('sha256').update(code).digest('hex');
export function assertLocalCohort(){
 if(process.env.NODE_ENV==='production'||process.env.DEMO_MODE!=='true')throw Error('Bounded admission is available only in local demo mode.');
}
// Serialize admission changes, including the initial seal, across application processes.
export async function lockAdmission(tx){
 if(!hasMembershipModels(tx))throw Error("Admission requires an updated Prisma client. Restart with npm run demo.");
 await tx.$executeRaw`SELECT pg_advisory_xact_lock(481516,2342)`;
 return tx.labAdmissionCohort.findUnique({where:{id:COHORT_ID}});
}
// The same transaction lock covers both admission modes, from the first
// eligibility check until every invitation digest has been committed.
async function seal(tx,capacity,handles){
 if(!Number.isSafeInteger(capacity)||capacity<1||capacity>100)throw Error('Choose a capacity from 1 to 100.');
 if(await lockAdmission(tx))throw Error('A bounded cohort has already been sealed.');
 if(await tx.passkeyLabInvite.count()||await tx.passkeyLabMembership.count())throw Error('Use a fresh fictional database with no invitations or memberships.');
 const data={id:COHORT_ID,capacity};
 if(handles!==undefined){
  if(!Array.isArray(handles)||handles.length!==2||!handles.every(h=>typeof h==='string')||handles[0]===handles[1])
   throw Error('Choose two different registered witness accounts.');
  const accounts=await tx.passkeyLabAccount.findMany({where:{handle:{in:handles}},select:{id:true},orderBy:{id:'asc'}});
  if(accounts.length!==2)throw Error('Both witnesses need registered lab accounts.');
  data.witnessed=true;
  data.witnesses={create:accounts.map(({id},i)=>({accountId:id,seat:i+1}))};
 }
 await tx.labAdmissionCohort.create({data});
}
async function issueSlots(tx,capacity){
 const codes=Array.from({length:capacity},(_,index)=>({slot:index+1,code:`demo_${randomBytes(24).toString('base64url')}`}));
 const expiresAt=new Date(Date.now()+86400000);
 await tx.passkeyLabInvite.createMany({data:codes.map(({slot,code})=>({id:hash(code),cohortId:COHORT_ID,slot,expiresAt}))});
 return codes;
}
export async function createCohort(db,capacity){
 assertLocalCohort();
 return db.$transaction(async tx=>{
  await seal(tx,capacity);
  return issueSlots(tx,capacity);
 });
}
export async function prepareWitnessedCohort(db,capacity,handles){
 assertLocalCohort();
 if(handles===undefined)throw Error('Two witness accounts are required.');
 await db.$transaction(tx=>seal(tx,capacity,handles));
}
// Never give the operator a partial count or per-witness progress.
export function witnessStatus(cohort){
 if(cohort.closedAt)return 'closed';
 if(!cohort.witnessed)return 'ordinary';
 if(cohort.releasedAt)return 'released';
 if(cohort.witnesses.length!==2)return 'blocked';
 if(cohort.witnesses.some(w=>w.observed===null))return 'pending';
 return cohort.witnesses.every(w=>w.observed===cohort.capacity)?'ready':'disputed';
}
export async function releaseWitnessedCohort(db){
 assertLocalCohort();
 return db.$transaction(async tx=>{
  const cohort=await lockAdmission(tx);
  if(!cohort?.witnessed)throw Error('No witnessed cohort exists.');
  const witnesses=await tx.labAttendanceWitness.findMany({where:{cohortId:COHORT_ID},select:{observed:true}});
  const status=witnessStatus({...cohort,witnesses});
  if(status!=='ready')throw Error(`Cannot release invitations (${status}).`);
  if(await tx.passkeyLabInvite.count()||await tx.passkeyLabMembership.count())throw Error('Unexpected admission records. Release blocked.');
  await tx.labAdmissionCohort.update({where:{id:COHORT_ID},data:{releasedAt:new Date()}});
  return issueSlots(tx,cohort.capacity);
 });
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
