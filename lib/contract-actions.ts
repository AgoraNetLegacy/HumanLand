export const contractActions=["contract-propose","contract-request","contract-consent","contract-retract","contract-withdraw","contract-publish"] as const;
export function isContractAction(value:unknown):value is typeof contractActions[number]{
  return typeof value==="string"&&contractActions.some(item=>item===value);
}
