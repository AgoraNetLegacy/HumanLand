import test from "node:test";
import assert from "node:assert/strict";
import {catalogue} from "../lib/issues/catalogue.ts";
import {preview} from "../lib/issues/edition.ts";
import {brief,findSources,readSuggestions,researchHandoff,researchLink,researchNote,appendResearch,researchReferences} from "../lib/issues/research.ts";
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
    const {source,records}=JSON.parse(payload.messages[1].content);
    if(source||records){
      const answer=source?rating(source.stage==="Correction"?"primary":"context"):decision();
      res.end(JSON.stringify({choices:[{finish_reason:"stop",message:{content:JSON.stringify(answer)}}]}));
      return;
    }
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
    const {execFile}=await import("node:child_process");
    const {promisify}=await import("node:util");
    const run=async(...args)=>(await promisify(execFile)(process.execPath,["--experimental-strip-types",...args])).stdout;
    const current=await run("scripts/research-local.mjs",water.id,"6");
    assert.deepEqual(readSuggestions(current,m),{sources:[6],focus:"evidence"});
    assert.equal(paths.length,9); // Discovery plus one assessment per source.
    assert.match(await run("scripts/research-evaluate.mjs"),/MR-005 · v3/);
    assert.match(await run("scripts/research-evaluate.mjs","--v4"),/MR-005 · v4/);
  } finally {
    server.close();
    if(oldPort===undefined)delete process.env.HUMANLAND_LLAMA_PORT;else process.env.HUMANLAND_LLAMA_PORT=oldPort;
    if(oldModel===undefined)delete process.env.HUMANLAND_RESEARCH_MODEL;else process.env.HUMANLAND_RESEARCH_MODEL=oldModel;
  }
});

test("only retained choices cross into a workshop and the exact edition reconstructs the context",()=>{
  const review={checked:true,decisions:{1:"keep",5:"reject",6:"keep"},focus:"keep"};
  assert.equal(researchLink(m,selection,{...review,checked:false}),"");
  const url=researchLink(m,selection,review);
  assert.equal(url,"/account-workshops?issue=HL-WATER-0001&edition=6#research=v1."+m.digest+".ai.m1,a6.access");
  const code=url.split("#research=")[1];
  const note=researchNote(m,code);
  assert.ok(note.text.includes("AI suggestion retained by reviewer"));
  assert.ok(note.text.includes("AI-selected review question"));
  assert.ok(note.text.includes(m.dissent));
  assert.ok(!note.text.includes("First route count"));
  assert.equal(note.text.slice(note.text.indexOf("\n\n")),brief(m,selection,review).slice(brief(m,selection,review).indexOf("\n\n")));
  assert.equal(researchNote({...m,digest:"a".repeat(64)},code),null);
  for(const bad of [code+".extra",code.replace("a6","a7"),code.replace("a6","a1"),
    code.replace("ai.","manual."),code.replace("access","constructor"),code.replace("m1","m01"),
    code.replace("m1","a4,a5,a6"),code+"\n",code.replace("a6","m2<script>")])
    assert.equal(researchNote(m,bad),null);
});

test("manual draft append preserves existing text, fits exactly once and links only to local editions",()=>{
  const url=researchLink(m,null,{checked:true,decisions:{5:"keep"}});
  const note=researchNote(m,url.split("#research=")[1]);
  const before="x".repeat(4000-note.text.length-2);
  const {next}=appendResearch(before,note);
  assert.equal(next.length,4000);
  assert.ok(next.startsWith(before+"\n\nResearch note"));
  assert.ok(next.includes("Walking audit"));
  assert.ok(appendResearch(before+"x",note).error);
  assert.ok(appendResearch(note.text,note).error);
  assert.deepEqual(researchReferences(next),["/challenges/HL-WATER-0001?edition=6#sources"]);
  assert.deepEqual(researchReferences("https://example.org/challenges/HL-WATER-0001?edition=6#sources"),[]);
});

test("comparison and challenge select only edition sources and share the review format",async()=>{
  for (const task of ["compare","challenge"]) {
    const packet=await suggest(water.id,"6",mock(selection,body=>{
      assert.match(body.messages[0].content,task==="compare"?/exactly two/:/strongest reason/);
      assert.deepEqual(JSON.parse(body.messages[1].content).sources,
        m.sources.map((source,i)=>({...source,number:i+1,stage:water.editions[i].kind})));
    }),task);
    assert.deepEqual(readSuggestions(JSON.stringify(packet),m),selection);
  }
  for(const sources of [[1],[1,2,3],[2,2]])
    await assert.rejects(suggest(water.id,"6",mock({...selection,sources}),"compare"));
  let calls=0;
  for(const [edition,task] of [["1","compare"],["6","private draft"],["6","constructor"],["6","__proto__"]])
    await assert.rejects(suggest(water.id,edition,()=>{calls++},task));
  assert.equal(calls,0);
});

