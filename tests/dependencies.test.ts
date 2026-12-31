import {expect,it} from "vitest";
import {issues,currentTarget} from "../lib/investigations/review-targets";
import {compareOptions,dependencyQuestions,dependencyTemplate} from "../lib/investigations/dependencies";

it("binds each question to its issue, workshop and exact review text",()=>{
  const ids=new Set<string>();
  for(const [index,issue] of issues.entries()){
    const items=dependencyQuestions(issue.label);
    expect(items.length).toBe(8);
    for(const q of items){
      ids.add(q.id);
      expect(dependencyTemplate(q.id)?.question).toBe(q.question);
      expect(currentTarget(issue.topic,"dependency",q.reference)).toBe(true);
      expect(currentTarget(issue.topic,"dependency",q.reference+" changed")).toBe(false);
      expect(currentTarget(issues[(index+1)%issues.length].topic,"dependency",q.reference)).toBe(false);
      expect(currentTarget(issue.topic,"connection",q.reference)).toBe(false);
    }
  }
  expect(ids.size).toBe(1136);
  expect(dependencyTemplate(["bad"])).toBeUndefined();
  expect(dependencyTemplate("dependency-bad-question-housing-affordability")).toBeUndefined();
});
it("counts shared control once, separates unknowns and excludes inaccessible options",()=>{
  const rows=["A","A","B","","C","D"].map((control,i)=>({name:i===5?" ":String(i),control,usable:i!==4}));
  expect(compareOptions(rows,"A")).toEqual({usable:4,groups:2,unknown:1,affected:2,remaining:1});
  expect(compareOptions(rows,"B").remaining).toBe(2);
  expect(compareOptions(rows.slice(0,2),"A").remaining).toBe(0);
  expect(compareOptions([],"A").groups).toBe(0);
});
