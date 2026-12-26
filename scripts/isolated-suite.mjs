import EmbeddedPostgres from "embedded-postgres";
import { randomBytes } from "node:crypto";
import { mkdtemp, readFile, rm, cp } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { createServer } from "node:net";
import { spawn } from "node:child_process";
import { fileURLToPath } from "node:url";

const cwd=fileURLToPath(new URL("../",import.meta.url));
// Fixed entry points only. Neither the database name nor the test command
// comes from the caller's environment, a connection string or a CLI flag.
export async function runIsolatedSuite(suite){
 if(process.argv.length!==2||!["sentinel","assurance","platform","admission","reads","upgrade"].includes(suite))throw Error("Isolated tests accept no arguments or target database.");
 const sentinel=suite==="sentinel",admission=suite==="admission";
 const database=suite==="reads"?"humanland_read_test":admission?"humanland_admission_test":sentinel?"humanland_sentinel_test":"humanland_test";
 const dir=await mkdtemp(join(tmpdir(),"humanland-trial-"));
 const password=randomBytes(24).toString("hex");
 let pg,started=false;
 const port=await new Promise((resolve,reject)=>{
  const server=createServer();server.once("error",reject);
  server.listen(0,"127.0.0.1",()=>{const port=server.address().port;server.close(error=>error?reject(error):resolve(port))});
 });
 const report=join(dir,"report.json");
 // Never read .env or use the developer's normal database, secrets or provider.
 const env={...process.env,CHECKPOINT_DISABLE:"1",NODE_ENV:"test",DEMO_MODE:"true",DATABASE_URL:`postgresql://humanland:${password}@127.0.0.1:${port}/${database}?schema=public`,
  HUMANLAND_ADMISSION_TRIAL_OUTPUT:admission?report:"",
  DIRECT_URL:"",HUMANLAND_PASSKEY_LAB_ORIGIN:"http://localhost:3000",HUMANLAND_CHECKPOINT_PROVIDER:"PUZZLE",
  HUMANLAND_TURNSTILE_SITE_KEY:"",HUMANLAND_TURNSTILE_SECRET_KEY:"",HUMANLAND_ASSURANCE_FIXTURE:sentinel?"1":"",HUMANLAND_SENTINEL_TRIAL:sentinel?"1":"",HUMANLAND_SENTINEL_TRIAL_OUTPUT:sentinel?report:""};
 function run(args,workingDir=cwd){
  return new Promise((resolve,reject)=>{
   const child=spawn(process.execPath,args,{cwd:workingDir,env,stdio:["ignore",process.stderr,process.stderr]});
   child.once("error",reject);child.once("exit",(code,signal)=>code===0?resolve():reject(Error(`Trial subprocess failed (${code??signal})`)));
  });
 }
 try{
  pg=new EmbeddedPostgres({databaseDir:join(dir,"postgres"),user:"humanland",password,port,persistent:true,postgresFlags:["-h","127.0.0.1","-c","unix_socket_directories="],onLog:()=>{},onError:()=>{}});
  await pg.initialise();await pg.start();started=true;await pg.createDatabase(database);
  const deploy=[join(cwd,"node_modules/prisma/build/index.js"),"migrate","deploy","--schema","prisma/schema.prisma"];
  if(suite==="upgrade"){
   const {checkUpgrade}=await import("./check-upgrade.mjs");
   await checkUpgrade({dir,run,pg,database,deploy});
   return;
  }
  await cp(join(cwd,"prisma"),join(dir,"prisma"),{recursive:true});
  await run(deploy,dir);
  if(suite==="reads"){
   await run([join(cwd,"node_modules/prisma/build/index.js"),"migrate","diff","--from-schema-datasource","prisma/schema.prisma","--to-schema-datamodel","prisma/schema.prisma","--exit-code"],dir);
   const {checkWorkshopReads}=await import("./check-workshop-reads.mjs");
   const client=pg.getPgClient(database);
   await client.connect();
   try{await checkWorkshopReads(client)}finally{await client.end()}
   return;
  }
  await run(["node_modules/vitest/vitest.mjs","run",...(suite==="assurance"?["tests/participation-assurance.test.ts","--reporter=verbose","--silent=false"]:[]),...(admission||sentinel?["--config",suite+"-trial.config.mjs"]:[]),"--maxWorkers=1"]);
  if(sentinel||admission)console.log(await readFile(report,"utf8"));
 }finally{
  try{if(started)await pg.stop()}finally{await rm(dir,{recursive:true,force:true})}
 }
}