test("topic searches constrain the focus and exclude future corrections",async()=>{
  for(const focus of ["access","timing","evidence"]){
    const answer={sources:[5],focus};
    const packet=await suggest(water.id,"5",mock(answer,body=>{
      assert.doesNotMatch(JSON.stringify(body.messages),/Walking audit/);
      assert.match(body.messages[0].content,new RegExp("Use focus "+focus));
    }),focus);
    assert.deepEqual(packet.selection,answer);
  }
  await assert.rejects(suggest(water.id,"6",mock(selection),"timing"));
});

test("local search uses the displayed edition including methods, limits and dates",()=>{
  assert.deepEqual(findSources(m,"  WEEKDAY  detours "),[6]);
  assert.deepEqual(findSources(m,"S5 2026-06-01"),[5]);
  assert.deepEqual(findSources({...m,...water.editions[4]},"Walking audit"),[]);
  assert.deepEqual(findSources(m,"   "),[]);
  assert.deepEqual(findSources(m,".*"),[]);
});

test("workshop preflight measures the exact reconstruction for manual and assisted reviews",()=>{
  const review={checked:true,decisions:{5:"keep",6:"reject"},focus:"keep"};
  for(const suggestions of [null,selection]){
    const size=researchHandoff(m,suggestions,review).note.text.length;
    const exact={...m,reason:m.reason+"x".repeat(4000-size)};
    const ready=researchHandoff(exact,suggestions,review);
    assert.equal(ready.remaining,0);
    assert.equal(researchLink(exact,suggestions,review),ready.href);
    assert.equal(researchNote(exact,ready.href.split("#research=")[1]).text.length,4000);
    assert.equal(appendResearch("",ready.note).next.length,4000);
    assert.ok(brief(exact,suggestions,review).length>4000);
    const long={...exact,reason:exact.reason+"x"};
    const blocked=researchHandoff(long,suggestions,review);
    assert.equal(blocked.remaining,-1);
    assert.equal(blocked.href,"");
    assert.equal(researchLink(long,suggestions,review),"");
    assert.match(appendResearch("",blocked.note).error,/by 1\./);
    const download=brief(long,suggestions,review);
    for(const part of [long.reason,m.dissent,m.digest,m.sources[4].finding,m.sources[5].limit])
      assert.ok(download.includes(part));
    assert.equal(researchHandoff(long,suggestions,{...review,checked:false}),null);
  }
});

test("existing text and both separators count against the editor limit",()=>{
  const {note,remaining}=researchHandoff(m,null,{checked:true,decisions:{5:"keep"}});
  const body="x".repeat(remaining-2);
  assert.equal(appendResearch(body,note).remaining,0);
  assert.equal(appendResearch(body,note).next,body+"\n\n"+note.text);
  assert.match(appendResearch(body+"x",note).error,/by 1\./);
  assert.match(appendResearch(body+"\n\n"+note.text,note).error,/already/);
});

import {evaluate,parseChoice,baselineScore,score} from "./research-evaluate.mjs";

test("MR-005 compares fixed evidence selections without sending the rubric or model identity to reports",async()=>{
  const picks=[[4,5],[6,5],[6],[2,3],[2],[1]];
  let prompts=0,probes=0;
  const report=await evaluate({mode:"v2",fetcher:async(url,options)=>{
    if(url.endsWith("/v1/models"))probes++;
    const answer={sources:picks[prompts],focus:prompts===4?"timing":"access"};
    return mock(answer,body=>{
      const data=JSON.parse(body.messages[1].content);
      assert.deepEqual(Object.keys(data).sort(),["assumption","context","dissent","prompts","question","sources"]);
      if(prompts===0)assert.doesNotMatch(JSON.stringify(data),/Walking audit/);
      prompts++;
    })(url,options);
  }});
  assert.equal(probes,1);
  assert.equal(prompts,6);
  assert.equal(report.valid,6);
  assert.equal(report.covered,6);
  assert.equal(report.firstChoice,6);
  assert.doesNotMatch(JSON.stringify(report),/private|35B|llamacpp/);
});

