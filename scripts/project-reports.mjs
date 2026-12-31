// Operator-only local fictional queue. No HTTP route or caller-provided database.
import {PrismaClient} from "@prisma/client";
import {purgeExpiredCollaboration} from "../lib/project-retention.mjs";

const [command="list",id,...other]=process.argv.slice(2);
if(process.env.NODE_ENV==="production"||other.length||
  !((["list","purge"].includes(command)&&id===undefined)||
    (command==="resolve"&&typeof id==="string"&&/^[a-z0-9]{1,64}$/.test(id)))){
  throw Error("Use projects:reports with list, purge or resolve REPORT_ID in the local demo.");
}
const db=new PrismaClient({datasourceUrl:"postgresql://humanland:humanland@127.0.0.1:55432/humanland?schema=public"});
try{
  await db.$transaction(async tx=>{await purgeExpiredCollaboration(tx)});
  if(command==="list"){
    const reports=await db.labProjectReport.findMany({where:{expiresAt:{gt:new Date()}},
      orderBy:[{createdAt:"asc"},{id:"asc"}]});
    // Escape controls and bidi formatting in untrusted excerpts before terminal display.
    console.log("Fictional reports for local review. The reporter has already blocked the subject.");
    for(const row of reports)console.log(JSON.stringify(row).replace(/[\u007f-\u009f\u2028-\u202e\u2066-\u2069]/g,"�"));
    console.log(reports.length+" pending. Resolve removes the report and any attached excerpt.");
  }else if(command==="resolve"){
    const result=await db.labProjectReport.deleteMany({where:{id}});
    console.log(result.count?"Report removed. The block remains.":"No pending report found.");
  }
}finally{await db.$disconnect()}
