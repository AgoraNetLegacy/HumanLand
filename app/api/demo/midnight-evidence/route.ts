import { demoEnabled } from "@/lib/demo";
import { checkedMidnightEvidence } from "@/lib/midnight-evidence";

export const dynamic="force-dynamic";
export function GET(){
  if(!demoEnabled())return Response.json({error:"Unavailable."},{status:404});
  try{
    const {json}=checkedMidnightEvidence();
    return new Response(json,{headers:{
      "Content-Type":"application/json; charset=utf-8",
      "Content-Disposition":'attachment; filename="humanland-midnight-devnet-evidence.json"',
      "Cache-Control":"no-store",
      "X-Content-Type-Options":"nosniff"
    }});
  }catch{return Response.json({error:"Recorded evidence failed consistency checks."},{status:500});}
}
