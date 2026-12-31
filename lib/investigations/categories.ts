// Discussion prompts only. No claim here is a finding or an active workshop.
export type Category = {
  title: string;
  preview: string;
  issues: [label: string, question: string][];
};

// Keep each published slug when changing a title. Links, reviews and workshop
// templates use the slug. The presentation layer still receives the original pairs.
type CatalogueGroup = Omit<Category,"issues"> & {issues:[slug:string,label:string,question:string][]};
const catalogue: CatalogueGroup[] = [
  {title:"Inflation & affordability", preview:"Housing, groceries, wages and everyday bills", issues:[
    ["purchasing-power","Purchasing power","How has the basket a typical paycheque buys changed over five years?"],
    ["housing-affordability","Housing affordability","Can two full-time incomes cover rent and essentials in this city?"],
    ["grocery-prices","Grocery prices","Which items account for most of the change in a weekly grocery bill?"],
    ["wage-stagnation","Wage stagnation","Which occupations have seen wages keep pace with local prices?"],
    ["household-debt","Household debt","How much take-home pay goes to servicing debt across income groups?"],
    ["taxation","Taxation","How do taxes and benefits together affect a household’s disposable income?"],
    ["insurance-costs","Insurance costs","How have premiums and coverage changed for comparable homes?"],
    ["energy-costs","Energy costs","How much of a winter bill comes from rates, fees and consumption?"],
    ["retirement-affordability","Retirement affordability","Which expenses are hardest to cover on a fixed income?"],
    ["monetary-policy-and-money-creation","Monetary policy and money creation","How do interest rates and changes in the money supply affect borrowers and savers?"],
    ["corporate-market-concentration","Corporate market concentration","How do prices compare in communities with different numbers of independent retailers?"],
    ["the-middle-class","The middle class","How has the share of households in the middle income range changed?"]
  ]},
  {title:"Crime & public safety", preview:"Local crime trends, policing and justice", issues:[
    ["violent-crime","Violent crime","How have violent crime rates per resident changed by offence and neighbourhood?"],
    ["property-crime","Property crime","Do police records and victim surveys show similar trends in theft?"],
    ["repeat-offences","Repeat offences","Which interventions reduce repeat offences over the same follow-up period?"],
    ["bail-and-sentencing","Bail and sentencing","How do comparable cases differ in court attendance and public safety outcomes?"],
    ["organized-crime","Organized crime","Where are local businesses reporting extortion and what support reaches them?"],
    ["drug-trafficking","Drug trafficking","Which interventions reduce trafficking and related harms over time?"],
    ["addiction-and-mental-health","Addiction and mental health","Which crisis responses help people reach sustained care?"],
    ["police-effectiveness-and-accountability","Police effectiveness and accountability","How quickly are emergency calls and misconduct complaints resolved?"],
    ["victims-rights","Victims’ rights","How consistently do victims receive updates and access support?"],
    ["rehabilitation","Rehabilitation","Which programs help people find stable housing and work after release?"]
  ]},
  {title:"Government overreach", preview:"Emergency powers, regulation and personal freedoms", issues:[
    ["limits-on-government-authority","Limits on government authority","What legal limits apply to a particular government decision?"],
    ["emergency-powers","Emergency powers","Which emergency measures expired on schedule and which were extended?"],
    ["digital-identification","Digital identification","What alternatives exist for residents without digital ID?"],
    ["financial-surveillance","Financial surveillance","Who may access transaction records and under what oversight?"],
    ["property-rights","Property rights","What recourse do owners have when land use rules change?"],
    ["regulatory-burden","Regulatory burden","Which requirements add costs and what measurable protections do they provide?"],
    ["individual-autonomy","Individual autonomy","What choices and appeals are available to people affected by a mandate?"],
    ["private-life","Private life","When can public agencies collect information about a household?"],
    ["checks-and-balances","Checks and balances","Who can review, reverse or limit an executive decision?"]
  ]},
  {title:"Censorship & free expression", preview:"Online speech, media ownership and press freedom", issues:[
    ["government-influence-on-platforms","Government influence on platforms","Which government requests to remove content are public and how often are they granted?"],
    ["social-media-moderation","Social media moderation","What share of removal decisions are overturned on appeal?"],
    ["algorithmic-suppression","Algorithmic suppression","Can changes in reach be explained by moderation, ranking or audience behaviour?"],
    ["media-ownership","Media ownership","How many independently owned newsrooms cover the same event?"],
    ["misinformation-legislation","Misinformation legislation","How are mistakes distinguished from deliberate deception and who decides?"],
    ["freedom-of-the-press","Freedom of the press","What limits reporters’ access to public meetings and records?"],
    ["whistleblower-protection","Whistleblower protection","What happens to staff who report wrongdoing through official channels?"],
    ["academic-freedom","Academic freedom","How are contested research and teaching decisions reviewed?"],
    ["ai-and-information-manipulation","AI and information manipulation","How can readers trace synthetic media to its origin?"]
  ]},
  {title:"Government transparency", preview:"Records, spending, contracts and lobbying", issues:[
    ["access-to-public-records","Access to public records","How often are records released within the required time?"],
    ["classification-and-redaction","Classification and redaction","What reasons are given for withholding documents and how can people appeal?"],
    ["government-contracts","Government contracts","Which contracts were awarded without competition and why?"],
    ["public-spending","Public spending","Can residents trace an approved budget to actual payments?"],
    ["lobbying","Lobbying","Which meetings with decision makers appear in public registers?"],
    ["conflicts-of-interest","Conflicts of interest","When do officials disclose interests and step away from decisions?"],
    ["political-donations","Political donations","How easily can voters identify campaign funding sources?"],
    ["public-consultations","Public consultations","Which changes to a proposal reflect public feedback?"],
    ["policy-evidence","Policy evidence","Can the public inspect the analysis behind a proposed policy?"]
  ]},
  {title:"Immigration & population growth", preview:"Migration levels, housing, services and integration", issues:[
    ["immigration-levels-and-capacity","Immigration levels and capacity","How do different migration scenarios compare with local plans for homes and services?"],
    ["housing-demand","Housing demand","How much demand comes from migration, household formation and other factors?"],
    ["healthcare-capacity","Healthcare capacity","How does population growth compare with changes in patient capacity and staffing?"],
    ["infrastructure-capacity","Infrastructure capacity","Where do new connections to transport and utilities keep pace with population change?"],
    ["labour-market-effects","Labour market effects","Which sectors recruit newcomers and how do vacancy rates change?"],
    ["wage-competition","Wage competition","How do wages change for comparable workers across regions with different migration patterns?"],
    ["temporary-foreign-workers","Temporary foreign workers","Which jobs rely on temporary permits and how are working conditions monitored?"],
    ["international-students","International students","How do institutions match enrolment with accommodation and support?"],
    ["border-security","Border security","How do agencies measure screening accuracy and processing delays?"],
    ["cultural-integration","Cultural integration","Which programs help long-term residents and newcomers build local connections?"],
    ["economic-contributions-and-costs","Economic contributions and costs","How do contributions and public costs vary over time and across levels of government?"],
    ["exploitation-of-immigrant-workers","Exploitation of immigrant workers","Can workers safely report abuse and obtain remedies?"]
  ]},
  {title:"AI, automation & employment", preview:"Job losses, skills, pay and control of technology", issues:[
    ["job-displacement","Job displacement","Which tasks and jobs changed after AI adoption compared with similar workplaces?"],
    ["entry-level-jobs","Entry-level jobs","How are opportunities for new graduates changing in occupations using AI?"],
    ["wealth-concentration","Wealth concentration","How are gains from automation distributed among owners and workers?"],
    ["ownership-of-ai-infrastructure","Ownership of AI infrastructure","Who controls access to computing resources for small developers?"],
    ["productivity-gains","Productivity gains","Could AI help people work fewer hours at full pay while keeping jobs, improving service and sustaining profits?"],
    ["universal-basic-income","Universal basic income","How would different income guarantees affect household security and program costs?"],
    ["retraining-and-education","Retraining and education","How many participants find comparable work after retraining?"],
    ["automated-decisions","Automated decisions","Can people request human review of a consequential AI decision?"],
    ["ai-surveillance","AI surveillance","What worker information do monitoring systems collect and retain?"],
    ["economic-independence","Economic independence","Which skills or cooperative arrangements help workers maintain independent livelihoods?"]
  ]},
  {title:"Tribalism & social division", preview:"Polarization, trust and community ties", issues:[
    ["political-polarization","Political polarization","Where do people who support different parties agree on specific policies?"],
    ["identity-politics","Identity politics","How does knowing someone’s group affiliation affect how people assess an argument?"],
    ["algorithmic-echo-chambers","Algorithmic echo chambers","How diverse are the sources people encounter in different feeds?"],
    ["generational-conflict","Generational conflict","Which priorities do younger and older residents share?"],
    ["economic-class-division","Economic class division","How do income groups differ in access to public decisions?"],
    ["manufactured-outrage","Manufactured outrage","What evidence distinguishes coordinated campaigns from spontaneous public concern?"],
    ["interpersonal-trust","Interpersonal trust","How has trust in neighbours changed in repeated local surveys?"],
    ["dehumanization","Dehumanization","Which discussion practices reduce personal attacks during disagreement?"],
    ["community-participation","Community participation","What prevents people from attending local meetings?"],
    ["common-purpose","Common purpose","Which local projects attract participation across political divisions?"]
  ]},
  {title:"Sustainability of social programs", preview:"Healthcare, pensions, education and family support", issues:[
    ["public-healthcare","Public healthcare","Which changes could reduce wait times without reducing access for other patients?"],
    ["public-pensions","Public pensions","How do different demographic assumptions change long-term pension projections?"],
    ["disability-support","Disability support","How do earnings affect eligibility and net income?"],
    ["unemployment-assistance","Unemployment assistance","How long do eligible workers wait for a first payment?"],
    ["veterans-services","Veterans’ services","Where are veterans waiting longest for support?"],
    ["elder-care","Elder care","How does home care availability affect families and hospital stays?"],
    ["childcare","Childcare","How many families can access affordable places during their working hours?"],
    ["education-funding","Education funding","How has funding per student changed after inflation?"],
    ["government-debt","Government debt","How do debt service costs affect the budget available for programs?"],
    ["aging-populations","Aging populations","Which services face the largest projected changes in demand?"],
    ["privatization","Privatization","How do costs, quality and access compare across delivery models?"]
  ]},
  {title:"Government accountability", preview:"Election promises, oversight and consequences", issues:[
    ["election-promises","Election promises","What was promised, by when and what was delivered?"],
    ["political-corruption","Political corruption","How are allegations investigated and confirmed findings published?"],
    ["misuse-of-public-funds","Misuse of public funds","What happened after auditors flagged questionable spending?"],
    ["misconduct","Misconduct","What consequences followed substantiated complaints?"],
    ["independent-oversight","Independent oversight","Who appoints and funds the body reviewing a decision?"],
    ["electoral-reform","Electoral reform","How would alternative voting rules affect representation?"],
    ["party-discipline","Party discipline","How often do representatives vote independently of their party?"],
    ["regulatory-capture","Regulatory capture","What safeguards limit undue industry influence over regulators?"],
    ["government-performance","Government performance","Do published targets measure outcomes residents experience?"],
    ["citizen-participation","Citizen participation","How can residents influence decisions between elections?"]
  ]},
  {title:"Financial freedom", preview:"Cash, banking access and payment choices", issues:[
    ["cash-accessibility","Cash accessibility","Which essential services still accept cash?"],
    ["digital-currencies","Digital currencies","What control would users have over access, privacy and redemption?"],
    ["account-restrictions","Account restrictions","How quickly can a customer challenge a mistaken account freeze?"],
    ["financial-privacy","Financial privacy","What payment information is shared with third parties?"],
    ["alternative-payments","Alternative payments","How can households pay for essentials when their usual payment network fails?"]
  ]},
  {title:"Corporate concentration", preview:"Monopolies, ownership and independent business", issues:[
    ["monopolies","Monopolies","How many genuine alternatives do customers have in a local market?"],
    ["institutional-ownership","Institutional ownership","Who ultimately owns competing brands or rental properties?"],
    ["competition","Competition","What happens to prices and service quality after a merger?"],
    ["barriers-to-entrepreneurship","Barriers to entrepreneurship","What costs prevent new businesses from entering a market?"]
  ]},
  {title:"Food & resource independence", preview:"Farmland, supply chains, water and energy", issues:[
    ["farmland-ownership","Farmland ownership","How much land is accessible to first-time farmers?"],
    ["supply-chains","Supply chains","Which essential goods depend on a single supplier or route?"],
    ["local-production","Local production","Which foods can local producers supply reliably throughout the year?"],
    ["essential-resources","Essential resources","What backup options exist if water or energy supplies are interrupted?"]
  ]},
  {title:"Privacy & digital sovereignty", preview:"Personal data, biometrics and platform dependence", issues:[
    ["personal-data-ownership","Personal data ownership","Which records can people access, correct, export or delete?"],
    ["biometric-databases","Biometric databases","Who stores biometric identifiers and when are they deleted?"],
    ["digital-tracking","Digital tracking","What information is collected when residents use an essential online service?"],
    ["platform-dependence","Platform dependence","What happens if a widely used provider stops serving a community?"]
  ]},
  {title:"Democratic representation", preview:"Voting systems, influence and decision-making power", issues:[
    ["electoral-systems","Electoral systems","How closely do seat shares reflect votes in a given election?"],
    ["lobbying-access","Lobbying access","Which groups meet officials before decisions are made?"],
    ["political-influence","Political influence","How does access to representatives vary by income or geography?"],
    ["citizen-representation","Citizen representation","How well do consultations reflect the people affected?"],
    ["concentration-of-power","Concentration of power","Which decisions can communities make locally and which require higher approval?"]
  ]},
  {title:"Mental Health & Wellbeing", preview:"Prevention, isolation, counselling and continuing care", issues:[
    ["counselling-waits","Waits for counselling","How long do people wait between a referral, an offered appointment and a completed visit?"],
    ["social-isolation","Loneliness and social isolation","Which neighbours cannot reach regular social activities because of cost, timing or distance?"],
    ["early-support","Early mental health support","Can students get support before distress escalates, and who is missing from school-based programmes?"],
    ["care-after-crisis","Care after a crisis","How often does someone leaving crisis care receive the follow-up they were offered?"],
    ["cost-of-care","Cost of mental health care","Which counselling costs remain after insurance, including travel and time away from work?"],
    ["gambling-distress","Gambling and mental health","How do financial distress and mental wellbeing change over time for households affected by gambling?"]
  ]},
  {title:"Addiction, Recovery & Society", preview:"Prevention, treatment access, recovery and life after care", issues:[
    ["addiction-prevention","Addiction prevention","Which prevention efforts reach people before substance use starts to disrupt daily life?"],
    ["treatment-access","Treatment availability","Of people seeking addiction treatment today, how many can actually start within a week?"],
    ["recovery-continuity","Continuity of treatment","Where do gaps arise between withdrawal management, continuing treatment and community care?"],
    ["recovery-housing","Housing during recovery","Can people keep a safe place to live while seeking care and after they leave treatment?"],
    ["reintegration","Returning to work and community","Which hiring practices or gaps in training affect a return to work after treatment?"],
    ["gambling-prevention","Preventing gambling harm","How do betting limits or advertising changes affect financial harm, voluntary play and use of unregulated sites?"]
  ]},
  {title:"Institutional Conflicts of Interest", preview:"Public income, incentives, oversight and accountability", issues:[
    ["gambling-revenue","Gambling revenue and public services","If harmful gambling declines, how could governments keep essential services funded?"],
    ["regulator-independence","Independence of regulators","Who sets safety rules when a public body also earns income from the activity?"],
    ["funding-incentives","Funding incentives","Would an agency lose funding if the problem it is paid to address became less common?"],
    ["research-sponsorship","Research sponsorship","Can a sponsor delay publication of an evaluation or influence which harms are measured?"],
    ["disclosure-and-recusal","Disclosure and recusal","When decision makers declare a financial interest, who checks whether they step aside?"],
    ["service-transition","Protecting services through a transition","Which communities would lose services first if a public income stream declined, and what could replace it?"]
  ]}
];

