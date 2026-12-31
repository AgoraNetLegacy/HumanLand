import type {Association,ValueId} from "./values";

// The same editorial reason can apply across categories. Keep references independent
// of the display order. No keywords, member attributes or historical editions are scored.
export const promptValues=new Map<string,Association>();
function assign(ids:ValueId[],why:string,...slugs:string[]){
  for(const slug of slugs){
    const key="question-"+slug;
    if(promptValues.has(key))throw new Error("Duplicate value assignment for "+key);
    promptValues.set(key,{ids,why});
  }
}
assign(["compassion","justice"],"A change in essential costs can affect households with the least room in their budgets first.",
  "purchasing-power","grocery-prices","insurance-costs","energy-costs","retirement-affordability");
assign(["justice","hope","freedom"],"Where people can live shapes the choices they have for work and family life.",
  "housing-affordability","housing-demand");
assign(["justice","progress"],"Comparing gains across households can show who shares in economic change.",
  "wage-stagnation","the-middle-class","wealth-concentration","productivity-gains");
assign(["freedom","compassion"],"Repayments can narrow the choices available to a household under pressure.","household-debt");
assign(["justice","harmony"],"Rules for sharing costs can put households with different needs in tension.",
  "taxation","monetary-policy-and-money-creation","government-debt");
assign(["justice","freedom"],"Concentrated power can change what people can choose and whose interests count.",
  "corporate-market-concentration","media-ownership","monopolies","institutional-ownership","concentration-of-power","ownership-of-ai-infrastructure");
assign(["compassion","harmony"],"Safer neighbourhoods depend on understanding harm to people who live there.",
  "violent-crime","property-crime","organized-crime","drug-trafficking");
assign(["justice","hope"],"Reducing repeat harm raises questions about accountability and second chances.",
  "repeat-offences","bail-and-sentencing","rehabilitation");
assign(["compassion","hope","harmony"],"A crisis response can affect recovery and a person’s ties to their community.","addiction-and-mental-health");
assign(["justice","compassion"],"People who experience harm need a fair response they can follow.",
  "police-effectiveness-and-accountability","victims-rights","exploitation-of-immigrant-workers");
assign(["freedom","justice"],"Limits and avenues for appeal determine when someone can challenge an exercise of authority.",
  "limits-on-government-authority","individual-autonomy","emergency-powers","property-rights","checks-and-balances","account-restrictions","automated-decisions");
assign(["freedom","progress"],"A new system may change what information people have to give up to participate.",
  "digital-identification","financial-surveillance","private-life","ai-surveillance","financial-privacy","personal-data-ownership","biometric-databases","digital-tracking");
assign(["freedom","progress"],"Rules can change who gets a chance to start or improve a service.",
  "regulatory-burden","competition","barriers-to-entrepreneurship");
assign(["freedom","harmony"],"Shared spaces need ways to handle disagreement while preserving room for expression.",
  "government-influence-on-platforms","social-media-moderation","misinformation-legislation","algorithmic-suppression");
assign(["freedom","justice"],"People need access to information and protection when they question authority.",
  "freedom-of-the-press","whistleblower-protection","academic-freedom","access-to-public-records","classification-and-redaction");
assign(["freedom","unity"],"A community needs independent ways to check the information it shares.",
  "ai-and-information-manipulation","algorithmic-echo-chambers");
assign(["justice","unity"],"People who share public resources need to know who made a decision and whose interests it serves.",
  "government-contracts","public-spending","lobbying","conflicts-of-interest","political-donations","political-corruption","misuse-of-public-funds","misconduct","independent-oversight","regulatory-capture","lobbying-access","political-influence");
assign(["unity","justice","harmony"],"Making a common decision involves hearing people with different interests.",
  "public-consultations","citizen-participation","electoral-systems","citizen-representation","electoral-reform","party-discipline");
assign(["progress","justice"],"Comparing public commitments with results makes it possible to demand improvements.",
  "policy-evidence","government-performance","election-promises");
