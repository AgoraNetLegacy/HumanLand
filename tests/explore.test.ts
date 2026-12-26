import {describe,it,expect} from "vitest";
import {library} from "../lib/issues/library";
import {indexIssue} from "../lib/issues/search";
import {defaults,discover,suggestCircles,validFilters} from "../lib/explore";
import {examples} from "../lib/circle-topics.mjs";

const items=library.map(indexIssue);
describe("voluntary Explore filters",()=>{
  it("combines topics, source search and fictional area with no inferred default",()=>{
    expect(discover(items,"",defaults)).toEqual(items);
    const filters={...defaults,topics:["Water","Housing"]};
    expect(discover(items,"",filters).map(i=>i.topic)).toEqual(["Water","Housing"]);
    expect(discover(items,"locked gate",filters).map(i=>i.topic)).toEqual(["Water"]);
    expect(discover(items,"",{...filters,region:"Metropolitan"}).map(i=>i.topic)).toEqual(["Housing"]);
    expect(discover(items,"",{...filters,region:"Inland"})).toEqual([]);
    expect(discover(items,"",{...defaults,topics:["Education"]})).toEqual([]);
  });
  it("orders by edition date with an ID tie-break and ignores popularity",()=>{
    const reversed=[...items].reverse().map(i=>({...i,date:"2026-12-24",likes:i.topic==="Water"?9999:0}));
    expect(discover(reversed,"",{...defaults,newest:true}).map(i=>i.topic)).toEqual(["Governance","Housing","Water"]);
    expect(discover(items,"",{...defaults,newest:true}).map(i=>i.topic)).toEqual(["Governance","Housing","Water"]);
    expect(items[0].topic).toBe("Water");
  });
  it("can suggest an available topic even without an issue, keeping mutes and dates",()=>{
    const choices=suggestCircles([...examples,examples[0]],["Energy","Water","Health"],[],["health"]);
    expect(choices.map(c=>c.id)).toEqual(["water","energy"]);
    expect(suggestCircles(examples,[],["Education"],[])[0].reason).toBe("Profile interest");
    const recent=suggestCircles(examples,[],["Education"],["water"],[
      {id:"water",posted:"2026-12-24"},{id:"health",posted:"2026-12-23"},{id:"housing",posted:"2026-12-22"}]);
    expect(recent.map(c=>c.id)).toEqual(["health","housing","education"]);
    expect(recent[0].reason).toContain("2026-12-23");
  });
  it("keeps coordinates, detailed locations, free text and malformed options out",()=>{
    for(const field of [{latitude:1},{region:"Home address"},{region:""},{topics:["Water","Water"]},
      {topics:["Anything"]},{topics:"Water"},{newest:1},{query:"sensitive"},{revision:"x"}])
      expect(validFilters({...defaults,...field})).toBe(false);
  });
});
