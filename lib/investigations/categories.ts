// Discussion prompts only. No claim here is a finding or an active workshop.
export type Category = {
  title: string;
  preview: string;
  issues: [label: string, question: string][];
};

export const categories: Category[] = [
  {title:"Inflation & affordability", preview:"Housing, groceries, wages and everyday bills", issues:[
    ["Purchasing power","How has the basket a typical paycheque buys changed over five years?"],
    ["Housing affordability","Can two full-time incomes cover rent and essentials in this city?"],
    ["Grocery prices","Which items account for most of the change in a weekly grocery bill?"],
    ["Wage stagnation","Which occupations have seen wages keep pace with local prices?"],
    ["Household debt","How much take-home pay goes to servicing debt across income groups?"],
    ["Taxation","How do taxes and benefits together affect a household’s disposable income?"],
    ["Insurance costs","How have premiums and coverage changed for comparable homes?"],
    ["Energy costs","How much of a winter bill comes from rates, fees and consumption?"],
    ["Retirement affordability","Which expenses are hardest to cover on a fixed income?"],
    ["Monetary policy and money creation","How do interest rates and changes in the money supply affect borrowers and savers?"],
    ["Corporate market concentration","How do prices compare in communities with different numbers of independent retailers?"],
    ["The middle class","How has the share of households in the middle income range changed?"]
  ]},
  {title:"Crime & public safety", preview:"Local crime trends, policing and justice", issues:[
    ["Violent crime","How have violent crime rates per resident changed by offence and neighbourhood?"],
    ["Property crime","Do police records and victim surveys show similar trends in theft?"],
    ["Repeat offences","Which interventions reduce repeat offences over the same follow-up period?"],
    ["Bail and sentencing","How do comparable cases differ in court attendance and public safety outcomes?"],
    ["Organized crime","Where are local businesses reporting extortion and what support reaches them?"],
    ["Drug trafficking","Which interventions reduce trafficking and related harms over time?"],
    ["Addiction and mental health","Which crisis responses help people reach sustained care?"],
    ["Police effectiveness and accountability","How quickly are emergency calls and misconduct complaints resolved?"],
    ["Victims’ rights","How consistently do victims receive updates and access support?"],
    ["Rehabilitation","Which programs help people find stable housing and work after release?"]
  ]},
  {title:"Government overreach", preview:"Emergency powers, regulation and personal freedoms", issues:[
    ["Limits on government authority","What legal limits apply to a particular government decision?"],
    ["Emergency powers","Which emergency measures expired on schedule and which were extended?"],
    ["Digital identification","What alternatives exist for residents without digital ID?"],
    ["Financial surveillance","Who may access transaction records and under what oversight?"],
    ["Property rights","What recourse do owners have when land use rules change?"],
    ["Regulatory burden","Which requirements add costs and what measurable protections do they provide?"],
    ["Individual autonomy","What choices and appeals are available to people affected by a mandate?"],
    ["Private life","When can public agencies collect information about a household?"],
    ["Checks and balances","Who can review, reverse or limit an executive decision?"]
  ]},
  {title:"Censorship & free expression", preview:"Online speech, media ownership and press freedom", issues:[
    ["Government influence on platforms","Which government requests to remove content are public and how often are they granted?"],
    ["Social media moderation","What share of removal decisions are overturned on appeal?"],
    ["Algorithmic suppression","Can changes in reach be explained by moderation, ranking or audience behaviour?"],
    ["Media ownership","How many independently owned newsrooms cover the same event?"],
    ["Misinformation legislation","How are mistakes distinguished from deliberate deception and who decides?"],
    ["Freedom of the press","What limits reporters’ access to public meetings and records?"],
    ["Whistleblower protection","What happens to staff who report wrongdoing through official channels?"],
    ["Academic freedom","How are contested research and teaching decisions reviewed?"],
    ["AI and information manipulation","How can readers trace synthetic media to its origin?"]
  ]},
  {title:"Government transparency", preview:"Records, spending, contracts and lobbying", issues:[
    ["Access to public records","How often are records released within the required time?"],
    ["Classification and redaction","What reasons are given for withholding documents and how can people appeal?"],
    ["Government contracts","Which contracts were awarded without competition and why?"],
    ["Public spending","Can residents trace an approved budget to actual payments?"],
    ["Lobbying","Which meetings with decision makers appear in public registers?"],
    ["Conflicts of interest","When do officials disclose interests and step away from decisions?"],
    ["Political donations","How easily can voters identify campaign funding sources?"],
    ["Public consultations","Which changes to a proposal reflect public feedback?"],
    ["Policy evidence","Can the public inspect the analysis behind a proposed policy?"]
  ]},
  {title:"Immigration & population growth", preview:"Migration levels, housing, services and integration", issues:[
    ["Immigration levels and capacity","How do different migration scenarios compare with local plans for homes and services?"],
    ["Housing demand","How much demand comes from migration, household formation and other factors?"],
    ["Healthcare capacity","How does population growth compare with changes in patient capacity and staffing?"],
    ["Infrastructure capacity","Where do new connections to transport and utilities keep pace with population change?"],
    ["Labour market effects","Which sectors recruit newcomers and how do vacancy rates change?"],
    ["Wage competition","How do wages change for comparable workers across regions with different migration patterns?"],
    ["Temporary foreign workers","Which jobs rely on temporary permits and how are working conditions monitored?"],
    ["International students","How do institutions match enrolment with accommodation and support?"],
    ["Border security","How do agencies measure screening accuracy and processing delays?"],
    ["Cultural integration","Which programs help long-term residents and newcomers build local connections?"],
    ["Economic contributions and costs","How do contributions and public costs vary over time and across levels of government?"],
    ["Exploitation of immigrant workers","Can workers safely report abuse and obtain remedies?"]
  ]},
  {title:"AI, automation & employment", preview:"Job losses, skills, pay and control of technology", issues:[
    ["Job displacement","Which tasks and jobs changed after AI adoption compared with similar workplaces?"],
    ["Entry-level jobs","How are opportunities for new graduates changing in occupations using AI?"],
    ["Wealth concentration","How are gains from automation distributed among owners and workers?"],
    ["Ownership of AI infrastructure","Who controls access to computing resources for small developers?"],
    ["Productivity gains","How do changes in output compare with changes in wages and hours?"],
    ["Universal basic income","How would different income guarantees affect household security and program costs?"],
    ["Retraining and education","How many participants find comparable work after retraining?"],
    ["Automated decisions","Can people request human review of a consequential AI decision?"],
    ["AI surveillance","What worker information do monitoring systems collect and retain?"],
    ["Economic independence","Which skills or cooperative arrangements help workers maintain independent livelihoods?"]
  ]},
  {title:"Tribalism & social division", preview:"Polarization, trust and community ties", issues:[
    ["Political polarization","Where do people who support different parties agree on specific policies?"],
    ["Identity politics","How does knowing someone’s group affiliation affect how people assess an argument?"],
    ["Algorithmic echo chambers","How diverse are the sources people encounter in different feeds?"],
    ["Generational conflict","Which priorities do younger and older residents share?"],
    ["Economic class division","How do income groups differ in access to public decisions?"],
    ["Manufactured outrage","What evidence distinguishes coordinated campaigns from spontaneous public concern?"],
    ["Interpersonal trust","How has trust in neighbours changed in repeated local surveys?"],
    ["Dehumanization","Which discussion practices reduce personal attacks during disagreement?"],
    ["Community participation","What prevents people from attending local meetings?"],
    ["Common purpose","Which local projects attract participation across political divisions?"]
  ]},
  {title:"Sustainability of social programs", preview:"Healthcare, pensions, education and family support", issues:[
    ["Public healthcare","Which changes could reduce wait times without reducing access for other patients?"],
    ["Public pensions","How do different demographic assumptions change long-term pension projections?"],
    ["Disability support","How do earnings affect eligibility and net income?"],
    ["Unemployment assistance","How long do eligible workers wait for a first payment?"],
    ["Veterans’ services","Where are veterans waiting longest for support?"],
    ["Elder care","How does home care availability affect families and hospital stays?"],
    ["Childcare","How many families can access affordable places during their working hours?"],
    ["Education funding","How has funding per student changed after inflation?"],
    ["Government debt","How do debt service costs affect the budget available for programs?"],
    ["Aging populations","Which services face the largest projected changes in demand?"],
    ["Privatization","How do costs, quality and access compare across delivery models?"]
  ]},
  {title:"Government accountability", preview:"Election promises, oversight and consequences", issues:[
    ["Election promises","What was promised, by when and what was delivered?"],
    ["Political corruption","How are allegations investigated and confirmed findings published?"],
    ["Misuse of public funds","What happened after auditors flagged questionable spending?"],
    ["Misconduct","What consequences followed substantiated complaints?"],
    ["Independent oversight","Who appoints and funds the body reviewing a decision?"],
    ["Electoral reform","How would alternative voting rules affect representation?"],
    ["Party discipline","How often do representatives vote independently of their party?"],
    ["Regulatory capture","What safeguards limit undue industry influence over regulators?"],
    ["Government performance","Do published targets measure outcomes residents experience?"],
    ["Citizen participation","How can residents influence decisions between elections?"]
  ]},
  {title:"Financial freedom", preview:"Cash, banking access and payment choices", issues:[
    ["Cash accessibility","Which essential services still accept cash?"],
    ["Digital currencies","What control would users have over access, privacy and redemption?"],
    ["Account restrictions","How quickly can a customer challenge a mistaken account freeze?"],
    ["Financial privacy","What payment information is shared with third parties?"],
    ["Alternative payments","How can households pay for essentials when their usual payment network fails?"]
  ]},
  {title:"Corporate concentration", preview:"Monopolies, ownership and independent business", issues:[
    ["Monopolies","How many genuine alternatives do customers have in a local market?"],
    ["Institutional ownership","Who ultimately owns competing brands or rental properties?"],
    ["Competition","What happens to prices and service quality after a merger?"],
    ["Barriers to entrepreneurship","What costs prevent new businesses from entering a market?"]
  ]},
  {title:"Food & resource independence", preview:"Farmland, supply chains, water and energy", issues:[
    ["Farmland ownership","How much land is accessible to first-time farmers?"],
    ["Supply chains","Which essential goods depend on a single supplier or route?"],
    ["Local production","Which foods can local producers supply reliably throughout the year?"],
    ["Essential resources","What backup options exist if water or energy supplies are interrupted?"]
  ]},
  {title:"Privacy & digital sovereignty", preview:"Personal data, biometrics and platform dependence", issues:[
    ["Personal data ownership","Which records can people access, correct, export or delete?"],
    ["Biometric databases","Who stores biometric identifiers and when are they deleted?"],
    ["Digital tracking","What information is collected when residents use an essential online service?"],
    ["Platform dependence","What happens if a widely used provider stops serving a community?"]
  ]},
  {title:"Democratic representation", preview:"Voting systems, influence and decision-making power", issues:[
    ["Electoral systems","How closely do seat shares reflect votes in a given election?"],
    ["Lobbying access","Which groups meet officials before decisions are made?"],
    ["Political influence","How does access to representatives vary by income or geography?"],
    ["Citizen representation","How well do consultations reflect the people affected?"],
    ["Concentration of power","Which decisions can communities make locally and which require higher approval?"]
  ]}
];

