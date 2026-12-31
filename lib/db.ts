import { Prisma, PrismaClient } from "@prisma/client";
import { hasExploreModel, hasIssueModels, hasProjectModels, hasContributionModels, hasInboxModels, hasCommunityModels, hasMembershipModels, hasStewardshipModels } from "./community-models.mjs";
const globalForDb = globalThis as unknown as { prisma?: PrismaClient };
const cached = globalForDb.prisma;
// Replace a stale singleton only once a compatible client is available.
// Never disconnect an older client out from under an in-flight request.
const refresh = cached && (!hasExploreModel(cached) || !hasIssueModels(cached) || !hasProjectModels(cached) || !hasContributionModels(cached) || !hasInboxModels(cached) || !hasCommunityModels(cached) || !hasMembershipModels(cached) || !hasStewardshipModels(cached)) &&
  Prisma.ModelName.LabExplorePreference && Prisma.ModelName.LabIssueEdition && Prisma.ModelName.LabIssueReview && Prisma.ModelName.LabProjectExchange && Prisma.ModelName.LabProjectEdition && Prisma.ModelName.LabAcknowledgement && Prisma.LabAdmissionCohortScalarFieldEnum?.witnessed;
export const db = cached && !refresh ? cached : new PrismaClient();
if (process.env.NODE_ENV !== "production") globalForDb.prisma = db;
