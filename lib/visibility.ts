import type { Prisma } from "@prisma/client";

// Restrict the query itself as well as the final viewer projection.
export function readableContributions(memberId:string):Prisma.ContributionWhereInput{
 return {OR:[{memberId},{kind:"RESPONSE"},{round:{state:"CLOSED"}}]};
}

/** Initial contributions are private until their round is explicitly revealed. */
export function canSeeContribution(contribution:{kind:string;memberId:string;round:{state:string}},viewerId:string){
 return contribution.memberId===viewerId || contribution.kind!=="PRIMARY" || contribution.round.state==="CLOSED";
}

/** Shared moderation visibility rule for responses, evidence links and readers. */
export function restrictedCase(c:{disposition:string|null;appealStatus:string|null}){
 return c.disposition==="RESTRICT"?c.appealStatus!=="OVERTURNED":c.disposition==="KEEP"&&c.appealStatus==="OVERTURNED";
}

type ReviewCase = {
 status:string;
 authorId:string;
 reporterId:string;
 reviewerId:string|null;
 disposition:string|null;
 appealStatus:string|null;
};

// Call only after checking active workshop membership. Use the same conflict
// rules for action reminders, workshop controls and the mutation itself.
export function moderationPermissions(c:ReviewCase,memberId:string){
 const independent=c.authorId!==memberId && c.reporterId!==memberId;
 const resolved=c.status==="RESOLVED" && !!c.reviewerId && (c.disposition==="KEEP"||c.disposition==="RESTRICT");
 return {
  canReview:c.status==="OPEN" && independent,
  canAppeal:resolved && c.appealStatus===null && (c.disposition==="RESTRICT"?c.authorId:c.reporterId)===memberId,
  canDecideAppeal:resolved && c.appealStatus==="PENDING" && independent && c.reviewerId!==memberId
 };
}
