import {isAssistance} from "./assistance";
import { requireWindowComplete } from "./round-window";
import { Prisma, PrismaClient } from "@prisma/client";
import { randomUUID } from "node:crypto";
import { isClaimType,isSourceRole } from "./claim-types";
import { lockWorkshop } from "./locking";

import { WorkshopError } from "./workshop-error";
export { WorkshopError };
export function safeSourceUrl(raw: string | null | undefined) {
  if(raw!==null&&raw!==undefined&&typeof raw!=="string")throw new WorkshopError("Use a complete http or https source link.");
  if (!raw?.trim()) return null;
  if (raw.trim().length > 2048) throw new WorkshopError("The source link is too long.");
  try {
    const u = new URL(raw.trim());
    if (u.protocol !== "https:" && u.protocol !== "http:") throw new Error();
    return u.toString();
  } catch { throw new WorkshopError("Use a complete http or https source link."); }
}
export function validateFrame(input: {title: string; question: string; solving: string; needToKnow: string; success: string}) {
  for (const [key, label] of Object.entries({title:"title",question:"question",solving:"what you are solving",needToKnow:"what you need to know",success:"what success looks like"})) {
    const value = input[key as keyof typeof input];
    if (typeof value !== "string" || !value.trim()) throw new WorkshopError("Please add " + label + ".");
    if (value.length > 4000) throw new WorkshopError(label + " is too long.");
  }
  return {title:input.title.trim(),question:input.question.trim(),solving:input.solving.trim(),needToKnow:input.needToKnow.trim(),success:input.success.trim()};
}
export async function createWorkshop(db: PrismaClient, memberId: string, input: Parameters<typeof validateFrame>[0]) {
  const frame = validateFrame(input);
  return db.workshop.create({ data: {
    ...frame,
    members: { create: { memberId, role: "facilitator" } },
    frames: { create: { solving: frame.solving, needToKnow: frame.needToKnow, success: frame.success } },
    rounds: { create: { phase: "Define the problem", cycleKey: randomUUID(), kind: "PRIMARY", closesAt: new Date(Date.now() + 7 * 86400000) } },
  }});
}
type Input = { workshopId: string; roundId: string; memberId: string; body: string; sourceUrl?: string | null; assistance?:unknown; claimType?:unknown; sourceRole?:unknown; replyToId?: string | null; requestId: string };
type WorkshopGuard = (tx:Prisma.TransactionClient)=>Promise<void>;
export async function submitContribution(db: PrismaClient, input: Input, guard?:WorkshopGuard) {
  const body = typeof input.body==="string"?input.body.trim():"";
  if (!body || body.length > 4000) throw new WorkshopError("Write a contribution of up to 4,000 characters.");
  if (!/^[a-zA-Z0-9-]{8,100}$/.test(input.requestId || "")) throw new WorkshopError("Invalid submission request.");
  const assistance=input.assistance===undefined?"UNDECLARED":input.assistance;
  if(!isAssistance(assistance))throw new WorkshopError("Choose a recognized assistance disclosure.");
  const sourceUrl = safeSourceUrl(input.sourceUrl);
  const claimType=input.claimType===undefined?"UNCLASSIFIED":input.claimType;
  if(!isClaimType(claimType))throw new WorkshopError("Choose a recognized contribution type.");
  const sourceRole=input.sourceRole===undefined||input.sourceRole===null||input.sourceRole===""?null:input.sourceRole;
  if(sourceRole!==null&&(!sourceUrl||!isSourceRole(sourceRole)))throw new WorkshopError("Choose a valid relationship for an attached source.");

  try {
    return await db.$transaction(async (tx) => {
      await lockWorkshop(tx,input.workshopId);
      if(guard) await guard(tx);
      const membership = await tx.workshopMember.findUnique({where:{workshopId_memberId:{workshopId:input.workshopId,memberId:input.memberId}}});
      if (!membership) throw new WorkshopError("Join this workshop to contribute.",403);
      const rounds = await tx.$queryRaw<Array<{id:string; workshopId:string; state:string; kind:string; cycleKey:string; phase:string; closesAt:Date}>>`
        SELECT "id", "workshopId", "state", "kind", "phase", "cycleKey", "closesAt" FROM "Round" WHERE "id" = ${input.roundId} FOR UPDATE`;
      const round = rounds[0];
      if (!round || round.workshopId !== input.workshopId) throw new WorkshopError("Round not found.",404);
      const prior = await tx.turnUse.findUnique({where:{memberId_requestId:{memberId:input.memberId,requestId:input.requestId}},include:{contribution:{include:{revisions:{where:{kind:"EDIT"},orderBy:{createdAt:"asc"},take:1}}}}});
      if (prior) {
        if ((prior.contribution?.revisions[0]?.assistance??prior.contribution?.assistance)!==assistance || prior.roundId !== round.id || (prior.contribution?.revisions[0]?.body ?? prior.contribution?.body) !== body || prior.contribution?.sourceUrl !== sourceUrl || prior.contribution?.claimType!==claimType || prior.contribution?.sourceRole!==sourceRole || (prior.contribution?.replyToId ?? null) !== (input.replyToId || null)) throw new WorkshopError("This request was already used for a different submission.",409);
        if (!prior.contribution) throw new WorkshopError("Submission is incomplete.",409);
        return { contribution: prior.contribution, replayed: true };
      }
      if (round.state !== "OPEN" || round.closesAt <= new Date()) throw new WorkshopError("This round is closed. Your draft is still here.",409);
      if (round.kind === "RESPONSE") {
        if (!input.replyToId) throw new WorkshopError("Choose a contribution to respond to.");
        const parent = await tx.contribution.findUnique({where:{id:input.replyToId},include:{round:true}});
        if (!parent || parent.workshopId !== input.workshopId || parent.kind !== "PRIMARY" || parent.round.cycleKey !== round.cycleKey) throw new WorkshopError("That contribution is not in this workshop.");
      } else if (input.replyToId) throw new WorkshopError("Responses open in the next round.");
      const used = await tx.turnUse.findUnique({where:{roundId_memberId_kind:{roundId:round.id,memberId:input.memberId,kind:round.kind}}});
      if (used) throw new WorkshopError("You've already used your turn in this round. Your draft is still here.",409);
      const turn = await tx.turnUse.create({data:{roundId:round.id,memberId:input.memberId,kind:round.kind,requestId:input.requestId}});
      const contribution = await tx.contribution.create({data:{workshopId:input.workshopId,roundId:round.id,memberId:input.memberId,turnId:turn.id,kind:round.kind,body,assistance,sourceUrl,claimType,sourceRole,replyToId:input.replyToId || null}});
      return {contribution,replayed:false};
    });
  } catch (e) {
    if (e instanceof Prisma.PrismaClientKnownRequestError && e.code === "P2002") throw new WorkshopError("Your turn was already used. Your draft is still here.",409);
    throw e;
  }
}
/** Passing consumes the same one-per-round allowance as a contribution. */
export async function passRound(db:PrismaClient,input:{workshopId:string;roundId:string;memberId:string;requestId:string},guard?:WorkshopGuard){
 if(!/^[a-zA-Z0-9-]{8,100}$/.test(input.requestId||""))throw new WorkshopError("Invalid pass request.");
 try{return await db.$transaction(async tx=>{
  await lockWorkshop(tx,input.workshopId);if(guard)await guard(tx);
  if(!await tx.workshopMember.findUnique({where:{workshopId_memberId:{workshopId:input.workshopId,memberId:input.memberId}}}))throw new WorkshopError("Join this workshop first.",403);
  const rows=await tx.$queryRaw<Array<{id:string;workshopId:string;state:string;kind:string;closesAt:Date}>>`SELECT "id","workshopId","state","kind","closesAt" FROM "Round" WHERE "id"=${input.roundId} FOR UPDATE`;
  const round=rows[0];if(!round||round.workshopId!==input.workshopId)throw new WorkshopError("Round not found.",404);
  const prior=await tx.turnUse.findUnique({where:{memberId_requestId:{memberId:input.memberId,requestId:input.requestId}},include:{contribution:true}});
  if(prior){if(prior.roundId!==round.id||prior.contribution)throw new WorkshopError("This request was already used for a different action.",409);return {replayed:true}}
  if(round.state!=="OPEN"||round.closesAt<=new Date())throw new WorkshopError("This round is closed.",409);
  if(await tx.turnUse.findUnique({where:{roundId_memberId_kind:{roundId:round.id,memberId:input.memberId,kind:round.kind}}}))throw new WorkshopError("You've already used your turn in this round.",409);
  await tx.turnUse.create({data:{roundId:round.id,memberId:input.memberId,kind:round.kind,requestId:input.requestId}});return {replayed:false};
 })}catch(e){if(e instanceof Prisma.PrismaClientKnownRequestError&&e.code==="P2002")throw new WorkshopError("Your turn was already used.",409);throw e}
}
export async function advanceRound(db: PrismaClient, workshopId: string, memberId: string, roundId: string, guard?:WorkshopGuard) {
  return db.$transaction(async tx => {
    await lockWorkshop(tx,workshopId);
    if(guard) await guard(tx);
    const membership = await tx.workshopMember.findUnique({where:{workshopId_memberId:{workshopId,memberId}}});
    if (membership?.role !== "facilitator") throw new WorkshopError("Only the facilitator can open responses.",403);
    const rows = await tx.$queryRaw<Array<{id:string; workshopId:string; state:string; kind:string; phase:string; cycleKey:string}>>`
      SELECT "id", "workshopId", "state", "kind", "phase", "cycleKey" FROM "Round" WHERE "id" = ${roundId} FOR UPDATE`;
    const round=rows[0];
    if (!round || round.workshopId !== workshopId || round.state !== "OPEN" || round.kind !== "PRIMARY") throw new WorkshopError("This round is no longer open.",409);
    await requireWindowComplete(tx,workshopId);
    if (!(await tx.contribution.count({where:{roundId}}))) {
      const total=await tx.workshopMember.count({where:{workshopId}}),passes=await tx.turnUse.count({where:{roundId,kind:"PRIMARY",contribution:null}});
      if(!total||passes!==total)throw new WorkshopError("Add a contribution, or wait until every participant has passed, before opening responses.",409);
    }
    await tx.round.update({where:{id:roundId},data:{state:"CLOSED"}});
    return tx.round.create({data:{workshopId,phase:round.phase,cycleKey:round.cycleKey,kind:"RESPONSE",closesAt:new Date(Date.now()+7*86400000)}});
  });
}

