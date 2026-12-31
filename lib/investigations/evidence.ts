import type {Place} from "./place";

// Dated, editorial transcriptions of unadjusted 12-month CPI changes in percent.
// Each pair ends in November 2025 and November 2026 respectively.
type Series = {measure:string; rates:[number,number]; sources:[string,string]};
type Evidence = {canada:Series; us:Series; limit:string; next:string};
const canada=["251215","261214"].map(date=>"https://www150.statcan.gc.ca/n1/daily-quotidien/"+date+"/");
const bls=["https://www.bls.gov/news.release/archives/cpi_12182025.htm","https://www.bls.gov/news.release/archives/cpi_12102026.htm"] as const;
const ca=(measure:string,a:number,b:number,file="t001a-eng.htm"):Series=>({
  measure,rates:[a,b],sources:[canada[0]+file.replace("DATE","251215"),canada[1]+file.replace("DATE","261214")]
});
const us=(measure:string,a:number,b:number):Series=>({measure,rates:[a,b],sources:[...bls]});
const data:Record<string,Evidence>={
  "Purchasing power":{
    canada:ca("All items",2.2,2.4),us:us("All items",2.7,3.7),
    limit:"A price index alone cannot tell us how far a paycheque goes.",
    next:"Compare take-home wages and the cost of the same basket over five years."
  },
  "Housing affordability":{
    canada:ca("Shelter",2.3,1.4),us:us("Shelter",3.0,3.7),
    limit:"Shelter includes owner costs. It cannot tell us the rent a new tenant would pay.",
    next:"Check recent rents for comparable homes, two take-home incomes and essential expenses."
  },
  "Grocery prices":{
    canada:ca("Food purchased from stores",4.7,1.5,"dqDATEa-eng.htm"),
    us:us("Food at home",1.9,3.1),
    limit:"The average can hide very different changes across foods.",
    next:"Compare unit prices and quantities for the same grocery list at local stores."
  },
  "Energy costs":{
    canada:ca("Energy",-5.1,9.5),us:us("Energy",4.2,13.9),
    limit:"Energy includes motor fuel. A heating bill also depends on usage, fees and weather.",
    next:"Compare the same fuel and consumption level on two winter bills."
  }
};
export function evidenceFor(label:string):Evidence|undefined {
  return Object.hasOwn(data,label)?data[label]:undefined;
}
export const coverage=Object.keys(data);
export const provinceSource=canada[1]+"t002a-eng.htm";
const provinces:Record<string,number>={
  "Newfoundland and Labrador":3.7,"Prince Edward Island":4.0,"Nova Scotia":4.7,
  "New Brunswick":3.4,Quebec:2.8,Ontario:1.9,Manitoba:3.2,Saskatchewan:2.7,
  Alberta:2.7,"British Columbia":1.8
};
const districts:[string,number,string[]][]=[
  ["Northeast",4.6,["Connecticut","Maine","Massachusetts","New Hampshire","Rhode Island","Vermont","New Jersey","New York","Pennsylvania"]],
  ["Midwest",4.2,["Indiana","Illinois","Michigan","Ohio","Wisconsin","Iowa","Kansas","Minnesota","Missouri","Nebraska","North Dakota","South Dakota"]],
  ["South",3.2,["Delaware","District of Columbia","Florida","Georgia","Maryland","North Carolina","South Carolina","Virginia","West Virginia","Alabama","Kentucky","Mississippi","Tennessee","Arkansas","Louisiana","Oklahoma","Texas"]],
  ["West",3.3,["Arizona","Colorado","Idaho","New Mexico","Montana","Utah","Nevada","Wyoming","Alaska","California","Hawaii","Oregon","Washington"]]
];
export function nearby(label:string,place:Place){
  const city=place.city.trim().toLowerCase().replace(/ +/g," ");
  if(label==="Housing affordability"){
    if(place.country==="Canada" && place.region==="British Columbia" && city==="new westminster")
      return {area:"New Westminster, BC",metric:"Median monthly rent · two bedrooms",
        value:"CAD $1,063 → $1,887",period:"October 2013 → October 2023",
        caveat:"Primary rental market, before adjusting for inflation. These historical rents cannot establish today’s asking price.",
        publisher:"City of New Westminster · 2024 housing report, table 18",
        url:"https://www.newwestcity.ca/media/file/interim-housing-needs-report-2024-final-2024-11-28#page=60"};
    if(place.country==="United States" && place.region==="Washington" && city==="seattle")
      return {area:"Seattle, Washington",metric:"Median monthly gross rent",
        value:"US $2,030",period:"2020–2024",
        caveat:"Five-year estimate across unit sizes. It cannot establish today’s asking price for a specific home.",
        publisher:"U.S. Census Bureau · QuickFacts",
        url:"https://www.census.gov/quickfacts/fact/table/seattlecitywashington/HSG860223"};
  }
  if(label!=="Purchasing power")return;
  const period="November 2025 → November 2026";
  if(place.country==="Canada" && Object.hasOwn(provinces,place.region))
    return {area:place.region,metric:"All items · provincial CPI",period,value:rate(provinces[place.region]),
      caveat:"This covers the province as a whole.",publisher:"Statistics Canada · table 2",url:provinceSource};
  if(place.country==="United States"){
    const division=districts.find(([, ,states])=>states.includes(place.region));
    if(division)return {area:"U.S. "+division[0]+" region",metric:"All items · urban consumers",period,
      value:rate(division[1]),caveat:"The regional average spans several states.",publisher:"U.S. Bureau of Labor Statistics · table 4",url:bls[1]};
  }
}
export function rate(value:number){
  return (value>0?"+":"")+value.toFixed(1)+"%";
}
