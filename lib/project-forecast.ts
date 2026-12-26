import type {Prisma} from "@prisma/client";
import {CommunityUpdateRequired} from "./community-db";
import {WorkshopError} from "./workshop-error";

type Tx=Prisma.TransactionClient;
type Prediction={rule:string;prediction:string;confidence:number;rationale:string};
type Plan={sourceVersion:number;reviewOn:string;metric:string;publishedAt:Date|null};
type Update=Plan&{kind:string;observed:string|null};

export const deadline=(date:string)=>Date.parse(date+"T23:59:59.999Z");

// Resolve once against the immediate public successor. No searching ahead for
// a better fit, and no borrowing the project's success threshold.
export function resolveForecast(f:Pick<Prediction,"prediction"|"rule">,plan:Plan,update:Update|undefined,now:number){
  const end=deadline(plan.reviewOn);
  if(!plan.publishedAt)return now>end?"Inconclusive":"Awaiting publication";
  if(!update?.publishedAt)return now>end?"Inconclusive":"Awaiting result";
  if(update.kind!=="RESULT"||update.sourceVersion!==plan.sourceVersion||update.metric!==plan.metric||
    update.reviewOn!==plan.reviewOn||update.observed===null||update.publishedAt.getTime()>end||
    update.publishedAt<plan.publishedAt)return "Inconclusive";
  const actual=Number(update.observed),expected=Number(f.prediction);
  if(!Number.isFinite(actual)||!Number.isFinite(expected))return "Inconclusive";
  const met=f.rule==="EXACT"?actual===expected:f.rule==="AT_LEAST"?actual>=expected:actual<=expected;
  return met?"Matched":"Missed";
}

export async function myForecast(tx:Tx,membershipId:string,workshopId:string){
  if(!tx.labProjectForecast)throw new CommunityUpdateRequired();
  const row=await tx.labProjectForecast.findFirst({
    where:{membershipId,plan:{workshopId,version:1,kind:"PLAN"}},
    select:{prediction:true,rule:true,confidence:true,rationale:true,createdAt:true,dispute:true,
      plan:{select:{metric:true,reviewOn:true,target:true,direction:true,sourceVersion:true,publishedAt:true}}}
  });
  if(!row)return null;
  const updates=row.plan.publishedAt?await tx.labProjectEdition.findMany({
    where:{workshopId,version:{gt:1},publishedAt:{not:null}},orderBy:{version:"asc"},
    select:{version:true,kind:true,metric:true,sourceVersion:true,observed:true,reviewOn:true,publishedAt:true,changeNote:true}
  }):[];
  const first=updates[0];
  const outcome=first&&first.version!==2?"Inconclusive":resolveForecast(row,row.plan,first,Date.now());
  return {...row,outcome,updates};
}

// Caller holds workshop and session locks and checks current source and draft.
export async function recordForecast(tx:Tx,membershipId:string,planId:string,reviewOn:string,data:Prediction){
  if(!tx.labProjectForecast)throw new CommunityUpdateRequired();
  if(deadline(reviewOn)<Date.now())throw new WorkshopError("The forecast deadline has passed.",409);
  if(!["EXACT","AT_LEAST","AT_MOST"].includes(data.rule)||!Number.isInteger(data.confidence)||
    data.confidence<0||data.confidence>100)throw new WorkshopError("Choose a comparison and a whole confidence percentage from 0 to 100.");
  await tx.labProjectForecast.createMany({data:[{membershipId,planId,...data}],skipDuplicates:true});
  const prior=await tx.labProjectForecast.findUniqueOrThrow({where:{membershipId_planId:{membershipId,planId}}});
  if(prior.rule!==data.rule||prior.prediction!==data.prediction||prior.confidence!==data.confidence||prior.rationale!==data.rationale)
    throw new WorkshopError("Your original forecast is locked. Refresh to read it.",409);
}

export async function disputeForecast(tx:Tx,membershipId:string,workshopId:string,dispute:string){
  const current=await myForecast(tx,membershipId,workshopId);
  if(!current?.plan.publishedAt||current.outcome==="Awaiting result")
    throw new WorkshopError("There is no forecast outcome to dispute.",409);
  if(current.dispute===dispute)return;
  const saved=await tx.labProjectForecast.updateMany({where:{membershipId,plan:{workshopId,version:1},dispute:null},
    data:{dispute,disputedAt:new Date()}});
  if(!saved.count)throw new WorkshopError("You already recorded a dispute.",409);
}
