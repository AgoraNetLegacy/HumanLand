import assert from "node:assert/strict";
import {cp, readdir} from "node:fs/promises";
import {join} from "node:path";

// Reproduce the seven migrations on main at 97ca4f4, then apply the rest.
export async function checkUpgrade({dir,run,pg,database,deploy}) {
  const migrations = join(dir,"prisma","migrations");
  const legacy = (await readdir("prisma/migrations")).filter(n=>/^2026122000000[0-6]_/.test(n));
  assert.equal(legacy.length,7);
  await cp("prisma/schema.prisma",join(dir,"prisma","schema.prisma"));
  for(const name of [...legacy,"migration_lock.toml"]) {
    await cp(join("prisma","migrations",name),join(migrations,name),{recursive:true});
  }
  await run(deploy,dir);
  const client=pg.getPgClient(database);
  await client.connect();
  try {
    await client.query(`
      INSERT INTO "Member" (id,handle,"displayName") VALUES
        ('a','alice','Alice'),('b','ben','Ben'),('c','casey','Casey');
      INSERT INTO "Workshop" (id,title,question,solving,"needToKnow",success)
        VALUES ('council-demo','Original workshop','Why?','Problem','Evidence','Result');
      INSERT INTO "WorkshopMember" ("workshopId","memberId",role) VALUES
        ('council-demo','a','facilitator'),('council-demo','b','participant'),('council-demo','c','participant');
      INSERT INTO "Round" (id,"workshopId",phase,kind,"closesAt")
        VALUES ('demo-round-one','council-demo','Define the problem','PRIMARY','2099-01-01');
      INSERT INTO "TurnUse" (id,"roundId","memberId",kind,"requestId")
        VALUES ('t','demo-round-one','a','PRIMARY','original-request');
      INSERT INTO "Contribution" (id,"workshopId","roundId","memberId","turnId",kind,body)
        VALUES ('entry','council-demo','demo-round-one','a','t','PRIMARY','Original observation');
    `);
    async function snapshot() {
      const tables = {};
      for (const table of ["Member","Workshop","WorkshopMember","Round","TurnUse","Contribution"]) {
        tables[table]=(await client.query('SELECT * FROM "' + table + '" ORDER BY 1,2')).rows;
      }
      return tables;
    }
    const before=await snapshot();
    // Stage the last pre-values schema so the migration sees real relationships.
    const boundary="20261229000048_circle_values";
    for(const name of await readdir("prisma/migrations")){
      if(name>=boundary||legacy.includes(name))continue;
      await cp(join("prisma","migrations",name),join(migrations,name),{recursive:true});
    }
    await run(deploy,dir);
    await client.query(`
      INSERT INTO "PasskeyLabAccount" (id,handle,"credentialId","publicKey")
        VALUES ('demo-a','upgrade_demo','fixture-key','fixture');
      INSERT INTO "PasskeyLabMembership" (id,"accountId") VALUES ('demo-m','demo-a');
      INSERT INTO "LabCircle" (id,name,"nameKey",topic,purpose,starter,"ownerId",revision)
        VALUES ('before-values','Shared parks','shared parks','Other','Shared winter paths','Who clears the path?','demo-m',2);
      INSERT INTO "LabCircleRevision" ("circleId",revision,purpose,rules)
        VALUES ('before-values',1,'Shared summer paths','Respect other members.');
      INSERT INTO "LabCircleLink" (id,"circleId","membershipId",saved,"joinedAt",following,question,"questionKey","postedAt")
        VALUES ('demo-link','before-values','demo-m',true,now(),true,'Where do we start?','fixture-question',now());
    `);
    const readCircle=async()=> (await client.query(`
      SELECT to_jsonb(c) AS charter, to_jsonb(r) AS prior, to_jsonb(l) AS link
      FROM "LabCircle" c JOIN "LabCircleRevision" r ON r."circleId"=c.id
        JOIN "LabCircleLink" l ON l."circleId"=c.id WHERE c.id='before-values'
    `)).rows[0];
    const circle=await readCircle();
    assert.ok(circle);
    circle.charter.valueIds=[];
    circle.prior.valueIds=[];
    await cp("prisma/migrations",migrations,{recursive:true});
    await run(deploy,dir);
    for(const step of ["migration","reseed"]) {
      if(step==="reseed") await run(["--experimental-strip-types","prisma/seed.ts"]);
      assert.deepEqual(await readCircle(),circle,step+" changed the existing circle, revision or link");
      for(const table of ["LabContractRevision","LabContractReview"]) {
        assert.equal((await client.query('SELECT 1 FROM "' + table + '" LIMIT 1')).rowCount,0,step+" created a contract record");
      }
      const after=await snapshot();
      // New columns are expected. Every original column and row must survive.
      for (const [table,rows] of Object.entries(before)) {
        assert.equal(after[table].length,rows.length,step+" changed "+table+" row count");
        rows.forEach((row,index)=>{
          for (const [key,value] of Object.entries(row)) {
            assert.deepEqual(after[table][index][key],value,step+" changed "+table+"."+key);
          }
        });
      }
    }
    console.log("Upgrade and reseed preserved workshop, members, roles, round, turn and contribution.");
  } finally { await client.end() }
}
