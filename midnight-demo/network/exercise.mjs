// Orchestrates the fictional cohort with an injected network adapter. The adapter
// must verify ledger state and finality; tests use a fake and never claim network proof.
export async function exerciseFictionalTurns(adapter){
 const events=[];
 async function rejected(label,fn,expected){
  try{await fn()}catch(error){let current=error,details='';for(let i=0;i<5&&current;i++){details+=' '+String(current.message||current);current=current.cause}if(expected.test(details)){events.push({step:label,outcome:'rejected-before-confirmation'});return}throw new Error(`Unexpected failure during ${label}.`,{cause:error})}
  throw Error(`${label} unexpectedly succeeded.`);
 }
 const first=await adapter.deploy(1);events.push({step:'deploy-round-1',...first.public});
 const firstUse=await adapter.call(first.address,'alice');events.push({step:'alice-first',...firstUse});
 if(await adapter.spentCount(first.address)!==1n)throw Error('Unexpected count after first use.');
 await rejected('alice-repeat',()=>adapter.call(first.address,'alice'),/turn already used/i);
 await rejected('outsider',()=>adapter.call(first.address,'outsider'),/credential not admitted/i);
 const peer=await adapter.call(first.address,'ben');events.push({step:'ben-first',...peer});
 if(await adapter.spentCount(first.address)!==2n)throw Error('Unexpected count after peer use.');
 const second=await adapter.deploy(2);events.push({step:'deploy-round-2',...second.public});
 const next=await adapter.call(second.address,'alice');events.push({step:'alice-next-round',...next});
 if(await adapter.spentCount(second.address)!==1n)throw Error('Unexpected count in next round.');
 return events;
}
