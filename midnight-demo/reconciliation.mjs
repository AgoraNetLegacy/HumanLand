// Fictional receipt bookkeeping only. Nothing here contacts Midnight or verifies a
// transaction, a proof, an issuer, a participant, or a canonical contract mapping.
// All input must be synthetic and must not contain discussion text or secrets.
function record(value,fields,label){
 if(!value||typeof value!=="object"||Array.isArray(value)||Object.keys(value).sort().join(",")!==[...fields].sort().join(","))throw new Error(`Invalid ${label} fixture fields.`);
 for(const field of fields)if(typeof value[field]!=="string"||!/^[A-Za-z0-9._:-]{1,200}$/.test(value[field]))throw new Error(`Invalid ${label} fixture value.`);
}
export function reconcileFictionalReceipts(input){
 if(!input||typeof input!=="object"||Array.isArray(input)||Object.keys(input).sort().join(",")!=="contributions,receipts,scope")throw new Error("Invalid reconciliation fixture fields.");
 const {scope,receipts,contributions}=input;
 if(typeof scope!=="string"||!/^[A-Za-z0-9._:-]{1,200}$/.test(scope)||!Array.isArray(receipts)||!Array.isArray(contributions)||receipts.length>1000||contributions.length>1000)throw new Error("Invalid reconciliation fixture.");
 const byReceipt=new Map(),seenContributions=new Set(),used=new Set(),issues=[];
 for(const receipt of receipts){
  record(receipt,["id","scope","status"],"receipt");
  if(byReceipt.has(receipt.id)){issues.push({kind:"duplicate_receipt",reference:receipt.id});continue}
  byReceipt.set(receipt.id,receipt);
  if(receipt.scope!==scope)issues.push({kind:"wrong_receipt_scope",reference:receipt.id});
  if(receipt.status!=="CONFIRMED")issues.push({kind:"unconfirmed_receipt",reference:receipt.id});
 }
 for(const contribution of contributions){
  record(contribution,["id","scope","receiptId"],"contribution");
  if(seenContributions.has(contribution.id)){issues.push({kind:"duplicate_contribution",reference:contribution.id});continue}
  seenContributions.add(contribution.id);
  const receipt=byReceipt.get(contribution.receiptId);
  if(contribution.scope!==scope)issues.push({kind:"wrong_contribution_scope",reference:contribution.id});
  if(!receipt){issues.push({kind:"missing_receipt",reference:contribution.id});continue}
  if(used.has(receipt.id))issues.push({kind:"receipt_reused",reference:receipt.id});
  used.add(receipt.id);
 }
 for(const receipt of byReceipt.values())if(receipt.scope===scope&&receipt.status==="CONFIRMED"&&!used.has(receipt.id))issues.push({kind:"omitted_receipt",reference:receipt.id});
 return {simulation:true,networkVerified:false,scope,receiptCount:receipts.length,contributionCount:contributions.length,consistent:issues.length===0,issues};
}
