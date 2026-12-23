// Shared by the launcher and the running server. Check actual delegates,
// since type declarations may be newer than a cached Prisma instance.
export function hasCommunityModels(client) {
  return typeof client.labCircle?.findMany==="function" &&
    typeof client.labCircleLink?.findMany==="function" &&
    typeof client.labMemberProfile?.findUnique==="function" &&
    typeof client.labMemberProfile?.upsert==="function";
}
