import {expect,it} from "vitest";
import {validatedPlace,regions,scopedQuestion,noPlace,placeLabel} from "../lib/investigations/place";
import {categories} from "../lib/investigations/categories";
const local={country:"Canada",region:"British Columbia",city:"New Westminster"} as const;

it("supports national, regional and community questions on both sides of the border",()=>{
  expect(regions.Canada).toHaveLength(13);
  expect(regions["United States"]).toHaveLength(56);
  for(const [country,areas] of Object.entries(regions)){
    expect(new Set(areas).size).toBe(areas.length);
    for(const region of ["",...areas])expect(validatedPlace({country,region,city:""})).toEqual({country,region,city:""});
  }
  expect(validatedPlace({...local,region:"Quebec",city:"  Trois-Rivières "} )?.city).toBe("Trois-Rivières");
  expect(validatedPlace({...local,city:"St. John’s",region:"Newfoundland and Labrador"})?.city).toBe("St. John’s");
  expect(placeLabel(local)).toBe("New Westminster, British Columbia, Canada");
});

it("rejects malformed tab state and mismatched regions",()=>{
  for(const candidate of [null,{},noPlace,{...local,region:"Washington"},{...local,region:""},
    {...local,country:"__proto__"},{...local,city:"<test>"},{...local,city:"a".repeat(81)}])
    expect(validatedPlace(candidate)).toBeNull();
});

it("leaves general prompts alone and scopes every question",()=>{
  for(const [,question] of categories.flatMap(group=>group.issues)){
    expect(scopedQuestion(question,noPlace)).toBe(question);
    expect(scopedQuestion(question,local)).toContain(placeLabel(local));
  }
  const rent="Can two full-time incomes cover rent and essentials in this city?";
  expect(scopedQuestion(rent,local)).toBe("Can two full-time incomes cover rent and essentials in New Westminster, British Columbia, Canada?");
  expect(scopedQuestion(rent,{...local,city:"",region:""})).toContain("across Canada?");
});
