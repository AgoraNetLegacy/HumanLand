import assert from "node:assert/strict";

// Called only by the temporary embedded database runner. Check the planner's
// chosen access paths, not a wall-clock threshold that depends on runner load.
export async function checkWorkshopReads(client){
 const query=async sql=>(await client.query(sql)).rows;
 const [db]=await query('SELECT current_database() AS name');
 assert.equal(db.name,"humanland_read_test");
 await query(`
 INSERT INTO "Workshop" (id,title,question,solving,"needToKnow",success)
 SELECT 'w'||x,'Example','Question','Scope','Evidence','Outcome' FROM generate_series(1,500) x;
 INSERT INTO "Member" (id,handle,"displayName")
 SELECT 'm'||x,'demo'||x,'Test member' FROM generate_series(1,50000) x;
 INSERT INTO "Round" (id,"workshopId",phase,kind,"closesAt")
 SELECT 'r'||x,'w'||x,'Test','PRIMARY',now() FROM generate_series(1,500) x;
 INSERT INTO "WorkshopMember" ("workshopId","memberId",role)
 SELECT 'w'||((x-1)/100+1),'m'||x,'participant' FROM generate_series(1,50000) x;
 INSERT INTO "TurnUse" (id,"memberId","roundId",kind,"requestId")
 SELECT 't'||x,'m'||x,'r'||((x-1)/100+1),'PRIMARY','req'||x FROM generate_series(1,50000) x;
 INSERT INTO "Contribution" (id,"workshopId","roundId","memberId","turnId",kind,body)
 SELECT 'c'||x,'w'||((x-1)/100+1),'r'||((x-1)/100+1),'m'||x,'t'||x,'PRIMARY',repeat('sample ',40) FROM generate_series(1,50000) x;
 INSERT INTO "ContributionRevision" (id,"contributionId",body)
 SELECT 'v'||x,'c'||x,repeat('changed ',20) FROM generate_series(1,50000) x;
 ANALYZE "WorkshopMember"; ANALYZE "Contribution"; ANALYZE "ContributionRevision";`);
 const ids=Array.from({length:100},(_,i)=>"'c"+(9901+i)+"'").join(",");
 const cases=[
  ["Contribution_workshopId_createdAt_idx",100,`SELECT * FROM "Contribution" WHERE "workshopId"='w100' ORDER BY "createdAt"`],
  ["ContributionRevision_contributionId_createdAt_idx",100,`SELECT * FROM "ContributionRevision" WHERE "contributionId" IN (${ids}) ORDER BY "createdAt"`],
  ["WorkshopMember_memberId_workshopId_idx",1,`SELECT "workshopId" FROM "WorkshopMember" WHERE "memberId"='m9911'`]
 ];
 function uses(node,name){
  return node["Index Name"]===name||node.Plans?.some(child=>uses(child,name));
 }
 for(const [index,rows,sql] of cases){
  const times=[];
  for(let i=0;i<8;i++){
   const [record]=await query("EXPLAIN (ANALYZE,BUFFERS,FORMAT JSON) "+sql);
   const result=record["QUERY PLAN"][0];
   assert.equal(result.Plan["Actual Rows"],rows);
   assert.ok(uses(result.Plan,index),"Unexpected plan for "+index);
   if(i)times.push(result["Execution Time"]);
  }
  console.log(index,"| rows",rows,"| median ms",times.sort((a,b)=>a-b)[3]);
 }
}
