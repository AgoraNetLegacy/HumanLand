import {it,expect} from "vitest";
import {categories,matchingCategories,promptId,promptTemplate} from "../lib/investigations/categories";

it("gives every issue a distinct editable workshop prompt",()=>{
  expect(new Set(categories.map(group=>group.title)).size).toBe(15);
  const issues=categories.flatMap(group=>group.issues);
  expect(issues).toHaveLength(124);
  expect(new Set(issues.map(([label])=>promptId(label))).size).toBe(issues.length);
  for(const [title,question] of issues){
    const prompt=promptId(title);
    expect(promptTemplate(prompt)).toEqual({prompt,title,question});
    expect(question.endsWith("?")).toBe(true);
  }
  for(const invalid of ["question-user-text",["question-housing-affordability"],undefined,"__proto__"])
    expect(promptTemplate(invalid)).toBeUndefined();
});

it("searches across categories, issues and question wording",()=>{
  expect(matchingCategories("  ")).toEqual(categories);
  expect(matchingCategories("HoUsing").length).toBeGreaterThan(1);
  expect(matchingCategories("AI").some(c=>c.title.startsWith("Crime"))).toBe(false);
  expect(matchingCategories("crime violent")[0].issues[0][0]).toBe("Violent crime");
  expect(matchingCategories("full-time incomes")[0].issues[0][0]).toBe("Housing affordability");
  expect(matchingCategories("AI job loss")[0].issues[0][0]).toBe("Job displacement");
  expect(matchingCategories("mass immigration")[0].issues[0][0]).toBe("Immigration levels and capacity");
  expect(matchingCategories("rising crime")[0].issues).toHaveLength(2);
  expect(matchingCategories("unknown888")).toEqual([]);
});
