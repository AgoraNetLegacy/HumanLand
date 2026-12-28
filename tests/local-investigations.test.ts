import {expect,it} from "vitest";
import {localGuide,monthlyThreshold,pilots} from "../lib/investigations/pilots";
import {currentTarget,targets} from "../lib/investigations/review-targets";
import {promptId,promptTemplate} from "../lib/investigations/categories";

const nw={country:"Canada",region:"British Columbia",city:"New Westminster"} as const;
const sea={country:"United States",region:"Washington",city:"Seattle"} as const;

it("keeps guides tied to editable topics and allows scoped evidence review",()=>{
  expect(new Set(pilots.map(p=>p.label)).size).toBe(3);
  for(const pilot of pilots){
    const topic=promptId(pilot.label);
    expect(promptTemplate(topic)?.title).toBe(pilot.label);
    for(const source of pilot.sources){
      expect(new URL(source.url).protocol).toBe("https:");
      const target=targets(pilot.label).find(text=>text.endsWith(source.url))!;
      expect(target).toContain(source.observation);
      expect(currentTarget(topic,"challenge",target)).toBe(true);
      expect(currentTarget(topic,"correction",target)).toBe(true);
      expect(currentTarget(topic,"correction",target+" stale")).toBe(false);
      expect(currentTarget("question-grocery-prices","challenge",target)).toBe(false);
    }
  }
});
it("requires matching jurisdiction and city for local resources",()=>{
  for(const topic of ["Housing affordability","Public healthcare"]){
    expect(localGuide(topic,{...nw,city:" new  westminster "})?.url).toMatch(/^https:/);
    expect(localGuide(topic,sea)?.url).toMatch(/^https:/);
    for(const place of [{...nw,region:"Ontario"},{...sea,city:"Seattle Heights"},{...sea,city:""},{...nw,city:"Seattle"}])
      expect(localGuide(topic,place)).toBeUndefined();
  }
  expect(localGuide("Access to public records",sea)).toBeUndefined();
});
it("calculates 30% of gross monthly wages for two workers in local currency",()=>{
  for(const [place,currency,full,short] of [[nw,"CAD","1898.00","1660.75"],[sea,"USD","2215.20","1938.30"]] as const){
    const guide=localGuide("Housing affordability",place)!;
    expect(guide.currency).toBe(currency);
    const target=targets("Housing affordability").find(row=>row.endsWith(guide.url))!;
    expect(currentTarget("question-housing-affordability","correction",target)).toBe(true);
    expect(monthlyThreshold(guide.wage!,40)).toBe(full);
    expect(monthlyThreshold(guide.wage!,35)).toBe(short);
  }
});
