export const planFields={
  institution:"Responsible institution",
  authority:"What gives it authority?",
  ruleChange:"Rule to change",
  evidence:"Evidence and source",
  safeguards:"Safeguards",
  experiment:"Experiment",
  metric:"What will you measure? Include units."
};
export const editionLabel:Record<string,string>={PLAN:"Plan",RESULT:"Result",CORRECTION:"Correction"};

export function meetsTarget(direction:string,target:string,observed:string){
  return direction==="MIN"?Number(observed)>=Number(target):Number(observed)<=Number(target);
}

export const responseDecisions:Record<string,string>={
  RETAIN:"Retain the rule",REVISE:"Revise the rule",REPEAT:"Repeat the test",STOP:"Stop the approach"
};