export async function editFrame(db: PrismaClient, workshopId: string, memberId: string, input: {solving:string;needToKnow:string;success:string}) {
  const values = validateFrame({title:"placeholder",question:"placeholder",...input});
  return db.$transaction(async tx=>{
    const member=await tx.workshopMember.findUnique({where:{workshopId_memberId:{workshopId,memberId}}});
    if(member?.role!=="facilitator") throw new WorkshopError("Only the facilitator can update the frame.",403);
    const current=await tx.workshop.findUnique({where:{id:workshopId}});
    if(!current) throw new WorkshopError("Workshop not found.",404);
    await tx.frameRevision.create({data:{workshopId,solving:values.solving,needToKnow:values.needToKnow,success:values.success}});
    return tx.workshop.update({where:{id:workshopId},data:{solving:values.solving,needToKnow:values.needToKnow,success:values.success}});
  });
}

/** Local fictional participants only; not an admission or identity system. */
export async function addDemoParticipant(db: PrismaClient, workshopId: string, actorId: string, handle: string) {
  const { demoEnabled, DEMO_HANDLES } = await import("./demo");
  if (!demoEnabled()) throw new WorkshopError("Demo participants are only available in local development.", 403);
  if (!DEMO_HANDLES.includes(handle as typeof DEMO_HANDLES[number])) throw new WorkshopError("Choose a fictional demo participant.");
  return db.$transaction(async tx => {
    await lockWorkshop(tx, workshopId);
    const actor = await tx.workshopMember.findUnique({where:{workshopId_memberId:{workshopId,memberId:actorId}}});
    if (actor?.role !== "facilitator") throw new WorkshopError("Only the facilitator can add demo participants.",403);
    const person = await tx.member.findUnique({where:{handle}});
    if (!person) throw new WorkshopError("Demo participant not found.",404);
    const already = await tx.workshopMember.findUnique({where:{workshopId_memberId:{workshopId,memberId:person.id}}});
    if (already) return already;
    const firstRound = await tx.round.findFirst({where:{workshopId,phase:"Define the problem",kind:"PRIMARY",state:"OPEN"}});
    if (!firstRound || await tx.contribution.count({where:{workshopId}}) || await tx.phaseReview.count({where:{workshopId}})) {
      throw new WorkshopError("Add participants before the first contribution so the group is fixed for the discussion.",409);
    }
    return tx.workshopMember.create({data:{workshopId,memberId:person.id,role:"participant"}});
  });
}

