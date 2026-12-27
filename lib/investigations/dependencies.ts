import {promptId} from "./categories";

// A decision to examine, without assuming who controls it.
const subjects:Record<string,string>={
  "Purchasing power": "pricing of a household’s essential purchases",
  "Housing affordability": "approval of rental applications",
  "Grocery prices": "access to grocery distribution networks",
  "Wage stagnation": "pay scales for comparable work",
  "Household debt": "access to refinancing",
  "Taxation": "eligibility for tax relief",
  "Insurance costs": "home insurance coverage",
  "Energy costs": "electricity rates and connection fees",
  "Retirement affordability": "access to retirement savings",
  "Monetary policy and money creation": "the cost of borrowing",
  "Corporate market concentration": "retail pricing across competing brands",
  "The middle class": "access to stable middle-income jobs",
  "Violent crime": "access to violence prevention services",
  "Property crime": "priorities for theft investigations",
  "Repeat offences": "access to reintegration programs",
  "Bail and sentencing": "conditions for release",
  "Organized crime": "allocation of resources to investigate extortion",
  "Drug trafficking": "funding for drug trafficking investigations",
  "Addiction and mental health": "admission to treatment programs",
  "Police effectiveness and accountability": "the handling of police complaints",
  "Victims’ rights": "access to victim services",
  "Rehabilitation": "access to rehabilitation after release",
  "Limits on government authority": "the scope of delegated authority",
  "Emergency powers": "renewal of emergency orders",
  "Digital identification": "access to services without digital ID",
  "Financial surveillance": "access to transaction records",
  "Property rights": "approval of changes to land use",
  "Regulatory burden": "licensing requirements for small businesses",
  "Individual autonomy": "exemptions from public mandates",
  "Private life": "collection of household information",
  "Checks and balances": "review of executive decisions",
  "Government influence on platforms": "responses to government removal requests",
  "Social media moderation": "review of removed posts",
  "Algorithmic suppression": "distribution of recommended posts",
  "Media ownership": "editorial budgets across local newsrooms",
  "Misinformation legislation": "classification of disputed information",
  "Freedom of the press": "press access to public meetings",
  "Whistleblower protection": "investigation of retaliation complaints",
  "Academic freedom": "approval of research projects",
  "AI and information manipulation": "disclosure of synthetic media",
  "Access to public records": "release of public records",
  "Classification and redaction": "redaction of requested documents",
  "Government contracts": "eligibility to bid for public contracts",
  "Public spending": "allocation of public funds",
  "Lobbying": "access to meetings with officials",
  "Conflicts of interest": "enforcement of recusal rules",
  "Political donations": "disclosure of campaign funding",
  "Public consultations": "selection of public consultation venues",
  "Policy evidence": "publication of policy evaluations",
  "Immigration levels and capacity": "local settlement funding",
  "Housing demand": "approval of additional housing",
  "Healthcare capacity": "funding for staffed appointments",
  "Infrastructure capacity": "allocation of infrastructure capacity",
  "Labour market effects": "access to job matching services",
  "Wage competition": "wage offers in comparable jobs",
  "Temporary foreign workers": "approval of employer changes",
  "International students": "student housing allocations",
  "Border security": "review of border screening decisions",
  "Cultural integration": "access to language support",
  "Economic contributions and costs": "allocation of settlement costs",
  "Exploitation of immigrant workers": "investigation of workplace abuse",
  "Job displacement": "automation and redeployment decisions",
  "Entry-level jobs": "entry-level hiring requirements",
  "Wealth concentration": "distribution of investment returns",
  "Ownership of AI infrastructure": "access to computing capacity",
  "Productivity gains": "distribution of productivity gains",
  "Universal basic income": "eligibility for income guarantees",
  "Retraining and education": "access to retraining funds",
  "Automated decisions": "appeals of automated decisions",
  "AI surveillance": "collection of workplace monitoring data",
  "Economic independence": "access to alternative sources of income",
  "Political polarization": "selection of speakers at public debates",
  "Identity politics": "representation of groups in public forums",
  "Algorithmic echo chambers": "ranking of sources in a feed",
  "Generational conflict": "age representation on advisory panels",
  "Economic class division": "access to local decision forums",
  "Manufactured outrage": "funding for coordinated messaging",
  "Interpersonal trust": "access to neighbourhood mediation",
  "Dehumanization": "enforcement of discussion rules",
  "Community participation": "meeting times and locations",
  "Common purpose": "selection of shared community projects",
  "Public healthcare": "access to routine care",
  "Public pensions": "pension adjustments",
  "Disability support": "disability benefit eligibility",
  "Unemployment assistance": "timing of unemployment payments",
  "Veterans’ services": "access to veterans’ benefits",
  "Elder care": "allocation of home care hours",
  "Childcare": "allocation of subsidized childcare spaces",
  "Education funding": "distribution of school funding",
  "Government debt": "priorities for debt repayment",
  "Aging populations": "planning for future care needs",
  "Privatization": "selection of contracted service providers",
  "Election promises": "verification of campaign commitments",
  "Political corruption": "investigation of corruption complaints",
  "Misuse of public funds": "recovery of improperly spent funds",
  "Misconduct": "disciplinary decisions",
  "Independent oversight": "appointments to oversight bodies",
  "Electoral reform": "changes to voting rules",
  "Party discipline": "party voting instructions",
  "Regulatory capture": "drafting of industry regulations",
  "Government performance": "selection of performance measures",
  "Citizen participation": "access to decision makers between elections",
  "Cash accessibility": "acceptance of cash for essential purchases",
  "Digital currencies": "access to digital currency redemption",
  "Account restrictions": "review of account freezes",
  "Financial privacy": "disclosure of payment information",
  "Alternative payments": "access to backup payment networks",
  "Monopolies": "access to essential distribution networks",
  "Institutional ownership": "voting rights across competing firms",
  "Competition": "entry into a local market",
  "Barriers to entrepreneurship": "approval of business permits",
  "Farmland ownership": "access to long-term farmland leases",
  "Supply chains": "allocation of freight capacity",
  "Local production": "access to food processing facilities",
  "Essential resources": "allocation of emergency water supplies",
  "Personal data ownership": "export of personal records",
  "Biometric databases": "retention of biometric identifiers",
  "Digital tracking": "collection of online activity data",
  "Platform dependence": "access to customer accounts across platforms",
  "Electoral systems": "rules for translating votes into seats",
  "Lobbying access": "scheduling of lobbying meetings",
  "Political influence": "access to policy consultations",
  "Citizen representation": "selection of citizen representatives",
  "Concentration of power": "delegation of local decision rights",
};