const byLabel = new Map<string,string>();
const byId = new Map<string,{prompt:string;title:string;question:string}>();
export const categories:Category[]=catalogue.map(({title,preview,issues})=>({
  title,preview,
  issues:issues.map(([slug,label,question]):[string,string]=>{
    const prompt="question-"+slug;
    if(!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(slug)||byId.has(prompt)||byLabel.has(label))
      throw Error("Invalid or duplicate challenge "+slug);
    byLabel.set(label,prompt);
    byId.set(prompt,{prompt,title:label,question});
    return [label,question];
  })
}));

// Common searches point to questions without asserting a particular outcome.
const aliases:Record<string,string> = {
  "Productivity gains":"AI assisted workforce shared prosperity future of human work wages output shorter week",
  "Job displacement":"job loss losses layoffs jobs replaced by artificial intelligence",
  "Immigration levels and capacity":"mass immigration migration targets",
  "Violent crime":"rising crime trends",
  "Property crime":"rising crime trends",
  "Government debt":"losing social programs funding cuts",
  "Housing affordability":"rent rental prices",
  "Purchasing power":"cost of living",
  "Freedom of the press":"freedom of speech",
  "Public healthcare":"health care hospital waiting lists",
  "Waits for counselling":"mental health therapy counseling waiting lists access",
  "Loneliness and social isolation":"community connection belonging",
  "Early mental health support":"prevention youth children wellbeing",
  "Care after a crisis":"mental health addiction transition continuity",
  "Cost of mental health care":"insurance affordability therapy counseling",
  "Gambling and mental health":"casino betting family debt gambling harm",
  "Addiction prevention":"drugs alcohol opioids substance misuse",
  "Treatment availability":"waiting list detox rehab available beds capacity substance use",
  "Continuity of treatment":"detox aftercare substance use",
  "Housing during recovery":"homelessness recovery homes",
  "Returning to work and community":"recovery reintegration employment",
  "Preventing gambling harm":"casino sports betting online gambling addiction prevention",
  "Gambling revenue and public services":"casino lottery gaming betting BCLC British Columbia government dependency profits",
  "Independence of regulators":"oversight dual mandate casinos",
  "Funding incentives":"prevention success perverse incentives",
  "Research sponsorship":"independent evaluation industry evidence",
  "Disclosure and recusal":"transparency governance ethics",
  "Protecting services through a transition":"revenue alternatives public spending reserves"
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
  const id=byLabel.get(label);
  if(!id)throw Error("Unregistered challenge "+label);
  return id;
}

export function promptTemplate(id:unknown) {
  const item=typeof id==="string"?byId.get(id):undefined;
  return item?{...item}:undefined;
}
