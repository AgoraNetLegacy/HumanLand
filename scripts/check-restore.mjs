// Compare two explicitly isolated fictional databases after a backup/restore drill.
import { PrismaClient } from "@prisma/client";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";

const sourceUrl=process.env.HUMANLAND_RESTORE_SOURCE;
const restoredUrl=process.env.HUMANLAND_RESTORE_TARGET;
function check(url,name){
 const parsed=new URL(url||"");
 if(parsed.protocol!=="postgresql:"||!["localhost","127.0.0.1","[::1]"].includes(parsed.hostname)||parsed.pathname!=="/"+name)throw Error("Restore check requires dedicated localhost fictional databases.");
}
check(sourceUrl,"humanland_cohort_browser");check(restoredUrl,"humanland_restore_test");
const source=new PrismaClient({datasourceUrl:sourceUrl}),restored=new PrismaClient({datasourceUrl:restoredUrl});
async function snapshot(db){
 // Compare all records (including stored digests), not just row counts. Never print their content.
 return db.$transaction(async tx=>{
  const names=await tx.$queryRaw`SELECT tablename FROM pg_tables WHERE schemaname='public' ORDER BY tablename`;
  const result={};
  for(const {tablename} of names){
   if(tablename==="_prisma_migrations")continue;
   // Identifier is from the database catalog, and explicitly constrained before quoting.
   if(!/^[A-Za-z][A-Za-z0-9_]*$/.test(tablename))throw Error("Unexpected table name.");
   const rows=await tx.$queryRawUnsafe(`SELECT to_jsonb(t)::text AS row FROM "${tablename}" t ORDER BY to_jsonb(t)::text COLLATE "C"`);
   const h=createHash("sha256");
   for(const {row} of rows)h.update(JSON.stringify(row)+"\n");
   result[tablename]={count:rows.length,digest:h.digest("hex")};
  }
  return result;
 },{isolationLevel:"RepeatableRead"});
}
try{
 const a=await snapshot(source),b=await snapshot(restored);
 assert.ok(a.LabAdmissionCohort?.count===1 && a.PasskeyLabInvite?.count===3 && a.PasskeyLabMembership?.count===1 && a.PasskeyLabAccount?.count===3 && a.LabAttendanceWitness?.count===2 && a.Workshop?.count>=1,"Source does not contain the expected bounded test fixtures.");
 assert.deepEqual(b,a,"Restored fictional table counts or contents differ.");
 // Exercise the restored application queries as well as raw table content.
 const cohort=await restored.labAdmissionCohort.findUniqueOrThrow({where:{id:"bounded-fictional"},include:{invites:true,witnesses:true}});
 assert.ok(cohort.closedAt && cohort.capacity===3);
 assert.ok(cohort.witnessed && cohort.releasedAt && cohort.witnesses.length===2);
 assert.ok(cohort.witnesses.every(w=>w.observed===cohort.capacity&&w.submittedAt));
 const membership=await restored.passkeyLabMembership.findFirstOrThrow();
 assert.ok(cohort.witnesses.every(w=>w.accountId!==membership.accountId));
 assert.equal(cohort.invites.filter(x=>x.usedAt).length,1);
 assert.equal(cohort.invites.filter(x=>x.revokedAt).length,1);
 assert.equal(cohort.invites.filter(x=>!x.usedAt&&!x.revokedAt).length,1);
 console.log("Fictional backup/restore contents and capped membership invariants match.");
}finally{await Promise.all([source.$disconnect(),restored.$disconnect()])}
