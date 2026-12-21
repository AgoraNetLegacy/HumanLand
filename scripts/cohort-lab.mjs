import { PrismaClient } from '@prisma/client';
import { assertLocalCohort,createCohort,closeCohort,cancelCohortSlot,COHORT_ID } from '../lib/cohort-lab.mjs';

const db=new PrismaClient();
try{
 assertLocalCohort();
 const url=new URL(process.env.DATABASE_URL||'');
 if(url.protocol!=='postgresql:'||!['localhost','127.0.0.1','[::1]'].includes(url.hostname))throw Error('This tool requires a local fictional PostgreSQL database.');
 const [action,argument,...extra]=process.argv.slice(2);
 if(extra.length)throw Error('Unexpected arguments.');
 if(action==='create'&&argument){
  const codes=await createCohort(db,Number(argument));
  console.log('Fictional cohort sealed. Copy these codes privately; they cannot be retrieved again.');
  for(const {slot,code} of codes)console.log(`Slot ${slot}: ${code}`);
 }else if(action==='close'&&!argument){await closeCohort(db);console.log('Fictional enrollment closed.');}
 else if(action==='cancel'&&argument){await cancelCohortSlot(db,Number(argument));console.log('Fictional slot cancelled.');}
 else if(action==='status'&&!argument){
  const cohort=await db.labAdmissionCohort.findUnique({where:{id:COHORT_ID},include:{invites:{select:{slot:true,usedAt:true,revokedAt:true,expiresAt:true},orderBy:{slot:'asc'}}}});
  if(!cohort)console.log('No bounded cohort; self-issued fixture mode.');
  else{
   console.log(`Fictional cohort: ${cohort.capacity} slots; enrollment ${cohort.closedAt?'closed':'open'}.`);
   for(const i of cohort.invites)console.log(`Slot ${i.slot}: ${i.usedAt?'redeemed':i.revokedAt?'cancelled':i.expiresAt<=new Date()?'expired':cohort.closedAt?'closed':'available'}`);
  }
 }else throw Error('Usage: npm run cohort:lab -- create <1–100> | status | cancel <slot> | close');
}catch(error){console.error(error instanceof Error?error.message:'Cohort action failed.');process.exitCode=1;}
finally{await db.$disconnect()}
