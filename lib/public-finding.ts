import type { Finding, PrismaClient } from "@prisma/client";
import type { PublicFinding, PublicRecord } from "./public-record.mjs";

const fields={
 version:true,summary:true,dissent:true,nextStep:true,publishedAt:true,invalidatedAt:true,
 changeKind:true,baseVersion:true,changeNote:true,reviewAt:true
} as const;

export function publicFinding(f:Pick<Finding,keyof typeof fields>):PublicFinding {
 const result:PublicFinding={
  version:f.version,summary:f.summary,dissent:f.dissent,nextStep:f.nextStep,
  publishedAt:f.publishedAt.toISOString(),invalidatedAt:f.invalidatedAt?.toISOString()??null
 };
 if(f.changeKind && f.reviewAt)result.tracking={
  kind:f.changeKind,baseVersion:f.baseVersion,note:f.changeNote,reviewAt:f.reviewAt.toISOString()
 };
 return result;
}

// The anonymous page and export read the same fields. No private relations or previews.
export async function readPublicRecord(db:PrismaClient,id:string):Promise<PublicRecord|null>{
 const w=await db.workshop.findUnique({where:{id},select:{
  title:true,question:true,findings:{orderBy:{version:"desc"},select:fields}
 }});
 if(!w?.findings.length)return null;
 return {title:w.title,question:w.question,findings:w.findings.map(publicFinding)};
}
