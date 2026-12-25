export const waterId="HL-WATER-0001";
export const waterPath="/challenges/"+waterId;
export const inquiryPath=waterPath+"/examine";

// Unknown or contested links cannot create an extra observation. Shared
// provenance is an editorial assertion here, never inferred from similar text.
export function traceOrigins(articles:readonly {origin:string|null}[],challenged:number|null){
  const known=new Set<string>();
  let unresolved=0;
  for(const [i,article] of articles.entries()){
    if(i===challenged||!article.origin)unresolved++;
    else known.add(article.origin);
  }
  return {origins:known.size,unresolved};
}

type Citation={citation:string;field:"observed"|"target";value:number};
type Measurement={digest:string;measure:{observed:number|null;target:number}};

// One immediate, explicitly cited revision. Do not propagate through a
// chain, silently rebase a citation, or treat missing data as a zero.
export function reviewStatus(link:Citation,original:Measurement,revision:Measurement&{previous:string|null}){
  if(revision.previous!==original.digest)return "Outside correction";
  if(link.citation!==original.digest||original.measure[link.field]!==link.value)return "Outside correction";
  if(revision.measure[link.field]===null)return "Unknown";
  return revision.measure[link.field]===link.value?"Unchanged":"Review needed";
}

export function shortfall(target:number,count:number){return Math.max(0,target-count)}
