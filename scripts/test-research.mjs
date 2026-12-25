import test from "node:test";
import assert from "node:assert/strict";
import {catalogue} from "../lib/issues/catalogue.ts";
import {preview} from "../lib/issues/edition.ts";
import {brief,readSuggestions} from "../lib/issues/research.ts";
import {suggest} from "./research-local.mjs";

const water = catalogue[0];
const m = {...water.editions[5],id:water.id,digest:preview(water)[5].manifest.digest};
const selection = {sources:[5,6],focus:"access"};
function mock(answer=selection, inspect=()=>{}) {
  return async (url,options)=>{
    assert.equal(new URL(url).hostname,"127.0.0.1");
    assert.equal(options.redirect,"error");
    if (url.endsWith("/v1/models"))
      return Response.json({data:[{id:"/private/models/Qwen-35B",owned_by:"llamacpp"}]});
    assert.ok(url.endsWith("/v1/chat/completions"));
    inspect(JSON.parse(options.body));
    return Response.json({choices:[{finish_reason:"stop",message:{content:JSON.stringify(answer)}}]});
  };
}
test("a local suggestion is scoped to one pinned edition and contains no model prose or path",async()=>{
  const packet=await suggest(water.id,"6",mock(selection,body=>{
    const prompt=JSON.parse(body.messages[1].content);
    assert.deepEqual(Object.keys(prompt).sort(),["assumption","context","dissent","prompts","question","sources"]);
    assert.equal(prompt.sources.length,6);
    assert.equal(prompt.dissent,m.dissent);
    assert.ok(!body.tools);
  }));
  assert.doesNotMatch(JSON.stringify(packet),/private|models|Walking audit/);
  assert.deepEqual(readSuggestions(JSON.stringify(packet),m),selection);
  for(const edit of [{edition:5},{issue:"other"},{digest:"other"},{reviewed:true},
    {selection:{...selection,sources:[7]}},{selection:{...selection,focus:"constructor"}}])
    assert.throws(()=>readSuggestions(JSON.stringify({...packet,...edit}),m));
});
test("a historical edition never sends later material and invalid requests never contact a model",async()=>{
  await suggest(water.id,"5",mock({sources:[5],focus:"timing"},body=>{
    assert.doesNotMatch(body.messages[1].content,/Walking audit/);
    assert.equal(JSON.parse(body.messages[1].content).sources.length,5);
  }));
  let calls=0;
  for(const args of [["private", "1"],[water.id,"06"],[water.id,"7"]])
    await assert.rejects(suggest(...args,()=>{calls++}));
  assert.equal(calls,0);
});
test("reject unsupported citations, added claims, incomplete selections and oversized output",async()=>{
  for(const answer of [{...selection,summary:"invented"}, {sources:[1,1],focus:"access"},
    {sources:[0],focus:"access"}, {sources:[99],focus:"access"}, {sources:["1"],focus:"access"},
    {sources:[1],focus:"publish"}, {sources:[]}, "x".repeat(66000)])
    await assert.rejects(suggest(water.id,"6",mock(answer)));
});
test("AI review needs every decision, human confirmation and at least one retained finding",()=>{
  const review={checked:true,decisions:{5:"reject",6:"keep"},focus:"reject"};
  assert.equal(brief(m,selection,{...review,checked:false}),"");
  assert.equal(brief(m,selection,{...review,focus:undefined}),"");
  assert.equal(brief(m,selection,{...review,decisions:{6:"keep"}}),"");
  assert.equal(brief(m,selection,{...review,decisions:{5:"reject",6:"reject"}}),"");
  const text=brief(m,selection,review);
  assert.doesNotMatch(text,/First route count|AI-selected review question/);
  assert.match(text,/AI suggestion retained by reviewer/);
  assert.match(brief(m,selection,{...review,focus:"keep"}),/AI-selected review question/);
});
test("a manual note keeps correction context, limits and dissent even when only an older source is selected",()=>{
  for(const issue of catalogue) for(const [index,edition] of issue.editions.entries()) {
    const material={...edition,id:issue.id,digest:preview(issue)[index].manifest.digest};
    const text=brief(material,null,{checked:true,decisions:{1:"keep"}});
    for(const line of ["Manual review",edition.reason,edition.source.finding,edition.source.limit,
      edition.dissent,edition.assumption,material.digest,edition.sources[0].method])assert.ok(text.includes(line));
  }
});

test("the CLI adapter exchanges JSON over loopback with a simulated llama.cpp server",async()=>{
  const {createServer}=await import("node:http");
  const {once}=await import("node:events");
  const oldPort=process.env.HUMANLAND_LLAMA_PORT;
  const oldModel=process.env.HUMANLAND_RESEARCH_MODEL;
  const paths=[];
  const server=createServer(async(req,res)=>{
    paths.push(req.url);
    res.setHeader("Content-Type","application/json");
    if(req.url==="/v1/models") return res.end(JSON.stringify({data:[{id:"Qwen-test",owned_by:"llamacpp"}]}));
    let body="";
    for await(const chunk of req)body+=chunk;
    const payload=JSON.parse(body);
    if(payload.model!=="Qwen-test"||payload.stream!==false||!payload.messages[1].content.includes("Walking audit")){
      res.statusCode=400;res.end();return;
    }
    res.end(JSON.stringify({choices:[{finish_reason:"stop",message:{content:JSON.stringify(selection)}}]}));
  });
  server.listen(0,"127.0.0.1");
  await once(server,"listening");
  try {
    process.env.HUMANLAND_LLAMA_PORT=String(server.address().port);
    process.env.HUMANLAND_RESEARCH_MODEL="Qwen-test";
    const packet=await suggest(water.id,"6");
    assert.deepEqual(readSuggestions(JSON.stringify(packet),m),selection);
    assert.deepEqual(paths,["/v1/models","/v1/chat/completions"]);
  } finally {
    server.close();
    if(oldPort===undefined)delete process.env.HUMANLAND_LLAMA_PORT;else process.env.HUMANLAND_LLAMA_PORT=oldPort;
    if(oldModel===undefined)delete process.env.HUMANLAND_RESEARCH_MODEL;else process.env.HUMANLAND_RESEARCH_MODEL=oldModel;
  }
});
