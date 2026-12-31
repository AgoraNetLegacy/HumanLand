import {expect,it} from "vitest";
import {coverage,evidenceFor,nearby,rate} from "../lib/investigations/evidence";
import {categories} from "../lib/investigations/categories";
import {regions,noPlace} from "../lib/investigations/place";

const bc={country:"Canada",region:"British Columbia",city:"New Westminster"} as const;
const wa={country:"United States",region:"Washington",city:"Seattle"} as const;

it("links only supported questions to two dated official series",()=>{
  expect(coverage).toHaveLength(4);
  for(const label of coverage){
    expect(categories.flatMap(g=>g.issues).filter(([name])=>name===label)).toHaveLength(1);
    const {canada,us}=evidenceFor(label)!;
    for(const series of [canada,us]){
      expect(series.rates.every(Number.isFinite)).toBe(true);
      expect(series.sources[0]).toMatch(/251215|12182025/);
      expect(series.sources[1]).toMatch(/261214|12102026/);
      expect(series.sources.join(" ")).not.toContain("DATE");
    }
  }
  expect(evidenceFor("Grocery prices")?.canada.rates).toEqual([4.7,1.5]);
  expect(rate(evidenceFor("Energy costs")!.canada.rates[0])).toBe("-5.1%");
  expect(evidenceFor("toString")).toBeUndefined();
});

it("guards local rent matches by country, region and exact city",()=>{
  const rent="Housing affordability";
  expect(nearby(rent,{...bc,city:" new   WESTMINSTER "})?.value).toBe("CAD $1,063 → $1,887");
  expect(nearby(rent,wa)?.value).toBe("US $2,030");
  for(const place of [noPlace,{...bc,city:"Vancouver"},{...bc,region:"Ontario"},{...wa,city:"Seattle Heights"}])
    expect(nearby(rent,place)).toBeUndefined();
  expect(nearby("Energy costs",bc)).toBeUndefined();
});

it("distinguishes provinces, multi-state regions and unsupported territories",()=>{
  const label="Purchasing power";
  expect(nearby(label,bc)?.value).toBe("+1.8%");
  expect(nearby(label,wa)?.area).toBe("U.S. West region");
  expect(regions.Canada.filter(region=>nearby(label,{...bc,region}))).toHaveLength(10);
  expect(regions["United States"].filter(region=>nearby(label,{...wa,region}))).toHaveLength(51);
  expect(nearby(label,{...bc,region:"Yukon"})).toBeUndefined();
  expect(nearby(label,{...wa,region:"Puerto Rico"})).toBeUndefined();
});
