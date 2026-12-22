/** Initial contributions are private until their round is explicitly revealed. */
export function canSeeContribution(contribution:{kind:string;memberId:string;round:{state:string}},viewerId:string){
 return contribution.memberId===viewerId || contribution.kind!=="PRIMARY" || contribution.round.state==="CLOSED";
}

/** Shared moderation visibility rule for responses, evidence links and readers. */
export function restrictedCase(c:{disposition:string|null;appealStatus:string|null}){
 return c.disposition==="RESTRICT"?c.appealStatus!=="OVERTURNED":c.disposition==="KEEP"&&c.appealStatus==="OVERTURNED";
}
