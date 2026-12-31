import {it,expect} from "vitest";
import {links,linksFor,linkTemplate} from "../lib/investigations/links";
import {currentTarget,issues} from "../lib/investigations/review-targets";

it("connects every issue without dangling references or duplicate directions",()=>{
 const labels=issues.map(item=>item.label);
 expect(labels).toHaveLength(142);
 expect(new Set(links.map(link=>link.id)).size).toBe(links.length);
 const seen=new Set([labels[0]]);
 for(const label of seen)for(const link of linksFor(label)){
   seen.add(link.from);seen.add(link.to);
 }
 expect([...seen].sort()).toEqual([...labels].sort());
 for(const link of links){
   expect(link.to).not.toBe(link.from);
   expect(link.question.endsWith("?")).toBe(true);
   expect(link.check.length).toBeGreaterThan(15);
   expect(linkTemplate(link.id)?.question).toBe(link.question);
 }
 expect(linkTemplate(["bad"])).toBeUndefined();
});
it("binds the review to the exact pair, question and check from either side",()=>{
 for(const link of links){
   for(const label of [link.from,link.to]){
     const topic=issues.find(row=>row.label===label)!.topic;
     expect(currentTarget(topic,"connection",link.reference)).toBe(true);
     expect(currentTarget(topic,"connection",link.reference+" edited")).toBe(false);
     expect(currentTarget(topic,"correction",link.reference)).toBe(false);
   }
   const other=issues.find(row=>row.label!==link.from&&row.label!==link.to)!;
   expect(currentTarget(other.topic,"connection",link.reference)).toBe(false);
 }
});
