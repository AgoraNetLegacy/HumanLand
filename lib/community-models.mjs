// Shared by the launcher and the running server. Check actual delegates,
// since type declarations may be newer than a cached Prisma instance.
export function hasCommunityModels(client) {
  return typeof client.labCircle?.findMany==="function" &&
    typeof client.labCircleLink?.findMany==="function" &&
    typeof client.labMemberProfile?.findUnique==="function" &&
    typeof client.labMemberProfile?.upsert==="function";
}

// The cohort delegate predates witnessed admission. Its presence alone
// cannot distinguish an open cohort from one on hold for review.
export function hasMembershipModels(client) {
  const cohort=client.labAdmissionCohort;
  const witness=client.labAttendanceWitness;
  return typeof cohort?.findUnique==="function" &&
    ["id","capacity","closedAt","witnessed","releasedAt"].every(key=>!!cohort.fields?.[key]) &&
    typeof witness?.findUnique==="function" &&
    ["cohortId","accountId","seat","observed","submittedAt"].every(key=>!!witness.fields?.[key]);
}

export function hasStewardshipModels(client) {
  return !!client.labCircle?.fields?.valueIds && !!client.labCircleRevision?.fields?.valueIds &&
    !!client.labCircle?.fields?.namedSteward && !!client.labCircleLink?.fields?.reviewRole &&
    ["labCircleRevision","labMemberBlock","labCircleMute","labCircleReview","labWorkshopInvitation"]
      .every(name=>typeof client[name]?.findMany==="function");
}

export function hasInboxModels(client) {
  return ["labTopicWatch","labFindingLink","labInboxMark"].every(name=>typeof client[name]?.findMany==="function");
}

export function hasContributionModels(client) {
  return typeof client.labAcknowledgement?.upsert==="function" &&
    !!client.labAcknowledgement?.fields?.correctionCount;
}

export function hasProjectModels(client) {
  return !!client.labProjectVolunteer?.fields?.introKey &&
    ["labProjectEdition","labProjectConsent","labProjectVolunteer","labProjectExchange","labProjectNote","labProjectReport"].every(name=>typeof client[name]?.findMany==="function");
}

export function hasIssueModels(client) {
  return typeof client.labIssueReview?.findMany==="function" &&
    !!client.labIssueReview?.fields?.revision && typeof client.labIssueEdition?.findMany==="function";
}

export function hasExploreModel(client) {
  return typeof client.labExplorePreference?.upsert==="function" &&
    !!client.labExplorePreference?.fields?.pinnedVersion;
}

export function hasContractModels(client) {
  return !!client.labContractRevision?.fields?.authorId && !!client.labContractRevision?.fields?.series &&
    !!client.labContractRevision?.fields?.edition && !!client.labContractRevision?.fields?.roster &&
    !!client.labContractReview?.fields?.sequence && typeof client.labContractReview?.create==="function";
}
