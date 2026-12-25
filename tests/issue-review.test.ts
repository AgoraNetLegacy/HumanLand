import {GET as exportReader} from "../app/challenges/offline/route";
import {GET as exportDirectory} from "../app/challenges/archive/route";
import {checkDownload,parseDownload} from "../lib/issues/directory";
import pins from "../lib/issues/releases.json";
import {memberHome} from "../lib/member-profile";
import {PrismaClient} from "@prisma/client";
import {beforeAll,beforeEach,afterAll,describe,it,expect} from "vitest";
import {blockPeer} from "../lib/community-access";
import {tokenHash} from "../lib/passkey-lab";
import {reviewAction,reviewBoard,type Board} from "../lib/issues/review";
import {publishedLibrary} from "../lib/issues/archive";
import {issueTemplate,issueDocument} from "../lib/issues/library";
import {indexIssue,searchIssues} from "../lib/issues/search";
import {GET} from "../app/challenges/[id]/download/route";

const db=new PrismaClient();
const users=Array.from({length:6},(_,i)=>({handle:"editor_"+i,secret:"issue_"+String(i).repeat(37)}));
const ids:string[]=[];
const issueId="HL-WATER-0001";
const patch={title:"Alder Bay refill access",reason:"One route was double counted.",observed:"71",
  impact:"Twenty nine homes are beyond reach.",experiment:"Only 71 homes qualify.",next:"Which route should be checked?",
  sourceTitle:"New fictional survey",sourceDate:"2026-06-10",method:"Check every address once.",
  finding:"One duplicate.",limit:"No night access data."};
const first=issueDocument(issueId,"6")!;
let base=first.manifest.digest;
let isolated=false;
beforeAll(()=>{
  if(process.env.NODE_ENV==="production"||!process.env.DATABASE_URL||new URL(process.env.DATABASE_URL).pathname!=="/humanland_test")
    throw Error("Use the isolated fictional test database.");
  isolated=true;
  process.env.DEMO_MODE="true";
});
async function clear(){
  if(!isolated)return;
  await db.passkeyLabAccount.deleteMany({where:{handle:{in:users.map(u=>u.handle)}}});
  await db.labIssueEdition.deleteMany({where:{issueId}});
  ids.length=0;
}
beforeEach(async()=>{
  await clear();
  base=first.manifest.digest;
  for(const {handle,secret} of users){
    const m=await db.passkeyLabMembership.create({data:{account:{create:{handle,credentialId:handle,publicKey:Buffer.from([7]),
      sessions:{create:{id:tokenHash(secret),expiresAt:new Date(Date.now()+600000)}}}}}});
    ids.push(m.id);
  }
});
afterAll(async()=>{try{await clear()}finally{await db.$disconnect()}});
type Card=Board["cards"][number];
const board=(u:number)=>reviewBoard(db,users[u].secret,issueId);
async function card(u=0){return (await board(u))!.cards[0]}
function action(u:number,action:string,c?:Card,extra:Record<string,unknown>={}){
  return reviewAction(db,users[u].secret,{issueId,action,base,handle:users[u].handle,
    id:c?.id,revision:c?.revision,digest:c?.digest,confirm:true,...extra});
}
async function submit(i=0,values=patch){
  const {file}=await action(i,"preview",undefined,{patch:values});
  await action(i,"submit",undefined,{patch:values,confirmDigest:file!.manifest.digest,
    reviewer:users[i+1].handle,publisher:users[i+2].handle});
  return card(i);
}
async function approve(i=0,values=patch){
  await action(i+1,"approve",await submit(i,values));
  return card(i);
}
async function download(version:number){
  return GET(new Request("http://localhost/download?edition="+version),{params:Promise.resolve({id:issueId})});
}

