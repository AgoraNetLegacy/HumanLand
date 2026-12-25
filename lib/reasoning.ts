import type { Idea, IdeaInput } from "./idea-map";

// English reading hints, never an equivalence test. No corpus frequencies,
// authors, popularity, vote counts or learned state enter a comparison.
const vocabulary = [
  "housing homes houses dwellings apartments", "zoning rezoning land-use",
  "build builds building construction construct constructing", "restrict restricts limits limit caps cap",
  "cost costs expense expenses", "increase increases raises raise increased rises rise higher more",
  "decrease decreases reduce reduces lower lowers less fewer cut cuts",
  "leak leaks leakage leaking losses", "repair repairs fixing fix mend",
  "pipe pipes pipeline pipelines mains", "supply supplies delivery deliveries",
  "sample samples sampling test tests testing tested monitor monitoring",
  "well wells boreholes borehole", "contamination contaminated pollutants pollution",
  "filter filters filtration filtering", "treatment treat treating purification purify",
  "safe safety clean potable", "free complimentary no-charge", "bill billing bills charge charges fee fees tariffs",
  "fund funds funded funding finance financing pay pays", "tax taxes taxation",
  "public municipal municipality city town council", "rural remote outlying", "resident residents households families",
  "meter meters metering", "conserve conservation save saves", "drought droughts shortage shortages scarcity",
  "access reach reaches", "publish publishes post disclose release", "report reports results findings",
  "school schools", "tank tanks storage", "truck trucks trucking tanker tankers", "rain rainfall rainwater",
  "audit audits auditing review reviews", "independent external outside", "power electricity energy",
  "ownership owner owned owns own", "private commercial investor", "pump pumping pumps",
  "year annual yearly years", "daily day days", "weekly weeks week", "monthly months month"
];
const terms = new Map<string,string>();
for (const row of vocabulary) {
  const [label,...aliases] = row.split(" ");
  for (const term of [label,...aliases]) terms.set(term,label);
}
const omit = new Set(("a an and are as at be been being by can could did do does for from had has have how i if in into is it its may might must of on or our should so than that the their there these they this to us was we were what when which who why will with would you your not never no without don't cannot").split(" "));
function signals(body:string) {
  const text=body.normalize("NFKC").toLowerCase().replaceAll("’","'")
    .replace(/\bland use\b/g,"land-use").replace(/\b(?:no charge|at no cost|free of charge)\b/g,"no-charge");
  const words=new Set<string>();
  for(const word of text.match(/[\p{L}]+(?:[-'][\p{L}]+)*/gu)??[]){
    if(!omit.has(word)&&word.length>1)words.add(terms.get(word)??word);
  }
  const quantities=body.match(/[+-]?\d+(?:[.,]\d+)*\s*(?:%|[a-zA-Zµ°]+(?:\/[a-zA-Z]+)?)?/g)??[];
  return {words,quantities:quantities.join("|"),negative:/\b(no|not|never|without|cannot|\w+n't|reject|oppose)\b/.test(text)};
}

export function compareText(a:string,b:string) {
  return compareSignals(signals(a),signals(b));
}

function compareSignals(left:ReturnType<typeof signals>,right:ReturnType<typeof signals>){
  const shared=[...left.words].filter(t=>right.words.has(t)).sort();
  const score=shared.length/Math.sqrt(Math.max(1,left.words.size*right.words.size));
  const cautions:string[]=[];
  if(left.negative!==right.negative)cautions.push("Check negation");
  if(left.quantities!==right.quantities)cautions.push("Check figures and units");
  if((left.words.has("increase")&&right.words.has("decrease"))||
     (left.words.has("decrease")&&right.words.has("increase")))cautions.push("Check direction");
  return {related:shared.length>=2&&score>=0.45,shared,cautions};
}

export function branches<T extends IdeaInput>(idea:Idea<T>){
  const {claimType,body}=idea.first;
  const labels:string[]=[];
  if(claimType==="COUNTERARGUMENT"||idea.originals.some(c=>c.sourceRole==="DISPUTES"))labels.push("Challenges");
  if(claimType==="QUESTION"||/[?？]\s*$/.test(body))labels.push("Questions");
  if(claimType==="EVIDENCE"||claimType==="OBSERVATION"||claimType==="FIRSTHAND")labels.push("Evidence & observations");
  if(claimType==="HYPOTHESIS")labels.push("Hypotheses");
  if(claimType==="ASSUMPTION")labels.push("Assumptions");
  if(claimType==="PROPOSAL")labels.push("Proposals");
  if(claimType==="EVALUATION")labels.push("Evaluation");
  return labels.length?labels:["Other ideas"];
}

// The cache belongs to one authorized round, never a global text index.
// Keep the original text alongside the derived features to detect changed input.
export function createReader<T extends IdeaInput>(groups:Idea<T>[]){
  const cache=new WeakMap<T,{body:string;features:ReturnType<typeof signals>}>();
  function read(c:T){
    const previous=cache.get(c);
    if(previous?.body===c.body)return previous.features;
    const features=signals(c.body);
    cache.set(c,{body:c.body,features});
    return features;
  }
  return (focus:Idea<T>)=>connections(focus,groups,read);
}

// One selected node at a time. Replies retain their explicit edges even when
// corrected. Never propagate a suggestion through a third statement.
export function connections<T extends IdeaInput>(focus:Idea<T>,groups:Idea<T>[],read:(c:T)=>ReturnType<typeof signals>=c=>signals(c.body)){
  const a=focus.first;
  const base=read(a);
  const parentIds=new Set(focus.originals.map(c=>c.id));
  const corrected=(c:T)=>c.revisions.some(r=>r.kind==="CORRECTION");
  const links=[];
  for(const idea of groups){
    const b=idea.first;
    if(a.id===b.id||a.phase!==b.phase||a.cycleKey!==b.cycleKey)continue;
    const label=a.replyToId&&idea.originals.some(c=>c.id===a.replyToId)?"Responds to":
      b.replyToId&&parentIds.has(b.replyToId)?"Direct reply":null;
    if(label){links.push({idea,label,hint:null});continue}
    if(a.kind!==b.kind||a.replyToId!==b.replyToId||corrected(a)||corrected(b))continue;
    const hint=compareSignals(base,read(b));
    if(hint.related)links.push({idea,label:"Possibly related",hint});
  }
  return links;
}
