// No wallet, server or private application data. The inputs are verified by
// the same release reader used for offline recovery.
import {chain,checkSnapshot,compare,issue,hex} from '../../lib/issues/checkpoints.ts';
import {catalogue} from '../../lib/issues/catalogue.ts';
import {preview,snapshot} from '../../lib/issues/edition.ts';
import {correction} from '../../lib/issues/public-edition.ts';
import {packDirectory} from '../../lib/issues/directory.ts';

export async function examples(){
  const keys=await crypto.subtle.generateKey('Ed25519',true,['sign','verify']);
  const issues=[...catalogue].sort((a,b)=>a.id<b.id?-1:1);
  const base=await packDirectory(issues.map(preview));
  async function sign(bundle,prior){
    const checked=await chain(await issue(bundle,prior,[],keys.privateKey),keys.publicKey);
    await checkSnapshot(bundle,checked);
    return checked;
  }
  const one=await sign(base);
  async function alternative(observed){
    const histories=issues.map(preview);
    const water=issues.at(-1),files=histories.at(-1);
    const change=correction(water.editions.at(-1),{
      title:"Gate inspection",reason:"A revised sample.",observed,impact:"Some routes failed.",
      experiment:"Repeat the observation.",next:"Which cases did we miss?",
      sourceTitle:"Another sample",sourceDate:"2026-10-10",method:"Review the register.",
      finding:"A difference.",limit:"One afternoon."
    },"2026-11-11");
    files.push(snapshot(water.id,water.topic,change,files.at(-1).manifest.digest));
    const bundle=await packDirectory(histories);
    return {bundle,checked:await sign(bundle,one)};
  }
  const {bundle,checked:two}=await alternative("71");
  const {checked:fork}=await alternative("70");
  return {one,two,fork,bundle,key:{ed25519:hex(await crypto.subtle.exportKey('raw',keys.publicKey))}};
}

// The caller supplies a separately pinned deployment and current indexed state.
// Matching a digest alone says nothing about approval, freshness or availability.
export function assess(candidate,pin,state){
  if(!state)return "unavailable";
  const valid=x=>typeof x==="string"&&/^[0-9a-f]{64}$/.test(x);
  if(!valid(pin.address)||!valid(pin.publisher)||state.network!=="undeployed"||
    state.address!==pin.address||state.publisher!==pin.publisher||!valid(state.digest)||
    !Number.isSafeInteger(state.sequence)||state.sequence<1||state.sequence>1024)return "untrusted";
  if(candidate.history.length<state.sequence)return "newer checkpoint known";
  if(candidate.history[state.sequence-1]!==state.digest)return "conflict";
  return candidate.history.length===state.sequence?"matches":"pending";
}
// Bound stalled indexers and keep an unavailable lookup distinct from a mismatch.
export async function readStatus(candidate,pin,lookup,timeoutMs=15000){
  let timer;
  try{
    const timeout=new Promise(resolve=>{timer=setTimeout(()=>resolve(null),timeoutMs)});
    const state=await Promise.race([lookup(pin.address),timeout]);
    return assess(candidate,pin,state);
  }catch{return "unavailable"}
  finally{clearTimeout(timer)}
}

export function comparison({one,two,fork},pin,state){
  return [one,two,fork].map((candidate,i)=>{
    const against=reference=>{
      try{return compare(candidate,reference)}catch(e){return e.message}
    };
    return {example:["rollback","expected","competing"][i],savedFirst:against(one),
      savedLatest:against(two),indexed:assess(candidate,pin,state)};
  });
}
