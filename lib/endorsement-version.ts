import {createHash} from "node:crypto";

type Endorsable={id:string;body:string;claimType:string;sourceUrl:string|null;sourceRole:string|null;assistance:string;
 revisions:{id:string;kind:string;body:string;assistance:string}[]};
export function supportVersion(c:Endorsable){
 const corrections=c.revisions.filter(r=>r.kind==="CORRECTION");
 const version=createHash("sha256").update(JSON.stringify([c.id,c.body,c.claimType,c.sourceUrl,c.sourceRole,c.assistance,
  c.revisions.map(r=>[r.id,r.kind,r.body,r.assistance])])).digest("hex");
 return {version,correctionCount:corrections.length};
}

// A later correction or a replacement endorsement gets its own dismissal key.
export function endorsementNoticeKey(id:string,revisionId:string){
 return createHash("sha256").update(JSON.stringify(["endorsement-review",id,revisionId])).digest("hex");
}
