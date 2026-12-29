"use client";
import {createRoot} from "react-dom/client";
import {useState} from "react";
import {startAuthentication} from "@simplewebauthn/browser";
import {TurnstileWidget,type Challenge} from "../account-workshops/checkpoint-panel";
import {isContractAction} from "@/lib/contract-actions";
import {protectedDecision,type DecisionArea} from "@/lib/decision-policy";

function Prompt({challenge,label,response,finish}:{response?:string;challenge:Challenge;label:string;finish:(token?:string)=>void}){
 const [load,setLoad]=useState(false),[token,setToken]=useState(""),[error,setError]=useState("");
 return <>
  <h2 id="confirm-title">Confirm {label}</h2>
  {response&&<blockquote style={{whiteSpace:"pre-wrap",overflowWrap:"anywhere",maxHeight:"30vh",overflowY:"auto"}}>{response}</blockquote>}
  <p>This decision requires a fresh passkey check. Cancel to leave it unchanged.</p>
  {challenge.sitekey&&<>
   <p>This lab also requires Cloudflare Turnstile. Loading it shares browser and network information with Cloudflare.</p>
   {load?<TurnstileWidget challenge={challenge} onToken={setToken} onError={setError}/>:
    <button onClick={()=>setLoad(true)}>Load Cloudflare check</button>}
   {error&&<p role="alert">{error}</p>}
  </>}
  <button disabled={!!challenge.sitekey&&!token} onClick={()=>finish(token)}>Confirm decision with passkey</button>
  <button onClick={()=>finish()}>Cancel</button>
 </>;
}

export async function confirmDecision(area:DecisionArea,decision:Record<string,unknown>){
 if(!protectedDecision(area,decision.action))return;
 async function check(action:string,extra:object={}){
  const response=await fetch("/api/demo/account-workshops",{method:"POST",headers:{"Content-Type":"application/json"},
   body:JSON.stringify({action,area,workshopId:decision.workshopId,decision,...extra})});
  const data=await response.json();
  if(!response.ok)throw Error(data.error||"Could not check this decision. Try again.");
  return data;
 }
 const challenge=await check("checkpoint-decision-start");
 if(challenge.fixture)return;
 const label=area==="project"&&isContractAction(decision.action)?({
  "contract-propose":"submitting this proposal for private review",
  "contract-request":"requesting a change to this revision",
  "contract-consent":"permission to share this revision publicly in the demo",
  "contract-retract":"retracting your response to this revision",
  "contract-withdraw":"withdrawing this proposal from review",
  "contract-publish":"publishing this exact proposal in the demo history"
 })[decision.action]:area==="workshop"&&decision.action==="endorse"?(decision.replaceId?"switching your endorsement to the corrected version":"private endorsement of the reviewed version"):
  area==="workshop"&&decision.action==="finish-demo"?"ending the objection period early":
  area==="workshop"&&decision.action==="resolve"?(decision.preserve===true?"preserving the objection":"marking the objection answered"):
  area+" "+decision.action.replaceAll("-"," ")+(decision.action==="consent"?(decision.agree?" (agree)":" (decline)"):"");
 const token=await new Promise<string|undefined>(resolve=>{
  const dialog=document.createElement("dialog");
  dialog.setAttribute("aria-labelledby","confirm-title");
  dialog.style.width="min(28rem, 96vw)";
  document.body.append(dialog);
  const root=createRoot(dialog);
  function finish(value?:string){
   dialog.close();
   root.unmount();
   dialog.remove();
   resolve(value);
  }
  dialog.oncancel=e=>{e.preventDefault();finish()};
  root.render(<Prompt response={decision.action==="resolve"&&typeof decision.resolution==="string"?decision.resolution:undefined} challenge={challenge} label={label} finish={finish}/>);
  dialog.showModal();
 });
 if(token===undefined)throw Error("Decision cancelled. Nothing was submitted.");
 const assertion=await startAuthentication({optionsJSON:challenge.options});
 await check("checkpoint-decision-verify",{nonce:challenge.nonce,assertion,token});
}