test("MR-005 keeps refusals, unusable replies and missing evidence distinct",async()=>{
  let call=0;
  const report=await evaluate({mode:"v2",fetcher:async(url,options)=>{
    if(url.endsWith("/v1/models"))return mock()(url,options);
    call++;
    if(call===1)return mock({sources:[5,6],focus:"access"})(url,options); // future S6
    if(call===2)return Response.json({choices:[{message:{refusal:"private reason"}}]});
    if(call===3)return mock({sources:[1],focus:"access"})(url,options);
    if(call===4)throw Error("private failure");
    if(call===5)return mock({sources:[3,2],focus:"timing"})(url,options);
    return mock({sources:[1],focus:"access",claim:"private prose"})(url,options);
  }});
  assert.deepEqual(report.rows.map(r=>r.status),["invalid","refused","valid","unavailable","valid","invalid"]);
  assert.equal(report.rows[0].missing,null);
  assert.deepEqual(report.rows[2].missing,[6]);
  assert.equal(report.covered,1);
  assert.equal(report.firstChoice,0);
  assert.doesNotMatch(JSON.stringify(report),/private/);
  await assert.rejects(evaluate({mode:"v2",fetcher:async()=>{throw Error("offline")}}),{code:"NO_MODEL"});
});

test("MR-005 manual comparison never probes a server or reveals expected answers during selection",async()=>{
  let requests=0;
  const report=await evaluate({mode:"v2",fetcher:()=>{requests++},reader:async input=>{
    assert.deepEqual(Object.keys(input).sort(),["data","readerPrompt","schema","task","topic","version"]);
    assert.equal(parseChoice("1,1",input.schema),null);
    assert.equal(parseChoice("99",input.schema),null);
    if(input.task==="compare"){
      assert.equal(parseChoice("1",input.schema),null);
      return parseChoice("1, 2",input.schema);
    }
    return parseChoice("-",input.schema);
  }});
  assert.equal(requests,0);
  assert.equal(report.valid,3);
  assert.equal(report.covered,0);
  assert.equal(report.rows[2].status,"skipped");
});

test("the reported December run retains its original six denominators and exposes extra picks",()=>{
  assert.deepEqual(baselineScore(),{valid:6,covered:5,firstChoice:4,exact:2,extra:4});
  const rows=[{status:"valid",expected:[2],sources:[1,2,3]},{status:"invalid",expected:[1],sources:[]}];
  assert.deepEqual(score(rows),{valid:1,covered:1,firstChoice:0,exact:0,extra:1});
});

test("extended evaluation uses 30 distinct prompts without disclosing the scoring key",async()=>{
  const requests=new Set();
  let calls=0;
  const report=await evaluate({mode:"v2",extended:true,fetcher:async(url,options)=>{
    if(url.endsWith("/v1/models"))return mock()(url,options);
    const {messages,response_format}=JSON.parse(options.body);
    const schema=response_format.json_schema.schema.properties;
    const data=JSON.parse(messages[1].content);
    assert.deepEqual(Object.keys(data).sort(),["assumption","context","dissent","prompts","question","sources"]);
    assert.doesNotMatch(messages[0].content,/expected|reference set|first choice in|MR-005|selected [0-9]/i);
    assert.match(messages[0].content,/Keep conflicting evidence/);
    assert.equal(data.sources.length,schema.sources.items.maximum);
    requests.add(JSON.stringify(messages));
    calls++;
    return mock({sources:schema.sources.minItems===2?[1,2]:[1],focus:schema.focus.enum[0]})(url,options);
  }});
  assert.equal(calls,30);
  assert.equal(requests.size,30);
  assert.equal(report.valid,30);
  assert.equal(report.rows.filter(r=>r.task.startsWith("case-")).length,24);
  for(const r of report.rows){
    const edition=catalogue.find(i=>i.topic.toUpperCase()===r.topic).editions[Number(r.version)-1];
    assert.ok(r.expected.every(n=>edition.sources[n-1]));
  }
  for(const [version,task] of [["5","case-8"],["6","case-9"],["6","case-0"],["6","case-5 private"]]){
    await assert.rejects(suggest(water.id,version,mock(),task),/Unknown research task/);
  }
});

