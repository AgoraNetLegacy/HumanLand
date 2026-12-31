export const policy="fictional-three-accounts-v1";
export const labels={
  title:"Issue title",reason:"Why is a correction needed?",impact:"Who is affected now?",
  experiment:"Corrected result and interpretation",next:"Next question",
  sourceTitle:"New fictional source",method:"How was it checked?",
  finding:"What did the source show?",limit:"Limitations or counterevidence"
};
export type Patch=Record<keyof typeof labels,string>&{observed:string;sourceDate:string};
