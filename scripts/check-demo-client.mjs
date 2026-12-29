import {PrismaClient} from "@prisma/client";
import {hasContractModels,hasExploreModel,hasIssueModels,hasProjectModels,hasContributionModels,hasInboxModels,hasCommunityModels,hasMembershipModels,hasStewardshipModels} from "../lib/community-models.mjs";

// Run in a new process after generation so the module cache cannot hide
// a stale installation. No database connection or data is needed.
const db=new PrismaClient();
const missing=[];
if(!hasContractModels(db))missing.push("Living Social Contracts");
if(!db.passkeyLabSession?.fields?.lastPresenceAt||!db.passkeyLabMembership?.fields?.uncheckedTurns)missing.push("Participation assurance");
if(!hasExploreModel(db))missing.push("Explore preferences");
if(!hasIssueModels(db))missing.push("Issue corrections");
if(!hasProjectModels(db))missing.push("Institution projects and introductions");
if(!db.contribution?.fields?.assistance||!db.contributionRevision?.fields?.assistance)missing.push("Assistance disclosures");
if(!hasContributionModels(db))missing.push("Contribution discovery");
if(!db.labInstitutionResponse?.findUnique||!db.labResponseConsent?.updateMany)missing.push("Institutional responses");
if(!db.labProjectForecast?.findFirst)missing.push("Project forecasts");
if(!db.labCorrectionReview?.findMany)missing.push("Private correction reviews");
if(!hasInboxModels(db))missing.push("Inbox and Following");
if(!hasStewardshipModels(db))missing.push("Circle stewardship and workshop invitations");
if(!hasCommunityModels(db))missing.push("Circles and profiles");
if(!hasMembershipModels(db))missing.push("Membership (witnessed admission)");
if(missing.length) {
  console.error("Missing support for "+missing.join(", ")+".");
  console.error("This checkout still has an outdated Prisma client. Stop any running demo, then run npm ci && npm run demo in the HumanLand folder. Keep .data intact.");
  process.exitCode=1;
} else {
  console.log("Prisma client check passed for Living Social Contracts, Circles, profiles, Membership, invitations, Inbox, contribution discovery, Projects, issue corrections and Explore.");
}
