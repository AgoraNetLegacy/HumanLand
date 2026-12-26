import {isAssistance,type Assistance} from "./assistance";
import {isClaimType,isSourceRole,type ClaimType,type SourceRole} from "./claim-types";

export const draftLifetime=24*60*60*1000;
const prefix="humanland:draft:v2:";
export type WorkshopDraft={
 body:string;sourceUrl:string;reply:string;requestId:string;
 assistance:Assistance;claimType:ClaimType;sourceRole:SourceRole|"";
};
export function draftKey(mode:"guided"|"account",owner:string,workshop:string,round:string){
 return prefix+mode+":"+[owner,workshop,round].map(encodeURIComponent).join(":");
}
export function blankDraft(requestId:string):WorkshopDraft{
 return {assistance:"UNDECLARED",body:"",sourceUrl:"",reply:"",claimType:"UNCLASSIFIED",sourceRole:"",requestId};
}
export function parseDraft(raw:string|null,now:number,legacy=false):WorkshopDraft|null{
 if(!raw||raw.length>48000)return null;
 try{
  const d=JSON.parse(raw);
  if(!legacy&&(!Number.isSafeInteger(d.savedAt)||d.savedAt>now||now-d.savedAt>=draftLifetime))return null;
  const sourceUrl=d.sourceUrl??d.source;
  if(typeof d.body!=="string"||d.body.length>4000||typeof sourceUrl!=="string"||sourceUrl.length>2048||
     typeof d.reply!=="string"||d.reply.length>256||typeof d.requestId!=="string"||
     !/^[a-f0-9]{8}(-[a-f0-9]{4}){3}-[a-f0-9]{12}$/i.test(d.requestId))return null;
  return {assistance:isAssistance(d.assistance)?d.assistance:"UNDECLARED",body:d.body,sourceUrl,reply:d.reply,requestId:d.requestId,
   claimType:isClaimType(d.claimType)?d.claimType:"UNCLASSIFIED",
   sourceRole:isSourceRole(d.sourceRole)?d.sourceRole:""};
 }catch{return null}
}
export function sweepDrafts(store:Storage,now:number){
 for(let i=store.length-1;i>=0;i--){
  const key=store.key(i);
  if(key?.startsWith(prefix)&&!parseDraft(store.getItem(key),now))store.removeItem(key);
 }
}
export function clearAccountDrafts(store:Storage,handle:string){
 const keys=[prefix+"account:"+encodeURIComponent(handle)+":","humanland:poll-request:"+handle+":"];
 for(let i=store.length-1;i>=0;i--){
  const key=store.key(i);
  if(key&&keys.some(k=>key.startsWith(k)))store.removeItem(key);
 }
}
