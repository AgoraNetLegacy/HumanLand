export const paths=[
  {id:"evidence",name:"Needs evidence",prompt:"Which observation would settle the question?",reason:"An evidence claim or causal hypothesis has no attached source."},
  {id:"assumption",name:"Question an assumption",prompt:"Who might this explanation leave out?",reason:"The author marked this statement as an assumption."},
  {id:"test",name:"Ready for a test",prompt:"What could we try on a small scale and measure?",reason:"The author proposed a change. Test design and approval are still open."}
] as const;
export type PathId=typeof paths[number]["id"];
export type Thanks="source"|"objection";

type Claim={claimType:string;sourceUrl:string|null;sourceRole:string|null};
export function pathFor(c:Claim):PathId|null {
  if(c.claimType==="ASSUMPTION")return "assumption";
  if(c.claimType==="PROPOSAL")return "test";
  if(!c.sourceUrl&&(c.claimType==="EVIDENCE"||c.claimType==="HYPOTHESIS"))return "evidence";
  return null;
}
export function acknowledgementKinds(c:Claim){
  const kinds:Thanks[]=[];
  if(c.sourceUrl)kinds.push("source");
  if(c.claimType==="COUNTERARGUMENT"||c.sourceRole==="DISPUTES")kinds.push("objection");
  return kinds;
}
