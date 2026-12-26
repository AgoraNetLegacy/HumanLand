// A deterministic sensitivity study. The generator uses scenario families
// and varied volumes, without training on them or sampling live users.
import { assessOutcomes } from "../lib/sentinel-outcomes.mjs";
const families={
 ordinary:n=>[{actionAccepted:n,proofRejected:2},{actionAccepted:n}],
 scriptedSuccess:n=>[{actionAccepted:n,proofRejected:2},{actionAccepted:n}],
 boundaryBurst:n=>[{registrationRejected:n},{registrationRejected:n}],
 sustainedRejections:n=>[{registrationRejected:n},{},{registrationRejected:n}],
 brokenInvitationLink:n=>[{registrationRejected:n},{},{registrationRejected:n}],
 lowVolumeFailures:n=>[{wrongScope:n%8},{},{wrongScope:n%8}],
 providerFailure:n=>[{providerUnavailable:1,proofRejected:n},{},{proofRejected:n}],
 retryStorm:n=>[{actionAccepted:n,retry:n},{}],
 mixedWorkshop:n=>[{proofAccepted:n,proofRejected:10},{},{proofAccepted:n,proofRejected:10}]
};
const results={};
for(const [name,generate] of Object.entries(families)){
 const summary={};
 for(let n=1;n<=100;n++){
  const {assessment}=assessOutcomes(generate(n));
  summary[assessment]=(summary[assessment]??0)+1;
 }
 results[name]=summary;
}
console.log(JSON.stringify({synthetic:true,windowsPerFamily:100,results},null,2));
