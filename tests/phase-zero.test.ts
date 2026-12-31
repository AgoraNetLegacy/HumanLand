// Phase 0 fixture from b2c1dd9. Preserve historical targets even when new content is added.
// Review changes to this fixture separately from edits to the catalogue.
import {it} from "vitest";
import assert from "node:assert/strict";
import {categories, matchingCategories, promptId, promptTemplate} from "../lib/investigations/categories";
import {inquiries, inquiry} from "../lib/investigations/topics";
import {coverage, evidenceFor} from "../lib/investigations/evidence";
import {pilots, pilotFor} from "../lib/investigations/pilots";
import {scopedQuestion, validatedPlace} from "../lib/investigations/place";
import {catalogue} from "../lib/issues/catalogue";
import {indexIssue} from "../lib/issues/search";
import {defaults, discover, initialPreferences, validFilters} from "../lib/explore";
import {checkRelease, preview} from "../lib/issues/edition";
import {packDirectory, checkDownload} from "../lib/issues/directory";
import pins from "../lib/issues/releases.json" with {type:"json"};

const historicalIds = `
purchasing-power
housing-affordability
grocery-prices
wage-stagnation
household-debt
taxation
insurance-costs
energy-costs
retirement-affordability
monetary-policy-and-money-creation
corporate-market-concentration
the-middle-class
violent-crime
property-crime
repeat-offences
bail-and-sentencing
organized-crime
drug-trafficking
addiction-and-mental-health
police-effectiveness-and-accountability
victims-rights
rehabilitation
limits-on-government-authority
emergency-powers
digital-identification
financial-surveillance
property-rights
regulatory-burden
individual-autonomy
private-life
checks-and-balances
government-influence-on-platforms
social-media-moderation
algorithmic-suppression
media-ownership
misinformation-legislation
freedom-of-the-press
whistleblower-protection
academic-freedom
ai-and-information-manipulation
access-to-public-records
classification-and-redaction
government-contracts
public-spending
lobbying
conflicts-of-interest
political-donations
public-consultations
policy-evidence
immigration-levels-and-capacity
housing-demand
healthcare-capacity
infrastructure-capacity
labour-market-effects
wage-competition
temporary-foreign-workers
international-students
border-security
cultural-integration
economic-contributions-and-costs
exploitation-of-immigrant-workers
job-displacement
entry-level-jobs
wealth-concentration
ownership-of-ai-infrastructure
productivity-gains
universal-basic-income
retraining-and-education
automated-decisions
ai-surveillance
economic-independence
political-polarization
identity-politics
algorithmic-echo-chambers
generational-conflict
economic-class-division
manufactured-outrage
interpersonal-trust
dehumanization
community-participation
common-purpose
public-healthcare
public-pensions
disability-support
unemployment-assistance
veterans-services
elder-care
childcare
education-funding
government-debt
aging-populations
privatization
election-promises
political-corruption
misuse-of-public-funds
misconduct
independent-oversight
electoral-reform
party-discipline
regulatory-capture
government-performance
citizen-participation
cash-accessibility
digital-currencies
account-restrictions
financial-privacy
alternative-payments
monopolies
institutional-ownership
competition
barriers-to-entrepreneurship
farmland-ownership
supply-chains
local-production
essential-resources
personal-data-ownership
biometric-databases
digital-tracking
platform-dependence
electoral-systems
lobbying-access
political-influence
citizen-representation
concentration-of-power
`.trim().split("\n").map(slug=>"question-"+slug);

const rows = categories.flatMap(group=>group.issues);
const ids = (q:string)=>matchingCategories(q).flatMap(group=>group.issues.map(([label])=>promptId(label)));

it("resolves all original prompts and keeps active identifiers unambiguous",()=>{
  assert.equal(historicalIds.length,124);
  assert.equal(new Set(historicalIds).size,124);
  const active=rows.map(([label])=>promptId(label));
  assert.equal(new Set(active).size,active.length);
  assert.deepEqual(ids(""),active);
  for(const id of historicalIds) assert.ok(promptTemplate(id),id);
  for(const [label,question] of rows){
    const prompt=promptId(label);
    assert.deepEqual(promptTemplate(prompt),{prompt,title:label,question});
  }
  assert.deepEqual(ids("zzznomatch"),[]);
});

