import {examples} from "../lib/circle-topics.mjs";
import { PrismaClient } from "@prisma/client";
const db = new PrismaClient();
async function main() {
  if (process.env.NODE_ENV === "production" || process.env.DEMO_MODE !== "true") throw new Error("The fictional seed requires DEMO_MODE=true outside production.");
  const members = await Promise.all(["alice","ben","casey"].map(handle => db.member.upsert({where:{handle},update:{},create:{handle,displayName:handle[0].toUpperCase()+handle.slice(1)}})));
  const id="council-demo";
  await db.workshop.upsert({where:{id},update:{},create:{
    id,title:"Making public promises easier to follow",
    question:"How should a council report a public commitment when several institutions share the authority and funding to deliver it?",
    solving:"Residents should be able to understand what was promised, what has happened and what remains outside the council's control.",
    needToKnow:"The original commitment, council decisions, funding conditions and perspectives of the people affected.",
    success:"A resident can identify the next decision, who is responsible and when progress will be reviewed.",
    members:{create:members.map((member,i)=>({memberId:member.id,role:i===0?"facilitator":"participant"}))},
    frames:{create:{solving:"Residents should be able to understand what was promised, what has happened and what remains outside the council's control.",needToKnow:"The original commitment, council decisions, funding conditions and perspectives of the people affected.",success:"A resident can identify the next decision, who is responsible and when progress will be reviewed."}},
    rounds:{create:{id:"demo-round-one",phase:"Define the problem",kind:"PRIMARY",closesAt:new Date("2099-01-01T00:00:00Z")}}
  }});
  for(const circle of examples){
    await db.labCircle.upsert({where:{id:circle.id},update:{},create:{...circle,nameKey:circle.name.toLowerCase()}});
  }
  console.log("Fictional workshop ready. Select Alice, Ben or Casey in the local demo.");
}
main().finally(()=>db.$disconnect());
