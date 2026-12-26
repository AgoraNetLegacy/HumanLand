import type {Listing} from "./catalogue";
import {compare,type Model} from "./model";

// Version the rules and plan names together. A code contains only public
// choices. Never accept a summary, result, URL or workshop ID from a link.
export type Choices<P,C>={plan:P;reference:P;condition:C};
export type Trial={code:string;note:string};
export type WorkshopOptions<P,C>={
  start?:Choices<P,C>;
  review?:(trial:Trial)=>void;
};
export function trial<P extends object,C extends number>(
  model:Model<P,C>,choices:Choices<NoInfer<P>,NoInfer<C>>
):Trial{
  const {plan,reference,condition}=choices;
  const {listing,total,unit,label,planKey}=model;
  const {current,other,gained,lost,losses,gains}=compare(model,plan,reference,condition);
  const code=["v1",listing.slug,planKey(plan),planKey(reference),condition].join(".");
  const side=(p:P,run:typeof current)=>label(p)+" — "+run.count+"/"+total+" "+unit+" ("+run.summary+")";
  const change=(n:number,verb:string,rows:typeof gains)=>n+" "+verb+(n?" ("+rows.map(r=>r.name).join(", ")+")":"");
  const note=[
    "Fictional simulation · "+listing.title+" · "+listing.topic+" edition "+listing.edition+".",
    "Both plans · "+model.conditionLabel(condition)+".",
    "Proposed · "+side(plan,current),
    "Compared with · "+side(reference,other),
    change(gained,"gained",gains)+", "+change(lost,"lost",losses)+".",
    model.limit,
    "[trial "+code+"]"
  ].join("\n");
  return {code,note};
}

export function discussionUrl(listing:Listing,code:string){
  return "/account-workshops?issue="+listing.issueId+"&edition="+listing.edition+"#trial="+code;
}