/** Preserve earlier wording before reveal, or append a correction after reveal. */
export async function reviseContribution(db:PrismaClient, input:{workshopId:string;contributionId:string;memberId:string;body:string;assistance?:unknown},guard?:WorkshopGuard) {
  if (typeof input.body !== "string" || !input.body.trim() || input.body.trim().length > 4000) throw new WorkshopError("Write up to 4,000 characters.");
  const body=input.body.trim();
  return db.$transaction(async tx=>{
    await lockWorkshop(tx,input.workshopId);
    if(guard) await guard(tx);
    const membership=await tx.workshopMember.findUnique({where:{workshopId_memberId:{workshopId:input.workshopId,memberId:input.memberId}}});
    if(!membership) throw new WorkshopError("Join this workshop first.",403);
    const contribution=await tx.contribution.findUnique({where:{id:input.contributionId},include:{round:true}});
    if(!contribution || contribution.workshopId!==input.workshopId) throw new WorkshopError("Contribution not found.",404);
    if(contribution.memberId!==input.memberId) throw new WorkshopError("Only the author can revise this contribution.",403);
    const beforeReveal=contribution.kind==="PRIMARY" && contribution.round.state==="OPEN";
    if(beforeReveal && contribution.round.closesAt<=new Date()) throw new WorkshopError("The round is closed; wait until contributions are revealed to add a correction.",409);
    if(await tx.contributionRevision.count({where:{contributionId:contribution.id}})>=20) throw new WorkshopError("This contribution has reached its revision limit.",429);
    const assistance=input.assistance===undefined?(beforeReveal?contribution.assistance:"UNDECLARED"):input.assistance;
    if(!isAssistance(assistance))throw new WorkshopError("Choose a recognized assistance disclosure.");
    if(beforeReveal) {
      if(body===contribution.body&&assistance===contribution.assistance) return {kind:"UNCHANGED"};
      await tx.contributionRevision.create({data:{contributionId:contribution.id,body:contribution.body,assistance:contribution.assistance,kind:"EDIT"}});
      await tx.contribution.update({where:{id:contribution.id},data:{body,assistance}});
      return {kind:"EDIT"};
    }
    await tx.contributionRevision.create({data:{contributionId:contribution.id,body,assistance,kind:"CORRECTION"}});
    return {kind:"CORRECTION"};
  });
}
