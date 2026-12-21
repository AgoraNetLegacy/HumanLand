/** Initial contributions are private until their round is explicitly revealed. */
export function canSeeContribution(contribution:{kind:string;memberId:string;round:{state:string}},viewerId:string){
 return contribution.memberId===viewerId || contribution.kind!=="PRIMARY" || (contribution.round.state!=="OPEN"&&contribution.round.state!=="SUPERSEDED");
}