const lines=[
  ["control","Who decides?",(s:string)=>`Who can approve, block or change ${s}?`,
   "Compare formal authority with actual decisions. Check contracts, voting rights and appeals. Shared ownership alone may not determine the outcome."],
  ["benefits","Who benefits?",(s:string)=>`Who gains from the current rules for ${s}, and who bears the costs?`,
   "Compare costs, time and access for affected groups before and after a rule change. A benefit alone does not establish intent."],
  ["options","What alternatives exist?",(s:string)=>`What practical alternatives do people have if they disagree with a decision about ${s}?`,
   "Check eligibility, fees, distance, waiting time and who has final authority over each option."],
  ["loss","What if access is lost?",(s:string)=>`If the usual process for ${s} stops working, who loses access and for how long?`,
   "Look for documented interruptions, appeal outcomes and recovery times. Check whether backup options depend on the same provider."],
  ["change","What could improve independence?",(s:string)=>`Which change to ${s} would give affected people more independent options?`,
   "Compare an independent appeal or community alternative with the current process. Measure cost, access and unintended effects."]
] as const;

export function dependencyQuestions(label:string){
  if(!Object.hasOwn(subjects,label))return [];
  return lines.map(([key,title,ask,check])=>{
    const question=ask(subjects[label]);
    const id="dependency-"+key+"-"+promptId(label);
    return {key,title,id,question,check,reference:[label,question,check].join(" · ")};
  });
}

export function dependencyTemplate(id:unknown){
  if(typeof id!=="string"||!id.startsWith("dependency-"))return;
  const label=Object.keys(subjects).find(name=>id.endsWith("-"+promptId(name)));
  if(!label)return;
  const item=dependencyQuestions(label).find(q=>q.id===id);
  if(item)return {prompt:item.id,title:label+" · "+item.title,question:item.question};
}

export type Option={name:string;control:string;usable:boolean};
export function compareOptions(options:Option[],unavailable:string){
  const usable=options.filter(o=>o.usable&&o.name.trim());
  const known=usable.filter(o=>o.control);
  const independent=new Set(known.map(o=>o.control));
  const remaining=known.filter(o=>o.control!==unavailable);
  return {usable:usable.length,groups:independent.size,unknown:usable.length-known.length,
    affected:known.length-remaining.length,remaining:remaining.length};
}
