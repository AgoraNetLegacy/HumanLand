import {afterEach,expect,it,vi} from "vitest";
import {existsSync} from "node:fs";
import {articles,searchHelp,helpTerms} from "../lib/help";
import {POST} from "../app/api/demo/help/route";

afterEach(()=>{vi.unstubAllEnvs();vi.unstubAllGlobals();vi.restoreAllMocks()});
it("keeps help attached to existing sources and filters private words",()=>{
  expect(new Set(articles.map(a=>a.id)).size).toBe(articles.length);
  for(const a of articles)expect(existsSync(a.reference.split("/work/passkey-lab/")[1])).toBe(true);
  expect(helpTerms("my passkey zzzPrivate123 1234")).toEqual(["passkey"]);
  expect(searchHelp("lost passkey")[0].id).toBe("HLC-04");
  expect(searchHelp("why can’t I vote?")[0].id).toBe("HLC-10");
  expect(searchHelp("xyzxyz")).toEqual([]);
});
const origin="http://localhost:3000";
function ask(terms=["vote"],from=origin){
  return POST(new Request(origin+"/api/demo/help",{method:"POST",body:JSON.stringify({terms}),
    headers:{"Content-Type":"application/json",origin:from,host:"localhost:3000"}}));
}
it("requires explicit local enablement, same origin and public keywords",async()=>{
  vi.stubEnv("DEMO_MODE","true").stubEnv("HUMANLAND_PASSKEY_LAB_ORIGIN",origin).stubEnv("HUMANLAND_HELP_QWEN","0");
  expect((await ask()).status).toBe(404);
  vi.stubEnv("HUMANLAND_HELP_QWEN","1");
  expect((await ask(["vote"],"https://example.com")).status).toBe(403);
  expect((await ask(["my private text"])).status).toBe(400);
  vi.stubEnv("NODE_ENV","production");
  expect((await ask()).status).toBe(404);
});
it("only returns a matching ID and declines unsupported output",async()=>{
  vi.stubEnv("DEMO_MODE","true").stubEnv("HUMANLAND_PASSKEY_LAB_ORIGIN",origin).stubEnv("HUMANLAND_HELP_QWEN","1");
  const clock=vi.spyOn(Date,"now").mockReturnValue(10000);
  let answer:unknown={id:"HLC-10"};
  vi.stubGlobal("fetch",async(url:string)=>url.endsWith("models")?
    Response.json({data:[{id:"Qwen-35B",owned_by:"llamacpp"}]}):
    Response.json({choices:[{message:{content:JSON.stringify(answer)}}]}));
  expect(await (await ask()).json()).toEqual(answer);
  expect((await ask()).status).toBe(429);
  clock.mockReturnValue(13000);
  answer={id:"HLC-10",text:"unreviewed"};
  expect((await ask()).status).toBe(204);
  clock.mockReturnValue(16000);
  answer={id:"HLC-01"};
  expect((await ask()).status).toBe(204);
  clock.mockReturnValue(19000);
  vi.stubGlobal("fetch",async()=>{throw Error("offline")});
  expect((await ask()).status).toBe(503);
});
