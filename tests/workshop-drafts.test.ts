import {describe,it,expect} from "vitest";
import {blankDraft,clearAccountDrafts,draftKey,draftLifetime,parseDraft,sweepDrafts} from "../lib/workshop-drafts";

function storage():Storage{
 const values=new Map<string,string>();
 return {
  get length(){return values.size},
  key:i=>[...values.keys()][i]??null,getItem:k=>values.get(k)??null,
  setItem:(k,v)=>{values.set(k,v)},removeItem:k=>{values.delete(k)},clear:()=>values.clear()
 };
}
const now=1_800_000_000_000;
const draft={...blankDraft("12345678-1234-1234-1234-123456789abc"),body:"Fictional unsent text",sourceUrl:"https://water.example",claimType:"EVIDENCE",sourceRole:"DISPUTES",reply:"r1"};
const saved=JSON.stringify({...draft,savedAt:now});
describe("draft lifetime and separation",()=>{
 it("keeps the same retry ID across reloads and refuses stale, future and malformed copies",()=>{
  expect(parseDraft(saved,now+draftLifetime-1)).toEqual(draft);
  expect(parseDraft(saved,now+draftLifetime)).toBeNull();
  expect(parseDraft(saved,now-1)).toBeNull();
  expect(parseDraft("{",now)).toBeNull();
  expect(parseDraft(JSON.stringify(draft),now)).toBeNull();
  expect(parseDraft(JSON.stringify(draft),now,true)).toEqual(draft);
  expect(parseDraft(JSON.stringify({...draft,requestId:"bad",savedAt:now}),now)).toBeNull();
 });
 it("keeps owners, modes, workshops and rounds distinct and expires only draft records",()=>{
  const store=storage();
  const keys=[draftKey("guided","a","w","r"),draftKey("guided","a","w","next"),
   draftKey("guided","b","w","r"),draftKey("guided","a","x","r"),draftKey("account","a","w","r")];
  for(const key of keys)store.setItem(key,saved);
  expect(store.length).toBe(5);
  store.setItem("other","keep");
  store.setItem(keys[0],JSON.stringify({...draft,savedAt:now+1}));
  sweepDrafts(store,now+draftLifetime);
  expect(store.length).toBe(2);
  expect(store.getItem("other")).toBe("keep");
  expect(store.getItem(keys[0])).toBeTruthy();
 });
 it("clears the signed-out account's tab drafts and vote retry identifiers only",()=>{
  const store=storage();
  const mine=draftKey("account","a","w","r");
  const theirs=draftKey("account","ab","w","r");
  for(const key of [mine,theirs,draftKey("guided","a","w","r"),"humanland:poll-request:a:w:p"])store.setItem(key,saved);
  clearAccountDrafts(store,"a");
  expect(store.getItem(mine)).toBeNull();
  expect(store.getItem(theirs)).toBe(saved);
  expect(store.length).toBe(2);
 });
});
