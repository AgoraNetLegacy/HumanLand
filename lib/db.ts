import { Prisma, PrismaClient } from "@prisma/client";
import { hasCommunityModels } from "./community-models.mjs";
const globalForDb = globalThis as unknown as { prisma?: PrismaClient };
const cached = globalForDb.prisma;
// Replace a pre-Circles singleton only once a compatible client is available.
// Never disconnect an older client out from under an in-flight request.
const refresh = cached && !hasCommunityModels(cached) && Prisma.ModelName.LabMemberProfile;
export const db = cached && !refresh ? cached : new PrismaClient();
if (process.env.NODE_ENV !== "production") globalForDb.prisma = db;