test("a reviewer can reject every suggestion and use an independently selected source",()=>{
  const review={checked:true,decisions:{5:"reject",6:"reject"},focus:"reject"};
  assert.equal(brief(m,selection,review),"");
  assert.equal(researchHandoff(m,selection,review),null);
  const kept={...review,decisions:{...review.decisions,4:"keep"}};
  const note=brief(m,selection,kept);
  assert.match(note,/\[S4\].*Reviewer selection/);
  assert.doesNotMatch(note,/AI suggestion retained|AI-selected review question|\[S5\]|\[S6\]/);
  for(const part of [m.dissent,m.assumption,m.source.limit,m.source.finding])assert.ok(note.includes(part));
  assert.equal(researchHandoff(m,selection,{...kept,checked:false}),null);
});

import {suggestRanked} from "./research-local.mjs";
import {recordedV2} from "./research-evaluate.mjs";

const rating=(relevance="context",counter=false)=>({relevance,counter,focus:"evidence"});
function rateSource(assess){
  return async(url,options)=>{
    if(url.endsWith("/v1/models"))return mock()(url,options);
    const body=JSON.parse(options.body);
    return mock(assess(JSON.parse(body.messages[1].content),body))(url,options);
  };
}

test("v3 isolates one pinned source at a time and restores the exact original citation after permutation",async()=>{
  const visits=[];
  const server=rateSource((input,body)=>{
    const {source}=input;
    visits.push(source.title);
    assert.deepEqual(Object.keys(input).sort(),["assumption","dissent","prompts","question","request","source"]);
    assert.deepEqual(Object.keys(source).sort(),["date","finding","limit","method","stage","title"]);
    assert.doesNotMatch(JSON.stringify(body.messages),/Walking audit|72 homes|MR-005/);
    assert.match(input.request,/planned criterion/);
    assert.ok(!body.tools);
    return rating(["Result","Plan"].includes(source.stage)?"primary":"context");
  });
  const a=await suggestRanked(water.id,"5",server,"compare");
  const b=await suggestRanked(water.id,"5",server,"compare",undefined,true);
  assert.equal(visits.length,10);
  assert.notDeepEqual(visits.slice(0,5),visits.slice(5));
  assert.deepEqual(a,b);
  assert.deepEqual([...a.selection.sources].sort(),[4,5]);
});

test("v3 retains contrasting direct evidence and requires fresh reviewer decisions",async()=>{
  const packet=await suggestRanked(water.id,"6",rateSource(({source})=>
    source.stage==="Correction"?rating("direct",true):rating("primary")),"access");
  const choices=readSuggestions(JSON.stringify(packet),m);
  assert.equal(choices.focus,"access");
  assert.equal(choices.sources.length,3);
  assert.ok(choices.sources.includes(6));
  assert.equal(brief(m,choices,{checked:true,decisions:{6:"keep"},focus:"keep"}),"");
  assert.equal(researchHandoff(m,choices,{checked:false,decisions:{},focus:"reject"}),null);
});

test("v3 abstains on background alone or an incomplete comparison and rejects malformed partial runs",async()=>{
  assert.equal(await suggestRanked(water.id,"6",mock(rating("unrelated"))),null);
  const one=rateSource(({source})=>rating(source.stage==="Result"?"primary":"context"));
  assert.equal(await suggestRanked(water.id,"6",one,"compare"),null);
  assert.deepEqual((await suggestRanked(water.id,"6",one)).selection.sources,[5]);
  for(const invalid of [{...rating(),sources:[1]},rating("confirmed"),rating("direct","true"),{...rating(),focus:"approve"}]){
    await assert.rejects(suggestRanked(water.id,"6",rateSource(({source})=>source.stage==="Correction"?invalid:rating("primary"))),{code:"INVALID_SELECTION"});
  }
  let calls=0;
  await assert.rejects(suggestRanked(water.id,"6",()=>{calls++},"private question"));
  assert.equal(calls,0);
});

test("v3 reports missing evidence and order changes separately from the 30 scored tasks",async()=>{
  assert.deepEqual(recordedV2(30),{valid:30,covered:26,firstChoice:20,exact:2,extra:28});
  assert.deepEqual(recordedV2(6),{valid:6,covered:5,firstChoice:3,exact:2,extra:4});
  let count=0;
  const report=await evaluate({extended:true,checkOrder:true,fetcher:rateSource(()=>{
    count++;
    return count<=5?rating("primary"):rating();
  })});
  assert.equal(report.mode,"v3");
  assert.equal(report.rows.length,30);
  assert.equal(report.rows[0].order,"changed");
  assert.equal(report.rows[1].status,"abstained");
  assert.equal(report.rows[1].order,"same");
  assert.deepEqual(report.controls.map(c=>c.status),["abstained","abstained","abstained"]);
  assert.equal(report.covered,0);
  assert.equal(count,2*report.rows.reduce((n,r)=>n+Number(r.version),0)+12);
  const offline=await evaluate({mode:"keywords",extended:true,fetcher:()=>assert.fail("no model for keyword search")});
  assert.equal(offline.rows.length,30);
  assert.equal(offline.valid,report.keywords.valid);
  const failed=await evaluate({mode:"v3",fetcher:mock({wrong:true}),checkOrder:true});
  assert.ok(failed.rows.every(r=>r.status==="invalid"&&r.order==="incomplete"));
});

