// Versioned, fictional namespace for the network exercise only.
// Deriving a scope is not an authorization to deploy a contract for that scope.
import { createHash } from 'node:crypto';

const keys=['cohort','instance','kind','network','phase','round','ruleVersion','workshop'];
const token=/^[a-z0-9][a-z0-9-]{0,63}$/;
const hex=/^[a-f0-9]{64}$/;
export function scopeBytes(descriptor){
 if(!descriptor||typeof descriptor!=='object'||Array.isArray(descriptor)||Object.keys(descriptor).sort().join(',')!==keys.join(','))throw Error('Invalid fictional scope fields.');
 const {network,instance,workshop,phase,round,kind,cohort,ruleVersion}=descriptor;
 if(!['undeployed','preview','preprod'].includes(network)||![instance,workshop,round,cohort].every(v=>typeof v==='string'&&token.test(v))||!Number.isSafeInteger(phase)||phase<1||phase>7||!['PRIMARY','RESPONSE','POLL'].includes(kind)||ruleVersion!==1)throw Error('Invalid fictional scope descriptor.');
 const canonical=JSON.stringify(['humanland-fictional-scope-v1',network,instance,workshop,phase,round,kind,cohort,ruleVersion]);
 return new Uint8Array(createHash('sha256').update(canonical,'utf8').digest());
}
export function scopeHex(descriptor){return Buffer.from(scopeBytes(descriptor)).toString('hex')}
export function fictionalDescriptor(network,instance,round){
 if(round!==1&&round!==2)throw Error('Unknown fictional demo round.');
 return {network,instance,workshop:'fictional-workshop',phase:1,round:'round-'+round,kind:round===1?'PRIMARY':'RESPONSE',cohort:'fictional-cohort-v1',ruleVersion:1};
}
export function verifyScopeManifest(manifest){
 if(!manifest||typeof manifest!=='object'||Array.isArray(manifest)||Object.keys(manifest).sort().join(',')!=='entries,format'||manifest.format!=='humanland-fictional-scope-map-v1'||!Array.isArray(manifest.entries)||manifest.entries.length!==2)throw Error('Invalid fictional scope manifest.');
 const scopes=new Set(),addresses=new Set();
 let instance,network;
 for(const [i,e] of manifest.entries.entries()){
  if(!e||typeof e!=='object'||Array.isArray(e)||Object.keys(e).sort().join(',')!=='address,descriptor,scope'||typeof e.address!=='string'||!hex.test(e.address)||typeof e.scope!=='string'||!hex.test(e.scope))throw Error('Malformed fictional scope entry.');
  const expected=scopeHex(e.descriptor);
  if(e.scope!==expected)throw Error('Scope does not match canonical descriptor.');
  instance??=e.descriptor.instance;network??=e.descriptor.network;
  if(expected!==scopeHex(fictionalDescriptor(network,instance,i+1)))throw Error('Unexpected fictional exercise scope.');
  if(scopes.has(e.scope)||addresses.has(e.address))throw Error('Duplicate scope or contract address.');
  scopes.add(e.scope);addresses.add(e.address);
 }
 return {consistent:true,networkVerified:false,entries:manifest.entries.length};
}

/** Checks emitted public evidence against its own canonical mapping. Does not connect to a node. */
export function verifyScopeEvidence(document){
 if(!document||typeof document!=='object'||Array.isArray(document)||Object.keys(document).sort().join(',')!=='events,fictionalCohort,network,proofOfHumanity,scopeManifest'||document.fictionalCohort!==true||document.proofOfHumanity!==false||!Array.isArray(document.events)||document.events.length!==7)throw Error('Invalid fictional network evidence.');
 verifyScopeManifest(document.scopeManifest);
 const [one,two]=document.scopeManifest.entries;
 if(document.network!==one.descriptor.network||document.network!==two.descriptor.network)throw Error('Evidence network differs from mapping.');
 const expected=[['deploy-round-1',one,true],['alice-first',one],['alice-repeat',null],['outsider',null],['ben-first',one],['deploy-round-2',two,true],['alice-next-round',two]];
 const transactions=new Set();
 let lastHeight=-1;
 for(const [index,[step,entry,deploy]] of expected.entries()){
  const e=document.events[index];
  if(!e||typeof e!=='object'||Array.isArray(e)||e.step!==step)throw Error('Unexpected fictional evidence step.');
  const fields=Object.keys(e).sort().join(',');
  if(!entry){
   if(fields!=='outcome,step'||e.outcome!=='rejected-before-confirmation')throw Error('Invalid rejection evidence.');
   continue;
  }
  if(fields!==(deploy?'address,blockHeight,scope,status,step,txId':'address,blockHeight,status,step,txId')||e.address!==entry.address||(deploy&&e.scope!==entry.scope)||e.status!=='SucceedEntirely'||typeof e.txId!=='string'||!/^[A-Za-z0-9:_-]{1,200}$/.test(e.txId)||!Number.isSafeInteger(e.blockHeight)||e.blockHeight<0||e.blockHeight<lastHeight||transactions.has(e.txId))throw Error('Invalid or mismatched transaction evidence.');
  transactions.add(e.txId);lastHeight=e.blockHeight;
 }
 return {consistent:true,networkVerified:false,entries:2,transactions:transactions.size};
}
