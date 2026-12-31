// One fictional viewer. No workshop action, participant ID or public count.
export type PracticeClaim={
  issue:string; edition:number; digest:string; field:"observed"|"target"; value:number;
};
type Status="supported"|"withdrawn";
export type PracticeState=Readonly<Partial<Record<string,Status>>>;

function key(c:PracticeClaim){
  return JSON.stringify([c.issue,c.edition,c.digest,c.field,c.value]);
}

export function statusFor(state:PracticeState,claim:PracticeClaim){
  return state[key(claim)]??"unmarked";
}

export function decide(state:PracticeState,claim:PracticeClaim,action:"support"|"withdraw"){
  const current=statusFor(state,claim);
  if(action==="withdraw" && current==="supported")return {...state,[key(claim)]:"withdrawn" as const};
  if(action==="support" && current==="unmarked")return {...state,[key(claim)]:"supported" as const};
  return state;
}
