import type {PrismaClient} from "@prisma/client";
import {presenceFixture} from "./presence-fixture";
import {projectAction} from "../lib/institution-projects";
import {protectedDecision} from "../lib/decision-policy";
import {decisionCheck} from "../lib/decision-check";

const signers=new Map<string,ReturnType<typeof presenceFixture>["assertion"]>();
export function projectCredential(secret:string){
 const {assertion,...credential}=presenceFixture();
 signers.set(secret,assertion);
 return credential;
}
export async function confirmProjectAction(db:PrismaClient,secret:string,decision:Record<string,unknown>){
 if(protectedDecision("project",decision.action)){
  const check=(action:string,extra={})=>decisionCheck(db,secret,String(decision.workshopId),{action,area:"project",decision,...extra});
  const start=await check("checkpoint-decision-start");
  if(!("nonce" in start))throw Error("Expected a real passkey challenge");
  const {nonce}=start;
  await check("checkpoint-decision-verify",{nonce,assertion:signers.get(secret)!(nonce,{counter:0})});
 }
}
export async function checkedProjectAction(db:PrismaClient,secret:string,decision:Record<string,unknown>){
 await confirmProjectAction(db,secret,decision);
 return projectAction(db,secret,decision);
}
