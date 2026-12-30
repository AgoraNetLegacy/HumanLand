// The workshop consents to the source finding. Only the author can publish
// a proposal from it, even when reviewers have outstanding requests.
// Prompts, section labels and review reasons are fixed by the application.
export const sections=[
  {title:"The promise",keys:["title","principle","scope","affected"]},
  {title:"Rights and responsibilities",keys:["rights","duties","safeguards"]},
  {title:"Evidence and disagreement",keys:["evidence","assumptions","alternative","tension","dissent"]},
  {title:"A test and a return date",keys:["trial","measure","reviewOn","change"]}
] as const;
export const fields={
  title:"Proposal title",principle:"What do we promise each other?",scope:"Where and when would it apply?",
  affected:"Who would be affected?",rights:"What can people expect?",duties:"Who would do what?",
  safeguards:"Possible harms and safeguards",evidence:"Evidence, sources and limits",
  assumptions:"What are we assuming?",alternative:"An alternative and who would bear its cost",
  tension:"Which values pull in different directions?",dissent:"Strongest objection or remaining uncertainty",
  trial:"What would we try first?",measure:"How would we measure success?",reviewOn:"Reconsider on",change:"Why this proposal or revision?"
};
export const reasons={
  clarify:"Clarify the wording",evidence:"Check the evidence",missing:"Include an affected group",
  harm:"Address a possible harm",dissent:"Preserve a disagreement",privacy:"Remove personal details"
};
export type Term=keyof typeof fields;
export type Terms=Record<Term,string>;
export const termKeys=Object.keys(fields) as Term[];
export function differences(before:Terms,after:Terms){
  return termKeys.filter(k=>before[k]!==after[k]);
}
export function parseTerms(value:unknown):Terms|null{
  if(!value||typeof value!=="object"||Array.isArray(value)||Object.keys(value).length!==termKeys.length)return null;
  const terms={} as Terms;
  for(const k of termKeys){
    const t=(value as Record<string,unknown>)[k];
    if(!Object.hasOwn(value,k)||typeof t!=="string"||!t.trim()||t.length>(k==="title"?120:600)||
      /[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/.test(t))return null;
    terms[k]=t.trim();
  }
  const date=terms.reviewOn;
  return /^\d{4}-\d\d-\d\d$/.test(date)&&Number.isFinite(Date.parse(date))&&new Date(date).toISOString().slice(0,10)===date?terms:null;
}

export const exampleOne:Terms={
  title:"Public revenue and human wellbeing",
  principle:"People should be able to see how public services depend on gambling income.",
  scope:"A proposed one-year reporting trial for participating public bodies in British Columbia.",
  affected:"Households affected by gambling, people who use public services, local governments and First Nations revenue-sharing partners.",
  rights:"Residents could inspect the budget assumptions and ask for a correction in plain language.",
  duties:"Each participating finance office would publish the amount it receives, its terms and the services that depend on it.",
  safeguards:"Reporting could stigmatize communities. Use aggregate figures and let affected partners review descriptions of their funding.",
  evidence:"BCLC’s 2024/25 accounts distinguish revenue from the provincial distribution. Those accounts cannot identify how much came from harmful play or trace every service.",
  assumptions:"Participating bodies can identify which commitments depend on the distribution.",
  alternative:"An independent annual audit could reduce reporting work for small providers but would cost the commissioning body more.",
  tension:"Freedom to participate in legal gambling can conflict with a duty of care toward affected households.",
  dissent:"A reporting requirement might absorb money that could go directly to prevention. Increased transparency alone may change little.",
  trial:"Invite two public bodies to publish a one-page funding statement for the same budget year.",
  measure:"Count how many of the two statements identify the funding source, the service and a correction contact. Aim for both.",
  reviewOn:"2027-12-01",
  change:"Make the funding relationship visible before considering a policy change."
};
export const exampleTwo:Terms={
  ...exampleOne,
  principle:"People should be able to see both the funding relationship and a plan to protect essential services if gambling income falls.",
  duties:"Each participating finance office would publish its funding terms and a transition option. A separate public health team would report on harm.",
  alternative:"A reserve could cover a shortfall once. A recurring levy could cover later years but would shift costs to taxpayers. Compare who pays under each option.",
  safeguards:"Protect existing revenue-sharing commitments. Consult affected partners before modelling changes. Release aggregate data only.",
  trial:"Publish the funding statement alongside a hypothetical 10% reduction in the distribution. Invite objections before choosing a response.",
  measure:"Check whether both bodies identify a replacement source, who bears the cost and how to correct an error. Track household harm separately.",
  change:"Disclosure leaves a question unanswered. How would services continue next year if the income fell?"
};