assign(["unity","harmony"],"Growing communities need to plan together for both new and established residents.",
  "immigration-levels-and-capacity","infrastructure-capacity","cultural-integration","economic-contributions-and-costs");
assign(["justice","harmony"],"Changes at work affect the bargaining power of people who share a labour market.",
  "labour-market-effects","wage-competition","temporary-foreign-workers");
assign(["justice","hope"],"Fair access to learning or a first job can open a path into a new field.",
  "international-students","entry-level-jobs","education-funding");
assign(["freedom","harmony"],"Border decisions balance the movement of people with collective safety.","border-security");
assign(["hope","progress"],"Learning new skills can give people a path forward as work changes.",
  "job-displacement","retraining-and-education");
assign(["compassion","freedom","hope"],"Income security can give people room to make choices during a transition.",
  "universal-basic-income","economic-independence","unemployment-assistance");
assign(["unity","harmony"],"A shared decision can depend on rebuilding trust across differences.",
  "political-polarization","identity-politics","generational-conflict","economic-class-division","manufactured-outrage","interpersonal-trust","community-participation","common-purpose");
assign(["compassion","unity"],"Seeing people as individuals can make it possible to work together again.","dehumanization");
assign(["compassion","justice","hope"],"Access to ongoing care can determine who gets the chance to recover.",
  "healthcare-capacity","public-healthcare","veterans-services");
assign(["compassion","unity"],"The costs and responsibilities of care are shared across families and generations.",
  "public-pensions","disability-support","elder-care","childcare","aging-populations");
assign(["justice","progress"],"Changing who provides a service can affect both access and performance.","privatization");
assign(["freedom","progress"],"People need meaningful alternatives when a payment system or platform changes.",
  "cash-accessibility","digital-currencies","alternative-payments","platform-dependence");
assign(["harmony","unity","progress"],"Neighbouring communities rely on shared resources and can plan for disruptions together.",
  "farmland-ownership","supply-chains","local-production","essential-resources");

// Health, recovery and public accountability. These are editorial associations.
assign(["compassion","justice","progress"],"Counting completed visits separately helps uncover delays that can hide behind a short waiting list.","counselling-waits");
assign(["unity","harmony","compassion"],"A gathering can be open to everyone and still be out of reach for some neighbours.","social-isolation");
assign(["hope","compassion"],"An early chance to ask for help can matter to students who have few other options.","early-support");
assign(["hope","compassion","progress"],"A promised handoff matters only if someone can reach the next service.","care-after-crisis");
assign(["justice","freedom"],"Fees and lost wages can limit who has a practical choice of provider.","cost-of-care");
assign(["compassion","harmony"],"A household may carry financial and emotional costs beyond the person who gambles.","gambling-distress");
assign(["compassion","progress"],"Measuring reach and outcomes can reveal who misses out on prevention.","addiction-prevention");
assign(["justice","compassion","hope"],"A licensed bed offers little hope to someone who cannot meet the entry conditions.","treatment-access");
assign(["unity","hope"],"People moving between providers depend on those services working together.","recovery-continuity");
assign(["hope","harmony","justice"],"Recovery can require somewhere to return to as well as a place to receive care.","recovery-housing");
assign(["hope","freedom","unity"],"Fair routes back to work give people choices and a way to reconnect.","reintegration");
assign(["freedom","compassion","harmony","progress"],"A safeguard can reduce risk for some people while limiting choices for others.","gambling-prevention");
assign(["justice","compassion","freedom","harmony","progress"],"Public services, personal choice and the costs carried by households can pull a decision in different directions.","gambling-revenue");
assign(["justice","freedom"],"Independent scrutiny can protect people who have little power to contest a rule.","regulator-independence");
assign(["progress","justice"],"A funding formula can reward activity even when fewer people need the service.","funding-incentives");
assign(["freedom","justice","progress"],"A right to publish unfavourable findings helps the public judge a programme.","research-sponsorship");
assign(["justice","unity"],"A shared record lets residents check whether a conflict changed who made the decision.","disclosure-and-recusal");
assign(["harmony","unity","hope"],"A transition plan must account for groups with different needs and fewer alternatives.","service-transition");
