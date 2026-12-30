import registry from "../docs/corpus/REGISTRY.json";

export const reviewed = registry.reviewDate;
function article(id:string, question:string, answer:string, tags:string, href:string, action:string) {
  const source=registry.entries.find(entry=>entry.id===id);
  if(!source) throw Error("Missing corpus reference "+id);
  return {id,question,answer,tags,href,action,title:source.title,
    reference:"https://github.com/AgoraNetLegacy/HumanLand/blob/work/passkey-lab/"+source.source};
}

export const articles=[
  article("HLC-01","Where do I start?","Pick a question you care about. Compare one claim with its source and ask what evidence could change your mind. You can explore without an account.","new beginner introduction guest browse purpose","/challenges#topics","Browse topics"),
  article("HLC-04","How do I sign in or recover a lost passkey?","Open Membership on the same localhost site. Choose sign in and use the passkey you registered. If you saved a recovery code in advance, use the recovery option there. Replacing a passkey ends existing sessions. Never share the code in a discussion or help request.","login log register account password recovery signin locked out expired","/passkeys","Open Membership"),
  article("HLC-05","Why can I sign in but not participate?","Check your membership status. This local lab separates account access from permission to participate. Follow the invitation instructions in Membership. A demo invitation cannot establish that each account belongs to a different person.","invite join activate admission access","/passkeys","Check membership"),
  article("HLC-07","Why am I asked to confirm again?","Your first contribution in a session and every workshop vote need fresh passkey approval. Further contribution checks can occur across workshops. Only approve an action you recognize. If a check stalls, cancel it, check your sign-in and retry from the workshop. A passkey confirms account control. It cannot establish who wrote the text.","passkeys passkey cloudflare turnstile bots security failed verification prompt","/verify#rules","Read participation rules"),
  article("HLC-08","Why can’t I reply or take another turn?","Look at the current round and your next step in My workshops. An initial idea stays private from other participants until responses open. If you used your turn, wait for the next round. In responses, select the idea you want to address.","submit contribution discussion workshop response hidden wait phase post","/account-workshops","Check my next action"),
  article("HLC-10","Why can’t I vote?","Check that the poll is open, you were eligible when it opened and you haven’t voted. Review the exact choice before approving the passkey prompt. Approval casts the vote immediately. The local operator can see individual choices. Polls measure preferences.","poll voting authorization decision ballot","/account-workshops","Find my polls"),
  article("HLC-18","Where did my draft go?","Return to the same tab, workshop and turn. Memory-only drafts disappear on reload. Tab storage can also expire or be cleared. Private history shows submitted work, so check there before submitting again.","save lost text missing refresh reload history","/account-workshops","Open my workshops"),
  article("HLC-13","How do I correct a contribution?","Before reveal, look for Edit before reveal on your initial idea. After reveal, use Add a correction to preserve the original and explain what changed. Check whether a published finding needs review.","edit mistake change objection disagreement","/account-workshops","Review my work"),
  article("HLC-11","How can I check a claim?","Compare the place, date, unit and population in the source with the claim. Flag missing measurements. A fictional example can illustrate a method without establishing a real outcome.","evidence research sources numbers","/challenges","Explore the evidence"),
  article("HLC-09","Why are similar ideas grouped?","Switch to In order to read each original separately. Repetition alone adds no independent evidence. Look for a new source, a different method or an objection.","duplicate repeated replies spam","/account-workshops","Read the discussion"),
  article("HLC-14","What can AI do here?","Research suggestions can point to records. Read the originals and check for omissions. People decide what to contribute, challenge or approve. You can disclose writing assistance in the editor.","qwen model assistant research artificial intelligence","/challenges","Inspect a question"),
  article("HLC-16","What happened after a finding?","Read the latest public version and look for corrections. In Projects, compare a proposed test with any reported outcome. A proposal alone cannot demonstrate improvement.","results progress impact dispute follow up","/progress","See collective progress"),
  article("HLC-24","What stays private?","Use a fictional handle and avoid personal information. Other participants can read revealed ideas. Review what will be published before consenting. No ID upload is required, and local operators may have database access.","privacy anonymous kyc identity personal data","/verify#rules","Review the rules"),
  article("HLC-20","How do I verify a record?","Use Verify a record to inspect the supported archive. A valid signature can help check integrity. You still need to examine the evidence behind the conclusion.","signature authenticity trust archive","/verify","Verify a record")
];

const words=(text:string):string[]=>text.toLowerCase().match(/[a-z0-9]+/g)??[];
const ignored=new Set(words("a an the what am do did are or to how for my can t why is i it where and in on me this with need help"));
const vocabulary=new Set(articles.flatMap(a=>words(a.question+" "+a.tags)).filter(w=>!ignored.has(w)));
export function helpTerms(input:string){
  return [...new Set(words(input).filter(w=>vocabulary.has(w)))].slice(0,10);
}
export function searchHelp(input:string){
  if(!input.trim())return articles;
  const terms=helpTerms(input);
  return articles.map(a=>{
    const keys=words(a.question+" "+a.tags);
    return {a,score:terms.filter(t=>keys.includes(t)).length};
  }).filter(x=>x.score).sort((a,b)=>b.score-a.score).map(x=>x.a);
}