// Common searches point to questions without asserting a particular outcome.
const aliases:Record<string,string> = {
  "Job displacement":"job loss losses layoffs jobs replaced by artificial intelligence",
  "Immigration levels and capacity":"mass immigration migration targets",
  "Violent crime":"rising crime trends",
  "Property crime":"rising crime trends",
  "Government debt":"losing social programs funding cuts",
  "Housing affordability":"rent rental prices",
  "Purchasing power":"cost of living",
  "Freedom of the press":"freedom of speech",
  "Public healthcare":"health care hospital waiting lists"
};

export function matchingCategories(query:string) {
  const terms = query.toLowerCase().match(/[a-z0-9]+/g)??[];
  if(!terms.length) return query.trim()?[]:categories;
  return categories.map(category=>({
    ...category,
    issues:category.issues.filter(([label,question])=>{
      const text = [category.title,label,question,aliases[label]].join(" ").toLowerCase();
      return terms.every(term=>term==="ai"?/\bai\b/.test(text):text.includes(term));
    })
  })).filter(category=>category.issues.length);
}

export function promptId(label:string) {
  return "question-"+label.toLowerCase().replace(/[^a-z0-9]+/g,"-");
}

export function promptTemplate(id:unknown) {
  if(typeof id!=="string" || !id.startsWith("question-")) return;
  for(const category of categories) {
    const match=category.issues.find(([label])=>promptId(label)===id);
    if(match) return {prompt:id,title:match[0],question:match[1]};
  }
}