describe("private review and local issue publication",()=>{
  it("exports only published history and includes neither private previews nor approval metadata",async()=>{
    const exportAll=()=>exportDirectory(new Request("http://localhost/challenges/archive"));
    const reader=()=>exportReader(new Request("http://localhost/challenges/offline"));
    const htmlBefore=await (await reader()).text();
    expect(htmlBefore).toContain("12 editions");
    expect(htmlBefore).not.toContain(patch.title);
    const before=await (await exportAll()).text();
    const proposal=await approve();
    expect(await (await exportAll()).text()).toBe(before);
    expect(await (await reader()).text()).toBe(htmlBefore);
    await action(2,"publish",proposal);
    const response=await exportAll();
    expect(response.headers.get("Cache-Control")).toBe("no-store");
    expect(response.headers.get("Content-Disposition")).toMatch(/^attachment; filename="HumanLand-library-/);
    const text=await response.text();
    const reading=await reader();
    expect(reading.headers.get("Content-Security-Policy")).toContain("default-src 'none'");
    expect(reading.headers.get("Cache-Control")).toBe("no-store");
    const html=await reading.text();
    for(const s of [patch.title,patch.reason,patch.limit,proposal.digest,first.record.dissent,"13 editions"])
      expect(html).toContain(s);
    for(const item of [...ids,...users.flatMap(u=>[u.handle,tokenHash(u.secret)]),proposal.id,proposal.revision])
      expect(text+html).not.toContain(item);
    const after=parseDownload(new TextEncoder().encode(text));
    const result=await checkDownload(after,JSON.parse(before),pins);
    expect(result.changes).toContain(issueId+" · Edition 6 → 7");
    expect((await checkDownload(await (await download(7)).json(),after,pins)).digest).toBe(proposal.digest);
    await db.labIssueEdition.updateMany({where:{issueId},data:{document:"private marker"}});
    const broken=await exportAll();
    expect(broken.status).toBe(503);
    expect((await reader()).status).toBe(503);
    expect(await broken.text()).not.toContain("private marker");
  });

  it("shows a private route to a pending review without exposing the proposal or other handles",async()=>{
    const c=await submit();
    for(const i of [0,1,2]){
      const home=await memberHome(db,users[i].secret);
      expect(home?.explore.reviewIds).toEqual([issueId]);
      for(const marker of [patch.reason,patch.title,c.id,c.digest,c.revision,users[(i+1)%3].handle])
        expect(JSON.stringify(home)).not.toContain(marker);
    }
    expect((await memberHome(db,users[3].secret))?.explore.reviewIds).toEqual([]);
    await action(1,"approve",c);
    await action(2,"publish",await card());
    expect((await memberHome(db,users[1].secret))?.explore.reviewIds).toEqual([]);
  });

  it("does not save previews, expose pending decisions or allow role substitution",async()=>{
    const {file}=await action(0,"preview",undefined,{patch});
    expect(await db.labIssueReview.count({where:{issueId}})).toBe(0);
    const data={patch,reviewer:users[1].handle,publisher:users[2].handle,confirmDigest:file!.manifest.digest};
    await expect(action(0,"submit",undefined,{...data,confirm:false})).rejects.toMatchObject({status:409});
    await expect(action(0,"submit",undefined,{...data,reviewer:users[0].handle})).rejects.toMatchObject({status:400});
    await expect(action(0,"submit",undefined,{...data,patch:{...patch,reason:"Changed"}})).rejects.toMatchObject({status:409});
    const c=await submit();
    expect(await reviewBoard(db,undefined,issueId)).toBeNull();
    expect((await board(3))?.cards).toEqual([]);
    expect(JSON.stringify(await board(1))).not.toContain(users[0].handle);
    expect((await download(7)).status).toBe(404);
    expect(JSON.stringify(await publishedLibrary(db))).not.toContain(patch.title);
    await expect(action(0,"approve",c)).rejects.toMatchObject({status:403});
    await expect(action(3,"publish",c)).rejects.toMatchObject({status:403});
    await expect(action(2,"publish",c)).rejects.toMatchObject({status:409});
    await expect(action(1,"approve",c,{handle:users[0].handle})).rejects.toMatchObject({status:409});
    await expect(action(1,"approve",c,{digest:"wrong"})).rejects.toMatchObject({status:409});
    await action(0,"withdraw",c);
    expect((await board(1))?.cards).toEqual([]);
  });

  it("keeps the original prediction, dissent and exact reviewed bytes through a rename and a retry",async()=>{
    const c=await approve();
    await expect(action(2,"publish",c)).resolves.toEqual({version:7});
    await expect(action(2,"publish",c)).resolves.toEqual({version:7});
    expect(await db.labIssueEdition.count({where:{issueId}})).toBe(1);
    expect(await (await download(6)).json()).toEqual(first);
    const doc=await (await download(7)).json();
    expect(doc).toEqual(c.file);
    expect(doc.record).toMatchObject({measure:{target:90,observed:71},previous:base,dissent:first.record.dissent,title:patch.title});
    const all=await publishedLibrary(db);
    expect(searchIssues(all.map(indexIssue),"Universal access")[0].title).toBe(patch.title);
    expect(issueTemplate(issueId,"7",all)?.question).toBe(patch.next);
    for(const marker of [...ids,...users.map(u=>u.handle),c.id,c.revision])expect(JSON.stringify(doc)).not.toContain(marker);
    base=c.digest;
    const second=await approve(0,{...patch,reason:"A second review.",sourceTitle:"Later review"});
    await action(2,"publish",second);
    expect((await (await download(8)).json()).record.previous).toBe(base);
    await db.passkeyLabAccount.delete({where:{handle:users[1].handle}});
    expect(await (await download(7)).json()).toEqual(doc);
  });

  it("invalidates earlier approvals on edits, including when changed back, and retains separate holds",async()=>{
    const accepted=await approve();
    await action(2,"pause",accepted);
    const changed={...patch,reason:"A revised reason."};
    const {file}=await action(0,"preview",undefined,{patch:changed});
    await action(0,"revise",await card(),{patch:changed,confirmDigest:file!.manifest.digest});
    expect(await card()).toMatchObject({approved:false,publishHold:true});
    await action(1,"hold",await card());
    await action(0,"revise",await card(),{patch,confirmDigest:accepted.digest});
    expect(await card()).toMatchObject({approved:false,reviewHold:true,publishHold:true});
    await action(1,"approve",await card());
    await expect(action(2,"publish",await card())).rejects.toMatchObject({status:409});
    await action(2,"resume",await card());
    await expect(action(2,"publish",accepted)).rejects.toMatchObject({status:409});
    await action(2,"publish",await card());
  });

  it("publishes only one competing successor and rejects stale proposals",async()=>{
    const a=await approve(),b=await approve(3,{...patch,reason:"A different explanation."});
    const outcomes=await Promise.allSettled([action(2,"publish",a),action(5,"publish",b)]);
    expect(outcomes.filter(r=>r.status==="fulfilled")).toHaveLength(1);
    expect(outcomes.find(r=>r.status==="rejected")).toMatchObject({reason:{status:409}});
    expect(await db.labIssueEdition.count({where:{issueId}})).toBe(1);
    expect((await publishedLibrary(db,issueId))[0].editions).toHaveLength(7);
    await expect(action(0,"preview",undefined,{patch})).rejects.toMatchObject({status:409});
    const loser=outcomes[0].status==="fulfilled"?3:0;
    expect((await card(loser)).stale).toBe(true);
    expect((await memberHome(db,users[loser].secret))?.explore.reviewIds).toEqual([]);
    await action(loser,"withdraw",await card(loser));
  });

  it("rechecks blocked pairs and allows withdrawal without forwarding another preview",async()=>{
    const c=await approve();
    await db.$transaction(tx=>blockPeer(tx,ids[1],ids[0]));
    expect((await board(1))?.cards).toEqual([]);
    expect((await card()).file).toBeNull();
    expect((await memberHome(db,users[2].secret))?.explore.reviewIds).toEqual([]);
    await expect(action(2,"publish",c)).rejects.toMatchObject({status:403});
    await action(0,"withdraw",c);
  });

  it("refuses a revoked reviewer and rejects actions from an expired session",async()=>{
    const c=await approve();
    await db.passkeyLabMembership.update({where:{id:ids[1]},data:{revokedAt:new Date()}});
    expect(await board(1)).toBeNull();
    await expect(action(2,"publish",c)).rejects.toMatchObject({status:403});
    await db.passkeyLabSession.update({where:{id:tokenHash(users[2].secret)},data:{expiresAt:new Date(0)}});
    await expect(action(2,"publish",c)).rejects.toMatchObject({status:401});
  });

  it("rejects invalid numbers, hidden data, impossible dates and overrides of protected fields",async()=>{
    for(const change of [{observed:"101"},{observed:"1e1"},{observed:"-1"},{target:"1"},{dissent:"erase"},
      {reason:"https://example.org"},{finding:"demo@example.org"},{sourceDate:"2026-02-30"},{draft:"private"},{method:"\u202e"}])
      await expect(action(0,"preview",undefined,{patch:{...patch,...change}})).rejects.toMatchObject({status:400});
  });

  it("withholds a changed preview or malformed archive without forwarding private fields",async()=>{
    const c=await approve();
    const changed=JSON.stringify({...c.file,vote:"do not expose"});
    await db.labIssueReview.update({where:{id:c.id},data:{preview:changed}});
    await expect(action(2,"publish",c)).rejects.toMatchObject({status:503});
    expect((await download(7)).status).toBe(404);
    await db.labIssueEdition.create({data:{issueId,version:7,digest:c.digest,document:changed}});
    const response=await download(7);
    expect(response.status).toBe(503);
    expect(await response.text()).not.toContain("do not expose");
    expect(await (await download(6)).json()).toEqual(first);
  });
});