import {suggestVerified} from "./research-local.mjs";
import {recordedV3} from "./research-evaluate.mjs";

const pick=(id,field="finding",role="direct")=>({id,field,role});
const decision=(...picks)=>({sufficient:!!picks.length,focus:"evidence",picks});
test("v4 validates two blind passes and restores exact passages from the pinned edition",async()=>{
  const calls=[];
  const server=rateSource((input,body)=>{
    calls.push(input);
    assert.equal(body.temperature,0);
    assert.deepEqual(Object.keys(input).sort(),["assumption","dissent","prompts","question","records","request"]);
    return decision(pick(input.records.find(r=>r.stage==="Result").id),
      pick(input.records.find(r=>r.stage==="Correction").id,"limit","counter"));
  });
  const packet=await suggestVerified(water.id,"6",server,"compare");
  assert.equal(calls.length,2);
  assert.equal(calls[0].records[0].title,calls[1].records.at(-1).title);
  const suggestion=readSuggestions(JSON.stringify(packet),m);
  assert.deepEqual(suggestion.sources,[5,6]);
  assert.deepEqual(suggestion,(await suggestVerified(water.id,"6",server,"compare",undefined,true)).selection);
  assert.match(m.sources[5][suggestion.citations[1].field],/wheelchair/);
  assert.equal(brief(m,suggestion,{decisions:{5:"reject",6:"reject"},focus:"reject",checked:true}),"");
  for(const edit of [{number:1},{field:"constructor"},{quote:"made up"},{role:"approved"}]){
    const copy=structuredClone(packet);
    Object.assign(copy.selection.citations[0],edit);
    assert.throws(()=>readSuggestions(JSON.stringify(copy),m));
  }
});

test("v4 withholds disputed, incomplete and outdated recommendations",async()=>{
  const server=rateSource(({records})=>decision(pick(records.find(r=>r.stage==="Result").id)));
  assert.equal(await suggestVerified(water.id,"6",server),null);
  assert.equal(await suggestVerified(water.id,"5",server,"compare"),null);
  assert.deepEqual((await suggestVerified(water.id,"5",server)).selection.sources,[5]);
  assert.equal(await suggestVerified(water.id,"6",mock(decision(pick(1)))),null);
  let calls=0;
  await assert.rejects(suggestVerified(water.id,"6",rateSource(()=>++calls===1?decision():{wrong:true})),{code:"INVALID_SELECTION"});
  for(const answer of [decision(pick(7)),decision(pick(1),pick(1)),decision(pick(1,"quote")),
     decision(pick(1,"finding","context")),decision({...pick(1),quote:"fake"}),{...decision(),sufficient:true}]){
    await assert.rejects(suggestVerified(water.id,"6",mock(answer)),{code:"INVALID_SELECTION"});
  }
});
test("v4 keeps the original benchmark separate and counts only explicit dual abstentions as agreement",async()=>{
  assert.deepEqual(recordedV3(30),{valid:30,covered:24,firstChoice:19,exact:5,extra:25});
  const requests=new Set();
  let calls=0;
  const report=await evaluate({mode:"v4",full:true,checkOrder:true,fetcher:rateSource(input=>{
    calls++;
    requests.add(input.request);
    return decision();
  })});
  assert.equal(report.rows.length,78);
  assert.equal(report.controls.length,25);
  assert.equal(calls,362);
  assert.ok(requests.size>=100);
  assert.ok(report.controls.every(r=>r.withheld==="insufficient"&&r.status==="abstained"));
  assert.equal(report.covered,0);
  assert.ok(report.rows.every(r=>r.order==="same"&&r.status==="abstained"));
  const disputed=await evaluate({mode:"v4",extended:true,fetcher:mock(decision(pick(1)))});
  assert.ok(disputed.controls.every(r=>r.withheld==="disagreement"));
});