it("keeps historical search aliases and local evidence reachable",()=>{
  const searches:Record<string,string[]> = {
  "layoffs": [
    "question-job-displacement"
  ],
  "mass immigration": [
    "question-immigration-levels-and-capacity"
  ],
  "rising crime": [
    "question-violent-crime",
    "question-property-crime"
  ],
  "losing social programs": [
    "question-government-debt"
  ],
  "rental prices": [
    "question-housing-affordability"
  ],
  "cost of living": [
    "question-purchasing-power"
  ],
  "freedom of speech": [
    "question-freedom-of-the-press"
  ],
  "waiting lists": [
    "question-public-healthcare"
  ]
};
  for(const [q,expected] of Object.entries(searches)){
    const hits=ids(q);
    for(const id of expected) assert.ok(hits.includes(id),q+" → "+id);
  }
  const labels=new Set(rows.map(([label])=>label));
  for(const label of ["Purchasing power","Housing affordability","Grocery prices","Energy costs",...coverage]){
    assert.ok(labels.has(label) && evidenceFor(label),label);
  }
  for(const label of ["Housing affordability","Public healthcare","Access to public records",...pilots.map(p=>p.label)]){
    assert.ok(labels.has(label) && pilotFor(label),label);
  }
  const place=validatedPlace({country:"Canada",region:"British Columbia",city:"Vancouver"});
  assert.ok(place);
  const question=promptTemplate("question-housing-affordability")!.question;
  assert.equal(scopedQuestion(question,place),"Can two full-time incomes cover rent and essentials in Vancouver, British Columbia, Canada?");
});

it("keeps practice relationships resolvable",()=>{
  const links:Record<string,string>={
  "housing": "work",
  "money": "technology",
  "food": "energy",
  "health": "community",
  "government": "liberties",
  "information": "government",
  "technology": "money",
  "work": "health",
  "education": "information",
  "energy": "housing",
  "liberties": "technology",
  "community": "education"
};
  assert.equal(new Set(inquiries.map(i=>i.id)).size,inquiries.length);
  for(const [id,to] of Object.entries(links)) assert.equal(inquiry(id)?.related,to,id);
  for(const item of inquiries) assert.ok(inquiry(item.related),item.id);
});

it("preserves case ordering, saved filter shape and pinned edition references",()=>{
  const items=catalogue.map(indexIssue);
  const matches=(q:string)=>discover(items,q,defaults).map(i=>i.id);
  assert.deepEqual(matches(""),["HL-WATER-0001","HL-HOUSING-0001","HL-GOVERNANCE-0001"]);
  assert.deepEqual(matches("locked gate"),["HL-WATER-0001"]);
  assert.deepEqual(matches("zzznomatch"),[]);
  assert.deepEqual(initialPreferences,{topics:[],region:null,newest:false,revision:null,pinnedIssue:null,pinnedVersion:null});
  const filters={topics:["Water"],region:"Coastal",newest:true};
  assert.ok(validFilters(JSON.parse(JSON.stringify(filters))));
  assert.equal(validFilters({...filters,unexpected:true}),false);
  assert.deepEqual(discover(items,"",filters).map(i=>i.id),["HL-WATER-0001"]);
  const pin={pinnedIssue:"HL-WATER-0001",pinnedVersion:5};
  assert.ok(catalogue.find(i=>i.id===pin.pinnedIssue)?.editions.some(e=>e.version===pin.pinnedVersion));
});

it("reproduces the pre-expansion public directory from bundled editions",async()=>{
  checkRelease(catalogue,pins);
  const ordered=[...catalogue].sort((a,b)=>a.id<b.id?-1:a.id>b.id?1:0);
  const snapshot=await packDirectory(ordered.map(preview));
  const result=await checkDownload(JSON.parse(JSON.stringify(snapshot)),snapshot,pins);
  assert.equal(result.digest,"ce2d2389dd13948980c3a4524c9bdfde8cda86370d71b068d37164131b9a420e");
  assert.deepEqual(result.changes,[]);
});
